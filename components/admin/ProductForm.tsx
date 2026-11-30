'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminFormField,
  AdminInput,
  AdminTextarea,
  AdminSelect,
  AdminSaveBar,
} from '@/components/admin/ui';
import {
  Save,
  Trash2,
  Copy,
  ArrowLeft,
  Package,
  DollarSign,
  Image as ImageIcon,
  Plus,
  X,
  Upload,
  Link as LinkIcon,
  Check,
  ChevronDown,
  ChevronUp,
  Globe,
  Tag,
  Star,
  Layers,
  Truck,
  FileText,
  Clock,
  ExternalLink,
  Percent,
} from 'lucide-react';
import {
  ProductCreateInput,
  ProductOptionValueInput,
  ProductVariantInput,
  ProductImageInput,
  ProductMetafieldInput,
} from '@/types/product';
import VariantGenerationService from '@/services/VariantGenerationService';
import { slugify, formatPrice } from '@/lib/utilities';

interface ProductFormProps {
  initialProduct?: any;
  categories?: any[];
  collections?: any[];
}

export default function ProductForm(props: ProductFormProps) {
  const [resetKey, setResetKey] = useState(0);
  return (
    <ProductFormInner
      key={resetKey}
      {...props}
      onDiscardAll={() => setResetKey((k) => k + 1)}
    />
  );
}

function ProductFormInner({
  initialProduct,
  categories = [],
  collections = [],
  onDiscardAll,
}: ProductFormProps & { onDiscardAll: () => void }) {
  const router = useRouter();
  const isEditing = Boolean(initialProduct);

  // Core Details
  const [title, setTitle] = useState(initialProduct?.title || '');
  const [handle, setHandle] = useState(initialProduct?.handle || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [vendor, setVendor] = useState(initialProduct?.vendor || '');
  const [productType, setProductType] = useState(initialProduct?.productType || '');
  const [tags, setTags] = useState<string[]>(
    initialProduct?.tags
      ? initialProduct.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
      : []
  );
  const [newTagInput, setNewTagInput] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'DRAFT' | 'ARCHIVED'>(
    initialProduct?.status || 'ACTIVE'
  );
  const [publishedOnlineStore, setPublishedOnlineStore] = useState<boolean>(
    initialProduct?.publishedOnlineStore ?? true
  );
  const [categoryId, setCategoryId] = useState<string>(initialProduct?.categoryId || '');
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    initialProduct?.collectionProducts
      ? initialProduct.collectionProducts.map((cp: any) => cp.collectionId)
      : []
  );

  // Media
  const [images, setImages] = useState<ProductImageInput[]>(
    initialProduct?.images?.map((img: any, idx: number) => ({
      id: img.id,
      url: img.url,
      altText: img.altText || '',
      position: img.position ?? idx + 1,
    })) || []
  );
  const [featuredImage, setFeaturedImage] = useState<string>(
    initialProduct?.featuredImage || initialProduct?.images?.[0]?.url || ''
  );
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isMediaDragging, setIsMediaDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Single-variant base fields (if no options)
  const firstVariant = initialProduct?.variants?.[0];
  const [basePrice, setBasePrice] = useState<number>(firstVariant?.price ?? 0);
  const [baseCompareAtPrice, setBaseCompareAtPrice] = useState<number | string>(
    firstVariant?.compareAtPrice ?? ''
  );
  const [baseCostPerItem, setBaseCostPerItem] = useState<number | string>(
    firstVariant?.costPerItem ?? ''
  );
  const [taxable, setTaxable] = useState<boolean>(
    firstVariant?.taxable ?? initialProduct?.taxable ?? true
  );

  // Inventory base
  const [sku, setSku] = useState<string>(firstVariant?.sku || '');
  const [barcode, setBarcode] = useState<string>(firstVariant?.barcode || '');
  const [inventoryQuantity, setInventoryQuantity] = useState<number>(
    firstVariant?.inventoryQuantity ?? 0
  );
  const [trackInventory, setTrackInventory] = useState<boolean>(
    firstVariant?.trackInventory ?? true
  );
  const [continueSellingOutOfStock, setContinueSellingOutOfStock] = useState<boolean>(
    firstVariant?.continueSellingOutOfStock ?? false
  );

  // Shipping
  const [isPhysical, setIsPhysical] = useState<boolean>(initialProduct?.isPhysical ?? true);
  const [requiresShipping, setRequiresShipping] = useState<boolean>(
    firstVariant?.requiresShipping ?? initialProduct?.requiresShipping ?? true
  );
  const [weight, setWeight] = useState<number | string>(firstVariant?.weight ?? initialProduct?.weight ?? '');
  const [weightUnit, setWeightUnit] = useState<string>(
    firstVariant?.weightUnit ?? initialProduct?.weightUnit ?? 'kg'
  );
  const [countryOfOrigin, setCountryOfOrigin] = useState<string>(
    initialProduct?.countryOfOrigin || ''
  );
  const [hsCode, setHsCode] = useState<string>(initialProduct?.hsCode || '');

  // Options & Variants Matrix
  const hasExistingOptions = Boolean(initialProduct?.options && initialProduct.options.length > 0);
  const [hasOptions, setHasOptions] = useState<boolean>(hasExistingOptions);
  const [options, setOptions] = useState<ProductOptionValueInput[]>(
    hasExistingOptions
      ? initialProduct.options.map((opt: any) => {
        let vals: string[] = [];
        if (opt.valuesJson) {
          try {
            vals = JSON.parse(opt.valuesJson);
          } catch { }
        } else if (Array.isArray(opt.values)) {
          vals = opt.values.map((v: any) => (typeof v === 'string' ? v : v.name));
        }
        return {
          name: opt.name,
          values: vals,
        };
      })
      : [{ name: 'Size', values: ['S', 'M', 'L'] }]
  );
  const [newOptionValueInputs, setNewOptionValueInputs] = useState<Record<number, string>>({});

  // Variants list
  const [variants, setVariants] = useState<ProductVariantInput[]>(() => {
    if (initialProduct?.variants && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((v: any) => ({
        id: v.id,
        title: v.title,
        sku: v.sku || '',
        barcode: v.barcode || '',
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        costPerItem: v.costPerItem,
        inventoryQuantity: v.inventoryQuantity,
        trackInventory: v.trackInventory ?? true,
        continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
        weight: v.weight,
        weightUnit: v.weightUnit || 'kg',
        requiresShipping: v.requiresShipping ?? true,
        taxable: v.taxable ?? true,
        image: v.image || null,
        option1: v.option1,
        option2: v.option2,
        option3: v.option3,
        options: {
          ...(v.option1 ? { [initialProduct.options?.[0]?.name || 'Option1']: v.option1 } : {}),
          ...(v.option2 ? { [initialProduct.options?.[1]?.name || 'Option2']: v.option2 } : {}),
          ...(v.option3 ? { [initialProduct.options?.[2]?.name || 'Option3']: v.option3 } : {}),
        },
      }));
    }
    return [];
  });

  // Variant selection & bulk editing in combinations table
  const [selectedVariantIndices, setSelectedVariantIndices] = useState<number[]>([]);
  const [bulkPriceValue, setBulkPriceValue] = useState<string>('');
  const [bulkInventoryValue, setBulkInventoryValue] = useState<string>('');

  // SEO
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription || '');

  // Metafields
  const [metafields, setMetafields] = useState<ProductMetafieldInput[]>(
    initialProduct?.metafields?.map((m: any) => ({
      id: m.id,
      namespace: m.namespace,
      key: m.key,
      value: m.value,
      type: m.type,
    })) || []
  );

  // UI state
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentSignature = useMemo(
    () =>
      JSON.stringify({
        title,
        handle,
        description,
        vendor,
        productType,
        tags,
        status,
        publishedOnlineStore,
        categoryId,
        selectedCollections,
        images,
        featuredImage,
        basePrice,
        baseCompareAtPrice,
        baseCostPerItem,
        taxable,
        sku,
        barcode,
        inventoryQuantity,
        trackInventory,
        continueSellingOutOfStock,
        isPhysical,
        requiresShipping,
        weight,
        weightUnit,
        countryOfOrigin,
        hsCode,
        hasOptions,
        options,
        variants,
        seoTitle,
        seoDescription,
        metafields,
      }),
    [
      title,
      handle,
      description,
      vendor,
      productType,
      tags,
      status,
      publishedOnlineStore,
      categoryId,
      selectedCollections,
      images,
      featuredImage,
      basePrice,
      baseCompareAtPrice,
      baseCostPerItem,
      taxable,
      sku,
      barcode,
      inventoryQuantity,
      trackInventory,
      continueSellingOutOfStock,
      isPhysical,
      requiresShipping,
      weight,
      weightUnit,
      countryOfOrigin,
      hsCode,
      hasOptions,
      options,
      variants,
      seoTitle,
      seoDescription,
      metafields,
    ]
  );
  const [savedSignature, setSavedSignature] = useState<string>(() => currentSignature);
  const isDirty = currentSignature !== savedSignature;

  // Auto-generate handle from title on create
  useEffect(() => {
    if (!isEditing && title && !handle) {
      setHandle(slugify(title));
    }
  }, [title, isEditing, handle]);

  // Recalculate variants when options change, preserving existing data!
  const updateVariantsFromOptions = (currentOptions: ProductOptionValueInput[]) => {
    const valid = currentOptions.filter(
      (opt) => opt.name.trim() !== '' && opt.values && opt.values.length > 0
    );

    if (valid.length === 0) {
      return;
    }

    const { variants: generated } = VariantGenerationService.generateVariants(
      valid,
      variants, // preserve current edited values
      {
        defaultPrice: basePrice,
        defaultCompareAtPrice: baseCompareAtPrice ? Number(baseCompareAtPrice) : null,
        defaultCostPerItem: baseCostPerItem ? Number(baseCostPerItem) : null,
        defaultInventory: inventoryQuantity,
        skuPrefix: sku || slugify(title).toUpperCase() || 'PROD',
      }
    );

    setVariants(generated);
  };

  // Calculations for Single Variant Profit & Margin
  const profit = useMemo(() => {
    const cost = Number(baseCostPerItem) || 0;
    return basePrice - cost;
  }, [basePrice, baseCostPerItem]);

  const margin = useMemo(() => {
    if (basePrice <= 0) return 0;
    return Math.round((profit / basePrice) * 100);
  }, [profit, basePrice]);

  // Handle Tag addition
  const handleAddTag = () => {
    const trimmed = newTagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setNewTagInput('');
    }
  };

  const handleRemoveTag = (t: string) => {
    setTags(tags.filter((item) => item !== t));
  };

  // Handle Option value addition
  const handleAddOptionValue = (optIndex: number) => {
    const val = newOptionValueInputs[optIndex]?.trim();
    if (!val) return;

    const updated = [...options];
    if (!updated[optIndex].values.includes(val)) {
      updated[optIndex].values = [...updated[optIndex].values, val];
      setOptions(updated);
      updateVariantsFromOptions(updated);
    }
    setNewOptionValueInputs({ ...newOptionValueInputs, [optIndex]: '' });
  };

  const handleRemoveOptionValue = (optIndex: number, val: string) => {
    const updated = [...options];
    updated[optIndex].values = updated[optIndex].values.filter((v) => v !== val);
    setOptions(updated);
    updateVariantsFromOptions(updated);
  };

  const handleAddOption = () => {
    if (options.length >= 3) return;
    const defaults = ['Size', 'Color', 'Material', 'Style'];
    const nextName = defaults[options.length] || `Option ${options.length + 1}`;
    const updated = [...options, { name: nextName, values: [] }];
    setOptions(updated);
  };

  const handleRemoveOption = (optIndex: number) => {
    const updated = options.filter((_, idx) => idx !== optIndex);
    setOptions(updated);
    if (updated.length === 0) {
      setHasOptions(false);
    } else {
      updateVariantsFromOptions(updated);
    }
  };

  // Media actions
  const handleAddImageFromUrl = () => {
    if (!newImageUrl.trim()) return;
    const newImg: ProductImageInput = {
      url: newImageUrl.trim(),
      altText: title || 'Product image',
      position: images.length + 1,
    };
    const updated = [...images, newImg];
    setImages(updated);
    if (!featuredImage) setFeaturedImage(newImg.url);
    setNewImageUrl('');
  };

  const processFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploadingMedia(true);
    setErrorMessage('');

    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/svg+xml',
      'image/gif',
    ];

    try {
      const newImagesList: ProductImageInput[] = [...images];
      let firstAddedUrl = '';

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.size > 20 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 20MB file limit.`);
        }
        if (file.type && !allowedTypes.includes(file.type)) {
          throw new Error(`"${file.name}" has an unsupported format. Please use JPG, PNG, WEBP, SVG, or GIF.`);
        }

        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/admin/media', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Upload failed for "${file.name}"`);
        }

        const data = await res.json();
        const uploadedUrl = data.media?.fileUrl;

        if (uploadedUrl) {
          if (!firstAddedUrl) firstAddedUrl = uploadedUrl;
          newImagesList.push({
            url: uploadedUrl,
            altText: file.name,
            position: newImagesList.length + 1,
          });
        }
      }

      setImages(newImagesList);
      if (!featuredImage && firstAddedUrl) {
        setFeaturedImage(firstAddedUrl);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload image(s)');
    } finally {
      setIsUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  const handleRemoveImage = (index: number) => {
    const removed = images[index];
    const updated = images.filter((_, idx) => idx !== index);
    setImages(updated);
    if (featuredImage === removed.url) {
      setFeaturedImage(updated[0]?.url || '');
    }
  };

  const handleSetFeaturedImage = (url: string) => {
    setFeaturedImage(url);
  };

  const handleMoveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const updated = [...images];
    const [moved] = updated.splice(from, 1);
    updated.splice(to, 0, moved);
    setImages(updated.map((img, idx) => ({ ...img, position: idx + 1 })));
  };

  // Bulk Variant Updates
  const handleSelectAllVariants = () => {
    if (selectedVariantIndices.length === variants.length) {
      setSelectedVariantIndices([]);
    } else {
      setSelectedVariantIndices(variants.map((_, i) => i));
    }
  };

  const handleToggleVariantSelect = (idx: number) => {
    if (selectedVariantIndices.includes(idx)) {
      setSelectedVariantIndices(selectedVariantIndices.filter((i) => i !== idx));
    } else {
      setSelectedVariantIndices([...selectedVariantIndices, idx]);
    }
  };

  const handleApplyBulkPrice = () => {
    const p = parseFloat(bulkPriceValue);
    if (isNaN(p) || p < 0) return;
    const updated = [...variants];
    for (const idx of selectedVariantIndices) {
      updated[idx].price = p;
    }
    setVariants(updated);
    setBulkPriceValue('');
  };

  const handleApplyBulkInventory = () => {
    const q = parseInt(bulkInventoryValue, 10);
    if (isNaN(q) || q < 0) return;
    const updated = [...variants];
    for (const idx of selectedVariantIndices) {
      updated[idx].inventoryQuantity = q;
    }
    setVariants(updated);
    setBulkInventoryValue('');
  };

  // Metafield actions
  const handleAddMetafield = () => {
    setMetafields([
      ...metafields,
      { namespace: 'custom', key: '', value: '', type: 'single_line_text_field' },
    ]);
  };

  const handleRemoveMetafield = (index: number) => {
    setMetafields(metafields.filter((_, i) => i !== index));
  };

  // Form Submission
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Product title is required');
      return;
    }

    setSaving(true);
    setErrorMessage('');

    try {
      const payload: ProductCreateInput = {
        title: title.trim(),
        handle: handle.trim() || undefined,
        description: description || null,
        vendor: vendor.trim() || null,
        productType: productType.trim() || null,
        tags: tags.join(', ') || null,
        status,
        publishedOnlineStore,
        categoryId: categoryId || null,
        collectionIds: selectedCollections,
        featuredImage: featuredImage || images[0]?.url || null,
        images,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        isPhysical,
        requiresShipping: isPhysical ? requiresShipping : false,
        weight: isPhysical && weight !== '' ? Number(weight) : null,
        weightUnit,
        countryOfOrigin: countryOfOrigin.trim() || null,
        hsCode: hsCode.trim() || null,
        taxable,
        metafields: metafields.filter((m) => m.key.trim() && m.value.trim()),
      };

      if (hasOptions && variants.length > 0) {
        payload.options = options.filter(
          (opt) => opt.name.trim() && opt.values && opt.values.length > 0
        );
        payload.variants = variants;
      } else {
        // Single default variant
        payload.price = Number(basePrice) || 0;
        payload.compareAtPrice = baseCompareAtPrice ? Number(baseCompareAtPrice) : null;
        payload.costPerItem = baseCostPerItem ? Number(baseCostPerItem) : null;
        payload.sku = sku.trim() || null;
        payload.barcode = barcode.trim() || null;
        payload.inventoryQuantity = Number(inventoryQuantity) || 0;
        payload.trackInventory = trackInventory;
        payload.continueSellingOutOfStock = continueSellingOutOfStock;
      }

      const url = isEditing ? `/api/admin/products/${initialProduct.id}` : '/api/admin/products';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save product');
      }

      const result = await res.json();
      setSavedSignature(currentSignature);
      setToastMessage('Product saved successfully');

      if (!isEditing && result.product?.id) {
        router.push(`/admin/products/${result.product.id}`);
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving product');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!initialProduct?.id) return;
    if (!confirm(`Duplicate product "${title}"?`)) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}/duplicate`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to duplicate');
      const data = await res.json();
      router.push(`/admin/products/${data.product.id}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Duplicate failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProduct?.id) return;
    if (!confirm('Are you sure you want to delete this product? (Products with existing orders will be safely archived instead).')) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete');
      router.push('/admin/products');
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Delete failed');
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <AdminSaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={() => handleSubmit()}
        onDiscard={onDiscardAll}
      />
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-neutral-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-neutral-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Header */}
      <AdminPageHeader
        breadcrumbs={[
          { label: 'Products', href: '/admin/products' },
          { label: isEditing ? title || 'Edit Product' : 'Add Product' },
        ]}
        title={isEditing ? title || 'Untitled Product' : 'Add product'}
        badge={
          isEditing ? (
            <AdminBadge
              tone={
                status === 'ACTIVE'
                  ? 'success'
                  : status === 'DRAFT'
                    ? 'attention'
                    : 'neutral'
              }
            >
              {status}
            </AdminBadge>
          ) : undefined
        }
        secondaryActions={
          <div className="flex items-center gap-2">
            <AdminButton href="/admin/products" variant="secondary" icon={<ArrowLeft className="w-4 h-4" />}>
              Back
            </AdminButton>
            {isEditing && (
              <>
                <AdminButton
                  variant="secondary"
                  icon={<Copy className="w-4 h-4" />}
                  onClick={handleDuplicate}
                  disabled={saving}
                >
                  Duplicate
                </AdminButton>
                <AdminButton
                  variant="destructive"
                  icon={<Trash2 className="w-4 h-4" />}
                  onClick={handleDelete}
                  disabled={saving}
                >
                  Delete
                </AdminButton>
              </>
            )}
          </div>
        }
      />

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Two-Column Form Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column: Main Product Content (2 spans) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Title & Description */}
          <AdminCard title="Product details">
            <div className="space-y-4">
              <AdminFormField label="Title" required>
                <AdminInput
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Short sleeve t-shirt"
                  required
                />
              </AdminFormField>

              <AdminFormField
                label={
                  <div className="flex items-center justify-between w-full">
                    <span>Description</span>
                    <button
                      type="button"
                      onClick={() => setIsHtmlMode(!isHtmlMode)}
                      className="text-xs text-neutral-600 hover:text-neutral-900 font-normal underline"
                    >
                      {isHtmlMode ? 'Rich Editor' : 'Show HTML'}
                    </button>
                  </div>
                }
              >
                {isHtmlMode ? (
                  <AdminTextarea
                    rows={8}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="<p>Detailed product description...</p>"
                    className="font-mono text-xs"
                  />
                ) : (
                  <div className="border border-[#c9cccf] rounded-lg overflow-hidden bg-white">
                    {/* Rich text helper bar */}
                    <div className="bg-[#f6f6f7] border-b border-[#e1e3e5] px-3 py-1.5 flex flex-wrap items-center gap-1.5 text-xs text-neutral-600">
                      <button
                        type="button"
                        onClick={() => setDescription((d: string) => d + '<h2>Subheading</h2>\n')}
                        className="px-2 py-1 rounded hover:bg-white font-bold"
                        title="Add Heading 2"
                      >
                        H2
                      </button>
                      <button
                        type="button"
                        onClick={() => setDescription((d: string) => d + '<h3>Subheading</h3>\n')}
                        className="px-2 py-1 rounded hover:bg-white font-semibold"
                        title="Add Heading 3"
                      >
                        H3
                      </button>
                      <button
                        type="button"
                        onClick={() => setDescription((d: string) => d + '<strong>Bold text</strong> ')}
                        className="px-2 py-1 rounded hover:bg-white font-bold"
                        title="Bold"
                      >
                        B
                      </button>
                      <button
                        type="button"
                        onClick={() => setDescription((d: string) => d + '<em>Italic text</em> ')}
                        className="px-2 py-1 rounded hover:bg-white italic"
                        title="Italic"
                      >
                        I
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDescription((d: string) => d + '<ul>\n  <li>Feature 1</li>\n  <li>Feature 2</li>\n</ul>\n')
                        }
                        className="px-2 py-1 rounded hover:bg-white"
                        title="Bullet list"
                      >
                        • List
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDescription((d: string) => d + '<a href="https://">Link title</a> ')
                        }
                        className="px-2 py-1 rounded hover:bg-white flex items-center gap-1"
                        title="Add Link"
                      >
                        <LinkIcon className="w-3 h-3" /> Link
                      </button>
                    </div>
                    <textarea
                      rows={7}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Give your product a detailed description that covers materials, fit, care instructions, and dimensions..."
                      className="w-full p-3 text-xs sm:text-sm text-[#202223] placeholder:text-[#8c9196] focus:outline-none"
                    />
                  </div>
                )}
              </AdminFormField>
            </div>
          </AdminCard>

          {/* Card 2: Media Gallery */}
          <AdminCard
            title="Media"
            actions={
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/gif"
                  multiple
                  className="hidden"
                />
                <AdminButton
                  size="sm"
                  variant="secondary"
                  icon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingMedia}
                >
                  {isUploadingMedia ? 'Uploading...' : 'Upload images'}
                </AdminButton>
              </div>
            }
          >
            <div
              className="space-y-4"
              onDragOver={(e) => {
                e.preventDefault();
                setIsMediaDragging(true);
              }}
              onDragLeave={() => setIsMediaDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsMediaDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  processFiles(e.dataTransfer.files);
                }
              }}
            >
              {/* Media URL adder */}
              <div className="flex items-center gap-2">
                <AdminInput
                  placeholder="Or enter image URL (https://...)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="text-xs"
                />
                <AdminButton size="sm" variant="secondary" onClick={handleAddImageFromUrl}>
                  Add from URL
                </AdminButton>
              </div>

              {/* Media Grid */}
              {images.length === 0 ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                    isMediaDragging
                      ? 'border-emerald-600 bg-emerald-50/60'
                      : 'border-[#c9cccf] hover:border-neutral-400 bg-[#fafbfb]'
                  }`}
                >
                  <ImageIcon className="w-10 h-10 text-[#8c9196] mx-auto mb-2" />
                  <p className="text-xs font-semibold text-[#202223]">No media uploaded</p>
                  <p className="text-[11px] text-[#6d7175] mt-1 mb-3">
                    Drag and drop images, upload from your computer (JPG, PNG, WEBP, SVG), or add from a URL.
                  </p>
                  <AdminButton
                    size="sm"
                    variant="secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    disabled={isUploadingMedia}
                  >
                    {isUploadingMedia ? 'Uploading...' : 'Select images'}
                  </AdminButton>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img, idx) => {
                    const isFeatured = featuredImage === img.url || (idx === 0 && !featuredImage);
                    return (
                      <div
                        key={img.url + idx}
                        className={`group relative rounded-xl border overflow-hidden bg-white aspect-square flex flex-col items-center justify-center transition-all ${isFeatured ? 'border-neutral-900 ring-2 ring-neutral-900/10' : 'border-[#e1e3e5]'
                          }`}
                      >
                        <Image
                          src={img.url}
                          alt={img.altText || 'Product image'}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          className="object-cover"
                        />

                        {/* Badges & Actions Overlay */}
                        <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => handleSetFeaturedImage(img.url)}
                              className={`p-1 rounded-md text-xs transition-colors ${isFeatured
                                ? 'bg-amber-400 text-neutral-900'
                                : 'bg-white/80 hover:bg-white text-neutral-700'
                                }`}
                              title={isFeatured ? 'Featured image' : 'Set as featured'}
                            >
                              <Star className={`w-3.5 h-3.5 ${isFeatured ? 'fill-neutral-900' : ''}`} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveImage(idx)}
                              className="p-1 rounded-md bg-white/80 hover:bg-red-600 hover:text-white text-neutral-700 transition-colors"
                              title="Delete image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveImage(idx, idx - 1)}
                                  className="p-1 rounded-md bg-white/80 hover:bg-white text-neutral-700"
                                  title="Move left"
                                >
                                  ←
                                </button>
                              )}
                              {idx < images.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleMoveImage(idx, idx + 1)}
                                  className="p-1 rounded-md bg-white/80 hover:bg-white text-neutral-700"
                                  title="Move right"
                                >
                                  →
                                </button>
                              )}
                            </div>
                            <span className="text-[10px] text-white bg-black/60 px-1.5 py-0.5 rounded">
                              #{idx + 1}
                            </span>
                          </div>
                        </div>

                        {/* Featured Pill */}
                        {isFeatured && (
                          <div className="absolute top-1.5 left-1.5 bg-neutral-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                            Featured
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </AdminCard>

          {/* Card 3: Pricing (Single Variant fallback or Default) */}
          <AdminCard title="Pricing">
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <AdminFormField label="Price" required>
                  <AdminInput
                    type="number"
                    step="0.01"
                    min="0"
                    prefixIcon={<DollarSign className="w-3.5 h-3.5" />}
                    value={basePrice}
                    onChange={(e) => setBasePrice(parseFloat(e.target.value) || 0)}
                  />
                </AdminFormField>

                <AdminFormField label="Compare-at price" helpText="Original price before discount">
                  <AdminInput
                    type="number"
                    step="0.01"
                    min="0"
                    prefixIcon={<DollarSign className="w-3.5 h-3.5" />}
                    value={baseCompareAtPrice}
                    onChange={(e) => setBaseCompareAtPrice(e.target.value)}
                    placeholder="0.00"
                  />
                </AdminFormField>

                <AdminFormField label="Cost per item" helpText="Customers won't see this">
                  <AdminInput
                    type="number"
                    step="0.01"
                    min="0"
                    prefixIcon={<DollarSign className="w-3.5 h-3.5" />}
                    value={baseCostPerItem}
                    onChange={(e) => setBaseCostPerItem(e.target.value)}
                    placeholder="0.00"
                  />
                </AdminFormField>
              </div>

              {/* Profit & Margin Summary */}
              {basePrice > 0 && (
                <div className="flex items-center gap-6 p-3 bg-[#f6f6f7] rounded-lg text-xs">
                  <div>
                    <span className="text-[#6d7175]">Profit: </span>
                    <span className="font-bold text-[#202223]">{formatPrice(profit)}</span>
                  </div>
                  <div>
                    <span className="text-[#6d7175]">Margin: </span>
                    <span
                      className={`font-bold ${margin >= 50
                        ? 'text-emerald-700'
                        : margin >= 20
                          ? 'text-neutral-900'
                          : 'text-amber-700'
                        }`}
                    >
                      {margin}%
                    </span>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-[#e1e3e5]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taxable}
                    onChange={(e) => setTaxable(e.target.checked)}
                    className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                  />
                  <span className="text-xs text-[#202223] font-medium">
                    Charge tax on this product
                  </span>
                </label>
              </div>
            </div>
          </AdminCard>

          {/* Card 4: Inventory (when single variant) */}
          {!hasOptions && (
            <AdminCard title="Inventory">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <AdminFormField label="SKU (Stock Keeping Unit)">
                    <AdminInput
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="e.g. TSHIRT-BLK-S"
                    />
                  </AdminFormField>

                  <AdminFormField label="Barcode (ISBN, UPC, GTIN)">
                    <AdminInput
                      value={barcode}
                      onChange={(e) => setBarcode(e.target.value)}
                      placeholder="e.g. 012345678901"
                    />
                  </AdminFormField>
                </div>

                <div className="pt-2 border-t border-[#e1e3e5] space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={trackInventory}
                      onChange={(e) => setTrackInventory(e.target.checked)}
                      className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                    />
                    <span className="text-xs text-[#202223] font-medium">Track quantity</span>
                  </label>

                  {trackInventory && (
                    <div className="pl-6 space-y-3">
                      <AdminFormField label="Available quantity">
                        <AdminInput
                          type="number"
                          min="0"
                          value={inventoryQuantity}
                          onChange={(e) => setInventoryQuantity(parseInt(e.target.value, 10) || 0)}
                          className="w-40"
                        />
                      </AdminFormField>

                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={continueSellingOutOfStock}
                          onChange={(e) => setContinueSellingOutOfStock(e.target.checked)}
                          className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                        />
                        <span className="text-xs text-[#6d7175]">
                          Continue selling when out of stock
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              </div>
            </AdminCard>
          )}

          {/* Card 5: Shipping */}
          <AdminCard title="Shipping">
            <div className="space-y-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPhysical}
                  onChange={(e) => setIsPhysical(e.target.checked)}
                  className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-xs text-[#202223] font-semibold">
                  This is a physical product
                </span>
              </label>

              {isPhysical && (
                <div className="space-y-4 pt-3 border-t border-[#e1e3e5]">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <AdminFormField label="Weight" className="col-span-2">
                      <AdminInput
                        type="number"
                        step="0.01"
                        min="0"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        placeholder="0.0"
                      />
                    </AdminFormField>
                    <AdminFormField label="Unit">
                      <AdminSelect
                        value={weightUnit}
                        onChange={(e) => setWeightUnit(e.target.value)}
                      >
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="lb">lb</option>
                        <option value="oz">oz</option>
                      </AdminSelect>
                    </AdminFormField>
                  </div>

                  {/* Customs Information */}
                  <div className="pt-3 border-t border-[#e1e3e5] space-y-3">
                    <h4 className="text-xs font-semibold text-[#202223]">Customs information</h4>
                    <p className="text-[11px] text-[#6d7175]">
                      Printed on customs declarations for international orders.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <AdminFormField label="Country/Region of origin">
                        <AdminInput
                          value={countryOfOrigin}
                          onChange={(e) => setCountryOfOrigin(e.target.value)}
                          placeholder="e.g. United States, China"
                        />
                      </AdminFormField>
                      <AdminFormField label="HS (Harmonized System) code">
                        <AdminInput
                          value={hsCode}
                          onChange={(e) => setHsCode(e.target.value)}
                          placeholder="e.g. 6109.10"
                        />
                      </AdminFormField>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </AdminCard>

          {/* Card 6: Options & Variants Matrix */}
          <AdminCard
            title="Variants"
            subtitle="Add variants if this product comes in multiple options, like different sizes or colors."
          >
            <div className="space-y-6">
              {/* Option Matrix Toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasOptions}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setHasOptions(checked);
                    if (checked) {
                      updateVariantsFromOptions(options);
                    }
                  }}
                  className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-xs text-[#202223] font-semibold">
                  This product has options, like size or color
                </span>
              </label>

              {hasOptions && (
                <div className="space-y-6 pt-3 border-t border-[#e1e3e5]">
                  {/* Option Builders */}
                  <div className="space-y-4">
                    {options.map((option, optIdx) => (
                      <div
                        key={optIdx}
                        className="p-4 bg-[#fcfcfc] border border-[#e1e3e5] rounded-xl space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#202223]">
                            Option {optIdx + 1}
                          </span>
                          {options.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(optIdx)}
                              className="text-xs text-red-600 hover:text-red-700 font-medium"
                            >
                              Remove option
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <AdminFormField label="Option name">
                            <AdminInput
                              value={option.name}
                              onChange={(e) => {
                                const updated = [...options];
                                updated[optIdx].name = e.target.value;
                                setOptions(updated);
                                updateVariantsFromOptions(updated);
                              }}
                              placeholder="e.g. Size, Color, Material"
                            />
                          </AdminFormField>

                          <div className="sm:col-span-2 space-y-1.5">
                            <label className="block text-xs font-semibold text-[#202223]">
                              Option values
                            </label>
                            {/* Value tags */}
                            <div className="flex flex-wrap items-center gap-1.5 p-2 bg-white border border-[#c9cccf] rounded-lg min-h-[42px]">
                              {option.values.map((val) => (
                                <span
                                  key={val}
                                  className="inline-flex items-center gap-1 bg-[#edeef0] text-[#202223] text-xs font-medium px-2 py-1 rounded-md"
                                >
                                  {val}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOptionValue(optIdx, val)}
                                    className="hover:text-red-600"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </span>
                              ))}

                              <input
                                type="text"
                                placeholder={option.values.length === 0 ? 'Type value & press Enter...' : 'Add value...'}
                                value={newOptionValueInputs[optIdx] || ''}
                                onChange={(e) =>
                                  setNewOptionValueInputs({
                                    ...newOptionValueInputs,
                                    [optIdx]: e.target.value,
                                  })
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ',') {
                                    e.preventDefault();
                                    handleAddOptionValue(optIdx);
                                  }
                                }}
                                className="text-xs bg-transparent focus:outline-none flex-1 min-w-[100px] py-1"
                              />
                            </div>
                            <p className="text-[10px] text-[#6d7175]">
                              Press Enter or comma to add each value.
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}

                    {options.length < 3 && (
                      <AdminButton
                        size="sm"
                        variant="secondary"
                        icon={<Plus className="w-3.5 h-3.5" />}
                        onClick={handleAddOption}
                      >
                        Add another option
                      </AdminButton>
                    )}
                  </div>

                  {/* Generated Variants Table */}
                  {variants.length > 0 && (
                    <div className="space-y-3 pt-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-[#202223]">
                            Variants ({variants.length})
                          </h4>
                          {selectedVariantIndices.length > 0 && (
                            <span className="text-[11px] text-[#6d7175]">
                              {selectedVariantIndices.length} selected
                            </span>
                          )}
                        </div>

                        {/* Bulk variant editing action bar */}
                        {selectedVariantIndices.length > 0 && (
                          <div className="flex items-center gap-2 text-xs">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                placeholder="Set price"
                                value={bulkPriceValue}
                                onChange={(e) => setBulkPriceValue(e.target.value)}
                                className="w-20 px-2 py-1 text-xs border border-[#c9cccf] rounded"
                              />
                              <AdminButton size="sm" variant="secondary" onClick={handleApplyBulkPrice}>
                                Apply
                              </AdminButton>
                            </div>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                placeholder="Set qty"
                                value={bulkInventoryValue}
                                onChange={(e) => setBulkInventoryValue(e.target.value)}
                                className="w-20 px-2 py-1 text-xs border border-[#c9cccf] rounded"
                              />
                              <AdminButton size="sm" variant="secondary" onClick={handleApplyBulkInventory}>
                                Apply
                              </AdminButton>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="border border-[#e1e3e5] rounded-xl overflow-x-auto bg-white">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                            <tr>
                              <th className="py-2.5 px-3 w-8">
                                <input
                                  type="checkbox"
                                  checked={
                                    selectedVariantIndices.length === variants.length &&
                                    variants.length > 0
                                  }
                                  onChange={handleSelectAllVariants}
                                  className="w-3.5 h-3.5 rounded text-neutral-900"
                                />
                              </th>
                              <th className="py-2.5 px-3">Variant</th>
                              <th className="py-2.5 px-3 w-28">Price</th>
                              <th className="py-2.5 px-3 w-28">Compare At</th>
                              <th className="py-2.5 px-3 w-32">SKU</th>
                              <th className="py-2.5 px-3 w-24">Available</th>
                              <th className="py-2.5 px-3 w-16 text-center">Image</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e1e3e5]">
                            {variants.map((v, idx) => {
                              const isSelected = selectedVariantIndices.includes(idx);
                              return (
                                <tr
                                  key={v.id || v.title || idx}
                                  className={`hover:bg-[#f6f6f7]/60 transition-colors ${isSelected ? 'bg-neutral-50' : ''
                                    }`}
                                >
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleToggleVariantSelect(idx)}
                                      className="w-3.5 h-3.5 rounded text-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-[#202223]">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span>{v.title}</span>
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={v.price}
                                      onChange={(e) => {
                                        const updated = [...variants];
                                        updated[idx].price = parseFloat(e.target.value) || 0;
                                        setVariants(updated);
                                      }}
                                      className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="number"
                                      step="0.01"
                                      min="0"
                                      value={v.compareAtPrice ?? ''}
                                      onChange={(e) => {
                                        const updated = [...variants];
                                        updated[idx].compareAtPrice = e.target.value
                                          ? parseFloat(e.target.value)
                                          : null;
                                        setVariants(updated);
                                      }}
                                      placeholder="0.00"
                                      className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="text"
                                      value={v.sku || ''}
                                      onChange={(e) => {
                                        const updated = [...variants];
                                        updated[idx].sku = e.target.value;
                                        setVariants(updated);
                                      }}
                                      placeholder="SKU"
                                      className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <input
                                      type="number"
                                      min="0"
                                      value={v.inventoryQuantity}
                                      onChange={(e) => {
                                        const updated = [...variants];
                                        updated[idx].inventoryQuantity =
                                          parseInt(e.target.value, 10) || 0;
                                        setVariants(updated);
                                      }}
                                      className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    {v.image ? (
                                      <div className="w-7 h-7 relative rounded border overflow-hidden mx-auto">
                                        <Image
                                          src={v.image}
                                          alt=""
                                          fill
                                          className="object-cover"
                                        />
                                      </div>
                                    ) : images[0]?.url ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = [...variants];
                                          updated[idx].image = images[0].url;
                                          setVariants(updated);
                                        }}
                                        className="text-[10px] text-[#6d7175] hover:text-[#202223] underline"
                                      >
                                        +Img
                                      </button>
                                    ) : (
                                      <span className="text-[#8c9196]">—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </AdminCard>

          {/* Card 7: Search Engine Listing Preview (SEO) */}
          <AdminCard
            title="Search engine listing preview"
            subtitle="Add a title and description to see how this product might appear in a search engine listing."
          >
            <div className="space-y-4">
              {/* Google Snippet Live Preview */}
              <div className="p-4 bg-[#f8f9fa] border border-[#dadce0] rounded-xl font-sans">
                <p className="text-[11px] text-[#202124] truncate flex items-center gap-1">
                  <span>https://yourstore.com</span>
                  <span className="text-[#5f6368]">› products ›</span>
                  <span className="text-[#5f6368]">{handle || 'product-handle'}</span>
                </p>
                <h3 className="text-base text-[#1a0dab] hover:underline cursor-pointer truncate font-medium">
                  {seoTitle || title || 'Product Title'}
                </h3>
                <p className="text-xs text-[#4d5156] line-clamp-2 mt-0.5">
                  {seoDescription ||
                    description?.replace(/<[^>]*>?/gm, '').slice(0, 160) ||
                    'Add a meta description to let customers know what this product offers.'}
                </p>
              </div>

              <div className="space-y-4 pt-2">
                <AdminFormField label="Page title" optional>
                  <AdminInput
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'Product Title'}
                    maxLength={70}
                  />
                  <p className="text-[10px] text-[#6d7175] text-right">
                    {seoTitle.length} of 70 characters used
                  </p>
                </AdminFormField>

                <AdminFormField label="Meta description" optional>
                  <AdminTextarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Brief description for search results..."
                    maxLength={160}
                  />
                  <p className="text-[10px] text-[#6d7175] text-right">
                    {seoDescription.length} of 160 characters used
                  </p>
                </AdminFormField>

                <AdminFormField label="URL and handle" optional>
                  <div className="flex items-center">
                    <span className="bg-[#f6f6f7] border border-r-0 border-[#c9cccf] rounded-l-lg px-3 py-2 text-xs text-[#6d7175]">
                      /products/
                    </span>
                    <input
                      type="text"
                      value={handle}
                      onChange={(e) => setHandle(slugify(e.target.value))}
                      placeholder="product-handle"
                      className="w-full bg-white text-xs border border-[#c9cccf] rounded-r-lg py-2 px-3 focus:outline-none focus:border-neutral-900"
                    />
                  </div>
                  {isEditing && (
                    <p className="text-[10px] text-amber-700 mt-1">
                      Changing this URL handle will automatically create a 301 redirect from the previous handle.
                    </p>
                  )}
                </AdminFormField>
              </div>
            </div>
          </AdminCard>

          {/* Card 8: Metafields */}
          <AdminCard
            title="Metafields"
            subtitle="Add custom properties and metadata to this product."
            actions={
              <AdminButton
                size="sm"
                variant="secondary"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddMetafield}
              >
                Add metafield
              </AdminButton>
            }
          >
            {metafields.length === 0 ? (
              <p className="text-xs text-[#6d7175]">No custom metafields added.</p>
            ) : (
              <div className="space-y-3">
                {metafields.map((mf, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#fcfcfc] border border-[#e1e3e5] rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-2 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Key (e.g. care_instructions)"
                      value={mf.key}
                      onChange={(e) => {
                        const updated = [...metafields];
                        updated[idx].key = e.target.value;
                        setMetafields(updated);
                      }}
                      className="px-2 py-1 text-xs border border-[#c9cccf] rounded"
                    />
                    <input
                      type="text"
                      placeholder="Namespace"
                      value={mf.namespace}
                      onChange={(e) => {
                        const updated = [...metafields];
                        updated[idx].namespace = e.target.value;
                        setMetafields(updated);
                      }}
                      className="px-2 py-1 text-xs border border-[#c9cccf] rounded"
                    />
                    <input
                      type="text"
                      placeholder="Value"
                      value={mf.value}
                      onChange={(e) => {
                        const updated = [...metafields];
                        updated[idx].value = e.target.value;
                        setMetafields(updated);
                      }}
                      className="px-2 py-1 text-xs border border-[#c9cccf] rounded"
                    />
                    <div className="flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => handleRemoveMetafield(idx)}
                        className="text-xs text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>

        {/* Right Column: Sidebar Organization (1 span) */}
        <div className="space-y-6">
          {/* Card: Status & Publishing */}
          <AdminCard title="Status">
            <div className="space-y-4">
              <AdminFormField label="Product status">
                <AdminSelect
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="DRAFT">Draft</option>
                  <option value="ARCHIVED">Archived</option>
                </AdminSelect>
              </AdminFormField>

              <div className="pt-3 border-t border-[#e1e3e5] space-y-2">
                <h4 className="text-xs font-semibold text-[#202223]">Publishing</h4>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishedOnlineStore}
                    onChange={(e) => setPublishedOnlineStore(e.target.checked)}
                    className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                  />
                  <span className="text-xs text-[#202223] font-medium">Online Store</span>
                </label>
                <p className="text-[11px] text-[#6d7175] pl-6">
                  {publishedOnlineStore
                    ? 'Visible in online store product catalogs and search.'
                    : 'Hidden from customer storefront.'}
                </p>
              </div>
            </div>
          </AdminCard>

          {/* Card: Organization */}
          <AdminCard title="Product organization">
            <div className="space-y-4">
              {/* Category Hierarchy */}
              <AdminFormField label="Product category">
                <AdminSelect
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">No category</option>
                  {categories.map((cat: any) => (
                    <React.Fragment key={cat.id}>
                      <option value={cat.id} className="font-semibold">
                        {cat.name}
                      </option>
                      {cat.children?.map((sub: any) => (
                        <option key={sub.id} value={sub.id}>
                          &nbsp;&nbsp;↳ {sub.name}
                        </option>
                      ))}
                    </React.Fragment>
                  ))}
                </AdminSelect>
              </AdminFormField>

              {/* Product Type */}
              <AdminFormField label="Product type">
                <AdminInput
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  placeholder="e.g. Shirts, Shoes, Watches"
                />
              </AdminFormField>

              {/* Vendor */}
              <AdminFormField label="Vendor">
                <AdminInput
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="e.g. Nike, Apple, In-House"
                />
              </AdminFormField>

              {/* Collections Multi-Select */}
              <div className="space-y-1.5 pt-2 border-t border-[#e1e3e5]">
                <label className="block text-xs font-semibold text-[#202223]">
                  Collections
                </label>
                {collections.length === 0 ? (
                  <p className="text-[11px] text-[#6d7175]">No collections created yet.</p>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 border border-[#e1e3e5] rounded-lg p-2.5 bg-[#fcfcfc]">
                    {collections.map((col: any) => {
                      const isChecked = selectedCollections.includes(col.id);
                      return (
                        <label
                          key={col.id}
                          className="flex items-center gap-2 cursor-pointer text-xs text-[#202223] hover:text-neutral-900"
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedCollections([...selectedCollections, col.id]);
                              } else {
                                setSelectedCollections(
                                  selectedCollections.filter((id) => id !== col.id)
                                );
                              }
                            }}
                            className="w-3.5 h-3.5 rounded text-neutral-900 focus:ring-neutral-900"
                          />
                          <span>{col.title}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tags */}
              <div className="space-y-1.5 pt-2 border-t border-[#e1e3e5]">
                <label className="block text-xs font-semibold text-[#202223]">Tags</label>
                <div className="flex items-center gap-1.5">
                  <AdminInput
                    placeholder="Add tag and press Enter"
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                    className="text-xs"
                  />
                  <AdminButton size="sm" variant="secondary" onClick={handleAddTag}>
                    Add
                  </AdminButton>
                </div>
                {tags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 bg-[#edeef0] text-[#202223] text-xs px-2 py-0.5 rounded-full"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => handleRemoveTag(t)}
                          className="hover:text-red-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </AdminCard>

          {/* Card: Activity Timeline (Audit Trail) */}
          {isEditing && initialProduct?.activities && (
            <AdminCard title="Activity history">
              {initialProduct.activities.length === 0 ? (
                <p className="text-xs text-[#6d7175]">No activity logged yet.</p>
              ) : (
                <div className="space-y-3 max-h-60 overflow-y-auto">
                  {initialProduct.activities.map((act: any) => (
                    <div key={act.id} className="text-xs border-l-2 border-neutral-300 pl-3 py-1">
                      <p className="font-semibold text-[#202223]">{act.action}</p>
                      {act.description && (
                        <p className="text-[11px] text-[#6d7175]">{act.description}</p>
                      )}
                      <p className="text-[10px] text-[#8c9196] mt-0.5">
                        {act.actorName} • {new Date(act.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </AdminCard>
          )}
        </div>
      </div>
    </div>
  );
}
