<script setup lang="ts">
import { ShoppingBag } from 'lucide-vue-next'
import { onMounted, onUnmounted, ref, watch } from 'vue'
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
            class="absolute bottom-0 left-0 h-[3px] w-full origin-center rounded-full bg-emerald-600 transition-transform duration-300 ease-out"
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
        <button
          type="button"
          class="relative inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-extrabold whitespace-nowrap text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
          @click="cart.isOpen = true"
        >
          <ShoppingBag class="h-4 w-4 text-emerald-600" />
          <span>Carrinho</span>
          <span
            v-if="cart.totalItems > 0"
            class="grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1.5 text-xs font-extrabold text-white"
          >
            {{ cart.totalItems }}
          </span>
        </button>

        <a
          :href="generalWhatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-extrabold whitespace-nowrap text-white shadow-xs transition hover:bg-[#20bd5a] active:scale-[0.98]"
        >
          <svg
            viewBox="0 0 32 32"
            fill="currentColor"
            aria-hidden="true"
            class="h-4 w-4 shrink-0"
          >
            <path
              d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.46 1.71 6.402L3.1 28.8l6.584-1.726a12.74 12.74 0 0 0 6.32 1.674h.006c7.058 0 12.796-5.74 12.796-12.8a12.72 12.72 0 0 0-3.75-9.05A12.71 12.71 0 0 0 16.004 3.2zm0 23.386h-.004a10.58 10.58 0 0 1-5.394-1.478l-.388-.23-3.908 1.024 1.044-3.81-.252-.402a10.566 10.566 0 0 1-1.622-5.642c0-5.844 4.756-10.6 10.604-10.6a10.53 10.53 0 0 1 7.496 3.106 10.53 10.53 0 0 1 3.102 7.498c0 5.846-4.756 10.534-10.68 10.534zm5.816-7.942c-.318-.16-1.886-.93-2.178-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.238-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.586-1.886-1.772-2.204-.186-.318-.02-.49.14-.648.144-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546l-.61-.01c-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654s1.14 3.078 1.3 3.29c.16.212 2.244 3.426 5.436 4.804.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.886-.77 2.152-1.514.266-.744.266-1.382.186-1.514-.08-.132-.292-.212-.61-.372z"
            />
          </svg>
          <span class="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header-font {
  font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
}
</style>