export interface CustomerAddressInput {
  id?: string;
  firstName: string;
  lastName: string;
  company?: string | null;
  address1: string;
  address2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  phone?: string | null;
  isDefaultShipping?: boolean;
  isDefaultBilling?: boolean;
}

export interface CustomerCreateInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  tags?: string[] | string | null;
  notes?: string | null;
  taxExempt?: boolean;
  taxExemptions?: string | null;
  emailMarketingConsent?: 'SUBSCRIBED' | 'NOT_SUBSCRIBED' | 'PENDING';
  emailConsentSource?: string | null;
  smsMarketingConsent?: 'SUBSCRIBED' | 'NOT_SUBSCRIBED';
  locale?: string;
  currency?: string;
  state?: 'ENABLED' | 'DISABLED' | 'INVITED' | 'DECLINED';
  addresses?: CustomerAddressInput[];
}

export interface CustomerUpdateInput extends Partial<CustomerCreateInput> {
  id?: string;
}

export interface CustomerFilterParams {
  search?: string;
  status?: string;
  ordersMin?: number;
  ordersMax?: number;
  spentMin?: number;
  spentMax?: number;
  ordersCountCategory?: 'none' | 'atLeastOne' | 'all';
  emailConsent?: string;
  smsConsent?: string;
  tag?: string;
  country?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  taxExempt?: boolean;
  createdFrom?: Date | string;
  createdTo?: Date | string;
  lastOrderFrom?: Date | string;
  lastOrderTo?: Date | string;
  sortBy?:
    | 'created_desc'
    | 'created_asc'
    | 'spent_desc'
    | 'spent_asc'
    | 'orders_desc'
    | 'orders_asc'
    | 'name_asc'
    | 'name_desc';
  page?: number;
  limit?: number;
}

export interface CustomerSegmentCondition {
  field:
    | 'orders_count'
    | 'total_spent'
    | 'last_order_days'
    | 'email_consent'
    | 'country'
    | 'tag'
    | 'product_purchased'
    | 'tax_exempt';
  operator:
    | 'equals'
    | 'not_equals'
    | 'greater_than'
    | 'less_than'
    | 'greater_than_or_equal'
    | 'less_than_or_equal'
    | 'contains'
    | 'not_contains'
    | 'in_last_days'
    | 'not_in_last_days';
  value: any;
}

export interface CustomerSegmentRule {
  conjunction: 'AND' | 'OR';
  conditions: CustomerSegmentCondition[];
}

export interface BulkCustomerActionInput {
  action:
    | 'ADD_TAGS'
    | 'REMOVE_TAGS'
    | 'SUBSCRIBE_EMAIL'
    | 'UNSUBSCRIBE_EMAIL'
    | 'SET_TAX_EXEMPT'
    | 'REMOVE_TAX_EXEMPT'
    | 'SET_STATE'
    | 'DELETE'
    | 'ANONYMIZE';
  customerIds: string[];
  payload?: any;
}
