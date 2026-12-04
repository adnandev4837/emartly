'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useAdminHref, useAdminStoreSlug } from '@/components/admin/AdminRouteContext';
import {
  Smartphone,
  Tablet,
  Monitor,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronRight,
  Plus,
  Check,
  ExternalLink,
  Palette,
  Sliders,
  X,
  Sparkles,
  RefreshCw,
  ArrowLeft,
  Layers,
  History,
  Grid,
  Image as ImageIcon,
  Type,
  Search,
  ShoppingCart,
  ShoppingBag,
  Package,
  Megaphone,
  Menu as MenuIcon,
  HelpCircle,
  Star,
  Award,
  Mail,
  Maximize,
  Video,
  PanelBottom,
  PanelTop,
  Code,
  FileText,
  CheckCircle2,
  AlertCircle,
  Database,
  Undo2,
  Layout,
  AlignLeft,
  MousePointerClick,
  Columns,
  Maximize2,
  Minus,
  Compass,
  LayoutGrid,
  Images,
  Tag,
  MoveVertical,
} from 'lucide-react';
import { SECTION_REGISTRY } from '@/services/themeRegistry';
import { BLOCK_REGISTRY, BLOCK_CATEGORIES, BlockDefinition } from '@/services/blockRegistry';
import ImageUploadField from '@/components/admin/ui/ImageUploadField';
import {
  ThemeFullPayload,
  ThemeSectionInstance,
  PageTemplateInstance,
  CustomSectionTemplateInstance,
  ThemeVersionInstance,
  AnnouncementItem,
  HeaderBlock,
  FooterColumnBlock,
  FooterColumnItem,
  SocialMediaLink,
} from '@/types/theme';
import SocialIcon, { SOCIAL_PLATFORMS } from '@/components/storefront/SocialIcon';
import PaymentBadge, { PAYMENT_PROVIDERS } from '@/components/storefront/PaymentBadge';
import AddSectionModal from './builder/AddSectionModal';
import AddElementModal from './builder/AddElementModal';
import { AdminPortal } from '@/components/admin/ui/AdminPortal';
import SectionSettingsPanel from './builder/SectionSettingsPanel';
import ColumnSettingsPanel from './builder/ColumnSettingsPanel';
import ElementSettingsPanel from './builder/ElementSettingsPanel';
import TestimonialsSettingsPanel from './builder/TestimonialsSettingsPanel';
import {
  normalizeSectionColumns,
  createDefaultColumn,
  createDefaultElement,
  generateId,
  BlankLayoutPreset,
  BLANK_LAYOUT_PRESETS,
} from '@/services/flexibleSectionHelper';
import { FlexibleColumn, FlexibleElement } from '@/types/theme';

interface ThemeCustomizerProps {
  initialThemeData: ThemeFullPayload;
  collections: Array<{ id: string; title: string; handle: string }>;
}

export default function ThemeCustomizer({ initialThemeData, collections }: ThemeCustomizerProps) {
  const storeSlug = useAdminStoreSlug();
  const buildAdminHref = useAdminHref();
  const [themeData, setThemeData] = useState<ThemeFullPayload>(initialThemeData);
  const [activeTab, setActiveTab] = useState<'widgets' | 'sections' | 'settings'>('sections');
  const [addSectionTab, setAddSectionTab] = useState<'prebuilt' | 'blank'>('blank');
  const [insertAboveSectionId, setInsertAboveSectionId] = useState<string | null>(null);
  const [widgetSearchQuery, setWidgetSearchQuery] = useState('');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Active template
  const [activeTemplateId, setActiveTemplateId] = useState<string>(
    initialThemeData.activeTemplateId || initialThemeData.templates[0]?.id || ''
  );

  const activeTemplate = useMemo(() => {
    return themeData.templates.find((t) => t.id === activeTemplateId) || themeData.templates[0];
  }, [themeData.templates, activeTemplateId]);

  const templateSections = useMemo(() => {
    return activeTemplate?.sections || [];
  }, [activeTemplate]);

  // Selected section or block
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    templateSections[0]?.id || null
  );
  const [selectedBlockIdx, setSelectedBlockIdx] = useState<number | null>(null);
  const [selectedSlideBlockIdx, setSelectedSlideBlockIdx] = useState<number | null>(null);
  const [selectedColumnIdx, setSelectedColumnIdx] = useState<number | null>(null);
  const [selectedElementIdx, setSelectedElementIdx] = useState<number | null>(null);
  const [isHeaderGroupOpen, setIsHeaderGroupOpen] = useState(true);
  const [isFooterOpen, setIsFooterOpen] = useState(false);

  // Section Inspector Sub-tab: 'content' | 'style'
  const [inspectorSubTab, setInspectorSubTab] = useState<'content' | 'style'>('content');

  // Modals & Drawers
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [isAddElementOpen, setIsAddElementOpen] = useState(false);
  const [isAddBlockOpen, setIsAddBlockOpen] = useState(false);
  const [isCreateTemplateOpen, setIsCreateTemplateOpen] = useState(false);
  const [isVersionHistoryOpen, setIsVersionHistoryOpen] = useState(false);

  // Status & feedback
  const [isPublishing, setIsPublishing] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'published'>('idle');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);

  // Section catalog search
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('all');

  // Block catalog search & category
  const [blockCatalogSearch, setBlockCatalogSearch] = useState('');
  const [blockCatalogCategory, setBlockCatalogCategory] = useState<string>('all');

  // New Template form state
  const [newTemplateForm, setNewTemplateForm] = useState({
    name: '',
    pageType: 'product',
    handle: '',
    cloneFromId: '',
  });

  // New Custom Section form state
  const [customSectionForm, setCustomSectionForm] = useState({
    name: 'Featured Architecture Spotlight',
    handle: 'featured-spotlight',
    category: 'Custom',
    description: 'Bespoke showcase with rich typography, imagery, and call to action.',
    bgColor: '#FFFFFF',
    layout: 'stack',
    paddingY: 'py-16',
    containerWidth: 'max-w-7xl',
    blocks: [
      { id: 'b1', type: 'subheading', text: 'SPRING 2026 EDITION', alignment: 'center' },
      { id: 'b2', type: 'heading', text: 'Sculptural Clarity & Purpose', alignment: 'center' },
      { id: 'b3', type: 'text', content: 'Crafted from sustainable monolithic minerals, balancing density with refined tactile elegance.', alignment: 'center' },
      { id: 'b4', type: 'button', text: 'Explore Studio Catalog', linkUrl: '/collections/all', alignment: 'center' },
    ],
  });

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const selectedSection = templateSections.find((s) => s.id === selectedSectionId);
  const sectionDefinition = selectedSection ? SECTION_REGISTRY[selectedSection.sectionType] : null;

  const selectedColumns: FlexibleColumn[] = useMemo(() => {
    if (!selectedSection) return [];
    return normalizeSectionColumns(selectedSection);
  }, [selectedSection]);

  const activeColumn: FlexibleColumn | null = useMemo(() => {
    if (selectedColumnIdx === null || !selectedColumns[selectedColumnIdx]) return null;
    return selectedColumns[selectedColumnIdx];
  }, [selectedColumns, selectedColumnIdx]);

  const activeElement: FlexibleElement | null = useMemo(() => {
    if (!activeColumn || selectedElementIdx === null) return null;
    return activeColumn.elements?.[selectedElementIdx] || null;
  }, [activeColumn, selectedElementIdx]);

  // Real-time synchronization: post current draft state directly to preview iframe
  const postSyncToPreview = useCallback(
    (customSections?: ThemeSectionInstance[], customSettings?: any) => {
      if (!iframeRef.current?.contentWindow) return;
      const sectionsToSend = customSections || templateSections;
      const settingsToSend = customSettings || themeData.settings;
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'AURA_PREVIEW_SYNC',
          template: activeTemplate.handle,
          sections: sectionsToSend,
          settings: settingsToSend,
        },
        '*'
      );
    },
    [activeTemplate.handle, templateSections, themeData.settings]
  );

  // Automatically push updates to preview iframe whenever template sections or theme settings change
  useEffect(() => {
    postSyncToPreview();
  }, [templateSections, themeData.settings, postSyncToPreview]);

  // Smooth scroll preview to selected section
  useEffect(() => {
    if (selectedSectionId && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        { type: 'AURA_SCROLL_TO_SECTION', sectionId: selectedSectionId },
        '*'
      );
    }
  }, [selectedSectionId]);

  // Smooth scroll preview to selected block
  useEffect(() => {
    if (
      selectedSection &&
      selectedBlockIdx !== null &&
      selectedSection.blocks?.[selectedBlockIdx]?.id &&
      iframeRef.current?.contentWindow
    ) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'AURA_SCROLL_TO_BLOCK',
          sectionId: selectedSection.id,
          blockId: selectedSection.blocks[selectedBlockIdx].id,
        },
        '*'
      );
    }
  }, [selectedBlockIdx, selectedSection]);

  // Smooth scroll preview to selected column
  useEffect(() => {
    if (selectedSectionId && selectedColumnIdx !== null && activeColumn && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'AURA_SCROLL_TO_COLUMN',
          sectionId: selectedSectionId,
          columnId: activeColumn.id,
        },
        '*'
      );
    }
  }, [selectedSectionId, selectedColumnIdx, activeColumn]);

  // Smooth scroll preview to selected element
  useEffect(() => {
    if (
      selectedSectionId &&
      activeColumn &&
      selectedElementIdx !== null &&
      activeElement &&
      iframeRef.current?.contentWindow
    ) {
      iframeRef.current.contentWindow.postMessage(
        {
          type: 'AURA_SCROLL_TO_ELEMENT',
          sectionId: selectedSectionId,
          columnId: activeColumn.id,
          elementId: activeElement.id,
        },
        '*'
      );
    }
  }, [selectedSectionId, activeColumn, selectedElementIdx, activeElement]);

  // Listen to postMessage from preview iframe for handshake and click-to-select
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;

      if (event.data.type === 'AURA_PREVIEW_READY') {
        postSyncToPreview();
        if (selectedSectionId && iframeRef.current?.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            { type: 'AURA_SCROLL_TO_SECTION', sectionId: selectedSectionId },
            '*'
          );
        }
      } else if (event.data.type === 'AURA_ELEMENT_SELECTED') {
        const { sectionId, columnId, elementId } = event.data;
        const exists = templateSections.find((s) => s.id === sectionId);
        if (exists) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(exists);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            setSelectedColumnIdx(cIdx);
            const eIdx = (cols[cIdx].elements || []).findIndex((e) => e.id === elementId);
            setSelectedElementIdx(eIdx >= 0 ? eIdx : null);
          } else {
            setSelectedColumnIdx(null);
            setSelectedElementIdx(null);
          }
          setActiveTab('sections');
        }
      } else if (event.data.type === 'AURA_COLUMN_SELECTED') {
        const { sectionId, columnId } = event.data;
        const exists = templateSections.find((s) => s.id === sectionId);
        if (exists) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(exists);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          setSelectedColumnIdx(cIdx >= 0 ? cIdx : null);
          setSelectedElementIdx(null);
          setActiveTab('sections');
        }
      } else if (event.data.type === 'AURA_SECTION_SELECTED') {
        const secId = event.data.sectionId;
        if (secId === 'header' || secId === 'announcement-bar' || secId === 'footer') {
          setSelectedSectionId(secId);
          setSelectedBlockIdx(null);
          setSelectedSlideBlockIdx(null);
          setSelectedColumnIdx(null);
          setSelectedElementIdx(null);
          setActiveTab('sections');
        } else {
          const exists = templateSections.find((s) => s.id === secId);
          if (exists) {
            setSelectedSectionId(secId);
            setSelectedBlockIdx(null);
            setSelectedSlideBlockIdx(null);
            setSelectedColumnIdx(null);
            setSelectedElementIdx(null);
            setActiveTab('sections');
          }
        }
      } else if (event.data.type === 'AURA_BLOCK_SELECTED') {
        const secId = event.data.sectionId;
        const blkId = event.data.blockId;
        const exists = templateSections.find((s) => s.id === secId);
        if (exists) {
          setSelectedSectionId(secId);
          const bIdx = exists.blocks?.findIndex((b: any) => b.id === blkId);
          if (bIdx !== undefined && bIdx >= 0) {
            setSelectedBlockIdx(bIdx);
          } else {
            setSelectedBlockIdx(null);
          }
          setActiveTab('sections');
        }
      } else if (event.data.type === 'AURA_ACTION_OPEN_ADD_SECTION') {
        setAddSectionTab('blank');
        setInsertAboveSectionId(null);
        setIsAddSectionOpen(true);
      } else if (event.data.type === 'AURA_ACTION_OPEN_TEMPLATES') {
        setAddSectionTab('prebuilt');
        setInsertAboveSectionId(null);
        setIsAddSectionOpen(true);
      } else if (event.data.type === 'AURA_ACTION_ADD_SECTION_ABOVE') {
        const secId = event.data.sectionId;
        setInsertAboveSectionId(secId);
        setAddSectionTab('blank');
        setIsAddSectionOpen(true);
      } else if (event.data.type === 'AURA_ACTION_DUPLICATE_SECTION') {
        const secId = event.data.sectionId;
        if (secId) handleDuplicateSection(secId);
      } else if (event.data.type === 'AURA_ACTION_DELETE_SECTION') {
        const secId = event.data.sectionId;
        if (secId) handleDeleteSection(secId);
      } else if (event.data.type === 'AURA_ACTION_ADD_COLUMN_TO_SECTION') {
        const secId = event.data.sectionId;
        const sec = templateSections.find((s) => s.id === secId);
        if (sec) {
          setSelectedSectionId(secId);
          const cols = normalizeSectionColumns(sec);
          const newCol = createDefaultColumn(`Column #${cols.length + 1}`, '50%');
          const newCols = [...cols, newCol];
          const updated = { ...sec, blocks: newCols };
          updateTemplateSections(templateSections.map((s) => (s.id === secId ? updated : s)));
          setSelectedColumnIdx(newCols.length - 1);
          setSelectedElementIdx(null);
          setActiveTab('sections');
        }
      } else if (event.data.type === 'AURA_ACTION_ADD_ELEMENT_TO_COLUMN') {
        const { sectionId, columnId } = event.data;
        const sec = templateSections.find((s) => s.id === sectionId);
        if (sec) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(sec);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            setSelectedColumnIdx(cIdx);
            setSelectedElementIdx(null);
            setIsAddElementOpen(true);
            setActiveTab('sections');
          }
        }
      } else if (event.data.type === 'AURA_ACTION_DUPLICATE_COLUMN') {
        const { sectionId, columnId } = event.data;
        const sec = templateSections.find((s) => s.id === sectionId);
        if (sec) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(sec);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            const orig = cols[cIdx];
            const dup: FlexibleColumn = {
              ...orig,
              id: generateId('col'),
              title: `${orig.title || 'Column'} (Copy)`,
              elements: (orig.elements || []).map((el) => ({ ...el, id: generateId('el'), settings: { ...el.settings } })),
            };
            const newCols = [...cols];
            newCols.splice(cIdx + 1, 0, dup);
            const updated = { ...sec, blocks: newCols };
            updateTemplateSections(templateSections.map((s) => (s.id === sectionId ? updated : s)));
            setSelectedColumnIdx(cIdx + 1);
            setSelectedElementIdx(null);
          }
        }
      } else if (event.data.type === 'AURA_ACTION_DELETE_COLUMN') {
        const { sectionId, columnId } = event.data;
        const sec = templateSections.find((s) => s.id === sectionId);
        if (sec) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(sec);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            const newCols = cols.filter((_, idx) => idx !== cIdx);
            const updated = { ...sec, blocks: newCols };
            updateTemplateSections(templateSections.map((s) => (s.id === sectionId ? updated : s)));
            setSelectedColumnIdx(null);
            setSelectedElementIdx(null);
          }
        }
      } else if (event.data.type === 'AURA_ACTION_DUPLICATE_ELEMENT') {
        const { sectionId, columnId, elementId } = event.data;
        const sec = templateSections.find((s) => s.id === sectionId);
        if (sec) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(sec);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            setSelectedColumnIdx(cIdx);
            const col = { ...cols[cIdx] };
            const els = [...(col.elements || [])];
            const eIdx = els.findIndex((e) => e.id === elementId);
            if (eIdx >= 0) {
              const orig = els[eIdx];
              const dup: FlexibleElement = { ...orig, id: generateId('el'), settings: { ...orig.settings } };
              els.splice(eIdx + 1, 0, dup);
              col.elements = els;
              const newCols = [...cols];
              newCols[cIdx] = col;
              const updated = { ...sec, blocks: newCols };
              updateTemplateSections(templateSections.map((s) => (s.id === sectionId ? updated : s)));
              setSelectedElementIdx(eIdx + 1);
            }
          }
        }
      } else if (event.data.type === 'AURA_ACTION_DELETE_ELEMENT') {
        const { sectionId, columnId, elementId } = event.data;
        const sec = templateSections.find((s) => s.id === sectionId);
        if (sec) {
          setSelectedSectionId(sectionId);
          const cols = normalizeSectionColumns(sec);
          const cIdx = cols.findIndex((c) => c.id === columnId);
          if (cIdx >= 0) {
            setSelectedColumnIdx(cIdx);
            const col = { ...cols[cIdx] };
            const els = (col.elements || []).filter((e) => e.id !== elementId);
            col.elements = els;
            const newCols = [...cols];
            newCols[cIdx] = col;
            const updated = { ...sec, blocks: newCols };
            updateTemplateSections(templateSections.map((s) => (s.id === sectionId ? updated : s)));
            setSelectedElementIdx(null);
          }
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [templateSections, postSyncToPreview, selectedSectionId]);

  // When active template changes, select first section
  useEffect(() => {
    if (templateSections.length > 0) {
      setSelectedSectionId(templateSections[0].id);
      setSelectedBlockIdx(null);
    } else {
      setSelectedSectionId(null);
      setSelectedBlockIdx(null);
    }
    setPreviewKey((k) => k + 1);
  }, [activeTemplateId]);

  // Helper to update active template's sections in memory and immediately sync live preview
  const updateTemplateSections = (newSections: ThemeSectionInstance[]) => {
    setThemeData((prev) => ({
      ...prev,
      templates: prev.templates.map((t) =>
        t.id === activeTemplate.id ? { ...t, sections: newSections } : t
      ),
    }));
    setHasUnsavedChanges(true);
    postSyncToPreview(newSections);
  };

  // Publish Live
  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      // 1. Persist current global theme settings
      await fetch('/api/admin/theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          settings: themeData.settings,
        }),
      });

      // 2. Persist all template sections (including columns and elements)
      await Promise.all(
        templateSections.map((sec) =>
          fetch(`/api/admin/theme/sections/${sec.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              settings: sec.settings,
              blocks: sec.blocks,
              isVisible: sec.isVisible,
              position: sec.position,
            }),
          })
        )
      );

      // 3. Publish live theme version
      const res = await fetch('/api/admin/theme/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          versionName: `Release v${themeData.versions.length + 1}`,
          notes: `Published from customizer for template "${activeTemplate?.name}"`,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setThemeData((prev) => ({
          ...prev,
          isDraft: false,
          versions: [data.version, ...prev.versions],
        }));
        setHasUnsavedChanges(false);
        setSaveStatus('published');
        setPreviewKey((k) => k + 1);
        setTimeout(() => setSaveStatus('idle'), 3000);
      }
    } catch {
      alert('Failed to publish theme.');
    } finally {
      setIsPublishing(false);
    }
  };

  // -------------------------------------------------------------
  // FLEXIBLE SECTIONS, COLUMNS & ELEMENTS HANDLERS
  // -------------------------------------------------------------
  const handleUpdateSection = (updated: ThemeSectionInstance) => {
    const newSections = templateSections.map((s) => (s.id === updated.id ? updated : s));
    updateTemplateSections(newSections);
  };

  const handleUpdateColumn = (updatedColumn: FlexibleColumn) => {
    if (!selectedSection || selectedColumnIdx === null) return;
    const newColumns = [...selectedColumns];
    newColumns[selectedColumnIdx] = updatedColumn;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
  };

  const handleUpdateElement = (updatedElement: FlexibleElement) => {
    if (!selectedSection || selectedColumnIdx === null || selectedElementIdx === null) return;
    const newColumns = [...selectedColumns];
    const col = { ...newColumns[selectedColumnIdx] };
    const newElements = [...(col.elements || [])];
    newElements[selectedElementIdx] = updatedElement;
    col.elements = newElements;
    newColumns[selectedColumnIdx] = col;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
  };

  const handleAddColumn = () => {
    if (!selectedSection) return;
    const newCol = createDefaultColumn(`Column #${selectedColumns.length + 1}`, '50%');
    const newColumns = [...selectedColumns, newCol];
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedColumnIdx(newColumns.length - 1);
    setSelectedElementIdx(null);
  };

  const handleRemoveColumn = (colIdx: number) => {
    if (!selectedSection) return;
    const newColumns = selectedColumns.filter((_, idx) => idx !== colIdx);
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    if (selectedColumnIdx === colIdx) {
      setSelectedColumnIdx(null);
      setSelectedElementIdx(null);
    } else if (selectedColumnIdx !== null && selectedColumnIdx > colIdx) {
      setSelectedColumnIdx(selectedColumnIdx - 1);
    }
  };

  const handleDuplicateColumn = (colIdx: number) => {
    if (!selectedSection || !selectedColumns[colIdx]) return;
    const orig = selectedColumns[colIdx];
    const dup: FlexibleColumn = {
      ...orig,
      id: generateId('col'),
      title: `${orig.title || 'Column'} (Copy)`,
      elements: (orig.elements || []).map((el) => ({
        ...el,
        id: generateId('el'),
        settings: { ...el.settings },
      })),
    };
    const newColumns = [...selectedColumns];
    newColumns.splice(colIdx + 1, 0, dup);
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedColumnIdx(colIdx + 1);
    setSelectedElementIdx(null);
  };

  const handleReorderColumns = (fromIdx: number, toIdx: number) => {
    if (!selectedSection) return;
    const newColumns = [...selectedColumns];
    const [moved] = newColumns.splice(fromIdx, 1);
    newColumns.splice(toIdx, 0, moved);
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedColumnIdx(toIdx);
  };

  const handleAddElement = (type: string) => {
    if (!selectedSection || selectedColumnIdx === null) return;
    const newEl = createDefaultElement(type);
    const newColumns = [...selectedColumns];
    const col = { ...newColumns[selectedColumnIdx] };
    const newElements = [...(col.elements || []), newEl];
    col.elements = newElements;
    newColumns[selectedColumnIdx] = col;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedElementIdx(newElements.length - 1);
    setIsAddElementOpen(false);
  };

  const handleRemoveElement = (elIdx: number) => {
    if (!selectedSection || selectedColumnIdx === null) return;
    const newColumns = [...selectedColumns];
    const col = { ...newColumns[selectedColumnIdx] };
    col.elements = (col.elements || []).filter((_, idx) => idx !== elIdx);
    newColumns[selectedColumnIdx] = col;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    if (selectedElementIdx === elIdx) {
      setSelectedElementIdx(null);
    } else if (selectedElementIdx !== null && selectedElementIdx > elIdx) {
      setSelectedElementIdx(selectedElementIdx - 1);
    }
  };

  const handleDuplicateElement = (elIdx: number) => {
    if (!selectedSection || selectedColumnIdx === null) return;
    const newColumns = [...selectedColumns];
    const col = { ...newColumns[selectedColumnIdx] };
    const elements = [...(col.elements || [])];
    const orig = elements[elIdx];
    if (!orig) return;
    const dup: FlexibleElement = {
      ...orig,
      id: generateId('el'),
      settings: { ...orig.settings },
    };
    elements.splice(elIdx + 1, 0, dup);
    col.elements = elements;
    newColumns[selectedColumnIdx] = col;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedElementIdx(elIdx + 1);
  };

  const handleReorderElements = (fromIdx: number, toIdx: number) => {
    if (!selectedSection || selectedColumnIdx === null) return;
    const newColumns = [...selectedColumns];
    const col = { ...newColumns[selectedColumnIdx] };
    const elements = [...(col.elements || [])];
    const [moved] = elements.splice(fromIdx, 1);
    elements.splice(toIdx, 0, moved);
    col.elements = elements;
    newColumns[selectedColumnIdx] = col;
    const updatedSection = {
      ...selectedSection,
      blocks: newColumns,
    };
    const newSections = templateSections.map((s) => (s.id === updatedSection.id ? updatedSection : s));
    updateTemplateSections(newSections);
    setSelectedElementIdx(toIdx);
  };

  const handleAddPrebuiltSection = async (sectionType: string) => {
    await handleAddSection(sectionType);
    setIsAddSectionOpen(false);
  };

  const handleAddBlankSection = async (preset: BlankLayoutPreset) => {
    try {
      const initialColumns: FlexibleColumn[] = preset.columns.map((col, idx) => ({
        id: generateId('col'),
        type: 'column',
        title: `Column #${idx + 1}`,
        width: col.width,
        flexGrow: col.flexGrow ?? (col.width === 'auto' ? 1 : 0),
        flexShrink: 0,
        flexBasis: col.flexBasis || (col.width === 'auto' ? 'auto' : col.width),
        minWidth: '0px',
        maxWidth: col.width === 'auto' ? 'none' : col.width,
        verticalAlign: 'start',
        horizontalAlign: 'start',
        gap: 'md',
        padding: 'md',
        bgColor: 'transparent',
        border: 'none',
        borderRadius: 'rounded-2xl',
        elements: [],
      }));

      const res = await fetch('/api/admin/theme/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          templateId: activeTemplate.id,
          sectionType: 'blank',
          initialBlocks: initialColumns,
          initialSettings: {
            title: `Blank (${preset.name})`,
            sectionWidth: 'page',
            layout: 'row',
            paddingY: 'py-16',
            columnGap: 'md',
          },
        }),
      });
      const data = await res.json();
      if (data.success) {
        let updated: ThemeSectionInstance[];
        if (insertAboveSectionId) {
          const targetIdx = templateSections.findIndex((s) => s.id === insertAboveSectionId);
          if (targetIdx >= 0) {
            updated = [...templateSections];
            updated.splice(targetIdx, 0, data.section);
          } else {
            updated = [...templateSections, data.section];
          }
          setInsertAboveSectionId(null);
        } else {
          updated = [...templateSections, data.section];
        }
        updateTemplateSections(updated);
        setSelectedSectionId(data.section.id);
        setSelectedColumnIdx(0);
        setSelectedElementIdx(null);
        setIsAddSectionOpen(false);
        setPreviewKey((k) => k + 1);
      }
    } catch {
      alert('Error adding blank section');
    }
  };
  const handleRestoreVersion = async (versionId: string) => {
    if (!confirm('Are you sure you want to restore this version? Current configuration will be replaced.')) return;
    try {
      const res = await fetch('/api/admin/theme/versions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          versionId,
        }),
      });
      if (res.ok) {
        const updated = await fetch('/api/admin/theme').then((r) => r.json());
        setThemeData(updated);
        setIsVersionHistoryOpen(false);
        setPreviewKey((k) => k + 1);
        alert('Version restored successfully!');
      }
    } catch {
      alert('Failed to restore version.');
    }
  };

  // Toggle Section Visibility
  const toggleVisibility = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedSections = templateSections.map((s) =>
      s.id === id ? { ...s, isVisible: !s.isVisible } : s
    );

    updateTemplateSections(updatedSections);
    const target = updatedSections.find((s) => s.id === id);

    await fetch(`/api/admin/theme/sections/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isVisible: target?.isVisible }),
    });
    setPreviewKey((k) => k + 1);
  };

  // Reorder Sections
  const moveSection = async (index: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= templateSections.length) return;

    const newSections = [...templateSections];
    const [moved] = newSections.splice(index, 1);
    newSections.splice(targetIndex, 0, moved);

    updateTemplateSections(newSections);

    const orderedIds = newSections.map((s) => s.id);
    await fetch('/api/admin/theme/sections', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds }),
    });
    setPreviewKey((k) => k + 1);
  };

  // Add Section to Active Template
  const handleAddSection = async (sectionType: string) => {
    try {
      const res = await fetch('/api/admin/theme/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          templateId: activeTemplate.id,
          sectionType,
        }),
      });
      const data = await res.json();
      if (data.success) {
        let updated: ThemeSectionInstance[];
        if (insertAboveSectionId) {
          const targetIdx = templateSections.findIndex((s) => s.id === insertAboveSectionId);
          if (targetIdx >= 0) {
            updated = [...templateSections];
            updated.splice(targetIdx, 0, data.section);
          } else {
            updated = [...templateSections, data.section];
          }
          setInsertAboveSectionId(null);
        } else {
          updated = [...templateSections, data.section];
        }
        updateTemplateSections(updated);
        setSelectedSectionId(data.section.id);
        setSelectedBlockIdx(null);
        setIsAddSectionOpen(false);
        setPreviewKey((k) => k + 1);
      }
    } catch {
      alert('Error adding section');
    }
  };

  // Delete Section
  const handleDeleteSection = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation?.();
    if (!confirm('Are you sure you want to remove this section?')) return;
    try {
      await fetch(`/api/admin/theme/sections/${id}`, { method: 'DELETE' });
      const filtered = templateSections.filter((s) => s.id !== id);
      updateTemplateSections(filtered);
      if (selectedSectionId === id) {
        setSelectedSectionId(filtered[0]?.id || null);
        setSelectedBlockIdx(null);
      }
      setPreviewKey((k) => k + 1);
    } catch {
      alert('Failed to delete section');
    }
  };

  // Duplicate Section
  const handleDuplicateSection = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation?.();
    try {
      const res = await fetch(`/api/admin/theme/sections/${id}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        const targetIdx = templateSections.findIndex((s) => s.id === id);
        const updated = [...templateSections];
        if (targetIdx >= 0) {
          updated.splice(targetIdx + 1, 0, data.section);
        } else {
          updated.push(data.section);
        }
        updateTemplateSections(updated);
        setSelectedSectionId(data.section.id);
        setSelectedBlockIdx(null);
        setPreviewKey((k) => k + 1);
      }
    } catch {
      alert('Failed to duplicate section');
    }
  };

  // Section Setting Change
  const handleSectionSettingChange = (fieldId: string, value: any) => {
    if (!selectedSection) return;
    const updatedSettings = { ...selectedSection.settings, [fieldId]: value };
    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, settings: updatedSettings } : s
    );
    updateTemplateSections(updatedSections);
  };

  // Block Setting Change
  const handleBlockSettingChange = (blockIdx: number, fieldId: string, value: any) => {
    if (!selectedSection) return;
    const blocks = [...(selectedSection.blocks || [])];
    const current = blocks[blockIdx] || {};

    // Support both flattened and nested settings simultaneously
    const existingSettings =
      typeof current.settings === 'object' && current.settings !== null ? current.settings : {};

    blocks[blockIdx] = {
      ...current,
      [fieldId]: value,
      settings: {
        ...existingSettings,
        [fieldId]: value,
      },
    };

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
  };

  // Smart Add Block: instantiates native block for built-in sections, or opens 25-block modal for custom-section
  const handleAddBlockClick = () => {
    if (!selectedSection) return;

    if (selectedSection.sectionType === 'hero-slider') {
      if (selectedBlockIdx === null) {
        handleAddSlide();
      } else {
        setIsAddBlockOpen(true);
      }
      return;
    }

    const secBlocks = sectionDefinition?.blocks;
    if (
      selectedSection.sectionType !== 'custom-section' &&
      secBlocks &&
      !Array.isArray(secBlocks) &&
      secBlocks.type &&
      secBlocks.type !== 'custom_block'
    ) {
      // Create a native block instance with default values from section definition
      const nativeDefaults: Record<string, any> = {};
      if (Array.isArray(secBlocks.settings)) {
        for (const s of secBlocks.settings) {
          nativeDefaults[s.id] = s.default !== undefined ? s.default : '';
        }
      }
      const newBlockInstance: Record<string, any> = {
        id: `block-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`,
        type: secBlocks.type,
        isVisible: true,
        ...nativeDefaults,
        settings: { ...nativeDefaults },
      };

      const blocks = [...(selectedSection.blocks || []), newBlockInstance];
      const updatedSections = templateSections.map((s) =>
        s.id === selectedSection.id ? { ...s, blocks } : s
      );
      updateTemplateSections(updatedSections);
      setSelectedBlockIdx(blocks.length - 1);
      return;
    }

    // Otherwise open 25-block registry catalog
    setIsAddBlockOpen(true);
  };

  // Helper to ensure legacy slides have blocks array populated
  const ensureSlideBlocks = (slide: any) => {
    if (!slide) return [];
    if (Array.isArray(slide.blocks) && slide.blocks.length > 0) {
      return slide.blocks;
    }
    const legacyBlocks = [
      slide.subheading
        ? {
          id: `b-sub-${slide.id || Date.now()}`,
          type: 'subheading',
          text: slide.subheading,
          uppercase: true,
          textColor: '#FFFFFF',
          marginBottom: 8,
        }
        : null,
      {
        id: `b-head-${slide.id || Date.now()}`,
        type: 'heading',
        text: slide.heading || slide.title || 'Objects of Calm and Architectural Precision',
        level: 'h1',
        fontSize: 'text-3xl sm:text-5xl lg:text-6xl',
        fontFamily: 'serif',
        textColor: '#FFFFFF',
        marginBottom: 16,
      },
      slide.description
        ? {
          id: `b-txt-${slide.id || Date.now()}`,
          type: 'text',
          text: slide.description,
          textColor: '#E5E7EB',
          fontSize: 'text-sm sm:text-base',
          marginBottom: 24,
        }
        : null,
      {
        id: `b-btn-${slide.id || Date.now()}`,
        type: 'button',
        text: slide.buttonText || 'Discover Bestsellers',
        linkUrl: slide.buttonUrl || '/collections/bestsellers',
        style: 'primary',
        bgColor: '#FFFFFF',
        textColor: '#111827',
        borderRadius: '9999px',
      },
      slide.secondaryButtonText
        ? {
          id: `b-secbtn-${slide.id || Date.now()}`,
          type: 'secondary-button',
          text: slide.secondaryButtonText,
          linkUrl: slide.secondaryButtonUrl || '/pages/about-us',
          style: 'secondary',
          textColor: '#FFFFFF',
          borderRadius: '9999px',
        }
        : null,
    ].filter(Boolean);

    return legacyBlocks;
  };

  // --- TESTIMONIALS SPECIFIC HANDLERS ---
  const handleAddTestimonial = () => {
    if (!selectedSection) return;
    let curBlocks: any[] = [];
    if (Array.isArray(selectedSection.blocks)) {
      curBlocks = selectedSection.blocks;
    } else if (typeof selectedSection.blocks === 'string') {
      try {
        curBlocks = JSON.parse(selectedSection.blocks);
      } catch {
        curBlocks = [];
      }
    }
    const newRev = {
      id: `rev-${Date.now().toString().slice(-4)}`,
      name: `Collector #${curBlocks.length + 1}`,
      role: 'Verified Buyer',
      title: 'Exceptional Craftsmanship',
      quote:
        'The balance, proportion, and finish exceeded all expectations. Exceptional design and swift delivery.',
      rating: 5,
      avatarUrl: '',
      verified: true,
      product: '',
    };
    const newBlocks = [...curBlocks, newRev];
    const updated = { ...selectedSection, blocks: newBlocks };
    updateTemplateSections(
      templateSections.map((s) => (s.id === selectedSection.id ? updated : s))
    );
    setSelectedBlockIdx(newBlocks.length - 1);
  };

  const handleDeleteTestimonial = (idx: number, e?: React.MouseEvent) => {
    e?.stopPropagation?.();
    if (!selectedSection) return;
    let curBlocks: any[] = [];
    if (Array.isArray(selectedSection.blocks)) {
      curBlocks = selectedSection.blocks;
    } else if (typeof selectedSection.blocks === 'string') {
      try {
        curBlocks = JSON.parse(selectedSection.blocks);
      } catch {
        curBlocks = [];
      }
    }
    const newBlocks = curBlocks.filter((_, i) => i !== idx);
    const updated = { ...selectedSection, blocks: newBlocks };
    updateTemplateSections(
      templateSections.map((s) => (s.id === selectedSection.id ? updated : s))
    );
    if (selectedBlockIdx === idx) {
      setSelectedBlockIdx(null);
    } else if (selectedBlockIdx !== null && selectedBlockIdx > idx) {
      setSelectedBlockIdx(selectedBlockIdx - 1);
    }
  };

  const handleDuplicateTestimonial = (idx: number, e?: React.MouseEvent) => {
    e?.stopPropagation?.();
    if (!selectedSection) return;
    let curBlocks: any[] = [];
    if (Array.isArray(selectedSection.blocks)) {
      curBlocks = selectedSection.blocks;
    } else if (typeof selectedSection.blocks === 'string') {
      try {
        curBlocks = JSON.parse(selectedSection.blocks);
      } catch {
        curBlocks = [];
      }
    }
    const orig = curBlocks[idx];
    if (!orig) return;
    const dup = {
      ...orig,
      id: `rev-${Date.now().toString().slice(-4)}`,
      name: `${orig.name || 'Collector'} (Copy)`,
    };
    const newBlocks = [...curBlocks];
    newBlocks.splice(idx + 1, 0, dup);
    const updated = { ...selectedSection, blocks: newBlocks };
    updateTemplateSections(
      templateSections.map((s) => (s.id === selectedSection.id ? updated : s))
    );
    setSelectedBlockIdx(idx + 1);
  };

  const handleMoveTestimonial = (fromIdx: number, toIdx: number, e?: React.MouseEvent) => {
    e?.stopPropagation?.();
    if (!selectedSection) return;
    let curBlocks: any[] = [];
    if (Array.isArray(selectedSection.blocks)) {
      curBlocks = selectedSection.blocks;
    } else if (typeof selectedSection.blocks === 'string') {
      try {
        curBlocks = JSON.parse(selectedSection.blocks);
      } catch {
        curBlocks = [];
      }
    }
    const newBlocks = [...curBlocks];
    const [moved] = newBlocks.splice(fromIdx, 1);
    newBlocks.splice(toIdx, 0, moved);
    const updated = { ...selectedSection, blocks: newBlocks };
    updateTemplateSections(
      templateSections.map((s) => (s.id === selectedSection.id ? updated : s))
    );
    setSelectedBlockIdx(toIdx);
  };

  // --- HERO SLIDER SPECIFIC HANDLERS ---
  const handleAddSlide = () => {
    if (!selectedSection) return;
    const newSlideId = `slide-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const newSlide = {
      id: newSlideId,
      type: 'slide',
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1920&q=85',
      overlayOpacity: 40,
      textAlign: 'left',
      blocks: [
        {
          id: `block-${Date.now()}-1`,
          type: 'subheading',
          text: 'New Season Edition',
          uppercase: true,
          textColor: '#FFFFFF',
          marginBottom: 8,
        },
        {
          id: `block-${Date.now()}-2`,
          type: 'heading',
          text: 'Curated Elegance for Mindful Living',
          level: 'h1',
          fontSize: 'text-3xl sm:text-5xl lg:text-6xl',
          fontFamily: 'serif',
          textColor: '#FFFFFF',
          marginBottom: 16,
        },
        {
          id: `block-${Date.now()}-3`,
          type: 'text',
          text: 'Discover timeless architecture, sculpted ceramics, and acoustic excellence.',
          textColor: '#E5E7EB',
          fontSize: 'text-sm sm:text-base',
          marginBottom: 24,
        },
        {
          id: `block-${Date.now()}-4`,
          type: 'button',
          text: 'Explore Collection',
          linkUrl: '/collections/all',
          style: 'primary',
          bgColor: '#FFFFFF',
          textColor: '#111827',
          borderRadius: '9999px',
        },
      ],
    };

    const currentBlocks = [...(selectedSection.blocks || [])];
    currentBlocks.push(newSlide);
    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: currentBlocks } : s
    );
    updateTemplateSections(updatedSections);
    const newIdx = currentBlocks.length - 1;
    setSelectedBlockIdx(newIdx);
    setSelectedSlideBlockIdx(null);
    iframeRef.current?.contentWindow?.postMessage({ type: 'AURA_SELECT_SLIDE', slideIndex: newIdx }, '*');
  };

  const handleSlideSettingChange = (slideIdx: number, field: string, value: any) => {
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    targetSlide[field] = value;
    targetSlide.settings = { ...(targetSlide.settings || {}), [field]: value };
    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
  };

  const handleAddBlockToSlide = (slideIdx: number, blockType: string) => {
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    const currentSlideBlocks = [...ensureSlideBlocks(targetSlide)];

    const blockDef = BLOCK_REGISTRY[blockType];
    const defaults = blockDef ? (blockDef.defaultSettings || {}) : {};
    const defaultTextColor = blockType === 'button' ? '#111827' : '#FFFFFF';

    const newBlockInstance = {
      id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: blockType,
      isVisible: true,
      textColor: defaults.textColor || defaultTextColor,
      ...defaults,
      settings: {
        textColor: defaults.textColor || defaultTextColor,
        ...defaults,
      },
    };

    currentSlideBlocks.push(newBlockInstance);
    targetSlide.blocks = currentSlideBlocks;
    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
    setSelectedSlideBlockIdx(currentSlideBlocks.length - 1);
    setIsAddBlockOpen(false);
  };

  const handleSlideBlockSettingChange = (slideIdx: number, blockIdx: number, field: string, value: any) => {
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    const currentSlideBlocks = [...ensureSlideBlocks(targetSlide)];
    const targetBlock = { ...currentSlideBlocks[blockIdx] };

    targetBlock[field] = value;
    targetBlock.settings = { ...(targetBlock.settings || {}), [field]: value };
    currentSlideBlocks[blockIdx] = targetBlock;
    targetSlide.blocks = currentSlideBlocks;

    // Keep slide fallback fields in sync
    if (targetBlock.type === 'heading' && (field === 'text' || field === 'heading')) {
      targetSlide.heading = value;
    } else if (targetBlock.type === 'subheading' && (field === 'text' || field === 'subheading')) {
      targetSlide.subheading = value;
    } else if (targetBlock.type === 'text' && (field === 'text' || field === 'content' || field === 'description')) {
      targetSlide.description = value;
    } else if (targetBlock.type === 'button') {
      if (field === 'text' || field === 'buttonText') targetSlide.buttonText = value;
      if (field === 'linkUrl' || field === 'buttonUrl') targetSlide.buttonUrl = value;
    }

    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
  };

  const handleMoveSlideBlock = (slideIdx: number, blockIdx: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    const currentSlideBlocks = [...ensureSlideBlocks(targetSlide)];

    const targetIdx = direction === 'up' ? blockIdx - 1 : blockIdx + 1;
    if (targetIdx < 0 || targetIdx >= currentSlideBlocks.length) return;

    const [moved] = currentSlideBlocks.splice(blockIdx, 1);
    currentSlideBlocks.splice(targetIdx, 0, moved);
    targetSlide.blocks = currentSlideBlocks;
    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
    if (selectedSlideBlockIdx === blockIdx) {
      setSelectedSlideBlockIdx(targetIdx);
    }
  };

  const handleDuplicateSlideBlock = (slideIdx: number, blockIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    const currentSlideBlocks = [...ensureSlideBlocks(targetSlide)];

    const original = currentSlideBlocks[blockIdx];
    const clone = {
      ...original,
      id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    };
    currentSlideBlocks.splice(blockIdx + 1, 0, clone);
    targetSlide.blocks = currentSlideBlocks;
    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
    setSelectedSlideBlockIdx(blockIdx + 1);
  };

  const handleDeleteSlideBlock = (slideIdx: number, blockIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const slides = [...selectedSection.blocks];
    const targetSlide = { ...slides[slideIdx] };
    const currentSlideBlocks = [...ensureSlideBlocks(targetSlide)];

    currentSlideBlocks.splice(blockIdx, 1);
    targetSlide.blocks = currentSlideBlocks;
    slides[slideIdx] = targetSlide;

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks: slides } : s
    );
    updateTemplateSections(updatedSections);
    if (selectedSlideBlockIdx === blockIdx) {
      setSelectedSlideBlockIdx(null);
    }
  };

  // Add Block to Section from the BLOCK_REGISTRY
  const handleSelectBlockToAdd = (blockType: string) => {
    if (!selectedSection) return;

    if (selectedSection.sectionType === 'hero-slider') {
      const targetSlideIdx = selectedBlockIdx !== null ? selectedBlockIdx : 0;
      if (!selectedSection.blocks || selectedSection.blocks.length === 0) {
        handleAddSlide();
        return;
      }
      handleAddBlockToSlide(targetSlideIdx, blockType);
      return;
    }

    const blockDef = BLOCK_REGISTRY[blockType];
    const defaults = blockDef ? (blockDef.defaultSettings || {}) : {};
    const newBlockInstance: Record<string, any> = {
      id: `block-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`,
      type: blockType,
      isVisible: true,
      ...defaults,
      settings: { ...defaults },
    };

    const blocks = [...(selectedSection.blocks || []), newBlockInstance];
    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
    setSelectedBlockIdx(blocks.length - 1);
    setIsAddBlockOpen(false);
  };

  // Duplicate Block
  const handleDuplicateBlock = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const blocks = [...selectedSection.blocks];
    const original = blocks[idx];
    const clone = {
      ...original,
      id: `block-${Date.now().toString().slice(-4)}-${Math.random().toString(36).substring(2, 6)}`,
    };
    blocks.splice(idx + 1, 0, clone);

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
    setSelectedBlockIdx(idx + 1);
  };

  // Toggle Block Visibility
  const handleToggleBlockVisibility = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const blocks = [...selectedSection.blocks];
    blocks[idx] = { ...blocks[idx], isVisible: blocks[idx].isVisible === false ? true : false };

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
  };

  // Delete Block
  const handleDeleteBlock = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection) return;
    const blocks = [...(selectedSection.blocks || [])];
    blocks.splice(idx, 1);
    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
    if (selectedBlockIdx === idx) setSelectedBlockIdx(null);
  };

  // Move Block Up/Down
  const handleMoveBlock = (idx: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    if (!selectedSection || !selectedSection.blocks) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= selectedSection.blocks.length) return;

    const blocks = [...selectedSection.blocks];
    const [moved] = blocks.splice(idx, 1);
    blocks.splice(targetIdx, 0, moved);

    const updatedSections = templateSections.map((s) =>
      s.id === selectedSection.id ? { ...s, blocks } : s
    );
    updateTemplateSections(updatedSections);
    setSelectedBlockIdx(targetIdx);
  };

  // Save selected section as reusable template
  const handleSaveCurrentSectionAsTemplate = async () => {
    if (!selectedSection) return;
    const templateName = prompt('Enter a name for this reusable section template:', selectedSection.settings?.sectionTitle || 'Custom Showcase Section');
    if (!templateName) return;

    const handle = templateName.toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    try {
      const res = await fetch('/api/admin/theme/custom-sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: templateName,
          handle,
          category: 'Custom',
          description: `Saved reusable custom section with ${selectedSection.blocks?.length || 0} blocks.`,
          icon: 'Sparkles',
          schema: { settings: [], blocks: [] },
          defaultSettings: selectedSection.settings || {},
          defaultBlocks: selectedSection.blocks || [],
        }),
      });
      const data = await res.json();
      if (data.success) {
        alert('Section successfully saved to your Custom Sections Library!');
        const updated = await fetch('/api/admin/theme').then((r) => r.json());
        setThemeData(updated);
      }
    } catch {
      alert('Failed to save reusable section template.');
    }
  };

  // Global Setting Change and real-time live preview synchronization
  const handleGlobalSettingChange = (key: string, value: any) => {
    const updatedSettings = { ...themeData.settings, [key]: value };
    setThemeData((prev) => ({
      ...prev,
      settings: updatedSettings,
    }));
    setHasUnsavedChanges(true);
    postSyncToPreview(undefined, updatedSettings);
  };

  const handleUpdateAnnouncementSettings = (patch: any) => {
    const newAnnouncement = {
      ...(themeData.settings.announcementSettings || {}),
      ...patch,
    };
    handleGlobalSettingChange('announcementSettings', newAnnouncement);
  };

  const handleToggleAnnouncementBar = () => {
    const isCurrentlyEnabled = themeData.settings.announcementSettings?.enabled !== false;
    handleUpdateAnnouncementSettings({ enabled: !isCurrentlyEnabled });
  };

  const handleUpdateHeaderSettings = (patch: any) => {
    const newHeader = {
      ...(themeData.settings.headerSettings || {}),
      ...patch,
    };
    handleGlobalSettingChange('headerSettings', newHeader);
  };

  const handleUpdateFooterSettings = (patch: any) => {
    const newFooter = {
      ...(themeData.settings.footerSettings || {}),
      ...patch,
    };
    handleGlobalSettingChange('footerSettings', newFooter);
  };

  // -------------------------------------------------------------
  // ANNOUNCEMENT BAR ITEMS MANAGEMENT
  // -------------------------------------------------------------
  const announcementItems: AnnouncementItem[] = useMemo(() => {
    const raw = themeData.settings.announcementSettings?.items;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    if (themeData.settings.announcementSettings?.text) {
      return [
        {
          id: 'ann-1',
          text: themeData.settings.announcementSettings.text,
          link: themeData.settings.announcementSettings.link || '',
        },
      ];
    }
    return [
      {
        id: 'ann-1',
        text: '✨ Complimentary worldwide shipping on all orders over $100',
        link: '/collections/all',
      },
      {
        id: 'ann-2',
        text: '🏷️ Spring 2026 Studio Collection — 15% off inaugural orders',
        link: '/collections/bestsellers',
      },
    ];
  }, [themeData.settings.announcementSettings]);

  const handleAddAnnouncementItem = () => {
    const newItem: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      text: 'New announcement notice',
      link: '/collections/all',
    };
    const updated = [...announcementItems, newItem];
    handleUpdateAnnouncementSettings({ items: updated });
    setSelectedBlockIdx(updated.length - 1);
  };

  const handleUpdateAnnouncementItem = (index: number, patch: Partial<AnnouncementItem>) => {
    const updated = [...announcementItems];
    if (!updated[index]) return;
    updated[index] = { ...updated[index], ...patch };
    handleUpdateAnnouncementSettings({ items: updated });
  };

  const handleMoveAnnouncementItem = (index: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= announcementItems.length) return;
    const updated = [...announcementItems];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    handleUpdateAnnouncementSettings({ items: updated });
    setSelectedBlockIdx(targetIndex);
  };

  const handleDuplicateAnnouncementItem = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const item = announcementItems[index];
    if (!item) return;
    const duplicated: AnnouncementItem = {
      ...item,
      id: `ann-${Date.now()}`,
      text: `${item.text} (Copy)`,
    };
    const updated = [...announcementItems];
    updated.splice(index + 1, 0, duplicated);
    handleUpdateAnnouncementSettings({ items: updated });
    setSelectedBlockIdx(index + 1);
  };

  const handleDeleteAnnouncementItem = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = announcementItems.filter((_, i) => i !== index);
    handleUpdateAnnouncementSettings({ items: updated });
    if (selectedBlockIdx === index) {
      setSelectedBlockIdx(null);
    } else if (selectedBlockIdx !== null && selectedBlockIdx > index) {
      setSelectedBlockIdx(selectedBlockIdx - 1);
    }
  };

  // -------------------------------------------------------------
  // STORE HEADER BLOCKS MANAGEMENT
  // -------------------------------------------------------------
  const headerBlocks: HeaderBlock[] = useMemo(() => {
    const raw = themeData.settings.headerSettings?.blocks;
    if (Array.isArray(raw) && raw.length > 0) return raw;
    return [
      { id: 'h-logo', type: 'logo', settings: { logoWidth: themeData.settings.headerSettings?.logoWidth || 130 } },
      { id: 'h-nav', type: 'navigation', settings: { menuHandle: themeData.settings.headerSettings?.menuHandle || 'main-menu', alignment: 'center' } },
      { id: 'h-actions', type: 'actions', settings: { showSearch: true, showAccount: true, showCart: true } },
    ];
  }, [themeData.settings.headerSettings]);

  const handleAddHeaderBlock = (type: string) => {
    let defaultSettings: any = {};
    if (type === 'logo') defaultSettings = { logoWidth: 130 };
    else if (type === 'navigation') defaultSettings = { menuHandle: 'main-menu', alignment: 'center' };
    else if (type === 'actions') defaultSettings = { showSearch: true, showAccount: true, showCart: true };
    else if (type === 'button') defaultSettings = { buttonText: 'Explore', buttonUrl: '/collections/all', style: 'solid' };
    else if (type === 'search') defaultSettings = { placeholder: 'Search catalog...' };

    const newBlock: HeaderBlock = {
      id: `h-blk-${Date.now()}`,
      type,
      settings: defaultSettings,
    };
    const updated = [...headerBlocks, newBlock];
    handleUpdateHeaderSettings({ blocks: updated });
    setSelectedBlockIdx(updated.length - 1);
  };

  const handleUpdateHeaderBlock = (index: number, patch: any) => {
    const updated = [...headerBlocks];
    if (!updated[index]) return;
    updated[index] = {
      ...updated[index],
      settings: {
        ...(updated[index].settings || {}),
        ...patch,
      },
    };
    handleUpdateHeaderSettings({ blocks: updated });
  };

  const handleMoveHeaderBlock = (index: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= headerBlocks.length) return;
    const updated = [...headerBlocks];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIndex, 0, moved);
    handleUpdateHeaderSettings({ blocks: updated });
    setSelectedBlockIdx(targetIndex);
  };

  const handleDuplicateHeaderBlock = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const blk = headerBlocks[index];
    if (!blk) return;
    const duplicated: HeaderBlock = {
      ...blk,
      id: `h-blk-${Date.now()}`,
      settings: { ...(blk.settings || {}) },
    };
    const updated = [...headerBlocks];
    updated.splice(index + 1, 0, duplicated);
    handleUpdateHeaderSettings({ blocks: updated });
    setSelectedBlockIdx(index + 1);
  };

  const handleDeleteHeaderBlock = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = headerBlocks.filter((_, i) => i !== index);
    handleUpdateHeaderSettings({ blocks: updated });
    if (selectedBlockIdx === index) {
      setSelectedBlockIdx(null);
    } else if (selectedBlockIdx !== null && selectedBlockIdx > index) {
      setSelectedBlockIdx(selectedBlockIdx - 1);
    }
  };

  // -------------------------------------------------------------
  // STORE FOOTER COLUMNS & COLUMN ITEMS MANAGEMENT
  // -------------------------------------------------------------
  const normalizeFooterColumn = useCallback(
    (col: FooterColumnBlock, idx: number): FooterColumnBlock => {
      if (Array.isArray(col.blocks) && col.blocks.length > 0) return col;

      const cSettings = col.settings || {};
      const blocks: FooterColumnItem[] = [];

      if (col.type === 'brand') {
        blocks.push({ id: `b-${col.id}-1`, type: 'heading', settings: { text: cSettings.heading || 'AURA LUXE', isTitle: true } });
        if (cSettings.bio) blocks.push({ id: `b-${col.id}-2`, type: 'text', settings: { text: cSettings.bio } });
        if (cSettings.email || cSettings.address) blocks.push({ id: `b-${col.id}-3`, type: 'contact', settings: { email: cSettings.email, address: cSettings.address } });
        if (cSettings.showSocials !== false) {
          blocks.push({
            id: `b-${col.id}-4`,
            type: 'socials',
            settings: {
              subtext: 'Follow us across all channels',
              links: [
                { id: '1', platform: 'instagram', url: 'https://instagram.com' },
                { id: '2', platform: 'twitter', url: 'https://twitter.com' },
                { id: '3', platform: 'facebook', url: 'https://facebook.com' },
              ],
            },
          });
        }
      } else if (col.type === 'menu') {
        blocks.push({ id: `b-${col.id}-1`, type: 'heading', settings: { text: cSettings.heading || 'Navigation' } });
        blocks.push({ id: `b-${col.id}-2`, type: 'menu', settings: { menuHandle: cSettings.menuHandle || 'main-menu' } });
      } else if (col.type === 'newsletter') {
        blocks.push({ id: `b-${col.id}-1`, type: 'heading', settings: { text: cSettings.heading || 'Studio Dispatch' } });
        blocks.push({ id: `b-${col.id}-2`, type: 'newsletter', settings: { subtext: cSettings.subtext || 'Private invitations to limited editions and 15% off your inaugural order.', buttonText: cSettings.buttonText || 'Subscribe' } });
      } else if (col.type === 'socials') {
        blocks.push({ id: `b-${col.id}-1`, type: 'heading', settings: { text: cSettings.heading || 'Follow Us' } });
        blocks.push({
          id: `b-${col.id}-2`,
          type: 'socials',
          settings: {
            subtext: cSettings.subtext || 'Stay connected.',
            links: [
              { id: '1', platform: 'instagram', url: cSettings.instagram || 'https://instagram.com' },
              { id: '2', platform: 'twitter', url: cSettings.twitter || 'https://twitter.com' },
              { id: '3', platform: 'facebook', url: cSettings.facebook || 'https://facebook.com' },
            ],
          },
        });
      } else {
        blocks.push({ id: `b-${col.id}-1`, type: 'heading', settings: { text: cSettings.heading || `Column #${idx + 1}` } });
        if (cSettings.content) blocks.push({ id: `b-${col.id}-2`, type: 'text', settings: { text: cSettings.content } });
      }

      return {
        ...col,
        title: col.title || cSettings.heading || `Column #${idx + 1}`,
        span: col.span || (col.type === 'brand' ? 2 : 1),
        blocks,
      };
    },
    []
  );

  const footerColumns: FooterColumnBlock[] = useMemo(() => {
    const raw = themeData.settings.footerSettings?.columns;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((c, i) => normalizeFooterColumn(c, i));
    }
    const defaultRaw: FooterColumnBlock[] = [
      {
        id: 'f-brand',
        title: 'Brand Bio',
        span: 2,
        blocks: [
          { id: 'b1', type: 'heading', settings: { text: 'AURA LUXE', isTitle: true } },
          { id: 'b2', type: 'text', settings: { text: 'Curated everyday essentials, precision timepieces, and tactile acoustics engineered to outlast trends. Consciously produced across Kyoto, Florence, and Scandinavia.' } },
          { id: 'b3', type: 'contact', settings: { email: 'concierge@auraluxe.store', address: '452 Broadway, Floor 4, New York, NY 10013' } },
          {
            id: 'b4',
            type: 'socials',
            settings: {
              subtext: '',
              links: [
                { id: 's1', platform: 'instagram', url: 'https://instagram.com' },
                { id: 's2', platform: 'twitter', url: 'https://twitter.com' },
                { id: 's3', platform: 'facebook', url: 'https://facebook.com' },
              ],
            },
          },
        ],
      },
      {
        id: 'f-nav-1',
        title: 'Navigation',
        span: 1,
        blocks: [
          { id: 'b5', type: 'heading', settings: { text: 'Navigation' } },
          { id: 'b6', type: 'menu', settings: { menuHandle: 'main-menu' } },
        ],
      },
      {
        id: 'f-nav-2',
        title: 'Client Service',
        span: 1,
        blocks: [
          { id: 'b7', type: 'heading', settings: { text: 'Client Service' } },
          { id: 'b8', type: 'menu', settings: { menuHandle: 'footer-menu' } },
        ],
      },
      {
        id: 'f-news',
        title: 'Newsletter',
        span: 1,
        blocks: [
          { id: 'b9', type: 'heading', settings: { text: 'Studio Dispatch' } },
          { id: 'b10', type: 'newsletter', settings: { subtext: 'Private invitations to limited editions and 15% off your inaugural order.', buttonText: 'Subscribe' } },
        ],
      },
    ];
    return defaultRaw;
  }, [themeData.settings.footerSettings, normalizeFooterColumn]);

  const handleAddFooterColumn = (span: number = 1) => {
    const colId = `f-col-${Date.now()}`;
    const newCol: FooterColumnBlock = {
      id: colId,
      title: `Column #${footerColumns.length + 1}`,
      span,
      blocks: [
        { id: `b-${Date.now()}-1`, type: 'heading', settings: { text: 'Column Heading' } },
        { id: `b-${Date.now()}-2`, type: 'text', settings: { text: 'Custom paragraph or information for this column.' } },
      ],
    };
    const updated = [...footerColumns, newCol];
    handleUpdateFooterSettings({ columns: updated });
    setSelectedBlockIdx(updated.length - 1);
    setSelectedSlideBlockIdx(null);
  };

  const handleUpdateFooterColumn = (colIdx: number, patch: Partial<FooterColumnBlock>) => {
    const updated = [...footerColumns];
    if (!updated[colIdx]) return;
    updated[colIdx] = {
      ...updated[colIdx],
      ...patch,
    };
    handleUpdateFooterSettings({ columns: updated });
  };

  const handleMoveFooterColumn = (colIdx: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? colIdx - 1 : colIdx + 1;
    if (targetIndex < 0 || targetIndex >= footerColumns.length) return;
    const updated = [...footerColumns];
    const [moved] = updated.splice(colIdx, 1);
    updated.splice(targetIndex, 0, moved);
    handleUpdateFooterSettings({ columns: updated });
    setSelectedBlockIdx(targetIndex);
    setSelectedSlideBlockIdx(null);
  };

  const handleDuplicateFooterColumn = (colIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const col = footerColumns[colIdx];
    if (!col) return;
    const duplicated: FooterColumnBlock = {
      ...col,
      id: `f-col-${Date.now()}`,
      title: `${col.title || 'Column'} (Copy)`,
      blocks: (col.blocks || []).map((b) => ({
        ...b,
        id: `b-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        settings: { ...(b.settings || {}) },
      })),
    };
    const updated = [...footerColumns];
    updated.splice(colIdx + 1, 0, duplicated);
    handleUpdateFooterSettings({ columns: updated });
    setSelectedBlockIdx(colIdx + 1);
    setSelectedSlideBlockIdx(null);
  };

  const handleDeleteFooterColumn = (colIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = footerColumns.filter((_, i) => i !== colIdx);
    handleUpdateFooterSettings({ columns: updated });
    if (selectedBlockIdx === colIdx) {
      setSelectedBlockIdx(null);
      setSelectedSlideBlockIdx(null);
    } else if (selectedBlockIdx !== null && selectedBlockIdx > colIdx) {
      setSelectedBlockIdx(selectedBlockIdx - 1);
    }
  };

  // COLUMN ITEM (CHILD BLOCK) MANAGEMENT
  const handleAddFooterColumnItem = (colIdx: number, itemType: string) => {
    const col = footerColumns[colIdx];
    if (!col) return;

    let defaultSettings: any = {};
    if (itemType === 'heading') {
      defaultSettings = { text: 'New Heading', isTitle: false };
    } else if (itemType === 'text') {
      defaultSettings = { text: 'Add informative description or statement here.' };
    } else if (itemType === 'menu') {
      defaultSettings = { menuHandle: 'main-menu' };
    } else if (itemType === 'newsletter') {
      defaultSettings = { subtext: 'Subscribe to receive private updates.', buttonText: 'Subscribe', placeholder: 'Enter your email' };
    } else if (itemType === 'socials') {
      defaultSettings = {
        subtext: 'Connect with us',
        links: [
          { id: `s-${Date.now()}-1`, platform: 'instagram', url: 'https://instagram.com' },
          { id: `s-${Date.now()}-2`, platform: 'twitter', url: 'https://twitter.com' },
          { id: `s-${Date.now()}-3`, platform: 'facebook', url: 'https://facebook.com' },
        ],
      };
    } else if (itemType === 'contact') {
      defaultSettings = { email: 'concierge@auraluxe.store', address: '452 Broadway, Floor 4, New York, NY 10013', phone: '' };
    } else if (itemType === 'logo') {
      defaultSettings = { logoUrl: '', width: 120 };
    } else if (itemType === 'button') {
      defaultSettings = { text: 'Shop Collections', url: '/collections/all' };
    }

    const newItem: FooterColumnItem = {
      id: `b-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: itemType,
      settings: defaultSettings,
    };

    const updatedCol = {
      ...col,
      blocks: [...(col.blocks || []), newItem],
    };

    const updatedCols = [...footerColumns];
    updatedCols[colIdx] = updatedCol;
    handleUpdateFooterSettings({ columns: updatedCols });
    setSelectedSlideBlockIdx(updatedCol.blocks.length - 1);
  };

  const handleUpdateFooterColumnItem = (colIdx: number, itemIdx: number, patch: any) => {
    const col = footerColumns[colIdx];
    if (!col || !col.blocks || !col.blocks[itemIdx]) return;

    const updatedBlocks = [...col.blocks];
    updatedBlocks[itemIdx] = {
      ...updatedBlocks[itemIdx],
      settings: {
        ...(updatedBlocks[itemIdx].settings || {}),
        ...patch,
      },
    };

    const updatedCols = [...footerColumns];
    updatedCols[colIdx] = { ...col, blocks: updatedBlocks };
    handleUpdateFooterSettings({ columns: updatedCols });
  };

  const handleMoveFooterColumnItem = (colIdx: number, itemIdx: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const col = footerColumns[colIdx];
    if (!col || !col.blocks) return;

    const targetIdx = direction === 'up' ? itemIdx - 1 : itemIdx + 1;
    if (targetIdx < 0 || targetIdx >= col.blocks.length) return;

    const updatedBlocks = [...col.blocks];
    const [moved] = updatedBlocks.splice(itemIdx, 1);
    updatedBlocks.splice(targetIdx, 0, moved);

    const updatedCols = [...footerColumns];
    updatedCols[colIdx] = { ...col, blocks: updatedBlocks };
    handleUpdateFooterSettings({ columns: updatedCols });
    setSelectedSlideBlockIdx(targetIdx);
  };

  const handleDuplicateFooterColumnItem = (colIdx: number, itemIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const col = footerColumns[colIdx];
    if (!col || !col.blocks || !col.blocks[itemIdx]) return;

    const item = col.blocks[itemIdx];
    const duplicated: FooterColumnItem = {
      ...item,
      id: `b-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      settings: { ...(item.settings || {}) },
    };

    const updatedBlocks = [...col.blocks];
    updatedBlocks.splice(itemIdx + 1, 0, duplicated);

    const updatedCols = [...footerColumns];
    updatedCols[colIdx] = { ...col, blocks: updatedBlocks };
    handleUpdateFooterSettings({ columns: updatedCols });
    setSelectedSlideBlockIdx(itemIdx + 1);
  };

  const handleDeleteFooterColumnItem = (colIdx: number, itemIdx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const col = footerColumns[colIdx];
    if (!col || !col.blocks) return;

    const updatedBlocks = col.blocks.filter((_, i) => i !== itemIdx);
    const updatedCols = [...footerColumns];
    updatedCols[colIdx] = { ...col, blocks: updatedBlocks };
    handleUpdateFooterSettings({ columns: updatedCols });

    if (selectedSlideBlockIdx === itemIdx) {
      setSelectedSlideBlockIdx(null);
    } else if (selectedSlideBlockIdx !== null && selectedSlideBlockIdx > itemIdx) {
      setSelectedSlideBlockIdx(selectedSlideBlockIdx - 1);
    }
  };

  // SOCIAL LINKS WITHIN SOCIAL ITEM
  const handleAddSocialLink = (colIdx: number, itemIdx: number, platform: string = 'instagram', url: string = 'https://instagram.com') => {
    const col = footerColumns[colIdx];
    if (!col || !col.blocks || !col.blocks[itemIdx]) return;

    const item = col.blocks[itemIdx];
    const existingLinks: SocialMediaLink[] = item.settings?.links || [];
    const newLink: SocialMediaLink = {
      id: `s-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      platform,
      url,
    };

    handleUpdateFooterColumnItem(colIdx, itemIdx, {
      links: [...existingLinks, newLink],
    });
  };

  const handleUpdateSocialLink = (colIdx: number, itemIdx: number, linkIdx: number, patch: Partial<SocialMediaLink>) => {
    const col = footerColumns[colIdx];
    if (!col || !col.blocks || !col.blocks[itemIdx]) return;

    const item = col.blocks[itemIdx];
    const existingLinks: SocialMediaLink[] = [...(item.settings?.links || [])];
    if (!existingLinks[linkIdx]) return;

    existingLinks[linkIdx] = {
      ...existingLinks[linkIdx],
      ...patch,
    };

    handleUpdateFooterColumnItem(colIdx, itemIdx, {
      links: existingLinks,
    });
  };

  const handleDeleteSocialLink = (colIdx: number, itemIdx: number, linkIdx: number) => {
    const col = footerColumns[colIdx];
    if (!col || !col.blocks || !col.blocks[itemIdx]) return;

    const item = col.blocks[itemIdx];
    const existingLinks: SocialMediaLink[] = item.settings?.links || [];
    const updatedLinks = existingLinks.filter((_, i) => i !== linkIdx);

    handleUpdateFooterColumnItem(colIdx, itemIdx, {
      links: updatedLinks,
    });
  };

  // Debounced auto-save for global theme settings (announcement, header, footer, styles)
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const timer = setTimeout(async () => {
      try {
        await fetch('/api/admin/theme', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            themeId: themeData.themeId,
            settings: themeData.settings,
          }),
        });
      } catch (e) {
        console.error('Failed to auto-save settings', e);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [themeData.settings, themeData.themeId, hasUnsavedChanges]);

  // Create New Template
  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateForm.name.trim()) return;

    try {
      const res = await fetch('/api/admin/theme/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeId: themeData.themeId,
          name: newTemplateForm.name,
          pageType: newTemplateForm.pageType,
          handle: newTemplateForm.handle || newTemplateForm.name,
          cloneFromId: newTemplateForm.cloneFromId || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        const updated = await fetch('/api/admin/theme').then((r) => r.json());
        setThemeData(updated);
        setActiveTemplateId(data.template.id);
        setIsCreateTemplateOpen(false);
        setNewTemplateForm({ name: '', pageType: 'product', handle: '', cloneFromId: '' });
      }
    } catch {
      alert('Failed to create template');
    }
  };

  // Filtered section catalog
  const filteredCatalog = useMemo(() => {
    return Object.values(SECTION_REGISTRY).filter((s) => {
      // Exclude fixed shell components (Announcement Bar, Header, Footer)
      // These are managed permanently in Header & Footer settings, not as dynamic body sections
      if (
        s.isFixed ||
        s.type === 'announcement-bar' ||
        s.type === 'header' ||
        s.type === 'footer' ||
        s.category === 'Header' ||
        s.category === 'Footer'
      ) {
        return false;
      }

      // Exclude deprecated custom sections (Custom Liquid, Custom Section Builder)
      if (s.isDeprecated || s.type === 'custom-liquid' || s.type === 'custom-section') {
        return false;
      }

      const matchesSearch =
        s.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
        s.description.toLowerCase().includes(catalogSearch.toLowerCase());

      const matchesCat =
        catalogCategory === 'all' ||
        (catalogCategory === 'custom' && (s.category === 'Custom' || s.type === 'multicolumn')) ||
        (catalogCategory === 'Text & Media' && (s.category === 'Text & Media' || s.type === 'multicolumn')) ||
        s.category?.toLowerCase() === catalogCategory.toLowerCase();

      return matchesSearch && matchesCat;
    });
  }, [catalogSearch, catalogCategory]);

  // Filtered block catalog
  const filteredBlockCatalog = useMemo(() => {
    return Object.values(BLOCK_REGISTRY).filter((b) => {
      const matchesSearch =
        b.name.toLowerCase().includes(blockCatalogSearch.toLowerCase()) ||
        b.description.toLowerCase().includes(blockCatalogSearch.toLowerCase());

      const matchesCat =
        blockCatalogCategory === 'all' || b.category === blockCatalogCategory;

      return matchesSearch && matchesCat;
    });
  }, [blockCatalogSearch, blockCatalogCategory]);

  return (
    <div className="customizer-theme-scope fixed inset-0 z-50 flex flex-col bg-[#1A1A1A] text-white overflow-hidden select-none">
      {/* ------------------------------------------------------------- */}
      {/* TOP BAR HEADER */}
      {/* ------------------------------------------------------------- */}
      <header className="h-14 bg-[#141414] border-b border-[#2C2C2C] px-4 flex items-center justify-between shrink-0 z-30">
        {/* Left: Exit & Theme status */}
        <div className="flex items-center gap-3">
          <Link
            href={buildAdminHref('/admin/online-store')}
            className="p-1.5 text-gray-400 hover:text-white rounded-md hover:bg-[#282828] transition-colors"
            title="Exit to Themes"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {themeData.themeName || 'Dawn Theme'}
            </span>
            <span
              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${themeData.isDraft || hasUnsavedChanges
                ? 'bg-amber-950/80 text-amber-300 border-amber-800'
                : 'bg-emerald-950 text-emerald-400 border-emerald-800'
                }`}
            >
              {hasUnsavedChanges
                ? 'Draft (Unsaved)'
                : themeData.isDraft
                  ? 'Draft Theme'
                  : 'Live Theme'}
            </span>
          </div>
        </div>

        {/* Center: Template Selector & Device Switcher */}
        <div className="flex items-center gap-4">
          {/* Page Template Selector Dropdown */}
          <div className="relative flex items-center bg-[#242424] border border-[#333] rounded-lg px-2.5 py-1">
            <span className="text-[10px] text-gray-400 font-semibold uppercase mr-2 tracking-wider">
              Template:
            </span>
            <select
              value={activeTemplateId}
              onChange={(e) => {
                if (e.target.value === '__new__') {
                  setIsCreateTemplateOpen(true);
                } else {
                  setActiveTemplateId(e.target.value);
                }
              }}
              className="bg-transparent text-xs text-white font-medium focus:outline-hidden cursor-pointer pr-4"
            >
              {themeData.templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id} className="bg-[#1F1F1F] text-white">
                  {tpl.name} ({tpl.pageType})
                </option>
              ))}
              <option value="__new__" className="bg-[#1F1F1F] text-emerald-400 font-semibold">
                + Create New Template...
              </option>
            </select>
          </div>

          {/* Device Switcher */}
          <div className="bg-[#242424] p-1 rounded-lg flex items-center gap-1 border border-[#333]">
            <button
              onClick={() => setDeviceMode('desktop')}
              title="Desktop view (100%)"
              className={`p-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${deviceMode === 'desktop' ? 'bg-[#383838] text-white' : 'text-gray-400 hover:text-white'
                }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Desktop</span>
            </button>
            <button
              onClick={() => setDeviceMode('tablet')}
              title="Tablet view (768px)"
              className={`p-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${deviceMode === 'tablet' ? 'bg-[#383838] text-white' : 'text-gray-400 hover:text-white'
                }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Tablet</span>
            </button>
            <button
              onClick={() => setDeviceMode('mobile')}
              title="Mobile view (375px)"
              className={`p-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${deviceMode === 'mobile' ? 'bg-[#383838] text-white' : 'text-gray-400 hover:text-white'
                }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Mobile</span>
            </button>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Version history button */}
          <button
            onClick={() => setIsVersionHistoryOpen(true)}
            className="p-2 text-gray-400 hover:text-white rounded-md hover:bg-[#282828] transition-colors"
            title="Version History & Restore"
          >
            <History className="w-4 h-4" />
          </button>

          {/* Live Preview external link */}
          <Link
            href="/"
            target="_blank"
            className="p-2 text-gray-400 hover:text-white rounded-md hover:bg-[#282828] transition-colors"
            title="View live storefront"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>

          {/* Publish Live */}
          <button
            onClick={handlePublish}
            disabled={isPublishing}
            className="px-4 py-1.5 rounded-md text-xs font-bold bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            {isPublishing && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
            <span>{isPublishing ? 'Publishing...' : saveStatus === 'published' ? 'Published!' : 'Publish Live'}</span>
          </button>
        </div>
      </header>

      {/* ------------------------------------------------------------- */}
      {/* 3-COLUMN WORKSPACE */}
      {/* ------------------------------------------------------------- */}
      <div className="flex-1 flex overflow-hidden">
        {/* ------------------------------------------------------------- */}
        {/* LEFT COLUMN: Section & Block Navigator + Mode Tabs */}
        {/* ------------------------------------------------------------- */}
        <aside className="w-80 bg-[#1A1A1A] border-r border-[#2C2C2C] flex flex-col shrink-0 overflow-hidden">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 p-2 gap-1 border-b border-[#2C2C2C] bg-[#141414]">
            <button
              onClick={() => setActiveTab('widgets')}
              className={`py-2 px-1 rounded-md text-[11px] font-semibold flex flex-col items-center gap-1 transition-colors ${activeTab === 'widgets' ? 'bg-[#2A2A2A] text-emerald-400' : 'text-gray-400 hover:text-white'
                }`}
              title="Elementor Widgets & Elements"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Widgets</span>
            </button>
            <button
              onClick={() => setActiveTab('sections')}
              className={`py-2 px-1 rounded-md text-[11px] font-semibold flex flex-col items-center gap-1 transition-colors ${activeTab === 'sections' ? 'bg-[#2A2A2A] text-emerald-400' : 'text-gray-400 hover:text-white'
                }`}
              title="Page Navigator & Structure"
            >
              <Layers className="w-4 h-4" />
              <span>Navigator</span>
            </button>
            <button
              onClick={() => setActiveTab('settings')}
              className={`py-2 px-1 rounded-md text-[11px] font-semibold flex flex-col items-center gap-1 transition-colors ${activeTab === 'settings' ? 'bg-[#2A2A2A] text-emerald-400' : 'text-gray-400 hover:text-white'
                }`}
              title="Global Theme Settings"
            >
              <Palette className="w-4 h-4" />
              <span>Theme</span>
            </button>
          </div>

          {/* TAB 0: ELEMENTOR WIDGETS PALETTE */}
          {activeTab === 'widgets' && (
            <div className="flex-1 flex flex-col overflow-y-auto">
              {/* Search widgets */}
              <div className="p-3 bg-[#171717] border-b border-[#2C2C2C]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    value={widgetSearchQuery}
                    onChange={(e) => setWidgetSearchQuery(e.target.value)}
                    placeholder="Search widgets (heading, image, button)..."
                    className="w-full pl-9 pr-3 py-1.5 bg-[#222] border border-[#333] rounded-lg text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                  />
                  {widgetSearchQuery && (
                    <button
                      onClick={() => setWidgetSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* Target Container Info */}
                <div className="mt-2 text-[10px] flex items-center justify-between text-gray-400 bg-[#202020] px-2 py-1.5 rounded border border-[#2E2E2E]">
                  <span>Target:</span>
                  <span className="font-semibold text-emerald-400 truncate max-w-[190px]">
                    {selectedSection && selectedColumnIdx !== null && activeColumn
                      ? `${activeColumn.title || `Column #${selectedColumnIdx + 1}`} (${activeColumn.width || '50%'})`
                      : selectedSection
                        ? `${selectedSection.settings?.title || selectedSection.settings?.heading || selectedSection.sectionType} > Col 1`
                        : 'New Section (Auto)'}
                  </span>
                </div>
              </div>

              {/* Widgets Grid by Categories */}
              <div className="flex-1 p-3 space-y-4 overflow-y-auto scrollbar-thin">
                {[
                  {
                    category: 'Basic',
                    items: [
                      { id: 'heading', name: 'Heading', icon: Type, desc: 'Add titles or headlines' },
                      { id: 'text', name: 'Text Editor', icon: AlignLeft, desc: 'Rich paragraph body copy' },
                      { id: 'image', name: 'Image', icon: ImageIcon, desc: 'Single image graphic' },
                      { id: 'button', name: 'Button', icon: MousePointerClick, desc: 'Call to action button' },
                      { id: 'video', name: 'Video', icon: Video, desc: 'Embedded video player' },
                      { id: 'icon', name: 'Icon', icon: Sparkles, desc: 'Highlight badge icon' },
                    ],
                  },
                  {
                    category: 'Media & Interactive',
                    items: [
                      { id: 'image-carousel', name: 'Carousel', icon: Images, desc: 'Rotating image slider gallery' },
                    ],
                  },
                  {
                    category: 'Layout & Spacing',
                    items: [
                      { id: 'container', name: 'Container', icon: LayoutGrid, desc: 'Nested inner container' },
                      { id: 'spacer', name: 'Spacer', icon: MoveVertical, desc: 'Adjustable blank vertical gap' },
                      { id: 'divider', name: 'Divider', icon: Minus, desc: 'Horizontal line separator' },
                    ],
                  },
                  {
                    category: 'Forms & Leads',
                    items: [
                      { id: 'form', name: 'Form Builder', icon: FileText, desc: 'Contact & lead capture form with custom fields' },
                    ],
                  },
                  {
                    category: 'Custom & Embed',
                    items: [
                      { id: 'custom-html', name: 'Custom HTML', icon: Code, desc: 'Custom HTML, CSS and scripts' },
                    ],
                  },
                ].map((group) => {
                  const filtered = group.items.filter((item) =>
                    !widgetSearchQuery ||
                    item.name.toLowerCase().includes(widgetSearchQuery.toLowerCase()) ||
                    item.desc.toLowerCase().includes(widgetSearchQuery.toLowerCase()) ||
                    item.id.toLowerCase().includes(widgetSearchQuery.toLowerCase())
                  );

                  if (filtered.length === 0) return null;

                  return (
                    <div key={group.category}>
                      <h4 className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                        {group.category}
                      </h4>
                      <div className="grid grid-cols-2 gap-2">
                        {filtered.map((w) => {
                          const Icon = w.icon;
                          return (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => {
                                if (selectedSection && selectedColumnIdx !== null) {
                                  handleAddElement(w.id);
                                } else if (selectedSection && selectedColumns.length > 0) {
                                  setSelectedColumnIdx(0);
                                  handleAddElement(w.id);
                                } else if (selectedSection) {
                                  const newCol = createDefaultColumn('Column #1', '100%');
                                  const newEl = createDefaultElement(w.id);
                                  newCol.elements = [newEl];
                                  const updated = { ...selectedSection, blocks: [newCol] };
                                  updateTemplateSections(templateSections.map(s => s.id === selectedSection.id ? updated : s));
                                  setSelectedColumnIdx(0);
                                  setSelectedElementIdx(0);
                                } else {
                                  handleAddBlankSection(BLANK_LAYOUT_PRESETS[0]);
                                }
                              }}
                              className="p-3 rounded-xl border border-[#2E2E2E] bg-[#202020] hover:border-emerald-500 hover:bg-[#262626] flex flex-col items-center justify-center text-center transition-all group cursor-pointer shadow-2xs"
                            >
                              <div className="w-8 h-8 rounded-lg bg-[#2a2a2a] group-hover:bg-emerald-500/10 text-gray-400 group-hover:text-emerald-400 flex items-center justify-center mb-1.5 transition-colors">
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="text-xs font-semibold text-gray-200 group-hover:text-white transition-colors">
                                {w.name}
                              </span>
                              <span className="text-[9px] text-gray-500 line-clamp-1 mt-0.5">
                                {w.desc}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 1: SECTIONS NAVIGATOR */}
          {activeTab === 'sections' && (
            <div className="flex-1 flex flex-col overflow-y-auto">
              {/* HEADER (Pinned at top) */}
              <div className="p-3 bg-[#171717] border-b border-[#2C2C2C]">
                <div
                  onClick={() => setIsHeaderGroupOpen(!isHeaderGroupOpen)}
                  className="flex items-center justify-between mb-2 cursor-pointer select-none group"
                >
                  <span className="text-[10px] uppercase font-bold text-gray-400 group-hover:text-white tracking-wider flex items-center gap-1.5 transition-colors">
                    <PanelTop className="w-3.5 h-3.5 text-emerald-400" />
                    Header
                  </span>
                  <div className="text-gray-400 group-hover:text-white transition-colors">
                    {isHeaderGroupOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </div>
                </div>
                {isHeaderGroupOpen && (
                  <div className="space-y-1.5">
                    {/* Announcement Bar */}
                    <div
                      className={`rounded-lg border transition-all ${selectedSectionId === 'announcement-bar'
                        ? 'bg-[#282828] border-emerald-500 shadow-sm'
                        : 'bg-[#202020] border-[#2E2E2E] hover:border-[#3E3E3E]'
                        }`}
                    >
                      <div
                        onClick={() => {
                          setIsHeaderGroupOpen(true);
                          if (selectedSectionId === 'announcement-bar') {
                            setSelectedSectionId(null);
                            setSelectedBlockIdx(null);
                            setSelectedSlideBlockIdx(null);
                          } else {
                            setSelectedSectionId('announcement-bar');
                            setSelectedBlockIdx(null);
                            setSelectedSlideBlockIdx(null);
                          }
                        }}
                        className="p-2 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Megaphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <div className="truncate">
                            <p className={`text-xs font-semibold truncate ${selectedSectionId === 'announcement-bar' ? 'text-white' : 'text-gray-200'}`}>
                              Announcement Bar
                            </p>
                            <span className="text-[10px] text-gray-500 truncate block">
                              {themeData.settings.announcementSettings?.enabled !== false
                                ? `${announcementItems.length} notice${announcementItems.length === 1 ? '' : 's'}`
                                : 'Hidden'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleAnnouncementBar();
                            }}
                            className="p-1 text-gray-400 hover:text-white"
                            title={themeData.settings.announcementSettings?.enabled !== false ? 'Hide Announcement Bar' : 'Show Announcement Bar'}
                          >
                            {themeData.settings.announcementSettings?.enabled !== false ? (
                              <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                            )}
                          </button>
                          <div className="text-gray-400">
                            {selectedSectionId === 'announcement-bar' ? (
                              <ChevronDown className="w-3.5 h-3.5 text-emerald-400 transition-transform" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-gray-500 transition-transform" />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Announcement Items Tree */}
                      {selectedSectionId === 'announcement-bar' && (
                        <div className="px-2.5 pb-2 pt-1 border-t border-[#333] space-y-1">
                          <div className="flex items-center justify-between pb-1">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                              Announcements ({announcementItems.length})
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddAnnouncementItem();
                              }}
                              className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" /> Add Notice
                            </button>
                          </div>

                          {announcementItems.map((item, aIdx) => {
                            const isItemSelected = selectedBlockIdx === aIdx;
                            return (
                              <div
                                key={item.id || aIdx}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBlockIdx(aIdx);
                                  setSelectedSlideBlockIdx(null);
                                  iframeRef.current?.contentWindow?.postMessage(
                                    { type: 'AURA_SELECT_ANNOUNCEMENT', index: aIdx },
                                    '*'
                                  );
                                }}
                                className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isItemSelected
                                  ? 'bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/80'
                                  : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                  }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[9px] uppercase font-bold text-gray-500 font-mono">
                                    #{aIdx + 1}
                                  </span>
                                  <span className="truncate text-gray-300">
                                    {item.text || 'Empty announcement'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => handleMoveAnnouncementItem(aIdx, 'up', e)}
                                    disabled={aIdx === 0}
                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                    title="Move up"
                                  >
                                    <ChevronUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleMoveAnnouncementItem(aIdx, 'down', e)}
                                    disabled={aIdx === announcementItems.length - 1}
                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                    title="Move down"
                                  >
                                    <ChevronDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDuplicateAnnouncementItem(aIdx, e)}
                                    className="p-0.5 text-gray-400 hover:text-white"
                                    title="Duplicate"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteAnnouncementItem(aIdx, e)}
                                    className="p-0.5 text-gray-400 hover:text-rose-400"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Store Header */}
                    <div
                      className={`rounded-lg border transition-all ${selectedSectionId === 'header'
                        ? 'bg-[#282828] border-emerald-500 shadow-sm'
                        : 'bg-[#202020] border-[#2E2E2E] hover:border-[#3E3E3E]'
                        }`}
                    >
                      <div
                        onClick={() => {
                          setIsHeaderGroupOpen(true);
                          if (selectedSectionId === 'header') {
                            setSelectedSectionId(null);
                            setSelectedBlockIdx(null);
                            setSelectedSlideBlockIdx(null);
                          } else {
                            setSelectedSectionId('header');
                            setSelectedBlockIdx(null);
                            setSelectedSlideBlockIdx(null);
                          }
                        }}
                        className="p-2 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <MenuIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <div className="truncate">
                            <p className={`text-xs font-semibold truncate ${selectedSectionId === 'header' ? 'text-white' : 'text-gray-200'}`}>
                              Header
                            </p>
                            <span className="text-[10px] text-gray-500 truncate block">
                              {headerBlocks.length} block{headerBlocks.length === 1 ? '' : 's'} arranged
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 text-gray-400">
                          {selectedSectionId === 'header' ? (
                            <ChevronDown className="w-3.5 h-3.5 text-emerald-400 transition-transform" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-gray-500 transition-transform" />
                          )}
                        </div>
                      </div>

                      {/* Header Blocks Tree */}
                      {selectedSectionId === 'header' && (
                        <div className="px-2.5 pb-2 pt-1 border-t border-[#333] space-y-1">
                          <div className="flex items-center justify-between pb-1">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                              Header Blocks ({headerBlocks.length})
                            </span>
                          </div>

                          {headerBlocks.map((blk, hIdx) => {
                            const isBlkSelected = selectedBlockIdx === hIdx;
                            const blockLabel =
                              blk.type === 'logo'
                                ? 'Logo'
                                : blk.type === 'navigation'
                                  ? 'Navigation Menu'
                                  : blk.type === 'search'
                                    ? 'Search Trigger'
                                    : blk.type === 'actions'
                                      ? 'Utility Icons'
                                      : blk.type === 'button'
                                        ? 'Action Button'
                                        : blk.type;

                            return (
                              <div
                                key={blk.id || hIdx}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedBlockIdx(hIdx);
                                  setSelectedSlideBlockIdx(null);
                                }}
                                className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isBlkSelected
                                  ? 'bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/80'
                                  : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                  }`}
                              >
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-[9px] uppercase font-bold text-gray-500 font-mono">
                                    #{hIdx + 1}
                                  </span>
                                  <span className="truncate text-gray-300">
                                    {blockLabel}
                                  </span>
                                </div>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => handleMoveHeaderBlock(hIdx, 'up', e)}
                                    disabled={hIdx === 0}
                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                    title="Move up"
                                  >
                                    <ChevronUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleMoveHeaderBlock(hIdx, 'down', e)}
                                    disabled={hIdx === headerBlocks.length - 1}
                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                    title="Move down"
                                  >
                                    <ChevronDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDuplicateHeaderBlock(hIdx, e)}
                                    className="p-0.5 text-gray-400 hover:text-white"
                                    title="Duplicate"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteHeaderBlock(hIdx, e)}
                                    className="p-0.5 text-gray-400 hover:text-rose-400"
                                    title="Delete"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}

                          {/* Add Header Block Buttons */}
                          <div className="pt-1 grid grid-cols-2 gap-1 text-[10px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddHeaderBlock('logo');
                              }}
                              className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                            >
                              <Plus className="w-2.5 h-2.5 text-emerald-400" /> Logo
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddHeaderBlock('navigation');
                              }}
                              className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                            >
                              <Plus className="w-2.5 h-2.5 text-emerald-400" /> Nav Menu
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddHeaderBlock('actions');
                              }}
                              className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                            >
                              <Plus className="w-2.5 h-2.5 text-emerald-400" /> Actions
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddHeaderBlock('button');
                              }}
                              className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                            >
                              <Plus className="w-2.5 h-2.5 text-emerald-400" /> Button
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* TEMPLATE SECTIONS HEADER */}
              <div className="p-3 bg-[#171717] border-b border-[#2C2C2C] flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                    Template: {activeTemplate?.name}
                  </span>
                </div>
                <span className="text-[10px] bg-[#2A2A2A] text-gray-300 px-2 py-0.5 rounded-full font-mono">
                  {templateSections.length} sections
                </span>
              </div>

              {/* Sections list */}
              <div className="flex-1 p-3 space-y-1.5 overflow-y-auto scrollbar-thin">
                {templateSections.length === 0 ? (
                  <div className="text-center py-12 px-4 border border-dashed border-[#333] rounded-lg">
                    <Layers className="w-6 h-6 text-gray-500 mx-auto mb-2" />
                    <p className="text-xs font-medium text-gray-300">No sections added yet</p>
                    <p className="text-[11px] text-gray-500 mt-1">Click &quot;Add Section&quot; below to start.</p>
                  </div>
                ) : (
                  templateSections.map((sec, idx) => {
                    const isSelected = selectedSectionId === sec.id;
                    const def = SECTION_REGISTRY[sec.sectionType];
                    const blocks = sec.blocks || [];

                    return (
                      <div
                        key={sec.id}
                        className={`rounded-lg border transition-all ${isSelected
                          ? 'bg-[#282828] border-emerald-500 shadow-sm'
                          : 'bg-[#202020] border-[#2E2E2E] hover:border-[#3E3E3E]'
                          }`}
                      >
                        <div
                          onClick={() => {
                            setSelectedSectionId(sec.id);
                            setSelectedBlockIdx(null);
                            setSelectedSlideBlockIdx(null);
                          }}
                          className="p-2.5 flex items-center justify-between cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[10px] font-mono text-gray-500 w-4">{idx + 1}</span>
                            <div className="truncate">
                              <p className={`text-xs font-semibold truncate ${isSelected ? 'text-white' : 'text-gray-200'}`}>
                                {sec.settings?.sectionTitle || def?.name || sec.sectionType}
                              </p>
                              <span className="text-[10px] text-gray-500 font-mono truncate block">
                                {sec.sectionType}
                              </span>
                            </div>
                          </div>

                          {/* Quick Controls */}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => moveSection(idx, 'up', e)}
                              disabled={idx === 0}
                              className="p-1 text-gray-400 hover:text-white disabled:opacity-20"
                              title="Move up"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => moveSection(idx, 'down', e)}
                              disabled={idx === templateSections.length - 1}
                              className="p-1 text-gray-400 hover:text-white disabled:opacity-20"
                              title="Move down"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleVisibility(sec.id, e)}
                              className="p-1 text-gray-400 hover:text-white"
                              title={sec.isVisible ? 'Hide' : 'Show'}
                            >
                              {sec.isVisible ? (
                                <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDuplicateSection(sec.id, e)}
                              className="p-1 text-gray-400 hover:text-white"
                              title="Duplicate"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteSection(sec.id, e)}
                              className="p-1 text-gray-400 hover:text-rose-400"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Blocks or Slides list inside selected section */}
                        {isSelected && sec.sectionType === 'hero-slider' && (
                          <div className="px-3 pb-2.5 pt-1 border-t border-[#333] space-y-2">
                            <div className="flex items-center justify-between pb-1">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                                Slides ({blocks.length})
                              </span>
                              <button
                                type="button"
                                onClick={handleAddSlide}
                                className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" /> Add Slide
                              </button>
                            </div>

                            {blocks.map((slide: any, sIdx: number) => {
                              const isSlideSelected = selectedBlockIdx === sIdx;
                              const slideChildBlocks = ensureSlideBlocks(slide);

                              return (
                                <div key={slide.id || sIdx} className="space-y-1">
                                  {/* Slide row */}
                                  <div
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedBlockIdx(sIdx);
                                      setSelectedSlideBlockIdx(null);
                                      iframeRef.current?.contentWindow?.postMessage(
                                        { type: 'AURA_SELECT_SLIDE', slideIndex: sIdx },
                                        '*'
                                      );
                                    }}
                                    className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isSlideSelected && selectedSlideBlockIdx === null
                                      ? 'bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/80'
                                      : isSlideSelected
                                        ? 'bg-[#262626] text-white font-medium'
                                        : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                      }`}
                                  >
                                    <div className="flex items-center gap-1.5 truncate">
                                      <span className="text-[9px] uppercase font-bold text-gray-500 font-mono">
                                        #{sIdx + 1}
                                      </span>
                                      <span className="truncate text-gray-300">
                                        {slide.heading || slide.title || slide.subheading || `Slide ${sIdx + 1}`}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={(e) => handleMoveBlock(sIdx, 'up', e)}
                                        disabled={sIdx === 0}
                                        className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                        title="Move slide up"
                                      >
                                        <ChevronUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleMoveBlock(sIdx, 'down', e)}
                                        disabled={sIdx === blocks.length - 1}
                                        className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                        title="Move slide down"
                                      >
                                        <ChevronDown className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDuplicateBlock(sIdx, e)}
                                        className="p-0.5 text-gray-400 hover:text-white"
                                        title="Duplicate slide"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDeleteBlock(sIdx, e)}
                                        className="p-0.5 text-gray-400 hover:text-rose-400"
                                        title="Delete slide"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Blocks inside this Slide */}
                                  {isSlideSelected && (
                                    <div className="pl-3 py-1 space-y-1 border-l-2 border-emerald-700/60 ml-2">
                                      <div className="flex items-center justify-between text-[9px] text-gray-400 font-semibold uppercase pb-0.5">
                                        <span>Blocks ({slideChildBlocks.length})</span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedBlockIdx(sIdx);
                                            setIsAddBlockOpen(true);
                                          }}
                                          className="text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 font-bold"
                                        >
                                          <Plus className="w-2.5 h-2.5" /> Add Block
                                        </button>
                                      </div>

                                      {slideChildBlocks.map((cBlk: any, cbIdx: number) => {
                                        const cBlkDef = BLOCK_REGISTRY[cBlk.type || 'text'];
                                        const isChildSelected = selectedSlideBlockIdx === cbIdx;

                                        return (
                                          <div
                                            key={cBlk.id || cbIdx}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedBlockIdx(sIdx);
                                              setSelectedSlideBlockIdx(cbIdx);
                                            }}
                                            className={`flex items-center justify-between p-1 rounded text-[10px] cursor-pointer transition-colors ${isChildSelected
                                              ? 'bg-emerald-900/70 text-emerald-200 font-semibold border border-emerald-700/60'
                                              : 'bg-[#181818] text-gray-400 hover:bg-[#222]'
                                              }`}
                                          >
                                            <div className="flex items-center gap-1 truncate">
                                              <span className="text-[8px] uppercase font-bold text-gray-500 font-mono">
                                                {cBlkDef?.name || cBlk.type}
                                              </span>
                                              <span className="truncate text-gray-300">
                                                {cBlk.text || cBlk.heading || cBlk.content || `#${cbIdx + 1}`}
                                              </span>
                                            </div>

                                            <div className="flex items-center gap-0.5 shrink-0">
                                              <button
                                                type="button"
                                                onClick={(e) => handleMoveSlideBlock(sIdx, cbIdx, 'up', e)}
                                                disabled={cbIdx === 0}
                                                className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                                title="Move block up"
                                              >
                                                <ChevronUp className="w-2.5 h-2.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => handleMoveSlideBlock(sIdx, cbIdx, 'down', e)}
                                                disabled={cbIdx === slideChildBlocks.length - 1}
                                                className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                                title="Move block down"
                                              >
                                                <ChevronDown className="w-2.5 h-2.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => handleDuplicateSlideBlock(sIdx, cbIdx, e)}
                                                className="p-0.5 text-gray-400 hover:text-white"
                                                title="Duplicate block"
                                              >
                                                <Copy className="w-2.5 h-2.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => handleDeleteSlideBlock(sIdx, cbIdx, e)}
                                                className="p-0.5 text-gray-400 hover:text-rose-400"
                                                title="Delete block"
                                              >
                                                <Trash2 className="w-2.5 h-2.5" />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            <button
                              type="button"
                              onClick={handleAddSlide}
                              className="w-full py-1.5 px-2 bg-[#222] hover:bg-[#2a2a2a] border border-dashed border-[#444] rounded text-[11px] text-gray-300 hover:text-white font-medium flex items-center justify-center gap-1 transition-colors mt-2"
                            >
                              <Plus className="w-3 h-3 text-emerald-400" />
                              <span>Add Slide</span>
                            </button>
                          </div>
                        )}

                        {/* Horizontal Carousel Dynamic Source Info in Left Tree */}
                        {isSelected && sec.sectionType === 'horizontal-carousel' && (sec.settings?.sourceType === 'products' || sec.settings?.sourceType === 'collections') && (
                          <div className="px-3 pb-2 pt-1 border-t border-[#333]">
                            <span className="text-[10px] text-emerald-400 font-mono">
                              ● {sec.settings?.sourceType === 'products' ? 'Dynamic Products' : 'Dynamic Collections'}
                            </span>
                          </div>
                        )}

                        {/* Testimonials Reviews list inside selected section */}
                        {isSelected && sec.sectionType === 'testimonials' && (
                          <div className="px-3 pb-2.5 pt-1 border-t border-[#333] space-y-1.5">
                            <div className="flex items-center justify-between pb-1">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-amber-400">
                                Reviews ({(Array.isArray(sec.blocks) ? sec.blocks : []).length})
                              </span>
                              <button
                                type="button"
                                onClick={handleAddTestimonial}
                                className="text-[10px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" /> Add Review
                              </button>
                            </div>

                            {(() => {
                              let revList: any[] = [];
                              if (Array.isArray(sec.blocks)) revList = sec.blocks;
                              else if (typeof sec.blocks === 'string') {
                                try { revList = JSON.parse(sec.blocks); } catch { revList = []; }
                              }

                              if (revList.length === 0) {
                                return (
                                  <div className="py-2 text-center text-[10px] text-gray-500 border border-dashed border-[#333] rounded">
                                    No reviews. Click Add Review.
                                  </div>
                                );
                              }

                              return revList.map((rev: any, rIdx: number) => {
                                const isRevSelected = selectedBlockIdx === rIdx;
                                const revName = rev.name || rev.title || `Review #${rIdx + 1}`;
                                const stars = Number(rev.rating || 5);

                                return (
                                  <div
                                    key={rev.id || rIdx}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedBlockIdx(rIdx);
                                      setSelectedColumnIdx(null);
                                      setSelectedElementIdx(null);
                                    }}
                                    className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isRevSelected
                                        ? 'bg-amber-950/80 text-amber-200 font-semibold border border-amber-800/80'
                                        : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                      }`}
                                  >
                                    <div className="flex items-center gap-1.5 truncate">
                                      <span className="text-[9px] uppercase font-bold text-amber-400 font-mono">
                                        #{rIdx + 1}
                                      </span>
                                      <span className="truncate text-gray-200">
                                        {revName}
                                      </span>
                                      <span className="text-[9px] font-mono text-amber-400">
                                        {'★'.repeat(stars)}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                      <button
                                        type="button"
                                        onClick={(e) => rIdx > 0 && handleMoveTestimonial(rIdx, rIdx - 1, e)}
                                        disabled={rIdx === 0}
                                        className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                        title="Move up"
                                      >
                                        <ChevronUp className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => rIdx < revList.length - 1 && handleMoveTestimonial(rIdx, rIdx + 1, e)}
                                        disabled={rIdx === revList.length - 1}
                                        className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                        title="Move down"
                                      >
                                        <ChevronDown className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDuplicateTestimonial(rIdx, e)}
                                        className="p-0.5 text-gray-400 hover:text-white"
                                        title="Duplicate review"
                                      >
                                        <Copy className="w-2.5 h-2.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDeleteTestimonial(rIdx, e)}
                                        className="p-0.5 text-gray-400 hover:text-rose-400"
                                        title="Delete review"
                                      >
                                        <Trash2 className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}

                        {/* Flexible Columns & Elements Tree inside selected section */}
                        {isSelected &&
                          sec.sectionType !== 'hero-slider' &&
                          sec.sectionType !== 'testimonials' &&
                          !(sec.sectionType === 'horizontal-carousel' && (sec.settings?.sourceType === 'products' || sec.settings?.sourceType === 'collections')) && (
                            <div className="px-3 pb-2.5 pt-1 border-t border-[#333] space-y-1.5">
                              <div className="flex items-center justify-between pb-1">
                                <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                                  Columns ({selectedColumns.length})
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAddColumn();
                                  }}
                                  className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                                >
                                  <Plus className="w-3 h-3" /> Add Column
                                </button>
                              </div>

                              {selectedColumns.map((col, cIdx) => {
                                const isColActive = selectedColumnIdx === cIdx;
                                const colElements = col.elements || [];

                                return (
                                  <div key={col.id || cIdx} className="space-y-1">
                                    {/* Column row */}
                                    <div
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedColumnIdx(cIdx);
                                        setSelectedElementIdx(null);
                                      }}
                                      className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isColActive && selectedElementIdx === null
                                        ? 'bg-blue-950/80 text-blue-300 font-semibold border border-blue-800/80'
                                        : isColActive
                                          ? 'bg-[#262626] text-white font-medium'
                                          : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                        }`}
                                    >
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="text-[9px] uppercase font-bold text-blue-400 font-mono">
                                          #{cIdx + 1}
                                        </span>
                                        <span className="truncate text-gray-200">
                                          {col.title || `Column ${cIdx + 1}`}
                                        </span>
                                        <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                                          {col.width || '50%'}
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                        <button
                                          type="button"
                                          onClick={() => cIdx > 0 && handleReorderColumns(cIdx, cIdx - 1)}
                                          disabled={cIdx === 0}
                                          className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                          title="Move column up"
                                        >
                                          <ChevronUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => cIdx < selectedColumns.length - 1 && handleReorderColumns(cIdx, cIdx + 1)}
                                          disabled={cIdx === selectedColumns.length - 1}
                                          className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                          title="Move column down"
                                        >
                                          <ChevronDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDuplicateColumn(cIdx)}
                                          className="p-0.5 text-gray-400 hover:text-white"
                                          title="Duplicate column"
                                        >
                                          <Copy className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveColumn(cIdx)}
                                          className="p-0.5 text-gray-400 hover:text-rose-400"
                                          title="Delete column"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>

                                    {/* Elements inside this column */}
                                    {isColActive && (
                                      <div className="pl-3 py-1 space-y-1 border-l-2 border-emerald-600/50 ml-2">
                                        <div className="flex items-center justify-between text-[9px] text-gray-400 font-semibold uppercase pb-0.5">
                                          <span>Elements ({colElements.length})</span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedColumnIdx(cIdx);
                                              setIsAddElementOpen(true);
                                            }}
                                            className="text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 font-bold"
                                          >
                                            <Plus className="w-2.5 h-2.5" /> Add Element
                                          </button>
                                        </div>

                                        {colElements.length === 0 ? (
                                          <div className="py-2 text-center text-[10px] text-gray-500 border border-dashed border-[#333] rounded">
                                            Empty column. Click Add Element.
                                          </div>
                                        ) : (
                                          colElements.map((el, eIdx) => {
                                            const isElActive = selectedElementIdx === eIdx;
                                            const elText =
                                              el.settings?.text ||
                                              el.settings?.heading ||
                                              el.settings?.buttonText ||
                                              (el.type === 'form' ? (el.settings?.title || el.settings?.formName || 'Form Builder') : '') ||
                                              (el.type === 'custom-html' ? 'Custom Code' : el.type);

                                            return (
                                              <div
                                                key={el.id || eIdx}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  setSelectedColumnIdx(cIdx);
                                                  setSelectedElementIdx(eIdx);
                                                }}
                                                className={`flex items-center justify-between p-1 rounded text-[10px] cursor-pointer transition-colors ${isElActive
                                                  ? 'bg-emerald-900/70 text-emerald-200 font-semibold border border-emerald-700/60'
                                                  : 'bg-[#181818] text-gray-400 hover:bg-[#222]'
                                                  }`}
                                              >
                                                <div className="flex items-center gap-1.5 truncate">
                                                  <span className="text-[8px] uppercase font-bold text-gray-400 font-mono">
                                                    {el.type}
                                                  </span>
                                                  <span className="truncate text-gray-300">
                                                    {typeof elText === 'string' ? elText : el.type}
                                                  </span>
                                                </div>

                                                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                                                  <button
                                                    type="button"
                                                    onClick={() => eIdx > 0 && handleReorderElements(eIdx, eIdx - 1)}
                                                    disabled={eIdx === 0}
                                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                                    title="Move element up"
                                                  >
                                                    <ChevronUp className="w-2.5 h-2.5" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => eIdx < colElements.length - 1 && handleReorderElements(eIdx, eIdx + 1)}
                                                    disabled={eIdx === colElements.length - 1}
                                                    className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                                    title="Move element down"
                                                  >
                                                    <ChevronDown className="w-2.5 h-2.5" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleDuplicateElement(eIdx)}
                                                    className="p-0.5 text-gray-400 hover:text-white"
                                                    title="Duplicate element"
                                                  >
                                                    <Copy className="w-2.5 h-2.5" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() => handleRemoveElement(eIdx)}
                                                    className="p-0.5 text-gray-400 hover:text-rose-400"
                                                    title="Delete element"
                                                  >
                                                    <Trash2 className="w-2.5 h-2.5" />
                                                  </button>
                                                </div>
                                              </div>
                                            );
                                          })
                                        )}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Add Section Button Footer */}
              <div className="p-3 border-t border-[#2C2C2C] bg-[#141414]">
                <button
                  type="button"
                  onClick={() => setIsAddSectionOpen(true)}
                  className="w-full py-2.5 rounded-lg bg-[#242424] hover:bg-[#2E2E2E] text-white text-xs font-semibold flex items-center justify-center gap-2 border border-[#3A3A3A] transition-colors"
                >
                  <Plus className="w-4 h-4 text-emerald-400" />
                  <span>Add Section</span>
                </button>
              </div>

              {/* FOOTER TAB (Direct Tab with Caret Open/Close) */}
              <div className="p-3 bg-[#171717] border-t border-[#2C2C2C]">
                <div
                  className={`rounded-lg border transition-all ${selectedSectionId === 'footer'
                    ? 'bg-[#282828] border-emerald-500 shadow-sm'
                    : 'bg-[#202020] border-[#2E2E2E] hover:border-[#3E3E3E]'
                    }`}
                >
                  <div
                    onClick={() => {
                      if (selectedSectionId === 'footer') {
                        setIsFooterOpen(!isFooterOpen);
                      } else {
                        setSelectedSectionId('footer');
                        setSelectedBlockIdx(null);
                        setSelectedSlideBlockIdx(null);
                        setIsFooterOpen(true);
                      }
                    }}
                    className="p-2.5 flex items-center justify-between cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PanelBottom className="w-4 h-4 text-emerald-400 shrink-0" />
                      <div className="truncate">
                        <p className={`text-xs font-semibold truncate ${selectedSectionId === 'footer' ? 'text-white' : 'text-gray-200'}`}>
                          Footer
                        </p>
                        <span className="text-[10px] text-gray-500 truncate block">
                          {footerColumns.length} column{footerColumns.length === 1 ? '' : 's'} configured
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFooterOpen(!isFooterOpen);
                      }}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                      title={isFooterOpen ? 'Collapse Footer' : 'Expand Footer'}
                    >
                      {isFooterOpen ? (
                        <ChevronDown className="w-4 h-4 text-emerald-400 transition-transform" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-500 transition-transform" />
                      )}
                    </button>
                  </div>

                  {/* Footer Columns Tree */}
                  {isFooterOpen && (
                    <div className="px-2.5 pb-2 pt-1 border-t border-[#333] space-y-1">
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                          Footer Columns ({footerColumns.length})
                        </span>
                      </div>

                      {footerColumns.map((col, fIdx) => {
                        const isColSelected = selectedBlockIdx === fIdx;
                        const colLabel = col.title || col.settings?.heading || `Column #${fIdx + 1}`;
                        const items = col.blocks || [];

                        return (
                          <div key={col.id || fIdx} className="space-y-1">
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBlockIdx(fIdx);
                                setSelectedSlideBlockIdx(null);
                              }}
                              className={`flex items-center justify-between p-1.5 rounded text-[11px] cursor-pointer transition-colors ${isColSelected && selectedSlideBlockIdx === null
                                ? 'bg-emerald-950/80 text-emerald-300 font-semibold border border-emerald-800/80'
                                : isColSelected
                                  ? 'bg-[#222] text-white border border-[#3A3A3A]'
                                  : 'bg-[#1A1A1A] text-gray-300 hover:bg-[#252525]'
                                }`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <span className="text-[9px] uppercase font-bold text-gray-500 font-mono">
                                  #{fIdx + 1}
                                </span>
                                <span className="truncate text-gray-300">
                                  {colLabel}
                                </span>
                                <span className="text-[9px] px-1 py-0.5 bg-black/40 text-gray-400 rounded">
                                  {col.span === 2 ? '2 col' : '1 col'}
                                </span>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => handleMoveFooterColumn(fIdx, 'up', e)}
                                  disabled={fIdx === 0}
                                  className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                  title="Move up"
                                >
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleMoveFooterColumn(fIdx, 'down', e)}
                                  disabled={fIdx === footerColumns.length - 1}
                                  className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                  title="Move down"
                                >
                                  <ChevronDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDuplicateFooterColumn(fIdx, e)}
                                  className="p-0.5 text-gray-400 hover:text-white"
                                  title="Duplicate"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleDeleteFooterColumn(fIdx, e)}
                                  className="p-0.5 text-gray-400 hover:text-rose-400"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            {/* Nested items inside this column when selected */}
                            {isColSelected && (
                              <div className="pl-3 pr-1 py-1 space-y-1 border-l-2 border-emerald-700/60 ml-2">
                                {items.map((item, itemIdx) => {
                                  const isItemSelected = selectedSlideBlockIdx === itemIdx;
                                  const itemLabel =
                                    item.settings?.text ||
                                    item.settings?.heading ||
                                    (item.type === 'menu' ? `Menu: ${item.settings?.menuHandle || 'main'}` : '') ||
                                    (item.type === 'socials' ? `Socials (${(item.settings?.links || []).length})` : '') ||
                                    (item.type === 'contact' ? 'Contact Info' : '') ||
                                    (item.type === 'newsletter' ? 'Newsletter' : '') ||
                                    (item.type === 'logo' ? 'Logo' : '') ||
                                    (item.type === 'button' ? `Button: ${item.settings?.text || 'CTA'}` : '') ||
                                    item.type;

                                  return (
                                    <div
                                      key={item.id || itemIdx}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedBlockIdx(fIdx);
                                        setSelectedSlideBlockIdx(itemIdx);
                                      }}
                                      className={`flex items-center justify-between p-1 rounded text-[10px] cursor-pointer transition-colors ${isItemSelected
                                        ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-600/70 font-medium'
                                        : 'bg-[#181818] text-gray-300 hover:bg-[#222] border border-[#2A2A2A]'
                                        }`}
                                    >
                                      <div className="flex items-center gap-1.5 truncate">
                                        <span className="text-[8px] uppercase tracking-wider px-1 py-0.5 bg-black/60 rounded text-emerald-400 font-mono">
                                          {item.type}
                                        </span>
                                        <span className="truncate text-gray-300">
                                          {itemLabel}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-0.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={(e) => handleMoveFooterColumnItem(fIdx, itemIdx, 'up', e)}
                                          disabled={itemIdx === 0}
                                          className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                          title="Move item up"
                                        >
                                          <ChevronUp className="w-2.5 h-2.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleMoveFooterColumnItem(fIdx, itemIdx, 'down', e)}
                                          disabled={itemIdx === items.length - 1}
                                          className="p-0.5 text-gray-400 hover:text-white disabled:opacity-20"
                                          title="Move item down"
                                        >
                                          <ChevronDown className="w-2.5 h-2.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleDuplicateFooterColumnItem(fIdx, itemIdx, e)}
                                          className="p-0.5 text-gray-400 hover:text-white"
                                          title="Duplicate item"
                                        >
                                          <Copy className="w-2.5 h-2.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => handleDeleteFooterColumnItem(fIdx, itemIdx, e)}
                                          className="p-0.5 text-gray-400 hover:text-rose-400"
                                          title="Delete item"
                                        >
                                          <Trash2 className="w-2.5 h-2.5" />
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })}

                                {/* Quick Add Item to this column */}
                                <div className="pt-1 space-y-1">
                                  <div className="text-[9px] text-gray-400 font-semibold flex items-center justify-between">
                                    <span>+ Add to Column:</span>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'heading');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Heading
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'text');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Rich Text
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'menu');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Menu Links
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'socials');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Social Links
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'newsletter');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Newsletter
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'contact');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Contact Info
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'logo');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Logo
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleAddFooterColumnItem(fIdx, 'button');
                                      }}
                                      className="py-1 px-1 bg-[#202020] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                                    >
                                      <Plus className="w-2 h-2 text-emerald-400" /> Button
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Add Footer Column Buttons */}
                      <div className="pt-2 grid grid-cols-2 gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddFooterColumn(1);
                          }}
                          className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                        >
                          <Plus className="w-2.5 h-2.5 text-emerald-400" /> Add Column
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddFooterColumn(2);
                          }}
                          className="py-1 px-1.5 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                        >
                          <Plus className="w-2.5 h-2.5 text-emerald-400" /> Wide Column (2x)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GLOBAL THEME SETTINGS */}
          {activeTab === 'settings' && (
            <div className="flex-1 p-4 overflow-y-auto space-y-6 scrollbar-thin">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                  Storewide Styling
                </span>
                <h3 className="text-sm font-bold text-white mt-0.5">Global Theme Settings</h3>
                <p className="text-[11px] text-gray-400 mt-1">
                  Styles configured here apply across all page templates.
                </p>
              </div>

              {/* Storefront Logo & Favicon */}
              <div className="space-y-4 pt-4 border-t border-[#2C2C2C]">
                <div>
                  <h4 className="text-xs font-semibold text-gray-200">Storefront Logo</h4>
                  <p className="text-[11px] text-gray-400 mb-2">Primary logo displayed in your header navigation.</p>
                  <ImageUploadField
                    value={(themeData.settings as any).logoUrl || ''}
                    onChange={(url) => handleGlobalSettingChange('logoUrl', url)}
                    theme="dark"
                    aspectRatio="auto"
                  />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-gray-200">Favicon Icon</h4>
                  <p className="text-[11px] text-gray-400 mb-2">Browser tab icon (32x32px recommended PNG or SVG).</p>
                  <ImageUploadField
                    value={(themeData.settings as any).faviconUrl || ''}
                    onChange={(url) => handleGlobalSettingChange('faviconUrl', url)}
                    theme="dark"
                    aspectRatio="square"
                  />
                </div>
              </div>

              {/* Brand Colors */}
              <div className="space-y-3 pt-4 border-t border-[#2C2C2C]">
                <h4 className="text-xs font-semibold text-gray-200">Colors</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Primary Color</span>
                    <input
                      type="color"
                      value={themeData.settings.primaryColor}
                      onChange={(e) => handleGlobalSettingChange('primaryColor', e.target.value)}
                      className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Accent Color</span>
                    <input
                      type="color"
                      value={themeData.settings.accentColor}
                      onChange={(e) => handleGlobalSettingChange('accentColor', e.target.value)}
                      className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-400">Background Color</span>
                    <input
                      type="color"
                      value={themeData.settings.backgroundColor}
                      onChange={(e) => handleGlobalSettingChange('backgroundColor', e.target.value)}
                      className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-3 pt-4 border-t border-[#2C2C2C]">
                <h4 className="text-xs font-semibold text-gray-200">Typography</h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-gray-400 block mb-1">Heading Font</label>
                    <select
                      value={themeData.settings.headingFont}
                      onChange={(e) => handleGlobalSettingChange('headingFont', e.target.value)}
                      className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white"
                    >
                      <option value="Inter">Inter (Sans-serif Modern)</option>
                      <option value="Playfair Display">Playfair Display (Editorial Serif)</option>
                      <option value="Cinzel">Cinzel (Luxury Classical)</option>
                      <option value="Space Grotesk">Space Grotesk (Tech Minimal)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Layout & Borders */}
              <div className="space-y-3 pt-4 border-t border-[#2C2C2C]">
                <h4 className="text-xs font-semibold text-gray-200">Layout & Radius</h4>
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="text-gray-400 block mb-1">Corner Border Radius</label>
                    <select
                      value={themeData.settings.borderRadius}
                      onChange={(e) => handleGlobalSettingChange('borderRadius', e.target.value)}
                      className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white"
                    >
                      <option value="0px">Sharp (0px)</option>
                      <option value="0.375rem">Subtle Rounded (6px)</option>
                      <option value="0.5rem">Standard (8px)</option>
                      <option value="1rem">Spacious (16px)</option>
                      <option value="9999px">Pill / Full</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Custom CSS */}
              <div className="space-y-2 pt-4 border-t border-[#2C2C2C]">
                <h4 className="text-xs font-semibold text-gray-200">Custom Storefront CSS</h4>
                <textarea
                  value={themeData.settings.customCss || ''}
                  onChange={(e) => handleGlobalSettingChange('customCss', e.target.value)}
                  placeholder="/* Add global overrides e.g. .hero { filter: saturate(1.1); } */"
                  rows={4}
                  className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-emerald-400 font-mono"
                />
              </div>
            </div>
          )}


        </aside>

        {/* ------------------------------------------------------------- */}
        {/* CENTER COLUMN: Real-Time Live Preview Frame */}
        {/* ------------------------------------------------------------- */}
        <main className="flex-1 bg-[#121212] flex flex-col items-center justify-center p-4 overflow-hidden relative">
          <div
            className={`transition-all duration-300 bg-white overflow-hidden shadow-2xl relative ${deviceMode === 'desktop'
              ? 'w-full h-full rounded-md border border-[#2C2C2C]'
              : deviceMode === 'tablet'
                ? 'w-[768px] h-[92%] rounded-xl border-4 border-[#2A2A2A]'
                : 'w-[375px] h-[90%] rounded-[36px] border-8 border-[#2A2A2A]'
              }`}
          >
            {/* Live iframe connecting to real Next.js storefront preview route */}
            <iframe
              ref={iframeRef}
              key={`${activeTemplate.handle}-${previewKey}`}
              src={
                storeSlug
                  ? `/${storeSlug}/preview?template=${activeTemplate.handle}&v=${previewKey}`
                  : `/preview?template=${activeTemplate.handle}&v=${previewKey}`
              }
              title="Live Storefront Preview"
              className="w-full h-full border-none select-none"
            />
          </div>
        </main>

        {/* ------------------------------------------------------------- */}
        {/* RIGHT COLUMN: Settings Inspector (Section or Block) */}
        {/* ------------------------------------------------------------- */}
        <aside className="w-80 bg-[#1A1A1A] border-l border-[#2C2C2C] flex flex-col shrink-0 overflow-hidden">
          {selectedSectionId === 'announcement-bar' ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-[#2C2C2C] bg-[#141414]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">
                    Announcement Bar Settings
                  </span>
                  {selectedBlockIdx !== null && (
                    <button
                      onClick={() => setSelectedBlockIdx(null)}
                      className="text-[11px] text-gray-400 hover:text-white underline"
                    >
                      Back to Announcement Bar
                    </button>
                  )}
                </div>
                <h2 className="text-sm font-bold text-white mt-0.5 truncate">
                  {selectedBlockIdx !== null
                    ? `Notice #${selectedBlockIdx + 1}`
                    : 'Announcement Bar'}
                </h2>
                <p className="text-[11px] text-gray-400 leading-snug mt-1">
                  {selectedBlockIdx !== null
                    ? 'Configure announcement message, link destination, and styling.'
                    : 'Multi-slide notice bar displayed at the very top of your storefront.'}
                </p>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-5 scrollbar-thin text-xs">
                {selectedBlockIdx !== null ? (
                  /* SINGLE ANNOUNCEMENT ITEM INSPECTOR */
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-300 block">Announcement Text</label>
                      <textarea
                        rows={3}
                        value={announcementItems[selectedBlockIdx]?.text || ''}
                        placeholder="✨ Complimentary worldwide shipping on all orders over $100"
                        onChange={(e) =>
                          handleUpdateAnnouncementItem(selectedBlockIdx, { text: e.target.value })
                        }
                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-gray-300 block">Link URL (Optional)</label>
                      <input
                        type="text"
                        value={announcementItems[selectedBlockIdx]?.link || ''}
                        placeholder="/collections/all"
                        onChange={(e) =>
                          handleUpdateAnnouncementItem(selectedBlockIdx, { link: e.target.value })
                        }
                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="pt-4 border-t border-[#2C2C2C] flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => handleDeleteAnnouncementItem(selectedBlockIdx, e)}
                        className="py-1.5 px-3 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Notice
                      </button>
                    </div>
                  </div>
                ) : (
                  /* GENERAL ANNOUNCEMENT BAR SETTINGS */
                  <div className="space-y-5">
                    {/* Enable toggle */}
                    <div className="flex items-center justify-between p-3 rounded-lg bg-[#222] border border-[#2E2E2E]">
                      <div>
                        <label className="font-semibold text-gray-200 block">Enable Announcement Bar</label>
                        <span className="text-[11px] text-gray-400">Show or hide on storefront</span>
                      </div>
                      <input
                        type="checkbox"
                        checked={themeData.settings.announcementSettings?.enabled !== false}
                        onChange={(e) =>
                          handleUpdateAnnouncementSettings({ enabled: e.target.checked })
                        }
                        className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                      />
                    </div>

                    {/* Multi-announcement slider settings */}
                    <div className="space-y-3 pt-3 border-t border-[#2C2C2C]">
                      <h4 className="text-xs font-semibold text-gray-200">Slider Controls</h4>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                        <div>
                          <span className="font-medium text-gray-200 block">Auto-Rotate Announcements</span>
                          <span className="text-[11px] text-gray-400">Automatically cycle notices</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={themeData.settings.announcementSettings?.autoplay !== false}
                          onChange={(e) =>
                            handleUpdateAnnouncementSettings({ autoplay: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="font-medium text-gray-300">Slide Speed (seconds)</label>
                          <span className="text-[11px] font-mono text-emerald-400">
                            {themeData.settings.announcementSettings?.speed || 5}s
                          </span>
                        </div>
                        <input
                          type="range"
                          min="3"
                          max="12"
                          step="1"
                          value={themeData.settings.announcementSettings?.speed || 5}
                          onChange={(e) =>
                            handleUpdateAnnouncementSettings({ speed: parseInt(e.target.value) || 5 })
                          }
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                        <div>
                          <span className="font-medium text-gray-200 block">Show Navigation Arrows</span>
                          <span className="text-[11px] text-gray-400">Left & right arrows on desktop</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={themeData.settings.announcementSettings?.showArrows !== false}
                          onChange={(e) =>
                            handleUpdateAnnouncementSettings({ showArrows: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Text alignment */}
                    <div className="space-y-1.5 pt-3 border-t border-[#2C2C2C]">
                      <label className="font-semibold text-gray-300 block">Text Alignment</label>
                      <select
                        value={themeData.settings.announcementSettings?.alignment || 'center'}
                        onChange={(e) =>
                          handleUpdateAnnouncementSettings({ alignment: e.target.value })
                        }
                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </select>
                    </div>

                    {/* Typography & Dimensions */}
                    <div className="space-y-3 pt-3 border-t border-[#2C2C2C]">
                      <h4 className="text-xs font-semibold text-gray-200">Typography & Dimensions</h4>

                      {/* Font Size */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="font-medium text-gray-300">Font Size</label>
                          <span className="text-[11px] font-mono text-emerald-400">
                            {themeData.settings.announcementSettings?.fontSize || 12}px
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="10"
                            max="20"
                            step="1"
                            value={themeData.settings.announcementSettings?.fontSize || 12}
                            onChange={(e) =>
                              handleUpdateAnnouncementSettings({
                                fontSize: parseInt(e.target.value) || 12,
                              })
                            }
                            className="flex-1 accent-emerald-500 cursor-pointer"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min="10"
                              max="24"
                              value={themeData.settings.announcementSettings?.fontSize || 12}
                              onChange={(e) =>
                                handleUpdateAnnouncementSettings({
                                  fontSize: parseInt(e.target.value) || 12,
                                })
                              }
                              className="w-12 bg-[#242424] border border-[#3A3A3A] rounded p-1 text-xs text-white text-center focus:outline-none focus:border-emerald-500 font-mono"
                            />
                            <span className="text-[10px] text-gray-400">px</span>
                          </div>
                        </div>
                      </div>

                      {/* Height of Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="font-medium text-gray-300">Bar Height</label>
                          <span className="text-[11px] font-mono text-emerald-400">
                            {themeData.settings.announcementSettings?.height || 36}px
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="24"
                            max="72"
                            step="2"
                            value={themeData.settings.announcementSettings?.height || 36}
                            onChange={(e) =>
                              handleUpdateAnnouncementSettings({
                                height: parseInt(e.target.value) || 36,
                              })
                            }
                            className="flex-1 accent-emerald-500 cursor-pointer"
                          />
                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="number"
                              min="24"
                              max="100"
                              value={themeData.settings.announcementSettings?.height || 36}
                              onChange={(e) =>
                                handleUpdateAnnouncementSettings({
                                  height: parseInt(e.target.value) || 36,
                                })
                              }
                              className="w-12 bg-[#242424] border border-[#3A3A3A] rounded p-1 text-xs text-white text-center focus:outline-none focus:border-emerald-500 font-mono"
                            />
                            <span className="text-[10px] text-gray-400">px</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Colors */}
                    <div className="space-y-3 pt-3 border-t border-[#2C2C2C]">
                      <h4 className="text-xs font-semibold text-gray-200">Colors</h4>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Background Color</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-gray-400">
                            {themeData.settings.announcementSettings?.bgColor || '#0F172A'}
                          </span>
                          <input
                            type="color"
                            value={themeData.settings.announcementSettings?.bgColor || '#0F172A'}
                            onChange={(e) =>
                              handleUpdateAnnouncementSettings({ bgColor: e.target.value })
                            }
                            className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Text Color</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-gray-400">
                            {themeData.settings.announcementSettings?.textColor || '#FFFFFF'}
                          </span>
                          <input
                            type="color"
                            value={themeData.settings.announcementSettings?.textColor || '#FFFFFF'}
                            onChange={(e) =>
                              handleUpdateAnnouncementSettings({ textColor: e.target.value })
                            }
                            className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Notices list shortcut */}
                    <div className="space-y-2 pt-3 border-t border-[#2C2C2C]">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-gray-200">
                          Notices ({announcementItems.length})
                        </h4>
                        <button
                          type="button"
                          onClick={handleAddAnnouncementItem}
                          className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" /> Add Notice
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        {announcementItems.map((item, idx) => (
                          <div
                            key={item.id || idx}
                            onClick={() => setSelectedBlockIdx(idx)}
                            className="p-2 rounded bg-[#222] border border-[#2E2E2E] hover:border-[#3E3E3E] cursor-pointer flex items-center justify-between text-xs text-gray-300"
                          >
                            <span className="truncate">#{idx + 1}: {item.text}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : selectedSectionId === 'header' ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-[#2C2C2C] bg-[#141414]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">
                    Header Settings
                  </span>
                  {selectedBlockIdx !== null && (
                    <button
                      onClick={() => setSelectedBlockIdx(null)}
                      className="text-[11px] text-gray-400 hover:text-white underline"
                    >
                      Back to Header
                    </button>
                  )}
                </div>
                <h2 className="text-sm font-bold text-white mt-0.5 truncate">
                  {selectedBlockIdx !== null
                    ? `Block #${selectedBlockIdx + 1} (${headerBlocks[selectedBlockIdx]?.type?.toUpperCase()})`
                    : 'Store Header'}
                </h2>
                <p className="text-[11px] text-gray-400 leading-snug mt-1">
                  {selectedBlockIdx !== null
                    ? 'Configure block settings, branding, navigation, and actions.'
                    : 'Main storefront navigation header with customizable block system.'}
                </p>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-5 scrollbar-thin text-xs">
                {selectedBlockIdx !== null ? (
                  /* SINGLE HEADER BLOCK INSPECTOR */
                  (() => {
                    const blk = headerBlocks[selectedBlockIdx];
                    if (!blk) return null;
                    const bSettings = blk.settings || {};

                    return (
                      <div className="space-y-5">
                        {blk.type === 'logo' && (
                          <div className="space-y-4">
                            <div className="space-y-2">
                              <label className="font-semibold text-gray-300 block">Header Logo Image</label>
                              <p className="text-[11px] text-gray-400">
                                Upload a custom logo from your computer or provide a URL.
                              </p>
                              <ImageUploadField
                                value={bSettings.logoUrl || (themeData.settings as any).logoUrl || ''}
                                onChange={(url) => handleUpdateHeaderBlock(selectedBlockIdx, { logoUrl: url })}
                                theme="dark"
                                aspectRatio="auto"
                              />
                            </div>

                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <label className="font-semibold text-gray-300">Logo Width</label>
                                <span className="text-[11px] font-mono text-emerald-400">
                                  {bSettings.logoWidth || 130}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min="60"
                                max="260"
                                step="5"
                                value={bSettings.logoWidth || 130}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, {
                                    logoWidth: parseInt(e.target.value) || 130,
                                  })
                                }
                                className="w-full accent-emerald-500 cursor-pointer"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Logo Text (Fallback)</label>
                              <input
                                type="text"
                                value={bSettings.logoText || ''}
                                placeholder="AURA LUXE"
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { logoText: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        )}

                        {blk.type === 'navigation' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Menu Selection</label>
                              <select
                                value={bSettings.menuHandle || 'main-menu'}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { menuHandle: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              >
                                <option value="main-menu">Main Menu (Header)</option>
                                <option value="footer-menu">Footer Menu (Legal & Support)</option>
                              </select>
                              <p className="text-[11px] text-gray-500">
                                Select the menu navigation to render in this header block.
                              </p>
                            </div>

                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Links Alignment</label>
                              <select
                                value={bSettings.alignment || 'center'}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { alignment: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              >
                                <option value="left">Left Aligned</option>
                                <option value="center">Centered</option>
                                <option value="right">Right Aligned</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {blk.type === 'actions' && (
                          <div className="space-y-3">
                            <h4 className="text-xs font-semibold text-gray-200">Visible Utility Icons</h4>

                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                              <span className="font-medium text-gray-200">Search Icon</span>
                              <input
                                type="checkbox"
                                checked={bSettings.showSearch !== false}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { showSearch: e.target.checked })
                                }
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                              />
                            </div>

                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                              <span className="font-medium text-gray-200">Account Icon</span>
                              <input
                                type="checkbox"
                                checked={bSettings.showAccount !== false}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { showAccount: e.target.checked })
                                }
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                              />
                            </div>

                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                              <span className="font-medium text-gray-200">Shopping Cart / Bag</span>
                              <input
                                type="checkbox"
                                checked={bSettings.showCart !== false}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { showCart: e.target.checked })
                                }
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                              />
                            </div>
                          </div>
                        )}

                        {blk.type === 'button' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Button Label</label>
                              <input
                                type="text"
                                value={bSettings.buttonText || ''}
                                placeholder="Discover Catalog"
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { buttonText: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Button Link</label>
                              <input
                                type="text"
                                value={bSettings.buttonUrl || ''}
                                placeholder="/collections/all"
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { buttonUrl: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Button Style</label>
                              <select
                                value={bSettings.style || 'solid'}
                                onChange={(e) =>
                                  handleUpdateHeaderBlock(selectedBlockIdx, { style: e.target.value })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              >
                                <option value="solid">Solid Black</option>
                                <option value="outline">Clean Outline</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {blk.type === 'search' && (
                          <div className="space-y-1.5">
                            <label className="font-semibold text-gray-300 block">Search Placeholder</label>
                            <input
                              type="text"
                              value={bSettings.placeholder || ''}
                              placeholder="Search objects, timepieces, ceramics..."
                              onChange={(e) =>
                                handleUpdateHeaderBlock(selectedBlockIdx, { placeholder: e.target.value })
                              }
                              className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        )}

                        <div className="pt-4 border-t border-[#2C2C2C]">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteHeaderBlock(selectedBlockIdx, e)}
                            className="py-1.5 px-3 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Block
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  /* GENERAL HEADER SETTINGS */
                  <div className="space-y-5">
                    {/* Behavior toggles */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-gray-200">Header Behavior</h4>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                        <div>
                          <span className="font-medium text-gray-200 block">Sticky Header</span>
                          <span className="text-[11px] text-gray-400">Header stays fixed at top on scroll</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={themeData.settings.headerSettings?.sticky !== false}
                          onChange={(e) =>
                            handleUpdateHeaderSettings({ sticky: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                        <div>
                          <span className="font-medium text-gray-200 block">Transparent on Hero</span>
                          <span className="text-[11px] text-gray-400">Overlay over hero image without background</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={!!themeData.settings.headerSettings?.transparent}
                          onChange={(e) =>
                            handleUpdateHeaderSettings({ transparent: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* Default Navigation Menu */}
                    <div className="space-y-1.5 pt-3 border-t border-[#2C2C2C]">
                      <label className="font-semibold text-gray-300 block">Primary Navigation Menu</label>
                      <select
                        value={themeData.settings.headerSettings?.menuHandle || 'main-menu'}
                        onChange={(e) =>
                          handleUpdateHeaderSettings({ menuHandle: e.target.value })
                        }
                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        <option value="main-menu">Main Menu (Default)</option>
                        <option value="footer-menu">Footer Menu (Legal & Support)</option>
                      </select>
                    </div>

                    {/* Blocks list manager */}
                    <div className="space-y-2 pt-3 border-t border-[#2C2C2C]">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-gray-200">
                          Arranged Header Blocks ({headerBlocks.length})
                        </h4>
                      </div>
                      <div className="space-y-1.5">
                        {headerBlocks.map((blk, idx) => (
                          <div
                            key={blk.id || idx}
                            onClick={() => setSelectedBlockIdx(idx)}
                            className="p-2 rounded bg-[#222] border border-[#2E2E2E] hover:border-[#3E3E3E] cursor-pointer flex items-center justify-between text-xs text-gray-300"
                          >
                            <span className="font-mono text-emerald-400 uppercase text-[10px] font-bold">
                              {blk.type}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : selectedSectionId === 'footer' ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="p-4 border-b border-[#2C2C2C] bg-[#141414]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">
                    {selectedBlockIdx !== null
                      ? selectedSlideBlockIdx !== null
                        ? 'Footer Item Settings'
                        : 'Footer Column Settings'
                      : 'Footer Settings'}
                  </span>
                  {selectedSlideBlockIdx !== null ? (
                    <button
                      type="button"
                      onClick={() => setSelectedSlideBlockIdx(null)}
                      className="text-[11px] text-gray-400 hover:text-white underline flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" /> Back to Column
                    </button>
                  ) : selectedBlockIdx !== null ? (
                    <button
                      type="button"
                      onClick={() => setSelectedBlockIdx(null)}
                      className="text-[11px] text-gray-400 hover:text-white underline flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" /> Back to Footer
                    </button>
                  ) : null}
                </div>
                <h2 className="text-sm font-bold text-white mt-0.5 truncate">
                  {selectedBlockIdx !== null
                    ? selectedSlideBlockIdx !== null
                      ? `${(footerColumns[selectedBlockIdx]?.blocks?.[selectedSlideBlockIdx]?.type || 'Item').toUpperCase()} Item`
                      : footerColumns[selectedBlockIdx]?.title || `Column #${selectedBlockIdx + 1}`
                    : 'Store Footer'}
                </h2>
                <p className="text-[11px] text-gray-400 leading-snug mt-1">
                  {selectedBlockIdx !== null
                    ? selectedSlideBlockIdx !== null
                      ? `Inside Column #${selectedBlockIdx + 1} (${footerColumns[selectedBlockIdx]?.title || 'Column'})`
                      : 'Configure column width, title, and multiple items inside this column.'
                    : 'Customizable footer with modular column system, payment badges, and legal notices.'}
                </p>
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-5 scrollbar-thin text-xs">
                {selectedBlockIdx !== null && selectedSlideBlockIdx !== null ? (
                  /* ============================================================ */
                  /* 1. COLUMN ITEM (CHILD BLOCK) INSPECTOR                      */
                  /* ============================================================ */
                  (() => {
                    const col = footerColumns[selectedBlockIdx];
                    if (!col || !col.blocks || !col.blocks[selectedSlideBlockIdx]) return null;
                    const item = col.blocks[selectedSlideBlockIdx];
                    const iSettings = item.settings || {};

                    return (
                      <div className="space-y-5">
                        {/* ITEM TYPE BADGE */}
                        <div className="flex items-center justify-between pb-2 border-b border-[#2C2C2C]">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-800/80">
                              {item.type}
                            </span>
                            <span className="text-xs text-gray-300 font-medium">
                              Item #{selectedSlideBlockIdx + 1}
                            </span>
                          </div>
                        </div>

                        {/* HEADING ITEM */}
                        {item.type === 'heading' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Heading Text</label>
                              <input
                                type="text"
                                value={iSettings.text || ''}
                                placeholder="Heading text"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    text: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                              <div>
                                <span className="font-medium text-gray-200 block">Large Brand Title</span>
                                <span className="text-[11px] text-gray-400">Display with large serif styling</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={!!iSettings.isTitle}
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    isTitle: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                              />
                            </div>
                          </div>
                        )}

                        {/* TEXT ITEM */}
                        {item.type === 'text' && (
                          <div className="space-y-1.5">
                            <label className="font-semibold text-gray-300 block">Content / Bio</label>
                            <textarea
                              rows={4}
                              value={iSettings.text || iSettings.content || ''}
                              placeholder="Write a bio, mission statement, or custom announcement..."
                              onChange={(e) =>
                                handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                  text: e.target.value,
                                })
                              }
                              className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        )}

                        {/* MENU LINKS ITEM */}
                        {item.type === 'menu' && (
                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Menu Navigation Handle</label>
                              <select
                                value={iSettings.menuHandle || 'main-menu'}
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    menuHandle: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              >
                                <option value="main-menu">Main Navigation Menu (Home, Shop, About...)</option>
                                <option value="footer-menu">Footer Legal & Support Menu (Terms, Privacy...)</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {/* NEWSLETTER ITEM */}
                        {item.type === 'newsletter' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Subtext / Invitation</label>
                              <textarea
                                rows={2}
                                value={iSettings.subtext || ''}
                                placeholder="Private invitations to limited editions and 15% off..."
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    subtext: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Input Placeholder</label>
                              <input
                                type="text"
                                value={iSettings.placeholder || ''}
                                placeholder="Enter your email address"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    placeholder: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Button Text / Aria Label</label>
                              <input
                                type="text"
                                value={iSettings.buttonText || ''}
                                placeholder="Subscribe"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    buttonText: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        )}

                        {/* CONTACT ITEM */}
                        {item.type === 'contact' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Support Email</label>
                              <input
                                type="email"
                                value={iSettings.email || ''}
                                placeholder="concierge@auraluxe.store"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    email: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Phone Number</label>
                              <input
                                type="text"
                                value={iSettings.phone || ''}
                                placeholder="+1 (800) 555-0199"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    phone: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Physical Address</label>
                              <input
                                type="text"
                                value={iSettings.address || ''}
                                placeholder="452 Broadway, Floor 4, New York, NY 10013"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    address: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        )}

                        {/* LOGO ITEM */}
                        {item.type === 'logo' && (
                          <div className="space-y-4">
                            <ImageUploadField
                              label="Footer Logo Image"
                              value={iSettings.logoUrl || ''}
                              onChange={(url) =>
                                handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                  logoUrl: url,
                                })
                              }
                            />
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between">
                                <label className="font-semibold text-gray-300">Logo Width</label>
                                <span className="text-[11px] font-mono text-gray-400">
                                  {iSettings.width || 120}px
                                </span>
                              </div>
                              <input
                                type="range"
                                min={60}
                                max={300}
                                step={10}
                                value={iSettings.width || 120}
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    width: Number(e.target.value),
                                  })
                                }
                                className="w-full accent-emerald-500 cursor-pointer"
                              />
                            </div>
                          </div>
                        )}

                        {/* BUTTON ITEM */}
                        {item.type === 'button' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Button Label</label>
                              <input
                                type="text"
                                value={iSettings.text || ''}
                                placeholder="Shop Collections"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    text: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Destination URL</label>
                              <input
                                type="text"
                                value={iSettings.url || ''}
                                placeholder="/collections/all"
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    url: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>
                          </div>
                        )}

                        {/* SOCIALS ITEM (ADVANCED SOCIAL LINKS MANAGER) */}
                        {item.type === 'socials' && (
                          <div className="space-y-4">
                            <div className="space-y-1.5">
                              <label className="font-semibold text-gray-300 block">Subtext / Heading</label>
                              <input
                                type="text"
                                value={iSettings.subtext || ''}
                                placeholder="Follow our journey across all channels."
                                onChange={(e) =>
                                  handleUpdateFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, {
                                    subtext: e.target.value,
                                  })
                                }
                                className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                              />
                            </div>

                            <div className="space-y-2 pt-2 border-t border-[#2C2C2C]">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-gray-300">
                                  Social Links ({(iSettings.links || []).length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddSocialLink(selectedBlockIdx, selectedSlideBlockIdx, 'instagram', 'https://instagram.com')
                                  }
                                  className="text-[11px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium"
                                >
                                  <Plus className="w-3 h-3" /> Add Link
                                </button>
                              </div>

                              {/* List of active social links */}
                              <div className="space-y-2">
                                {(iSettings.links || []).map((sLink: SocialMediaLink, sIdx: number) => (
                                  <div
                                    key={sLink.id || sIdx}
                                    className="p-2.5 rounded bg-[#1C1C1C] border border-[#2E2E2E] space-y-2"
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        <div className="p-1 rounded bg-[#2A2A2A] text-emerald-400">
                                          <SocialIcon platform={sLink.platform} className="w-3.5 h-3.5" />
                                        </div>
                                        <select
                                          value={sLink.platform}
                                          onChange={(e) =>
                                            handleUpdateSocialLink(selectedBlockIdx, selectedSlideBlockIdx, sIdx, {
                                              platform: e.target.value,
                                            })
                                          }
                                          className="bg-[#242424] border border-[#3A3A3A] rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500"
                                        >
                                          {SOCIAL_PLATFORMS.map((p) => (
                                            <option key={p.value} value={p.value}>
                                              {p.label}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeleteSocialLink(selectedBlockIdx, selectedSlideBlockIdx, sIdx)
                                        }
                                        className="p-1 text-gray-400 hover:text-rose-400"
                                        title="Delete link"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                    <div className="space-y-1">
                                      <input
                                        type="url"
                                        value={sLink.url || ''}
                                        placeholder="https://..."
                                        onChange={(e) =>
                                          handleUpdateSocialLink(selectedBlockIdx, selectedSlideBlockIdx, sIdx, {
                                            url: e.target.value,
                                          })
                                        }
                                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono text-[11px]"
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Quick add popular platform buttons */}
                              <div className="pt-2">
                                <span className="text-[10px] text-gray-400 block mb-1">Quick Add Platform:</span>
                                <div className="flex flex-wrap gap-1">
                                  {SOCIAL_PLATFORMS.slice(0, 6).map((p) => (
                                    <button
                                      key={p.value}
                                      type="button"
                                      onClick={() =>
                                        handleAddSocialLink(
                                          selectedBlockIdx,
                                          selectedSlideBlockIdx,
                                          p.value,
                                          `https://${p.value}.com`
                                        )
                                      }
                                      className="py-1 px-2 rounded bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white border border-[#333] text-[10px] flex items-center gap-1 transition-colors"
                                    >
                                      <Plus className="w-2.5 h-2.5 text-emerald-400" />
                                      <span>{p.label}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* DELETE ITEM BUTTON */}
                        <div className="pt-4 border-t border-[#2C2C2C]">
                          <button
                            type="button"
                            onClick={(e) =>
                              handleDeleteFooterColumnItem(selectedBlockIdx, selectedSlideBlockIdx, e)
                            }
                            className="w-full py-2 bg-rose-950/40 border border-rose-900/60 hover:bg-rose-900/60 text-rose-300 rounded font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Item
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : selectedBlockIdx !== null ? (
                  /* ============================================================ */
                  /* 2. FOOTER COLUMN LEVEL INSPECTOR                             */
                  /* ============================================================ */
                  (() => {
                    const col = footerColumns[selectedBlockIdx];
                    if (!col) return null;
                    const items = col.blocks || [];

                    return (
                      <div className="space-y-5">
                        {/* COLUMN TITLE */}
                        <div className="space-y-1.5">
                          <label className="font-semibold text-gray-300 block">Column Title</label>
                          <input
                            type="text"
                            value={col.title || ''}
                            placeholder={`Column #${selectedBlockIdx + 1}`}
                            onChange={(e) =>
                              handleUpdateFooterColumn(selectedBlockIdx, { title: e.target.value })
                            }
                            className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                          />
                        </div>

                        {/* COLUMN WIDTH / GRID SPAN */}
                        <div className="space-y-1.5">
                          <label className="font-semibold text-gray-300 block">Column Width</label>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => handleUpdateFooterColumn(selectedBlockIdx, { span: 1 })}
                              className={`p-2.5 rounded border text-xs text-left transition-colors ${(col.span || 1) === 1
                                ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300 font-semibold'
                                : 'bg-[#242424] border-[#333] text-gray-400 hover:text-white'
                                }`}
                            >
                              <div className="font-medium">1 Column</div>
                              <div className="text-[10px] opacity-75 font-normal">Standard (1/5 width)</div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateFooterColumn(selectedBlockIdx, { span: 2 })}
                              className={`p-2.5 rounded border text-xs text-left transition-colors ${col.span === 2
                                ? 'bg-emerald-950/60 border-emerald-600 text-emerald-300 font-semibold'
                                : 'bg-[#242424] border-[#333] text-gray-400 hover:text-white'
                                }`}
                            >
                              <div className="font-medium">2 Columns</div>
                              <div className="text-[10px] opacity-75 font-normal">Wide / Double (2/5 width)</div>
                            </button>
                          </div>
                        </div>

                        {/* ITEMS LIST INSIDE COLUMN */}
                        <div className="space-y-2 pt-3 border-t border-[#2C2C2C]">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-semibold text-gray-200">
                              Items in this Column ({items.length})
                            </h4>
                          </div>

                          <div className="space-y-1.5">
                            {items.map((item, iIdx) => {
                              const itemLabel =
                                item.settings?.text ||
                                item.settings?.heading ||
                                (item.type === 'menu' ? `Menu: ${item.settings?.menuHandle || 'main'}` : '') ||
                                (item.type === 'socials' ? `Socials (${(item.settings?.links || []).length})` : '') ||
                                (item.type === 'contact' ? 'Contact Info' : '') ||
                                (item.type === 'newsletter' ? 'Newsletter Form' : '') ||
                                (item.type === 'logo' ? 'Logo' : '') ||
                                (item.type === 'button' ? `Button: ${item.settings?.text || 'CTA'}` : '') ||
                                item.type;

                              return (
                                <div
                                  key={item.id || iIdx}
                                  onClick={() => setSelectedSlideBlockIdx(iIdx)}
                                  className="p-2 rounded bg-[#222] border border-[#2E2E2E] hover:border-[#3E3E3E] cursor-pointer flex items-center justify-between text-xs text-gray-300 transition-colors"
                                >
                                  <div className="flex items-center gap-2 truncate">
                                    <span className="font-mono text-emerald-400 uppercase text-[9px] font-bold px-1.5 py-0.5 bg-black/50 rounded">
                                      {item.type}
                                    </span>
                                    <span className="truncate">{itemLabel}</span>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => handleMoveFooterColumnItem(selectedBlockIdx, iIdx, 'up', e)}
                                      disabled={iIdx === 0}
                                      className="p-1 text-gray-400 hover:text-white disabled:opacity-20"
                                      title="Move up"
                                    >
                                      <ChevronUp className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleMoveFooterColumnItem(selectedBlockIdx, iIdx, 'down', e)}
                                      disabled={iIdx === items.length - 1}
                                      className="p-1 text-gray-400 hover:text-white disabled:opacity-20"
                                      title="Move down"
                                    >
                                      <ChevronDown className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDuplicateFooterColumnItem(selectedBlockIdx, iIdx, e)}
                                      className="p-1 text-gray-400 hover:text-white"
                                      title="Duplicate"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeleteFooterColumnItem(selectedBlockIdx, iIdx, e)}
                                      className="p-1 text-gray-400 hover:text-rose-400"
                                      title="Delete"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                    <ChevronRight className="w-3.5 h-3.5 text-gray-500 ml-1" />
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Add Item to Column */}
                          <div className="pt-2">
                            <span className="text-[11px] font-semibold text-gray-300 block mb-1.5">
                              + Add Item to Column:
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'heading')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Heading
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'text')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Rich Text
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'menu')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Menu Links
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'socials')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Social Links
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'newsletter')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Newsletter
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'contact')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Contact Info
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'logo')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> Logo
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddFooterColumnItem(selectedBlockIdx, 'button')}
                                className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-300 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1 text-[11px]"
                              >
                                <Plus className="w-3 h-3 text-emerald-400" /> CTA Button
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* DELETE COLUMN BUTTON */}
                        <div className="pt-4 border-t border-[#2C2C2C]">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteFooterColumn(selectedBlockIdx, e)}
                            className="w-full py-2 bg-rose-950/40 border border-rose-900/60 hover:bg-rose-900/60 text-rose-300 rounded font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove Column
                          </button>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  /* ============================================================ */
                  /* 3. GENERAL STORE FOOTER SETTINGS                             */
                  /* ============================================================ */
                  <div className="space-y-5">
                    {/* Colors */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-semibold text-gray-200">Colors</h4>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Background Color</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-gray-400">
                            {themeData.settings.footerSettings?.bgColor || '#030712'}
                          </span>
                          <input
                            type="color"
                            value={themeData.settings.footerSettings?.bgColor || '#030712'}
                            onChange={(e) =>
                              handleUpdateFooterSettings({ bgColor: e.target.value })
                            }
                            className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">Text Color</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-gray-400">
                            {themeData.settings.footerSettings?.textColor || '#9CA3AF'}
                          </span>
                          <input
                            type="color"
                            value={themeData.settings.footerSettings?.textColor || '#9CA3AF'}
                            onChange={(e) =>
                              handleUpdateFooterSettings({ textColor: e.target.value })
                            }
                            className="w-7 h-7 rounded border border-[#444] bg-transparent cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>

                    {/* CUSTOMIZABLE PAYMENT BADGES */}
                    <div className="space-y-3 pt-3 border-t border-[#2C2C2C]">
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[#222] border border-[#2E2E2E]">
                        <div>
                          <span className="font-medium text-gray-200 block">Payment Badges</span>
                          <span className="text-[11px] text-gray-400">Display verified payment icons in footer</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={themeData.settings.footerSettings?.showPaymentBadges !== false}
                          onChange={(e) =>
                            handleUpdateFooterSettings({ showPaymentBadges: e.target.checked })
                          }
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 bg-[#333] border-gray-600 cursor-pointer"
                        />
                      </div>

                      {themeData.settings.footerSettings?.showPaymentBadges !== false && (
                        <div className="p-3 bg-[#1A1A1A] border border-[#2E2E2E] rounded-lg space-y-3.5">
                          {/* Badges Section Heading */}
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-gray-300 block">
                              Badge Title / Notice (Optional)
                            </label>
                            <input
                              type="text"
                              value={themeData.settings.footerSettings?.paymentBadgesTitle || ''}
                              placeholder="e.g. Guaranteed Safe Checkout"
                              onChange={(e) =>
                                handleUpdateFooterSettings({ paymentBadgesTitle: e.target.value })
                              }
                              className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                            />
                          </div>

                          {/* Badge Style Selector */}
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-gray-300 block">
                              Badge Display Style
                            </label>
                            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                              {[
                                { id: 'color', label: 'Brand Color' },
                                { id: 'mono', label: 'Dark Mono' },
                                { id: 'outline', label: 'Outlined' },
                                { id: 'minimal', label: 'Minimal' },
                              ].map((st) => (
                                <button
                                  key={st.id}
                                  type="button"
                                  onClick={() =>
                                    handleUpdateFooterSettings({ paymentBadgeStyle: st.id })
                                  }
                                  className={`py-1.5 px-2 rounded border text-center font-medium transition-colors ${(themeData.settings.footerSettings?.paymentBadgeStyle || 'color') === st.id
                                    ? 'bg-emerald-950/80 border-emerald-600 text-emerald-300 font-semibold'
                                    : 'bg-[#222] border-[#333] text-gray-400 hover:text-white'
                                    }`}
                                >
                                  {st.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Payment Providers Checkbox List */}
                          <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold text-gray-300 block">
                              Enabled Payment Providers
                            </label>
                            <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1">
                              {PAYMENT_PROVIDERS.map((prov) => {
                                const currentList =
                                  themeData.settings.footerSettings?.paymentMethods || [
                                    'visa',
                                    'mastercard',
                                    'amex',
                                    'apple-pay',
                                    'google-pay',
                                    'paypal',
                                  ];
                                const isChecked = currentList.includes(prov.id);

                                return (
                                  <label
                                    key={prov.id}
                                    className={`flex items-center gap-2 p-1.5 rounded border text-xs cursor-pointer transition-colors ${isChecked
                                      ? 'bg-emerald-950/40 border-emerald-700/60 text-white'
                                      : 'bg-[#222] border-[#2E2E2E] text-gray-400 hover:text-gray-200'
                                      }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => {
                                        const updated = isChecked
                                          ? currentList.filter((m) => m !== prov.id)
                                          : [...currentList, prov.id];
                                        handleUpdateFooterSettings({ paymentMethods: updated });
                                      }}
                                      className="w-3.5 h-3.5 rounded text-emerald-600 bg-[#333] border-gray-600"
                                    />
                                    <PaymentBadge
                                      providerId={prov.id}
                                      badgeStyle={themeData.settings.footerSettings?.paymentBadgeStyle || 'color'}
                                      className="scale-90 origin-left"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          {/* Custom Payment Badges */}
                          <div className="space-y-2 pt-2 border-t border-[#2C2C2C]">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-gray-300">
                                Custom Badges ({(themeData.settings.footerSettings?.customPaymentBadges || []).length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = themeData.settings.footerSettings?.customPaymentBadges || [];
                                  handleUpdateFooterSettings({
                                    customPaymentBadges: [
                                      ...cur,
                                      { id: `c-${Date.now()}`, name: 'Secure Checkout', imageUrl: '' },
                                    ],
                                  });
                                }}
                                className="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-medium"
                              >
                                <Plus className="w-3 h-3" /> Add Custom
                              </button>
                            </div>

                            {(themeData.settings.footerSettings?.customPaymentBadges || []).map(
                              (cb: any, cIdx: number) => (
                                <div
                                  key={cb.id || cIdx}
                                  className="p-2 rounded bg-[#222] border border-[#2E2E2E] space-y-2"
                                >
                                  <div className="flex items-center justify-between">
                                    <input
                                      type="text"
                                      value={cb.name || ''}
                                      placeholder="Badge Label (e.g. SSL 256-bit)"
                                      onChange={(e) => {
                                        const cur = [
                                          ...(themeData.settings.footerSettings?.customPaymentBadges || []),
                                        ];
                                        cur[cIdx] = { ...cur[cIdx], name: e.target.value };
                                        handleUpdateFooterSettings({ customPaymentBadges: cur });
                                      }}
                                      className="bg-[#2A2A2A] border border-[#3A3A3A] rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-emerald-500 w-3/4"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const cur = (
                                          themeData.settings.footerSettings?.customPaymentBadges || []
                                        ).filter((_: any, i: number) => i !== cIdx);
                                        handleUpdateFooterSettings({ customPaymentBadges: cur });
                                      }}
                                      className="p-1 text-gray-400 hover:text-rose-400"
                                      title="Delete custom badge"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                  <ImageUploadField
                                    label="Custom Badge Icon / Image"
                                    value={cb.imageUrl || ''}
                                    onChange={(url) => {
                                      const cur = [
                                        ...(themeData.settings.footerSettings?.customPaymentBadges || []),
                                      ];
                                      cur[cIdx] = { ...cur[cIdx], imageUrl: url };
                                      handleUpdateFooterSettings({ customPaymentBadges: cur });
                                    }}
                                  />
                                </div>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Copyright text */}
                    <div className="space-y-1.5 pt-3 border-t border-[#2C2C2C]">
                      <label className="font-semibold text-gray-300 block">Copyright Note</label>
                      <input
                        type="text"
                        value={themeData.settings.footerSettings?.copyrightText || ''}
                        placeholder="© 2026 AURA Commerce. All rights reserved."
                        onChange={(e) =>
                          handleUpdateFooterSettings({ copyrightText: e.target.value })
                        }
                        className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Columns manager list */}
                    <div className="space-y-2 pt-3 border-t border-[#2C2C2C]">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-semibold text-gray-200">
                          Footer Columns ({footerColumns.length})
                        </h4>
                      </div>
                      <div className="space-y-1.5">
                        {footerColumns.map((col, idx) => (
                          <div
                            key={col.id || idx}
                            onClick={() => {
                              setSelectedBlockIdx(idx);
                              setSelectedSlideBlockIdx(null);
                            }}
                            className="p-2 rounded bg-[#222] border border-[#2E2E2E] hover:border-[#3E3E3E] cursor-pointer flex items-center justify-between text-xs text-gray-300 transition-colors"
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span className="font-mono text-emerald-400 uppercase text-[9px] font-bold px-1.5 py-0.5 bg-black/50 rounded">
                                {col.span === 2 ? '2 cols' : '1 col'}
                              </span>
                              <span className="truncate">{col.title || `Column #${idx + 1}`}</span>
                              <span className="text-[10px] text-gray-500">
                                ({(col.blocks || []).length} items)
                              </span>
                            </div>
                            <ChevronRight className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                          </div>
                        ))}
                      </div>

                      {/* Add Column Buttons */}
                      <div className="pt-2 grid grid-cols-2 gap-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => handleAddFooterColumn(1)}
                          className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-200 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3 h-3 text-emerald-400" /> Add Column
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddFooterColumn(2)}
                          className="py-1.5 px-2 bg-[#222] hover:bg-[#2A2A2A] text-gray-200 hover:text-white rounded border border-[#333] flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3 h-3 text-emerald-400" /> Wide Column (2x)
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : selectedSection ? (
            selectedSection.sectionType === 'testimonials' ? (
              <TestimonialsSettingsPanel
                section={selectedSection}
                selectedBlockIdx={selectedBlockIdx}
                onUpdateSection={handleUpdateSection}
                onSelectBlock={(idx) => setSelectedBlockIdx(idx)}
                onDeleteSection={() => handleDeleteSection(selectedSection.id, { stopPropagation: () => { } } as any)}
              />
            ) : selectedColumnIdx !== null && selectedElementIdx !== null && activeElement ? (
              <ElementSettingsPanel
                element={activeElement}
                elementIndex={selectedElementIdx}
                columnTitle={activeColumn?.title || `Column #${selectedColumnIdx + 1}`}
                sectionTitle={selectedSection.settings?.title || selectedSection.settings?.heading || selectedSection.sectionType}
                onUpdateElement={handleUpdateElement}
                onBackToColumn={() => setSelectedElementIdx(null)}
                onDuplicateElement={() => handleDuplicateElement(selectedElementIdx)}
                onDeleteElement={() => handleRemoveElement(selectedElementIdx)}
              />
            ) : selectedColumnIdx !== null && activeColumn ? (
              <ColumnSettingsPanel
                column={activeColumn}
                columnIndex={selectedColumnIdx}
                sectionTitle={selectedSection.settings?.title || selectedSection.settings?.heading || selectedSection.sectionType}
                onUpdateColumn={handleUpdateColumn}
                onBackToSection={() => {
                  setSelectedColumnIdx(null);
                  setSelectedElementIdx(null);
                }}
                onAddElement={() => setIsAddElementOpen(true)}
                onSelectElement={(elId, idx) => setSelectedElementIdx(idx)}
                onRemoveElement={handleRemoveElement}
                onDuplicateElement={handleDuplicateElement}
                onReorderElements={handleReorderElements}
                onDuplicateColumn={() => handleDuplicateColumn(selectedColumnIdx)}
                onDeleteColumn={() => handleRemoveColumn(selectedColumnIdx)}
              />
            ) : (
              <SectionSettingsPanel
                section={selectedSection}
                columns={selectedColumns}
                onUpdateSection={handleUpdateSection}
                onSelectColumn={(colId, idx) => {
                  setSelectedColumnIdx(idx);
                  setSelectedElementIdx(null);
                }}
                onAddColumn={handleAddColumn}
                onRemoveColumn={handleRemoveColumn}
                onDuplicateColumn={handleDuplicateColumn}
                onReorderColumns={handleReorderColumns}
                onDeleteSection={() => handleDeleteSection(selectedSection.id, { stopPropagation: () => { } } as any)}
              />
            )
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-gray-500">
              <Sliders className="w-8 h-8 text-gray-600 mb-2" />
              <p className="text-xs font-semibold text-gray-400">No Section Selected</p>
              <p className="text-[11px] text-gray-500 mt-1">
                Click any section in the left navigator or in the live preview to inspect its settings.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* MODAL 1: ADD SECTION (PREBUILT & BLANK TABS) */}
      {/* ------------------------------------------------------------- */}
      <AddSectionModal
        isOpen={isAddSectionOpen}
        onClose={() => setIsAddSectionOpen(false)}
        onAddPrebuiltSection={(secType: string) => handleAddPrebuiltSection(secType)}
        onAddBlankSection={(preset: BlankLayoutPreset) => handleAddBlankSection(preset)}
        templateName={activeTemplate?.name}
        initialTab={addSectionTab}
      />

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: ADD ELEMENT TO COLUMN */}
      {/* ------------------------------------------------------------- */}
      <AddElementModal
        isOpen={isAddElementOpen}
        onClose={() => setIsAddElementOpen(false)}
        onSelectElement={(type) => handleAddElement(type)}
        columnTitle={activeColumn?.title || (selectedColumnIdx !== null ? `Column #${selectedColumnIdx + 1}` : undefined)}
      />

      {/* ------------------------------------------------------------- */}
      {/* MODAL 3: CREATE TEMPLATE */}
      {/* ------------------------------------------------------------- */}
      {isCreateTemplateOpen && (
        <AdminPortal>
          <div className="customizer-theme-scope fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTemplate}
            className="bg-[#1C1C1C] border border-[#333] rounded-xl w-full max-w-md overflow-hidden shadow-2xl"
          >
            <div className="p-4 border-b border-[#2C2C2C] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Create Page Template</h3>
              <button
                type="button"
                onClick={() => setIsCreateTemplateOpen(false)}
                className="p-1 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs">
              <div>
                <label className="text-gray-300 font-semibold block mb-1">Template Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Minimalist Watch Edition"
                  value={newTemplateForm.name}
                  onChange={(e) => setNewTemplateForm({ ...newTemplateForm, name: e.target.value })}
                  className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="text-gray-300 font-semibold block mb-1">Page Type</label>
                <select
                  value={newTemplateForm.pageType}
                  onChange={(e) => setNewTemplateForm({ ...newTemplateForm, pageType: e.target.value })}
                  className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-white"
                >
                  <option value="product">Product Page</option>
                  <option value="collection">Collection Page</option>
                  <option value="page">Standard Content Page</option>
                  <option value="cart">Cart Page</option>
                  <option value="search">Search Page</option>
                  <option value="home">Homepage Variant</option>
                </select>
              </div>

              <div>
                <label className="text-gray-300 font-semibold block mb-1">Clone Sections From</label>
                <select
                  value={newTemplateForm.cloneFromId}
                  onChange={(e) => setNewTemplateForm({ ...newTemplateForm, cloneFromId: e.target.value })}
                  className="w-full bg-[#242424] border border-[#3A3A3A] rounded p-2 text-white"
                >
                  <option value="">Start Empty</option>
                  {themeData.templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.sections?.length || 0} sections)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-4 border-t border-[#2C2C2C] bg-[#141414] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsCreateTemplateOpen(false)}
                className="px-3 py-1.5 bg-[#2C2C2C] text-gray-300 rounded text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-semibold"
              >
                Create Template
              </button>
            </div>
          </form>
        </div>
        </AdminPortal>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 4: VERSION HISTORY & ROLLBACK */}
      {/* ------------------------------------------------------------- */}
      {isVersionHistoryOpen && (
        <AdminPortal>
          <div className="customizer-theme-scope fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1C1C1C] border border-[#333] rounded-xl w-full max-w-lg max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-[#2C2C2C] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <History className="w-4 h-4 text-emerald-400" />
                  <span>Theme Version History</span>
                </h3>
                <p className="text-xs text-gray-400">Restore previous published checkpoints.</p>
              </div>
              <button
                onClick={() => setIsVersionHistoryOpen(false)}
                className="p-1 text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-3 flex-1 text-xs scrollbar-thin">
              {themeData.versions.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                  <p>No published version snapshots recorded yet.</p>
                  <p className="text-[11px] mt-1">Publishing the theme automatically creates version restore points.</p>
                </div>
              ) : (
                themeData.versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="p-3 bg-[#222] border border-[#333] rounded-lg flex items-center justify-between"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-white">{ver.versionName}</h4>
                      <p className="text-[11px] text-gray-400 mt-0.5">{ver.notes}</p>
                      <span className="text-[10px] text-gray-500 font-mono mt-1 block">
                        {new Date(ver.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRestoreVersion(ver.id)}
                      className="px-3 py-1.5 bg-gray-800 hover:bg-emerald-700 text-white rounded text-xs font-semibold transition-colors flex items-center gap-1"
                    >
                      <Undo2 className="w-3.5 h-3.5" /> Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        </AdminPortal>
      )}
    </div>
  );
}
