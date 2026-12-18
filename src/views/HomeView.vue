<script setup lang="ts">
import {
  ArrowRight,
  ChevronDown,
  Dumbbell,
  Flame,
  HeartPulse,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Zap,
} from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { formatCurrency, STORE_CONFIG } from '@/utils/format'
import HeroCarousel from '@/components/HeroCarousel.vue'
import ContactShowcase from '@/components/ContactShowcase.vue'
import WhatsAppIcon from '@/components/WhatsAppIcon.vue'

const catalog = useCatalogStore()
const cart = useCartStore()

const selectedCategory = ref<string>('todos')
const searchQuery = ref('')
const maxPrice = ref<number>(300)
const openFaqIndex = ref<number | null>(0)

onMounted(async () => {
  if (!catalog.initialized) {
    await catalog.fetchCatalog(false)
  }
})

const highestProductPrice = computed(() => {
  if (!catalog.activeProducts.length) return 300
  const max = Math.max(...catalog.activeProducts.map((p) => Number(p.price)))
  return Math.max(30, Math.ceil(max / 10) * 10)
})

// Sincroniza o filtro inicial com o maior preço real do catálogo
watch(
  highestProductPrice,
  (newMax, oldMax) => {
    if (oldMax === undefined || maxPrice.value >= oldMax || maxPrice.value > newMax) {
      maxPrice.value = newMax
    }
  },
  { immediate: true },
)

const filteredProducts = computed(() => {
  return catalog.activeProducts.filter((product) => {
    const matchesCategory =
      selectedCategory.value === 'todos' || product.category_slug === selectedCategory.value

    const q = searchQuery.value.trim().toLowerCase()
    const matchesQuery =
      !q ||
      product.name.toLowerCase().includes(q) ||
      product.brand.toLowerCase().includes(q) ||
      product.spec_label.toLowerCase().includes(q)

    const matchesPrice = Number(product.price) <= maxPrice.value

    return matchesCategory && matchesQuery && matchesPrice
  })
})

function selectCategoryAndScroll(slug: string) {
  selectedCategory.value = slug
  const el = document.getElementById('catalogo')
  if (el) el.scrollIntoView({ behavior: 'smooth' })
}

const objectives = [
  {
    title: 'Ganho de Massa',
    subtitle: 'Whey concentrado, isolado e blends proteicos',
    categorySlug: 'whey',
    icon: Dumbbell,
  },
  {
    title: 'Força & Explosão',
    subtitle: 'Creatina monohidratada e selo Creapure',
    categorySlug: 'creatina',
    icon: Zap,
  },
  {
    title: 'Energia & Foco',
    subtitle: 'Pré-treinos de alta performance para treinos intensos',
    categorySlug: 'pre-treino',
    icon: Flame,
  },
  {
    title: 'Snacks & Saúde',
    subtitle: 'Barras proteicas, pastas e multivitamínicos',
    categorySlug: 'consumiveis',
    icon: HeartPulse,
  },
]

const faqs = [
  {
    question: 'Como funciona o pedido pelo site e fechamento no WhatsApp?',
    answer:
      'Você monta seu carrinho aqui no catálogo com sabores e quantidades, escolhe entrega ou retirada na loja e envia o resumo pronto com código de pedido direto para o nosso WhatsApp.',
  },
  {
    question: 'Os suplementos são originais e lacrados?',
    answer:
      'Sim. Trabalhamos exclusivamente com marcas oficiais (Growth, Max Titanium, Integralmédica, Dux, Dr. Peanut, Bold e Darkness), todos com lacre de fábrica e validade longa.',
  },
  {
    question: 'Qual o prazo de entrega e como funciona o frete grátis?',
    answer: `Pedidos a partir de ${formatCurrency(STORE_CONFIG.freeShippingMin)} ganham frete grátis na região. Você também pode optar por retirada rápida sem custo de entrega.`,
  },
  {
    question: 'Quais formas de pagamento vocês aceitam?',
    answer:
      'Aceitamos Pix, cartão de crédito/débito na entrega ou retirada e dinheiro. Você escolhe a forma preferida antes de finalizar o pedido.',
  },
]
</script>

<template>
  <main class="mx-auto max-w-6xl space-y-16 px-4 py-8 sm:px-6 sm:py-10">
    <!-- SHOWCASE DOS 10 MODELOS DE HERO -->
    <HeroCarousel />

    <!-- SEÇÃO: COMPRE POR OBJETIVO -->
    <section id="objetivos" class="space-y-5 scroll-mt-24">
      <div>
        <p class="text-xs font-extrabold tracking-wider text-emerald-600 uppercase">
          Escolha rápida
        </p>
        <h2 class="mt-0.5 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-[1.75rem]">
          Compre pelo seu objetivo
        </h2>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <button
          v-for="obj in objectives"
          :key="obj.categorySlug"
          type="button"
          class="group relative flex flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/50 sm:p-6"
          :class="
            selectedCategory === obj.categorySlug
              ? 'border-emerald-500 bg-linear-to-br from-emerald-50/90 via-white to-white shadow-md shadow-emerald-600/10'
              : 'border-zinc-200/90 bg-white hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg hover:shadow-zinc-900/5'
          "
          @click="selectCategoryAndScroll(obj.categorySlug)"
        >
          <!-- Ícone marca-d'água sutil no fundo -->
          <component
            :is="obj.icon"
            aria-hidden="true"
            class="pointer-events-none absolute -right-4 -bottom-4 h-24 w-24 text-emerald-600/5 transition-transform duration-300 group-hover:scale-110 group-hover:text-emerald-600/10"
          />

          <div class="relative z-10 flex items-start justify-between">
            <span
              class="grid h-11 w-11 place-items-center rounded-2xl ring-1 transition-all duration-200 sm:h-12 sm:w-12"
              :class="
                selectedCategory === obj.categorySlug
                  ? 'bg-emerald-600 text-white ring-emerald-600 shadow-sm shadow-emerald-600/25'
                  : 'bg-emerald-50 text-emerald-600 ring-emerald-100 group-hover:bg-emerald-600 group-hover:text-white group-hover:ring-emerald-600'
              "
            >
              <component :is="obj.icon" class="h-5 w-5" />
            </span>

            <span
              class="grid h-8 w-8 place-items-center rounded-full border transition-all duration-200"
              :class="
                selectedCategory === obj.categorySlug
                  ? 'border-zinc-900 bg-zinc-900 text-white -rotate-45'
                  : 'border-zinc-200 bg-zinc-50 text-zinc-400 group-hover:border-zinc-900 group-hover:bg-zinc-900 group-hover:text-white group-hover:-rotate-45'
              "
            >
              <ArrowRight class="h-4 w-4" />
            </span>
          </div>

          <div class="relative z-10 mt-6 space-y-1 sm:mt-7">
            <h3 class="text-[15px] leading-tight font-extrabold tracking-tight text-zinc-900 sm:text-base">
              {{ obj.title }}
            </h3>
            <p class="text-xs leading-relaxed text-zinc-500">
              {{ obj.subtitle }}
            </p>
          </div>
        </button>
      </div>
    </section>

    <!-- CATÁLOGO COMPLETO -->
    <section id="catalogo" class="space-y-6 scroll-mt-24">
      <div
        class="flex flex-col gap-4 rounded-2xl border border-zinc-200/80 bg-white p-4 shadow-2xs md:flex-row md:items-center md:justify-between"
      >
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="rounded-full px-4 py-2 text-sm font-bold transition"
            :class="
              selectedCategory === 'todos'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70'
            "
            @click="selectedCategory = 'todos'"
          >
            Todos
          </button>

          <button
            v-for="cat in catalog.categories"
            :key="cat.id"
            type="button"
            class="rounded-full px-4 py-2 text-sm font-bold transition"
            :class="
              selectedCategory === cat.slug
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70'
            "
            @click="selectedCategory = cat.slug"
          >
            {{ cat.name }}
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <div class="relative flex-1 sm:w-56">
            <Search
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Buscar marca ou produto..."
              class="w-full rounded-full border border-zinc-200 bg-zinc-50 py-2 pr-4 pl-9 text-sm text-zinc-800 outline-none transition focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <div class="flex items-center gap-3">
            <span class="text-xs font-medium text-zinc-500">Preço até</span>
            <input
              v-model.number="maxPrice"
              type="range"
              min="30"
              :max="highestProductPrice"
              step="5"
              class="h-1.5 w-28 cursor-pointer accent-emerald-600"
            />
            <span class="min-w-20 text-right text-sm font-bold text-zinc-900">
              {{ formatCurrency(maxPrice) }}
            </span>
          </div>
        </div>
      </div>

      <div v-if="filteredProducts.length" class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="product in filteredProducts"
          :key="product.id"
          class="group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200/90 bg-white transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md"
        >
          <div>
            <RouterLink
              :to="`/produto/${product.slug}`"
              class="relative block aspect-square overflow-hidden bg-zinc-100"
            >
              <img
                :src="product.image_url"
                :alt="product.name"
                loading="lazy"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span
                v-if="product.badge"
                class="absolute top-3 left-3 rounded-full bg-zinc-900/90 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs"
              >
                {{ product.badge }}
              </span>
            </RouterLink>

            <div class="space-y-1.5 p-4">
              <p class="text-xs font-bold tracking-wider text-emerald-600 uppercase">
                {{ product.brand }}
              </p>
              <RouterLink
                :to="`/produto/${product.slug}`"
                class="line-clamp-1 text-base font-extrabold text-zinc-900 transition hover:text-emerald-700"
              >
                {{ product.name }}
              </RouterLink>
              <p class="text-xs text-zinc-500">
                {{ product.spec_label }}
              </p>
            </div>
          </div>

          <div class="space-y-3 px-4 pb-4">
            <div class="flex items-baseline gap-2">
              <span class="text-lg font-extrabold text-zinc-900">
                {{ formatCurrency(product.price) }}
              </span>
              <span v-if="product.original_price" class="text-xs text-zinc-400 line-through">
                {{ formatCurrency(product.original_price) }}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 active:scale-[0.98]"
                @click="cart.addItem(product)"
              >
                <ShoppingBag class="h-3.5 w-3.5" />
                <span>+ Carrinho</span>
              </button>

              <RouterLink
                :to="`/produto/${product.slug}`"
                class="rounded-xl border border-zinc-200 px-3 py-2.5 text-xs font-bold text-zinc-700 transition hover:bg-zinc-50"
              >
                Detalhes
              </RouterLink>
            </div>
          </div>
        </article>
      </div>

      <div
        v-else
        class="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center"
      >
        <p class="text-base font-bold text-zinc-800">Nenhum suplemento encontrado</p>
        <p class="mt-1 text-sm text-zinc-500">
          Tente aumentar o filtro de preço ou selecionar outra categoria.
        </p>
        <button
          type="button"
          class="mt-4 rounded-full bg-zinc-900 px-5 py-2 text-xs font-bold text-white"
          @click="
            selectedCategory = 'todos';
            searchQuery = '';
            maxPrice = highestProductPrice
          "
        >
          Limpar filtros
        </button>
      </div>
    </section>

    <!-- NOVA SEÇÃO: DIFERENCIAIS DA LOJA -->
    <section id="diferenciais" class="scroll-mt-24">
      <div class="grid gap-4 rounded-3xl border border-zinc-200 bg-white p-6 sm:grid-cols-3 sm:p-8">
        <div class="flex items-start gap-3.5">
          <span
            class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"
          >
            <ShieldCheck class="h-5 w-5" />
          </span>
          <div>
            <h3 class="text-sm font-extrabold text-zinc-900">100% Originais e Lacrados</h3>
            <p class="mt-1 text-xs leading-relaxed text-zinc-500">
              Marcas oficiais com procedência garantida.
            </p>
          </div>
        </div>

        <div class="flex items-start gap-3.5">
          <span
            class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600"
          >
            <Truck class="h-5 w-5" />
          </span>
          <div>
            <h3 class="text-sm font-extrabold text-zinc-900">Entrega Rápida ou Retirada</h3>
            <p class="mt-1 text-xs leading-relaxed text-zinc-500">
              Frete grátis a partir de {{ formatCurrency(STORE_CONFIG.freeShippingMin) }} ou
              retirada rápida.
            </p>
          </div>
        </div>

        <div class="flex items-start gap-3.5">
          <span
            class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#25D366]"
          >
            <WhatsAppIcon class="h-5 w-5" />
          </span>
          <div>
            <h3 class="text-sm font-extrabold text-zinc-900">Atendimento Direto</h3>
            <p class="mt-1 text-xs leading-relaxed text-zinc-500">
              Sem cadastro: feche seu pedido com suporte humano.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- NOVA SEÇÃO: DÚVIDAS FREQUENTES (FAQ) -->
    <section id="duvidas" class="space-y-5 scroll-mt-24">
      <div>
        <p class="text-xs font-bold tracking-wider text-emerald-600 uppercase">
          Tire suas dúvidas
        </p>
        <h2 class="text-2xl font-extrabold tracking-tight text-zinc-900">
          Perguntas frequentes
        </h2>
      </div>

      <div
        class="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 bg-white"
      >
        <div v-for="(item, index) in faqs" :key="item.question" class="p-5">
          <button
            type="button"
            class="flex w-full items-center justify-between gap-4 text-left text-sm font-bold text-zinc-900 sm:text-base"
            @click="openFaqIndex = openFaqIndex === index ? null : index"
          >
            <span>{{ item.question }}</span>
            <ChevronDown
              class="h-4 w-4 shrink-0 text-zinc-500 transition-transform duration-200"
              :class="openFaqIndex === index ? 'rotate-180 text-emerald-600' : ''"
            />
          </button>
          <p v-if="openFaqIndex === index" class="mt-2.5 text-sm leading-relaxed text-zinc-600">
            {{ item.answer }}
          </p>
        </div>
      </div>
    </section>

    <!-- CONTATO -->
    <ContactShowcase :faqs="faqs" />
  </main>
</template>