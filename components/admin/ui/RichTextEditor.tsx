'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  RemoveFormatting,
  Code2,
  Undo2,
  Redo2,
  ChevronDown,
  Quote,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write a detailed product description...',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const savedSelectionRef = useRef<Range | null>(null);

  // Sync external value changes (e.g. Discard) into contentEditable when not focused
  useEffect(() => {
    if (isHtmlMode) return;
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = value || '';
    }
  }, [value, isHtmlMode]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const html = el.innerHTML;
    onChange(html === '<br>' ? '' : html);
  };

  const exec = (command: string, commandValue?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, commandValue);
    emitChange();
  };

  const handleFormatBlock = (tag: string) => {
    exec('formatBlock', tag);
  };

  const openLinkPopover = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
    }
    setLinkUrl('https://');
    setLinkOpen(true);
  };

  const applyLink = () => {
    const url = linkUrl.trim();
    if (!url || url === 'https://') {
      setLinkOpen(false);
      return;
    }
    const el = editorRef.current;
    if (el) {
      el.focus();
      if (savedSelectionRef.current) {
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(savedSelectionRef.current);
        }
      }
      document.execCommand('createLink', false, url);
      emitChange();
    }
    setLinkOpen(false);
    savedSelectionRef.current = null;
  };

  const toolbarBtn =
    'p-1.5 rounded hover:bg-[#e4e5e7] text-[#303030] transition-colors cursor-pointer disabled:opacity-40';

  return (
    <div className="border border-[#c9cccf] rounded-xl overflow-hidden bg-white focus-within:border-[#1a1a1a] transition-colors">
      {/* Toolbar */}
      <div className="bg-[#f6f6f7] border-b border-[#e1e3e5] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-0.5">
          {!isHtmlMode && (
            <>
              {/* Block Format Dropdown */}
              <div className="relative mr-1">
                <select
                  aria-label="Text format"
                  defaultValue="P"
                  onChange={(e) => handleFormatBlock(e.target.value)}
                  className="appearance-none bg-white border border-[#d2d5d8] hover:border-[#8c9196] rounded-lg pl-2.5 pr-6 py-1 text-xs font-medium text-[#202223] focus:outline-none cursor-pointer"
                >
                  <option value="P">Paragraph</option>
                  <option value="H1">Heading 1</option>
                  <option value="H2">Heading 2</option>
                  <option value="H3">Heading 3</option>
                  <option value="H4">Heading 4</option>
                  <option value="BLOCKQUOTE">Blockquote</option>
                </select>
                <ChevronDown className="w-3 h-3 text-[#6d7175] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <span className="w-px h-4 bg-[#d2d5d8] mx-1" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('bold')}
                className={toolbarBtn}
                title="Bold"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('italic')}
                className={toolbarBtn}
                title="Italic"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('underline')}
                className={toolbarBtn}
                title="Underline"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('strikeThrough')}
                className={toolbarBtn}
                title="Strikethrough"
              >
                <Strikethrough className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#d2d5d8] mx-1" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('insertUnorderedList')}
                className={toolbarBtn}
                title="Bulleted list"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('insertOrderedList')}
                className={toolbarBtn}
                title="Numbered list"
              >
                <ListOrdered className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('formatBlock', 'BLOCKQUOTE')}
                className={toolbarBtn}
                title="Quote"
              >
                <Quote className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#d2d5d8] mx-1" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyLeft')}
                className={toolbarBtn}
                title="Align left"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyCenter')}
                className={toolbarBtn}
                title="Align center"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('justifyRight')}
                className={toolbarBtn}
                title="Align right"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#d2d5d8] mx-1" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={openLinkPopover}
                className={toolbarBtn}
                title="Insert link"
              >
                <LinkIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('removeFormat')}
                className={toolbarBtn}
                title="Clear formatting"
              >
                <RemoveFormatting className="w-3.5 h-3.5" />
              </button>

              <span className="w-px h-4 bg-[#d2d5d8] mx-1" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('undo')}
                className={toolbarBtn}
                title="Undo"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => exec('redo')}
                className={toolbarBtn}
                title="Redo"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
          {isHtmlMode && (
            <span className="text-[11px] font-medium text-[#6d7175] px-1">HTML source</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsHtmlMode((prev) => !prev)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
            isHtmlMode
              ? 'bg-[#1a1a1a] text-white'
              : 'text-[#4a4a4a] hover:bg-[#e4e5e7]'
          }`}
          title={isHtmlMode ? 'Switch to rich text editor' : 'Show HTML'}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>{isHtmlMode ? 'Editor' : 'HTML'}</span>
        </button>
      </div>

      {/* Inline Link Bar */}
      {linkOpen && !isHtmlMode && (
        <div className="bg-[#f9fafb] border-b border-[#e1e3e5] px-3 py-2 flex items-center gap-2">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkOpen(false);
              }
            }}
            placeholder="https://example.com"
            className="flex-1 px-2.5 py-1 text-xs border border-[#c9cccf] rounded-lg bg-white focus:outline-none focus:border-[#1a1a1a]"
            autoFocus
          />
          <button
            type="button"
            onClick={applyLink}
            className="px-2.5 py-1 bg-[#1a1a1a] text-white text-xs font-medium rounded-lg hover:opacity-90 cursor-pointer"
          >
            Insert
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            className="px-2 py-1 text-xs text-[#6d7175] hover:text-[#202223] cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Editor Surface */}
      {isHtmlMode ? (
        <textarea
          rows={8}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="<p>Detailed product description...</p>"
          className="w-full p-3.5 font-mono text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none min-h-[180px]"
        />
      ) : (
        <div className="relative">
          {!value && (
            <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 text-xs sm:text-sm text-[#8c9196]">
              {placeholder}
            </div>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitChange}
            onBlur={emitChange}
            className="min-h-[180px] max-h-[380px] overflow-y-auto p-3.5 text-xs sm:text-sm text-[#202223] focus:outline-none [&_h1]:text-xl [&_h1]:font-bold [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:mb-1 [&_h4]:text-sm [&_h4]:font-semibold [&_p]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2 [&_blockquote]:border-l-2 [&_blockquote]:border-[#c9cccf] [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-[#6d7175] [&_a]:text-[#005bd3] [&_a]:underline"
          />
        </div>
      )}
    </div>
  );
}

export default RichTextEditor;
