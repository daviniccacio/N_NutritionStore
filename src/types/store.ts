export interface Category {
  id: string
  name: string
  slug: string
  sort_order: number
}

export interface Product {
  id: string
  slug: string
  category_id: string
  category_name: string
  category_slug: string
  name: string
  brand: string
  spec_label: string
  price: number
  original_price?: number | null
  badge?: string | null
  description: string
  usage_instructions?: string | null
  flavors: string[]
  image_url: string
  gallery_urls: string[]
  nutrition_image_url?: string | null
  featured_hero: boolean
  is_active: boolean
  in_stock: boolean
  created_at?: string
}

export interface CartItem {
  key: string
  productId: string
  slug: string
  name: string
  brand: string
  spec_label: string
  selectedFlavor: string
  price: number
  image_url: string
  quantity: number
}

export type DeliveryMethod = 'entrega' | 'retirada'
export type PaymentMethod = 'Pix' | 'Cartão na entrega' | 'Dinheiro'