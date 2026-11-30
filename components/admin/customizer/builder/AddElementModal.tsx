'use client';

import React, { useState } from 'react';
import {
  X,
  Search,
  Heading,
  Tag,
  AlignLeft,
  Image as ImageIcon,
  Images,
  LayoutGrid,
  MousePointerClick,
  Video,
  Sparkles,
  Minus,
  MoveVertical,
  Code,
  Plus,
  FileText,
} from 'lucide-react';
import { AdminPortal } from '@/components/admin/ui/AdminPortal';
import { AVAILABLE_ELEMENTS, AvailableElementDefinition } from '@/services/flexibleSectionHelper';

interface AddElementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectElement: (type: string) => void;
  columnTitle?: string;
}

export default function AddElementModal({
  isOpen,
  onClose,
  onSelectElement,
  columnTitle = 'Column',
}: AddElementModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  if (!isOpen) return null;

  const categories = [
    { id: 'all', label: 'All Elements' },
    { id: 'text', label: 'Text' },
    { id: 'media', label: 'Media' },
    { id: 'action', label: 'Actions' },
    { id: 'layout', label: 'Layout' },
    { id: 'custom', label: 'Custom' },
  ];

  const filteredElements = AVAILABLE_ELEMENTS.filter((el) => {
    const matchesSearch =
      el.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      el.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || el.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const getElementIcon = (iconName: string) => {
    switch (iconName) {
      case 'Heading':
        return <Heading className="w-5 h-5 text-emerald-400" />;
      case 'Tag':
        return <Tag className="w-5 h-5 text-emerald-400" />;
      case 'AlignLeft':
        return <AlignLeft className="w-5 h-5 text-emerald-400" />;
      case 'Image':
        return <ImageIcon className="w-5 h-5 text-emerald-400" />;
      case 'Images':
        return <Images className="w-5 h-5 text-emerald-400" />;
      case 'LayoutGrid':
        return <LayoutGrid className="w-5 h-5 text-emerald-400" />;
      case 'MousePointerClick':
        return <MousePointerClick className="w-5 h-5 text-emerald-400" />;
      case 'Video':
        return <Video className="w-5 h-5 text-emerald-400" />;
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 text-emerald-400" />;
      case 'Minus':
        return <Minus className="w-5 h-5 text-emerald-400" />;
      case 'MoveVertical':
        return <MoveVertical className="w-5 h-5 text-emerald-400" />;
      case 'Code':
        return <Code className="w-5 h-5 text-emerald-400" />;
      case 'FileText':
        return <FileText className="w-5 h-5 text-emerald-400" />;
      default:
        return <Plus className="w-5 h-5 text-emerald-400" />;
    }
  };

  return (
    <AdminPortal>
      <div className="customizer-theme-scope fixed inset-0 z-[100] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#1C1C1C] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-[#2C2C2C] bg-[#141414] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Add Element</h3>
            <p className="text-xs text-gray-400">
              Insert a new element into &quot;{columnTitle}&quot;
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#2A2A2A] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="p-3 border-b border-[#2C2C2C] bg-[#171717] space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search elements (heading, image, button, code)..."
              className="w-full bg-[#242424] border border-[#333] rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors ${
                  activeCategory === c.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#2A2A2A] text-gray-300 hover:bg-[#333]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Elements Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 scrollbar-thin">
          {filteredElements.map((el) => (
            <div
              key={el.type}
              onClick={() => {
                onSelectElement(el.type);
                onClose();
              }}
              className="p-3 rounded-xl border border-[#2C2C2C] bg-[#222] hover:border-emerald-500 hover:bg-[#262626] cursor-pointer transition-all flex items-start gap-3 group"
            >
              <div className="p-2 rounded-lg bg-[#181818] border border-[#333] shrink-0 group-hover:border-emerald-500/50">
                {getElementIcon(el.icon)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-emerald-400 transition-colors">
                    {el.name}
                  </span>
                  <span className="text-[9px] uppercase font-bold text-gray-500 font-mono">
                    {el.category}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 leading-snug mt-1 line-clamp-2">
                  {el.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </AdminPortal>
  );
}
