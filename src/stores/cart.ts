import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { CartItem, DeliveryMethod, PaymentMethod, Product } from '@/types/store'
import { buildCartWhatsappUrl, STORE_CONFIG } from '@/utils/format'

export interface AddedToastPayload {
  nonce: number
  name: string
  imageUrl?: string
  flavor?: string
  quantityAdded: number
}

const CART_STORAGE_KEY = 'nutrition_cart_v1'

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY)
    return raw ? (JSON.parse(raw) as CartItem[]) : []
  } catch {
    return []
  }
}

function generateOrderCode(): string {
  const timePart = Date.now().toString().slice(-3)
  const randPart = Math.floor(10 + Math.random() * 90)
  return `NS-${timePart}${randPart}`
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(loadCart())
  const isOpen = ref(false)
  const customerName = ref('')
  const deliveryMethod = ref<DeliveryMethod>('entrega')
  const address = ref('')
  const paymentMethod = ref<PaymentMethod>('Pix')
  const sending = ref(false)

  const addedToast = ref<AddedToastPayload | null>(null)
  let toastNonce = 0

  function clearAddedToast() {
    addedToast.value = null
  }

  watch(
    items,
    (value) => {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(value))
      } catch {
        // ignora erro de storage
      }
    },
    { deep: true },
  )

  const totalItems = computed(() =>
    items.value.reduce((acc, item) => acc + Number(item.quantity || 1), 0),
  )

  const subtotal = computed(() =>
    items.value.reduce((acc, item) => acc + Number(item.price) * Number(item.quantity), 0),
  )

  const remainingForFreeShipping = computed(() =>
    Math.max(0, STORE_CONFIG.freeShippingMin - subtotal.value),
  )

  const freeShippingProgress = computed(() =>
    Math.min(100, Math.round((subtotal.value / STORE_CONFIG.freeShippingMin) * 100)),
  )

  function addItem(product: Product, selectedFlavor?: string, quantity = 1) {
    const flavor = selectedFlavor || product.flavors?.[0] || 'Padrão'
    const key = `${product.id}::${flavor}`
    const existing = items.value.find((i) => i.key === key)

    if (existing) {
      existing.quantity += quantity
    } else {
      items.value.push({
        key,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand,
        spec_label: product.spec_label,
        selectedFlavor: flavor,
        price: Number(product.price),
        image_url: product.image_url,
        quantity,
      })
    }

    addedToast.value = {
      nonce: ++toastNonce,
      name: product.name,
      imageUrl: product.image_url,
      flavor: flavor !== 'Padrão' ? flavor : undefined,
      quantityAdded: quantity,
    }
  }

  function updateQuantity(key: string, delta: number) {
    const item = items.value.find((i) => i.key === key)
    if (!item) return

    const next = item.quantity + delta
    if (next <= 0) {
      removeItem(key)
    } else {
      item.quantity = next
    }
  }

  function removeItem(key: string) {
    items.value = items.value.filter((i) => i.key !== key)
  }

  function clearCart() {
    items.value = []
    clearAddedToast()
  }

  async function checkoutToWhatsapp() {
    if (!items.value.length) return
    sending.value = true
    const orderCode = generateOrderCode()

    try {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.from('orders').insert({
          order_code: orderCode,
          customer_name: customerName.value.trim() || null,
          delivery_method: deliveryMethod.value,
          address: address.value.trim() || null,
          payment_method: paymentMethod.value,
          items: items.value,
          total: subtotal.value,
          status: 'whatsapp_sent',
        })

        if (error) {
          console.error('Erro ao salvar pedido no Supabase:', error.message, error.details)
        }
      }
    } finally {
      sending.value = false
    }

    const url = buildCartWhatsappUrl({
      items: items.value,
      subtotal: subtotal.value,
      customerName: customerName.value,
      deliveryMethod: deliveryMethod.value,
      address: address.value,
      paymentMethod: paymentMethod.value,
      orderCode,
    })

    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return {
    items,
    isOpen,
    customerName,
    deliveryMethod,
    address,
    paymentMethod,
    sending,
    addedToast,
    totalItems,
    subtotal,
    remainingForFreeShipping,
    freeShippingProgress,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    clearAddedToast,
    checkoutToWhatsapp,
  }
})