export type CartItemIssue = 'OUT_OF_STOCK' | 'INSUFFICIENT_STOCK';

export interface CartItemDto {
  variantId: string;
  productId: string;
  productTitle: string;
  productSlug: string;
  variantName: string;
  attributes: Record<string, string>;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  issue: CartItemIssue | null;
}

export interface CartDto {
  items: CartItemDto[];
  itemCount: number;
  subtotal: number;
  /** true ise sepette stok sorunu var; checkout reddedilir. */
  hasIssues: boolean;
}

export interface AddCartItemRequest {
  variantId: string;
  quantity: number;
}
export interface UpdateCartItemRequest {
  quantity: number;
}
