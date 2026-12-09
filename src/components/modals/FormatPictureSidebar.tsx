import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Crop,
  FlipHorizontal,
  FlipVertical,
  Lock,
  Maximize2,
  Paintbrush,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { ColorPickerTrigger } from '../ColorPickerPopover';
import {
  applyMediaGeometry,
  cmToPx,
  MediaBorderStyle,
  MediaColorTone,
  MediaGeometryPatch,
  MediaWrapMode,
  PICTURE_STYLE_OPTIONS,
  PictureStyleId,
  pxToCm,
  readMediaState,
  resetMediaFormatting,
  switchMediaWrapMode,
} from '../InteractiveMediaOverlay';

export type FormatPictureTabId = 'border' | 'effects' | 'size' | 'corrections';

interface FormatPictureSidebarProps {
  open: boolean;
  targetEl: HTMLElement | null;
  initialTab?: FormatPictureTabId;
  onClose: () => void;
  onStartCrop?: (el: HTMLElement) => void;
  onCommit: () => void;
}

const SHADOW_PRESETS: Array<{
  id: string;
  labelId: string;
  labelEn: string;
  patch: MediaGeometryPatch;
}> = [
  {
    id: 'none',
    labelId: 'Tanpa',
    labelEn: 'None',
    patch: { shadow: false },
  },
  {
    id: 'subtle',
    labelId: 'Halus',
    labelEn: 'Subtle',
    patch: { shadow: true, shadowBlur: 10, shadowDist: 4, shadowAngle: 90, shadowOpacity: 18, shadowColor: '#0F172A' },
  },
  {
    id: 'drop',
    labelId: 'Jatuh',
    labelEn: 'Drop',
    patch: { shadow: true, shadowBlur: 18, shadowDist: 8, shadowAngle: 120, shadowOpacity: 28, shadowColor: '#0F172A' },
  },
  {
    id: 'elevated',
    labelId: 'Mengapung',
    labelEn: 'Float',
    patch: { shadow: true, shadowBlur: 28, shadowDist: 14, shadowAngle: 90, shadowOpacity: 26, shadowColor: '#0F172A' },
  },
  {
    id: 'deep',
    labelId: 'Dalam',
    labelEn: 'Deep',
    patch: { shadow: true, shadowBlur: 34, shadowDist: 16, shadowAngle: 135, shadowOpacity: 42, shadowColor: '#020617' },
  },
];

const BORDER_STYLES: Array<{ value: MediaBorderStyle; labelId: string; labelEn: string }> = [
  { value: 'none', labelId: 'Tanpa Garis', labelEn: 'No Line' },
  { value: 'solid', labelId: 'Solid', labelEn: 'Solid' },
  { value: 'dashed', labelId: 'Putus-putus', labelEn: 'Dashed' },
  { value: 'dotted', labelId: 'Titik-titik', labelEn: 'Dotted' },
  { value: 'double', labelId: 'Garis Ganda', labelEn: 'Double' },
];

export const FormatPictureSidebar: React.FC<FormatPictureSidebarProps> = ({
  open,
  targetEl,
  initialTab = 'border',
  onClose,
  onStartCrop,
  onCommit,
}) => {
  const { t, pick } = useI18n();
  const [activeTab, setActiveTab] = useState<FormatPictureTabId>(initialTab);
  const [collapsed, setCollapsed] = useState(false);
  const [unit, setUnit] = useState<'cm' | 'px'>('cm');
  const [lockAspect, setLockAspect] = useState(true);
  const [openEffectGroup, setOpenEffectGroup] = useState<'shadow' | 'reflection' | 'glow' | 'soft' | 'rotate'>('shadow');
  const [, setTick] = useState(0);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setCollapsed(false);
    }
  }, [open, initialTab]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const forceRefresh = useCallback(() => setTick((n) => n + 1), []);

  // Keep panel values live when user drags/resizes/rotates on the canvas
  useEffect(() => {
    if (!open || !targetEl) return;
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(() => forceRefresh());
    mo.observe(targetEl, { attributes: true, attributeFilter: ['style', 'data-wrap', 'data-rotation', 'data-pos-x', 'data-pos-y', 'data-crop', 'data-border-style', 'data-shadow'] });
    return () => mo.disconnect();
  }, [open, targetEl, forceRefresh]);

  if (!open) return null;

  const isValidTarget = Boolean(targetEl && targetEl.isConnected);
  const state = isValidTarget && targetEl ? readMediaState(targetEl) : null;

  const updateMedia = (patch: MediaGeometryPatch) => {
    if (!targetEl || !targetEl.isConnected) return;
    applyMediaGeometry(targetEl, patch);
    onCommit();
    forceRefresh();
  };

  const handleWidthInput = (raw: number) => {
    if (!state || !Number.isFinite(raw) || raw <= 0) return;
    const nextW = Math.max(24, Math.min(740, Math.round(unit === 'cm' ? cmToPx(raw) : raw)));
    if (lockAspect && state.widthPx > 0) {
      const ratio = state.heightPx / state.widthPx;
      const nextH = Math.max(24, Math.round(nextW * ratio));
      updateMedia({ widthPx: nextW, heightPx: nextH });
    } else {
      updateMedia({ widthPx: nextW });
    }
  };

  const handleHeightInput = (raw: number) => {
    if (!state || !Number.isFinite(raw) || raw <= 0) return;
    const nextH = Math.max(24, Math.min(980, Math.round(unit === 'cm' ? cmToPx(raw) : raw)));
    if (lockAspect && state.heightPx > 0) {
      const ratio = state.widthPx / state.heightPx;
      const nextW = Math.max(24, Math.round(nextH * ratio));
      updateMedia({ widthPx: nextW, heightPx: nextH });
    } else {
      updateMedia({ heightPx: nextH });
    }
  };

  const handleScalePercent = (pct: number) => {
    if (!state) return;
    const baseW = state.naturalWidth > 0 ? Math.min(560, state.naturalWidth) : 360;
    const baseH =
      state.naturalWidth > 0 && state.naturalHeight > 0
        ? Math.round(baseW * (state.naturalHeight / state.naturalWidth))
        : Math.round(baseW * (state.heightPx / Math.max(1, state.widthPx)));
    const factor = Math.max(0.15, Math.min(2.5, pct / 100));
    updateMedia({
      widthPx: Math.max(24, Math.round(baseW * factor)),
      heightPx: Math.max(24, Math.round(baseH * factor)),
    });
  };

  const handleResetOriginalSize = () => {
    if (!state || !targetEl) return;
    const natW = state.naturalWidth > 0 ? state.naturalWidth : 360;
    const natH = state.naturalHeight > 0 ? state.naturalHeight : 240;
    const maxW = 540;
    const scale = natW > maxW ? maxW / natW : 1;
    updateMedia({
      widthPx: Math.max(40, Math.round(natW * scale)),
      heightPx: Math.max(40, Math.round(natH * scale)),
    });
  };

  const baseRefWidth = state && state.naturalWidth > 0 ? Math.min(560, state.naturalWidth) : 360;
  const currentScalePct = state ? Math.max(15, Math.min(250, Math.round((state.widthPx / Math.max(1, baseRefWidth)) * 100))) : 100;

  if (collapsed) {
    return (
      <aside
        data-format-picture-panel="true"
        aria-label={t('formatPic.title')}
        className="no-print fixed top-24 right-2 z-30 flex flex-col items-center gap-1.5 rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl p-1.5 overflow-hidden font-sans"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          title={t('formatPic.expand')}
          aria-label={t('formatPic.expand')}
          className="h-9 w-9 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center cursor-pointer"
        >
          <PanelRightOpen className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          title={t('modal.common.close')}
          aria-label={t('modal.common.close')}
          className="h-8 w-8 rounded-xl hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  const tabs: Array<{ id: FormatPictureTabId; label: string; icon: React.ReactNode }> = [
    { id: 'border', label: t('formatPic.tabBorder'), icon: <Paintbrush className="w-3.5 h-3.5" /> },
    { id: 'effects', label: t('formatPic.tabEffects'), icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'size', label: t('formatPic.tabSize'), icon: <Maximize2 className="w-3.5 h-3.5" /> },
    { id: 'corrections', label: t('formatPic.tabCorrections'), icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  ];

  const wrapPresets: Array<{
    key: string;
    mode: MediaWrapMode;
    floatSide?: 'left' | 'right';
    label: string;
  }> = [
    { key: 'inline', mode: 'inline', label: t('media.wrap.inline.label') },
    { key: 'square-left', mode: 'square', floatSide: 'left', label: t('mediaLayout.squareLeft') },
    { key: 'square-right', mode: 'square', floatSide: 'right', label: t('mediaLayout.squareRight') },
    { key: 'tight', mode: 'tight', label: t('media.wrap.tight.label') },
    { key: 'top-bottom', mode: 'top-bottom', label: t('media.wrap.top-bottom.label') },
    { key: 'behind', mode: 'behind', label: t('media.wrap.behind.label') },
    { key: 'in-front', mode: 'in-front', label: t('media.wrap.in-front.label') },
  ];

  return (
    <aside
      data-format-picture-panel="true"
      aria-label={t('formatPic.title')}
      className="no-print fixed top-[60px] right-0 bottom-9 z-30 w-[328px] max-w-[92vw] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border-l border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden font-sans"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Paintbrush className="w-4 h-4 text-[var(--m3-primary)] shrink-0" />
          <h2 className="text-xs font-bold truncate">{t('formatPic.title')}</h2>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title={t('formatPic.collapse')}
            aria-label={t('formatPic.collapse')}
            className="h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] flex items-center justify-center cursor-pointer"
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={t('modal.common.close')}
            aria-label={t('modal.common.close')}
            className="h-7 w-7 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Functional Tabs */}
      <div
        role="tablist"
        aria-label={t('formatPic.title')}
        className="grid grid-cols-4 gap-1 p-1.5 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] shrink-0"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`m3-tactile flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)] shadow-sm'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              {tab.icon}
              <span className="truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      {!state || !targetEl ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-2 text-xs text-[var(--m3-on-surface-variant)]">
          <Paintbrush className="w-8 h-8 opacity-40" />
          <p className="font-semibold text-[var(--m3-on-surface)]">{t('formatPic.noSelectionTitle')}</p>
          <p>{t('formatPic.noSelectionDesc')}</p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-4 text-xs">
          {/* ================= TAB 1: BORDER & LINE ================= */}
          {activeTab === 'border' && (
            <>
              <section className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('formatPic.pictureStyles')}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PICTURE_STYLE_OPTIONS.map((opt) => {
                    const active = state.picStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateMedia({ picStyle: opt.id as PictureStyleId })}
                        className={`m3-tactile px-2.5 py-2 rounded-xl border text-left text-[11px] font-semibold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {pick(opt.label, opt.labelEn)}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3 pt-2 border-t border-[var(--m3-outline-variant)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('formatPic.borderSection')}
                </div>

                {/* Border Style */}
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                    {t('formatPic.borderStyle')}
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {BORDER_STYLES.map((bs) => (
                      <button
                        key={bs.value}
                        type="button"
                        onClick={() =>
                          updateMedia({
                            borderStyle: bs.value,
                            ...(bs.value !== 'none' && state.borderWidthPx === 0 ? { borderWidthPx: 2 } : {}),
                          })
                        }
                        className={`h-8 px-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                          state.borderStyle === bs.value
                            ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)] font-semibold'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {pick(bs.labelId, bs.labelEn)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Border Width */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('formatPic.borderWidth')}</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {state.borderWidthPx} px ({(state.borderWidthPx * 0.75).toFixed(1)} pt)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    step={1}
                    value={state.borderWidthPx}
                    onChange={(e) => {
                      const w = Number(e.target.value);
                      updateMedia({
                        borderWidthPx: w,
                        borderStyle: w === 0 ? 'none' : state.borderStyle === 'none' ? 'solid' : state.borderStyle,
                      });
                    }}
                    style={{ accentColor: 'var(--m3-primary)' }}
                    className="w-full cursor-pointer"
                  />
                </div>

                {/* Border Color */}
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                    {t('formatPic.borderColor')}
                  </span>
                  <ColorPickerTrigger
                    value={state.borderColor}
                    onSelectColor={(color) =>
                      updateMedia({
                        borderColor: color,
                        borderStyle: state.borderStyle === 'none' ? 'solid' : state.borderStyle,
                        ...(state.borderWidthPx === 0 ? { borderWidthPx: 2 } : {}),
                      })
                    }
                    resetMode="automatic"
                    resetValue="#0F172A"
                    zIndexClass="z-50"
                    title={t('formatPic.borderColor')}
                    ariaLabel={t('formatPic.borderColor')}
                    className="h-8 px-2.5"
                  />
                </div>

                {/* Border Radius */}
                <div className="space-y-1 pt-2 border-t border-[var(--m3-outline-variant)]">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[var(--m3-on-surface-variant)]">{t('formatPic.borderRadius')}</span>
                    <span className="font-mono text-[11px] tabular-nums">{state.borderRadiusPx} px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={64}
                    step={2}
                    value={state.borderRadiusPx}
                    onChange={(e) => updateMedia({ borderRadiusPx: Number(e.target.value) })}
                    style={{ accentColor: 'var(--m3-primary)' }}
                    className="w-full cursor-pointer"
                  />
                  <div className="flex gap-1 pt-0.5">
                    {[0, 8, 16, 32, 64].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => updateMedia({ borderRadiusPx: r })}
                        className={`flex-1 h-7 rounded-lg border text-[10px] font-mono cursor-pointer ${
                          state.borderRadiusPx === r
                            ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] font-bold'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {r}px
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}

          {/* ================= TAB 2: EFFECTS ================= */}
          {activeTab === 'effects' && (
            <div className="space-y-2">
              {/* 1. Shadow */}
              <AccordionCard
                title={t('formatPic.shadow')}
                badge={state.shadow ? 'ON' : undefined}
                open={openEffectGroup === 'shadow'}
                onToggle={() => setOpenEffectGroup(openEffectGroup === 'shadow' ? 'reflection' : 'shadow')}
              >
                <div className="grid grid-cols-5 gap-1 mb-2.5">
                  {SHADOW_PRESETS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => updateMedia(sp.patch)}
                      className={`h-7 px-1 rounded-lg border text-[10px] font-semibold cursor-pointer truncate ${
                        (sp.id === 'none' && !state.shadow) ||
                        (sp.id !== 'none' && state.shadow && state.shadowBlur === sp.patch.shadowBlur && state.shadowDist === sp.patch.shadowDist)
                          ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      {pick(sp.labelId, sp.labelEn)}
                    </button>
                  ))}
                </div>
                <ToggleRow
                  label={t('formatPic.enableShadow')}
                  checked={state.shadow}
                  onChange={(v) => updateMedia({ shadow: v })}
                />
                {state.shadow && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[var(--m3-on-surface-variant)]">{t('formatPic.color')}</span>
                      <ColorPickerTrigger
                        value={state.shadowColor}
                        onSelectColor={(c) => updateMedia({ shadowColor: c })}
                        resetMode="automatic"
                        resetValue="#0F172A"
                        zIndexClass="z-50"
                        title={t('formatPic.color')}
                        ariaLabel={t('formatPic.color')}
                        className="h-7 px-2"
                      />
                    </div>
                    <SliderRow
                      label={t('formatPic.blur')}
                      value={state.shadowBlur}
                      min={0}
                      max={40}
                      unit="px"
                      onChange={(v) => updateMedia({ shadowBlur: v })}
                    />
                    <SliderRow
                      label={t('formatPic.distance')}
                      value={state.shadowDist}
                      min={0}
                      max={30}
                      unit="px"
                      onChange={(v) => updateMedia({ shadowDist: v })}
                    />
                    <SliderRow
                      label={t('formatPic.angle')}
                      value={state.shadowAngle}
                      min={0}
                      max={360}
                      unit="°"
                      onChange={(v) => updateMedia({ shadowAngle: v })}
                    />
                    <SliderRow
                      label={t('formatPic.opacity')}
                      value={state.shadowOpacity}
                      min={5}
                      max={95}
                      unit="%"
                      onChange={(v) => updateMedia({ shadowOpacity: v })}
                    />
                  </div>
                )}
              </AccordionCard>

              {/* 2. Reflection */}
              <AccordionCard
                title={t('formatPic.reflection')}
                badge={state.reflection ? 'ON' : undefined}
                open={openEffectGroup === 'reflection'}
                onToggle={() => setOpenEffectGroup(openEffectGroup === 'reflection' ? 'glow' : 'reflection')}
              >
                <ToggleRow
                  label={t('formatPic.enableReflection')}
                  checked={state.reflection}
                  onChange={(v) => updateMedia({ reflection: v })}
                />
                {state.reflection && (
                  <div className="pt-2">
                    <SliderRow
                      label={t('formatPic.intensity')}
                      value={state.reflectionIntensity}
                      min={10}
                      max={80}
                      unit="%"
                      onChange={(v) => updateMedia({ reflectionIntensity: v })}
                    />
                  </div>
                )}
              </AccordionCard>

              {/* 3. Glow */}
              <AccordionCard
                title={t('formatPic.glow')}
                badge={state.glow ? 'ON' : undefined}
                open={openEffectGroup === 'glow'}
                onToggle={() => setOpenEffectGroup(openEffectGroup === 'glow' ? 'soft' : 'glow')}
              >
                <ToggleRow
                  label={t('formatPic.enableGlow')}
                  checked={state.glow}
                  onChange={(v) => updateMedia({ glow: v })}
                />
                {state.glow && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] text-[var(--m3-on-surface-variant)]">{t('formatPic.color')}</span>
                      <ColorPickerTrigger
                        value={state.glowColor}
                        onSelectColor={(c) => updateMedia({ glowColor: c })}
                        resetMode="automatic"
                        resetValue="#0B57D0"
                        zIndexClass="z-50"
                        title={t('formatPic.color')}
                        ariaLabel={t('formatPic.color')}
                        className="h-7 px-2"
                      />
                    </div>
                    <SliderRow
                      label={t('formatPic.size')}
                      value={state.glowSize}
                      min={2}
                      max={32}
                      unit="px"
                      onChange={(v) => updateMedia({ glowSize: v })}
                    />
                    <SliderRow
                      label={t('formatPic.opacity')}
                      value={state.glowOpacity}
                      min={10}
                      max={100}
                      unit="%"
                      onChange={(v) => updateMedia({ glowOpacity: v })}
                    />
                  </div>
                )}
              </AccordionCard>

              {/* 4. Soft Edges */}
              <AccordionCard
                title={t('formatPic.softEdges')}
                badge={state.softEdgesPx > 0 ? `${state.softEdgesPx}px` : undefined}
                open={openEffectGroup === 'soft'}
                onToggle={() => setOpenEffectGroup(openEffectGroup === 'soft' ? 'rotate' : 'soft')}
              >
                <SliderRow
                  label={t('formatPic.feather')}
                  value={state.softEdgesPx}
                  min={0}
                  max={30}
                  unit="px"
                  onChange={(v) => updateMedia({ softEdgesPx: v })}
                />
              </AccordionCard>

              {/* 5. Rotation, Flip & 3D Tilt */}
              <AccordionCard
                title={t('formatPic.rotationAnd3d')}
                badge={
                  state.rotation !== 0 || state.flipH || state.flipV || state.tiltX !== 0 || state.tiltY !== 0
                    ? `${state.rotation}°`
                    : undefined
                }
                open={openEffectGroup === 'rotate'}
                onToggle={() => setOpenEffectGroup(openEffectGroup === 'rotate' ? 'shadow' : 'rotate')}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[var(--m3-on-surface-variant)] flex-1">{t('formatPic.rotation')}</span>
                    <input
                      type="number"
                      min={0}
                      max={360}
                      value={state.rotation}
                      onChange={(e) => {
                        const deg = ((Math.round(Number(e.target.value) || 0) % 360) + 360) % 360;
                        updateMedia({ rotation: deg });
                      }}
                      className="w-16 h-7 px-2 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-mono text-right"
                    />
                    <span className="text-[11px]">°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={state.rotation}
                    onChange={(e) => updateMedia({ rotation: Number(e.target.value) })}
                    style={{ accentColor: 'var(--m3-primary)' }}
                    className="w-full cursor-pointer"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {[0, 90, 180, 270].map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => updateMedia({ rotation: deg })}
                        className={`h-7 rounded-lg border text-[10px] font-mono cursor-pointer ${
                          state.rotation === deg
                            ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] font-bold'
                            : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>

                  {/* Flip buttons */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => updateMedia({ flipH: !state.flipH })}
                      className={`m3-tactile h-8 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        state.flipH
                          ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      <FlipHorizontal className="w-3.5 h-3.5" />
                      {t('formatPic.flipH')}
                    </button>
                    <button
                      type="button"
                      onClick={() => updateMedia({ flipV: !state.flipV })}
                      className={`m3-tactile h-8 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        state.flipV
                          ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      <FlipVertical className="w-3.5 h-3.5" />
                      {t('formatPic.flipV')}
                    </button>
                  </div>

                  {/* 3D Tilt */}
                  <div className="pt-2 border-t border-[var(--m3-outline-variant)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                        {t('formatPic.tilt3d')}
                      </span>
                      {(state.tiltX !== 0 || state.tiltY !== 0) && (
                        <button
                          type="button"
                          onClick={() => updateMedia({ tiltX: 0, tiltY: 0 })}
                          className="text-[10px] font-semibold text-[var(--m3-primary)] hover:underline cursor-pointer"
                        >
                          {pick('Reset 3D', 'Reset 3D')}
                        </button>
                      )}
                    </div>
                    <SliderRow
                      label="Rotate X"
                      value={state.tiltX}
                      min={-35}
                      max={35}
                      unit="°"
                      onChange={(v) => updateMedia({ tiltX: v })}
                    />
                    <SliderRow
                      label="Rotate Y"
                      value={state.tiltY}
                      min={-35}
                      max={35}
                      unit="°"
                      onChange={(v) => updateMedia({ tiltY: v })}
                    />
                  </div>
                </div>
              </AccordionCard>
            </div>
          )}

          {/* ================= TAB 3: SIZE & POSITION ================= */}
          {activeTab === 'size' && (
            <>
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                    {t('formatPic.dimensions')}
                  </span>
                  <div className="inline-flex rounded-lg border border-[var(--m3-outline-variant)] overflow-hidden">
                    {(['cm', 'px'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase cursor-pointer ${
                          unit === u
                            ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                            : 'bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface-variant)]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                      {t('formatPic.width')} ({unit})
                    </span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      min={unit === 'cm' ? 0.6 : 24}
                      value={unit === 'cm' ? pxToCm(state.widthPx) : Math.round(state.widthPx)}
                      onChange={(e) => handleWidthInput(Number(e.target.value))}
                      className="w-full h-8 px-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                      {t('formatPic.height')} ({unit})
                    </span>
                    <input
                      type="number"
                      step={unit === 'cm' ? '0.1' : '1'}
                      min={unit === 'cm' ? 0.6 : 24}
                      value={unit === 'cm' ? pxToCm(state.heightPx) : Math.round(state.heightPx)}
                      onChange={(e) => handleHeightInput(Number(e.target.value))}
                      className="w-full h-8 px-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  className={`m3-tactile w-full h-8 px-3 rounded-xl border text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    lockAspect
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] text-[var(--m3-on-surface-variant)]'
                  }`}
                >
                  {lockAspect ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                  {t('formatPic.lockAspect')}
                </button>

                {/* Scale % */}
                <div className="space-y-1 pt-1">
                  <SliderRow
                    label={t('formatPic.scale')}
                    value={currentScalePct}
                    min={20}
                    max={200}
                    unit="%"
                    onChange={handleScalePercent}
                  />
                  <div className="grid grid-cols-4 gap-1 pt-0.5">
                    {[25, 50, 75, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => handleScalePercent(pct)}
                        className="h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] text-[10px] font-mono cursor-pointer"
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResetOriginalSize}
                  className="m3-tactile w-full h-8 px-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('formatPic.resetOriginalSize')}
                </button>
              </section>

              {/* Wrap & Position */}
              <section className="space-y-2.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('formatPic.wrapAndPosition')}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {wrapPresets.map((opt) => {
                    const active =
                      opt.mode === 'square'
                        ? state.wrapMode === 'square' && state.floatSide === opt.floatSide
                        : state.wrapMode === opt.mode;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          switchMediaWrapMode(targetEl, opt.mode, opt.floatSide);
                          onCommit();
                          forceRefresh();
                        }}
                        className={`m3-tactile px-2 py-1.5 rounded-xl border text-left text-[11px] font-semibold cursor-pointer truncate ${
                          active
                            ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                            : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {(state.wrapMode === 'in-front' || state.wrapMode === 'behind' || state.wrapMode === 'square' || state.wrapMode === 'tight') && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                        {t('formatPic.posX')} (px)
                      </span>
                      <input
                        type="number"
                        value={Math.round(state.xPx)}
                        onChange={(e) => updateMedia({ xPx: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                        className="w-full h-8 px-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                        {t('formatPic.posY')} (px)
                      </span>
                      <input
                        type="number"
                        value={Math.round(state.yPx)}
                        onChange={(e) => updateMedia({ yPx: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
                        className="w-full h-8 px-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono"
                      />
                    </label>
                  </div>
                )}
              </section>
            </>
          )}

          {/* ================= TAB 4: PICTURE CORRECTIONS ================= */}
          {activeTab === 'corrections' && (
            <>
              <section className="space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('formatPic.colorTone')}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: 'none', labelId: 'Normal', labelEn: 'Normal' },
                      { value: 'grayscale', labelId: 'Abu-abu', labelEn: 'Grayscale' },
                      { value: 'sepia', labelId: 'Sepia', labelEn: 'Sepia' },
                    ] as Array<{ value: MediaColorTone; labelId: string; labelEn: string }>
                  ).map((tone) => (
                    <button
                      key={tone.value}
                      type="button"
                      onClick={() => updateMedia({ colorTone: tone.value })}
                      className={`m3-tactile h-8 rounded-xl border text-[11px] font-semibold cursor-pointer ${
                        state.colorTone === tone.value
                          ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                          : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:bg-[var(--m3-surface-container-high)]'
                      }`}
                    >
                      {pick(tone.labelId, tone.labelEn)}
                    </button>
                  ))}
                </div>
              </section>

              <section className="space-y-2.5 pt-2 border-t border-[var(--m3-outline-variant)]">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  {t('formatPic.adjustments')}
                </div>
                <SliderRow
                  label={t('formatPic.brightness')}
                  value={state.brightness}
                  min={30}
                  max={200}
                  unit="%"
                  onChange={(v) => updateMedia({ brightness: v })}
                />
                <SliderRow
                  label={t('formatPic.contrast')}
                  value={state.contrast}
                  min={30}
                  max={200}
                  unit="%"
                  onChange={(v) => updateMedia({ contrast: v })}
                />
                <SliderRow
                  label={t('formatPic.saturation')}
                  value={state.saturation}
                  min={0}
                  max={250}
                  unit="%"
                  onChange={(v) => updateMedia({ saturation: v })}
                />
                <SliderRow
                  label={t('formatPic.sharpnessBlur')}
                  value={state.blurPx}
                  min={0}
                  max={10}
                  step={0.5}
                  unit="px"
                  onChange={(v) => updateMedia({ blurPx: v })}
                />
                <SliderRow
                  label={t('formatPic.opacity')}
                  value={state.opacity}
                  min={10}
                  max={100}
                  unit="%"
                  onChange={(v) => updateMedia({ opacity: v })}
                />
              </section>

              {/* Crop Controls */}
              <section className="space-y-2.5 pt-3 border-t border-[var(--m3-outline-variant)]">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                    {t('formatPic.cropSection')}
                  </span>
                  {(state.crop.top > 0 || state.crop.right > 0 || state.crop.bottom > 0 || state.crop.left > 0) && (
                    <button
                      type="button"
                      onClick={() => updateMedia({ crop: { top: 0, right: 0, bottom: 0, left: 0 } })}
                      className="text-[10px] font-semibold text-[var(--m3-primary)] hover:underline cursor-pointer"
                    >
                      {t('formatPic.resetCrop')}
                    </button>
                  )}
                </div>

                {onStartCrop && (
                  <button
                    type="button"
                    onClick={() => onStartCrop(targetEl)}
                    className="m3-tactile w-full h-9 px-3 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    {t('formatPic.interactiveCrop')}
                  </button>
                )}

                <div className="space-y-2">
                  <SliderRow
                    label={t('formatPic.cropTop')}
                    value={Math.round(state.crop.top)}
                    min={0}
                    max={45}
                    unit="%"
                    onChange={(v) => updateMedia({ crop: { ...state.crop, top: v } })}
                  />
                  <SliderRow
                    label={t('formatPic.cropBottom')}
                    value={Math.round(state.crop.bottom)}
                    min={0}
                    max={45}
                    unit="%"
                    onChange={(v) => updateMedia({ crop: { ...state.crop, bottom: v } })}
                  />
                  <SliderRow
                    label={t('formatPic.cropLeft')}
                    value={Math.round(state.crop.left)}
                    min={0}
                    max={45}
                    unit="%"
                    onChange={(v) => updateMedia({ crop: { ...state.crop, left: v } })}
                  />
                  <SliderRow
                    label={t('formatPic.cropRight')}
                    value={Math.round(state.crop.right)}
                    min={0}
                    max={45}
                    unit="%"
                    onChange={(v) => updateMedia({ crop: { ...state.crop, right: v } })}
                  />
                </div>
              </section>

              {/* Reset Picture */}
              <div className="pt-3 border-t border-[var(--m3-outline-variant)]">
                <button
                  type="button"
                  onClick={() => {
                    resetMediaFormatting(targetEl);
                    onCommit();
                    forceRefresh();
                  }}
                  className="m3-tactile w-full h-9 px-3 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t('formatPic.resetPicture')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </aside>
  );
};

const AccordionCard: React.FC<{
  title: string;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, badge, open, onToggle, children }) => (
  <div className="rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] overflow-hidden">
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
    >
      <span className="flex items-center gap-1.5 font-semibold text-[11px]">
        {open ? <ChevronDown className="w-3.5 h-3.5 text-[var(--m3-primary)]" /> : <ChevronRight className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />}
        {title}
      </span>
      {badge && (
        <span className="px-1.5 py-0.5 rounded-md bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[9px] font-bold">
          {badge}
        </span>
      )}
    </button>
    {open && <div className="px-3 pb-3 pt-1.5 border-t border-[var(--m3-outline-variant)]">{children}</div>}
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
    <span className="text-[11px] font-medium text-[var(--m3-on-surface)]">{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
        checked ? 'bg-[var(--m3-primary)]' : 'bg-[var(--m3-outline-variant)]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`}
      />
    </button>
  </label>
);

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, unit = '', onChange }) => (
  <div className="space-y-0.5">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[var(--m3-on-surface-variant)]">{label}</span>
      <span className="font-mono text-[11px] tabular-nums">
        {value}
        {unit}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ accentColor: 'var(--m3-primary)' }}
      className="w-full cursor-pointer"
    />
  </div>
);
