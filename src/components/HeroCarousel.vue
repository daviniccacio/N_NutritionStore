<script setup lang="ts">
import { ArrowRight, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-vue-next'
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
  subtitle: string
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
let autoplayTimer: ReturnType<typeof setInterval> | null = null

const isLoadingInitial = computed(
  () => !catalog.initialized && catalog.activeProducts.length === 0,
)

const heroProduct = computed(() => catalog.heroProduct ?? catalog.activeProducts[0] ?? null)

const secondaryProduct = computed(
  () =>
    catalog.activeProducts.find((p) => p.id !== heroProduct.value?.id) ??
    null,
)

const carouselSlides = computed<CarouselSlide[]>(() => {
  const slides: CarouselSlide[] = []

  if (heroProduct.value) {
    slides.push({
      id: `hero-${heroProduct.value.id}`,
      eyebrow: heroProduct.value.badge || 'Destaque da semana',
      title: heroProduct.value.name,
      subtitle: `${heroProduct.value.brand} · ${heroProduct.value.spec_label}. Originais e lacrados com retirada rápida ou entrega.`,
      ctaLabel: 'Ver produto',
      ctaAction: 'product',
      image: heroProduct.value.image_url,
      product: heroProduct.value,
      accentClass: 'from-zinc-950/95 via-zinc-950/80 to-zinc-950/30',
    })
  }

  if (secondaryProduct.value) {
    slides.push({
      id: `second-${secondaryProduct.value.id}`,
      eyebrow: secondaryProduct.value.badge || 'Alta procura',
      title: secondaryProduct.value.name,
      subtitle: `${secondaryProduct.value.brand} · ${secondaryProduct.value.spec_label}. Monte seu carrinho e feche em segundos no WhatsApp.`,
      ctaLabel: 'Ver produto',
      ctaAction: 'product',
      image: secondaryProduct.value.image_url,
      product: secondaryProduct.value,
      accentClass: 'from-emerald-950/95 via-emerald-950/80 to-zinc-950/30',
    })
  }

  slides.push({
    id: 'free-shipping',
    eyebrow: 'Vantagem direta',
    title: `Frete grátis a partir de ${formatCurrency(STORE_CONFIG.freeShippingMin)}`,
    subtitle:
      'Escolha seus suplementos sem cadastro burocrático e combine entrega ou retirada direto no WhatsApp.',
    ctaLabel: 'Chamar no WhatsApp',
    ctaAction: 'whatsapp',
    image: heroProduct.value?.image_url,
    accentClass: 'from-zinc-950/95 via-zinc-900/90 to-emerald-950/60',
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
})

const whatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <!-- Esqueleto enquanto o catálogo carrega -->
  <section
    v-if="isLoadingInitial"
    aria-label="Carregando destaques"
    class="min-h-104 animate-pulse rounded-3xl bg-zinc-900/90 p-8 lg:min-h-116 lg:p-16"
  >
    <div class="flex h-full max-w-xl flex-col justify-center gap-4 pt-12">
      <div class="h-6 w-36 rounded-full bg-white/10" />
      <div class="h-12 w-3/4 rounded-xl bg-white/15" />
      <div class="h-5 w-full rounded-lg bg-white/10" />
      <div class="mt-4 flex gap-3">
        <div class="h-12 w-44 rounded-full bg-emerald-500/30" />
        <div class="h-12 w-36 rounded-full bg-white/10" />
      </div>
    </div>
  </section>

  <!-- Carrossel principal -->
  <section
    v-else-if="currentSlide"
    aria-roledescription="carousel"
    aria-label="Destaques da loja"
    tabindex="0"
    class="relative touch-pan-y overflow-hidden rounded-3xl bg-zinc-950 shadow-md outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/40"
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
      <div :key="currentSlide.id" class="relative min-h-104 lg:min-h-116">
        <img
          v-if="currentSlide.image"
          :src="currentSlide.image"
          :alt="currentSlide.title"
          :loading="activeSlide === 0 ? 'eager' : 'lazy'"
          :fetchpriority="activeSlide === 0 ? 'high' : 'auto'"
          class="absolute inset-0 h-full w-full object-cover opacity-75"
        />
        <div class="absolute inset-0 bg-linear-to-r" :class="currentSlide.accentClass" />

        <div
          class="relative flex min-h-104 flex-col justify-center gap-5 px-6 pt-12 pb-16 sm:px-18 lg:min-h-116 lg:max-w-2xl lg:px-20"
        >
          <span
            class="w-fit rounded-full bg-emerald-500/20 px-3.5 py-1 text-xs font-extrabold tracking-wider text-emerald-300 uppercase backdrop-blur-xs"
          >
            {{ currentSlide.eyebrow }}
          </span>

          <h1 class="text-3xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl">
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
              class="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-[#25D366] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#20bd5a] active:scale-[0.98]"
            >
              <WhatsappIcon class="h-5 w-5" />
              <span>{{ currentSlide.ctaLabel }}</span>
            </a>

            <template v-else-if="currentSlide.product">
              <RouterLink
                :to="`/produto/${currentSlide.product.slug}`"
                class="inline-flex min-h-12 items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-extrabold text-zinc-950 transition hover:bg-emerald-400 active:scale-[0.98]"
              >
                <span>{{ currentSlide.ctaLabel }}</span>
                <span>· {{ formatCurrency(currentSlide.product.price) }}</span>
              </RouterLink>

              <button
                type="button"
                class="inline-flex min-h-12 w-12 items-center justify-center rounded-full bg-white text-zinc-900 shadow-xs transition hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.96]"
                aria-label="Adicionar destaque ao carrinho"
                title="Adicionar ao carrinho"
                @click="cart.addItem(currentSlide.product)"
              >
                <ShoppingBag class="h-5 w-5" />
              </button>
            </template>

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

    <!-- Setas laterais (tablet/desktop; mobile usa swipe) -->
    <template v-if="carouselSlides.length > 1">
      <button
        type="button"
        class="absolute top-1/2 left-4 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30 sm:grid"
        aria-label="Slide anterior"
        @click="prevSlide"
      >
        <ChevronLeft class="h-5 w-5" />
      </button>

      <button
        type="button"
        class="absolute top-1/2 right-4 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/30 sm:grid"
        aria-label="Próximo slide"
        @click="nextSlide"
      >
        <ChevronRight class="h-5 w-5" />
      </button>

      <!-- Indicadores (área de toque maior que a bolinha) -->
      <div class="absolute inset-x-0 bottom-3 flex items-center justify-center gap-0.5">
        <button
          v-for="(slide, idx) in carouselSlides"
          :key="slide.id"
          type="button"
          class="grid h-9 place-items-center px-1.5"
          :aria-label="`Ir para slide ${idx + 1}: ${slide.title}`"
          :aria-current="activeSlide === idx ? 'true' : undefined"
          @click="goToSlide(idx)"
        >
          <span
            class="block h-2.5 rounded-full transition-all duration-300"
            :class="
              activeSlide === idx
                ? 'w-8 bg-emerald-400'
                : 'w-2.5 bg-white/40 hover:bg-white/75'
            "
          />
        </button>
      </div>
    </template>
  </section>
</template>