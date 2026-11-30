export interface CustomFilterItem {
  id: string;
  label: string;
  type: 'collection' | 'specific_products' | 'tag';
  collectionId?: string;
  collectionHandle?: string;
  productIds?: string[];
  tag?: string;
}

export interface CustomFilterGroup {
  id: string;
  name: string;
  displayType: 'pills' | 'dropdown';
  items: CustomFilterItem[];
}

export interface StoreFilterConfig {
  enableAvailability: boolean;
  enablePrice: boolean;
  enableVendor: boolean;
  enableTags: boolean;
  enableSort: boolean;
  defaultSort: string;
  vendorLabel: string;
  tagLabel: string;
  priceLabel: string;
  customFilterGroups: CustomFilterGroup[];
}
