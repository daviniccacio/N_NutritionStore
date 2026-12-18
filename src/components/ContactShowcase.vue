<script setup lang="ts">
import { ArrowUpRight, Instagram } from 'lucide-vue-next'
import { computed } from 'vue'
import WhatsappIcon from '@/components/WhatsAppIcon.vue'
import { buildGeneralWhatsappUrl, STORE_CONFIG } from '@/utils/format'

const instagramHandle = computed(() =>
  STORE_CONFIG.instagram.startsWith('@')
    ? STORE_CONFIG.instagram
    : `@${STORE_CONFIG.instagram}`,
)

const instagramUrl = computed(
  () => `https://instagram.com/${instagramHandle.value.replace(/^@/, '')}`,
)

const whatsappUrl = buildGeneralWhatsappUrl()
</script>

<template>
  <section id="contato" class="scroll-mt-24 grid gap-4 md:grid-cols-2">
    <div
      class="flex flex-col justify-between gap-6 rounded-3xl border border-zinc-200 bg-white p-7 shadow-2xs transition hover:border-emerald-300 hover:shadow-md sm:p-8"
    >
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <span
            class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#25D366]"
          >
            <WhatsappIcon class="h-6 w-6" />
          </span>
          <div>
            <p class="text-[11px] font-extrabold tracking-wider text-emerald-600 uppercase">
              Atendimento rápido
            </p>
            <h2 class="text-xl font-extrabold tracking-tight text-zinc-900">
              Precisa de ajuda para escolher?
            </h2>
          </div>
        </div>
        <p class="text-sm leading-relaxed text-zinc-600">
          Converse direto com a gente para tirar dúvidas sobre sabores, estoque ou entrega.
        </p>
      </div>

      <div>
        <a
          :href="whatsappUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-6 py-3 text-sm font-extrabold text-zinc-950 transition hover:bg-[#20bd5a] active:scale-[0.98] sm:w-auto"
        >
          <WhatsappIcon class="h-5 w-5" />
          <span>Chamar no WhatsApp</span>
        </a>
      </div>
    </div>

    <div
      class="flex flex-col justify-between gap-6 rounded-3xl border border-zinc-200 bg-white p-7 shadow-2xs transition hover:border-zinc-300 hover:shadow-md sm:p-8"
    >
      <div class="space-y-3">
        <div class="flex items-center gap-3">
          <span
            class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-zinc-100 text-zinc-900"
          >
            <Instagram class="h-5 w-5" />
          </span>
          <div>
            <p class="text-[11px] font-extrabold tracking-wider text-zinc-500 uppercase">
              Novidades e reposições
            </p>
            <a
              :href="instagramUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="text-xl font-extrabold tracking-tight text-zinc-900 transition hover:text-emerald-600"
            >
              {{ instagramHandle }}
            </a>
          </div>
        </div>
        <p class="text-sm leading-relaxed text-zinc-600">
          Acompanhe lançamentos, reposições de estoque e ofertas do dia direto no perfil.
        </p>
      </div>

      <div>
        <a
          :href="instagramUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-zinc-300 bg-zinc-50 px-6 py-3 text-sm font-extrabold text-zinc-900 transition hover:border-zinc-900 hover:bg-zinc-900 hover:text-white active:scale-[0.98] sm:w-auto"
        >
          <span>Seguir no Instagram</span>
          <ArrowUpRight class="h-4 w-4" />
        </a>
      </div>
    </div>
  </section>
</template>