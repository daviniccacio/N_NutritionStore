<script setup lang="ts">
import { Instagram } from 'lucide-vue-next'
import { computed } from 'vue'
import WhatsAppIcon from '@/components/WhatsAppIcon.vue'
import { buildGeneralWhatsappUrl, STORE_CONFIG } from '@/utils/format'

const whatsappUrl = buildGeneralWhatsappUrl()
const currentYear = new Date().getFullYear()
const githubUrl = 'https://github.com/daviniccacio'

const instagramHandle = computed(() =>
  STORE_CONFIG.instagram.startsWith('@')
    ? STORE_CONFIG.instagram
    : `@${STORE_CONFIG.instagram}`,
)

const instagramUrl = computed(
  () => `https://www.instagram.com/${instagramHandle.value.replace(/^@/, '')}/`,
)

const navLinks = [
  { label: 'Catálogo', hash: '#catalogo' },
  { label: 'Dúvidas', hash: '#duvidas' },
  { label: 'Contato', hash: '#contato' },
]
</script>

<template>
  <footer class="border-t border-zinc-200/70 bg-white text-zinc-500">
    <div class="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div class="flex flex-col justify-between gap-8 md:flex-row md:items-center">
        <div class="space-y-2">
          <p class="text-base font-extrabold tracking-tight text-zinc-900">
            {{ STORE_CONFIG.name }}
          </p>
          <p class="text-xs text-zinc-500">
            Suplementos originais e atendimento rápido sem cadastro.
          </p>
        </div>

        <nav
          aria-label="Links do rodapé"
          class="flex flex-wrap items-center gap-6 text-sm font-medium text-zinc-600"
        >
          <RouterLink
            v-for="link in navLinks"
            :key="link.hash"
            :to="{ path: '/', hash: link.hash }"
            class="transition-colors hover:text-emerald-600 focus-visible:underline focus-visible:outline-none"
          >
            {{ link.label }}
          </RouterLink>
        </nav>

        <div class="flex items-center gap-5 text-sm">
          <a
            :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 font-medium text-zinc-700 transition-colors hover:text-emerald-600 focus-visible:underline focus-visible:outline-none"
          >
            <WhatsAppIcon class="h-4 w-4" />
            <span>WhatsApp</span>
          </a>

          <a
            :href="instagramUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 font-medium text-zinc-700 transition-colors hover:text-zinc-950 focus-visible:underline focus-visible:outline-none"
          >
            <Instagram class="h-4 w-4" />
            <span>{{ instagramHandle }}</span>
          </a>
        </div>
      </div>

      <div
        class="mt-10 flex flex-col items-center justify-between gap-3 border-t border-zinc-100 pt-6 text-xs text-zinc-500 sm:flex-row"
      >
        <p>© {{ currentYear }} {{ STORE_CONFIG.name }}</p>
        <p>
          Desenvolvido por
          <a
            :href="githubUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-zinc-700 underline-offset-4 transition-colors hover:text-emerald-600 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            Davi Nicacio
          </a>
        </p>
      </div>
    </div>
  </footer>
</template>