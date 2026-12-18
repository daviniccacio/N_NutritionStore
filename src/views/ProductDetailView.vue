<script setup lang="ts">
import { ArrowLeft, Check, MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ProductImageCarousel from '@/components/ProductImageCarousel.vue'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { buildProductWhatsappUrl, formatCurrency } from '@/utils/format'

const route = useRoute()
const catalog = useCatalogStore()
const cart = useCartStore()

const selectedFlavor = ref('')
const quantity = ref(1)

onMounted(async () => {
  if (!catalog.initialized) {
    await catalog.fetchCatalog(false)
  }
})

const product = computed(() => catalog.getProductBySlug(String(route.params.slug || '')))

watch(
  product,
  (item) => {
    if (item) {
      selectedFlavor.value = item.flavors?.[0] || 'Padrão'
      quantity.value = 1
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  },
  { immediate: true }
)

// Sugestões de compras: prioriza a mesma categoria e completa com outros ativos (até 4)
const relatedProducts = computed(() => {
  if (!product.value) return []
  const others = catalog.activeProducts.filter((p) => p.id !== product.value?.id)
  const sameCategory = others.filter((p) => p.category_slug === product.value?.category_slug)
  const differentCategory = others.filter((p) => p.category_slug !== product.value?.category_slug)
  return [...sameCategory, ...differentCategory].slice(0, 4)
})

const whatsappDirectUrl = computed(() => {
  if (!product.value) return '#'
  return buildProductWhatsappUrl(product.value, selectedFlavor.value, quantity.value)
})

function addToCart() {
  if (!product.value) return
  cart.addItem(product.value, selectedFlavor.value, quantity.value)
}
</script>

<template>
  <main class="mx-auto max-w-5xl space-y-12 px-4 py-8 sm:px-6">
    <div>
      <RouterLink
        to="/"
        class="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-zinc-600 transition hover:text-zinc-900"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>Voltar ao catálogo</span>
      </RouterLink>

      <div
        v-if="product"
        class="grid gap-8 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-10 md:grid-cols-2"
      >
        <!-- CARROSSEL DE IMAGENS -->
        <ProductImageCarousel
          :main-image="product.image_url"
          :gallery-images="product.gallery_urls"
          :nutrition-image="product.nutrition_image_url"
          :product-name="product.name"
        />

        <!-- INFORMAÇÕES DO PRODUTO -->
        <div class="flex flex-col justify-between space-y-6">
          <div class="space-y-4">
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 uppercase">
                {{ product.brand }}
              </span>
              <span class="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold text-zinc-600">
                {{ product.category_name }}
              </span>
              <span
                v-if="product.badge"
                class="rounded-full bg-zinc-900 px-3 py-1 text-xs font-bold text-white"
              >
                {{ product.badge }}
              </span>
            </div>

            <h1 class="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl">
              {{ product.name }}
            </h1>

            <p class="text-sm font-medium text-zinc-500">
              {{ product.spec_label }}
            </p>

            <div class="flex items-baseline gap-3 pt-1">
              <span class="text-3xl font-black text-zinc-900">
                {{ formatCurrency(product.price) }}
              </span>
              <span v-if="product.original_price" class="text-sm text-zinc-400 line-through">
                {{ formatCurrency(product.original_price) }}
              </span>
            </div>

            <p class="text-sm leading-relaxed text-zinc-600">
              {{ product.description }}
            </p>

            <div v-if="product.flavors?.length" class="space-y-2 pt-2">
              <label class="block text-xs font-bold tracking-wider text-zinc-700 uppercase">
                Escolha o sabor / variação
              </label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="flavor in product.flavors"
                  :key="flavor"
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition"
                  :class="
                    selectedFlavor === flavor
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                  "
                  @click="selectedFlavor = flavor"
                >
                  <Check v-if="selectedFlavor === flavor" class="h-3.5 w-3.5 text-emerald-600" />
                  <span>{{ flavor }}</span>
                </button>
              </div>
            </div>

            <div class="space-y-2 pt-2">
              <label class="block text-xs font-bold tracking-wider text-zinc-700 uppercase">
                Quantidade
              </label>
              <div class="inline-flex items-center rounded-xl border border-zinc-200 bg-zinc-50 p-1">
                <button
                  type="button"
                  class="grid h-9 w-9 place-items-center rounded-lg text-zinc-700 transition hover:bg-white"
                  @click="quantity = Math.max(1, quantity - 1)"
                >
                  <Minus class="h-4 w-4" />
                </button>
                <span class="min-w-10 text-center text-sm font-black text-zinc-900">
                  {{ quantity }}
                </span>
                <button
                  type="button"
                  class="grid h-9 w-9 place-items-center rounded-lg text-zinc-700 transition hover:bg-white"
                  @click="quantity++"
                >
                  <Plus class="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              v-if="product.usage_instructions"
              class="rounded-2xl border border-zinc-200/80 bg-zinc-50 p-4"
            >
              <p class="text-xs font-bold text-zinc-800 uppercase">Sugestão de uso</p>
              <p class="mt-1 text-xs leading-relaxed text-zinc-600">
                {{ product.usage_instructions }}
              </p>
            </div>
          </div>

          <div class="space-y-2.5 pt-4">
            <button
              type="button"
              class="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
              @click="addToCart"
            >
              <ShoppingBag class="h-4 w-4" />
              <span>Adicionar ao carrinho</span>
            </button>

            <a
              :href="whatsappDirectUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-200 bg-white py-3 text-sm font-bold text-zinc-800 transition hover:bg-zinc-50"
            >
              <MessageCircle class="h-4 w-4 text-emerald-600" />
              <span>Comprar direto no WhatsApp</span>
            </a>
          </div>
        </div>
      </div>

      <div v-else class="rounded-3xl border border-zinc-200 bg-white p-12 text-center">
        <p class="text-lg font-bold text-zinc-900">Produto não encontrado</p>
        <RouterLink
          to="/"
          class="mt-4 inline-block rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white"
        >
          Voltar para a loja
        </RouterLink>
      </div>
    </div>

    <!-- SUGESTÕES DE COMPRAS / PRODUTOS RELACIONADOS -->
    <section v-if="product && relatedProducts.length" class="space-y-5">
      <div>
        <p class="text-xs font-bold tracking-wider text-emerald-600 uppercase">
          Combine seu pedido
        </p>
        <h2 class="text-2xl font-black tracking-tight text-zinc-900">
          Você também pode gostar
        </h2>
      </div>

      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="item in relatedProducts"
          :key="item.id"
          class="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 bg-white transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
        >
          <div>
            <RouterLink
              :to="`/produto/${item.slug}`"
              class="relative block aspect-square overflow-hidden bg-zinc-100"
            >
              <img
                :src="item.image_url"
                :alt="item.name"
                loading="lazy"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span
                v-if="item.badge"
                class="absolute top-3 left-3 rounded-full bg-zinc-900/90 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs"
              >
                {{ item.badge }}
              </span>
            </RouterLink>

            <div class="space-y-1 p-4">
              <p class="text-xs font-bold tracking-wider text-emerald-600 uppercase">
                {{ item.brand }}
              </p>
              <RouterLink
                :to="`/produto/${item.slug}`"
                class="line-clamp-1 text-base font-extrabold text-zinc-900 transition hover:text-emerald-700"
              >
                {{ item.name }}
              </RouterLink>
              <p class="text-xs text-zinc-500">
                {{ item.spec_label }}
              </p>
            </div>
          </div>

          <div class="space-y-3 px-4 pb-4">
            <div class="flex items-baseline gap-2">
              <span class="text-lg font-black text-zinc-900">
                {{ formatCurrency(item.price) }}
              </span>
              <span v-if="item.original_price" class="text-xs text-zinc-400 line-through">
                {{ formatCurrency(item.original_price) }}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98]"
                @click="cart.addItem(item)"
              >
                <ShoppingBag class="h-3.5 w-3.5" />
                <span>+ Carrinho</span>
              </button>

              <RouterLink
                :to="`/produto/${item.slug}`"
                class="rounded-xl border border-zinc-200 px-3 py-2.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
              >
                Ver
              </RouterLink>
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>