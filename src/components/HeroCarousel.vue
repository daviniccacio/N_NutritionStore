<script setup lang="ts">
import { ArrowRight, Check, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import WhatsappIcon from '@/components/WhatsAppIcon.vue'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { buildGeneralWhatsappUrl, formatCurrency, STORE_CONFIG } from '@/utils/format'

const catalog = useCatalogStore()
const cart = useCartStore()

type ProductItem = (typeof catalog.activeProducts)[number]

interface CarouselSlide {
  id: string
  eyebrow: string
  title: string
  meta?: string
  subtitle?: string
  ctaLabel: string
  ctaAction: 'product' | 'whatsapp'
  image?: string
  product?: ProductItem
  accentClass: string
}

const AUTOPLAY_MS = 5500
const SWIPE_THRESHOLD_PX = 45

const activeSlide = ref(0)
const isPaused = ref(false)
const touchStartX = ref<number | null>(null)
const prefersReducedMotion = ref(false)
const addedProductId = ref<string | null>(null)

let autoplayTimer: ReturnType<typeof setInterval> | null = null
let addedTimer: ReturnType<typeof setTimeout> | null = null

const isLoadingInitial = computed(
  () => !catalog.initialized && catalog.activeProducts.length === 0,
)

const heroProduct = computed(() => catalog.heroProduct ?? catalog.activeProducts[0] ?? null)

const secondaryProduct = computed(
  () => catalog.activeProducts.find((p) => p.id !== heroProduct.value?.id) ?? null,
)

const carouselSlides = computed<CarouselSlide[]>(() => {
  const slides: CarouselSlide[] = []

  if (heroProduct.value) {
    slides.push({
      id: `hero-${heroProduct.value.id}`,
      eyebrow: heroProduct.value.badge || 'Destaque da semana',
      title: heroProduct.value.name,
      meta: `${heroProduct.value.brand} · ${heroProduct.value.spec_label}`,
      ctaLabel: 'Ver produto',
      ctaAction: 'product',
      image: heroProduct.value.image_url,
      product: heroProduct.value,
      accentClass: 'from-zinc-950/90 via-zinc-950/55 to-zinc-950/15',
    })
  }

  if (secondaryProduct.value) {
    slides.push({
      id: `second-${secondaryProduct.value.id}`,
      eyebrow: secondaryProduct.value.badge || 'Alta procura',
      title: secondaryProduct.value.name,
      meta: `${secondaryProduct.value.brand} · ${secondaryProduct.value.spec_label}`,
      ctaLabel: 'Ver produto',
      ctaAction: 'product',
      image: secondaryProduct.value.image_url,
      product: secondaryProduct.value,
      accentClass: 'from-emerald-950/90 via-emerald-950/55 to-zinc-950/15',
    })
  }

  slides.push({
    id: 'free-shipping',
    eyebrow: 'Vantagem direta',
    title: `Frete grátis a partir de ${formatCurrency(STORE_CONFIG.freeShippingMin)}`,
    subtitle: 'Monte seu carrinho sem cadastro e combine entrega ou retirada direto no WhatsApp.',
    ctaLabel: 'Chamar no WhatsApp',
    ctaAction: 'whatsapp',
    image: heroProduct.value?.image_url,
    accentClass: 'from-zinc-950/92 via-emerald-950/75 to-emerald-950/25',
  })

  return slides
})

const currentSlide = computed<CarouselSlide | undefined>(
  () => carouselSlides.value[activeSlide.value] ?? carouselSlides.value[0],
)

watch(
  () => carouselSlides.value.length,
  (len) => {
    if (activeSlide.value >= len) activeSlide.value = 0
  },
)

function hasDiscount(product: ProductItem) {
  return Boolean(product.original_price && Number(product.original_price) > Number(product.price))
}

function handleQuickAdd(product: ProductItem) {
  cart.addItem(product)
  addedProductId.value = product.id

  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedProductId.value = null
    addedTimer = null
  }, 1400)
}

function startAutoplay() {
  stopAutoplay()
  if (prefersReducedMotion.value || carouselSlides.value.length <= 1) return

  autoplayTimer = setInterval(() => {
    if (!isPaused.value && !document.hidden && carouselSlides.value.length > 1) {
      activeSlide.value = (activeSlide.value + 1) % carouselSlides.value.length
    }
  }, AUTOPLAY_MS)
}

function stopAutoplay() {
  if (autoplayTimer) {
    clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

function goToSlide(index: number) {
  const total = carouselSlides.value.length
  if (!total) return
  activeSlide.value = ((index % total) + total) % total
  startAutoplay()
}

function prevSlide() {
  goToSlide(activeSlide.value - 1)
}

function nextSlide() {
  goToSlide(activeSlide.value + 1)
}

function handleTouchStart(event: TouchEvent) {
  touchStartX.value = event.changedTouches[0]?.screenX ?? null
  isPaused.value = true
}

function handleTouchEnd(event: TouchEvent) {
  const endX = event.changedTouches[0]?.screenX
  if (touchStartX.value !== null && endX !== undefined) {
    const delta = endX - touchStartX.value
    if (delta <= -SWIPE_THRESHOLD_PX) nextSlide()
    else if (delta >= SWIPE_THRESHOLD_PX) prevSlide()
  }
  touchStartX.value = null
  isPaused.value = false
}

onMounted(() => {
  prefersReducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  startAutoplay()
})

onUnmounted(() => {
  stopAutoplay()
  if (addedTimer) clearTimeout(addedTimer)
})

const whatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <!-- Esqueleto enquanto o catálogo carrega -->
  <section
    v-if="isLoadingInitial"
    aria-label="Carregando destaques"
    class="min-h-[480px] animate-pulse rounded-3xl bg-zinc-900/90 p-6 sm:min-h-[540px] sm:p-12 lg:min-h-[580px] lg:p-16"
  >
    <div class="flex h-full min-h-[380px] max-w-xl flex-col justify-end gap-5 sm:justify-center">
      <div class="h-6 w-36 rounded-full bg-white/10" />
      <div class="h-12 w-4/5 rounded-xl bg-white/15 sm:h-14" />
      <div class="h-5 w-2/3 rounded-lg bg-white/10" />
      <div class="h-9 w-36 rounded-lg bg-white/15" />
      <div class="mt-2 flex gap-3">
        <div class="h-12 w-40 rounded-full bg-emerald-500/30" />
        <div class="h-12 w-12 rounded-full bg-white/10" />
      </div>
    </div>
  </section>

  <!-- Carrossel principal -->
  <section
    v-else-if="currentSlide"
    aria-roledescription="carousel"
    aria-label="Destaques da loja"
    tabindex="0"
    class="group relative min-h-[480px] touch-pan-y overflow-hidden rounded-3xl bg-zinc-950 shadow-sm outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40 sm:min-h-[540px] lg:min-h-[580px]"
    @mouseenter="isPaused = true"
    @mouseleave="isPaused = false"
    @focusin="isPaused = true"
    @focusout="isPaused = false"
    @keydown.left.prevent="prevSlide"
    @keydown.right.prevent="nextSlide"
    @touchstart.passive="handleTouchStart"
    @touchend.passive="handleTouchEnd"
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
      <div
        :key="currentSlide.id"
        class="relative min-h-[480px] sm:min-h-[540px] lg:min-h-[580px]"
      >
        <img
          v-if="currentSlide.image"
          :src="currentSlide.image"
          :alt="currentSlide.title"
          :loading="activeSlide === 0 ? 'eager' : 'lazy'"
          :fetchpriority="activeSlide === 0 ? 'high' : 'auto'"
          class="absolute inset-0 h-full w-full object-cover object-center opacity-90 transition-transform duration-700 ease-out group-hover:motion-safe:scale-[1.02] sm:object-[68%_center]"
        />

        <!-- Gradientes: protegem o texto sem apagar o produto à direita -->
        <div class="absolute inset-0 bg-linear-to-r" :class="currentSlide.accentClass" />
        <div
          class="absolute inset-0 bg-linear-to-t from-zinc-950/75 via-zinc-950/15 to-zinc-950/10"
        />

        <!-- Conteúdo com respiro vertical e lateral -->
        <div
          class="relative z-10 flex min-h-[480px] flex-col justify-end px-6 pt-16 pb-20 sm:min-h-[540px] sm:justify-center sm:px-12 sm:pt-16 sm:pb-24 lg:min-h-[580px] lg:px-16"
        >
          <div class="max-w-xl space-y-6">
            <span
              class="inline-flex w-fit items-center rounded-full border border-emerald-400/25 bg-emerald-500/15 px-3.5 py-1.5 text-[11px] font-extrabold tracking-widest text-emerald-300 uppercase backdrop-blur-xs"
            >
              {{ currentSlide.eyebrow }}
            </span>

            <div class="space-y-3">
              <h1
                class="text-4xl leading-[1.06] font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl"
              >
                {{ currentSlide.title }}
              </h1>

              <p
                v-if="currentSlide.meta"
                class="text-base font-medium tracking-tight text-zinc-200/90 sm:text-lg"
              >
                {{ currentSlide.meta }}
              </p>

              <p
                v-if="currentSlide.subtitle"
                class="max-w-md text-sm leading-relaxed text-zinc-200/90 sm:text-base"
              >
                {{ currentSlide.subtitle }}
              </p>
            </div>

            <!-- Preço separado do botão -->
            <div v-if="currentSlide.product" class="flex items-baseline gap-3">
              <p class="text-3xl font-black tracking-tight text-white sm:text-4xl">
                {{ formatCurrency(currentSlide.product.price) }}
              </p>
              <span
                v-if="hasDiscount(currentSlide.product) && currentSlide.product.original_price"
                class="text-sm font-semibold text-zinc-400 line-through"
              >
                {{ formatCurrency(currentSlide.product.original_price) }}
              </span>
            </div>

            <!-- Ações sem briga visual -->
            <div class="flex flex-wrap items-center gap-3 pt-1">
              <a
                v-if="currentSlide.ctaAction === 'whatsapp'"
                :href="whatsappUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#25D366] px-7 py-3 text-sm font-extrabold text-white shadow-xs transition hover:bg-[#20bd5a] active:scale-[0.98]"
              >
                <WhatsappIcon class="h-5 w-5" />
                <span>{{ currentSlide.ctaLabel }}</span>
              </a>

              <template v-else-if="currentSlide.product">
                <RouterLink
                  :to="`/produto/${currentSlide.product.slug}`"
                  class="inline-flex min-h-12 items-center justify-center rounded-full bg-emerald-500 px-7 py-3 text-sm font-extrabold text-zinc-950 shadow-xs transition hover:bg-emerald-400 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:outline-none"
                >
                  {{ currentSlide.ctaLabel }}
                </RouterLink>

                <button
                  type="button"
                  class="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:border-white/40 hover:bg-white/20 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
                  :aria-label="
                    addedProductId === currentSlide.product.id
                      ? 'Adicionado ao carrinho'
                      : 'Adicionar destaque ao carrinho'
                  "
                  title="Adicionar ao carrinho"
                  @click="handleQuickAdd(currentSlide.product)"
                >
                  <Check
                    v-if="addedProductId === currentSlide.product.id"
                    class="h-5 w-5 text-emerald-300"
                  />
                  <ShoppingBag v-else class="h-5 w-5" />
                </button>
              </template>

              <a
                href="#catalogo"
                class="inline-flex min-h-12 items-center gap-1.5 px-3 text-sm font-bold text-white/85 underline-offset-4 transition hover:text-white hover:underline focus-visible:underline focus-visible:outline-none"
              >
                <span>Ver tudo</span>
                <ArrowRight class="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Barra inferior: indicadores à esquerda + setas agrupadas à direita -->
    <div
      v-if="carouselSlides.length > 1"
      class="absolute inset-x-0 bottom-5 z-20 flex items-center justify-between px-6 sm:bottom-6 sm:px-12 lg:px-16"
    >
      <div class="flex items-center">
        <button
          v-for="(slide, idx) in carouselSlides"
          :key="slide.id"
          type="button"
          class="grid h-11 place-items-center px-1 first:pl-0"
          :aria-label="`Ir para slide ${idx + 1}: ${slide.title}`"
          :aria-current="activeSlide === idx ? 'true' : undefined"
          @click="goToSlide(idx)"
        >
          <span
            class="block h-1.5 rounded-full transition-all duration-300"
            :class="
              activeSlide === idx ? 'w-8 bg-emerald-400' : 'w-2.5 bg-white/35 hover:bg-white/65'
            "
          />
        </button>
      </div>

      <div class="hidden items-center gap-2 sm:flex">
        <button
          type="button"
          class="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-zinc-950/45 text-white backdrop-blur-md transition hover:border-white/35 hover:bg-zinc-900/75 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
          aria-label="Slide anterior"
          @click="prevSlide"
        >
          <ChevronLeft class="h-5 w-5" />
        </button>

        <button
          type="button"
          class="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-zinc-950/45 text-white backdrop-blur-md transition hover:border-white/35 hover:bg-zinc-900/75 active:scale-95 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
          aria-label="Próximo slide"
          @click="nextSlide"
        >
          <ChevronRight class="h-5 w-5" />
        </button>
      </div>
    </div>
  </section>
</template>