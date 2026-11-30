import { ProductOptionValueInput, ProductVariantInput, VariantOptionMap } from '@/types/product';

export const MAX_CONFIGURABLE_VARIANTS = 250;

export const VariantGenerationService = {
  /**
   * Compute Cartesian product of option value arrays.
   */
  cartesianProduct(arrays: string[][]): string[][] {
    return arrays.reduce<string[][]>(
      (acc, curr) => acc.flatMap((prev) => curr.map((item) => [...prev, item])),
      [[]]
    );
  },

  /**
   * Generate canonical variant title from option values.
   * e.g. ["Small", "Black", "Cotton"] -> "Small / Black / Cotton"
   */
  generateVariantTitle(values: string[]): string {
    if (!values || values.length === 0) return 'Default Title';
    return values.join(' / ');
  },

  /**
   * Generate combinations from option definitions while preserving any existing variant data.
   */
  generateVariants(
    options: ProductOptionValueInput[],
    existingVariants: ProductVariantInput[] = [],
    defaults: {
      defaultPrice?: number;
      defaultCompareAtPrice?: number | null;
      defaultCostPerItem?: number | null;
      defaultInventory?: number;
      skuPrefix?: string;
    } = {}
  ): {
    variants: ProductVariantInput[];
    addedCount: number;
    removedCount: number;
    retainedCount: number;
  } {
    const validOptions = options.filter(
      (opt) => opt.name.trim() !== '' && opt.values && opt.values.length > 0
    );

    // If no valid options configured, return single default variant
    if (validOptions.length === 0) {
      const existingDefault = existingVariants[0];
      const defaultVariant: ProductVariantInput = {
        id: existingDefault?.id,
        title: 'Default Title',
        sku: existingDefault?.sku || (defaults.skuPrefix ? `${defaults.skuPrefix}-01` : 'DEFAULT-01'),
        barcode: existingDefault?.barcode || null,
        price: existingDefault?.price ?? (defaults.defaultPrice || 0),
        compareAtPrice: existingDefault?.compareAtPrice ?? defaults.defaultCompareAtPrice ?? null,
        costPerItem: existingDefault?.costPerItem ?? defaults.defaultCostPerItem ?? null,
        inventoryQuantity: existingDefault?.inventoryQuantity ?? (defaults.defaultInventory || 0),
        trackInventory: existingDefault?.trackInventory ?? true,
        continueSellingOutOfStock: existingDefault?.continueSellingOutOfStock ?? false,
        weight: existingDefault?.weight ?? 0,
        weightUnit: existingDefault?.weightUnit ?? 'kg',
        requiresShipping: existingDefault?.requiresShipping ?? true,
        taxable: existingDefault?.taxable ?? true,
        image: existingDefault?.image || null,
        status: existingDefault?.status || 'ACTIVE',
        position: 0,
        options: {},
      };
      return {
        variants: [defaultVariant],
        addedCount: existingDefault ? 0 : 1,
        removedCount: 0,
        retainedCount: existingDefault ? 1 : 0,
      };
    }

    const optionNames = validOptions.map((o) => o.name.trim());
    const optionValuesMatrix = validOptions.map((o) => o.values.map((v) => v.trim()).filter(Boolean));

    const combinations = this.cartesianProduct(optionValuesMatrix);

    if (combinations.length > MAX_CONFIGURABLE_VARIANTS) {
      throw new Error(
        `Options exceed maximum allowed combinations (${combinations.length} > ${MAX_CONFIGURABLE_VARIANTS}). Please reduce the number of options or values.`
      );
    }

    // Build lookup map for existing variants by normalized option key
    const existingMap = new Map<string, ProductVariantInput>();
    for (const ev of existingVariants) {
      if (ev.options && Object.keys(ev.options).length > 0) {
        const key = this.createOptionKey(ev.options);
        existingMap.set(key, ev);
      }
    }

    const resultVariants: ProductVariantInput[] = [];
    let addedCount = 0;
    let retainedCount = 0;

    combinations.forEach((comboValues, index) => {
      const optionMap: VariantOptionMap = {};
      comboValues.forEach((val, optIdx) => {
        optionMap[optionNames[optIdx]] = val;
      });

      const comboKey = this.createOptionKey(optionMap);
      const existing = existingMap.get(comboKey);
      const title = this.generateVariantTitle(comboValues);

      const option1 = comboValues[0] || null;
      const option2 = comboValues[1] || null;
      const option3 = comboValues[2] || null;

      if (existing) {
        // Retain existing variant attributes, updating position & title if names changed
        resultVariants.push({
          ...existing,
          title,
          options: optionMap,
          option1,
          option2,
          option3,
          position: index,
        });
        retainedCount++;
      } else {
        // Brand new combination: generate defaults
        const skuSuffix = comboValues
          .map((v) => v.slice(0, 3).toUpperCase().replace(/[^A-Z0-9]/g, ''))
          .join('-');
        const generatedSku = defaults.skuPrefix
          ? `${defaults.skuPrefix}-${skuSuffix || index + 1}`
          : `SKU-${skuSuffix || index + 1}`;

        resultVariants.push({
          title,
          sku: generatedSku,
          barcode: null,
          price: defaults.defaultPrice || 0,
          compareAtPrice: defaults.defaultCompareAtPrice ?? null,
          costPerItem: defaults.defaultCostPerItem ?? null,
          inventoryQuantity: defaults.defaultInventory || 0,
          trackInventory: true,
          continueSellingOutOfStock: false,
          weight: 0,
          weightUnit: 'kg',
          requiresShipping: true,
          taxable: true,
          image: null,
          status: 'ACTIVE',
          position: index,
          options: optionMap,
          option1,
          option2,
          option3,
        });
        addedCount++;
      }
    });

    const removedCount = Math.max(0, existingVariants.length - retainedCount);

    return {
      variants: resultVariants,
      addedCount,
      removedCount,
      retainedCount,
    };
  },

  /**
   * Helper to create normalized option key for stable variant matching.
   */
  createOptionKey(options: VariantOptionMap): string {
    return Object.entries(options)
      .map(([k, v]) => `${k.trim().toLowerCase()}:${v.trim().toLowerCase()}`)
      .sort()
      .join('|');
  },
};

export default VariantGenerationService;
