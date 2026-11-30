'use client';

import React, { useState, useEffect } from 'react';
import { ThemeSectionInstance } from '@/types/theme';
import PreviewSectionRenderer from './PreviewSectionRenderer';
import { Plus, Folder } from 'lucide-react';

interface PreviewCanvasClientProps {
  initialSections: ThemeSectionInstance[];
  initialSettings: any;
  templateHandle: string;
  sampleProduct?: any;
  sampleCollection?: any;
  sampleProducts?: any[];
}

export default function PreviewCanvasClient({
  initialSections,
  initialSettings,
  templateHandle,
  sampleProduct,
  sampleCollection,
  sampleProducts = [],
}: PreviewCanvasClientProps) {
  const [sections, setSections] = useState<ThemeSectionInstance[]>(initialSections);
  const [themeSettings, setThemeSettings] = useState<any>(initialSettings);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);
  const [activeElementId, setActiveElementId] = useState<string | null>(null);

  // Send handshake to parent customizer when mounted
  useEffect(() => {
    if (typeof window !== 'undefined' && window.parent) {
      window.parent.postMessage(
        {
          type: 'AURA_PREVIEW_READY',
          template: templateHandle,
        },
        '*'
      );
    }
  }, [templateHandle]);

  // Synchronize state from parent customizer via postMessage
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (!event.data || typeof event.data !== 'object') return;

      const { type, template, sections: newSections, settings: newSettings, sectionId, blockId } = event.data;

      switch (type) {
        case 'AURA_PREVIEW_SYNC': {
          if (newSections && Array.isArray(newSections)) {
            setSections(newSections);
          }
          if (newSettings) {
            setThemeSettings(newSettings);
          }
          break;
        }

        case 'AURA_SCROLL_TO_SECTION': {
          if (sectionId) {
            setActiveSectionId(sectionId);
            setActiveBlockId(null);
            setActiveColumnId(null);
            setActiveElementId(null);
            const targetEl = document.querySelector(`[data-section-id="${sectionId}"]`);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
          break;
        }

        case 'AURA_SCROLL_TO_COLUMN': {
          if (sectionId) setActiveSectionId(sectionId);
          if (event.data.columnId) {
            setActiveColumnId(event.data.columnId);
            setActiveElementId(null);
            const targetEl = document.querySelector(`[data-column-id="${event.data.columnId}"]`);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
          break;
        }

        case 'AURA_SCROLL_TO_ELEMENT': {
          if (sectionId) setActiveSectionId(sectionId);
          if (event.data.columnId) setActiveColumnId(event.data.columnId);
          if (event.data.elementId) {
            setActiveElementId(event.data.elementId);
            const targetEl = document.querySelector(`[data-element-id="${event.data.elementId}"]`);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
          break;
        }

        case 'AURA_SCROLL_TO_BLOCK': {
          if (sectionId) setActiveSectionId(sectionId);
          if (blockId) {
            setActiveBlockId(blockId);
            const targetEl = document.querySelector(`[data-block-id="${blockId}"]`);
            if (targetEl) {
              targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
          break;
        }

        default:
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [templateHandle]);

  // Intercept clicks in preview canvas to select section, column, or element in parent customizer
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      const elementTarget = target.closest('[data-element-id]');
      const columnTarget = target.closest('[data-column-id]');
      const blockTarget = target.closest('[data-block-id]');
      const sectionTarget = target.closest('[data-section-id]');

      if (elementTarget && sectionTarget) {
        const sectionId = sectionTarget.getAttribute('data-section-id');
        const columnId = columnTarget?.getAttribute('data-column-id') || null;
        const elementId = elementTarget.getAttribute('data-element-id');
        if (sectionId && elementId) {
          setActiveSectionId(sectionId);
          setActiveColumnId(columnId);
          setActiveElementId(elementId);
          window.parent.postMessage(
            { type: 'AURA_ELEMENT_SELECTED', sectionId, columnId, elementId },
            '*'
          );
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }

      if (columnTarget && sectionTarget) {
        const sectionId = sectionTarget.getAttribute('data-section-id');
        const columnId = columnTarget.getAttribute('data-column-id');
        if (sectionId && columnId) {
          setActiveSectionId(sectionId);
          setActiveColumnId(columnId);
          setActiveElementId(null);
          window.parent.postMessage(
            { type: 'AURA_COLUMN_SELECTED', sectionId, columnId },
            '*'
          );
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }

      if (blockTarget && sectionTarget) {
        const sectionId = sectionTarget.getAttribute('data-section-id');
        const blockId = blockTarget.getAttribute('data-block-id');
        if (sectionId && blockId) {
          setActiveSectionId(sectionId);
          setActiveBlockId(blockId);
          window.parent.postMessage(
            { type: 'AURA_BLOCK_SELECTED', sectionId, blockId },
            '*'
          );
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }

      if (sectionTarget) {
        const sectionId = sectionTarget.getAttribute('data-section-id');
        if (sectionId) {
          setActiveSectionId(sectionId);
          setActiveBlockId(null);
          setActiveColumnId(null);
          setActiveElementId(null);
          window.parent.postMessage(
            { type: 'AURA_SECTION_SELECTED', sectionId },
            '*'
          );
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  // Compute dynamic font family and color style overrides
  const headingFont = themeSettings?.headingFont || 'sans-serif';
  const primaryColor = themeSettings?.primaryColor || '#000000';
  const accentColor = themeSettings?.accentColor || '#10B981';
  const customCss = themeSettings?.customCss || '';

  return (
    <div className="w-full relative min-h-screen">
      {/* Live dynamic styles for customizer preview */}
      <style
        dangerouslySetInnerHTML={{
          __html: `
            :root {
              --font-heading: '${headingFont}', serif;
              --color-primary: ${primaryColor};
              --color-accent: ${accentColor};
            }
            ${customCss}
          `,
        }}
      />

      {sections.length === 0 ? (
        <div className="py-24 text-center text-gray-400">
          <p className="text-sm font-medium">No sections added to this template yet.</p>
          <p className="text-xs mt-1">Use the left sidebar to add sections.</p>
        </div>
      ) : (
        sections.map((section) => (
          <PreviewSectionRenderer
            key={section.id}
            section={section}
            cardStyle={themeSettings?.productCardStyle}
            product={sampleProduct}
            collection={sampleCollection}
            sampleProducts={sampleProducts}
            previewMode={true}
            isActive={activeSectionId === section.id}
            activeBlockId={activeSectionId === section.id ? activeBlockId : null}
            activeColumnId={activeSectionId === section.id ? activeColumnId : null}
            activeElementId={activeSectionId === section.id ? activeElementId : null}
          />
        ))
      )}

      {/* ELEMENTOR-LIKE "ADD SECTION" DROP ZONE AT BOTTOM */}
      <div className="max-w-4xl mx-auto my-12 px-4">
        <div
          className="p-8 border-2 border-dashed rounded-2xl transition-all text-center flex flex-col items-center justify-center"
          style={{
            borderColor: 'color-mix(in srgb, var(--brand-primary, #1a1a1a) 45%, transparent)',
            backgroundColor: 'color-mix(in srgb, var(--brand-primary, #1a1a1a) 6%, transparent)',
          }}
        >
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => window.parent?.postMessage({ type: 'AURA_ACTION_OPEN_ADD_SECTION' }, '*')}
              className="w-12 h-12 rounded-full bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white flex items-center justify-center shadow-lg transition-all hover:scale-110 cursor-pointer"
              title="Add New Section (Choose Columns Structure)"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
            <button
              type="button"
              onClick={() => window.parent?.postMessage({ type: 'AURA_ACTION_OPEN_TEMPLATES' }, '*')}
              className="w-12 h-12 rounded-full bg-[#2a2a2a] hover:bg-[#3a3a3a] text-gray-200 hover:text-white flex items-center justify-center shadow-lg transition-transform hover:scale-110 cursor-pointer"
              title="Add Prebuilt Template"
            >
              <Folder className="w-5 h-5" style={{ color: 'var(--brand-secondary, #008060)' }} />
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
            <span
              className="hover:text-[var(--brand-primary,#1a1a1a)] cursor-pointer transition-colors"
              onClick={() => window.parent?.postMessage({ type: 'AURA_ACTION_OPEN_ADD_SECTION' }, '*')}
            >
              Add Section
            </span>
            <span>•</span>
            <span
              className="hover:text-[var(--brand-secondary,#008060)] cursor-pointer transition-colors"
              onClick={() => window.parent?.postMessage({ type: 'AURA_ACTION_OPEN_TEMPLATES' }, '*')}
            >
              Templates Library
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
