<script setup lang="ts">
import { ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'

interface SlideItem {
  url: string
  label: string
  isNutrition?: boolean
}

const props = defineProps<{
  mainImage: string
  galleryImages?: string[]
  nutritionImage?: string | null
  productName: string
}>()

const activeIndex = ref(0)
const touchStartX = ref(0)

const slides = computed<SlideItem[]>(() => {
  const list: SlideItem[] = []
  const seen = new Set<string>()

  if (props.mainImage) {
    seen.add(props.mainImage)
    list.push({ url: props.mainImage, label: 'Foto principal' })
  }

  for (const [idx, url] of (props.galleryImages ?? []).entries()) {
    if (url && !seen.has(url)) {
      seen.add(url)
      list.push({ url, label: `Foto ${idx + 2}` })
    }
  }

  if (props.nutritionImage && !seen.has(props.nutritionImage)) {
    seen.add(props.nutritionImage)
    list.push({
      url: props.nutritionImage,
      label: 'Tabela Nutricional',
      isNutrition: true,
    })
  }

  return list
})

watch(
  () => props.mainImage,
  () => {
    activeIndex.value = 0
  }
)

const currentSlide = computed(() => slides.value[activeIndex.value] ?? slides.value[0])

function prevSlide() {
  if (slides.value.length <= 1) return
  activeIndex.value = (activeIndex.value - 1 + slides.value.length) % slides.value.length
}

function nextSlide() {
  if (slides.value.length <= 1) return
  activeIndex.value = (activeIndex.value + 1) % slides.value.length
}

function onTouchStart(e: TouchEvent) {
  touchStartX.value = e.changedTouches[0]?.clientX ?? 0
}

function onTouchEnd(e: TouchEvent) {
  const endX = e.changedTouches[0]?.clientX ?? 0
  const diff = touchStartX.value - endX
  if (Math.abs(diff) > 40) {
    if (diff > 0) nextSlide()
    else prevSlide()
  }
}
</script>

<template>
  <div class="space-y-3">
    <!-- IMAGEM PRINCIPAL DO CARROSSEL -->
    <div
      class="group relative aspect-square overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-100 select-none"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <img
        v-if="currentSlide"
        :src="currentSlide.url"
        :alt="`${productName} - ${currentSlide.label}`"
        class="h-full w-full object-cover transition duration-300"
      />

      <!-- BADGE DE TABELA NUTRICIONAL / CONTADOR -->
      <div
        v-if="slides.length > 1"
        class="absolute top-3.5 right-3.5 rounded-full bg-zinc-900/80 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs"
      >
        {{ activeIndex + 1 }} / {{ slides.length }}
      </div>

      <div
        v-if="currentSlide?.isNutrition"
        class="absolute bottom-3.5 left-3.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-sm"
      >
        <FileSpreadsheet class="h-3.5 w-3.5" />
        <span>Tabela Nutricional</span>
      </div>

      <!-- BOTÕES ANTERIOR / PRÓXIMO -->
      <template v-if="slides.length > 1">
        <button
          type="button"
          aria-label="Imagem anterior"
          class="absolute top-1/2 left-3 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-800 shadow-sm backdrop-blur-xs transition hover:bg-white active:scale-95"
          @click="prevSlide"
        >
          <ChevronLeft class="h-5 w-5" />
        </button>

        <button
          type="button"
          aria-label="Próxima imagem"
          class="absolute top-1/2 right-3 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-zinc-200/80 bg-white/90 text-zinc-800 shadow-sm backdrop-blur-xs transition hover:bg-white active:scale-95"
          @click="nextSlide"
        >
          <ChevronRight class="h-5 w-5" />
        </button>
      </template>
    </div>

    <!-- MINIATURAS (THUMBNAILS) -->
    <div v-if="slides.length > 1" class="flex items-center gap-2.5 overflow-x-auto pb-1">
      <button
        v-for="(slide, idx) in slides"
        :key="slide.url + idx"
        type="button"
        class="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-zinc-100 transition"
        :class="
          idx === activeIndex
            ? 'border-emerald-600 ring-2 ring-emerald-600/20'
            : 'border-transparent opacity-70 hover:opacity-100'
        "
        :title="slide.label"
        @click="activeIndex = idx"
      >
        <img :src="slide.url" :alt="slide.label" class="h-full w-full object-cover" />
        <span
          v-if="slide.isNutrition"
          class="absolute inset-x-0 bottom-0 bg-emerald-600/90 py-0.5 text-center text-[9px] font-bold text-white uppercase"
        >
          Tabela
        </span>
      </button>
    </div>
  </div>
</template>