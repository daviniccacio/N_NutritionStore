<script setup lang="ts">
import {
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  LogOut,
  Package,
  Pencil,
  Plus,
  Receipt,
  Star,
  Store,
  Trash2,
  X,
} from 'lucide-vue-next'
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import AdminOrdersSection from '@/components/AdminOrdersSection.vue'
import { useAuthStore } from '@/stores/auth'
import { useCatalogStore } from '@/stores/catalog'
import type { Product } from '@/types/store'
import { formatBRLInput, parseBRLInput } from '@/utils/currency'
import { formatCurrency, STORE_CONFIG } from '@/utils/format'

const router = useRouter()
const auth = useAuthStore()
const catalog = useCatalogStore()

const activeTab = ref<'produtos' | 'pedidos'>('produtos')
const orderStats = ref({ total: 0, pending: 0 })
const isReceiptOpen = ref(false)

const search = ref('')
const filterCategory = ref('todos')
const newCategoryName = ref('')
const saving = ref(false)
const feedback = ref('')

// Edição rápida de preço com máscara
const editingPriceId = ref<string | null>(null)
const editingPriceMasked = ref('')

// Modal de criação / edição completa
const showModal = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  name: '',
  brand: '',
  category_id: '',
  spec_label: '',
  priceMasked: '',
  originalPriceMasked: '',
  badge: '',
  flavorsText: '',
  description: '',
  usage_instructions: '',
  image_url: '',
  gallery_urls: [] as string[],
  featured_hero: false,
  is_active: true,
  in_stock: true,
})

// Arquivos nativos selecionados no dispositivo
const mainImageFile = ref<File | null>(null)
const mainImagePreview = ref('')

const galleryFiles = ref<{ file: File; preview: string }[]>([])

onMounted(async () => {
  await catalog.fetchCatalog(true)
  if (!form.category_id && catalog.categories[0]) {
    form.category_id = catalog.categories[0].id
  }
})

const filteredProducts = computed(() => {
  return catalog.products.filter((p) => {
    const matchCat = filterCategory.value === 'todos' || p.category_slug === filterCategory.value
    const q = search.value.trim().toLowerCase()
    const matchQuery =
      !q || p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)
    return matchCat && matchQuery
  })
})

function notify(msg: string) {
  feedback.value = msg
  setTimeout(() => {
    if (feedback.value === msg) feedback.value = ''
  }, 3200)
}

function handleOrderStats(payload: { total: number; pending: number }) {
  orderStats.value = payload
}

function startQuickPriceEdit(product: Product) {
  editingPriceId.value = product.id
  editingPriceMasked.value = formatBRLInput(Number(product.price))
}

function onQuickPriceInput(event: Event) {
  const input = event.target as HTMLInputElement
  editingPriceMasked.value = formatBRLInput(input.value)
}

async function saveQuickPrice(product: Product) {
  const parsed = parseBRLInput(editingPriceMasked.value)
  if (parsed <= 0) return

  await catalog.saveProduct({
    ...product,
    price: parsed,
  })
  editingPriceId.value = null
  notify(`Preço de "${product.name}" atualizado!`)
}

async function toggleActive(product: Product) {
  await catalog.saveProduct({
    ...product,
    is_active: !product.is_active,
  })
  notify(
    !product.is_active
      ? `"${product.name}" publicado na vitrine.`
      : `"${product.name}" ocultado da vitrine.`,
  )
}

async function toggleFeatured(product: Product) {
  if (product.featured_hero) {
    await catalog.saveProduct({ ...product, featured_hero: false })
    notify(`"${product.name}" removido do destaque da Home.`)
  } else {
    await catalog.setFeaturedHero(product.id)
    notify(`"${product.name}" agora é o único destaque da Home!`)
  }
}

function resetFileInputs() {
  mainImageFile.value = null
  mainImagePreview.value = ''
  galleryFiles.value = []
}

function openCreateModal() {
  editingId.value = null
  resetFileInputs()
  Object.assign(form, {
    name: '',
    brand: '',
    category_id: catalog.categories[0]?.id || '',
    spec_label: '',
    priceMasked: '',
    originalPriceMasked: '',
    badge: '',
    flavorsText: 'Chocolate, Baunilha',
    description: '',
    usage_instructions: '',
    image_url: '',
    gallery_urls: [],
    featured_hero: false,
    is_active: true,
    in_stock: true,
  })
  showModal.value = true
}

function openEditModal(product: Product) {
  editingId.value = product.id
  resetFileInputs()
  Object.assign(form, {
    name: product.name,
    brand: product.brand,
    category_id: product.category_id,
    spec_label: product.spec_label,
    priceMasked: formatBRLInput(Number(product.price)),
    originalPriceMasked: product.original_price ? formatBRLInput(Number(product.original_price)) : '',
    badge: product.badge || '',
    flavorsText: product.flavors.join(', '),
    description: product.description,
    usage_instructions: product.usage_instructions || '',
    image_url: product.image_url,
    gallery_urls: [...(product.gallery_urls ?? [])],
    featured_hero: product.featured_hero,
    is_active: product.is_active,
    in_stock: product.in_stock,
  })
  mainImagePreview.value = product.image_url
  showModal.value = true
}

function onFormPriceInput(field: 'priceMasked' | 'originalPriceMasked', event: Event) {
  const input = event.target as HTMLInputElement
  form[field] = formatBRLInput(input.value)
}

function onSelectMainImage(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  mainImageFile.value = file
  mainImagePreview.value = URL.createObjectURL(file)
}

function onSelectGalleryImages(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  for (const file of files) {
    galleryFiles.value.push({
      file,
      preview: URL.createObjectURL(file),
    })
  }
  input.value = ''
}

function removeExistingGalleryUrl(index: number) {
  form.gallery_urls.splice(index, 1)
}

function removeNewGalleryFile(index: number) {
  galleryFiles.value.splice(index, 1)
}

async function handleSaveProduct() {
  const parsedPrice = parseBRLInput(form.priceMasked)
  const parsedOriginalPrice = parseBRLInput(form.originalPriceMasked)

  if (!form.name.trim() || !form.brand.trim() || parsedPrice <= 0) {
    notify('Preencha nome, marca e um preço válido.')
    return
  }

  if (!mainImageFile.value && !form.image_url) {
    notify('Selecione uma imagem principal do dispositivo.')
    return
  }

  saving.value = true
  try {
    let finalImageUrl = form.image_url
    if (mainImageFile.value) {
      finalImageUrl = await catalog.uploadImage(mainImageFile.value, 'products')
    }

    const uploadedGalleryUrls: string[] = [...form.gallery_urls]
    for (const item of galleryFiles.value) {
      const url = await catalog.uploadImage(item.file, 'gallery')
      uploadedGalleryUrls.push(url)
    }

    const flavors = form.flavorsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

    await catalog.saveProduct({
      id: editingId.value || undefined,
      name: form.name.trim(),
      brand: form.brand.trim(),
      category_id: form.category_id,
      spec_label: form.spec_label.trim() || 'Unidade',
      price: parsedPrice,
      original_price: parsedOriginalPrice > 0 ? parsedOriginalPrice : null,
      badge: form.badge.trim() || null,
      flavors: flavors.length ? flavors : ['Padrão'],
      description: form.description.trim(),
      usage_instructions: form.usage_instructions.trim() || null,
      image_url: finalImageUrl,
      gallery_urls: uploadedGalleryUrls,
      featured_hero: form.featured_hero,
      is_active: form.is_active,
      in_stock: form.in_stock,
    })

    showModal.value = false
    notify(editingId.value ? 'Produto atualizado!' : 'Novo suplemento cadastrado!')
  } finally {
    saving.value = false
  }
}

async function handleDelete(product: Product) {
  if (!window.confirm(`Excluir "${product.name}" permanentemente?`)) return
  await catalog.deleteProduct(product.id)
  notify('Produto removido do catálogo.')
}

async function handleAddCategory() {
  if (!newCategoryName.value.trim()) return
  await catalog.createCategory(newCategoryName.value.trim())
  newCategoryName.value = ''
  notify('Nova categoria adicionada!')
}

async function handleLogout() {
  await auth.signOut()
  router.push('/admin/login')
}
</script>

<template>
  <div
    class="admin-font min-h-screen bg-zinc-50"
    :class="{ 'print:hidden': isReceiptOpen }"
  >
    <header class="sticky top-0 z-20 border-b border-zinc-200 bg-white/95 backdrop-blur-md">
      <div class="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div class="flex min-w-0 items-center gap-3.5">
          <img
            src="/images/logo-nutrition.png"
            :alt="STORE_CONFIG.name"
            class="h-11 w-auto shrink-0 object-contain mix-blend-multiply sm:h-12"
          />
          <span aria-hidden="true" class="hidden h-7 w-px bg-zinc-200 sm:block" />
          <div class="hidden min-w-0 sm:block">
            <h1 class="truncate text-sm font-black text-zinc-900">Painel do Gerente</h1>
            <p class="truncate text-xs text-zinc-500">
              Catálogo, preços, destaques e notas de pedido
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-2.5">
          <RouterLink
            to="/"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 transition hover:bg-zinc-50"
          >
            <Store class="h-3.5 w-3.5" />
            <span>Ver loja</span>
          </RouterLink>
          <button
            type="button"
            class="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800"
            @click="handleLogout"
          >
            <LogOut class="h-3.5 w-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <!-- FEEDBACK GLOBAL -->
      <div
        v-if="feedback"
        class="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
      >
        {{ feedback }}
      </div>

      <!-- NAVEGAÇÃO POR ABAS -->
      <div
        role="tablist"
        aria-label="Seções do painel"
        class="inline-flex w-full gap-1.5 rounded-2xl border border-zinc-200 bg-white p-1.5 sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'produtos'"
          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition sm:flex-none"
          :class="
            activeTab === 'produtos'
              ? 'bg-zinc-900 text-white shadow-xs'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
          "
          @click="activeTab = 'produtos'"
        >
          <Package class="h-4 w-4" />
          <span>Produtos</span>
          <span
            class="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
            :class="
              activeTab === 'produtos' ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-700'
            "
          >
            {{ catalog.products.length }}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'pedidos'"
          class="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition sm:flex-none"
          :class="
            activeTab === 'pedidos'
              ? 'bg-zinc-900 text-white shadow-xs'
              : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
          "
          @click="activeTab = 'pedidos'"
        >
          <Receipt class="h-4 w-4" />
          <span>Pedidos / Notas</span>
          <span
            v-if="orderStats.pending > 0"
            class="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-black text-zinc-950"
            :title="`${orderStats.pending} aguardando retorno no WhatsApp`"
          >
            {{ orderStats.pending }}
          </span>
          <span
            v-else
            class="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
            :class="
              activeTab === 'pedidos' ? 'bg-white/20 text-white' : 'bg-zinc-100 text-zinc-700'
            "
          >
            {{ orderStats.total }}
          </span>
        </button>
      </div>

      <!-- ABA 1: PRODUTOS -->
      <section v-show="activeTab === 'produtos'" class="space-y-6">
        <!-- RESUMO E NOVA CATEGORIA -->
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="rounded-2xl border border-zinc-200 bg-white p-5">
            <p class="text-xs font-bold text-zinc-500 uppercase">Total de produtos</p>
            <p class="mt-1 text-3xl font-black text-zinc-900">{{ catalog.products.length }}</p>
          </div>

          <div class="rounded-2xl border border-zinc-200 bg-white p-5">
            <p class="text-xs font-bold text-zinc-500 uppercase">Ativos na vitrine</p>
            <p class="mt-1 text-3xl font-black text-emerald-600">
              {{ catalog.activeProducts.length }}
            </p>
          </div>

          <form
            class="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5"
            @submit.prevent="handleAddCategory"
          >
            <label class="text-xs font-bold text-zinc-500 uppercase">Nova categoria</label>
            <div class="mt-2 flex gap-2">
              <input
                v-model="newCategoryName"
                type="text"
                placeholder="Ex.: Termogênicos"
                class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                class="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-800"
              >
                <FolderPlus class="h-3.5 w-3.5" />
                <span>Criar</span>
              </button>
            </div>
          </form>
        </div>

        <!-- BARRA DE FILTRO E NOVO PRODUTO -->
        <div
          class="flex flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex flex-1 flex-wrap items-center gap-3">
            <input
              v-model="search"
              type="search"
              placeholder="Buscar produto ou marca..."
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-500 sm:w-64"
            />

            <select
              v-model="filterCategory"
              class="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-medium text-zinc-700 outline-none focus:border-emerald-500"
            >
              <option value="todos">Todas as categorias</option>
              <option v-for="cat in catalog.categories" :key="cat.id" :value="cat.slug">
                {{ cat.name }}
              </option>
            </select>
          </div>

          <button
            type="button"
            class="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
            @click="openCreateModal"
          >
            <Plus class="h-4 w-4" />
            <span>Novo produto</span>
          </button>
        </div>

        <!-- TABELA DE PRODUTOS -->
        <div class="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-500 uppercase">
                <tr>
                  <th class="px-4 py-3.5">Produto</th>
                  <th class="px-4 py-3.5">Categoria</th>
                  <th class="px-4 py-3.5">Preço (edição rápida)</th>
                  <th class="px-4 py-3.5">Destaque Home</th>
                  <th class="px-4 py-3.5">Visibilidade</th>
                  <th class="px-4 py-3.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-zinc-100">
                <tr
                  v-for="product in filteredProducts"
                  :key="product.id"
                  class="transition hover:bg-zinc-50/70"
                >
                  <td class="px-4 py-3.5">
                    <div class="flex items-center gap-3">
                      <img
                        :src="product.image_url"
                        :alt="product.name"
                        class="h-12 w-12 rounded-xl border border-zinc-200 object-cover"
                      />
                      <div>
                        <p class="font-bold text-zinc-900">{{ product.name }}</p>
                        <p class="text-xs text-zinc-500">
                          {{ product.brand }} · {{ product.spec_label }}
                          <span v-if="product.gallery_urls?.length" class="ml-1 text-emerald-600">
                            · +{{ product.gallery_urls.length }} fotos
                          </span>
                        </p>
                      </div>
                    </div>
                  </td>

                  <td class="px-4 py-3.5">
                    <span class="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-700">
                      {{ product.category_name }}
                    </span>
                  </td>

                  <td class="px-4 py-3.5">
                    <div v-if="editingPriceId === product.id" class="flex items-center gap-1.5">
                      <input
                        :value="editingPriceMasked"
                        type="text"
                        inputmode="numeric"
                        class="w-28 rounded-lg border border-emerald-500 px-2.5 py-1 text-sm font-bold text-zinc-900 outline-none"
                        @input="onQuickPriceInput"
                        @keyup.enter="saveQuickPrice(product)"
                      />
                      <button
                        type="button"
                        class="grid h-7 w-7 place-items-center rounded-lg bg-emerald-600 text-white"
                        @click="saveQuickPrice(product)"
                      >
                        <Check class="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      v-else
                      type="button"
                      class="group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-bold text-zinc-900 hover:bg-zinc-100"
                      title="Clique para editar preço rápido"
                      @click="startQuickPriceEdit(product)"
                    >
                      <span>{{ formatCurrency(product.price) }}</span>
                      <Pencil class="h-3 w-3 text-zinc-400 group-hover:text-emerald-600" />
                    </button>
                  </td>

                  <td class="px-4 py-3.5">
                    <label class="inline-flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        :checked="product.featured_hero"
                        class="h-4 w-4 rounded accent-emerald-600"
                        @change="toggleFeatured(product)"
                      />
                      <span
                        class="inline-flex items-center gap-1 text-xs font-bold"
                        :class="product.featured_hero ? 'text-amber-600' : 'text-zinc-400'"
                      >
                        <Star
                          class="h-3.5 w-3.5"
                          :class="product.featured_hero ? 'fill-amber-400 text-amber-500' : ''"
                        />
                        <span>{{ product.featured_hero ? 'Fixado' : 'Fixar' }}</span>
                      </span>
                    </label>
                  </td>

                  <td class="px-4 py-3.5">
                    <button
                      type="button"
                      class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition"
                      :class="
                        product.is_active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-zinc-200 text-zinc-600'
                      "
                      @click="toggleActive(product)"
                    >
                      <Eye v-if="product.is_active" class="h-3.5 w-3.5" />
                      <EyeOff v-else class="h-3.5 w-3.5" />
                      <span>{{ product.is_active ? 'Ativo na loja' : 'Oculto' }}</span>
                    </button>
                  </td>

                  <td class="px-4 py-3.5 text-right">
                    <div class="inline-flex items-center gap-2">
                      <button
                        type="button"
                        class="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
                        @click="openEditModal(product)"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        class="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        @click="handleDelete(product)"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- ABA 2: PEDIDOS / NOTAS -->
      <div v-show="activeTab === 'pedidos'">
        <AdminOrdersSection
          @stats="handleOrderStats"
          @receipt-open="isReceiptOpen = $event"
          @notify="notify"
        />
      </div>
    </main>

    <!-- MODAL DE CRIAÇÃO / EDIÇÃO DE PRODUTO -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div class="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <div class="flex items-center justify-between border-b border-zinc-200 pb-4">
          <h2 class="text-xl font-black text-zinc-900">
            {{ editingId ? 'Editar suplemento' : 'Cadastrar novo suplemento' }}
          </h2>
          <button
            type="button"
            class="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
            @click="showModal = false"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <form class="mt-5 space-y-5" @submit.prevent="handleSaveProduct">
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
                Nome do produto *
              </label>
              <input
                v-model="form.name"
                type="text"
                required
                placeholder="Ex.: Whey Protein Concentrado"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">Marca *</label>
              <input
                v-model="form.brand"
                type="text"
                required
                placeholder="Ex.: Growth"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">Categoria *</label>
              <select
                v-model="form.category_id"
                required
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              >
                <option v-for="cat in catalog.categories" :key="cat.id" :value="cat.id">
                  {{ cat.name }}
                </option>
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
                Peso / Medida *
              </label>
              <input
                v-model="form.spec_label"
                type="text"
                required
                placeholder="Ex.: 1kg · Chocolate"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
                Selo (opcional)
              </label>
              <input
                v-model="form.badge"
                type="text"
                placeholder="Ex.: Mais vendido"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <!-- MÁSCARA DE PREÇO BRL -->
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
                Preço de venda *
              </label>
              <input
                :value="form.priceMasked"
                type="text"
                inputmode="numeric"
                required
                placeholder="R$ 0,00"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm font-bold text-zinc-900 outline-none focus:border-emerald-500"
                @input="onFormPriceInput('priceMasked', $event)"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
                Preço original / riscado (opcional)
              </label>
              <input
                :value="form.originalPriceMasked"
                type="text"
                inputmode="numeric"
                placeholder="R$ 0,00"
                class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-700 outline-none focus:border-emerald-500"
                @input="onFormPriceInput('originalPriceMasked', $event)"
              />
            </div>
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
              Sabores / variações (separados por vírgula)
            </label>
            <input
              v-model="form.flavorsText"
              type="text"
              placeholder="Chocolate, Baunilha, Morango"
              class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">Descrição</label>
            <textarea
              v-model="form.description"
              rows="2"
              placeholder="Benefícios, composição e diferenciais..."
              class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label class="mb-1 block text-xs font-bold text-zinc-700 uppercase">
              Modo de uso (opcional)
            </label>
            <input
              v-model="form.usage_instructions"
              type="text"
              placeholder="Ex.: Diluir 30g em 200ml de água após o treino."
              class="w-full rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <!-- INPUTS NATIVOS DE IMAGEM DO DISPOSITIVO -->
          <div class="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4">
            <p class="text-xs font-bold tracking-wider text-zinc-700 uppercase">
              Imagens do produto (escolher do dispositivo)
            </p>

            <!-- FOTO PRINCIPAL -->
            <div class="space-y-2">
              <span class="block text-xs font-semibold text-zinc-600">
                1. Imagem principal (capa) *
              </span>
              <label class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-zinc-300 bg-white p-4 text-center transition hover:border-emerald-500">
                <img
                  v-if="mainImagePreview"
                  :src="mainImagePreview"
                  alt="Prévia principal"
                  class="h-24 w-24 rounded-xl object-cover"
                />
                <ImagePlus v-else class="h-7 w-7 text-emerald-600" />
                <span class="text-xs font-bold text-zinc-800">
                  {{ mainImagePreview ? 'Trocar foto principal' : 'Escolher imagem do dispositivo' }}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  class="hidden"
                  @change="onSelectMainImage"
                />
              </label>
            </div>

            <!-- FOTOS EXTRAS PARA O CARROSSEL -->
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-zinc-600">
                  2. Fotos extras do carrossel (opcional)
                </span>
                <label class="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-zinc-800">
                  <Plus class="h-3.5 w-3.5" />
                  <span>Adicionar fotos</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    class="hidden"
                    @change="onSelectGalleryImages"
                  />
                </label>
              </div>

              <div
                v-if="form.gallery_urls.length || galleryFiles.length"
                class="flex flex-wrap gap-2.5 pt-1"
              >
                <div
                  v-for="(url, idx) in form.gallery_urls"
                  :key="url + idx"
                  class="relative h-16 w-16 overflow-hidden rounded-xl border border-zinc-200 bg-white"
                >
                  <img :src="url" alt="Foto galeria" class="h-full w-full object-cover" />
                  <button
                    type="button"
                    class="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/75 text-white"
                    @click="removeExistingGalleryUrl(idx)"
                  >
                    <X class="h-3 w-3" />
                  </button>
                </div>

                <div
                  v-for="(item, idx) in galleryFiles"
                  :key="item.preview"
                  class="relative h-16 w-16 overflow-hidden rounded-xl border border-emerald-400 bg-white"
                >
                  <img :src="item.preview" alt="Nova foto galeria" class="h-full w-full object-cover" />
                  <button
                    type="button"
                    class="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/75 text-white"
                    @click="removeNewGalleryFile(idx)"
                  >
                    <X class="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-6 pt-1">
            <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-700">
              <input
                v-model="form.featured_hero"
                type="checkbox"
                class="h-4 w-4 rounded accent-emerald-600"
              />
              <span>Destaque principal da Home (desmarca os demais)</span>
            </label>

            <label class="flex cursor-pointer items-center gap-2 text-sm font-medium text-zinc-700">
              <input
                v-model="form.is_active"
                type="checkbox"
                class="h-4 w-4 rounded accent-emerald-600"
              />
              <span>Ativo na vitrine</span>
            </label>
          </div>

          <div class="flex justify-end gap-3 border-t border-zinc-200 pt-4">
            <button
              type="button"
              class="rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-bold text-zinc-700 hover:bg-zinc-50"
              @click="showModal = false"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {{ saving ? 'Salvando...' : 'Salvar produto' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-font {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
}
</style>