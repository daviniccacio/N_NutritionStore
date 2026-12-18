<script setup lang="ts">
import { RotateCcw, Search, X } from 'lucide-vue-next'
import { computed } from 'vue'
import { formatCurrency } from '@/utils/format'

export interface FilterCategory {
  id?: string
  slug: string
  name: string
}

const props = withDefaults(
  defineProps<{
    categories: FilterCategory[]
    selectedCategory: string
    searchQuery: string
    maxPrice: number
    minLimit?: number
    maxLimit: number
    step?: number
    totalCount: number
  }>(),
  {
    minLimit: 0,
    step: 5,
  },
)

const emit = defineEmits<{
  'update:selectedCategory': [value: string]
  'update:searchQuery': [value: string]
  'update:maxPrice': [value: number]
  clear: []
}>()

const pricePercent = computed(() => {
  const range = props.maxLimit - props.minLimit
  if (range <= 0) return 100
  const clamped = Math.min(props.maxLimit, Math.max(props.minLimit, props.maxPrice))
  return ((clamped - props.minLimit) / range) * 100
})

const isPriceFiltered = computed(() => props.maxPrice < props.maxLimit)

const hasActiveFilters = computed(
  () =>
    props.selectedCategory !== 'todos' ||
    props.searchQuery.trim().length > 0 ||
    isPriceFiltered.value,
)

const priceLabel = computed(() =>
  isPriceFiltered.value ? formatCurrency(props.maxPrice) : `Até ${formatCurrency(props.maxLimit)}`,
)

const countLabel = computed(() =>
  props.totalCount === 1 ? '1 produto' : `${props.totalCount} produtos`,
)

function onSearchInput(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:searchQuery', input.value)
}

function onPriceInput(event: Event) {
  const input = event.target as HTMLInputElement
  emit('update:maxPrice', Number(input.value))
}

function clearFilters() {
  emit('update:selectedCategory', 'todos')
  emit('update:searchQuery', '')
  emit('update:maxPrice', props.maxLimit)
  emit('clear')
}
</script>

<template>
  <section
    aria-label="Filtros do catálogo"
    class="rounded-2xl border border-zinc-200/85 bg-white p-4 shadow-2xs sm:p-5"
  >
    <!-- LINHA 1: BUSCA AMPLA + SLIDER DE PREÇO -->
    <div class="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-8">
      <!-- Busca -->
      <div class="relative flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
        />
        <input
          :value="searchQuery"
          type="search"
          placeholder="Buscar marca, produto ou sabor..."
          aria-label="Buscar marca, produto ou sabor"
          class="min-h-11 w-full rounded-xl border border-zinc-200/90 bg-zinc-50/90 py-2.5 pr-10 pl-10 text-sm font-medium text-zinc-900 placeholder:text-zinc-400 transition outline-none focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15"
          @input="onSearchInput"
        />
        <button
          v-if="searchQuery.trim()"
          type="button"
          aria-label="Limpar busca"
          class="absolute top-1/2 right-2.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-200/70 hover:text-zinc-700"
          @click="emit('update:searchQuery', '')"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      </div>

      <!-- Slider de preço sem recorte nas pontas -->
      <div class="w-full shrink-0 lg:w-72 xl:w-80">
        <div class="mb-1 flex items-center justify-between gap-2 text-xs">
          <label
            for="catalog-price-range"
            class="font-bold tracking-wide text-zinc-500 uppercase"
          >
            Preço até
          </label>
          <span
            class="font-extrabold tabular-nums transition-colors"
            :class="isPriceFiltered ? 'text-emerald-700' : 'text-zinc-900'"
          >
            {{ priceLabel }}
          </span>
        </div>

        <div class="relative flex h-8 w-full items-center">
          <!-- Trilha customizada -->
          <div class="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-zinc-200">
            <div
              class="h-full rounded-full bg-emerald-600"
              :style="{ width: `${pricePercent}%` }"
            />
          </div>

          <!-- Input nativo transparente com thumb customizado -->
          <input
            id="catalog-price-range"
            :value="maxPrice"
            type="range"
            :min="minLimit"
            :max="maxLimit"
            :step="step"
            :aria-valuetext="priceLabel"
            class="price-range relative z-10 h-8 w-full cursor-pointer appearance-none bg-transparent focus:outline-none"
            @input="onPriceInput"
          />
        </div>
      </div>
    </div>

    <!-- LINHA 2: CATEGORIAS + CONTADOR + LIMPAR -->
    <div
      class="mt-4 flex flex-col gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div
        role="group"
        aria-label="Filtrar por categoria"
        class="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible"
      >
        <button
          type="button"
          :aria-pressed="selectedCategory === 'todos'"
          class="inline-flex min-h-9.5 shrink-0 items-center rounded-full px-4 py-1.5 text-sm font-bold whitespace-nowrap transition active:scale-[0.98]"
          :class="
            selectedCategory === 'todos'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-900'
          "
          @click="emit('update:selectedCategory', 'todos')"
        >
          Todos
        </button>

        <button
          v-for="cat in categories"
          :key="cat.id ?? cat.slug"
          type="button"
          :aria-pressed="selectedCategory === cat.slug"
          class="inline-flex min-h-9.5 shrink-0 items-center rounded-full px-4 py-1.5 text-sm font-bold whitespace-nowrap transition active:scale-[0.98]"
          :class="
            selectedCategory === cat.slug
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/80 hover:text-zinc-900'
          "
          @click="emit('update:selectedCategory', cat.slug)"
        >
          {{ cat.name }}
        </button>
      </div>

      <div class="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
        <span class="text-xs font-semibold tabular-nums text-zinc-500">
          {{ countLabel }}
        </span>

        <button
          v-if="hasActiveFilters"
          type="button"
          class="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs font-bold text-zinc-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 active:scale-[0.98]"
          @click="clearFilters"
        >
          <RotateCcw class="h-3.5 w-3.5" />
          <span>Limpar</span>
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.no-scrollbar {
  scrollbar-width: none;
}
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

/* Remove a aparência nativa da trilha para usar a trilha emerald sem recorte */
.price-range::-webkit-slider-runnable-track {
  height: 6px;
  border-radius: 9999px;
  background: transparent;
}

.price-range::-moz-range-track {
  height: 6px;
  border-radius: 9999px;
  background: transparent;
  border: none;
}

/* Thumb customizado — Chrome, Edge e Safari */
.price-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  height: 20px;
  width: 20px;
  margin-top: -7px;
  border-radius: 9999px;
  background: #ffffff;
  border: 2.5px solid #059669;
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.16);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.price-range:hover::-webkit-slider-thumb {
  transform: scale(1.1);
  box-shadow: 0 0 0 5px rgb(16 185 129 / 0.16), 0 1px 4px rgb(0 0 0 / 0.18);
}

.price-range:active::-webkit-slider-thumb,
.price-range:focus-visible::-webkit-slider-thumb {
  transform: scale(1.14);
  box-shadow: 0 0 0 6px rgb(16 185 129 / 0.24), 0 2px 6px rgb(0 0 0 / 0.2);
}

/* Thumb customizado — Firefox */
.price-range::-moz-range-thumb {
  box-sizing: border-box;
  height: 20px;
  width: 20px;
  border-radius: 9999px;
  background: #ffffff;
  border: 2.5px solid #059669;
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.16);
  transition: transform 150ms ease, box-shadow 150ms ease;
}

.price-range:hover::-moz-range-thumb {
  transform: scale(1.1);
  box-shadow: 0 0 0 5px rgb(16 185 129 / 0.16), 0 1px 4px rgb(0 0 0 / 0.18);
}

.price-range:active::-moz-range-thumb,
.price-range:focus-visible::-moz-range-thumb {
  transform: scale(1.14);
  box-shadow: 0 0 0 6px rgb(16 185 129 / 0.24), 0 2px 6px rgb(0 0 0 / 0.2);
}
</style>