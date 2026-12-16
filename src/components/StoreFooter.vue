<script setup lang="ts">
import { buildGeneralWhatsappUrl, STORE_CONFIG } from '@/utils/format'

const whatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <footer class="border-t border-stone-200 px-5 py-8 text-center text-sm text-stone-500">
    © {{ STORE_CONFIG.name }} ·
    <a
      href="https://www.instagram.com/n.nutrition_/"
      target="_blank"
      rel="noreferrer"
      class="font-medium text-stone-700 hover:text-emerald-700"
    >
      {{ STORE_CONFIG.instagram }}
    </a>
  </footer>
</template>