<script setup lang="ts">
import {
  ArrowLeft,
  Check,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ProductImageCarousel from '@/components/ProductImageCarousel.vue'
import WhatsAppIcon from '@/components/WhatsAppIcon.vue'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { buildProductWhatsappUrl, formatCurrency, STORE_CONFIG } from '@/utils/format'

const route = useRoute()
const catalog = useCatalogStore()
const cart = useCartStore()

const selectedFlavor = ref('')
const quantity = ref(1)
const addedToCart = ref(false)
let addedTimer: ReturnType<typeof setTimeout> | null = null

onMounted(async () => {
  if (!catalog.initialized) {
    await catalog.fetchCatalog(false)
  }
})

onUnmounted(() => {
  if (addedTimer) clearTimeout(addedTimer)
})

const product = computed(() => catalog.getProductBySlug(String(route.params.slug || '')))

watch(
  product,
  (item) => {
    if (addedTimer) {
      clearTimeout(addedTimer)
      addedTimer = null
    }
    addedToCart.value = false

    if (item) {
      selectedFlavor.value = item.flavors?.[0] || 'Padrão'
      quantity.value = 1
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  },
  { immediate: true },
)

const discountPercent = computed(() => {
  if (!product.value?.original_price) return 0
  const current = Number(product.value.price)
  const original = Number(product.value.original_price)
  if (!original || original <= current) return 0
  return Math.round(((original - current) / original) * 100)
})

const subtotal = computed(() => {
  if (!product.value) return 0
  return Number(product.value.price) * quantity.value
})

const projectedCartTotal = computed(() => cart.subtotal + subtotal.value)

const freeShippingStatus = computed(() => {
  const min = Number(STORE_CONFIG.freeShippingMin)
  const missingAfterAdd = Math.max(0, Number((min - projectedCartTotal.value).toFixed(2)))

  // 1. O carrinho já atingiu o mínimo antes mesmo desta adição
  if (cart.subtotal >= min) {
    return {
      unlocked: true,
      title: 'Frete grátis liberado no carrinho',
      message: 'Seu pedido já atingiu o mínimo (ou retire sem custo).',
    }
  }

  // 2. Somando a escolha atual ao carrinho, bate o mínimo
  if (missingAfterAdd === 0) {
    return {
      unlocked: true,
      title:
        cart.subtotal > 0 ? 'Frete grátis garantido nesta adição' : 'Frete grátis liberado na região',
      message:
        cart.subtotal > 0
          ? `Você já tem ${formatCurrency(cart.subtotal)} no carrinho. Adicionando mais esta escolha, libera frete grátis.`
          : 'Com essa quantidade, você já ganha frete grátis (ou retire sem custo).',
    }
  }

  // 3. Ainda falta valor para atingir o frete grátis
  return {
    unlocked: false,
    title: 'Entrega rápida ou retirada',
    message:
      cart.subtotal > 0
        ? `No carrinho: ${formatCurrency(cart.subtotal)}. Somando esta escolha, faltam ${formatCurrency(missingAfterAdd)} para frete grátis.`
        : `Levando esta escolha, faltam ${formatCurrency(missingAfterAdd)} para frete grátis (ou retire sem custo).`,
  }
})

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
  addedToCart.value = true

  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedToCart.value = false
    addedTimer = null
  }, 1500)
}
</script>

<template>
  <main class="mx-auto max-w-7xl space-y-16 px-4 pt-6 pb-16 sm:px-6 sm:pt-8 lg:px-8">
    <div class="space-y-6">
      <!-- TOPO: VOLTAR AO CATÁLOGO + BREADCRUMB -->
      <nav
        aria-label="Navegação do produto"
        class="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-zinc-200/70 pb-4 text-sm"
      >
        <RouterLink
          to="/#catalogo"
          class="inline-flex min-h-9 items-center gap-1.5 font-bold text-zinc-700 transition hover:text-emerald-600 focus-visible:underline focus-visible:outline-none"
        >
          <ArrowLeft class="h-4 w-4 shrink-0" />
          <span>Voltar ao catálogo</span>
        </RouterLink>

        <template v-if="product">
          <span aria-hidden="true" class="hidden h-4 w-px bg-zinc-200 sm:inline-block" />

          <div class="hidden items-center gap-2 text-xs text-zinc-500 sm:flex">
            <RouterLink
              to="/#catalogo"
              class="transition hover:text-emerald-600 focus-visible:underline focus-visible:outline-none"
            >
              Catálogo
            </RouterLink>
            <span aria-hidden="true" class="text-zinc-300">/</span>
            <span class="font-medium text-zinc-600">{{ product.category_name }}</span>
            <span aria-hidden="true" class="text-zinc-300">/</span>
            <span class="max-w-56 truncate font-semibold text-zinc-900">{{ product.name }}</span>
          </div>
        </template>
      </nav>

      <!-- PRODUTO: LAYOUT AMPLO DE 3 COLUNAS NO DESKTOP -->
      <div
        v-if="product"
        class="grid grid-cols-1 gap-8 md:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px] lg:items-start lg:gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_340px] xl:gap-12"
      >
        <!-- COLUNA 1: GALERIA DE IMAGENS -->
        <div class="min-w-0">
          <ProductImageCarousel
            :main-image="product.image_url"
            :gallery-images="product.gallery_urls"
            :nutrition-image="product.nutrition_image_url"
            :product-name="product.name"
          />
        </div>

        <!-- COLUNA 2: INFORMAÇÕES DO PRODUTO -->
        <div class="min-w-0 space-y-6 lg:pt-1">
          <!-- Badges + Título -->
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <span
                class="rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold tracking-wide text-emerald-700 uppercase"
              >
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

            <h1
              class="text-2xl font-black tracking-tight text-zinc-900 sm:text-3xl xl:text-[2rem] xl:leading-tight"
            >
              {{ product.name }}
            </h1>

            <p class="text-sm font-medium text-zinc-500">
              {{ product.spec_label }}
            </p>
          </div>

          <!-- Preço -->
          <div class="space-y-1">
            <div
              v-if="product.original_price && Number(product.original_price) > Number(product.price)"
              class="flex items-center gap-2"
            >
              <span class="text-sm text-zinc-400 line-through">
                {{ formatCurrency(product.original_price) }}
              </span>
              <span
                v-if="discountPercent > 0"
                class="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700"
              >
                {{ discountPercent }}% OFF
              </span>
            </div>

            <p class="text-3xl font-black tracking-tight text-zinc-900 sm:text-4xl">
              {{ formatCurrency(product.price) }}
            </p>
            <p class="text-xs font-medium text-zinc-500">
              Pix, cartão na entrega ou retirada e dinheiro.
            </p>
          </div>

          <!-- Sabores / Variações -->
          <div
            v-if="product.flavors?.length"
            class="space-y-2.5 border-t border-zinc-200/70 pt-5"
          >
            <p class="text-xs font-bold tracking-wider text-zinc-700 uppercase">
              Sabor / variação:
              <span class="ml-1 font-extrabold text-zinc-900 normal-case">
                {{ selectedFlavor }}
              </span>
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="flavor in product.flavors"
                :key="flavor"
                type="button"
                class="inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
                :class="
                  selectedFlavor === flavor
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-2xs'
                    : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50'
                "
                @click="selectedFlavor = flavor"
              >
                <Check v-if="selectedFlavor === flavor" class="h-3.5 w-3.5 text-emerald-600" />
                <span>{{ flavor }}</span>
              </button>
            </div>
          </div>

          <!-- Descrição e Sugestão de Uso -->
          <div class="space-y-5 border-t border-zinc-200/70 pt-5">
            <div v-if="product.description" class="space-y-2">
              <h2 class="text-xs font-bold tracking-wider text-zinc-900 uppercase">
                Sobre o produto
              </h2>
              <p class="text-sm leading-relaxed text-zinc-600">
                {{ product.description }}
              </p>
            </div>

            <div
              v-if="product.usage_instructions"
              class="rounded-2xl border border-zinc-200/80 bg-zinc-50/80 p-4"
            >
              <h2 class="text-xs font-bold tracking-wider text-zinc-800 uppercase">
                Sugestão de uso
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-zinc-600">
                {{ product.usage_instructions }}
              </p>
            </div>
          </div>
        </div>

        <!-- COLUNA 3: BOX DE COMPRA (STICKY NO DESKTOP) -->
        <aside class="lg:sticky lg:top-24">
          <div class="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
            <!-- Status de entrega / retirada -->
            <div class="space-y-1 border-b border-zinc-100 pb-4">
              <div class="flex items-start gap-2.5">
                <Truck class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div class="space-y-0.5">
                  <p
                    class="text-sm font-extrabold"
                    :class="freeShippingStatus.unlocked ? 'text-emerald-700' : 'text-zinc-900'"
                  >
                    {{ freeShippingStatus.title }}
                  </p>
                  <p class="text-xs leading-relaxed text-zinc-500">
                    {{ freeShippingStatus.message }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Quantidade + Subtotal -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold tracking-wider text-zinc-700 uppercase">
                  Quantidade
                </span>
                <span v-if="quantity > 1" class="text-xs font-bold text-zinc-500">
                  Total:
                  <strong class="text-zinc-900">{{ formatCurrency(subtotal) }}</strong>
                </span>
              </div>

              <div
                class="inline-flex w-full items-center justify-between rounded-xl border border-zinc-200 bg-zinc-50 p-1"
              >
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  class="grid h-10 w-10 place-items-center rounded-lg text-zinc-700 transition hover:bg-white active:scale-95 disabled:opacity-40"
                  :disabled="quantity <= 1"
                  @click="quantity = Math.max(1, quantity - 1)"
                >
                  <Minus class="h-4 w-4" />
                </button>
                <span class="min-w-12 text-center text-sm font-black text-zinc-900">
                  {{ quantity }} {{ quantity === 1 ? 'unidade' : 'unidades' }}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  class="grid h-10 w-10 place-items-center rounded-lg text-zinc-700 transition hover:bg-white active:scale-95"
                  @click="quantity++"
                >
                  <Plus class="h-4 w-4" />
                </button>
              </div>
            </div>

            <!-- Botões de ação -->
            <div class="space-y-2.5">
              <button
                type="button"
                class="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold text-white shadow-xs transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
                :class="
                  addedToCart
                    ? 'bg-emerald-700 hover:bg-emerald-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                "
                @click="addToCart"
              >
                <Check v-if="addedToCart" class="h-4 w-4" />
                <ShoppingBag v-else class="h-4 w-4" />
                <span>{{ addedToCart ? 'Adicionado ao carrinho!' : 'Adicionar ao carrinho' }}</span>
              </button>

              <a
                :href="whatsappDirectUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm font-bold text-zinc-800 transition hover:border-[#25D366]/60 hover:bg-emerald-50/70 hover:text-emerald-900 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/50 focus-visible:outline-none"
              >
                <WhatsAppIcon class="h-4 w-4 shrink-0 text-[#25D366]" />
                <span>Comprar no WhatsApp</span>
              </a>
            </div>

            <!-- Garantias / Infos rápidas da loja -->
            <ul class="space-y-2.5 border-t border-zinc-100 pt-4 text-xs text-zinc-600">
              <li class="flex items-center gap-2.5">
                <ShieldCheck class="h-4 w-4 shrink-0 text-emerald-600" />
                <span>100% original, lacrado e com procedência.</span>
              </li>
              <li class="flex items-center gap-2.5">
                <CreditCard class="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Pagamento só ao combinar entrega ou retirada.</span>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      <!-- ESTADO: NÃO ENCONTRADO -->
      <div
        v-else
        class="rounded-3xl border border-zinc-200 bg-white px-6 py-14 text-center"
      >
        <p class="text-lg font-extrabold text-zinc-900">Produto não encontrado</p>
        <p class="mt-1 text-sm text-zinc-500">
          O suplemento pode ter sido removido ou o endereço está incorreto.
        </p>
        <RouterLink
          to="/#catalogo"
          class="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>Voltar ao catálogo</span>
        </RouterLink>
      </div>
    </div>

    <!-- SUGESTÕES DE COMPRAS / PRODUTOS RELACIONADOS -->
    <section
      v-if="product && relatedProducts.length"
      class="space-y-6 border-t border-zinc-200/70 pt-12"
    >
      <div>
        <p class="text-xs font-extrabold tracking-wider text-emerald-600 uppercase">
          Combine seu pedido
        </p>
        <h2 class="mt-0.5 text-2xl font-black tracking-tight text-zinc-900">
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
                class="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98]"
                @click="cart.addItem(item)"
              >
                <ShoppingBag class="h-3.5 w-3.5" />
                <span>+ Carrinho</span>
              </button>

              <RouterLink
                :to="`/produto/${item.slug}`"
                class="inline-flex min-h-10 items-center rounded-xl border border-zinc-200 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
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