import type { CartItem, DeliveryMethod, PaymentMethod, Product } from '@/types/store'

export const STORE_CONFIG = {
  name: (import.meta.env.VITE_STORE_NAME as string) || 'Nutrition Suplementos',
  instagram: (import.meta.env.VITE_INSTAGRAM_HANDLE as string) || '@n.nutrition_',
  whatsapp: (import.meta.env.VITE_WHATSAPP_NUMBER as string) || '5599991052497',
  freeShippingMin: Number(import.meta.env.VITE_FREE_SHIPPING_MIN || 200),
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value || 0))
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function buildGeneralWhatsappUrl(): string {
  const message = `Olá ${STORE_CONFIG.name}! Quero saber mais sobre os produtos.`
  return `https://api.whatsapp.com/send?phone=${STORE_CONFIG.whatsapp}&text=${encodeURIComponent(message)}`
}

export function buildSingleProductWhatsappUrl(
  product: Product,
  selectedFlavor?: string,
  quantity = 1
): string {
  const flavorPart = selectedFlavor ? ` · Sabor: ${selectedFlavor}` : ''
  const total = formatBRL(product.price * quantity)
  const message = [
    `Olá ${STORE_CONFIG.name}! Quero comprar:`,
    `• ${quantity}x ${product.name} (${product.brand}, ${product.spec_label}${flavorPart}) — ${total}`,
  ].join('\n')

  return `https://api.whatsapp.com/send?phone=${STORE_CONFIG.whatsapp}&text=${encodeURIComponent(message)}`
}

export function buildCartWhatsappUrl(params: {
  items: CartItem[]
  subtotal: number
  customerName: string
  deliveryMethod: DeliveryMethod
  address: string
  paymentMethod: PaymentMethod
  orderCode?: string
}): string {
  const lines: string[] = [
    `Olá ${STORE_CONFIG.name}! Gostaria de finalizar este pedido${params.orderCode ? ` (*${params.orderCode}*)` : ''}:`,
    '',
    ...params.items.map((item) => {
      const flavor = item.selectedFlavor ? ` · ${item.selectedFlavor}` : ''
      return `• ${item.quantity}x ${item.name} (${item.brand} · ${item.spec_label}${flavor}) — ${formatBRL(item.price * item.quantity)}`
    }),
    '',
    `*Total: ${formatBRL(params.subtotal)}*`,
    `*Recebimento:* ${params.deliveryMethod === 'entrega' ? 'Entrega' : 'Retirada na loja'}`,
  ]

  if (params.deliveryMethod === 'entrega' && params.address.trim()) {
    lines.push(`*Endereço/Bairro:* ${params.address.trim()}`)
  }

  lines.push(`*Pagamento:* ${params.paymentMethod}`)

  if (params.customerName.trim()) {
    lines.push(`*Cliente:* ${params.customerName.trim()}`)
  }

  return `https://api.whatsapp.com/send?phone=${STORE_CONFIG.whatsapp}&text=${encodeURIComponent(lines.join('\n'))}`
}

export const formatCurrency = formatBRL
export const buildProductWhatsappUrl = buildSingleProductWhatsappUrl