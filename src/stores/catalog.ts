import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Category, Product } from '@/types/store'

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
}

export const useCatalogStore = defineStore('catalog', () => {
  const categories = ref<Category[]>([])
  const products = ref<Product[]>([])
  const loading = ref(false)
  const initialized = ref(false)

  const activeProducts = computed(() => products.value.filter((p) => p.is_active))

  const heroProduct = computed(
    () =>
      activeProducts.value.find((p) => p.featured_hero) ??
      activeProducts.value[0] ??
      null
  )

  function normalizeProduct(raw: Partial<Product> & Record<string, unknown>): Product {
    return {
      id: String(raw.id ?? crypto.randomUUID()),
      slug: String(raw.slug ?? ''),
      category_id: String(raw.category_id ?? ''),
      category_name: String(raw.category_name ?? ''),
      category_slug: String(raw.category_slug ?? ''),
      name: String(raw.name ?? ''),
      brand: String(raw.brand ?? ''),
      spec_label: String(raw.spec_label ?? ''),
      price: Number(raw.price ?? 0),
      original_price: raw.original_price != null ? Number(raw.original_price) : null,
      badge: raw.badge ? String(raw.badge) : null,
      description: String(raw.description ?? ''),
      usage_instructions: raw.usage_instructions ? String(raw.usage_instructions) : null,
      flavors: Array.isArray(raw.flavors) ? raw.flavors.map(String) : [],
      image_url: String(raw.image_url ?? ''),
      gallery_urls: Array.isArray(raw.gallery_urls) ? raw.gallery_urls.map(String) : [],
      nutrition_image_url: raw.nutrition_image_url ? String(raw.nutrition_image_url) : null,
      featured_hero: Boolean(raw.featured_hero),
      is_active: raw.is_active !== false,
      in_stock: raw.in_stock !== false,
      created_at: raw.created_at ? String(raw.created_at) : undefined,
    }
  }

  function applySingleFeaturedHero(pinnedId: string) {
    products.value = products.value.map((item) => ({
      ...item,
      featured_hero: item.id === pinnedId,
    }))
  }

  async function fetchCatalog(includeInactive = false) {
    if (!isSupabaseConfigured || !supabase) return
    loading.value = true

    try {
      const { data: catData } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })

      if (catData) {
        categories.value = catData as Category[]
      }

      let query = supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

      if (!includeInactive) {
        query = query.eq('is_active', true)
      }

      const { data: prodData } = await query
      if (prodData) {
        products.value = prodData.map((row) => normalizeProduct(row))
      }
      initialized.value = true
    } finally {
      loading.value = false
    }
  }

  function getProductBySlug(slug: string): Product | undefined {
    return products.value.find((p) => p.slug === slug)
  }

  async function uploadImage(file: File, folder = 'products'): Promise<string> {
    if (!isSupabaseConfigured || !supabase) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(new Error('Falha ao ler imagem do dispositivo.'))
        reader.readAsDataURL(file)
      })
    }

    const ext = file.name.split('.').pop() || 'jpg'
    const filePath = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`

    const { error } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, { upsert: true })

    if (error) throw error

    const { data } = supabase.storage.from('product-images').getPublicUrl(filePath)
    return data.publicUrl
  }

  async function saveProduct(
    payload: Omit<Product, 'id' | 'slug' | 'category_name' | 'category_slug'> & {
      id?: string
      slug?: string
    }
  ) {
    const category = categories.value.find((c) => c.id === payload.category_id)
    const generatedSlug =
      payload.slug || `${slugify(payload.name)}-${slugify(payload.brand)}-${Date.now().toString().slice(-4)}`

    const record = {
      ...payload,
      slug: generatedSlug,
      category_name: category?.name ?? 'Geral',
      category_slug: category?.slug ?? 'geral',
      gallery_urls: payload.gallery_urls ?? [],
    }

    if (!isSupabaseConfigured || !supabase) {
      const id = payload.id || crypto.randomUUID()
      const saved = normalizeProduct({ ...record, id })

      if (payload.id) {
        const idx = products.value.findIndex((p) => p.id === payload.id)
        if (idx >= 0) products.value[idx] = saved
      } else {
        products.value.unshift(saved)
      }

      if (saved.featured_hero) {
        applySingleFeaturedHero(saved.id)
      }
      return saved
    }

    // Se o produto novo ou editado for marcado como destaque, desmarca todos os demais antes
    if (record.featured_hero) {
      const unpinQuery = supabase
        .from('products')
        .update({ featured_hero: false })
        .eq('featured_hero', true)

      if (payload.id) {
        await unpinQuery.neq('id', payload.id)
      } else {
        await unpinQuery
      }
    }

    if (payload.id) {
      const { id, ...updateFields } = record
      const { data, error } = await supabase
        .from('products')
        .update(updateFields)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      const updated = normalizeProduct(data)
      const idx = products.value.findIndex((p) => p.id === id)
      if (idx >= 0) products.value[idx] = updated
      if (updated.featured_hero) applySingleFeaturedHero(updated.id)
      return updated
    } else {
      const { id: _unused, ...insertFields } = record
      const { data, error } = await supabase
        .from('products')
        .insert(insertFields)
        .select()
        .single()

      if (error) throw error
      const created = normalizeProduct(data)
      products.value.unshift(created)
      if (created.featured_hero) applySingleFeaturedHero(created.id)
      return created
    }
  }

  async function setFeaturedHero(productId: string) {
    applySingleFeaturedHero(productId)

    if (!isSupabaseConfigured || !supabase) return

    await supabase
      .from('products')
      .update({ featured_hero: false })
      .neq('id', productId)

    const { error } = await supabase
      .from('products')
      .update({ featured_hero: true })
      .eq('id', productId)

    if (error) throw error
  }

  async function deleteProduct(id: string) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('products').delete().eq('id', id)
      if (error) throw error
    }
    products.value = products.value.filter((p) => p.id !== id)
  }

  async function createCategory(name: string) {
    const slug = slugify(name)
    const sort_order = categories.value.length + 1

    if (!isSupabaseConfigured || !supabase) {
      const cat: Category = { id: crypto.randomUUID(), name, slug, sort_order }
      categories.value.push(cat)
      return cat
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({ name, slug, sort_order })
      .select()
      .single()

    if (error) throw error
    categories.value.push(data as Category)
    return data as Category
  }

  return {
    categories,
    products,
    activeProducts,
    heroProduct,
    loading,
    initialized,
    fetchCatalog,
    getProductBySlug,
    uploadImage,
    saveProduct,
    setFeaturedHero,
    deleteProduct,
    createCategory,
  }
})