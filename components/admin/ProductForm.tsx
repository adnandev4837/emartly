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
  AdminDropdown,
  AdminConfirmDialog,
  AdminModal,
  AdminPortal,
  useAdminToast,
  RichTextEditor,
} from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import {
  Save,
  Trash2,
  Copy,
  Package,
  DollarSign,
  Image as ImageIcon,
  Plus,
  PlusCircle,
  Minus,
  X,
  Upload,
  Link as LinkIcon,
  Check,
  Pencil,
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
  MoreHorizontal,
  Info,
  Search,
  Folder,
  Loader2,
  LayoutGrid,
  List as ListIcon,
  ArrowUpDown,
  GripVertical,
  HelpCircle,
  SlidersHorizontal,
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
  const buildAdminHref = useAdminHref();
  const isEditing = Boolean(initialProduct);

  // Core Details
  const [title, setTitle] = useState(initialProduct?.title || '');
  const [handle, setHandle] = useState(initialProduct?.handle || '');
  const [description, setDescription] = useState(initialProduct?.description || '');
  const [template, setTemplate] = useState(initialProduct?.template || 'default');
  const [vendor, setVendor] = useState(initialProduct?.vendor || '');
  const [availableVendors, setAvailableVendors] = useState<string[]>(() =>
    initialProduct?.vendor?.trim() ? [initialProduct.vendor.trim()] : []
  );
  const [vendorDropdownOpen, setVendorDropdownOpen] = useState(false);
  const [vendorMenuPos, setVendorMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const vendorInputRef = useRef<HTMLInputElement>(null);
  const vendorMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/admin/vendors')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.vendors && Array.isArray(data.vendors)) {
          setAvailableVendors((prev) => {
            const merged = new Set([...prev, ...data.vendors]);
            return Array.from(merged).sort((a, b) => a.localeCompare(b));
          });
        }
        if (data?.tags && Array.isArray(data.tags)) {
          setAvailableTags((prev) => {
            const merged = new Set([...prev, ...data.tags]);
            return Array.from(merged).sort((a, b) => a.localeCompare(b));
          });
        }
        if (data?.metafields && Array.isArray(data.metafields)) {
          setAvailableMetafields(data.metafields);
        }
      })
      .catch(() => { });
  }, []);

  const [availableMetafields, setAvailableMetafields] = useState<
    Array<{ key: string; type: string }>
  >([]);

  const [collectionsList, setCollectionsList] = useState<any[]>(() => collections || []);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [collectionSearch, setCollectionSearch] = useState('');
  const [creatingCollection, setCreatingCollection] = useState(false);
  const [collectionsMenuPos, setCollectionsMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const collectionsBoxRef = useRef<HTMLDivElement>(null);
  const collectionsMenuRef = useRef<HTMLDivElement>(null);

  const [availableTags, setAvailableTags] = useState<string[]>(() =>
    initialProduct?.tags
      ? initialProduct.tags.split(',').map((t: string) => t.trim()).filter(Boolean)
      : []
  );
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tagSearch, setTagSearch] = useState('');
  const [tagsMenuPos, setTagsMenuPos] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);
  const tagsBoxRef = useRef<HTMLDivElement>(null);
  const tagsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!collectionsOpen && !tagsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        collectionsOpen &&
        collectionsMenuRef.current &&
        !collectionsMenuRef.current.contains(target) &&
        collectionsBoxRef.current &&
        !collectionsBoxRef.current.contains(target)
      ) {
        setCollectionsOpen(false);
      }
      if (
        tagsOpen &&
        tagsMenuRef.current &&
        !tagsMenuRef.current.contains(target) &&
        tagsBoxRef.current &&
        !tagsBoxRef.current.contains(target)
      ) {
        setTagsOpen(false);
      }
    };
    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (
        (collectionsMenuRef.current && target && collectionsMenuRef.current.contains(target)) ||
        (tagsMenuRef.current && target && tagsMenuRef.current.contains(target))
      ) {
        return;
      }
      setCollectionsOpen(false);
      setTagsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [collectionsOpen, tagsOpen]);

  const handleCreateCollectionQuick = async (titleToCreate: string) => {
    const trimmed = titleToCreate.trim();
    if (!trimmed || creatingCollection) return;
    setCreatingCollection(true);
    try {
      const res = await fetch('/api/admin/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = await res.json();
      if (res.ok && data?.collection) {
        setCollectionsList((prev) => [...prev, data.collection]);
        setSelectedCollections((prev) =>
          prev.includes(data.collection.id) ? prev : [...prev, data.collection.id]
        );
        setCollectionSearch('');
      } else {
        showToast(data?.error || 'Failed to create collection', 'error');
      }
    } catch {
      showToast('Failed to create collection', 'error');
    } finally {
      setCreatingCollection(false);
    }
  };

  useEffect(() => {
    if (!vendorDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        vendorMenuRef.current &&
        !vendorMenuRef.current.contains(target) &&
        vendorInputRef.current &&
        !vendorInputRef.current.parentElement?.contains(target)
      ) {
        setVendorDropdownOpen(false);
      }
    };
    const handleScroll = (e: Event) => {
      const target = e.target as Node | null;
      if (vendorMenuRef.current && target && vendorMenuRef.current.contains(target)) {
        return;
      }
      setVendorDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [vendorDropdownOpen]);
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
  const [showMediaUrlInput, setShowMediaUrlInput] = useState(false);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [isMediaDragging, setIsMediaDragging] = useState(false);
  const [draggedMediaIdx, setDraggedMediaIdx] = useState<number | null>(null);
  const [dragOverMediaIdx, setDragOverMediaIdx] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Select Existing Media Modal state
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [mediaLibraryLoading, setMediaLibraryLoading] = useState(false);
  const [mediaLibraryItems, setMediaLibraryItems] = useState<any[]>([]);
  const [mediaLibraryFolders, setMediaLibraryFolders] = useState<any[]>([]);
  const [mediaLibraryFolderId, setMediaLibraryFolderId] = useState<string>('ALL');
  const [mediaLibrarySearch, setMediaLibrarySearch] = useState('');
  const [mediaLibrarySort, setMediaLibrarySort] = useState<'newest' | 'oldest' | 'name_asc' | 'name_desc'>('newest');
  const [mediaLibraryView, setMediaLibraryView] = useState<'grid' | 'list'>('grid');
  const [mediaLibraryUploading, setMediaLibraryUploading] = useState(false);
  const mediaLibraryFileRef = useRef<HTMLInputElement>(null);
  const [selectedLibraryUrls, setSelectedLibraryUrls] = useState<string[]>([]);

  const handleMediaLibraryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setMediaLibraryUploading(true);
    try {
      const uploadedItems: any[] = [];
      const targetFolderId =
        mediaLibraryFolderId !== 'ALL' && mediaLibraryFolderId !== 'UNFILED'
          ? mediaLibraryFolderId
          : '';

      for (let i = 0; i < files.length; i++) {
        const formData = new FormData();
        formData.append('file', files[i]);
        if (targetFolderId) {
          formData.append('folderId', targetFolderId);
        }
        const res = await fetch('/api/admin/media', {
          method: 'POST',
          body: formData,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Failed to upload ${files[i].name}`);
        }
        const data = await res.json();
        if (data.success && data.media) {
          uploadedItems.unshift(data.media);
        }
      }

      if (uploadedItems.length > 0) {
        setMediaLibraryItems((prev) => [...uploadedItems, ...prev]);
        setSelectedLibraryUrls((prev) =>
          metafieldMediaTargetIdx !== null
            ? [uploadedItems[0].fileUrl]
            : [
              ...prev,
              ...uploadedItems.map((m) => m.fileUrl).filter((u) => !prev.includes(u)),
            ]
        );
        showToast(
          uploadedItems.length === 1
            ? '1 image uploaded'
            : `${uploadedItems.length} images uploaded`,
          'success'
        );
      }
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setMediaLibraryUploading(false);
      if (mediaLibraryFileRef.current) {
        mediaLibraryFileRef.current.value = '';
      }
    }
  };

  const [metafieldMediaTargetIdx, setMetafieldMediaTargetIdx] = useState<number | null>(null);
  const [metafieldUploadingIdx, setMetafieldUploadingIdx] = useState<number | null>(null);
  const metafieldFileRef = useRef<HTMLInputElement>(null);
  const metafieldUploadTargetRef = useRef<number | null>(null);

  const handleMetafieldImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = metafieldUploadTargetRef.current;
    if (!file || targetIdx === null) return;
    setMetafieldUploadingIdx(targetIdx);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/admin/media', { method: 'POST', body: formData });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Upload failed for "${file.name}"`);
      }
      const data = await res.json();
      const uploadedUrl = data.media?.fileUrl;
      if (uploadedUrl) {
        setMetafields((prev) =>
          prev.map((m, i) => (i === targetIdx ? { ...m, value: uploadedUrl } : m))
        );
        clearMetafieldError(targetIdx, 'value');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to upload image', 'error');
    } finally {
      setMetafieldUploadingIdx(null);
      metafieldUploadTargetRef.current = null;
      if (metafieldFileRef.current) metafieldFileRef.current.value = '';
    }
  };

  const openMediaLibraryModal = async (targetMetafieldIdx?: number) => {
    const isMetafieldPick = typeof targetMetafieldIdx === 'number';
    setMetafieldMediaTargetIdx(isMetafieldPick ? targetMetafieldIdx : null);
    setMediaLibraryOpen(true);
    setSelectedLibraryUrls(
      isMetafieldPick && metafields[targetMetafieldIdx]?.value
        ? [metafields[targetMetafieldIdx].value]
        : []
    );
    setMediaLibrarySearch('');
    setMediaLibraryFolderId('ALL');
    setMediaLibraryLoading(true);
    try {
      const [mediaRes, foldersRes] = await Promise.all([
        fetch('/api/admin/media'),
        fetch('/api/admin/media/folders'),
      ]);
      if (mediaRes.ok) {
        const items = await mediaRes.json();
        setMediaLibraryItems(Array.isArray(items) ? items : []);
      }
      if (foldersRes.ok) {
        const flds = await foldersRes.json();
        setMediaLibraryFolders(Array.isArray(flds) ? flds : []);
      }
    } catch {
      showToast('Failed to load media library', 'error');
    } finally {
      setMediaLibraryLoading(false);
    }
  };

  const handleConfirmMediaSelection = () => {
    if (selectedLibraryUrls.length === 0) {
      setMetafieldMediaTargetIdx(null);
      setMediaLibraryOpen(false);
      return;
    }
    if (metafieldMediaTargetIdx !== null) {
      const pickedUrl = selectedLibraryUrls[0];
      setMetafields((prev) =>
        prev.map((m, i) => (i === metafieldMediaTargetIdx ? { ...m, value: pickedUrl } : m))
      );
      clearMetafieldError(metafieldMediaTargetIdx, 'value');
      setMetafieldMediaTargetIdx(null);
      setMediaLibraryOpen(false);
      return;
    }
    const existingUrls = new Set(images.map((img) => img.url));
    const added: ProductImageInput[] = [];
    selectedLibraryUrls.forEach((url) => {
      if (!existingUrls.has(url)) {
        const found = mediaLibraryItems.find((m) => m.fileUrl === url);
        added.push({
          url,
          altText: found?.altText || found?.fileName || title || 'Product image',
          position: images.length + added.length + 1,
        });
      }
    });
    if (added.length > 0) {
      const nextImages = [...images, ...added];
      setImages(nextImages);
      if (!featuredImage) {
        setFeaturedImage(added[0].url);
      }
      showToast(
        added.length === 1 ? 'Added 1 image' : `Added ${added.length} images`,
        'success'
      );
    }
    setMediaLibraryOpen(false);
  };

  // Single-variant base fields (if no options)
  const firstVariant = initialProduct?.variants?.[0];
  const [basePrice, setBasePrice] = useState<number | string>(firstVariant?.price ?? '');
  const [baseCompareAtPrice, setBaseCompareAtPrice] = useState<number | string>(
    firstVariant?.compareAtPrice ?? ''
  );
  const [baseCostPerItem, setBaseCostPerItem] = useState<number | string>(
    firstVariant?.costPerItem ?? ''
  );
  const [taxable, setTaxable] = useState<boolean>(
    firstVariant?.taxable ?? initialProduct?.taxable ?? true
  );
  const [priceTooltip, setPriceTooltip] = useState<{
    text: string;
    top: number;
    left: number;
    below: boolean;
  } | null>(null);

  // Inventory base
  const [sku, setSku] = useState<string>(firstVariant?.sku || '');
  const [barcode, setBarcode] = useState<string>(firstVariant?.barcode || '');
  const [inventoryQuantity, setInventoryQuantity] = useState<number | string>(
    firstVariant?.inventoryQuantity ?? ''
  );
  const [trackInventory, setTrackInventory] = useState<boolean>(
    firstVariant?.trackInventory ?? true
  );
  const [continueSellingOutOfStock, setContinueSellingOutOfStock] = useState<boolean>(
    firstVariant?.continueSellingOutOfStock ?? false
  );
  const [locations, setLocations] = useState<Array<{ id: string; name: string; isDefault: boolean }>>([]);
  const [locationQuantities, setLocationQuantities] = useState<Record<string, number | string>>({});

  useEffect(() => {
    let active = true;
    fetch('/api/admin/locations')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!active || !Array.isArray(data)) return;
        const activeLocs = data.filter((l: any) => l.isActive);
        setLocations(activeLocs);
        const existingLevels: any[] = firstVariant?.inventoryLevels || [];
        const nextMap: Record<string, number | string> = {};
        if (existingLevels.length > 0) {
          for (const loc of activeLocs) {
            const match = existingLevels.find((lv) => lv.locationId === loc.id);
            nextMap[loc.id] = match ? Number(match.available || 0) : 0;
          }
        } else if (activeLocs.length > 0) {
          const def = activeLocs.find((l: any) => l.isDefault) || activeLocs[0];
          for (const loc of activeLocs) {
            nextMap[loc.id] =
              loc.id === def.id && firstVariant?.inventoryQuantity != null
                ? Number(firstVariant.inventoryQuantity)
                : initialProduct
                  ? 0
                  : '';
          }
        }
        setLocationQuantities(nextMap);
      })
      .catch(() => { });
    return () => {
      active = false;
    };
  }, []);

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
        status: v.status || 'ACTIVE',
        option1: v.option1,
        option2: v.option2,
        option3: v.option3,
        locationInventory: Array.isArray(v.inventoryLevels)
          ? v.inventoryLevels.map((lvl: any) => ({
            locationId: lvl.locationId,
            available: Number(lvl.available) || 0,
          }))
          : undefined,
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
  const [bulkLocationId, setBulkLocationId] = useState<string>('');
  const [tableLocationId, setTableLocationId] = useState<string>('');
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [bulkMenuPos, setBulkMenuPos] = useState<{ top: number; right: number } | null>(null);
  const bulkMenuRef = useRef<HTMLDivElement>(null);
  const bulkButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!bulkMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        bulkMenuRef.current &&
        !bulkMenuRef.current.contains(target) &&
        bulkButtonRef.current &&
        !bulkButtonRef.current.contains(target)
      ) {
        setBulkMenuOpen(false);
      }
    };
    const handleScroll = () => setBulkMenuOpen(false);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [bulkMenuOpen]);

  // SEO
  const [seoTitle, setSeoTitle] = useState(initialProduct?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialProduct?.seoDescription || '');

  // Metafields (excluding internal product_data namespace)
  const rawMetafields: any[] = initialProduct?.metafields || [];
  const getProductDataMeta = (key: string, fallback = '') =>
    rawMetafields.find((m) => m.namespace === 'product_data' && m.key === key)?.value || fallback;

  const initialProductDataType = (getProductDataMeta(
    'type',
    initialProduct?.options && initialProduct.options.length > 0
      ? 'variable'
      : initialProduct?.isPhysical === false
        ? 'digital'
        : 'simple'
  ) || 'simple') as 'simple' | 'variable' | 'subscription' | 'external' | 'digital';

  const [productDataType, setProductDataType] = useState<
    'simple' | 'variable' | 'subscription' | 'external' | 'digital'
  >(initialProductDataType);
  const [productDataTab, setProductDataTab] = useState<
    'general' | 'inventory' | 'shipping' | 'variations'
  >(initialProductDataType === 'variable' ? 'variations' : 'general');
  const [subInterval, setSubInterval] = useState(getProductDataMeta('subInterval', 'month'));
  const [subTrialDays, setSubTrialDays] = useState(getProductDataMeta('subTrialDays', '0'));
  const [subSignUpFee, setSubSignUpFee] = useState(getProductDataMeta('subSignUpFee', ''));
  const [externalUrl, setExternalUrl] = useState(getProductDataMeta('externalUrl', ''));
  const [externalButtonText, setExternalButtonText] = useState(
    getProductDataMeta('externalButtonText', 'Buy product')
  );
  const [digitalFileUrl, setDigitalFileUrl] = useState(getProductDataMeta('digitalFileUrl', ''));
  const [digitalDownloadLimit, setDigitalDownloadLimit] = useState(
    getProductDataMeta('digitalDownloadLimit', '')
  );

  const [metafields, setMetafields] = useState<ProductMetafieldInput[]>(
    rawMetafields
      .filter((m: any) => m.namespace !== 'product_data')
      .map((m: any) => ({
        id: m.id,
        namespace: m.namespace,
        key: m.key,
        value: m.value,
        type: m.type,
      }))
  );

  // UI state
  const [saving, setSaving] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingVariantIdx, setEditingVariantIdx] = useState<number | null>(null);
  const [variantDraft, setVariantDraft] = useState<ProductVariantInput | null>(null);
  const [variantImageUploading, setVariantImageUploading] = useState(false);
  const variantImageInputRef = useRef<HTMLInputElement>(null);

  const handleVariantImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVariantImageUploading(true);
    try {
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
        setVariantDraft((prev) => (prev ? { ...prev, image: uploadedUrl } : prev));
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload variant image');
    } finally {
      setVariantImageUploading(false);
      if (variantImageInputRef.current) {
        variantImageInputRef.current.value = '';
      }
    }
  };

  const openVariantModal = (idx: number) => {
    const v = variants[idx];
    if (!v) return;
    setEditingVariantIdx(idx);
    const defaultLocId = locations.find((l) => l.isDefault)?.id || locations[0]?.id;
    const mappedLocationInventory =
      locations.length > 0
        ? locations.map((loc) => {
          const existing = v.locationInventory?.find((li) => li.locationId === loc.id);
          if (existing !== undefined) {
            return { locationId: loc.id, available: Number(existing.available) || 0 };
          }
          return {
            locationId: loc.id,
            available: loc.id === defaultLocId ? Number(v.inventoryQuantity) || 0 : 0,
          };
        })
        : v.locationInventory;
    setVariantDraft({
      ...v,
      status: v.status || 'ACTIVE',
      taxable: v.taxable ?? true,
      trackInventory: v.trackInventory ?? true,
      continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
      requiresShipping: v.requiresShipping ?? true,
      weightUnit: v.weightUnit || 'kg',
      locationInventory: mappedLocationInventory,
    });
  };

  const renderToggle = (checked: boolean, onChange: (next: boolean) => void, label: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 cursor-pointer select-none"
    >
      <span
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors"
        style={{
          backgroundColor: checked ? 'var(--brand-primary, #1a1a1a)' : '#d2d5d8',
        }}
      >
        <span
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${checked ? 'translate-x-4' : 'translate-x-0'
            }`}
        />
      </span>
      <span className="text-xs font-medium text-[#202223]">{label}</span>
    </button>
  );
  const [duplicateDialogOpen, setDuplicateDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    handle?: string;
    media?: string;
    price?: string;
    externalUrl?: string;
    metafields?: Record<number, { key?: string; value?: string }>;
  }>({});

  const clearMetafieldError = (idx: number, field: 'key' | 'value') => {
    setFieldErrors((prev) => {
      if (!prev.metafields?.[idx]?.[field]) return prev;
      const nextMf = { ...prev.metafields };
      const row = { ...nextMf[idx] };
      delete row[field];
      if (!row.key && !row.value) {
        delete nextMf[idx];
      } else {
        nextMf[idx] = row;
      }
      return {
        ...prev,
        metafields: Object.keys(nextMf).length > 0 ? nextMf : undefined,
      };
    });
  };
  const [handleEditing, setHandleEditing] = useState(false);
  const [handleTouched, setHandleTouched] = useState(Boolean(initialProduct?.handle));

  useEffect(() => {
    if (images.length > 0 && fieldErrors.media) {
      setFieldErrors((prev) => ({ ...prev, media: undefined }));
    }
  }, [images.length, fieldErrors.media]);
  const { showToast } = useAdminToast();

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
        template,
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
        productDataType,
        subInterval,
        subTrialDays,
        subSignUpFee,
        externalUrl,
        externalButtonText,
        digitalFileUrl,
        digitalDownloadLimit,
      }),
    [
      title,
      handle,
      description,
      vendor,
      productType,
      tags,
      status,
      template,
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
      productDataType,
      subInterval,
      subTrialDays,
      subSignUpFee,
      externalUrl,
      externalButtonText,
      digitalFileUrl,
      digitalDownloadLimit,
    ]
  );
  const [savedSignature, setSavedSignature] = useState<string>(() => currentSignature);
  const isDirty = currentSignature !== savedSignature;

  // Auto-generate handle from title on create unless manually edited
  useEffect(() => {
    if (!isEditing && !handleTouched) {
      setHandle(title ? slugify(title) : '');
    }
  }, [title, isEditing, handleTouched]);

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
        defaultPrice: Math.max(0, Number(basePrice) || 0),
        defaultCompareAtPrice: baseCompareAtPrice ? Number(baseCompareAtPrice) : null,
        defaultCostPerItem: baseCostPerItem ? Number(baseCostPerItem) : null,
        defaultInventory: Math.max(0, Number(inventoryQuantity) || 0),
        skuPrefix: sku || slugify(title).toUpperCase() || 'PROD',
      }
    );

    setVariants(generated);
  };

  // Calculations for Single Variant Profit & Margin
  const profit = useMemo(() => {
    const priceNum = Number(basePrice) || 0;
    const cost = Number(baseCostPerItem) || 0;
    return priceNum - cost;
  }, [basePrice, baseCostPerItem]);

  const margin = useMemo(() => {
    const priceNum = Number(basePrice) || 0;
    if (priceNum <= 0) return 0;
    return Math.round((profit / priceNum) * 100);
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
    const defaults = ['Size', 'Color', 'Material', 'Style'];
    const nextName = defaults[options.length] || `Variant ${options.length + 1}`;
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
    const errors: {
      title?: string;
      handle?: string;
      media?: string;
      price?: string;
      externalUrl?: string;
      metafields?: Record<number, { key?: string; value?: string }>;
    } = {};
    if (!title.trim()) {
      errors.title = 'Product title is required';
    } else if (title.trim().length > 255) {
      errors.title = 'Product title must be 255 characters or fewer';
    }
    if (!handle.trim()) {
      errors.handle = 'URL handle is required';
    }
    if (images.length === 0) {
      errors.media = 'At least one product image is required';
    }
    if (!hasOptions && (Number.isNaN(Number(basePrice)) || Number(basePrice) < 0)) {
      errors.price = 'Price must be 0 or greater';
    }
    if (productDataType === 'external' && !externalUrl.trim()) {
      errors.externalUrl = 'Product URL is required';
    }
    const mfErrors: Record<number, { key?: string; value?: string }> = {};
    metafields.forEach((mf, idx) => {
      const rowErr: { key?: string; value?: string } = {};
      if (!mf.key.trim()) rowErr.key = 'Metafield key is required';
      if (!mf.value.trim()) rowErr.value = 'Value is required';
      if (rowErr.key || rowErr.value) mfErrors[idx] = rowErr;
    });
    if (Object.keys(mfErrors).length > 0) {
      errors.metafields = mfErrors;
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      showToast('Please fix the highlighted fields', 'error');
      return;
    }

    setSaving(true);
    setErrorMessage('');
    setFieldErrors({});

    try {
      const payload: ProductCreateInput = {
        title: title.trim(),
        handle: handle.trim() || undefined,
        description: description || null,
        vendor: vendor.trim() || null,
        productType: productType.trim() || null,
        tags: tags.join(', ') || null,
        status,
        publishedOnlineStore: status === 'ACTIVE',
        template: template || 'default',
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
        metafields: [
          ...metafields.filter((m) => m.key.trim() && m.value.trim()),
          { namespace: 'product_data', key: 'type', value: productDataType, type: 'single_line_text_field' },
          ...(productDataType === 'subscription'
            ? [
              { namespace: 'product_data', key: 'subInterval', value: subInterval, type: 'single_line_text_field' },
              ...(subTrialDays ? [{ namespace: 'product_data', key: 'subTrialDays', value: subTrialDays, type: 'single_line_text_field' }] : []),
              ...(subSignUpFee ? [{ namespace: 'product_data', key: 'subSignUpFee', value: subSignUpFee, type: 'single_line_text_field' }] : []),
            ]
            : []),
          ...(productDataType === 'external'
            ? [
              ...(externalUrl.trim() ? [{ namespace: 'product_data', key: 'externalUrl', value: externalUrl.trim(), type: 'single_line_text_field' }] : []),
              ...(externalButtonText.trim() ? [{ namespace: 'product_data', key: 'externalButtonText', value: externalButtonText.trim(), type: 'single_line_text_field' }] : []),
            ]
            : []),
          ...(productDataType === 'digital'
            ? [
              ...(digitalFileUrl.trim() ? [{ namespace: 'product_data', key: 'digitalFileUrl', value: digitalFileUrl.trim(), type: 'single_line_text_field' }] : []),
              ...(digitalDownloadLimit ? [{ namespace: 'product_data', key: 'digitalDownloadLimit', value: digitalDownloadLimit, type: 'single_line_text_field' }] : []),
            ]
            : []),
        ],
      };

      if (hasOptions && variants.length > 0) {
        payload.options = options.filter(
          (opt) => opt.name.trim() && opt.values && opt.values.length > 0
        );
        payload.variants = variants.map((v) => ({
          ...v,
          price: Math.max(0, Number(v.price) || 0),
          compareAtPrice:
            v.compareAtPrice !== null &&
            v.compareAtPrice !== undefined &&
            String(v.compareAtPrice) !== ''
              ? Number(v.compareAtPrice)
              : null,
          costPerItem:
            v.costPerItem !== null &&
            v.costPerItem !== undefined &&
            String(v.costPerItem) !== ''
              ? Number(v.costPerItem)
              : null,
          inventoryQuantity: Math.max(0, Number(v.inventoryQuantity) || 0),
          weight:
            v.weight !== null && v.weight !== undefined && String(v.weight) !== ''
              ? Number(v.weight)
              : null,
          locationInventory: v.locationInventory?.map((li) => ({
            locationId: li.locationId,
            available: Math.max(0, Number(li.available) || 0),
          })),
        }));
      } else {
        // Single default variant
        payload.options = [];
        payload.price = Math.max(0, Number(basePrice) || 0);
        payload.compareAtPrice = baseCompareAtPrice ? Number(baseCompareAtPrice) : null;
        payload.costPerItem = baseCostPerItem ? Number(baseCostPerItem) : null;
        payload.sku = sku.trim() || null;
        payload.barcode = barcode.trim() || null;
        payload.inventoryQuantity = Math.max(0, Number(inventoryQuantity) || 0);
        if (locations.length > 0) {
          payload.locationInventory = locations.map((loc) => ({
            locationId: loc.id,
            available: Math.max(0, Number(locationQuantities[loc.id]) || 0),
          }));
        }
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
      showToast('Changes saved', 'success');

      if (!isEditing && result.product?.id) {
        router.push(buildAdminHref(`/admin/products/${result.product.id}`));
      } else {
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error saving product');
      showToast(err.message || 'Error saving product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!initialProduct?.id) return;
    setDuplicating(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}/duplicate`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to duplicate');
      const data = await res.json();
      setDuplicateDialogOpen(false);
      router.push(buildAdminHref(`/admin/products/${data.product.id}`));
    } catch (err: any) {
      setErrorMessage(err.message || 'Duplicate failed');
      setDuplicateDialogOpen(false);
    } finally {
      setDuplicating(false);
    }
  };

  const handleDelete = async () => {
    if (!initialProduct?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete');
      setDeleteDialogOpen(false);
      router.push(buildAdminHref('/admin/products'));
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Delete failed');
      setDeleteDialogOpen(false);
      setDeleting(false);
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

      {/* Header */}
      <AdminPageHeader
        title={isEditing ? title || 'Untitled product' : 'Add product'}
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
              {status === 'ACTIVE' ? 'Active' : status === 'DRAFT' ? 'Draft' : 'Archived'}
            </AdminBadge>
          ) : undefined
        }
        secondaryActions={
          isEditing ? (
            <div className="flex items-center gap-2">
              {status === 'ACTIVE' && handle && (
                <Link
                  href={`/products/${handle}`}
                  target="_blank"
                  className="inline-flex items-center px-3 py-1.5 bg-[#e3e3e3]/80 hover:bg-[#d4d4d8] text-[#202223] rounded-lg text-xs font-medium transition-colors"
                >
                  Preview
                </Link>
              )}
              <AdminDropdown
                align="right"
                width="w-48"
                trigger={(isOpen) => (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e3e3e3]/80 hover:bg-[#d4d4d8] text-[#202223] rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    <span>More actions</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#4a4a4a] transition-transform duration-150 ${isOpen ? 'rotate-180' : ''
                        }`}
                    />
                  </button>
                )}
                items={[
                  {
                    label: 'Duplicate product',
                    icon: <Copy className="w-3.5 h-3.5" />,
                    onClick: () => setDuplicateDialogOpen(true),
                  },
                  { label: '', divider: true },
                  {
                    label: 'Delete product',
                    icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                    destructive: true,
                    onClick: () => setDeleteDialogOpen(true),
                  },
                ]}
              />
            </div>
          ) : undefined
        }
      />

      {errorMessage && (
        <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-4 py-3 rounded-xl text-xs font-medium">
          {errorMessage}
        </div>
      )}

      {/* Two-Column Form Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Main Product Content */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card 1: Title, Description, Media & Category (Shopify unified first card) */}
          <AdminCard>
            <div className="space-y-5">
              {/* Title */}
              <AdminFormField
                label="Title"
                required
                action={
                  <span className="text-[11px] text-[#6d7175] tabular-nums">
                    {title.length}/255
                  </span>
                }
                error={fieldErrors.title}
              >
                <AdminInput
                  value={title}
                  maxLength={255}
                  error={Boolean(fieldErrors.title)}
                  onChange={(e) => {
                    setTitle(e.target.value.slice(0, 255));
                    if (fieldErrors.title) {
                      setFieldErrors((prev) => ({ ...prev, title: undefined }));
                    }
                  }}
                  placeholder="Short sleeve t-shirt"
                  required
                />
              </AdminFormField>

              {/* URL Handle (Permalink preview + edit) */}
              <AdminFormField label="URL handle" required error={fieldErrors.handle}>
                {!handleEditing && !fieldErrors.handle ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#fafbfb] border border-[#e1e3e5]">
                    <div className="text-xs text-[#6d7175] truncate">
                      <span>/products/</span>
                      <span className="font-medium text-[#202223]">
                        {handle || 'product-handle'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHandleEditing(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#005bd3] hover:underline cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center flex-1">
                        <span className="bg-[#f6f6f7] border border-r-0 border-[#c9cccf] rounded-l-lg px-3 py-2 text-xs text-[#6d7175]">
                          /products/
                        </span>
                        <input
                          type="text"
                          value={handle}
                          onChange={(e) => {
                            setHandleTouched(true);
                            const next = slugify(e.target.value);
                            setHandle(next);
                            if (next && fieldErrors.handle) {
                              setFieldErrors((prev) => ({ ...prev, handle: undefined }));
                            }
                          }}
                          placeholder="product-handle"
                          required
                          className={`w-full bg-white text-xs border rounded-r-lg py-2 px-3 focus:outline-none ${fieldErrors.handle
                            ? 'border-red-500 focus:border-red-500'
                            : 'border-[#c9cccf] focus:border-neutral-900'
                            }`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setHandleEditing(false)}
                        className="px-3 py-2 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#202223] cursor-pointer shrink-0"
                      >
                        Done
                      </button>
                    </div>
                    {isEditing && (
                      <p className="text-[11px] text-amber-700">
                        Changing this URL handle will automatically create a 301 redirect from the previous handle.
                      </p>
                    )}
                  </div>
                )}
              </AdminFormField>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#202223]">
                  Description
                </label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Give your product a detailed description that covers materials, fit, care instructions, and dimensions..."
                />
              </div>

              {/* Media */}
              <div
                className="space-y-2"
                onDragOver={(e) => {
                  if (draggedMediaIdx !== null) return;
                  e.preventDefault();
                  setIsMediaDragging(true);
                }}
                onDragLeave={() => setIsMediaDragging(false)}
                onDrop={(e) => {
                  if (draggedMediaIdx !== null) return;
                  e.preventDefault();
                  setIsMediaDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    processFiles(e.dataTransfer.files);
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#202223]">
                    Media
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/gif"
                  multiple
                  className="hidden"
                />

                {images.length === 0 ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border border-dashed rounded-xl py-8 px-4 text-center cursor-pointer transition-all ${fieldErrors.media
                      ? 'border-red-500 bg-red-50/10'
                      : isMediaDragging
                        ? 'border-[#1a1a1a] bg-[#f6f6f7]'
                        : 'border-[#c9cccf] hover:border-[#8c9196] bg-white'
                      }`}
                  >
                    <div className="flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        disabled={isUploadingMedia}
                        className="px-3.5 py-1.5 rounded-lg bg-[#f1f2f4] hover:bg-[#e4e5e7] text-[#202223] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingMedia ? 'Uploading...' : 'Upload new'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openMediaLibraryModal();
                        }}
                        className="text-xs font-medium text-[#202223] hover:underline cursor-pointer"
                      >
                        Select existing
                      </button>
                    </div>
                    <p className="text-[11px] text-[#6d7175] mt-2.5">
                      Accepts images, videos, or 3D models
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {images.map((img, idx) => {
                      const isFeatured = featuredImage === img.url || (idx === 0 && !featuredImage);
                      const isDraggingThis = draggedMediaIdx === idx;
                      const isDragTarget = dragOverMediaIdx === idx && draggedMediaIdx !== null && draggedMediaIdx !== idx;
                      return (
                        <div
                          key={img.url + idx}
                          draggable
                          onDragStart={(e) => {
                            setDraggedMediaIdx(idx);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragOver={(e) => {
                            if (draggedMediaIdx === null) return;
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'move';
                            if (dragOverMediaIdx !== idx) {
                              setDragOverMediaIdx(idx);
                            }
                          }}
                          onDrop={(e) => {
                            if (draggedMediaIdx === null) return;
                            e.preventDefault();
                            e.stopPropagation();
                            if (draggedMediaIdx !== idx) {
                              handleMoveImage(draggedMediaIdx, idx);
                            }
                            setDraggedMediaIdx(null);
                            setDragOverMediaIdx(null);
                          }}
                          onDragEnd={() => {
                            setDraggedMediaIdx(null);
                            setDragOverMediaIdx(null);
                          }}
                          className={`group relative rounded-xl border overflow-hidden bg-white aspect-square flex flex-col items-center justify-center transition-all cursor-grab active:cursor-grabbing ${isDraggingThis
                            ? 'opacity-40 scale-95 border-[#1a1a1a]'
                            : isDragTarget
                              ? 'border-[#1a1a1a] ring-2 ring-[#1a1a1a]/30'
                              : isFeatured
                                ? 'border-neutral-900 ring-2 ring-neutral-900/10'
                                : 'border-[#e1e3e5]'
                            }`}
                        >
                          <Image
                            src={img.url}
                            alt={img.altText || 'Product image'}
                            fill
                            sizes="(max-width: 640px) 50vw, 25vw"
                            className="object-cover pointer-events-none"
                          />

                          {/* Badges & Actions Overlay */}
                          <div className="absolute inset-0 bg-neutral-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2">
                            <div className="flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => handleSetFeaturedImage(img.url)}
                                className={`p-1 rounded-md text-xs transition-colors cursor-pointer ${isFeatured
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
                                className="p-1 rounded-md bg-white/80 hover:bg-red-600 hover:text-white text-neutral-700 transition-colors cursor-pointer"
                                title="Delete image"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between">
                              <span
                                className="p-1 rounded-md bg-white/85 text-neutral-700 inline-flex items-center justify-center cursor-grab active:cursor-grabbing"
                                title="Drag to reorder"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-[10px] text-white bg-black/60 px-1.5 py-0.5 rounded">
                                #{idx + 1}
                              </span>
                            </div>
                          </div>

                          {isFeatured && (
                            <div className="absolute top-1.5 left-1.5 bg-neutral-900 text-white text-[10px] font-bold px-1.5 py-0.5 rounded shadow">
                              Featured
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Add more media tile (+) opening Select from media modal */}
                    <button
                      type="button"
                      onClick={() => openMediaLibraryModal()}
                      title="Add media"
                      aria-label="Add media"
                      className="aspect-square rounded-xl border border-dashed border-[#c9cccf] hover:border-[#8c9196] bg-[#fafbfb] hover:bg-[#f1f2f4] flex items-center justify-center text-[#4a4a4a] transition-colors cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {showMediaUrlInput && (
                  <div className="flex items-center gap-2 pt-1">
                    <AdminInput
                      placeholder="Enter image URL (https://...)"
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      className="text-xs"
                    />
                    <AdminButton
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        handleAddImageFromUrl();
                        setShowMediaUrlInput(false);
                      }}
                    >
                      Add
                    </AdminButton>
                  </div>
                )}

                {fieldErrors.media && (
                  <p className="text-[11px] font-medium text-red-600 !mt-1.5 flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                    <span>{fieldErrors.media}</span>
                  </p>
                )}
              </div>
            </div>
          </AdminCard>

          {/* Unified Product Data Card (WordPress / WooCommerce style) */}
          <AdminCard padding="none">
            {/* Top Bar: Product type + Type Dropdown */}
            <div className="px-5 py-3.5 border-b border-[#e1e3e5] flex flex-wrap items-center justify-between gap-3 bg-white">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold text-[#202223]">Product type</h2>
                <button
                  type="button"
                  aria-label="Product type info"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const descriptions: Record<string, string> = {
                      simple:
                        'Standard single-price product with optional inventory and shipping.',
                      variable:
                        'Product with multiple options (e.g. Size, Color), each with its own price and stock.',
                      subscription:
                        'Recurring billing product with configurable interval, trial, and sign-up fee.',
                      external:
                        'Affiliate or external product that redirects customers to a partner URL.',
                      digital:
                        'Downloadable digital product with file URL and download limit (no shipping).',
                    };
                    const below = rect.top < 70;
                    setPriceTooltip({
                      text: descriptions[productDataType] || descriptions.simple,
                      top: below ? rect.bottom + 10 : rect.top - 10,
                      left: rect.left + rect.width / 2,
                      below,
                    });
                  }}
                  onMouseLeave={() => setPriceTooltip(null)}
                  className="text-[#8c9196] hover:text-[#1a1a1a] cursor-help transition-colors inline-flex items-center"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="relative">
                <select
                  value={productDataType}
                  onChange={(e) => {
                    const next = e.target.value as
                      | 'simple'
                      | 'variable'
                      | 'subscription'
                      | 'external'
                      | 'digital';
                    setProductDataType(next);
                    if (next === 'variable') {
                      setHasOptions(true);
                      updateVariantsFromOptions(options);
                      setProductDataTab('variations');
                    } else {
                      setHasOptions(false);
                      if (productDataTab === 'variations') {
                        setProductDataTab('general');
                      }
                    }
                    if (next === 'digital' || next === 'external') {
                      setIsPhysical(false);
                      setRequiresShipping(false);
                      if (productDataTab === 'shipping') {
                        setProductDataTab('general');
                      }
                    } else {
                      setIsPhysical(true);
                      setRequiresShipping(true);
                    }
                    if (next === 'external' && productDataTab === 'inventory') {
                      setProductDataTab('general');
                    }
                  }}
                  aria-label="Product data type"
                  className="appearance-none bg-[#f6f6f7] hover:bg-[#edeef0] border border-[#c9cccf] rounded-lg pl-3 pr-8 py-1.5 text-xs font-semibold text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                >
                  <option value="simple">Simple product</option>
                  <option value="variable">Variable product</option>
                  <option value="subscription">Subscription product</option>
                  <option value="external">External / Affiliate product</option>
                  <option value="digital">Digital / Downloadable</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Content */}
            <div className="divide-y divide-[#e1e3e5]">
              {productDataType !== 'variable' && (
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4">
                    <h3 className="text-[13px] font-semibold text-[#202223]">Pricing</h3>
                    <p className="text-[12px] text-[#6d7175] mt-0.5">
                      Set selling price, compare-at price, and tax rules.
                    </p>
                  </div>
                  <div className="md:col-span-8 space-y-4">

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <AdminFormField label="Price" error={fieldErrors.price}>
                        <AdminInput
                          type="number"
                          step="any"
                          min="0"
                          placeholder="0.00"
                          prefixIcon={<DollarSign className="w-3.5 h-3.5 text-[#202223]" />}
                          value={basePrice}
                          error={Boolean(fieldErrors.price)}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                              e.preventDefault();
                              const delta = e.key === 'ArrowUp' ? 1 : -1;
                              setBasePrice((prev) => Math.max(0, Number(((Number(prev) || 0) + delta).toFixed(2))));
                            }
                          }}
                          onChange={(e) => {
                            setBasePrice(e.target.value);
                            if (fieldErrors.price) {
                              setFieldErrors((prev) => ({ ...prev, price: undefined }));
                            }
                          }}
                        />
                      </AdminFormField>

                      <AdminFormField label="Compare-at price">
                        <AdminInput
                          type="number"
                          step="any"
                          min="0"
                          prefixIcon={<DollarSign className="w-3.5 h-3.5 text-[#202223]" />}
                          value={baseCompareAtPrice}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                              e.preventDefault();
                              const delta = e.key === 'ArrowUp' ? 1 : -1;
                              setBaseCompareAtPrice((prev) =>
                                String(Math.max(0, Number(((Number(prev) || 0) + delta).toFixed(2))))
                              );
                            }
                          }}
                          onChange={(e) => setBaseCompareAtPrice(e.target.value)}
                          placeholder="0.00"
                          suffixIcon={
                            <span
                              onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const clampedLeft = Math.max(
                                  120,
                                  Math.min(window.innerWidth - 120, rect.left + rect.width / 2)
                                );
                                const below = rect.top < 120;
                                setPriceTooltip({
                                  text: 'Original price before discount',
                                  top: below ? rect.bottom + 10 : rect.top - 10,
                                  left: clampedLeft,
                                  below,
                                });
                              }}
                              onMouseLeave={() => setPriceTooltip(null)}
                              className="text-neutral-400 hover:text-neutral-700 cursor-help inline-flex items-center"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                            </span>
                          }
                        />
                      </AdminFormField>

                      <AdminFormField label="Cost per item">
                        <AdminInput
                          type="number"
                          step="any"
                          min="0"
                          prefixIcon={<DollarSign className="w-3.5 h-3.5 text-[#202223]" />}
                          value={baseCostPerItem}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                              e.preventDefault();
                              const delta = e.key === 'ArrowUp' ? 1 : -1;
                              setBaseCostPerItem((prev) =>
                                String(Math.max(0, Number(((Number(prev) || 0) + delta).toFixed(2))))
                              );
                            }
                          }}
                          onChange={(e) => setBaseCostPerItem(e.target.value)}
                          placeholder="0.00"
                          suffixIcon={
                            <span
                              onMouseEnter={(e) => {
                                const rect = e.currentTarget.getBoundingClientRect();
                                const clampedLeft = Math.max(
                                  120,
                                  Math.min(window.innerWidth - 120, rect.left + rect.width / 2)
                                );
                                const below = rect.top < 120;
                                setPriceTooltip({
                                  text: "Customers won't see this",
                                  top: below ? rect.bottom + 10 : rect.top - 10,
                                  left: clampedLeft,
                                  below,
                                });
                              }}
                              onMouseLeave={() => setPriceTooltip(null)}
                              className="text-neutral-400 hover:text-neutral-700 cursor-help inline-flex items-center"
                            >
                              <HelpCircle className="w-3.5 h-3.5" />
                            </span>
                          }
                        />
                      </AdminFormField>
                    </div>

                    {Number(basePrice) > 0 && baseCostPerItem !== '' && (
                      <div className="flex items-center gap-6 px-3.5 py-2.5 bg-[#f6f6f7] rounded-lg text-xs">
                        <div>
                          <span className="text-[#6d7175]">Profit: </span>
                          <span className="font-semibold text-[#202223]">{formatPrice(profit)}</span>
                        </div>
                        <div>
                          <span className="text-[#6d7175]">Margin: </span>
                          <span
                            className={`font-semibold ${margin >= 50
                              ? 'text-emerald-700'
                              : margin >= 20
                                ? 'text-[#202223]'
                                : 'text-amber-700'
                              }`}
                          >
                            {margin}%
                          </span>
                        </div>
                      </div>
                    )}
                    {renderToggle(taxable, setTaxable, 'Charge tax on this product')}
                  </div>
                </div>
              )}

              {productDataType === 'external' && (
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4">
                    <h3 className="text-[13px] font-semibold text-[#202223]">
                      External / Affiliate
                    </h3>
                    <p className="text-[12px] text-[#6d7175] mt-0.5">
                      Redirect customers to an external partner product page.
                    </p>
                  </div>
                  <div className="md:col-span-8">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <AdminFormField label="Product URL" required error={fieldErrors.externalUrl}>
                        <AdminInput
                          type="url"
                          value={externalUrl}
                          error={Boolean(fieldErrors.externalUrl)}
                          onChange={(e) => {
                            setExternalUrl(e.target.value);
                            if (fieldErrors.externalUrl) {
                              setFieldErrors((prev) => ({ ...prev, externalUrl: undefined }));
                            }
                          }}
                          placeholder="https://partner-site.com/product"
                          required
                        />
                      </AdminFormField>
                      <AdminFormField label="Button text">
                        <AdminInput
                          value={externalButtonText}
                          onChange={(e) => setExternalButtonText(e.target.value)}
                          placeholder="Buy product"
                        />
                      </AdminFormField>
                    </div>
                  </div>
                </div>
              )}

              {productDataType === 'subscription' && (
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4">
                    <h3 className="text-[13px] font-semibold text-[#202223]">Subscription</h3>
                    <p className="text-[12px] text-[#6d7175] mt-0.5">
                      Configure recurring billing interval, trial period, and sign-up fee.
                    </p>
                  </div>
                  <div className="md:col-span-8">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <AdminFormField label="Billing interval">
                        <div className="relative">
                          <AdminSelect
                            value={subInterval}
                            onChange={(e) => setSubInterval(e.target.value)}
                            className="appearance-none pr-8"
                          >
                            <option value="week">Every week</option>
                            <option value="month">Every month</option>
                            <option value="quarter">Every 3 months</option>
                            <option value="year">Every year</option>
                          </AdminSelect>
                          <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </AdminFormField>
                      <AdminFormField label="Free trial (days)">
                        <AdminInput
                          type="number"
                          min="0"
                          value={subTrialDays}
                          onChange={(e) => setSubTrialDays(e.target.value)}
                          placeholder="0"
                        />
                      </AdminFormField>
                      <AdminFormField label="Sign-up fee">
                        <AdminInput
                          type="number"
                          step="any"
                          min="0"
                          prefixIcon={<DollarSign className="w-3.5 h-3.5 text-[#202223]" />}
                          value={subSignUpFee}
                          onChange={(e) => setSubSignUpFee(e.target.value)}
                          placeholder="0.00"
                        />
                      </AdminFormField>
                    </div>
                  </div>
                </div>
              )}

              {productDataType === 'digital' && (
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4">
                    <h3 className="text-[13px] font-semibold text-[#202223]">Digital download</h3>
                    <p className="text-[12px] text-[#6d7175] mt-0.5">
                      Provide the downloadable file URL and optional download limit.
                    </p>
                  </div>
                  <div className="md:col-span-8">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <AdminFormField label="Downloadable file URL" className="sm:col-span-2">
                        <AdminInput
                          type="url"
                          value={digitalFileUrl}
                          onChange={(e) => setDigitalFileUrl(e.target.value)}
                          placeholder="https://.../file.zip"
                        />
                      </AdminFormField>
                      <AdminFormField label="Download limit">
                        <AdminInput
                          type="number"
                          min="0"
                          value={digitalDownloadLimit}
                          onChange={(e) => setDigitalDownloadLimit(e.target.value)}
                          placeholder="Unlimited"
                        />
                      </AdminFormField>
                    </div>
                  </div>
                </div>
              )}

              {productDataType !== 'variable' && productDataType !== 'external' && (
                <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4">
                    <h3 className="text-[13px] font-semibold text-[#202223]">Inventory</h3>
                    <p className="text-[12px] text-[#6d7175] mt-0.5">
                      Manage SKU, barcode, and stock across your locations.
                    </p>
                  </div>

                  <div className="md:col-span-8 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <AdminFormField label="SKU">
                        <AdminInput
                          value={sku}
                          onChange={(e) => setSku(e.target.value)}
                          placeholder="e.g. TSHIRT-BLK-S"
                        />
                      </AdminFormField>

                      <AdminFormField label="Barcode">
                        <AdminInput
                          value={barcode}
                          onChange={(e) => setBarcode(e.target.value)}
                          placeholder="e.g. 012345678901"
                        />
                      </AdminFormField>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {renderToggle(trackInventory, setTrackInventory, 'Track quantity')}
                      {trackInventory &&
                        renderToggle(
                          continueSellingOutOfStock,
                          setContinueSellingOutOfStock,
                          'Continue selling when out of stock'
                        )}
                    </div>

                    {trackInventory && (
                      <div>
                        {locations.length > 0 ? (
                          <div className="rounded-xl border border-[#e1e3e5] bg-[#fafbfb] px-3.5 py-2.5 space-y-1.5">
                            <div className="flex items-center justify-between pb-1 border-b border-[#e1e3e5]">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#6d7175]">
                                Locations
                              </span>
                              <Link
                                href={buildAdminHref('/admin/settings?tab=locations')}
                                className="text-[11px] font-medium text-[#005bd3] hover:underline"
                              >
                                Manage
                              </Link>
                            </div>
                            <div className="divide-y divide-[#eceef0]">
                              {locations.map((loc) => {
                                const rawVal = locationQuantities[loc.id];
                                const availableNum = Math.max(0, Number(rawVal) || 0);
                                const updateLocQty = (nextVal: number | string) => {
                                  const nextEntry =
                                    nextVal === ''
                                      ? ''
                                      : Math.max(0, parseInt(String(nextVal), 10) || 0);
                                  const nextMap = {
                                    ...locationQuantities,
                                    [loc.id]: nextEntry,
                                  };
                                  setLocationQuantities(nextMap);
                                  const total = locations.reduce(
                                    (sum, l) => sum + Math.max(0, Number(nextMap[l.id]) || 0),
                                    0
                                  );
                                  setInventoryQuantity(total);
                                };
                                return (
                                  <div
                                    key={loc.id}
                                    className="flex items-center justify-between gap-4 py-1.5"
                                  >
                                    <div className="flex items-center gap-2 text-xs font-medium text-[#202223]">
                                      <span>{loc.name}</span>
                                      {loc.isDefault && (
                                        <span className="px-1.5 py-0.5 rounded bg-white border border-[#e1e3e5] text-[#6d7175] text-[10px] font-medium">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                    <input
                                      type="number"
                                      step="1"
                                      min="0"
                                      placeholder="0"
                                      value={rawVal ?? ''}
                                      onKeyDown={(e) => {
                                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                          e.preventDefault();
                                          updateLocQty(availableNum + (e.key === 'ArrowUp' ? 1 : -1));
                                        }
                                      }}
                                      onChange={(e) =>
                                        updateLocQty(
                                          e.target.value === ''
                                            ? ''
                                            : parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className="no-spinner w-24 text-right px-2.5 py-1 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] tabular-nums"
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <AdminFormField label="Available quantity">
                            <AdminInput
                              type="number"
                              min="0"
                              placeholder="0"
                              value={inventoryQuantity}
                              onChange={(e) =>
                                setInventoryQuantity(
                                  e.target.value === ''
                                    ? ''
                                    : Math.max(0, parseInt(e.target.value, 10) || 0)
                                )
                              }
                              className="w-40"
                            />
                          </AdminFormField>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {productDataType !== 'variable' &&
                productDataType !== 'external' &&
                productDataType !== 'digital' && (
                  <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                    <div className="md:col-span-4">
                      <h3 className="text-[13px] font-semibold text-[#202223]">Shipping</h3>
                      <p className="text-[12px] text-[#6d7175] mt-0.5">
                        Configure physical delivery and package weight.
                      </p>
                    </div>
                    <div className="md:col-span-8 space-y-4">
                      {renderToggle(isPhysical, setIsPhysical, 'This is a physical product')}

                      {isPhysical && (
                        <div className="grid grid-cols-3 gap-3 max-w-xs">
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
                            <div className="relative">
                              <AdminSelect
                                value={weightUnit}
                                onChange={(e) => setWeightUnit(e.target.value)}
                                className="appearance-none pr-8"
                              >
                                <option value="kg">kg</option>
                                <option value="g">g</option>
                                <option value="lb">lb</option>
                                <option value="oz">oz</option>
                              </AdminSelect>
                              <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </AdminFormField>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              {productDataType === 'variable' && (
                <>
                  {/* Options Section */}
                  <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
                    <div className="md:col-span-4">
                      <h3 className="text-[13px] font-semibold text-[#202223]">Variants</h3>
                      <p className="text-[12px] text-[#6d7175] mt-0.5">
                        Add variants like size, color, or material to generate combinations.
                      </p>
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      <div className="divide-y divide-[#e1e3e5]">
                        {options.map((option, optIdx) => (
                          <div key={optIdx} className={optIdx === 0 ? 'pb-4 space-y-2.5' : 'py-4 space-y-2.5'}>
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#202223]">
                                Variant {optIdx + 1}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                              <div className="sm:col-span-4">
                                <AdminFormField label="Variant name">
                                  <AdminInput
                                    value={option.name}
                                    onChange={(e) => {
                                      const updated = [...options];
                                      updated[optIdx].name = e.target.value;
                                      setOptions(updated);
                                      updateVariantsFromOptions(updated);
                                    }}
                                    placeholder="e.g. Size"
                                  />
                                </AdminFormField>
                              </div>

                              <div className="sm:col-span-8 space-y-1.5">
                                <label className="block text-xs font-semibold text-[#202223]">
                                  Variant values
                                </label>
                                <div className="flex items-start gap-2">
                                  <div className="flex-1 flex flex-wrap items-center gap-1.5 p-2 bg-white border border-[#c9cccf] rounded-lg min-h-[38px] focus-within:border-[#1a1a1a]">
                                    {option.values.map((val) => (
                                      <span
                                        key={val}
                                        className="inline-flex items-center gap-1 bg-[#edeef0] text-[#202223] text-xs font-medium px-2 py-0.5 rounded-md"
                                      >
                                        {val}
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveOptionValue(optIdx, val)}
                                          className="hover:text-red-600 cursor-pointer"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </span>
                                    ))}

                                    <input
                                      type="text"
                                      placeholder={
                                        option.values.length === 0
                                          ? 'Type value & press Enter...'
                                          : 'Add value...'
                                      }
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
                                      className="text-xs bg-transparent focus:outline-none flex-1 min-w-[100px] py-0.5"
                                    />
                                  </div>
                                  {options.length > 1 && (
                                    <div className="relative group shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveOption(optIdx)}
                                        aria-label="Remove variant"
                                        className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg border border-[#c9cccf] bg-white hover:bg-red-50 hover:border-red-300 text-[#6d7175] hover:text-red-600 transition-colors cursor-pointer"
                                      >
                                        <Minus className="w-4 h-4" />
                                      </button>
                                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-white text-[#202223] text-[11px] font-medium whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.12)] border border-neutral-200 z-30">
                                        Remove variant
                                        <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white border-r border-b border-neutral-200" />
                                      </div>
                                    </div>
                                  )}
                                  {optIdx === options.length - 1 && (
                                    <div className="relative group shrink-0">
                                      <button
                                        type="button"
                                        onClick={handleAddOption}
                                        aria-label="Add variant"
                                        className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-lg border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-[#202223] transition-colors cursor-pointer"
                                      >
                                        <Plus className="w-4 h-4" />
                                      </button>
                                      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-white text-[#202223] text-[11px] font-medium whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.12)] border border-neutral-200 z-30">
                                        Add variant
                                        <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-white border-r border-b border-neutral-200" />
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {variants.length > 0 && (
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[13px] font-semibold text-[#202223]">
                          Variations ({variants.length})
                        </h3>
                        {locations.length > 0 && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-[#6d7175]">Available at:</span>
                            <div className="relative">
                              <select
                                value={
                                  tableLocationId ||
                                  locations.find((l) => l.isDefault)?.id ||
                                  locations[0]?.id ||
                                  ''
                                }
                                onChange={(e) => setTableLocationId(e.target.value)}
                                aria-label="Available stock location"
                                className="appearance-none h-7 pl-2.5 pr-7 rounded-lg border border-[#d2d5d8] bg-white text-xs font-medium text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                              >
                                {locations.map((loc) => (
                                  <option key={loc.id} value={loc.id}>
                                    {loc.name}
                                    {loc.isDefault ? ' (Default)' : ''}
                                  </option>
                                ))}
                              </select>
                              <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                              {selectedVariantIndices.length > 0 ? (
                                <th colSpan={7} className="py-1.5 px-3 font-normal">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#202223]">
                                      {selectedVariantIndices.length} selected
                                    </span>
                                    <button
                                      ref={bulkButtonRef}
                                      type="button"
                                      onClick={() => {
                                        if (!bulkMenuOpen && bulkButtonRef.current) {
                                          const rect = bulkButtonRef.current.getBoundingClientRect();
                                          setBulkMenuPos({
                                            top: rect.bottom + 6,
                                            right: window.innerWidth - rect.right,
                                          });
                                        }
                                        setBulkMenuOpen((prev) => !prev);
                                      }}
                                      className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#202223] transition-colors cursor-pointer"
                                    >
                                      <span>Bulk edit</span>
                                      <ChevronDown className="w-3.5 h-3.5 text-[#6d7175]" />
                                    </button>
                                  </div>
                                </th>
                              ) : (
                                <>
                                  <th className="py-2.5 px-3">Variant</th>
                                  <th className="py-2.5 px-3">Price</th>
                                  <th className="py-2.5 px-3">Compare at</th>
                                  <th className="py-2.5 px-3">Status</th>
                                  <th className="py-2.5 px-3">Track qty</th>
                                  <th className="py-2.5 px-3 w-28">Available</th>
                                  <th className="py-2.5 px-3 text-right">Action</th>
                                </>
                              )}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e1e3e5]">
                            {variants.map((v, idx) => {
                              const isSelected = selectedVariantIndices.includes(idx);
                              const thumb = v.image || featuredImage || images[0]?.url || '';
                              return (
                                <tr
                                  key={v.id || v.title || idx}
                                  onClick={() => openVariantModal(idx)}
                                  className={`hover:bg-[#f6f6f7]/70 transition-colors cursor-pointer ${isSelected ? 'bg-neutral-50' : ''
                                    }`}
                                >
                                  <td
                                    className="py-2.5 px-3"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleToggleVariantSelect(idx)}
                                      className="w-3.5 h-3.5 rounded text-neutral-900"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-[#202223]">
                                    <div className="flex items-center gap-2.5">
                                      <div className="w-8 h-8 relative rounded-md border border-[#e1e3e5] bg-[#f9fafb] overflow-hidden shrink-0 flex items-center justify-center">
                                        {thumb ? (
                                          <Image
                                            src={thumb}
                                            alt={v.title}
                                            fill
                                            sizes="32px"
                                            className="object-cover"
                                          />
                                        ) : (
                                          <ImageIcon className="w-3.5 h-3.5 text-[#8c9196]" />
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span>{v.title}</span>
                                        {v.status === 'DISABLED' && (
                                          <span className="px-1.5 py-0.5 rounded bg-[#f1f2f3] text-[#6d7175] text-[10px] font-medium">
                                            Disabled
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td
                                    className="py-2 px-3 w-28"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="relative">
                                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#202223]">
                                        $
                                      </span>
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={v.price ?? ''}
                                        onChange={(e) => {
                                          const nextPrice = e.target.value as any;
                                          setVariants((prev) =>
                                            prev.map((item, i) =>
                                              i === idx ? { ...item, price: nextPrice } : item
                                            )
                                          );
                                        }}
                                        className="no-spinner w-full h-8 pl-6 pr-2 text-xs text-[#202223] bg-white border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a] tabular-nums"
                                      />
                                    </div>
                                  </td>
                                  <td
                                    className="py-2 px-3 w-28"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="relative">
                                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#202223]">
                                        $
                                      </span>
                                      <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={v.compareAtPrice ?? ''}
                                        onChange={(e) => {
                                          const nextCompare =
                                            e.target.value === '' ? null : parseFloat(e.target.value);
                                          setVariants((prev) =>
                                            prev.map((item, i) =>
                                              i === idx ? { ...item, compareAtPrice: nextCompare } : item
                                            )
                                          );
                                        }}
                                        className="no-spinner w-full h-8 pl-6 pr-2 text-xs text-[#202223] bg-white border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a] tabular-nums"
                                      />
                                    </div>
                                  </td>
                                  <td
                                    className="py-2.5 px-3"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {renderToggle(
                                      (v.status || 'ACTIVE') === 'ACTIVE',
                                      (next) =>
                                        setVariants((prev) =>
                                          prev.map((item, i) =>
                                            i === idx
                                              ? { ...item, status: next ? 'ACTIVE' : 'DISABLED' }
                                              : item
                                          )
                                        ),
                                      (v.status || 'ACTIVE') === 'ACTIVE' ? 'Active' : 'Disabled'
                                    )}
                                  </td>
                                  <td
                                    className="py-2.5 px-3"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {renderToggle(
                                      v.trackInventory ?? true,
                                      (next) =>
                                        setVariants((prev) =>
                                          prev.map((item, i) =>
                                            i === idx ? { ...item, trackInventory: next } : item
                                          )
                                        ),
                                      ''
                                    )}
                                  </td>
                                  <td
                                    className="py-2 px-3 w-24"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {(v.trackInventory ?? true) ? (
                                      (() => {
                                        const defaultLocId =
                                          locations.find((l) => l.isDefault)?.id ||
                                          locations[0]?.id ||
                                          '';
                                        const activeLocId = tableLocationId || defaultLocId;
                                        const displayedQty: number | string =
                                          locations.length > 0 && activeLocId
                                            ? (() => {
                                              const found = v.locationInventory?.find(
                                                (li) => li.locationId === activeLocId
                                              );
                                              if (found !== undefined) {
                                                return found.available ?? '';
                                              }
                                              return activeLocId === defaultLocId
                                                ? (v.inventoryQuantity ?? '')
                                                : '';
                                            })()
                                            : (v.inventoryQuantity ?? '');
                                        const displayedQtyNum = Math.max(0, Number(displayedQty) || 0);

                                        const updateQty = (nextQty: number | string) => {
                                          const nextEntry: any =
                                            nextQty === ''
                                              ? ''
                                              : Math.max(0, parseInt(String(nextQty), 10) || 0);
                                          setVariants((prev) =>
                                            prev.map((item, i) => {
                                              if (i !== idx) return item;
                                              if (locations.length > 0 && activeLocId) {
                                                const nextLevels = locations.map((l) => {
                                                  if (l.id === activeLocId) {
                                                    return { locationId: l.id, available: nextEntry };
                                                  }
                                                  const found = item.locationInventory?.find(
                                                    (li) => li.locationId === l.id
                                                  );
                                                  if (found !== undefined) {
                                                    return {
                                                      locationId: l.id,
                                                      available: found.available ?? '',
                                                    };
                                                  }
                                                  return {
                                                    locationId: l.id,
                                                    available:
                                                      l.id === defaultLocId
                                                        ? Math.max(0, Number(item.inventoryQuantity) || 0)
                                                        : 0,
                                                  };
                                                });
                                                return {
                                                  ...item,
                                                  locationInventory: nextLevels,
                                                  inventoryQuantity: nextLevels.reduce(
                                                    (s, li) => s + Math.max(0, Number(li.available) || 0),
                                                    0
                                                  ),
                                                };
                                              }
                                              return { ...item, inventoryQuantity: nextEntry };
                                            })
                                          );
                                        };
                                        return (
                                          <input
                                            type="number"
                                            step="1"
                                            min="0"
                                            placeholder="0"
                                            value={displayedQty}
                                            onKeyDown={(e) => {
                                              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                                e.preventDefault();
                                                updateQty(
                                                  displayedQtyNum + (e.key === 'ArrowUp' ? 1 : -1)
                                                );
                                              }
                                            }}
                                            onChange={(e) =>
                                              updateQty(
                                                e.target.value === ''
                                                  ? ''
                                                  : parseInt(e.target.value, 10) || 0
                                              )
                                            }
                                            className="no-spinner w-full h-8 px-2.5 text-xs text-right text-[#202223] bg-white border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a] tabular-nums"
                                          />
                                        );
                                      })()
                                    ) : (
                                      <span className="text-[11px] text-[#8c9196]">Not tracked</span>
                                    )}
                                  </td>
                                  <td
                                    className="py-2 px-3 text-right"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => openVariantModal(idx)}
                                      aria-label="Edit variant"
                                      title="Edit variant"
                                      className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f3] transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div >
          </AdminCard >

          {/* Card 8: Custom Metafields */}
          <AdminCard
            title={
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202223]">
                <span>Custom metafields</span>
                <button
                  type="button"
                  aria-label="Custom metafields info"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const below = rect.top < 70;
                    setPriceTooltip({
                      text: 'Add custom fields (text, description, image, color, date, number) and choose where to display them on the product.',
                      top: below ? rect.bottom + 10 : rect.top - 10,
                      left: rect.left + rect.width / 2,
                      below,
                    });
                  }}
                  onMouseLeave={() => setPriceTooltip(null)}
                  className="text-[#8c9196] hover:text-[#1a1a1a] cursor-help transition-colors inline-flex items-center"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            }
            plainHeader
            actions={
              <Link
                href="/admin/settings?tab=metafields"
                className="text-xs font-medium text-[#005bd3] hover:underline"
              >
                Manage in Settings
              </Link>
            }
          >
            {(() => {
              const unusedStoreMetafields = availableMetafields.filter(
                (am) => !metafields.some((m) => m.key.toLowerCase() === am.key.toLowerCase())
              );
              const typeLabels: Record<string, string> = {
                single_line_text_field: 'Single line text',
                multi_line_text_field: 'Description',
                image: 'Image',
                number_integer: 'Integer',
                number_decimal: 'Decimal',
                boolean: 'True / False',
                color: 'Color',
                date: 'Date',
                url: 'URL',
              };
              return (
                <div className="space-y-4">
                  <input
                    ref={metafieldFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleMetafieldImageUpload}
                    className="hidden"
                  />
                  {unusedStoreMetafields.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-[#f1f2f4]">
                      <span className="text-xs font-medium text-[#6d7175]">
                        Add to product:
                      </span>
                      {unusedStoreMetafields.map((am: any) => {
                        const label =
                          am.title ||
                          am.key
                            .replace(/_/g, ' ')
                            .replace(/\b\w/g, (c: string) => c.toUpperCase());
                        return (
                          <button
                            key={am.key}
                            type="button"
                            onClick={() =>
                              setMetafields((prev) => [
                                ...prev,
                                {
                                  namespace: 'custom',
                                  key: am.key,
                                  type: am.type || 'single_line_text_field',
                                  value: am.type === 'boolean' ? 'false' : '',
                                },
                              ])
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#202223] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3 text-[#6d7175]" />
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {metafields.length === 0 ? (
                    <p className="text-xs text-[#6d7175]">
                      {availableMetafields.length === 0
                        ? 'No metafields configured yet. Add metafield definitions in Settings.'
                        : 'No metafields added to this product. Select one above to add it.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#e1e3e5]">
                      {metafields.map((mf, idx) => {
                        const mfType = mf.type || 'single_line_text_field';
                        const matchedDef: any = availableMetafields.find(
                          (am) => am.key.toLowerCase() === (mf.key || '').toLowerCase()
                        );
                        const displayTitle =
                          matchedDef?.title ||
                          (mf.key
                            ? mf.key
                                .replace(/_/g, ' ')
                                .replace(/\b\w/g, (c) => c.toUpperCase())
                            : 'Metafield');
                        return (
                          <div
                            key={mf.key || idx}
                            className={idx === 0 ? 'pb-4 space-y-2' : 'py-4 space-y-2'}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-[#202223]">
                                  {displayTitle} <span className="text-[#d72c0d]">*</span>
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-[#f1f2f4] text-[#6d7175] text-[10px] font-medium">
                                  {typeLabels[mfType] || mfType}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveMetafield(idx)}
                                title="Remove from this product"
                                className="p-1 rounded-lg text-[#6d7175] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            {/* Dynamic Value Input based on Field Type */}
                            <div className="space-y-1">
                              {mfType === 'multi_line_text_field' ? (
                                <textarea
                                  rows={3}
                                  placeholder="Enter detailed description..."
                                  value={mf.value}
                                  onChange={(e) => {
                                    const updated = [...metafields];
                                    updated[idx].value = e.target.value;
                                    setMetafields(updated);
                                    clearMetafieldError(idx, 'value');
                                  }}
                                  className={`w-full px-3 py-2 bg-white text-xs border rounded-lg focus:outline-none ${fieldErrors.metafields?.[idx]?.value
                                    ? 'border-red-500 focus:border-red-500'
                                    : 'border-[#c9cccf] focus:border-[#1a1a1a]'
                                    }`}
                                />
                              ) : mfType === 'image' ? (
                                mf.value ? (
                                  <div className="border border-dashed border-[#c9cccf] rounded-xl p-3 bg-white flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className="w-12 h-12 rounded-lg border border-[#e1e3e5] bg-[#f9fafb] overflow-hidden relative shrink-0">
                                        <Image
                                          src={mf.value}
                                          alt={mf.key || 'Metafield image'}
                                          fill
                                          sizes="48px"
                                          className="object-cover"
                                        />
                                      </div>
                                      <span className="text-xs text-[#6d7175] truncate max-w-[220px]">
                                        {mf.value.split('/').pop() || 'Selected image'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={metafieldUploadingIdx === idx}
                                        onClick={() => {
                                          metafieldUploadTargetRef.current = idx;
                                          metafieldFileRef.current?.click();
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-[#f1f2f4] hover:bg-[#e4e5e7] text-[#202223] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        {metafieldUploadingIdx === idx ? 'Uploading...' : 'Upload new'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openMediaLibraryModal(idx)}
                                        className="px-2.5 py-1.5 text-xs font-medium text-[#202223] hover:underline cursor-pointer"
                                      >
                                        Select existing
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updated = [...metafields];
                                          updated[idx].value = '';
                                          setMetafields(updated);
                                        }}
                                        title="Remove image"
                                        className="p-1.5 rounded-lg text-[#6d7175] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => {
                                      metafieldUploadTargetRef.current = idx;
                                      metafieldFileRef.current?.click();
                                    }}
                                    className={`border border-dashed rounded-xl py-6 px-4 text-center bg-white cursor-pointer transition-colors ${fieldErrors.metafields?.[idx]?.value
                                      ? 'border-red-500 bg-red-50/10'
                                      : 'border-[#c9cccf] hover:border-[#8c9196]'
                                      }`}
                                  >
                                    <div className="flex items-center justify-center gap-3">
                                      <button
                                        type="button"
                                        disabled={metafieldUploadingIdx === idx}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          metafieldUploadTargetRef.current = idx;
                                          metafieldFileRef.current?.click();
                                        }}
                                        className="px-3.5 py-1.5 rounded-lg bg-[#f1f2f4] hover:bg-[#e4e5e7] text-[#202223] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        {metafieldUploadingIdx === idx ? 'Uploading...' : 'Upload new'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          openMediaLibraryModal(idx);
                                        }}
                                        className="text-xs font-medium text-[#202223] hover:underline cursor-pointer"
                                      >
                                        Select existing
                                      </button>
                                    </div>
                                    <p className="text-[11px] text-[#6d7175] mt-2">Accepts images</p>
                                  </div>
                                )
                              ) : mfType === 'boolean' ? (
                                <div className="relative w-40">
                                  <select
                                    value={mf.value === 'true' ? 'true' : 'false'}
                                    onChange={(e) => {
                                      const updated = [...metafields];
                                      updated[idx].value = e.target.value;
                                      setMetafields(updated);
                                    }}
                                    className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-3 pr-8 py-1.5 text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                                  >
                                    <option value="true">True</option>
                                    <option value="false">False</option>
                                  </select>
                                  <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                              ) : mfType === 'color' ? (
                                <div className="flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={/^#[0-9a-fA-F]{6}$/.test(mf.value) ? mf.value : '#000000'}
                                    onChange={(e) => {
                                      const updated = [...metafields];
                                      updated[idx].value = e.target.value;
                                      setMetafields(updated);
                                    }}
                                    className="w-9 h-8 p-0.5 border border-[#c9cccf] rounded-lg bg-white cursor-pointer"
                                  />
                                  <input
                                    type="text"
                                    placeholder="#000000"
                                    value={mf.value}
                                    onChange={(e) => {
                                      const updated = [...metafields];
                                      updated[idx].value = e.target.value;
                                      setMetafields(updated);
                                      clearMetafieldError(idx, 'value');
                                    }}
                                    className={`w-36 px-3 py-1.5 bg-white text-xs font-mono border rounded-lg focus:outline-none ${fieldErrors.metafields?.[idx]?.value
                                      ? 'border-red-500 focus:border-red-500'
                                      : 'border-[#c9cccf] focus:border-[#1a1a1a]'
                                      }`}
                                  />
                                </div>
                              ) : (
                                <input
                                  type={
                                    mfType === 'number_integer' || mfType === 'number_decimal'
                                      ? 'number'
                                      : mfType === 'date'
                                        ? 'date'
                                        : mfType === 'url'
                                          ? 'url'
                                          : 'text'
                                  }
                                  step={mfType === 'number_decimal' ? 'any' : mfType === 'number_integer' ? '1' : undefined}
                                  placeholder={
                                    mfType === 'url'
                                      ? 'https://...'
                                      : mfType === 'number_integer' || mfType === 'number_decimal'
                                        ? '0'
                                        : 'Enter value...'
                                  }
                                  value={mf.value}
                                  onChange={(e) => {
                                    const updated = [...metafields];
                                    updated[idx].value = e.target.value;
                                    setMetafields(updated);
                                    clearMetafieldError(idx, 'value');
                                  }}
                                  className={`w-full px-3 py-1.5 bg-white text-xs border rounded-lg focus:outline-none ${fieldErrors.metafields?.[idx]?.value
                                    ? 'border-red-500 focus:border-red-500'
                                    : 'border-[#c9cccf] focus:border-[#1a1a1a]'
                                    }`}
                                />
                              )}
                              {fieldErrors.metafields?.[idx]?.value && (
                                <p className="text-[11px] text-[#d72c0d]">
                                  {fieldErrors.metafields[idx].value}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </AdminCard>
        </div>

        {/* Right Column: Sticky Sidebar Organization */}
        <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-5">
          {/* Card: Status & Publishing */}
          <AdminCard
            plainHeader
            title={
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#202223]">
                <span>Status</span>
                <button
                  type="button"
                  aria-label="Status info"
                  onMouseEnter={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const text =
                      status === 'ACTIVE'
                        ? 'Active products are visible in your online store.'
                        : status === 'DRAFT'
                          ? 'Draft products are hidden from customers.'
                          : 'Archived products are hidden and inactive.';
                    const below = rect.top < 70;
                    setPriceTooltip({
                      text,
                      top: below ? rect.bottom + 10 : rect.top - 10,
                      left: rect.left + rect.width / 2,
                      below,
                    });
                  }}
                  onMouseLeave={() => setPriceTooltip(null)}
                  className="text-[#8c9196] hover:text-[#1a1a1a] cursor-help transition-colors inline-flex items-center"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </div>
            }
          >
            <div className="relative">
              <AdminSelect
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="appearance-none pr-8"
              >
                <option value="ACTIVE">Active</option>
                <option value="DRAFT">Draft</option>
                <option value="ARCHIVED">Archived</option>
              </AdminSelect>
              <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </AdminCard>

          {/* Card: Organization */}
          <AdminCard title="Product organization" plainHeader>
            <div className="space-y-4">
              {/* Vendor (Searchable & Creatable Dropdown) */}
              <AdminFormField label="Vendor">
                <div className="relative">
                  <input
                    ref={vendorInputRef}
                    type="text"
                    value={vendor}
                    onFocus={() => {
                      if (vendorInputRef.current) {
                        const rect = vendorInputRef.current.getBoundingClientRect();
                        setVendorMenuPos({
                          top: rect.bottom + 4,
                          left: rect.left,
                          width: rect.width,
                        });
                      }
                      setVendorDropdownOpen(true);
                    }}
                    onChange={(e) => {
                      setVendor(e.target.value);
                      if (!vendorDropdownOpen && vendorInputRef.current) {
                        const rect = vendorInputRef.current.getBoundingClientRect();
                        setVendorMenuPos({
                          top: rect.bottom + 4,
                          left: rect.left,
                          width: rect.width,
                        });
                        setVendorDropdownOpen(true);
                      }
                    }}
                    placeholder="Select or add vendor..."
                    className="w-full bg-white text-xs sm:text-sm text-[#202223] placeholder:text-[#8c9196] border border-[#c9cccf] hover:border-[#a0a4a8] focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-neutral-900 rounded-lg py-2 pl-3 pr-12 transition-colors"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {vendor && (
                      <button
                        type="button"
                        onClick={() => {
                          setVendor('');
                          vendorInputRef.current?.focus();
                        }}
                        aria-label="Clear vendor"
                        className="p-0.5 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (!vendorDropdownOpen && vendorInputRef.current) {
                          const rect = vendorInputRef.current.getBoundingClientRect();
                          setVendorMenuPos({
                            top: rect.bottom + 4,
                            left: rect.left,
                            width: rect.width,
                          });
                        }
                        setVendorDropdownOpen((prev) => !prev);
                      }}
                      aria-label="Toggle vendor list"
                      className="p-0.5 text-[#6d7175] hover:text-[#202223] cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </AdminFormField>

              {/* Collections (Shopify-style pill box + searchable popover) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#202223]">Collections</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (collectionsBoxRef.current) {
                        const rect = collectionsBoxRef.current.getBoundingClientRect();
                        setCollectionsMenuPos({
                          top: rect.bottom + 4,
                          left: rect.left,
                          width: rect.width,
                        });
                      }
                      setCollectionsOpen((prev) => !prev);
                    }}
                    aria-label="Add or select collections"
                    title="Add or select collections"
                    className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                  </button>
                </div>
                <div
                  ref={collectionsBoxRef}
                  onClick={() => {
                    if (collectionsBoxRef.current) {
                      const rect = collectionsBoxRef.current.getBoundingClientRect();
                      setCollectionsMenuPos({
                        top: rect.bottom + 4,
                        left: rect.left,
                        width: rect.width,
                      });
                    }
                    setCollectionsOpen(true);
                  }}
                  className="min-h-[38px] rounded-xl border border-[#c9cccf] hover:border-[#8c9196] bg-white px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {selectedCollections.length === 0 ? (
                    <span className="text-xs text-[#8c9196] px-0.5">Select collections...</span>
                  ) : (
                    selectedCollections.map((colId) => {
                      const col = collectionsList.find((c: any) => c.id === colId);
                      if (!col) return null;
                      return (
                        <span
                          key={col.id}
                          className="inline-flex items-center gap-1.5 bg-[#f1f2f4] text-[#202223] text-xs font-medium px-2.5 py-1 rounded-lg"
                        >
                          <span>{col.title}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCollections((prev) => prev.filter((id) => id !== col.id));
                            }}
                            className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Tags (Shopify-style pill box + searchable/creatable popover) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#202223]">Tags</label>
                  <button
                    type="button"
                    onClick={() => {
                      if (tagsBoxRef.current) {
                        const rect = tagsBoxRef.current.getBoundingClientRect();
                        setTagsMenuPos({
                          top: rect.bottom + 4,
                          left: rect.left,
                          width: rect.width,
                        });
                      }
                      setTagsOpen((prev) => !prev);
                    }}
                    aria-label="Add or select tags"
                    title="Add or select tags"
                    className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" />
                  </button>
                </div>
                <div
                  ref={tagsBoxRef}
                  onClick={() => {
                    if (tagsBoxRef.current) {
                      const rect = tagsBoxRef.current.getBoundingClientRect();
                      setTagsMenuPos({
                        top: rect.bottom + 4,
                        left: rect.left,
                        width: rect.width,
                      });
                    }
                    setTagsOpen(true);
                  }}
                  className="min-h-[38px] rounded-xl border border-[#c9cccf] hover:border-[#8c9196] bg-white px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer transition-colors"
                >
                  {tags.length === 0 ? (
                    <span className="text-xs text-[#8c9196] px-0.5">Add or select tags...</span>
                  ) : (
                    tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1.5 bg-[#f1f2f4] text-[#202223] text-xs font-medium px-2.5 py-1 rounded-lg"
                      >
                        <span>{t}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveTag(t);
                          }}
                          className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </AdminCard>

          {/* Card: Search Engine Listing (SEO) */}
          <AdminCard title="Search engine listing" plainHeader>
            <div className="space-y-4">
              <AdminFormField label="Page title">
                <div>
                  <AdminInput
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'Product Title'}
                    maxLength={70}
                    className="block"
                  />
                  <p className="text-[10.5px] leading-tight text-[#6d7175] mt-0.5 text-right">
                    {seoTitle.length} of 70 characters used
                  </p>
                </div>
              </AdminFormField>

              <AdminFormField label="Meta description">
                <div>
                  <AdminTextarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Brief description for search results..."
                    maxLength={160}
                    className="block"
                  />
                  <p className="text-[10.5px] leading-tight text-[#6d7175] mt-0.5 text-right">
                    {seoDescription.length} of 160 characters used
                  </p>
                </div>
              </AdminFormField>
            </div>
          </AdminCard>
        </div>
      </div>

      <AdminConfirmDialog
        isOpen={duplicateDialogOpen}
        title="Duplicate product"
        message={`Create a duplicate copy of "${title || 'this product'}"?`}
        confirmText="Duplicate"
        loading={duplicating}
        onConfirm={handleDuplicate}
        onClose={() => setDuplicateDialogOpen(false)}
      />

      <AdminConfirmDialog
        isOpen={deleteDialogOpen}
        title="Delete product"
        message={`Are you sure you want to delete "${title || 'this product'}"? Products with existing orders will be safely archived instead.`}
        confirmText="Delete product"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteDialogOpen(false)}
      />

      {/* Select From Media Library Modal */}
      <AdminModal
        isOpen={mediaLibraryOpen}
        onClose={() => setMediaLibraryOpen(false)}
        title="Select from media"
        subtitle="Choose images from your store media library."
        size="2xl"
        footer={
          <div className="flex items-center justify-between w-full gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <input
                ref={mediaLibraryFileRef}
                type="file"
                multiple
                accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/gif"
                onChange={handleMediaLibraryUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => mediaLibraryFileRef.current?.click()}
                disabled={mediaLibraryUploading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer disabled:opacity-50"
              >
                {mediaLibraryUploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{mediaLibraryUploading ? 'Uploading...' : 'Upload new'}</span>
              </button>
              <span className="text-xs text-[#6d7175]">
                {selectedLibraryUrls.length} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMetafieldMediaTargetIdx(null);
                  setMediaLibraryOpen(false);
                }}
                className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmMediaSelection}
                disabled={selectedLibraryUrls.length === 0}
                className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Done
              </button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Search, Folder, Sort & View Controls */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search media files..."
                value={mediaLibrarySearch}
                onChange={(e) => setMediaLibrarySearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-[#f6f6f7] border border-transparent focus:bg-white focus:border-[#1a1a1a] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Folder Dropdown with icon inside & inset caret */}
              <div className="relative">
                <Folder className="w-3.5 h-3.5 text-[#6d7175] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={mediaLibraryFolderId}
                  onChange={(e) => setMediaLibraryFolderId(e.target.value)}
                  className="appearance-none bg-white border border-[#c9cccf] rounded-xl pl-8 pr-8 py-2 text-xs font-medium text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                >
                  <option value="ALL">All folders</option>
                  <option value="UNFILED">Unfiled</option>
                  {mediaLibraryFolders.map((f: any) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Sort Dropdown with icon inside & inset caret */}
              <div className="relative">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#6d7175] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={mediaLibrarySort}
                  onChange={(e) => setMediaLibrarySort(e.target.value as any)}
                  className="appearance-none bg-white border border-[#c9cccf] rounded-xl pl-8 pr-8 py-2 text-xs font-medium text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="name_asc">Name A–Z</option>
                  <option value="name_desc">Name Z–A</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              {/* Grid / List View Switcher */}
              <div className="flex items-center border border-[#c9cccf] rounded-xl p-0.5 bg-[#f6f6f7]">
                <button
                  type="button"
                  onClick={() => setMediaLibraryView('grid')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${mediaLibraryView === 'grid'
                    ? 'bg-white text-[#202223] shadow-2xs'
                    : 'text-[#6d7175] hover:text-[#202223]'
                    }`}
                  title="Grid view"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMediaLibraryView('list')}
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${mediaLibraryView === 'list'
                    ? 'bg-white text-[#202223] shadow-2xs'
                    : 'text-[#6d7175] hover:text-[#202223]'
                    }`}
                  title="List view"
                >
                  <ListIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Media Grid / List */}
          {mediaLibraryLoading ? (
            <div className="py-12 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#1a1a1a]" />
            </div>
          ) : (() => {
            const q = mediaLibrarySearch.trim().toLowerCase();
            const list = mediaLibraryItems
              .filter((m: any) => {
                if (m.fileType === 'video') return false;
                if (mediaLibraryFolderId === 'UNFILED' && m.folderId) return false;
                if (
                  mediaLibraryFolderId !== 'ALL' &&
                  mediaLibraryFolderId !== 'UNFILED' &&
                  m.folderId !== mediaLibraryFolderId
                ) {
                  return false;
                }
                if (q && !m.fileName?.toLowerCase().includes(q)) return false;
                return true;
              })
              .sort((a: any, b: any) => {
                if (mediaLibrarySort === 'oldest') {
                  return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
                }
                if (mediaLibrarySort === 'name_asc') {
                  return (a.fileName || '').localeCompare(b.fileName || '');
                }
                if (mediaLibrarySort === 'name_desc') {
                  return (b.fileName || '').localeCompare(a.fileName || '');
                }
                return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
              });

            if (list.length === 0) {
              return (
                <div className="py-12 text-center text-xs text-[#6d7175]">
                  No media images found.
                </div>
              );
            }

            if (mediaLibraryView === 'list') {
              return (
                <div className="border border-[#e1e3e5] rounded-xl overflow-hidden max-h-[340px] overflow-y-auto divide-y divide-[#f1f2f4]">
                  {list.map((item: any) => {
                    const isPicked = selectedLibraryUrls.includes(item.fileUrl);
                    const alreadyAdded = images.some((img) => img.url === item.fileUrl);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedLibraryUrls((prev) =>
                            metafieldMediaTargetIdx !== null
                              ? prev.includes(item.fileUrl)
                                ? []
                                : [item.fileUrl]
                              : prev.includes(item.fileUrl)
                                ? prev.filter((u) => u !== item.fileUrl)
                                : [...prev, item.fileUrl]
                          );
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors cursor-pointer ${isPicked ? 'bg-[#f4f6f8]' : 'bg-white hover:bg-[#f6f6f7]'
                          }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${isPicked
                              ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white'
                              : 'bg-white border-[#c9cccf] text-transparent'
                              }`}
                          >
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                          <div className="w-10 h-10 rounded-lg border border-[#e1e3e5] bg-[#f9fafb] relative overflow-hidden shrink-0">
                            <Image
                              src={item.fileUrl}
                              alt={item.fileName || 'Media'}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[#202223] truncate">
                              {item.fileName}
                            </p>
                            {item.folder?.name && (
                              <p className="text-[11px] text-[#6d7175] truncate">
                                {item.folder.name}
                              </p>
                            )}
                          </div>
                        </div>
                        {alreadyAdded && (
                          <span className="px-2 py-0.5 rounded-full bg-[#f1f2f4] text-[#4a4a4a] text-[10px] font-medium shrink-0">
                            Added
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            }

            return (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3 max-h-[340px] overflow-y-auto p-0.5">
                {list.map((item: any) => {
                  const isPicked = selectedLibraryUrls.includes(item.fileUrl);
                  const alreadyAdded = images.some((img) => img.url === item.fileUrl);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedLibraryUrls((prev) =>
                          metafieldMediaTargetIdx !== null
                            ? prev.includes(item.fileUrl)
                              ? []
                              : [item.fileUrl]
                            : prev.includes(item.fileUrl)
                              ? prev.filter((u) => u !== item.fileUrl)
                              : [...prev, item.fileUrl]
                        );
                      }}
                      className={`group relative aspect-square rounded-xl border overflow-hidden bg-[#f9fafb] text-left transition-all cursor-pointer ${isPicked
                        ? 'border-[#1a1a1a] ring-2 ring-[#1a1a1a]/20'
                        : 'border-[#e1e3e5] hover:border-[#8c9196]'
                        }`}
                    >
                      <Image
                        src={item.fileUrl}
                        alt={item.fileName || 'Media'}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                      <span
                        className={`absolute top-2 left-2 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${isPicked
                          ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white'
                          : 'bg-white/90 border-[#c9cccf] text-transparent group-hover:border-[#1a1a1a]'
                          }`}
                      >
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                      {alreadyAdded && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-medium">
                          Added
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </AdminModal>

      <AdminModal
        isOpen={editingVariantIdx !== null && variantDraft !== null}
        onClose={() => {
          setEditingVariantIdx(null);
          setVariantDraft(null);
        }}
        title={variantDraft ? `Edit ${variantDraft.title}` : 'Edit variant'}
        subtitle="Manage pricing, inventory, shipping, and media for this variation"
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingVariantIdx(null);
                setVariantDraft(null);
              }}
              className="px-4 py-2 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-[13px] font-medium text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (editingVariantIdx !== null && variantDraft) {
                  const normalizedDraft: ProductVariantInput = {
                    ...variantDraft,
                    price: Math.max(0, Number(variantDraft.price) || 0),
                    inventoryQuantity: Math.max(0, Number(variantDraft.inventoryQuantity) || 0),
                    locationInventory: variantDraft.locationInventory?.map((li) => ({
                      locationId: li.locationId,
                      available: Math.max(0, Number(li.available) || 0),
                    })),
                  };
                  setVariants((prev) =>
                    prev.map((item, i) => (i === editingVariantIdx ? normalizedDraft : item))
                  );
                }
                setEditingVariantIdx(null);
                setVariantDraft(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#1a1a1a] hover:bg-[#303030] text-[13px] font-medium text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        }
      >
        {variantDraft && (
          <div className="space-y-5">
            {/* Media & Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#202223] mb-1.5">
                  Variant image
                </label>
                <input
                  ref={variantImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleVariantImageUpload}
                  className="hidden"
                />
                {(() => {
                  const defaultGalleryImage = featuredImage || images[0]?.url || '';
                  const activeImage = variantDraft.image || defaultGalleryImage;
                  return (
                    <div className="flex items-start gap-3">
                      <div className="relative group w-20 h-20 shrink-0">
                        <button
                          type="button"
                          disabled={variantImageUploading}
                          onClick={() => variantImageInputRef.current?.click()}
                          className={`relative w-full h-full rounded-xl overflow-hidden flex items-center justify-center transition-colors cursor-pointer ${activeImage
                            ? 'border border-[#d2d5d8] bg-[#f9fafb]'
                            : 'border border-dashed border-[#c9cccf] bg-[#f9fafb] hover:border-[#1a1a1a] hover:bg-[#f1f2f3]'
                            }`}
                        >
                          {activeImage ? (
                            <>
                              <Image
                                src={activeImage}
                                alt={variantDraft.title}
                                fill
                                sizes="80px"
                                className="object-cover"
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[11px] font-medium gap-1">
                                <Upload className="w-4 h-4" />
                                <span>{variantImageUploading ? 'Uploading...' : 'Change'}</span>
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center text-[#6d7175] gap-1">
                              <Plus className="w-5 h-5" />
                              <span className="text-[10px] font-medium">
                                {variantImageUploading ? 'Uploading...' : 'Add image'}
                              </span>
                            </div>
                          )}
                        </button>
                        {variantDraft.image && (
                          <button
                            type="button"
                            title="Use default image"
                            onClick={(e) => {
                              e.stopPropagation();
                              setVariantDraft({ ...variantDraft, image: '' });
                            }}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-white border border-[#d2d5d8] shadow-sm flex items-center justify-center text-[#6d7175] hover:text-[#202223] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {images.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {images.map((img, i) => {
                            const isSelected = activeImage === img.url;
                            return (
                              <button
                                key={img.url + i}
                                type="button"
                                onClick={() => setVariantDraft({ ...variantDraft, image: img.url })}
                                className={`relative w-9 h-9 rounded-lg border overflow-hidden cursor-pointer ${isSelected
                                  ? 'border-[#1a1a1a] ring-2 ring-[#1a1a1a]/20'
                                  : 'border-[#d2d5d8] hover:border-[#8c9196]'
                                  }`}
                              >
                                <Image
                                  src={img.url}
                                  alt={`Product ${i + 1}`}
                                  fill
                                  sizes="36px"
                                  className="object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#202223] mb-1.5">
                  Variant status
                </label>
                <div className="relative max-w-[230px]">
                  <select
                    value={variantDraft.status || 'ACTIVE'}
                    onChange={(e) =>
                      setVariantDraft({
                        ...variantDraft,
                        status: e.target.value as 'ACTIVE' | 'DISABLED',
                      })
                    }
                    className="w-full appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[#d2d5d8] bg-white text-[12.5px] text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                  >
                    <option value="ACTIVE">Active (Available for purchase)</option>
                    <option value="DISABLED">Disabled (Hidden / unavailable)</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Pricing */}
            <div className="pt-4 border-t border-[#e1e3e5]">
              <h4 className="text-[13px] font-semibold text-[#202223] mb-3">Pricing</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#202223] mb-1">Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#202223]">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={variantDraft.price ?? ''}
                      onChange={(e) =>
                        setVariantDraft({
                          ...variantDraft,
                          price: e.target.value as any,
                        })
                      }
                      className="no-spinner w-full pl-7 pr-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#202223] mb-1">
                    Compare-at price
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#202223]">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variantDraft.compareAtPrice ?? ''}
                      onChange={(e) =>
                        setVariantDraft({
                          ...variantDraft,
                          compareAtPrice: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      placeholder="0.00"
                      className="no-spinner w-full pl-7 pr-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#202223] mb-1">
                    Cost per item
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#202223]">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variantDraft.costPerItem ?? ''}
                      onChange={(e) =>
                        setVariantDraft({
                          ...variantDraft,
                          costPerItem: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      placeholder="0.00"
                      className="no-spinner w-full pl-7 pr-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-3">
                {renderToggle(
                  variantDraft.taxable ?? true,
                  (next) => setVariantDraft({ ...variantDraft, taxable: next }),
                  'Charge tax on this variant'
                )}
              </div>
            </div>

            {/* Inventory */}
            <div className="pt-4 border-t border-[#e1e3e5]">
              <h4 className="text-[13px] font-semibold text-[#202223] mb-3">Inventory</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#202223] mb-1">
                    SKU (Stock Keeping Unit)
                  </label>
                  <input
                    type="text"
                    value={variantDraft.sku || ''}
                    onChange={(e) => setVariantDraft({ ...variantDraft, sku: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#202223] mb-1">
                    Barcode (ISBN, UPC, GTIN)
                  </label>
                  <input
                    type="text"
                    value={variantDraft.barcode || ''}
                    onChange={(e) => setVariantDraft({ ...variantDraft, barcode: e.target.value })}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                  />
                </div>
              </div>

              <div className="mt-3">
                {renderToggle(
                  variantDraft.trackInventory ?? true,
                  (next) => setVariantDraft({ ...variantDraft, trackInventory: next }),
                  'Track quantity'
                )}
              </div>

              {(variantDraft.trackInventory ?? true) && (
                <>
                  {locations.length > 0 ? (
                    <div className="mt-3">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[12px] font-medium text-[#202223]">
                          Quantity by location
                        </span>
                        <span className="text-[11px] text-[#6d7175]">
                          Total available:{' '}
                          <strong className="text-[#202223]">
                            {variantDraft.inventoryQuantity ?? 0}
                          </strong>
                        </span>
                      </div>
                      <div className="border border-[#e1e3e5] rounded-lg overflow-hidden">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#f9fafb] border-b border-[#e1e3e5] text-[11px] font-semibold text-[#6d7175]">
                              <th className="py-2 px-3">Location</th>
                              <th className="py-2 px-3 w-32 text-right">Available</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e1e3e5] text-[13px]">
                            {locations.map((loc) => {
                              const currentVal: number | string =
                                variantDraft.locationInventory?.find((li) => li.locationId === loc.id)
                                  ?.available ?? '';
                              const currentValNum = Math.max(0, Number(currentVal) || 0);
                              const updateLocQty = (nextVal: number | string) => {
                                const nextEntry: any =
                                  nextVal === ''
                                    ? ''
                                    : Math.max(0, parseInt(String(nextVal), 10) || 0);
                                const nextLevels = locations.map((l) => {
                                  if (l.id === loc.id) return { locationId: l.id, available: nextEntry };
                                  const prev = variantDraft.locationInventory?.find(
                                    (li) => li.locationId === l.id
                                  );
                                  return { locationId: l.id, available: prev?.available ?? 0 };
                                });
                                const total = nextLevels.reduce(
                                  (s, item) => s + Math.max(0, Number(item.available) || 0),
                                  0
                                );
                                setVariantDraft({
                                  ...variantDraft,
                                  locationInventory: nextLevels,
                                  inventoryQuantity: total,
                                });
                              };
                              return (
                                <tr key={loc.id} className="bg-white">
                                  <td className="py-2 px-3 text-[#202223]">
                                    <div className="flex items-center gap-2">
                                      <span>{loc.name}</span>
                                      {loc.isDefault && (
                                        <span className="px-1.5 py-0.5 rounded bg-[#f1f2f3] text-[#6d7175] text-[10px] font-medium">
                                          Default
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-1.5 px-3 text-right">
                                    <input
                                      type="number"
                                      step="1"
                                      min="0"
                                      placeholder="0"
                                      value={currentVal}
                                      onKeyDown={(e) => {
                                        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                                          e.preventDefault();
                                          updateLocQty(
                                            currentValNum + (e.key === 'ArrowUp' ? 1 : -1)
                                          );
                                        }
                                      }}
                                      onChange={(e) =>
                                        updateLocQty(
                                          e.target.value === ''
                                            ? ''
                                            : parseInt(e.target.value, 10) || 0
                                        )
                                      }
                                      className="no-spinner w-24 text-right px-2.5 py-1 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 max-w-[200px]">
                      <label className="block text-[12px] font-medium text-[#202223] mb-1">
                        Available quantity
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        placeholder="0"
                        value={variantDraft.inventoryQuantity ?? ''}
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                            e.preventDefault();
                            const delta = e.key === 'ArrowUp' ? 1 : -1;
                            setVariantDraft({
                              ...variantDraft,
                              inventoryQuantity: Math.max(
                                0,
                                (Number(variantDraft.inventoryQuantity) || 0) + delta
                              ),
                            });
                          }
                        }}
                        onChange={(e) =>
                          setVariantDraft({
                            ...variantDraft,
                            inventoryQuantity: (e.target.value === ''
                              ? ''
                              : Math.max(0, parseInt(e.target.value, 10) || 0)) as any,
                          })
                        }
                        className="no-spinner w-full px-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                      />
                    </div>
                  )}
                  <div className="mt-3">
                    {renderToggle(
                      variantDraft.continueSellingOutOfStock ?? false,
                      (next) =>
                        setVariantDraft({ ...variantDraft, continueSellingOutOfStock: next }),
                      'Continue selling when out of stock'
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Shipping */}
            <div className="pt-4 border-t border-[#e1e3e5]">
              <h4 className="text-[13px] font-semibold text-[#202223] mb-3">Shipping</h4>
              <div className="mb-3">
                {renderToggle(
                  variantDraft.requiresShipping ?? true,
                  (next) => setVariantDraft({ ...variantDraft, requiresShipping: next }),
                  'This is a physical product'
                )}
              </div>
              {(variantDraft.requiresShipping ?? true) && (
                <div className="grid grid-cols-2 gap-3 max-w-xs">
                  <div>
                    <label className="block text-[12px] font-medium text-[#202223] mb-1">
                      Weight
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={variantDraft.weight ?? ''}
                      onChange={(e) =>
                        setVariantDraft({
                          ...variantDraft,
                          weight: e.target.value === '' ? null : parseFloat(e.target.value),
                        })
                      }
                      placeholder="0.0"
                      className="no-spinner w-full px-3 py-1.5 rounded-lg border border-[#d2d5d8] text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#202223] mb-1">
                      Unit
                    </label>
                    <div className="relative">
                      <select
                        value={variantDraft.weightUnit || 'kg'}
                        onChange={(e) =>
                          setVariantDraft({ ...variantDraft, weightUnit: e.target.value })
                        }
                        className="w-full appearance-none pl-3 pr-8 py-1.5 rounded-lg border border-[#d2d5d8] bg-white text-[13px] text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                      >
                        <option value="kg">kg</option>
                        <option value="g">g</option>
                        <option value="lb">lb</option>
                        <option value="oz">oz</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      {collectionsOpen && collectionsMenuPos && (
        <AdminPortal>
          <div
            ref={collectionsMenuRef}
            style={{
              top: collectionsMenuPos.top,
              left: collectionsMenuPos.left,
              width: collectionsMenuPos.width,
            }}
            className="fixed z-[120] rounded-xl border border-[#e1e3e5] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.14)] overflow-hidden"
          >
            <div className="p-2 border-b border-[#e1e3e5] flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#6d7175] shrink-0" />
              <input
                type="text"
                autoFocus
                value={collectionSearch}
                onChange={(e) => setCollectionSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && collectionSearch.trim()) {
                    e.preventDefault();
                    const exact = collectionsList.find(
                      (c: any) =>
                        c.title.toLowerCase() === collectionSearch.trim().toLowerCase()
                    );
                    if (exact) {
                      setSelectedCollections((prev) =>
                        prev.includes(exact.id) ? prev : [...prev, exact.id]
                      );
                      setCollectionSearch('');
                    } else {
                      handleCreateCollectionQuick(collectionSearch);
                    }
                  }
                }}
                placeholder="Search or add collections"
                className="w-full text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none"
              />
            </div>
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {(() => {
                const q = collectionSearch.trim().toLowerCase();
                const filtered = collectionsList.filter((c: any) =>
                  q ? c.title.toLowerCase().includes(q) : true
                );
                return filtered.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-[#6d7175]">No matching collections</p>
                ) : (
                  filtered.map((col: any) => {
                    const checked = selectedCollections.includes(col.id);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setSelectedCollections((prev) =>
                            checked ? prev.filter((id) => id !== col.id) : [...prev, col.id]
                          );
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${checked
                          ? 'bg-[#f1f2f4] font-semibold text-[#202223]'
                          : 'text-[#202223] hover:bg-[#f6f6f7]'
                          }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked
                            ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white'
                            : 'bg-white border-[#c9cccf] text-transparent'
                            }`}
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                        <span className="truncate">{col.title}</span>
                      </button>
                    );
                  })
                );
              })()}
            </div>
            <button
              type="button"
              disabled={creatingCollection}
              onClick={() => {
                if (collectionSearch.trim()) {
                  handleCreateCollectionQuick(collectionSearch);
                } else {
                  const name = window.prompt('New collection title');
                  if (name?.trim()) handleCreateCollectionQuick(name);
                }
              }}
              className="w-full px-3 py-2.5 border-t border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4 text-[#6d7175]" />
              <span>
                {creatingCollection
                  ? 'Adding...'
                  : collectionSearch.trim()
                    ? `Add "${collectionSearch.trim()}"`
                    : 'Add new collection'}
              </span>
            </button>
          </div>
        </AdminPortal>
      )}

      {tagsOpen && tagsMenuPos && (
        <AdminPortal>
          <div
            ref={tagsMenuRef}
            style={{
              top: tagsMenuPos.top,
              left: tagsMenuPos.left,
              width: tagsMenuPos.width,
            }}
            className="fixed z-[120] rounded-xl border border-[#e1e3e5] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.14)] overflow-hidden"
          >
            <div className="p-2 border-b border-[#e1e3e5] flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#6d7175] shrink-0" />
              <input
                type="text"
                autoFocus
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ',') && tagSearch.trim()) {
                    e.preventDefault();
                    const nextTag = tagSearch.trim().replace(/,$/, '');
                    if (nextTag) {
                      setTags((prev) => (prev.includes(nextTag) ? prev : [...prev, nextTag]));
                      setAvailableTags((prev) =>
                        Array.from(new Set([...prev, nextTag])).sort((a, b) => a.localeCompare(b))
                      );
                      setTagSearch('');
                    }
                  }
                }}
                placeholder="Search or add tags"
                className="w-full text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none"
              />
            </div>
            <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
              {(() => {
                const q = tagSearch.trim().toLowerCase();
                const allKnown = Array.from(new Set([...availableTags, ...tags])).sort((a, b) =>
                  a.localeCompare(b)
                );
                const filtered = allKnown.filter((t) => (q ? t.toLowerCase().includes(q) : true));
                return filtered.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-[#6d7175]">
                    {tagSearch.trim() ? 'Press Enter to add this tag' : 'No tags yet'}
                  </p>
                ) : (
                  filtered.map((t) => {
                    const checked = tags.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTags((prev) =>
                            checked ? prev.filter((item) => item !== t) : [...prev, t]
                          );
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2.5 transition-colors cursor-pointer ${checked
                          ? 'bg-[#f1f2f4] font-semibold text-[#202223]'
                          : 'text-[#202223] hover:bg-[#f6f6f7]'
                          }`}
                      >
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked
                            ? 'bg-[#1a1a1a] border-[#1a1a1a] text-white'
                            : 'bg-white border-[#c9cccf] text-transparent'
                            }`}
                        >
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                        <span className="truncate">{t}</span>
                      </button>
                    );
                  })
                );
              })()}
            </div>
            {tagSearch.trim() &&
              !Array.from(new Set([...availableTags, ...tags])).some(
                (t) => t.toLowerCase() === tagSearch.trim().toLowerCase()
              ) && (
                <button
                  type="button"
                  onClick={() => {
                    const nextTag = tagSearch.trim();
                    setTags((prev) => (prev.includes(nextTag) ? prev : [...prev, nextTag]));
                    setAvailableTags((prev) =>
                      Array.from(new Set([...prev, nextTag])).sort((a, b) => a.localeCompare(b))
                    );
                    setTagSearch('');
                  }}
                  className="w-full px-3 py-2.5 border-t border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4 text-[#6d7175]" />
                  <span>Add &ldquo;{tagSearch.trim()}&rdquo;</span>
                </button>
              )}
          </div>
        </AdminPortal>
      )}

      {vendorDropdownOpen && vendorMenuPos && (
        <AdminPortal>
          <div
            ref={vendorMenuRef}
            style={{
              top: vendorMenuPos.top,
              left: vendorMenuPos.left,
              width: vendorMenuPos.width,
            }}
            className="fixed z-[120] rounded-xl border border-[#e1e3e5] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)] py-1.5 max-h-56 overflow-y-auto"
          >
            {(() => {
              const q = vendor.trim().toLowerCase();
              const filtered = availableVendors.filter((v) =>
                q ? v.toLowerCase().includes(q) : true
              );
              const exactMatch = availableVendors.some(
                (v) => v.toLowerCase() === vendor.trim().toLowerCase()
              );
              return (
                <>
                  {filtered.map((item) => {
                    const isSelected = vendor.trim().toLowerCase() === item.toLowerCase();
                    return (
                      <div
                        key={item}
                        className={`group flex items-center justify-between px-2 py-1 hover:bg-[#f6f6f7] ${isSelected ? 'bg-[#f6f6f7]' : ''
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setVendor(item);
                            setVendorDropdownOpen(false);
                          }}
                          className={`flex-1 text-left px-1 py-0.5 text-xs flex items-center gap-1.5 cursor-pointer truncate ${isSelected ? 'font-semibold text-[#202223]' : 'text-[#202223]'
                            }`}
                        >
                          <span className="truncate">{item}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#1a1a1a] shrink-0" />}
                        </button>
                        <button
                          type="button"
                          title={`Remove ${item}`}
                          aria-label={`Remove ${item}`}
                          onClick={async (e) => {
                            e.stopPropagation();
                            setAvailableVendors((prev) => prev.filter((v) => v !== item));
                            if (vendor.trim().toLowerCase() === item.toLowerCase()) {
                              setVendor('');
                            }
                            try {
                              await fetch(
                                `/api/admin/vendors?name=${encodeURIComponent(item)}`,
                                { method: 'DELETE' }
                              );
                            } catch {
                              // ignore network errors
                            }
                          }}
                          className="p-1 rounded text-[#8c9196] hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                  {vendor.trim() && !exactMatch && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = vendor.trim();
                        setAvailableVendors((prev) =>
                          Array.from(new Set([...prev, next])).sort((a, b) => a.localeCompare(b))
                        );
                        setVendor(next);
                        setVendorDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-medium text-[#005bd3] hover:bg-[#f6f6f7] flex items-center gap-1.5 border-t border-[#f1f2f4] mt-1 pt-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add &ldquo;{vendor.trim()}&rdquo;</span>
                    </button>
                  )}
                  {filtered.length === 0 && !vendor.trim() && (
                    <div className="px-3 py-2 text-xs text-[#6d7175]">
                      Type a vendor name to add it.
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </AdminPortal>
      )}

      {
        bulkMenuOpen && bulkMenuPos && (
          <AdminPortal>
            <div
              ref={bulkMenuRef}
              style={{ top: bulkMenuPos.top, right: bulkMenuPos.right }}
              className="fixed z-[120] w-72 rounded-xl border border-[#e1e3e5] bg-white shadow-[0_12px_32px_rgba(0,0,0,0.12)] p-3.5 space-y-3"
            >
              <div className="space-y-1.5">
                <label className="block text-[11px] font-semibold text-[#202223]">
                  Set price
                </label>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#202223]">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={bulkPriceValue}
                      onChange={(e) => setBulkPriceValue(e.target.value)}
                      className="no-spinner w-full h-8 pl-6 pr-2 text-xs text-[#202223] border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyBulkPrice();
                      setBulkMenuOpen(false);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#1a1a1a] hover:bg-[#303030] text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 pt-2.5 border-t border-[#e1e3e5]">
                <label className="block text-[11px] font-semibold text-[#202223]">
                  Set quantity
                </label>
                {locations.length > 0 && (
                  <div className="relative">
                    <select
                      value={
                        bulkLocationId ||
                        locations.find((l) => l.isDefault)?.id ||
                        locations[0]?.id ||
                        ''
                      }
                      onChange={(e) => setBulkLocationId(e.target.value)}
                      className="w-full h-8 appearance-none pl-2.5 pr-7 text-xs text-[#202223] bg-white border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name}
                          {loc.isDefault ? ' (Default)' : ''}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="1"
                    min="0"
                    placeholder="0"
                    value={bulkInventoryValue}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                        e.preventDefault();
                        const cur = parseInt(bulkInventoryValue || '0', 10) || 0;
                        const next = Math.max(0, cur + (e.key === 'ArrowUp' ? 1 : -1));
                        setBulkInventoryValue(String(next));
                      }
                    }}
                    onChange={(e) => setBulkInventoryValue(e.target.value)}
                    className="no-spinner flex-1 h-8 px-2.5 text-xs text-[#202223] border border-[#c9cccf] rounded-lg focus:outline-none focus:border-[#1a1a1a]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      handleApplyBulkInventory();
                      setBulkMenuOpen(false);
                    }}
                    className="h-8 px-3 rounded-lg bg-[#1a1a1a] hover:bg-[#303030] text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                  >
                    Apply
                  </button>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#e1e3e5] flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setVariants((prev) =>
                      prev.map((v, i) =>
                        selectedVariantIndices.includes(i) ? { ...v, status: 'ACTIVE' } : v
                      )
                    );
                    setBulkMenuOpen(false);
                  }}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#202223] cursor-pointer"
                >
                  Set active
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVariants((prev) =>
                      prev.map((v, i) =>
                        selectedVariantIndices.includes(i) ? { ...v, status: 'DISABLED' } : v
                      )
                    );
                    setBulkMenuOpen(false);
                  }}
                  className="flex-1 h-8 px-2.5 rounded-lg border border-[#d2d5d8] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#6d7175] hover:text-[#202223] cursor-pointer"
                >
                  Set disabled
                </button>
              </div>
            </div>
          </AdminPortal>
        )
      }

      {
        priceTooltip && (
          <AdminPortal>
            <div
              className={`fixed z-[120] -translate-x-1/2 ${priceTooltip.below ? '' : '-translate-y-full'
                } px-3 py-2 rounded-xl bg-white text-[#202223] text-[11px] font-medium leading-relaxed shadow-[0_10px_30px_rgba(0,0,0,0.14)] border border-neutral-200 pointer-events-none w-max max-w-[240px] whitespace-normal text-left animate-in fade-in duration-100`}
              style={{ top: priceTooltip.top, left: priceTooltip.left }}
            >
              {priceTooltip.text}
              {priceTooltip.below ? (
                <div className="absolute -top-[7px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-l border-t border-neutral-200" />
              ) : (
                <div className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-r border-b border-neutral-200" />
              )}
            </div>
          </AdminPortal>
        )
      }
    </div>
  );
}
