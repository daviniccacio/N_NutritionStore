<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from '@/components/StoreFooter.vue'
import AppHeader from '@/components/StoreHeader.vue'
import CartDrawer from '@/components/CartDrawer.vue'

const route = useRoute()
const isAdminRoute = computed(() => route.path.startsWith('/admin'))
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-zinc-50 text-zinc-900">
    <AppHeader v-if="!isAdminRoute" />

    <div class="flex-1">
      <RouterView />
    </div>

    <AppFooter v-if="!isAdminRoute" />
    <CartDrawer v-if="!isAdminRoute" />
  </div>
</template>