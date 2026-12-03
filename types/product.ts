export interface ProductOptionValueInput {
  name: string;
  values: string[];
}

export interface VariantOptionMap {
  [optionName: string]: string;
}

export interface ProductVariantInput {
  id?: string;
  title: string;
  sku?: string | null;
  barcode?: string | null;
  price: number;
  compareAtPrice?: number | null;
  costPerItem?: number | null;
  inventoryQuantity: number;
  trackInventory?: boolean;
  continueSellingOutOfStock?: boolean;
  weight?: number | null;
  weightUnit?: string;
  requiresShipping?: boolean;
  taxable?: boolean;
  image?: string | null;
  status?: string;
  position?: number;
  options: VariantOptionMap;
  option1?: string | null;
  option2?: string | null;
  option3?: string | null;
  locationInventory?: Array<{ locationId: string; available: number }>;
}

export interface ProductMetafieldInput {
  id?: string;
  namespace: string;
  key: string;
  value: string;
  type?: string;
}

export interface ProductImageInput {
  id?: string;
  url: string;
  altText?: string | null;
  position?: number;
}

export interface ProductCreateInput {
  title: string;
  handle?: string;
  description?: string | null;
  productType?: string | null;
  vendor?: string | null;
  tags?: string | null;
  status?: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';
  featuredImage?: string | null;
  categoryId?: string | null;
  requiresShipping?: boolean;
  isPhysical?: boolean;
  weight?: number | null;
  weightUnit?: string;
  countryOfOrigin?: string | null;
  hsCode?: string | null;
  publishedOnlineStore?: boolean;
  publishedAt?: Date | string | null;
  taxable?: boolean;
  template?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  
  // Single-variant base fields (if product has no options)
  price?: number;
  compareAtPrice?: number | null;
  costPerItem?: number | null;
  sku?: string | null;
  barcode?: string | null;
  inventoryQuantity?: number;
  locationInventory?: Array<{ locationId: string; available: number }>;
  trackInventory?: boolean;
  continueSellingOutOfStock?: boolean;

  // Options & Variants
  options?: ProductOptionValueInput[];
  variants?: ProductVariantInput[];
  images?: Array<string | ProductImageInput>;
  collectionIds?: string[];
  metafields?: ProductMetafieldInput[];
}

export interface ProductUpdateInput extends Partial<ProductCreateInput> {
  id?: string;
}

export interface ProductFilterParams {
  status?: string;
  productType?: string;
  vendor?: string;
  categoryId?: string;
  collectionId?: string;
  tag?: string;
  stockStatus?: 'inStock' | 'lowStock' | 'outOfStock' | 'all';
  priceMin?: number;
  priceMax?: number;
  search?: string;
  sortBy?: 'title_asc' | 'title_desc' | 'price_asc' | 'price_desc' | 'created_asc' | 'created_desc' | 'inventory_asc' | 'inventory_desc';
  page?: number;
  limit?: number;
}

export interface BulkProductActionInput {
  action:
    | 'SET_ACTIVE'
    | 'SET_DRAFT'
    | 'ARCHIVE'
    | 'DELETE'
    | 'ADD_TAGS'
    | 'REMOVE_TAGS'
    | 'ASSIGN_COLLECTIONS'
    | 'REMOVE_COLLECTIONS'
    | 'CHANGE_VENDOR'
    | 'CHANGE_PRODUCT_TYPE'
    | 'UPDATE_PRICES'
    | 'UPDATE_INVENTORY'
    | 'PUBLISH_ONLINE_STORE'
    | 'UNPUBLISH_ONLINE_STORE';
  productIds: string[];
  payload?: any;
}

export interface BulkVariantUpdateItem {
  id: string;
  price?: number;
  compareAtPrice?: number | null;
  costPerItem?: number | null;
  sku?: string | null;
  barcode?: string | null;
  inventoryQuantity?: number;
  weight?: number | null;
  weightUnit?: string;
  taxable?: boolean;
  trackInventory?: boolean;
  continueSellingOutOfStock?: boolean;
  image?: string | null;
}
