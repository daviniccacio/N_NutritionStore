<script setup lang="ts">
import { MessageCircle, ShoppingBag } from 'lucide-vue-next'
import { useCartStore } from '@/stores/cart'
import { buildGeneralWhatsappUrl, STORE_CONFIG } from '@/utils/format'

const cart = useCartStore()
const generalWhatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
      <RouterLink to="/" class="flex items-center gap-2.5">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-sm font-black text-white shadow-sm">
          N
        </span>
        <span class="text-base font-extrabold tracking-tight text-zinc-900 sm:text-lg">
          {{ STORE_CONFIG.name }}
        </span>
      </RouterLink>

      <nav class="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex">
        <a href="/#objetivos" class="transition hover:text-zinc-900">Objetivos</a>
        <a href="/#catalogo" class="transition hover:text-zinc-900">Catálogo</a>
        <a href="/#diferenciais" class="transition hover:text-zinc-900">Diferenciais</a>
        <a href="/#duvidas" class="transition hover:text-zinc-900">Dúvidas</a>
        <a href="/#contato" class="transition hover:text-zinc-900">Contato</a>
      </nav>

      <div class="flex items-center gap-2.5">
        <button
          type="button"
          class="relative inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 py-2 text-sm font-semibold text-zinc-800 transition hover:border-zinc-300 hover:bg-zinc-50 active:scale-[0.98]"
          @click="cart.isOpen = true"
        >
          <ShoppingBag class="h-4 w-4 text-emerald-600" />
          <span>Carrinho</span>
          <span
            v-if="cart.totalItems > 0"
            class="grid h-5 min-w-5 place-items-center rounded-full bg-emerald-600 px-1.5 text-xs font-bold text-white"
          >
            {{ cart.totalItems }}
          </span>
        </button>

        <a
          :href="generalWhatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.98]"
        >
          <MessageCircle class="h-4 w-4" />
          <span class="hidden sm:inline">WhatsApp</span>
        </a>
      </div>
    </div>
  </header>
</template>