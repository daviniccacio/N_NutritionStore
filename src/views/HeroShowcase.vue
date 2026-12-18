<script setup lang="ts">
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  HeartPulse,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch, type Component } from 'vue'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { buildGeneralWhatsappUrl, formatCurrency, STORE_CONFIG } from '@/utils/format'

const emit = defineEmits<{
  selectCategory: [slug: string]
  search: [query: string]
}>()

const catalog = useCatalogStore()
const cart = useCartStore()

interface HeroVariant {
  id: number
  label: string
  short: string
}

const variants: HeroVariant[] = [
  { id: 1, label: 'Full-Bleed Dark Fitness', short: 'Dark Banner' },
  { id: 2, label: 'Bento Grid (1 + 2 cards)', short: 'Bento' },
  { id: 3, label: 'Split Preto + Foto Limpa', short: 'Split P/B' },
  { id: 4, label: 'Carrossel Full-Width', short: 'Carrossel' },
  { id: 5, label: 'Minimalista + Categorias', short: 'Minimal' },
  { id: 6, label: 'Vitrine Pódio (3 produtos)', short: 'Pódio 3x' },
  { id: 7, label: 'Hero com Barra de Busca', short: 'Busca' },
  { id: 8, label: 'Editorial (Foto panorâmica)', short: 'Editorial' },
  { id: 9, label: 'Hero + Faixa de Garantias', short: 'Com Faixa' },
  { id: 10, label: 'Dark Neon Performance', short: 'Dark Neon' },
]

const STORAGE_KEY = 'nutrition_hero_preview'
const activeVariant = ref<number>(1)
const showToolbar = ref(true)
const heroSearch = ref('')

// Carrossel (Modelo 4)
const activeSlide = ref(0)
const isCarouselPaused = ref(false)
let carouselTimer: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  const saved = Number(localStorage.getItem(STORAGE_KEY))
  if (saved >= 1 && saved <= variants.length) {
    activeVariant.value = saved
  }
  carouselTimer = setInterval(() => {
    if (!isCarouselPaused.value && activeVariant.value === 4 && carouselSlides.value.length > 1) {
      activeSlide.value = (activeSlide.value + 1) % carouselSlides.value.length
    }
  }, 5500)
})

onUnmounted(() => {
  if (carouselTimer) clearInterval(carouselTimer)
})

watch(activeVariant, (val) => {
  localStorage.setItem(STORAGE_KEY, String(val))
})

const currentVariantMeta = computed<HeroVariant>(
  () => variants.find((v) => v.id === activeVariant.value) ?? variants[0]!,
)

const heroProduct = computed(() => catalog.heroProduct ?? catalog.activeProducts[0] ?? null)

const secondaryProduct = computed(
  () =>
    catalog.activeProducts.find((p) => p.id !== heroProduct.value?.id) ??
    heroProduct.value ??
    null,
)

const podiumProducts = computed(() => {
  const list = catalog.activeProducts.slice(0, 3)
  return list
})

const carouselSlides = computed(() => {
  const slides: Array<{
    id: string
    eyebrow: string
    title: string
    subtitle: string
    ctaLabel: string
    ctaAction: 'catalog' | 'category' | 'whatsapp'
    categorySlug?: string
    image?: string
    price?: number
    productSlug?: string
    accentClass: string
  }> = []

  if (heroProduct.value) {
    slides.push({
      id: 'hero-main',
      eyebrow: 'Destaque da semana',
      title: heroProduct.value.name,
      subtitle: `${heroProduct.value.brand} · ${heroProduct.value.spec_label}. Originais e lacrados com retirada rápida ou entrega.`,
      ctaLabel: 'Ver produto',
      ctaAction: 'catalog',
      image: heroProduct.value.image_url,
      price: Number(heroProduct.value.price),
      productSlug: heroProduct.value.slug,
      accentClass: 'from-zinc-950/95 via-zinc-950/80 to-zinc-950/30',
    })
  }

  if (secondaryProduct.value && secondaryProduct.value.id !== heroProduct.value?.id) {
    slides.push({
      id: 'hero-second',
      eyebrow: 'Alta procura',
      title: secondaryProduct.value.name,
      subtitle: `${secondaryProduct.value.brand} · ${secondaryProduct.value.spec_label}. Monte seu carrinho e finalize em segundos no WhatsApp.`,
      ctaLabel: 'Explorar catálogo',
      ctaAction: 'catalog',
      image: secondaryProduct.value.image_url,
      price: Number(secondaryProduct.value.price),
      productSlug: secondaryProduct.value.slug,
      accentClass: 'from-emerald-950/95 via-emerald-950/80 to-zinc-950/30',
    })
  }

  slides.push({
    id: 'hero-shipping',
    eyebrow: 'Vantagem direta',
    title: `Frete grátis a partir de ${formatCurrency(STORE_CONFIG.freeShippingMin)}`,
    subtitle:
      'Escolha seus suplementos sem cadastro burocrático e feche pagamento e entrega direto no nosso WhatsApp.',
    ctaLabel: 'Chamar no WhatsApp',
    ctaAction: 'whatsapp',
    image: heroProduct.value?.image_url,
    accentClass: 'from-zinc-950/95 via-zinc-900/90 to-emerald-950/60',
  })

  return slides
})

const currentSlide = computed(() => carouselSlides.value[activeSlide.value] ?? carouselSlides.value[0])

const categoryIconMap: Record<string, Component> = {
  whey: Dumbbell,
  creatina: Zap,
  'pre-treino': Flame,
  consumiveis: HeartPulse,
}

function getCategoryIcon(slug: string): Component {
  return categoryIconMap[slug] ?? Dumbbell
}

function stepVariant(delta: number) {
  const next = activeVariant.value + delta
  if (next < 1) activeVariant.value = variants.length
  else if (next > variants.length) activeVariant.value = 1
  else activeVariant.value = next
}

function prevSlide() {
  const total = carouselSlides.value.length
  if (!total) return
  activeSlide.value = (activeSlide.value - 1 + total) % total
}

function nextSlide() {
  const total = carouselSlides.value.length
  if (!total) return
  activeSlide.value = (activeSlide.value + 1) % total
}

function submitHeroSearch() {
  emit('search', heroSearch.value)
}

function quickSearchChip(term: string) {
  heroSearch.value = term
  emit('search', term)
}

const whatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <div class="space-y-4">
    <!-- BARRA DE TESTE DOS 10 MODELOS (remover depois de escolher o vencedor) -->
    <div
      v-if="showToolbar"
      class="flex flex-col gap-2.5 rounded-2xl border border-zinc-200 bg-white/95 p-3 shadow-xs backdrop-blur-xs lg:flex-row lg:items-center lg:justify-between"
    >
      <div class="flex items-center justify-between gap-2 lg:shrink-0">
        <div class="flex items-center gap-2">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-zinc-900 text-xs font-extrabold text-emerald-400">
            {{ activeVariant }}
          </span>
          <div class="leading-tight">
            <p class="text-xs font-extrabold text-zinc-900">{{ currentVariantMeta.label }}</p>
            <p class="text-[11px] text-zinc-500">Preview {{ activeVariant }} de {{ variants.length }}</p>
          </div>
        </div>

        <button
          type="button"
          class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition hover:bg-zinc-100 lg:hidden"
          aria-label="Ocultar barra de teste"
          @click="showToolbar = false"
        >
          <EyeOff class="h-4 w-4" />
        </button>
      </div>

      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
        <button
          type="button"
          class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100"
          aria-label="Modelo anterior"
          @click="stepVariant(-1)"
        >
          <ChevronLeft class="h-4 w-4" />
        </button>

        <button
          v-for="v in variants"
          :key="v.id"
          type="button"
          :aria-pressed="activeVariant === v.id"
          class="shrink-0 rounded-xl px-3 py-2 text-xs font-bold transition"
          :class="
            activeVariant === v.id
              ? 'bg-zinc-900 text-white shadow-xs'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80'
          "
          @click="activeVariant = v.id"
        >
          {{ v.id }}. {{ v.short }}
        </button>

        <button
          type="button"
          class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100"
          aria-label="Próximo modelo"
          @click="stepVariant(1)"
        >
          <ChevronRight class="h-4 w-4" />
        </button>
      </div>

      <button
        type="button"
        class="hidden shrink-0 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-xs font-bold text-zinc-600 transition hover:bg-zinc-100 lg:inline-flex"
        @click="showToolbar = false"
      >
        <EyeOff class="h-3.5 w-3.5" />
        <span>Ocultar</span>
      </button>
    </div>

    <div v-else class="flex justify-end">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 shadow-xs transition hover:bg-zinc-50"
        @click="showToolbar = true"
      >
        <Eye class="h-3.5 w-3.5 text-emerald-600" />
        <span>Trocar Hero ({{ activeVariant }}/10)</span>
      </button>
    </div>

    <!-- CONTAINER DE TRANSIÇÃO DOS 10 MODELOS -->
    <Transition
      mode="out-in"
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-1.5"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <!-- =========================================================
           1. FULL-BLEED DARK FITNESS
      ========================================================== -->
      <section
        v-if="activeVariant === 1"
        :key="1"
        class="relative overflow-hidden rounded-3xl bg-zinc-950 shadow-md"
      >
        <img
          v-if="heroProduct"
          :src="heroProduct.image_url"
          :alt="heroProduct.name"
          class="absolute inset-0 h-full w-full object-cover opacity-80"
        />
        <div class="absolute inset-0 bg-linear-to-r from-zinc-950/95 via-zinc-950/80 to-zinc-950/25" />

        <div class="relative grid min-h-104 items-end gap-8 p-7 sm:p-10 lg:min-h-120 lg:grid-cols-12 lg:items-center lg:p-14">
          <div class="space-y-6 lg:col-span-7">
            <h1 class="text-4xl leading-[1.03] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Treino forte começa no
              <span class="text-emerald-400">pote certo.</span>
            </h1>
            <p class="max-w-lg text-base leading-relaxed text-zinc-300">
              Whey, creatina, pré-treino e snacks originais. Monte seu carrinho aqui e feche direto no WhatsApp.
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalogo"
                class="group inline-flex min-h-12 items-center gap-3 rounded-full bg-emerald-500 py-2.5 pr-3 pl-6 text-sm font-extrabold text-zinc-950 transition hover:bg-emerald-400"
              >
                <span>Ver catálogo</span>
                <span class="grid h-8 w-8 place-items-center rounded-full bg-zinc-950 text-emerald-400 transition group-hover:-rotate-45">
                  <ArrowRight class="h-4 w-4" />
                </span>
              </a>
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>

          <RouterLink
            v-if="heroProduct"
            :to="`/produto/${heroProduct.slug}`"
            class="hidden flex-col gap-3 rounded-2xl border border-white/15 bg-zinc-950/65 p-5 backdrop-blur-md transition hover:border-emerald-400/50 lg:col-span-4 lg:col-start-9 lg:flex"
          >
            <p class="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">Destaque atual</p>
            <p class="text-xl font-extrabold text-white">{{ heroProduct.name }}</p>
            <p class="text-xs text-zinc-300">{{ heroProduct.brand }} · {{ heroProduct.spec_label }}</p>
            <div class="mt-2 flex items-center justify-between">
              <span class="text-2xl font-extrabold text-white">{{ formatCurrency(heroProduct.price) }}</span>
              <button
                type="button"
                class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400"
                aria-label="Adicionar destaque ao carrinho"
                @click.prevent="cart.addItem(heroProduct)"
              >
                <ShoppingBag class="h-5 w-5" />
              </button>
            </div>
          </RouterLink>
        </div>
      </section>

      <!-- =========================================================
           2. BENTO GRID (1 DESTAQUE GRANDE + 2 ATALHOS LATERAIS)
      ========================================================== -->
      <section
        v-else-if="activeVariant === 2"
        :key="2"
        class="grid gap-4 lg:grid-cols-12"
      >
        <div class="relative overflow-hidden rounded-3xl bg-zinc-900 p-7 sm:p-10 lg:col-span-8 lg:flex lg:min-h-116 lg:flex-col lg:justify-between">
          <img
            v-if="heroProduct"
            :src="heroProduct.image_url"
            :alt="heroProduct.name"
            class="absolute inset-0 h-full w-full object-cover opacity-70"
          />
          <div class="absolute inset-0 bg-linear-to-tr from-zinc-950/95 via-zinc-950/70 to-zinc-950/20" />

          <div class="relative max-w-lg space-y-4">
            <h1 class="text-4xl leading-[1.04] font-extrabold tracking-tight text-white sm:text-5xl">
              Treino forte começa no <span class="text-emerald-400">pote certo.</span>
            </h1>
            <p class="text-sm leading-relaxed text-zinc-200 sm:text-base">
              Suplementação original das principais marcas. Monte o carrinho e feche pelo WhatsApp em segundos.
            </p>
          </div>

          <div class="relative mt-8 flex flex-wrap items-center justify-between gap-4">
            <div class="flex flex-wrap items-center gap-3">
              <a
                href="#catalogo"
                class="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-extrabold text-zinc-950 transition hover:bg-emerald-400"
              >
                <span>Ver catálogo</span>
                <ArrowRight class="h-4 w-4" />
              </a>
              <RouterLink
                v-if="heroProduct"
                :to="`/produto/${heroProduct.slug}`"
                class="inline-flex min-h-11 items-center rounded-full border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                {{ heroProduct.name }} · {{ formatCurrency(heroProduct.price) }}
              </RouterLink>
            </div>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          <RouterLink
            v-if="secondaryProduct"
            :to="`/produto/${secondaryProduct.slug}`"
            class="group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-3xl border border-zinc-200 bg-white p-6 transition hover:border-emerald-300 hover:shadow-md"
          >
            <img
              :src="secondaryProduct.image_url"
              :alt="secondaryProduct.name"
              class="absolute right-0 bottom-0 h-40 w-40 object-cover opacity-90 transition duration-300 group-hover:scale-105"
            />
            <div class="relative z-10 max-w-[62%] space-y-1">
              <p class="text-[11px] font-extrabold tracking-wider text-emerald-600 uppercase">Mais procurado</p>
              <p class="text-lg font-extrabold leading-tight text-zinc-900">{{ secondaryProduct.name }}</p>
              <p class="text-xs text-zinc-500">{{ secondaryProduct.brand }}</p>
            </div>
            <div class="relative z-10 flex items-center gap-2 pt-4">
              <span class="rounded-full bg-zinc-900 px-3.5 py-1.5 text-sm font-extrabold text-white">
                {{ formatCurrency(secondaryProduct.price) }}
              </span>
              <button
                type="button"
                class="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-white transition hover:bg-emerald-700"
                aria-label="Adicionar ao carrinho"
                @click.prevent="cart.addItem(secondaryProduct)"
              >
                <ShoppingBag class="h-4 w-4" />
              </button>
            </div>
          </RouterLink>

          <a
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="group flex min-h-52 flex-col justify-between rounded-3xl bg-emerald-600 p-6 text-white transition hover:bg-emerald-700"
          >
            <div class="flex items-start justify-between">
              <span class="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#25D366] shadow-xs">
                <WhatsappIcon class="h-6 w-6" />
              </span>
              <span class="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                Resposta rápida
              </span>
            </div>
            <div class="space-y-1.5 pt-4">
              <p class="text-xl font-extrabold leading-tight">
                Frete grátis acima de {{ formatCurrency(STORE_CONFIG.freeShippingMin) }}
              </p>
              <p class="flex items-center gap-1.5 text-sm font-semibold text-emerald-50">
                <span>Falar no WhatsApp</span>
                <ArrowRight class="h-4 w-4 transition group-hover:translate-x-1" />
              </p>
            </div>
          </a>
        </div>
      </section>

      <!-- =========================================================
           3. SPLIT ASSIMÉTRICO (PRETO GRAFITE + FOTO LIMPA)
      ========================================================== -->
      <section
        v-else-if="activeVariant === 3"
        :key="3"
        class="overflow-hidden rounded-3xl shadow-md"
      >
        <div class="grid lg:grid-cols-12">
          <div class="flex flex-col justify-center space-y-6 bg-zinc-900 p-8 text-white sm:p-12 lg:col-span-6 lg:min-h-124">
            <h1 class="text-4xl leading-[1.03] font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Treino forte começa no
              <span class="text-emerald-400">pote certo.</span>
            </h1>

            <p class="max-w-md text-base leading-relaxed text-zinc-300">
              Whey, creatina, pré-treino e consumíveis originais. Monte seu carrinho aqui e feche direto pelo WhatsApp.
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#catalogo"
                class="group inline-flex min-h-12 items-center gap-3 rounded-full bg-white py-2.5 pr-3 pl-6 text-sm font-extrabold text-zinc-900 transition hover:bg-zinc-100"
              >
                <span>Ver produtos</span>
                <span class="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white transition group-hover:-rotate-45">
                  <ArrowRight class="h-4 w-4" />
                </span>
              </a>

              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-zinc-700 bg-zinc-800 px-6 py-3 text-sm font-bold text-white transition hover:border-emerald-500 hover:bg-zinc-800/80"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div
            v-if="heroProduct"
            class="relative min-h-88 bg-zinc-100 lg:col-span-6 lg:min-h-124"
          >
            <RouterLink :to="`/produto/${heroProduct.slug}`" class="group block h-full w-full">
              <img
                :src="heroProduct.image_url"
                :alt="heroProduct.name"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <div class="absolute right-4 bottom-4 left-4 flex items-center justify-between gap-3 rounded-2xl bg-white/95 p-4 shadow-lg backdrop-blur-md">
                <div>
                  <p class="text-sm font-extrabold text-zinc-900">{{ heroProduct.name }}</p>
                  <p class="text-xs text-zinc-500">{{ heroProduct.brand }} · {{ heroProduct.spec_label }}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-base font-extrabold text-emerald-700">
                    {{ formatCurrency(heroProduct.price) }}
                  </span>
                  <button
                    type="button"
                    class="grid h-10 w-10 place-items-center rounded-xl bg-zinc-900 text-white transition hover:bg-emerald-600"
                    aria-label="Adicionar ao carrinho"
                    @click.prevent="cart.addItem(heroProduct)"
                  >
                    <ShoppingBag class="h-4 w-4" />
                  </button>
                </div>
              </div>
            </RouterLink>
          </div>
        </div>
      </section>

      <!-- =========================================================
           4. CARROSSEL FULL-WIDTH DE BANNERS / OFERTAS
      ========================================================== -->
      <section
        v-else-if="activeVariant === 4 && currentSlide"
        :key="4"
        class="relative overflow-hidden rounded-3xl bg-zinc-950 shadow-md"
        @mouseenter="isCarouselPaused = true"
        @mouseleave="isCarouselPaused = false"
      >
        <Transition
          mode="out-in"
          enter-active-class="transition duration-300 ease-out"
          enter-from-class="opacity-0"
          enter-to-class="opacity-100"
          leave-active-class="transition duration-200 ease-in"
          leave-from-class="opacity-100"
          leave-to-class="opacity-0"
        >
          <div :key="currentSlide.id" class="relative min-h-104 lg:min-h-116">
            <img
              v-if="currentSlide.image"
              :src="currentSlide.image"
              :alt="currentSlide.title"
              class="absolute inset-0 h-full w-full object-cover opacity-75"
            />
            <div class="absolute inset-0 bg-linear-to-r" :class="currentSlide.accentClass" />

            <div class="relative flex min-h-104 flex-col justify-center gap-5 px-8 py-12 sm:px-16 lg:min-h-116 lg:max-w-2xl">
              <span class="w-fit rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-extrabold tracking-wider text-emerald-300 uppercase backdrop-blur-xs">
                {{ currentSlide.eyebrow }}
              </span>
              <h1 class="text-3xl leading-tight font-extrabold tracking-tight text-white sm:text-5xl">
                {{ currentSlide.title }}
              </h1>
              <p class="max-w-lg text-sm leading-relaxed text-zinc-200 sm:text-base">
                {{ currentSlide.subtitle }}
              </p>

              <div class="flex flex-wrap items-center gap-3 pt-2">
                <a
                  v-if="currentSlide.ctaAction === 'whatsapp'"
                  :href="whatsappUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#25D366] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#20bd5a]"
                >
                  <WhatsappIcon class="h-5 w-5" />
                  <span>{{ currentSlide.ctaLabel }}</span>
                </a>
                <RouterLink
                  v-else-if="currentSlide.productSlug"
                  :to="`/produto/${currentSlide.productSlug}`"
                  class="inline-flex min-h-12 items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-extrabold text-zinc-950 transition hover:bg-emerald-400"
                >
                  <span>{{ currentSlide.ctaLabel }}</span>
                  <span v-if="currentSlide.price">· {{ formatCurrency(currentSlide.price) }}</span>
                </RouterLink>

                <a
                  href="#catalogo"
                  class="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  <span>Ver tudo</span>
                  <ArrowRight class="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </Transition>

        <button
          type="button"
          class="absolute top-1/2 left-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30"
          aria-label="Banner anterior"
          @click="prevSlide"
        >
          <ChevronLeft class="h-5 w-5" />
        </button>
        <button
          type="button"
          class="absolute top-1/2 right-3 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30"
          aria-label="Próximo banner"
          @click="nextSlide"
        >
          <ChevronRight class="h-5 w-5" />
        </button>

        <div class="absolute inset-x-0 bottom-5 flex items-center justify-center gap-2">
          <button
            v-for="(slide, idx) in carouselSlides"
            :key="slide.id"
            type="button"
            class="h-2.5 rounded-full transition-all"
            :class="activeSlide === idx ? 'w-8 bg-emerald-400' : 'w-2.5 bg-white/40 hover:bg-white/70'"
            :aria-label="`Ir para banner ${idx + 1}`"
            @click="activeSlide = idx"
          />
        </div>
      </section>

      <!-- =========================================================
           5. HERO MINIMALISTA CENTRALIZADO + FAIXA DE CATEGORIAS
      ========================================================== -->
      <section
        v-else-if="activeVariant === 5"
        :key="5"
        class="space-y-8 py-10 text-center sm:py-16"
      >
        <div class="mx-auto max-w-3xl space-y-5">
          <h1 class="text-4xl leading-[1.03] font-extrabold tracking-tight text-zinc-900 sm:text-6xl">
            Treino forte começa no
            <span class="text-emerald-600">pote certo.</span>
          </h1>
          <p class="mx-auto max-w-xl text-base leading-relaxed text-zinc-600 sm:text-lg">
            Whey, creatina, pré-treino e consumíveis originais. Monte seu carrinho aqui e feche direto no WhatsApp.
          </p>

          <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#catalogo"
              class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-zinc-900 px-8 py-3 text-sm font-extrabold text-white transition hover:bg-zinc-800"
            >
              <span>Ver catálogo completo</span>
              <ArrowRight class="h-4 w-4" />
            </a>
            <a
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-6 py-3 text-sm font-bold text-zinc-800 transition hover:border-emerald-300 hover:bg-emerald-50/60"
            >
              <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
              <span>Falar no WhatsApp</span>
            </a>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            v-for="cat in catalog.categories"
            :key="cat.id"
            type="button"
            class="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-5 py-2.5 text-sm font-bold text-zinc-800 shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-400 hover:text-emerald-700"
            @click="emit('selectCategory', cat.slug)"
          >
            <component :is="getCategoryIcon(cat.slug)" class="h-4 w-4 text-emerald-600" />
            <span>{{ cat.name }}</span>
          </button>
        </div>
      </section>

      <!-- =========================================================
           6. VITRINE DE 3 PRODUTOS (PÓDIO / LEQUE)
      ========================================================== -->
      <section
        v-else-if="activeVariant === 6"
        :key="6"
        class="overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-50 p-7 sm:p-10 lg:p-12"
      >
        <div class="grid items-center gap-10 lg:grid-cols-12">
          <div class="space-y-6 lg:col-span-5">
            <h1 class="text-4xl leading-[1.05] font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
              Os melhores potes do seu
              <span class="text-emerald-600">treino.</span>
            </h1>
            <p class="text-base leading-relaxed text-zinc-600">
              Confira os itens mais vendidos e monte seu pedido em minutos sem burocracia.
            </p>
            <div class="flex flex-wrap items-center gap-3">
              <a
                href="#catalogo"
                class="inline-flex min-h-12 items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-zinc-800"
              >
                <span>Ver todos</span>
                <ArrowRight class="h-4 w-4" />
              </a>
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-zinc-200 bg-white px-5 py-3 text-sm font-bold text-zinc-800 transition hover:border-emerald-300"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          <div class="flex items-center justify-center lg:col-span-7">
            <div class="grid w-full grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
              <RouterLink
                v-for="(prod, index) in podiumProducts"
                :key="prod.id"
                :to="`/produto/${prod.slug}`"
                class="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-md transition duration-300 hover:z-30 hover:-translate-y-2 hover:rotate-0 hover:shadow-xl"
                :class="
                  index === 1
                    ? 'z-20 sm:scale-105 sm:border-emerald-300'
                    : index === 0
                      ? 'z-10 sm:-rotate-3'
                      : 'z-10 sm:rotate-3'
                "
              >
                <div class="aspect-square overflow-hidden rounded-xl bg-zinc-100">
                  <img
                    :src="prod.image_url"
                    :alt="prod.name"
                    class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div class="space-y-1 p-2.5">
                  <p class="truncate text-xs font-extrabold text-zinc-900">{{ prod.name }}</p>
                  <p class="text-sm font-extrabold text-emerald-700">{{ formatCurrency(prod.price) }}</p>
                </div>
              </RouterLink>
            </div>
          </div>
        </div>
      </section>

      <!-- =========================================================
           7. ESTILO E-COMMERCE COM BARRA DE BUSCA NO HERO
      ========================================================== -->
      <section
        v-else-if="activeVariant === 7"
        :key="7"
        class="rounded-3xl border border-zinc-200 bg-linear-to-b from-emerald-50/70 via-white to-zinc-50 px-6 py-12 text-center shadow-xs sm:px-12 sm:py-16"
      >
        <div class="mx-auto max-w-2xl space-y-6">
          <h1 class="text-3xl leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
            O que você precisa pro <span class="text-emerald-600">treino hoje?</span>
          </h1>
          <p class="text-sm text-zinc-600 sm:text-base">
            Pesquise por suplemento, sabor ou marca — ou chame direto no WhatsApp.
          </p>

          <form
            class="flex items-center gap-2 rounded-full border border-zinc-300 bg-white p-2 shadow-md transition focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/15"
            @submit.prevent="submitHeroSearch"
          >
            <Search class="ml-3 h-5 w-5 shrink-0 text-zinc-400" />
            <input
              v-model="heroSearch"
              type="search"
              placeholder="Buscar whey, creatina, pré-treino, marca..."
              class="w-full bg-transparent px-2 py-2 text-sm font-medium text-zinc-900 outline-none sm:text-base"
            />
            <button
              type="submit"
              class="min-h-11 shrink-0 rounded-full bg-emerald-600 px-6 py-2.5 text-sm font-extrabold text-white transition hover:bg-emerald-700"
            >
              Buscar
            </button>
          </form>

          <div class="flex flex-wrap items-center justify-center gap-2 text-xs">
            <span class="font-semibold text-zinc-400">Buscas rápidas:</span>
            <button
              v-for="tag in ['Whey', 'Creatina', 'Pré-treino', 'Max Titanium', 'Integralmédica']"
              :key="tag"
              type="button"
              class="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 font-bold text-zinc-700 transition hover:border-emerald-400 hover:text-emerald-700"
              @click="quickSearchChip(tag)"
            >
              {{ tag }}
            </button>
          </div>

          <div class="pt-2">
            <a
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-zinc-700 transition hover:text-emerald-700"
            >
              <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
              <span>Prefere ajuda? Chame no WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      <!-- =========================================================
           8. LOOKBOOK / EDITORIAL (FOTO LIMPA + BARRA INFERIOR)
      ========================================================== -->
      <section
        v-else-if="activeVariant === 8"
        :key="8"
        class="space-y-5"
      >
        <RouterLink
          v-if="heroProduct"
          :to="`/produto/${heroProduct.slug}`"
          class="group block overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-100 shadow-xs"
        >
          <div class="aspect-video w-full overflow-hidden lg:aspect-21/9">
            <img
              :src="heroProduct.image_url"
              :alt="heroProduct.name"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-103"
            />
          </div>
        </RouterLink>

        <div class="flex flex-col justify-between gap-5 rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8 lg:flex-row lg:items-center">
          <div class="space-y-1.5">
            <h1 class="text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl">
              Treino forte começa no <span class="text-emerald-600">pote certo.</span>
            </h1>
            <p class="max-w-xl text-sm text-zinc-600 sm:text-base">
              {{ heroProduct ? `Em destaque: ${heroProduct.name} (${formatCurrency(heroProduct.price)}) · ` : '' }}Suplementos originais com fechamento direto no WhatsApp.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <a
              href="#catalogo"
              class="inline-flex min-h-12 items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-zinc-800"
            >
              <span>Ver catálogo</span>
              <ArrowRight class="h-4 w-4" />
            </a>
            <a
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-zinc-200 bg-zinc-50 px-5 py-3 text-sm font-bold text-zinc-800 transition hover:border-emerald-300 hover:bg-emerald-50/60"
            >
              <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </section>

      <!-- =========================================================
           9. HERO + FAIXA DE PROVA / BENEFÍCIOS INTEGRADA
      ========================================================== -->
      <section
        v-else-if="activeVariant === 9"
        :key="9"
        class="overflow-hidden rounded-3xl border border-zinc-200 bg-white shadow-xs"
      >
        <div class="grid items-stretch lg:grid-cols-12">
          <div class="flex flex-col justify-center space-y-6 p-7 sm:p-10 lg:col-span-6 lg:p-12">
            <h1 class="text-4xl leading-[1.04] font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
              Treino forte começa no
              <span class="text-emerald-600">pote certo.</span>
            </h1>
            <p class="max-w-md text-base leading-relaxed text-zinc-600">
              Whey, creatina, pré-treino e consumíveis originais. Monte seu carrinho aqui e feche direto pelo WhatsApp.
            </p>
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#catalogo"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-700"
              >
                <span>Ver produtos</span>
                <ArrowRight class="h-4 w-4" />
              </a>
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-zinc-200 bg-zinc-50 px-6 py-3 text-sm font-bold text-zinc-800 transition hover:border-emerald-300 hover:bg-emerald-50"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>Falar no WhatsApp</span>
              </a>
            </div>
          </div>

          <div
            v-if="heroProduct"
            class="relative min-h-80 bg-zinc-100 lg:col-span-6 lg:min-h-104"
          >
            <RouterLink :to="`/produto/${heroProduct.slug}`" class="group block h-full w-full">
              <img
                :src="heroProduct.image_url"
                :alt="heroProduct.name"
                class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span class="absolute right-4 bottom-4 rounded-full bg-zinc-900/90 px-4 py-2 text-sm font-extrabold text-white backdrop-blur-xs">
                {{ heroProduct.name }} · {{ formatCurrency(heroProduct.price) }}
              </span>
            </RouterLink>
          </div>
        </div>

        <div class="grid gap-4 bg-zinc-900 px-7 py-5 text-white sm:grid-cols-3 sm:px-10">
          <div class="flex items-center gap-3">
            <ShieldCheck class="h-5 w-5 shrink-0 text-emerald-400" />
            <span class="text-sm font-bold">100% Originais e lacrados</span>
          </div>
          <div class="flex items-center gap-3">
            <Truck class="h-5 w-5 shrink-0 text-emerald-400" />
            <span class="text-sm font-bold">
              Frete grátis acima de {{ formatCurrency(STORE_CONFIG.freeShippingMin) }}
            </span>
          </div>
          <div class="flex items-center gap-3">
            <WhatsappIcon class="h-5 w-5 shrink-0 text-[#25D366]" />
            <span class="text-sm font-bold">Fechamento rápido no WhatsApp</span>
          </div>
        </div>
      </section>

      <!-- =========================================================
           10. DARK NEON / PERFORMANCE PRO
      ========================================================== -->
      <section
        v-else
        :key="10"
        class="relative overflow-hidden rounded-3xl border border-zinc-800 bg-zinc-950 p-7 text-white shadow-xl sm:p-10 lg:p-14"
      >
        <!-- Brilho radial verde esmeralda -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -top-16 -right-16 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-emerald-600/15 blur-3xl"
        />

        <div class="relative grid items-center gap-10 lg:grid-cols-12">
          <div class="space-y-6 lg:col-span-6">
            <h1 class="text-4xl leading-[1.02] font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Performance real no
              <span class="text-emerald-400">próximo treino.</span>
            </h1>

            <p class="max-w-md text-base leading-relaxed text-zinc-400">
              Whey, creatina e pré-treinos originais com preço justo. Monte seu carrinho e finalize direto pelo WhatsApp.
            </p>

            <div class="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#catalogo"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-emerald-500 px-7 py-3 text-sm font-extrabold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <span>Ver catálogo</span>
                <ArrowRight class="h-4 w-4" />
              </a>
              <a
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-bold text-white backdrop-blur-md transition hover:border-emerald-500/40 hover:bg-white/10"
              >
                <WhatsappIcon class="h-5 w-5 text-[#25D366]" />
                <span>Chamar no WhatsApp</span>
              </a>
            </div>
          </div>

          <div v-if="heroProduct" class="relative lg:col-span-6">
            <RouterLink
              :to="`/produto/${heroProduct.slug}`"
              class="group block overflow-hidden rounded-3xl border border-white/15 bg-white/5 p-3 backdrop-blur-md transition hover:border-emerald-400/50"
            >
              <div class="relative aspect-square overflow-hidden rounded-2xl bg-zinc-900 sm:aspect-4/3">
                <img
                  :src="heroProduct.image_url"
                  :alt="heroProduct.name"
                  class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div class="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-zinc-950/85 p-4 backdrop-blur-md">
                  <div>
                    <p class="text-sm font-extrabold text-white">{{ heroProduct.name }}</p>
                    <p class="text-xs text-zinc-400">{{ heroProduct.brand }} · {{ heroProduct.spec_label }}</p>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span class="text-lg font-extrabold text-emerald-400">
                      {{ formatCurrency(heroProduct.price) }}
                    </span>
                    <button
                      type="button"
                      class="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-zinc-950 transition hover:bg-emerald-400"
                      aria-label="Adicionar destaque ao carrinho"
                      @click.prevent="cart.addItem(heroProduct)"
                    >
                      <ShoppingBag class="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </RouterLink>
          </div>
        </div>
      </section>
    </Transition>
  </div>
</template>