<script setup lang="ts">
import { ShoppingBag } from 'lucide-vue-next'
import { useCartStore } from '@/stores/cart'
import type { Product } from '@/types/store'
import { formatBRL } from '@/utils/format'

const props = defineProps<{
  product: Product
}>()

const cart = useCartStore()
</script>

<template>
  <article
    class="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-md"
  >
    <router-link
      :to="`/produto/${product.slug}`"
      class="relative aspect-square overflow-hidden bg-stone-100"
    >
      <img
        :src="product.image_url"
        :alt="product.name"
        loading="lazy"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
      />

      <span
        v-if="product.badge"
        class="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-emerald-700 shadow-xs"
      >
        {{ product.badge }}
      </span>

      <span
        v-if="!product.in_stock"
        class="absolute inset-x-3 bottom-3 rounded-xl bg-stone-900/85 py-1.5 text-center text-xs font-semibold text-white"
      >
        Esgotado no momento
      </span>
    </router-link>

    <div class="flex flex-1 flex-col p-4">
      <span class="text-xs font-medium text-stone-500">
        {{ product.category_name }} · {{ product.brand }}
      </span>

      <router-link
        :to="`/produto/${product.slug}`"
        class="mt-1 line-clamp-2 text-sm font-bold leading-snug text-stone-900 transition group-hover:text-emerald-700 md:text-base"
      >
        {{ product.name }}
      </router-link>

      <span class="mt-0.5 text-xs text-stone-500">{{ product.spec_label }}</span>

      <div class="mt-auto pt-4">
        <div class="flex items-baseline gap-2">
          <span class="text-lg font-extrabold text-stone-900">
            {{ formatBRL(product.price) }}
          </span>
          <span
            v-if="product.original_price && product.original_price > product.price"
            class="text-xs text-stone-400 line-through"
          >
            {{ formatBRL(product.original_price) }}
          </span>
        </div>

        <div class="mt-3 flex gap-2">
          <button
            type="button"
            :disabled="!product.in_stock"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-stone-300 sm:text-sm"
            @click="cart.addItem(product)"
          >
            <ShoppingBag class="h-3.5 w-3.5" />
            Adicionar
          </button>

          <router-link
            :to="`/produto/${product.slug}`"
            class="rounded-full border border-stone-200 px-3 py-2.5 text-xs font-semibold text-stone-700 transition hover:border-stone-900 hover:text-stone-950"
          >
            Detalhes
          </router-link>
        </div>
      </div>
    </div>
  </article>
</template>