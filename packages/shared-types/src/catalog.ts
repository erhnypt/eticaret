export interface CategoryNode {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  children: CategoryNode[];
}

export interface ProductImageDto {
  id: string;
  url: string;
  sortOrder: number;
}

export interface ProductVariantDto {
  id: string;
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  stock: number;
}

export interface ProductListItem {
  id: string;
  title: string;
  slug: string;
  basePrice: number;
  imageUrl: string | null;
  categoryId: string;
  isActive: boolean;
}

export interface ProductDetail extends ProductListItem {
  description: string;
  category: { id: string; name: string; slug: string };
  variants: ProductVariantDto[];
  images: ProductImageDto[];
}

export type ProductSort = 'newest' | 'price_asc' | 'price_desc';

export interface ProductQuery {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  q?: string;
  page?: number;
  limit?: number;
}

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  imageUrl?: string;
  parentId?: string;
}
export type UpdateCategoryRequest = Partial<CreateCategoryRequest>;

export interface CreateVariantRequest {
  sku: string;
  name: string;
  attributes: Record<string, string>;
  price: number;
  stock: number;
}

export interface CreateProductRequest {
  title: string;
  slug: string;
  description: string;
  basePrice: number;
  categoryId: string;
  isActive?: boolean;
  variants: CreateVariantRequest[];
  imageUrls?: string[];
}
export type UpdateProductRequest = Partial<Omit<CreateProductRequest, 'variants' | 'imageUrls'>>;
export type UpdateVariantRequest = Partial<CreateVariantRequest>;
