<script setup lang="ts">
import { X, Plus, Minus, Trash2, MessageCircle, Truck } from 'lucide-vue-next'
import { useCartStore } from '@/stores/cart'
import { formatBRL, STORE_CONFIG } from '@/utils/format'

const cart = useCartStore()
</script>

<template>
  <Teleport to="body">
    <div
      v-if="cart.isOpen"
      class="fixed inset-0 z-50 flex justify-end bg-stone-950/55 backdrop-blur-xs"
      @click.self="cart.isOpen = false"
    >
      <aside class="flex h-dvh w-full max-w-md flex-col bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div>
            <h2 class="text-lg font-extrabold text-stone-900">Seu Carrinho</h2>
            <p class="text-xs text-stone-500">
              {{ cart.totalItems }} {{ cart.totalItems === 1 ? 'item selecionado' : 'itens selecionados' }}
            </p>
          </div>
          <button
            type="button"
            class="rounded-full p-2 text-stone-500 transition hover:bg-stone-100 hover:text-stone-900"
            aria-label="Fechar carrinho"
            @click="cart.isOpen = false"
          >
            <X class="h-5 w-5" />
          </button>
        </div>

        <!-- Barra progressiva de entrega grátis -->
        <div v-if="cart.items.length > 0" class="border-b border-stone-100 bg-emerald-50/70 px-5 py-3">
          <div class="flex items-center gap-2 text-xs font-semibold text-emerald-900">
            <Truck class="h-4 w-4 shrink-0 text-emerald-600" />
            <span v-if="cart.remainingForFreeShipping > 0">
              Faltam <strong>{{ formatBRL(cart.remainingForFreeShipping) }}</strong> para entrega grátis (acima de {{ formatBRL(STORE_CONFIG.freeShippingMin) }})
            </span>
            <span v-else>
              Parabéns! Seu pedido ganhou <strong>entrega grátis</strong>.
            </span>
          </div>
          <div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-200">
            <div
              class="h-full rounded-full bg-emerald-600 transition-all duration-300"
              :style="{ width: `${cart.freeShippingProgress}%` }"
            />
          </div>
        </div>

        <!-- Lista de itens -->
        <div class="flex-1 space-y-3 overflow-y-auto p-5">
          <div
            v-for="item in cart.items"
            :key="item.key"
            class="flex gap-3 rounded-2xl border border-stone-200 p-3"
          >
            <img
              :src="item.image_url"
              :alt="item.name"
              class="h-16 w-16 shrink-0 rounded-xl bg-stone-100 object-cover"
            />

            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <h3 class="truncate text-sm font-bold text-stone-900">{{ item.name }}</h3>
                <button
                  type="button"
                  class="text-stone-400 transition hover:text-red-600"
                  aria-label="Remover item"
                  @click="cart.removeItem(item.key)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>

              <p class="text-xs text-stone-500">
                {{ item.brand }} · {{ item.spec_label }}
                <span v-if="item.selectedFlavor"> · {{ item.selectedFlavor }}</span>
              </p>

              <div class="mt-2.5 flex items-center justify-between">
                <span class="text-sm font-extrabold text-emerald-700">
                  {{ formatBRL(item.price * item.quantity) }}
                </span>

                <div class="inline-flex items-center rounded-full border border-stone-200 bg-stone-50">
                  <button
                    type="button"
                    class="grid h-7 w-7 place-items-center text-stone-700 hover:text-stone-950"
                    @click="cart.updateQuantity(item.key, -1)"
                  >
                    <Minus class="h-3.5 w-3.5" />
                  </button>
                  <span class="w-6 text-center text-xs font-bold">{{ item.quantity }}</span>
                  <button
                    type="button"
                    class="grid h-7 w-7 place-items-center text-stone-700 hover:text-stone-950"
                    @click="cart.updateQuantity(item.key, 1)"
                  >
                    <Plus class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div v-if="cart.items.length === 0" class="py-16 text-center">
            <p class="font-semibold text-stone-800">Seu carrinho está vazio</p>
            <p class="mt-1 text-sm text-stone-500">
              Escolha suplementos ou lanches proteicos no catálogo para montar seu pedido.
            </p>
            <button
              type="button"
              class="mt-5 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold text-white"
              @click="cart.isOpen = false"
            >
              Explorar catálogo
            </button>
          </div>

          <!-- Dados rápidos do pedido -->
          <div v-if="cart.items.length > 0" class="space-y-3 border-t border-stone-100 pt-4">
            <p class="text-xs font-bold uppercase tracking-wider text-stone-400">
              Dados para agilizar no WhatsApp
            </p>

            <input
              v-model="cart.customerName"
              type="text"
              placeholder="Seu nome"
              class="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />

            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="rounded-xl border py-2 text-xs font-semibold transition"
                :class="
                  cart.deliveryMethod === 'entrega'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-stone-200 text-stone-600'
                "
                @click="cart.deliveryMethod = 'entrega'"
              >
                Entrega
              </button>
              <button
                type="button"
                class="rounded-xl border py-2 text-xs font-semibold transition"
                :class="
                  cart.deliveryMethod === 'retirada'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-stone-200 text-stone-600'
                "
                @click="cart.deliveryMethod = 'retirada'"
              >
                Retirada na loja
              </button>
            </div>

            <input
              v-if="cart.deliveryMethod === 'entrega'"
              v-model="cart.address"
              type="text"
              placeholder="Bairro / Rua / Ponto de referência"
              class="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />

            <div>
              <label class="mb-1 block text-xs font-medium text-stone-500">Forma de pagamento</label>
              <select
                v-model="cart.paymentMethod"
                class="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
              >
                <option value="Pix">Pix</option>
                <option value="Cartão na entrega">Cartão na entrega</option>
                <option value="Dinheiro">Dinheiro</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Rodapé do carrinho -->
        <div v-if="cart.items.length > 0" class="border-t border-stone-200 bg-stone-50 p-5">
          <div class="mb-3 flex items-center justify-between">
            <span class="text-sm font-medium text-stone-600">Total do pedido</span>
            <span class="text-xl font-extrabold text-stone-900">
              {{ formatBRL(cart.subtotal) }}
            </span>
          </div>

          <button
            type="button"
            :disabled="cart.sending"
            class="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            @click="cart.checkoutToWhatsapp()"
          >
            <MessageCircle class="h-4 w-4" />
            <span>{{ cart.sending ? 'Gerando pedido...' : 'Enviar pedido no WhatsApp' }}</span>
          </button>

          <button
            type="button"
            class="mt-2.5 block w-full text-center text-xs font-semibold text-stone-500 hover:text-stone-900"
            @click="cart.clearCart()"
          >
            Esvaziar carrinho
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>