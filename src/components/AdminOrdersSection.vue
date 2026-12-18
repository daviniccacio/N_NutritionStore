<script setup lang="ts">
import {
  Check,
  ClipboardCopy,
  Clock,
  CreditCard,
  FileText,
  MapPin,
  Phone,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Store,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-vue-next'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { supabase } from '@/lib/supabase'
import { formatCurrency, STORE_CONFIG } from '@/utils/format'

type OrderStatus = 'whatsapp_sent' | 'confirmed' | 'completed' | 'canceled'

interface OrderRecord {
  id: string
  order_code: string
  customer_name: string | null
  customer_phone?: string | null
  delivery_method?: string | null
  address?: string | null
  payment_method?: string | null
  items?: unknown
  shipping_fee?: number | string | null
  notes?: string | null
  total: number | string
  status: string
  created_at: string
}

interface NormalizedOrderItem {
  name: string
  flavor: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

const emit = defineEmits<{
  stats: [payload: { total: number; pending: number }]
  'receipt-open': [isOpen: boolean]
  notify: [message: string]
}>()

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'whatsapp_sent', label: 'Aguardando WhatsApp' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'completed', label: 'Concluído' },
  { value: 'canceled', label: 'Cancelado' },
]

const STATUS_META: Record<OrderStatus, { label: string; badgeClass: string; dotClass: string }> = {
  whatsapp_sent: {
    label: 'WhatsApp enviado',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClass: 'bg-amber-500',
  },
  confirmed: {
    label: 'Confirmado',
    badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
    dotClass: 'bg-sky-500',
  },
  completed: {
    label: 'Concluído',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dotClass: 'bg-emerald-500',
  },
  canceled: {
    label: 'Cancelado',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-600',
    dotClass: 'bg-zinc-400',
  },
}

const orders = ref<OrderRecord[]>([])
const loading = ref(false)
const errorMessage = ref('')
const updatingId = ref<string | null>(null)
const deletingId = ref<string | null>(null)

const search = ref('')
const statusFilter = ref<'todos' | OrderStatus>('todos')
const deliveryFilter = ref<'todos' | 'entrega' | 'retirada'>('todos')

const selectedOrder = ref<OrderRecord | null>(null)
const copiedOrderId = ref<string | null>(null)
let copyTimer: ReturnType<typeof setTimeout> | null = null

function getStatusMeta(status: string) {
  if (status in STATUS_META) {
    return STATUS_META[status as OrderStatus]
  }
  return {
    label: status || 'Desconhecido',
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-700',
    dotClass: 'bg-zinc-400',
  }
}

function isDelivery(method?: string | null) {
  const value = (method || '').toLowerCase()
  return value.includes('entrega') || value === 'delivery'
}

function formatDeliveryLabel(method?: string | null) {
  if (!method) return 'Não informado'
  if (isDelivery(method)) return 'Entrega'
  if (method.toLowerCase().includes('retirada') || method.toLowerCase() === 'pickup') {
    return 'Retirada'
  }
  return method
}

function formatDateTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

function parseItems(raw: unknown): NormalizedOrderItem[] {
  let list: unknown = raw
  if (typeof raw === 'string') {
    try {
      list = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(list)) return []

  return list
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .map((item) => {
      const quantity = Math.max(1, Number(item.quantity ?? item.qty ?? 1) || 1)
      const unitPrice = Number(item.price ?? item.unit_price ?? 0) || 0
      const rawLine = Number(item.subtotal ?? item.total ?? 0)
      return {
        name: String(item.name ?? item.product_name ?? item.title ?? 'Produto'),
        flavor: String(item.flavor ?? item.selected_flavor ?? item.variation ?? '').trim(),
        quantity,
        unitPrice,
        lineTotal: rawLine > 0 ? rawLine : unitPrice * quantity,
      }
    })
}

function getOrderTotal(order: OrderRecord) {
  return Number(order.total) || 0
}

function getOrderShipping(order: OrderRecord) {
  return Number(order.shipping_fee) || 0
}

function getOrderSubtotal(order: OrderRecord) {
  const items = parseItems(order.items)
  const itemsSum = items.reduce((acc, item) => acc + item.lineTotal, 0)
  if (itemsSum > 0) return itemsSum
  return Math.max(0, getOrderTotal(order) - getOrderShipping(order))
}

function buildCustomerWhatsappUrl(order: OrderRecord) {
  const digits = (order.customer_phone || '').replace(/\D/g, '')
  if (digits.length < 10) return ''
  const fullNumber = digits.length <= 11 ? `55${digits}` : digits
  const customer = order.customer_name || 'tudo bem'
  const text = `Olá, ${customer}! Recebemos seu pedido ${order.order_code} na ${STORE_CONFIG.name}. Como posso te ajudar a finalizar?`
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`
}

function buildCopySummary(order: OrderRecord) {
  const items = parseItems(order.items)
  const lines = [
    `${STORE_CONFIG.name} — Pedido ${order.order_code}`,
    `Data: ${formatDateTime(order.created_at)}`,
    `Status: ${getStatusMeta(order.status).label}`,
    `Cliente: ${order.customer_name || 'Não informado'}`,
  ]

  if (order.customer_phone) lines.push(`Telefone: ${order.customer_phone}`)
  lines.push(`Recebimento: ${formatDeliveryLabel(order.delivery_method)}`)
  if (order.address) lines.push(`Endereço: ${order.address}`)
  if (order.payment_method) lines.push(`Pagamento: ${order.payment_method}`)

  lines.push('', 'Itens:')
  if (items.length) {
    for (const item of items) {
      const flavor = item.flavor ? ` (${item.flavor})` : ''
      lines.push(`- ${item.quantity}x ${item.name}${flavor}: ${formatCurrency(item.lineTotal)}`)
    }
  } else {
    lines.push('- Sem itens detalhados')
  }

  const shipping = getOrderShipping(order)
  if (shipping > 0) lines.push('', `Frete: ${formatCurrency(shipping)}`)
  lines.push(`Total: ${formatCurrency(getOrderTotal(order))}`)

  if (order.notes) lines.push('', `Obs.: ${order.notes}`)
  return lines.join('\n')
}

const pendingCount = computed(
  () => orders.value.filter((o) => o.status === 'whatsapp_sent').length,
)

const confirmedRevenue = computed(() =>
  orders.value
    .filter((o) => o.status === 'confirmed' || o.status === 'completed')
    .reduce((acc, o) => acc + getOrderTotal(o), 0),
)

const averageTicket = computed(() => {
  const valid = orders.value.filter((o) => o.status === 'confirmed' || o.status === 'completed')
  if (!valid.length) return 0
  return confirmedRevenue.value / valid.length
})

const filteredOrders = computed(() => {
  const q = search.value.trim().toLowerCase()
  return orders.value.filter((order) => {
    const matchStatus = statusFilter.value === 'todos' || order.status === statusFilter.value
    const delivery = isDelivery(order.delivery_method)
    const matchDelivery =
      deliveryFilter.value === 'todos' ||
      (deliveryFilter.value === 'entrega' ? delivery : !delivery)

    const matchQuery =
      !q ||
      (order.order_code || '').toLowerCase().includes(q) ||
      (order.customer_name || '').toLowerCase().includes(q) ||
      (order.customer_phone || '').toLowerCase().includes(q) ||
      (order.address || '').toLowerCase().includes(q)

    return matchStatus && matchDelivery && matchQuery
  })
})

function emitStats() {
  emit('stats', {
    total: orders.value.length,
    pending: pendingCount.value,
  })
}

async function fetchOrders() {
  loading.value = true
  errorMessage.value = ''

  try {
    if (!supabase) {
      errorMessage.value = 'Cliente do Supabase não configurado.'
      return
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      errorMessage.value = error.message
      return
    }

    orders.value = (data ?? []) as OrderRecord[]
    emitStats()

    if (selectedOrder.value) {
      const updated = orders.value.find((o) => o.id === selectedOrder.value?.id)
      selectedOrder.value = updated ?? null
    }
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Erro ao carregar pedidos.'
  } finally {
    loading.value = false
  }
}

async function updateOrderStatus(order: OrderRecord, nextStatus: string) {
  if (!supabase || order.status === nextStatus) return

  const previousStatus = order.status
  order.status = nextStatus
  emitStats()
  updatingId.value = order.id

  try {
    const { error } = await supabase
      .from('orders')
      .update({ status: nextStatus })
      .eq('id', order.id)

    if (error) {
      order.status = previousStatus
      emitStats()
      emit('notify', `Não foi possível atualizar o status: ${error.message}`)
      return
    }

    if (selectedOrder.value?.id === order.id) {
      selectedOrder.value = { ...order }
    }

    emit('notify', `Pedido ${order.order_code} marcado como "${getStatusMeta(nextStatus).label}".`)
  } finally {
    updatingId.value = null
  }
}

async function deleteOrder(order: OrderRecord) {
  if (!supabase) return
  if (!window.confirm(`Excluir o pedido ${order.order_code} permanentemente?`)) return

  deletingId.value = order.id
  try {
    const { error } = await supabase.from('orders').delete().eq('id', order.id)
    if (error) {
      emit('notify', `Erro ao excluir pedido: ${error.message}`)
      return
    }

    orders.value = orders.value.filter((o) => o.id !== order.id)
    if (selectedOrder.value?.id === order.id) {
      selectedOrder.value = null
    }
    emitStats()
    emit('notify', `Pedido ${order.order_code} excluído.`)
  } finally {
    deletingId.value = null
  }
}

async function copyOrderSummary(order: OrderRecord) {
  try {
    await navigator.clipboard.writeText(buildCopySummary(order))
    copiedOrderId.value = order.id
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copiedOrderId.value = null
      copyTimer = null
    }, 2000)
    emit('notify', `Resumo do pedido ${order.order_code} copiado!`)
  } catch {
    emit('notify', 'Não foi possível copiar para a área de transferência.')
  }
}

function openReceipt(order: OrderRecord) {
  selectedOrder.value = order
}

function closeReceipt() {
  selectedOrder.value = null
}

function printReceipt() {
  window.print()
}

function onStatusSelectChange(order: OrderRecord, event: Event) {
  const select = event.target as HTMLSelectElement
  void updateOrderStatus(order, select.value)
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && selectedOrder.value) {
    closeReceipt()
  }
}

watch(selectedOrder, (val) => {
  emit('receipt-open', Boolean(val))
})

onMounted(() => {
  void fetchOrders()
  window.addEventListener('keydown', onEscape)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onEscape)
  if (copyTimer) clearTimeout(copyTimer)
  emit('receipt-open', false)
})
</script>

<template>
  <section class="space-y-6">
    <!-- RESUMO -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-2xl border border-zinc-200 bg-white p-5">
        <div class="flex items-center justify-between">
          <p class="text-xs font-bold text-zinc-500 uppercase">Total de pedidos</p>
          <Receipt class="h-4 w-4 text-zinc-400" />
        </div>
        <p class="mt-2 text-3xl font-black text-zinc-900">{{ orders.length }}</p>
      </div>

      <div class="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-5">
        <div class="flex items-center justify-between">
          <p class="text-xs font-bold text-amber-800 uppercase">Aguardando retorno</p>
          <Clock class="h-4 w-4 text-amber-600" />
        </div>
        <p class="mt-2 text-3xl font-black text-amber-700">{{ pendingCount }}</p>
      </div>

      <div class="rounded-2xl border border-zinc-200 bg-white p-5">
        <p class="text-xs font-bold text-zinc-500 uppercase">Faturamento confirmado</p>
        <p class="mt-2 text-2xl font-black text-emerald-600">
          {{ formatCurrency(confirmedRevenue) }}
        </p>
        <p class="mt-0.5 text-[11px] text-zinc-500">Confirmados e concluídos</p>
      </div>

      <div class="rounded-2xl border border-zinc-200 bg-white p-5">
        <p class="text-xs font-bold text-zinc-500 uppercase">Ticket médio</p>
        <p class="mt-2 text-2xl font-black text-zinc-900">
          {{ formatCurrency(averageTicket) }}
        </p>
        <p class="mt-0.5 text-[11px] text-zinc-500">Com base nos fechados</p>
      </div>
    </div>

    <!-- ERRO DE PERMISSÃO / CONSULTA -->
    <div
      v-if="errorMessage"
      class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
    >
      <p class="font-bold">Não foi possível carregar os pedidos do Supabase.</p>
      <p class="mt-0.5 text-xs text-red-700">{{ errorMessage }}</p>
      <p class="mt-1.5 text-xs text-red-700/90">
        Verifique se a tabela <code>orders</code> possui política RLS de
        <code>SELECT</code>/<code>UPDATE</code>/<code>DELETE</code> e <code>GRANT</code> para
        <code>authenticated</code>.
      </p>
    </div>

    <!-- FILTROS E ATUALIZAÇÃO -->
    <div
      class="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-1 flex-wrap items-center gap-3">
          <div class="relative w-full sm:w-72">
            <Search
              class="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-400"
            />
            <input
              v-model="search"
              type="search"
              placeholder="Buscar código, cliente ou telefone..."
              class="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pr-3.5 pl-10 text-sm outline-none focus:border-emerald-500"
            />
          </div>

          <select
            v-model="deliveryFilter"
            class="rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-sm font-medium text-zinc-700 outline-none focus:border-emerald-500"
          >
            <option value="todos">Entrega e retirada</option>
            <option value="entrega">Somente entrega</option>
            <option value="retirada">Somente retirada</option>
          </select>
        </div>

        <button
          type="button"
          :disabled="loading"
          class="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-bold text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-60"
          @click="fetchOrders"
        >
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': loading }" />
          <span>Atualizar</span>
        </button>
      </div>

      <!-- PILLS DE STATUS -->
      <div class="flex flex-wrap gap-2 border-t border-zinc-100 pt-3">
        <button
          type="button"
          class="rounded-full border px-3 py-1.5 text-xs font-bold transition"
          :class="
            statusFilter === 'todos'
              ? 'border-zinc-900 bg-zinc-900 text-white'
              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
          "
          @click="statusFilter = 'todos'"
        >
          Todos ({{ orders.length }})
        </button>

        <button
          v-for="opt in STATUS_OPTIONS"
          :key="opt.value"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition"
          :class="
            statusFilter === opt.value
              ? 'border-emerald-600 bg-emerald-600 text-white'
              : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
          "
          @click="statusFilter = opt.value"
        >
          <span>{{ opt.label }}</span>
        </button>
      </div>
    </div>

    <!-- ESTADO VAZIO / LOADING -->
    <div
      v-if="loading && !orders.length"
      class="rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center text-sm font-semibold text-zinc-500"
    >
      Carregando pedidos do Supabase...
    </div>

    <div
      v-else-if="!filteredOrders.length"
      class="rounded-2xl border border-zinc-200 bg-white px-6 py-14 text-center"
    >
      <FileText class="mx-auto h-9 w-9 text-zinc-300" />
      <p class="mt-3 text-base font-extrabold text-zinc-900">
        {{ orders.length ? 'Nenhum pedido encontrado com esses filtros' : 'Nenhum pedido registrado ainda' }}
      </p>
      <p class="mt-1 text-xs text-zinc-500">
        Assim que um cliente finalizar o carrinho para o WhatsApp, a nota aparece aqui.
      </p>
    </div>

    <!-- LISTA DESKTOP (TABELA) -->
    <div v-else class="overflow-hidden rounded-2xl border border-zinc-200 bg-white">
      <div class="hidden overflow-x-auto md:block">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-500 uppercase">
            <tr>
              <th class="px-4 py-3.5">Nota / Data</th>
              <th class="px-4 py-3.5">Cliente</th>
              <th class="px-4 py-3.5">Recebimento / Pgto</th>
              <th class="px-4 py-3.5">Itens</th>
              <th class="px-4 py-3.5">Total</th>
              <th class="px-4 py-3.5">Status</th>
              <th class="px-4 py-3.5 text-right">Ações</th>
            </tr>
          </thead>

          <tbody class="divide-y divide-zinc-100">
            <tr
              v-for="order in filteredOrders"
              :key="order.id"
              class="transition hover:bg-zinc-50/70"
            >
              <td class="px-4 py-3.5 align-top">
                <button
                  type="button"
                  class="font-black text-zinc-900 hover:text-emerald-600"
                  @click="openReceipt(order)"
                >
                  {{ order.order_code }}
                </button>
                <p class="mt-0.5 text-xs text-zinc-500">
                  {{ formatDateTime(order.created_at) }}
                </p>
              </td>

              <td class="px-4 py-3.5 align-top">
                <p class="font-bold text-zinc-900">
                  {{ order.customer_name || 'Cliente não informado' }}
                </p>
                <p v-if="order.customer_phone" class="mt-0.5 text-xs text-zinc-500">
                  {{ order.customer_phone }}
                </p>
              </td>

              <td class="px-4 py-3.5 align-top">
                <span class="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
                  <Truck v-if="isDelivery(order.delivery_method)" class="h-3 w-3 text-emerald-600" />
                  <Store v-else class="h-3 w-3 text-zinc-500" />
                  <span>{{ formatDeliveryLabel(order.delivery_method) }}</span>
                </span>
                <p v-if="order.payment_method" class="mt-1 text-xs text-zinc-500">
                  {{ order.payment_method }}
                </p>
              </td>

              <td class="px-4 py-3.5 align-top">
                <p class="text-xs font-semibold text-zinc-700">
                  {{ parseItems(order.items).reduce((acc, i) => acc + i.quantity, 0) }}
                  {{ parseItems(order.items).reduce((acc, i) => acc + i.quantity, 0) === 1 ? 'item' : 'itens' }}
                </p>
              </td>

              <td class="px-4 py-3.5 align-top font-black text-zinc-900">
                {{ formatCurrency(getOrderTotal(order)) }}
              </td>

              <td class="px-4 py-3.5 align-top">
                <select
                  :value="order.status"
                  :disabled="updatingId === order.id"
                  class="rounded-full border px-3 py-1 text-xs font-bold outline-none transition disabled:opacity-60"
                  :class="getStatusMeta(order.status).badgeClass"
                  @change="onStatusSelectChange(order, $event)"
                >
                  <option
                    v-for="opt in STATUS_OPTIONS"
                    :key="opt.value"
                    :value="opt.value"
                  >
                    {{ opt.label }}
                  </option>
                </select>
              </td>

              <td class="px-4 py-3.5 text-right align-top">
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-bold text-zinc-700 transition hover:bg-zinc-100"
                    @click="openReceipt(order)"
                  >
                    <Receipt class="h-3.5 w-3.5 text-emerald-600" />
                    <span>Ver nota</span>
                  </button>

                  <button
                    type="button"
                    aria-label="Excluir pedido"
                    :disabled="deletingId === order.id"
                    class="inline-flex items-center rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    @click="deleteOrder(order)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- LISTA MOBILE (CARDS) -->
      <div class="divide-y divide-zinc-100 md:hidden">
        <article
          v-for="order in filteredOrders"
          :key="order.id"
          class="space-y-3 p-4"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="font-black text-zinc-900">{{ order.order_code }}</p>
              <p class="text-xs text-zinc-500">{{ formatDateTime(order.created_at) }}</p>
            </div>
            <span
              class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold"
              :class="getStatusMeta(order.status).badgeClass"
            >
              <span class="h-1.5 w-1.5 rounded-full" :class="getStatusMeta(order.status).dotClass" />
              <span>{{ getStatusMeta(order.status).label }}</span>
            </span>
          </div>

          <div class="space-y-1 text-xs text-zinc-600">
            <p class="font-bold text-zinc-900">
              {{ order.customer_name || 'Cliente não informado' }}
            </p>
            <p v-if="order.customer_phone">{{ order.customer_phone }}</p>
            <p>
              {{ formatDeliveryLabel(order.delivery_method) }}
              <span v-if="order.payment_method"> · {{ order.payment_method }}</span>
            </p>
          </div>

          <div class="flex items-center justify-between border-t border-zinc-100 pt-3">
            <span class="text-lg font-black text-zinc-900">
              {{ formatCurrency(getOrderTotal(order)) }}
            </span>

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
                @click="openReceipt(order)"
              >
                <Receipt class="h-3.5 w-3.5" />
                <span>Ver nota</span>
              </button>

              <button
                type="button"
                aria-label="Excluir pedido"
                :disabled="deletingId === order.id"
                class="grid h-10 w-10 place-items-center rounded-xl border border-red-200 text-red-600"
                @click="deleteOrder(order)"
              >
                <Trash2 class="h-4 w-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>

    <!-- MODAL DA NOTA / COMPROVANTE (IMPRIMÍVEL) -->
    <Teleport to="body">
      <div
        v-if="selectedOrder"
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs print:static print:inset-auto print:block print:bg-white print:p-0 print:backdrop-blur-none"
        @click.self="closeReceipt"
      >
        <div
          class="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:shadow-none"
        >
          <!-- Topo com Logo -->
          <div class="relative border-b border-dashed border-zinc-300 px-6 pt-6 pb-5 text-center">
            <button
              type="button"
              aria-label="Fechar nota"
              class="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200 print:hidden"
              @click="closeReceipt"
            >
              <X class="h-4 w-4" />
            </button>

            <img
              src="/images/logo-nutrition.png"
              :alt="STORE_CONFIG.name"
              class="mx-auto h-14 w-auto object-contain mix-blend-multiply"
            />
            <p class="mt-2 text-xs font-extrabold tracking-widest text-zinc-500 uppercase">
              Nota de Pré-Pedido
            </p>
            <p class="mt-0.5 text-xl font-black text-zinc-900">
              {{ selectedOrder.order_code }}
            </p>
            <p class="mt-1 text-xs text-zinc-500">
              {{ formatDateTime(selectedOrder.created_at) }}
            </p>

            <!-- Status inline no modal -->
            <div class="mt-3 flex items-center justify-center print:mt-2">
              <select
                :value="selectedOrder.status"
                :disabled="updatingId === selectedOrder.id"
                class="rounded-full border px-3 py-1 text-xs font-bold outline-none print:border-zinc-300"
                :class="getStatusMeta(selectedOrder.status).badgeClass"
                @change="onStatusSelectChange(selectedOrder, $event)"
              >
                <option
                  v-for="opt in STATUS_OPTIONS"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </div>
          </div>

          <!-- Dados do cliente -->
          <div class="space-y-2.5 border-b border-dashed border-zinc-300 px-6 py-4 text-sm">
            <div class="flex items-start gap-2.5">
              <User class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p class="text-[11px] font-bold text-zinc-500 uppercase">Cliente</p>
                <p class="font-bold text-zinc-900">
                  {{ selectedOrder.customer_name || 'Não informado' }}
                </p>
              </div>
            </div>

            <div v-if="selectedOrder.customer_phone" class="flex items-start gap-2.5">
              <Phone class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p class="text-[11px] font-bold text-zinc-500 uppercase">Telefone / WhatsApp</p>
                <p class="font-medium text-zinc-800">{{ selectedOrder.customer_phone }}</p>
              </div>
            </div>

            <div class="flex items-start gap-2.5">
              <Truck
                v-if="isDelivery(selectedOrder.delivery_method)"
                class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
              />
              <Store v-else class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p class="text-[11px] font-bold text-zinc-500 uppercase">Recebimento</p>
                <p class="font-medium text-zinc-800">
                  {{ formatDeliveryLabel(selectedOrder.delivery_method) }}
                </p>
              </div>
            </div>

            <div v-if="selectedOrder.address" class="flex items-start gap-2.5">
              <MapPin class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p class="text-[11px] font-bold text-zinc-500 uppercase">Endereço</p>
                <p class="font-medium text-zinc-800">{{ selectedOrder.address }}</p>
              </div>
            </div>

            <div v-if="selectedOrder.payment_method" class="flex items-start gap-2.5">
              <CreditCard class="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p class="text-[11px] font-bold text-zinc-500 uppercase">Forma de pagamento</p>
                <p class="font-medium text-zinc-800">{{ selectedOrder.payment_method }}</p>
              </div>
            </div>
          </div>

          <!-- Itens -->
          <div class="space-y-3 border-b border-dashed border-zinc-300 px-6 py-4">
            <p class="text-xs font-extrabold tracking-wider text-zinc-700 uppercase">
              Itens do pedido
            </p>

            <ul v-if="parseItems(selectedOrder.items).length" class="space-y-2.5">
              <li
                v-for="(item, idx) in parseItems(selectedOrder.items)"
                :key="`${item.name}-${idx}`"
                class="flex items-start justify-between gap-3 text-sm"
              >
                <div class="min-w-0">
                  <p class="font-bold text-zinc-900">
                    {{ item.quantity }}x {{ item.name }}
                  </p>
                  <p class="text-xs text-zinc-500">
                    <span v-if="item.flavor">{{ item.flavor }} · </span>
                    <span v-if="item.unitPrice > 0">
                      {{ formatCurrency(item.unitPrice) }} un.
                    </span>
                  </p>
                </div>
                <p class="shrink-0 font-bold text-zinc-900">
                  {{ formatCurrency(item.lineTotal) }}
                </p>
              </li>
            </ul>

            <p v-else class="text-xs text-zinc-500">
              Sem itens detalhados neste registro.
            </p>

            <div
              v-if="selectedOrder.notes"
              class="mt-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-700"
            >
              <span class="font-bold text-zinc-900 uppercase">Observações: </span>
              {{ selectedOrder.notes }}
            </div>
          </div>

          <!-- Totais -->
          <div class="space-y-1.5 px-6 py-4 text-sm">
            <div class="flex items-center justify-between text-zinc-600">
              <span>Subtotal</span>
              <span>{{ formatCurrency(getOrderSubtotal(selectedOrder)) }}</span>
            </div>

            <div
              v-if="getOrderShipping(selectedOrder) > 0"
              class="flex items-center justify-between text-zinc-600"
            >
              <span>Frete</span>
              <span>{{ formatCurrency(getOrderShipping(selectedOrder)) }}</span>
            </div>

            <div class="flex items-center justify-between border-t border-zinc-200 pt-2.5 text-lg font-black text-zinc-900">
              <span>Total</span>
              <span>{{ formatCurrency(getOrderTotal(selectedOrder)) }}</span>
            </div>
          </div>

          <!-- Ações da nota (ocultas na impressão) -->
          <div class="space-y-2.5 border-t border-zinc-100 bg-zinc-50/70 p-5 print:hidden">
            <a
              v-if="buildCustomerWhatsappUrl(selectedOrder)"
              :href="buildCustomerWhatsappUrl(selectedOrder)"
              target="_blank"
              rel="noopener noreferrer"
              class="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#20bd5a]"
            >
              <svg
                viewBox="0 0 32 32"
                fill="currentColor"
                aria-hidden="true"
                class="h-4 w-4 shrink-0"
              >
                <path
                  d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.46 1.71 6.402L3.1 28.8l6.584-1.726a12.74 12.74 0 0 0 6.32 1.674h.006c7.058 0 12.796-5.74 12.796-12.8a12.72 12.72 0 0 0-3.75-9.05A12.71 12.71 0 0 0 16.004 3.2zm0 23.386h-.004a10.58 10.58 0 0 1-5.394-1.478l-.388-.23-3.908 1.024 1.044-3.81-.252-.402a10.566 10.566 0 0 1-1.622-5.642c0-5.844 4.756-10.6 10.604-10.6a10.53 10.53 0 0 1 7.496 3.106 10.53 10.53 0 0 1 3.102 7.498c0 5.846-4.756 10.534-10.68 10.534zm5.816-7.942c-.318-.16-1.886-.93-2.178-1.036-.292-.106-.504-.16-.716.16-.212.318-.822 1.036-1.008 1.248-.186.212-.372.238-.69.08-.318-.16-1.344-.496-2.56-1.58-.946-.844-1.586-1.886-1.772-2.204-.186-.318-.02-.49.14-.648.144-.142.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.364-.258-.62-.52-.536-.716-.546l-.61-.01c-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654s1.14 3.078 1.3 3.29c.16.212 2.244 3.426 5.436 4.804.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.886-.77 2.152-1.514.266-.744.266-1.382.186-1.514-.08-.132-.292-.212-.61-.372z"
                />
              </svg>
              <span>Chamar cliente no WhatsApp</span>
            </a>

            <div class="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800 transition hover:bg-zinc-50"
                @click="copyOrderSummary(selectedOrder)"
              >
                <Check v-if="copiedOrderId === selectedOrder.id" class="h-4 w-4 text-emerald-600" />
                <ClipboardCopy v-else class="h-4 w-4" />
                <span>{{ copiedOrderId === selectedOrder.id ? 'Copiado!' : 'Copiar resumo' }}</span>
              </button>

              <button
                type="button"
                class="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-zinc-800"
                @click="printReceipt"
              >
                <Printer class="h-4 w-4" />
                <span>Imprimir nota</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>