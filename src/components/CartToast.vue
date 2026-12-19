<script setup lang="ts">
import { ArrowRight, Check, ShoppingBag, X } from 'lucide-vue-next'
import { onUnmounted, ref, watch } from 'vue'
import { useCartStore } from '@/stores/cart'

const TOAST_DURATION_MS = 3000

const cart = useCartStore()
const isPulse = ref(false)

let hideTimer: ReturnType<typeof setTimeout> | null = null
let pulseTimer: ReturnType<typeof setTimeout> | null = null

function stopTimer() {
  if (hideTimer) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

function startTimer() {
  stopTimer()
  hideTimer = setTimeout(() => {
    cart.clearAddedToast()
    hideTimer = null
  }, TOAST_DURATION_MS)
}

function dismissToast() {
  stopTimer()
  cart.clearAddedToast()
}

function openCart() {
  dismissToast()
  cart.isOpen = true
}

watch(
  () => cart.addedToast?.nonce,
  (nonce) => {
    if (!nonce) {
      stopTimer()
      return
    }
    if (cart.isOpen) {
      dismissToast()
      return
    }

    startTimer()

    isPulse.value = false
    requestAnimationFrame(() => {
      isPulse.value = true
      if (pulseTimer) clearTimeout(pulseTimer)
      pulseTimer = setTimeout(() => {
        isPulse.value = false
        pulseTimer = null
      }, 280)
    })
  },
)

watch(
  () => cart.isOpen,
  (isOpen) => {
    if (isOpen && cart.addedToast) dismissToast()
  },
)

onUnmounted(() => {
  stopTimer()
  if (pulseTimer) clearTimeout(pulseTimer)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-300 ease-out"
      enter-from-class="translate-y-4 scale-95 opacity-0"
      enter-to-class="translate-y-0 scale-100 opacity-100"
      leave-active-class="transition duration-200 ease-in"
      leave-from-class="translate-y-0 scale-100 opacity-100"
      leave-to-class="translate-y-3 scale-95 opacity-0"
    >
      <aside
        v-if="cart.addedToast && !cart.isOpen"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        class="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-3 text-zinc-900 shadow-xl shadow-zinc-900/12 backdrop-blur-md sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
        :class="{ 'toast-bump': isPulse }"
      >
        <div class="flex items-center gap-3">
          <!-- Thumb + ícone de confirmação -->
          <div class="relative h-12 w-12 shrink-0">
            <img
              v-if="cart.addedToast.imageUrl"
              :src="cart.addedToast.imageUrl"
              :alt="cart.addedToast.name"
              class="h-full w-full rounded-xl bg-zinc-100 object-cover ring-1 ring-zinc-200/70"
            />
            <div
              v-else
              class="grid h-full w-full place-items-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100"
            >
              <ShoppingBag class="h-5 w-5" />
            </div>

            <span
              class="absolute -right-1 -bottom-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white ring-2 ring-white"
            >
              <Check class="h-3 w-3 stroke-3" />
            </span>
          </div>

          <!-- Texto -->
          <div class="min-w-0 flex-1">
            <p class="text-[11px] font-extrabold tracking-wider text-emerald-700 uppercase">
              {{
                cart.addedToast.quantityAdded > 1
                  ? `${cart.addedToast.quantityAdded} itens adicionados`
                  : 'Adicionado ao carrinho'
              }}
            </p>
            <p class="line-clamp-1 text-sm font-extrabold text-zinc-900">
              {{ cart.addedToast.name }}
            </p>
            <p v-if="cart.addedToast.flavor" class="line-clamp-1 text-xs font-medium text-zinc-500">
              {{ cart.addedToast.flavor }}
            </p>
          </div>

          <!-- Ações -->
          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-xs font-extrabold whitespace-nowrap text-white shadow-2xs transition hover:bg-emerald-700 active:scale-95 focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus-visible:outline-none"
              @click="openCart"
            >
              <span>Ver</span>
              <span class="tabular-nums">({{ cart.totalItems }})</span>
              <ArrowRight class="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Fechar aviso"
              class="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 active:scale-95"
              @click="dismissToast"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Barra de tempo restante (3s contínuos) -->
        <div class="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-zinc-200/80">
          <div
            :key="cart.addedToast.nonce"
            class="toast-progress h-full w-full origin-left rounded-full bg-emerald-500"
            :style="{ animationDuration: `${TOAST_DURATION_MS}ms` }"
          />
        </div>
      </aside>
    </Transition>
  </Teleport>
</template>

<style scoped>
.toast-progress {
  animation-name: toast-shrink;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
}

@keyframes toast-shrink {
  from {
    transform: scaleX(1);
  }
  to {
    transform: scaleX(0);
  }
}

.toast-bump {
  animation: toast-bump 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes toast-bump {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.025);
  }
  100% {
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .toast-bump {
    animation: none !important;
  }
}
</style>