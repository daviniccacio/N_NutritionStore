<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useCartStore } from '@/stores/cart'
import { buildGeneralWhatsappUrl, STORE_CONFIG } from '@/utils/format'

const route = useRoute()
const cart = useCartStore()
const generalWhatsappUrl = buildGeneralWhatsappUrl()

const navItems = [
  { id: 'catalogo', label: 'Catálogo', href: '/#catalogo' },
  { id: 'duvidas', label: 'Dúvidas', href: '/#duvidas' },
  { id: 'contato', label: 'Contato', href: '/#contato' },
] as const

type SectionId = (typeof navItems)[number]['id'] | ''

const activeSection = ref<SectionId>('')
const isScrolled = ref(false)

const hasCartItems = computed(() => cart.totalItems > 0)
const isAnimating = ref(false)
const bagWrapperRef = ref<HTMLElement | null>(null)
let animationTimer: ReturnType<typeof setTimeout> | null = null

const cartAriaLabel = computed(() => {
  if (!hasCartItems.value) return 'Abrir carrinho vazio'
  const unit = cart.totalItems === 1 ? 'item' : 'itens'
  return `Abrir carrinho com ${cart.totalItems} ${unit}`
})

async function triggerBagAnimation() {
  isAnimating.value = false
  await nextTick()
  void bagWrapperRef.value?.offsetWidth
  isAnimating.value = true

  if (animationTimer) clearTimeout(animationTimer)
  animationTimer = setTimeout(() => {
    isAnimating.value = false
    animationTimer = null
  }, 820)
}

watch(
  () => cart.totalItems,
  (nextTotal, prevTotal) => {
    if (nextTotal > prevTotal) {
      void triggerBagAnimation()
    }
  },
)

function updateActiveSection() {
  isScrolled.value = window.scrollY > 12

  if (route.path.startsWith('/produto/')) {
    activeSection.value = 'catalogo'
    return
  }

  if (route.path !== '/') {
    activeSection.value = ''
    return
  }

  const nearBottom =
    window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40
  if (nearBottom) {
    activeSection.value = 'contato'
    return
  }

  const triggerLine = 160
  let current: SectionId = ''

  for (const item of navItems) {
    const el = document.getElementById(item.id)
    if (!el) continue
    const rect = el.getBoundingClientRect()
    if (rect.top <= triggerLine && rect.bottom > 100) {
      current = item.id
    }
  }

  activeSection.value = current
}

watch(
  () => route.fullPath,
  () => {
    requestAnimationFrame(updateActiveSection)
  },
)

onMounted(() => {
  updateActiveSection()
  window.addEventListener('scroll', updateActiveSection, { passive: true })
  window.addEventListener('resize', updateActiveSection, { passive: true })
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateActiveSection)
  window.removeEventListener('resize', updateActiveSection)
  if (animationTimer) clearTimeout(animationTimer)
})
</script>

<template>
  <header
    class="header-font sticky top-0 z-30 transition-all duration-200"
    :class="
      isScrolled
        ? 'border-b border-zinc-200/90 bg-white/95 shadow-xs backdrop-blur-md'
        : 'border-b border-zinc-200/60 bg-white/85 backdrop-blur-md'
    "
  >
    <div
      class="flex h-18 w-full items-center justify-between px-4 sm:px-8 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-4 lg:px-10"
    >
      <!-- LOGO OFICIAL -->
      <RouterLink
        to="/"
        class="group flex shrink-0 items-center gap-2.5 justify-self-start focus:outline-none"
        @click="activeSection = ''"
      >
        <img
          src="/images/logo-nutrition.png"
          :alt="STORE_CONFIG.name"
          class="h-12 w-auto origin-left scale-120 object-contain mix-blend-multiply transition-transform duration-200 group-hover:scale-125 sm:h-14"
        />
      </RouterLink>

      <!-- NAVEGAÇÃO COM SUBLINHADO ANIMADO (CENTRALIZADA) -->
      <nav
        aria-label="Navegação principal"
        class="hidden items-center gap-7 justify-self-center md:flex lg:gap-10"
      >
        <a
          v-for="item in navItems"
          :key="item.id"
          :href="item.href"
          class="group relative py-2 text-[15px] font-extrabold tracking-tight whitespace-nowrap transition-colors duration-200 focus:outline-none"
          :class="
            activeSection === item.id
              ? 'text-emerald-600'
              : 'text-zinc-700 hover:text-emerald-600'
          "
          @click="activeSection = item.id"
        >
          <span>{{ item.label }}</span>
          <span
            class="absolute bottom-0 left-0 h-0.75 w-full origin-center rounded-full bg-emerald-600 transition-transform duration-300 ease-out"
            :class="
              activeSection === item.id
                ? 'scale-x-100'
                : 'scale-x-0 group-hover:scale-x-100'
            "
          />
        </a>
      </nav>

      <!-- AÇÕES: CARRINHO + WHATSAPP OFICIAL -->
      <div class="flex shrink-0 items-center gap-3 justify-self-end">
        <!-- BOTÃO CARRINHO -->
        <button
          type="button"
          :aria-label="cartAriaLabel"
          class="group relative inline-flex min-h-10 cursor-pointer items-center gap-3 overflow-visible rounded-full border bg-white py-2 pr-4 pl-3 text-sm font-extrabold whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:outline-none"
          :class="[
            hasCartItems
              ? 'border-emerald-200 text-zinc-900 hover:border-emerald-300 hover:shadow-emerald-600/10'
              : 'border-zinc-200 text-zinc-800 hover:border-zinc-300 hover:bg-zinc-50',
            isAnimating ? 'cart-btn-pulse' : '',
          ]"
          @click="cart.isOpen = true"
        >
          <!-- Ícone da sacola + badge posicionado em cima no lado direito -->
          <span
            ref="bagWrapperRef"
            class="relative inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center overflow-visible"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
              class="h-5.5 w-5.5 text-emerald-600 transition-transform duration-200"
              :class="
                isAnimating
                  ? 'bag-happy-bounce'
                  : 'group-hover:-rotate-8 group-hover:scale-110'
              "
            >
              <!-- Preenchimento sólido quando há 1+ itens -->
              <path
                d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"
                fill="currentColor"
                stroke="none"
                class="transition-opacity duration-200"
                :class="hasCartItems ? 'opacity-100' : 'opacity-0'"
              />
              <!-- Contorno -->
              <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
              <!-- Divisão superior -->
              <path
                v-if="hasCartItems"
                d="M4.2 6h15.6"
                class="stroke-white"
              />
              <path v-else d="M3 6h18" />
              <!-- Alça frontal -->
              <path
                d="M16 10a4 4 0 0 1-8 0"
                class="transition-colors duration-200"
                :class="hasCartItems ? 'stroke-white' : 'stroke-current'"
              />
            </svg>

            <!-- Badge numérico no canto superior direito da sacola -->
            <Transition
              enter-active-class="transition-opacity duration-150 ease-out"
              enter-from-class="opacity-0"
              enter-to-class="opacity-100"
              leave-active-class="transition-opacity duration-150 ease-in"
              leave-from-class="opacity-100"
              leave-to-class="opacity-0"
            >
              <span
                v-if="hasCartItems"
                class="pointer-events-none absolute -top-1.5 -right-2 z-10 inline-flex"
              >
                <span
                  class="grid h-4.5 min-w-4.5 place-items-center rounded-full bg-zinc-900 px-1 text-[10px] leading-none font-black tabular-nums text-white ring-2 ring-white"
                  :class="{ 'badge-pop': isAnimating }"
                >
                  {{ cart.totalItems }}
                </span>
              </span>
            </Transition>
          </span>

          <span>Carrinho</span>
        </button>

        <!-- BOTÃO WHATSAPP -->
        <a
          :href="generalWhatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="wa-btn relative inline-flex min-h-10 items-center gap-2 overflow-hidden rounded-full bg-[#25D366] px-4 py-2 text-sm font-extrabold whitespace-nowrap text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1fc35c] hover:shadow-md hover:shadow-[#25D366]/35 active:translate-y-0 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-[#25D366]/50 focus-visible:outline-none"
        >
          <span aria-hidden="true" class="wa-sheen pointer-events-none" />

          <svg
            viewBox="0 0 32 32"
            fill="currentColor"
            aria-hidden="true"
            class="wa-icon relative z-10 h-4 w-4 shrink-0"
          >
            <path
              d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.46 1.71 6.402L3.1 28.8l6.584-1.726a12.74 12.74 0 0 0 6.32 1.674h.006c7.058 0 12.796-5.74 12.796-12.8a12.72 12.72 0 0 0-3.75-9.05A12.71 12.71 0 0 0 16.004 3.2zm0 23.386h-.004a10.58 10.58 0 0 1-5.394-1.478l-.388-.23-3.908 1.024 1.044-3.81-.252-.402a10.566 10.566 0 0 1-1.622-5.642c0-5.844 4.756-10.6 10.604-10.6a10.53 10.53 0 0 1 7.496 3.106 10.53 10.53 0 0 1 3.102 7.498c0 5.846-4.756 10.534-10.68 10.534zm5.816-7.942c-.318-.16-1.886-.93-2.178-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.238-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.586-1.886-1.772-2.204-.186-.318-.02-.49.14-.648.144-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546l-.61-.01c-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654s1.14 3.078 1.3 3.29c.16.212 2.244 3.426 5.436 4.804.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.886-.77 2.152-1.514.266-.744.266-1.382.186-1.514-.08-.132-.292-.212-.61-.372z"
            />
          </svg>
          <span class="relative z-10 hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header-font {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
}

/* Pulso leve no botão quando entra item novo */
.cart-btn-pulse {
  animation: cart-btn-pulse 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes cart-btn-pulse {
  0% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgb(16 185 129 / 0.28);
  }
  30% {
    transform: scale(1.05);
    box-shadow: 0 0 0 5px rgb(16 185 129 / 0.1);
  }
  60% {
    transform: scale(0.985);
    box-shadow: 0 0 0 8px rgb(16 185 129 / 0);
  }
  100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgb(16 185 129 / 0);
  }
}

/* Sacola: prepara -> pula alto -> treme feliz -> aterriza -> pulinho final */
.bag-happy-bounce {
  transform-origin: center bottom;
  animation: bag-happy-bounce 0.78s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes bag-happy-bounce {
  0% {
    transform: translateY(0) scale(1, 1) rotate(0deg);
  }
  12% {
    transform: translateY(1.5px) scale(1.1, 0.88) rotate(0deg);
  }
  28% {
    transform: translateY(-7px) scale(0.92, 1.14) rotate(-13deg);
  }
  42% {
    transform: translateY(-4px) scale(1.04, 0.96) rotate(13deg);
  }
  56% {
    transform: translateY(1.5px) scale(1.12, 0.88) rotate(-8deg);
  }
  70% {
    transform: translateY(-3px) scale(0.96, 1.06) rotate(7deg);
  }
  84% {
    transform: translateY(0.5px) scale(1.02, 0.98) rotate(-3deg);
  }
  100% {
    transform: translateY(0) scale(1, 1) rotate(0deg);
  }
}

/* Badge no canto superior direito da sacola: salto elástico */
.badge-pop {
  transform-origin: center;
  animation: badge-pop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes badge-pop {
  0% {
    transform: scale(0.6) rotate(0deg);
  }
  38% {
    transform: scale(1.42) rotate(10deg);
  }
  62% {
    transform: scale(0.88) rotate(-6deg);
  }
  82% {
    transform: scale(1.12) rotate(2deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}

/* WhatsApp: brilho diagonal + wiggle no ícone ao passar o mouse */
.wa-sheen {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -65%;
  width: 48%;
  background: linear-gradient(90deg, transparent, rgb(255 255 255 / 0.34), transparent);
  transform: translateX(0) skewX(-20deg);
}

.wa-btn:hover .wa-sheen {
  animation: wa-sheen-sweep 0.65s ease-out;
}

@keyframes wa-sheen-sweep {
  from {
    transform: translateX(0) skewX(-20deg);
  }
  to {
    transform: translateX(460%) skewX(-20deg);
  }
}

.wa-btn:hover .wa-icon {
  animation: wa-wiggle 0.5s ease-in-out;
}

@keyframes wa-wiggle {
  0%,
  100% {
    transform: rotate(0deg);
  }
  20% {
    transform: rotate(-14deg);
  }
  45% {
    transform: rotate(12deg);
  }
  70% {
    transform: rotate(-8deg);
  }
  88% {
    transform: rotate(4deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cart-btn-pulse,
  .bag-happy-bounce,
  .badge-pop,
  .wa-btn:hover .wa-sheen,
  .wa-btn:hover .wa-icon {
    animation: none !important;
  }
}
</style>