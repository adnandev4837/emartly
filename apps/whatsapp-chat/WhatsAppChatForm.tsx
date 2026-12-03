'use client';

import React, { useState } from 'react';
import { Monitor, Smartphone, Plus } from 'lucide-react';
import {
  AdminPageHeader,
  AdminSaveBar,
  ImageUploadField,
} from '@/components/admin/ui';
import { WhatsAppSvgIcon } from '@/components/storefront/WhatsAppFloatingButton';
import {
  WhatsAppButtonVariant,
  WhatsAppChatConfig,
  WhatsAppPosition,
} from './types';

interface WhatsAppChatFormProps {
  initialConfig: WhatsAppChatConfig;
}

export default function WhatsAppChatForm({ initialConfig }: WhatsAppChatFormProps) {
  const [config, setConfig] = useState<WhatsAppChatConfig>(initialConfig);
  const [savedConfig, setSavedConfig] = useState<WhatsAppChatConfig>(initialConfig);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  const update = <K extends keyof WhatsAppChatConfig>(
    key: K,
    value: WhatsAppChatConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/apps/whatsapp-chat/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to save WhatsApp settings');
      }
      setSavedConfig(config);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save WhatsApp settings');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setConfig(savedConfig);
    setErrorMsg('');
  };

  const appendVariable = () => {
    if (config.prefilledMessage.includes('{{ current_url }}')) return;
    const sep = config.prefilledMessage.trim() ? ' ' : '';
    const next = `${config.prefilledMessage}${sep}{{ current_url }}`.slice(0, 160);
    update('prefilledMessage', next);
  };

  const isPreviewVisible =
    previewDevice === 'desktop' ? config.showOnDesktop : config.showOnMobile;
  const isLeft = config.position === 'bottom-left';

  return (
    <div className="space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={saving}
        onSave={handleSave}
        onDiscard={handleDiscard}
      />

      <AdminPageHeader
        title="WhatsApp Chat"
        subtitle="Configure your floating WhatsApp chat button for your storefront."
      />

      {errorMsg && (
        <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-4 py-3 rounded-xl text-xs font-medium">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Settings Column */}
        <div className="lg:col-span-7 space-y-5">
          {/* General & Contact */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#f1f2f4]">
              <div>
                <h2 className="text-sm font-semibold text-[#1a1a1a]">
                  WhatsApp Chat Button
                </h2>
                <p className="text-xs text-[#6d7175] mt-0.5">
                  {config.enabled
                    ? 'Currently enabled and visible on your storefront.'
                    : 'Currently disabled on your storefront.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.enabled}
                onClick={() => update('enabled', !config.enabled)}
                className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors"
                style={{
                  backgroundColor: config.enabled
                    ? 'var(--brand-primary, #1a1a1a)'
                    : '#d2d5d8',
                }}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                    config.enabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#1a1a1a]">
                WhatsApp Phone Number
              </label>
              <div className="flex items-center border border-[#c9cccf] rounded-xl overflow-hidden focus-within:border-[#1a1a1a] focus-within:ring-1 focus-within:ring-[#1a1a1a] transition-colors">
                <span className="px-3 py-2 bg-[#f6f6f7] border-r border-[#e1e3e5] text-xs font-medium text-[#6d7175] select-none">
                  +
                </span>
                <input
                  type="text"
                  maxLength={20}
                  value={config.phoneNumber}
                  onChange={(e) =>
                    update('phoneNumber', e.target.value.replace(/[^\d]/g, ''))
                  }
                  placeholder="923001234567"
                  className="w-full bg-white px-3 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none"
                />
                <span className="px-3 text-[11px] text-[#8c9196] shrink-0">
                  {config.phoneNumber.length}/20
                </span>
              </div>
              <p className="text-[11px] text-[#6d7175]">
                Enter full number with country code, no leading &quot;0&quot; or &quot;+&quot; (e.g. 923001234567).
              </p>
            </div>
          </div>

          {/* Message Settings */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1a1a1a]">Message Settings</h2>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enablePrefilledMessage}
                onChange={(e) => update('enablePrefilledMessage', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
              />
              <div>
                <div className="text-xs font-medium text-[#1a1a1a]">
                  Enable prefilled message
                </div>
                <div className="text-[11px] text-[#6d7175]">
                  Prefill the WhatsApp chat input with a custom greeting.
                </div>
              </div>
            </label>

            {config.enablePrefilledMessage && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#1a1a1a]">Message</label>
                  <span className="text-[11px] text-[#8c9196]">
                    {config.prefilledMessage.length}/160
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={160}
                  value={config.prefilledMessage}
                  onChange={(e) => update('prefilledMessage', e.target.value)}
                  placeholder="Hey there, I have a question!"
                  className="w-full bg-white border border-[#c9cccf] rounded-xl px-3.5 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a]"
                />
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-[#6d7175]">
                    Insert current page URL variable:
                  </span>
                  <button
                    type="button"
                    onClick={appendVariable}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f6f6f7] hover:bg-[#eceef0] border border-[#e1e3e5] text-[11px] font-mono text-[#1a1a1a] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {'{{ current_url }}'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Appearance & Button Type */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Appearance</h2>
              <p className="text-xs text-[#6d7175] mt-0.5">
                Choose a button style for your storefront.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    id: 'circle',
                    title: 'Logo Circle Button',
                    desc: 'Clean circle button with WhatsApp icon (Default)',
                  },
                  {
                    id: 'pill',
                    title: 'Logo Text Button',
                    desc: 'WhatsApp icon with customizable call-to-action label',
                  },
                  {
                    id: 'agent',
                    title: 'Agent Circle Button',
                    desc: 'Circle button featuring a custom support agent avatar',
                  },
                ] as Array<{ id: WhatsAppButtonVariant; title: string; desc: string }>
              ).map((item) => {
                const selected = config.variant === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => update('variant', item.id)}
                    className={`rounded-xl border p-3.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#1a1a1a] bg-[#fafafa]'
                        : 'border-[#e1e3e5] hover:border-[#c9cccf]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="whatsapp-variant"
                          checked={selected}
                          onChange={() => update('variant', item.id)}
                          className="accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                        />
                        <div>
                          <div className="text-xs font-semibold text-[#1a1a1a]">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-[#6d7175]">{item.desc}</div>
                        </div>
                      </div>

                      {/* Mini Preview */}
                      <div className="shrink-0">
                        {item.id === 'circle' ? (
                          <div className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-2xs">
                            <WhatsAppSvgIcon className="w-5 h-5" />
                          </div>
                        ) : item.id === 'pill' ? (
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#25D366] text-white text-[11px] font-semibold shadow-2xs">
                            <WhatsAppSvgIcon className="w-3.5 h-3.5" />
                            <span>{config.buttonText || 'Chat with us'}</span>
                          </div>
                        ) : (
                          <div className="relative w-9 h-9 rounded-full bg-[#e5e7eb] border border-[#d1d5db] flex items-center justify-center text-[10px] font-semibold text-[#4b5563]">
                            {config.agentImageUrl ? (
                              <img
                                src={config.agentImageUrl}
                                alt="Agent"
                                className="w-full h-full object-cover rounded-full"
                              />
                            ) : (
                              'AG'
                            )}
                            <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#25D366] text-white flex items-center justify-center border border-white">
                              <WhatsAppSvgIcon className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {selected && item.id === 'pill' && (
                      <div
                        className="mt-3 pt-3 border-t border-[#eceef0] space-y-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-medium text-[#1a1a1a]">
                            Button text
                          </label>
                          <span className="text-[11px] text-[#8c9196]">
                            {config.buttonText.length}/64
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={64}
                          value={config.buttonText}
                          onChange={(e) => update('buttonText', e.target.value)}
                          placeholder="Chat with us"
                          className="w-full bg-white border border-[#c9cccf] rounded-xl px-3 py-1.5 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#1a1a1a]"
                        />
                      </div>
                    )}

                    {selected && item.id === 'agent' && (
                      <div
                        className="mt-3 pt-3 border-t border-[#eceef0]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <ImageUploadField
                          label="Agent Avatar Image"
                          value={config.agentImageUrl}
                          onChange={(url) => update('agentImageUrl', url)}
                          aspectRatio="square"
                          compact
                          hideUrlToggle
                          helpText="Square images work best (e.g. 240×240px)."
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Greeting Bubble & Notification Dot */}
            <div className="pt-3 border-t border-[#f1f2f4] space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#1a1a1a]">
                    Show greeting tooltip
                  </div>
                  <div className="text-[11px] text-[#6d7175]">
                    Display a small label next to the button (e.g. Need help?)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.showTooltipBubble}
                  onChange={(e) => update('showTooltipBubble', e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
              </label>

              {config.showTooltipBubble && (
                <input
                  type="text"
                  maxLength={40}
                  value={config.tooltipText}
                  onChange={(e) => update('tooltipText', e.target.value)}
                  placeholder="Need help?"
                  className="w-full bg-white border border-[#c9cccf] rounded-xl px-3 py-1.5 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#1a1a1a]"
                />
              )}

              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-medium text-[#1a1a1a]">
                    Show unread badge (1)
                  </div>
                  <div className="text-[11px] text-[#6d7175]">
                    Display a subtle red notification badge on the button
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.showBadgeDot}
                  onChange={(e) => update('showBadgeDot', e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
              </label>
            </div>
          </div>

          {/* Placement, Spacing & Visibility */}
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-5">
            <div className="space-y-2.5">
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Placement</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'bottom-left',
                      title: 'Bottom Left',
                      desc: 'Appears in bottom left corner',
                    },
                    {
                      id: 'bottom-right',
                      title: 'Bottom Right',
                      desc: 'Appears in bottom right corner',
                    },
                  ] as Array<{ id: WhatsAppPosition; title: string; desc: string }>
                ).map((pos) => {
                  const active = config.position === pos.id;
                  return (
                    <label
                      key={pos.id}
                      onClick={() => update('position', pos.id)}
                      className={`rounded-xl border p-3.5 flex items-start gap-2.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#1a1a1a] bg-[#fafafa]'
                          : 'border-[#e1e3e5] bg-white hover:border-[#c9cccf]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="whatsapp-position"
                        checked={active}
                        onChange={() => update('position', pos.id)}
                        className="mt-0.5 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                      />
                      <div>
                        <div className="text-xs font-semibold text-[#1a1a1a]">
                          {pos.title}
                        </div>
                        <div className="text-[11px] text-[#6d7175] mt-0.5">
                          {pos.desc}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Spacing Sliders */}
            <div className="pt-4 border-t border-[#f1f2f4] space-y-3">
              <h3 className="text-xs font-semibold text-[#1a1a1a]">Spacing</h3>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4a4d50]">
                    {isLeft ? 'Distance from left' : 'Distance from right'}
                  </span>
                  <span className="font-medium text-[#1a1a1a]">{config.offsetX}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={64}
                  value={config.offsetX}
                  onChange={(e) => update('offsetX', Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#4a4d50]">Distance from bottom</span>
                  <span className="font-medium text-[#1a1a1a]">{config.offsetY}px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={80}
                  value={config.offsetY}
                  onChange={(e) => update('offsetY', Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
              </div>
            </div>

            {/* Visibility & Z-Index */}
            <div className="pt-4 border-t border-[#f1f2f4] space-y-3">
              <h3 className="text-xs font-semibold text-[#1a1a1a]">Visibility</h3>

              <label className="flex items-center gap-2.5 text-xs text-[#1a1a1a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showOnMobile}
                  onChange={(e) => update('showOnMobile', e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span>Show on mobile devices</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-[#1a1a1a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.showOnDesktop}
                  onChange={(e) => update('showOnDesktop', e.target.checked)}
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span>Show on desktop devices</span>
              </label>

              <div className="pt-2 space-y-1">
                <label className="block text-xs font-medium text-[#1a1a1a]">
                  Z-Index
                </label>
                <input
                  type="number"
                  min={1}
                  max={99999}
                  value={config.zIndex}
                  onChange={(e) => update('zIndex', Number(e.target.value) || 50)}
                  className="w-full bg-white border border-[#c9cccf] rounded-xl px-3 py-1.5 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#1a1a1a]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Sticky Live Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-[#1a1a1a]">Live Preview</h2>
                  <span className="px-2 py-0.5 rounded-full bg-[#eff6ff] text-[var(--brand-secondary,#0284c7)] text-[10.5px] font-medium">
                    Real-time
                  </span>
                </div>
                <p className="text-[11px] text-[#6d7175] mt-0.5">
                  See how your button appears on your storefront
                </p>
              </div>
            </div>

            <div className="inline-flex bg-[#f6f6f7] p-1 rounded-xl border border-[#e1e3e5]">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  previewDevice === 'desktop'
                    ? 'bg-white text-[#1a1a1a] shadow-2xs'
                    : 'text-[#6d7175] hover:text-[#1a1a1a]'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  previewDevice === 'mobile'
                    ? 'bg-white text-[#1a1a1a] shadow-2xs'
                    : 'text-[#6d7175] hover:text-[#1a1a1a]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>

            {/* Mock Storefront Canvas */}
            <div className="bg-[#f4f5f7] rounded-xl p-4 flex items-center justify-center">
              <div
                className={`relative bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden transition-all duration-200 ${
                  previewDevice === 'mobile' ? 'w-[240px] h-[360px]' : 'w-full h-[320px]'
                }`}
              >
                {/* Storefront Wireframe */}
                <div className="px-4 py-3 border-b border-[#f1f2f4] flex items-center justify-between">
                  <div className="w-16 h-3 rounded bg-[#e5e7eb]" />
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-2 rounded bg-[#eceef0]" />
                    <div className="w-8 h-2 rounded bg-[#eceef0]" />
                  </div>
                </div>
                <div className="p-4 space-y-3">
                  <div className="h-20 rounded-lg bg-[#f6f6f7]" />
                  <div className="w-3/4 h-2.5 rounded bg-[#eceef0]" />
                  <div className="w-1/2 h-2.5 rounded bg-[#f1f2f4]" />
                  <div className="grid grid-cols-2 gap-2.5 pt-2">
                    <div className="h-20 rounded-lg bg-[#f9fafb] border border-[#f1f2f4]" />
                    <div className="h-20 rounded-lg bg-[#f9fafb] border border-[#f1f2f4]" />
                  </div>
                </div>

                {/* Live Floating WhatsApp Button Preview */}
                {config.enabled && isPreviewVisible ? (
                  <div
                    className={`absolute flex items-center gap-2 transition-all duration-150 ${
                      isLeft ? 'flex-row-reverse' : 'flex-row'
                    }`}
                    style={{
                      bottom: `${Math.min(config.offsetY, 48)}px`,
                      ...(isLeft
                        ? { left: `${Math.min(config.offsetX, 40)}px` }
                        : { right: `${Math.min(config.offsetX, 40)}px` }),
                    }}
                  >
                    {config.showTooltipBubble && config.tooltipText.trim() && (
                      <span className="px-2.5 py-1 rounded-lg bg-white border border-[#e5e7eb] shadow-md text-[10.5px] font-medium text-[#1a1a1a] whitespace-nowrap">
                        {config.tooltipText}
                      </span>
                    )}

                    <div className="relative">
                      {config.variant === 'pill' ? (
                        <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[#25D366] text-white shadow-md text-[11px] font-semibold">
                          <WhatsAppSvgIcon className="w-4 h-4 shrink-0" />
                          <span>{config.buttonText || 'Chat with us'}</span>
                        </div>
                      ) : config.variant === 'agent' && config.agentImageUrl ? (
                        <div className="relative w-11 h-11 rounded-full shadow-md border-2 border-white bg-white">
                          <img
                            src={config.agentImageUrl}
                            alt="Agent"
                            className="w-full h-full object-cover rounded-full"
                          />
                          <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#25D366] text-white flex items-center justify-center border border-white">
                            <WhatsAppSvgIcon className="w-2.5 h-2.5" />
                          </span>
                        </div>
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#25D366] text-white shadow-md flex items-center justify-center">
                          <WhatsAppSvgIcon className="w-6 h-6" />
                        </div>
                      )}

                      {config.showBadgeDot && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#ef4444] text-white text-[9px] font-bold flex items-center justify-center border border-white">
                          1
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="absolute inset-0 bg-white/60 flex items-center justify-center text-xs text-[#6d7175]">
                    {!config.enabled
                      ? 'Button is disabled'
                      : `Hidden on ${previewDevice}`}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
