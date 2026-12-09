import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Palette } from 'lucide-react';
import { useI18n } from '../i18n';
import { PortalDropdown, PortalDropdownPlacement } from './PortalDropdown';

export interface ColorSwatchItem {
  hex: string;
  label: string;
  labelEn: string;
}

export const MS_WORD_THEME_COLOR_ROWS: ColorSwatchItem[][] = [
  [
    { hex: '#FFFFFF', label: 'Putih', labelEn: 'White' },
    { hex: '#000000', label: 'Hitam', labelEn: 'Black' },
    { hex: '#1F3864', label: 'Biru Navy', labelEn: 'Navy Blue' },
    { hex: '#0B57D0', label: 'Biru Aksen', labelEn: 'Accent Blue' },
    { hex: '#ED7D31', label: 'Oranye', labelEn: 'Orange' },
    { hex: '#7F7F7F', label: 'Abu-abu', labelEn: 'Gray' },
    { hex: '#FFC000', label: 'Emas', labelEn: 'Gold' },
    { hex: '#5B9BD5', label: 'Biru Langit', labelEn: 'Sky Blue' },
    { hex: '#70AD47', label: 'Hijau', labelEn: 'Green' },
    { hex: '#9C4146', label: 'Merah Marun', labelEn: 'Maroon' },
  ],
  [
    { hex: '#F2F2F2', label: 'Putih Gelap 5%', labelEn: 'White, Darker 5%' },
    { hex: '#7F7F7F', label: 'Hitam Terang 50%', labelEn: 'Black, Lighter 50%' },
    { hex: '#D9E1F2', label: 'Biru Navy Terang 80%', labelEn: 'Navy Blue, Lighter 80%' },
    { hex: '#D3E3FD', label: 'Biru Aksen Terang 80%', labelEn: 'Accent Blue, Lighter 80%' },
    { hex: '#FCE4D6', label: 'Oranye Terang 80%', labelEn: 'Orange, Lighter 80%' },
    { hex: '#EDEDED', label: 'Abu-abu Terang 80%', labelEn: 'Gray, Lighter 80%' },
    { hex: '#FFF2CC', label: 'Emas Terang 80%', labelEn: 'Gold, Lighter 80%' },
    { hex: '#DDEBF7', label: 'Biru Langit Terang 80%', labelEn: 'Sky Blue, Lighter 80%' },
    { hex: '#E2EFDA', label: 'Hijau Terang 80%', labelEn: 'Green, Lighter 80%' },
    { hex: '#F4DCDC', label: 'Merah Marun Terang 80%', labelEn: 'Maroon, Lighter 80%' },
  ],
  [
    { hex: '#D9D9D9', label: 'Putih Gelap 15%', labelEn: 'White, Darker 15%' },
    { hex: '#595959', label: 'Hitam Terang 35%', labelEn: 'Black, Lighter 35%' },
    { hex: '#B4C6E7', label: 'Biru Navy Terang 60%', labelEn: 'Navy Blue, Lighter 60%' },
    { hex: '#A8C7FA', label: 'Biru Aksen Terang 60%', labelEn: 'Accent Blue, Lighter 60%' },
    { hex: '#F8CBAD', label: 'Oranye Terang 60%', labelEn: 'Orange, Lighter 60%' },
    { hex: '#DBDBDB', label: 'Abu-abu Terang 60%', labelEn: 'Gray, Lighter 60%' },
    { hex: '#FFE699', label: 'Emas Terang 60%', labelEn: 'Gold, Lighter 60%' },
    { hex: '#BDD7EE', label: 'Biru Langit Terang 60%', labelEn: 'Sky Blue, Lighter 60%' },
    { hex: '#C6E0B4', label: 'Hijau Terang 60%', labelEn: 'Green, Lighter 60%' },
    { hex: '#E8B8BA', label: 'Merah Marun Terang 60%', labelEn: 'Maroon, Lighter 60%' },
  ],
  [
    { hex: '#BFBFBF', label: 'Putih Gelap 25%', labelEn: 'White, Darker 25%' },
    { hex: '#3F3F3F', label: 'Hitam Terang 25%', labelEn: 'Black, Lighter 25%' },
    { hex: '#8EA9DB', label: 'Biru Navy Terang 40%', labelEn: 'Navy Blue, Lighter 40%' },
    { hex: '#669DF6', label: 'Biru Aksen Terang 40%', labelEn: 'Accent Blue, Lighter 40%' },
    { hex: '#F4B084', label: 'Oranye Terang 40%', labelEn: 'Orange, Lighter 40%' },
    { hex: '#C9C9C9', label: 'Abu-abu Terang 40%', labelEn: 'Gray, Lighter 40%' },
    { hex: '#FFD966', label: 'Emas Terang 40%', labelEn: 'Gold, Lighter 40%' },
    { hex: '#9BC2E6', label: 'Biru Langit Terang 40%', labelEn: 'Sky Blue, Lighter 40%' },
    { hex: '#A9D08E', label: 'Hijau Terang 40%', labelEn: 'Green, Lighter 40%' },
    { hex: '#D48A8E', label: 'Merah Marun Terang 40%', labelEn: 'Maroon, Lighter 40%' },
  ],
  [
    { hex: '#A5A5A5', label: 'Putih Gelap 35%', labelEn: 'White, Darker 35%' },
    { hex: '#262626', label: 'Hitam Terang 15%', labelEn: 'Black, Lighter 15%' },
    { hex: '#2F5597', label: 'Biru Navy Gelap 25%', labelEn: 'Navy Blue, Darker 25%' },
    { hex: '#0842A0', label: 'Biru Aksen Gelap 25%', labelEn: 'Accent Blue, Darker 25%' },
    { hex: '#C65911', label: 'Oranye Gelap 25%', labelEn: 'Orange, Darker 25%' },
    { hex: '#636363', label: 'Abu-abu Gelap 25%', labelEn: 'Gray, Darker 25%' },
    { hex: '#BF8F00', label: 'Emas Gelap 25%', labelEn: 'Gold, Darker 25%' },
    { hex: '#2E75B6', label: 'Biru Langit Gelap 25%', labelEn: 'Sky Blue, Darker 25%' },
    { hex: '#548235', label: 'Hijau Gelap 25%', labelEn: 'Green, Darker 25%' },
    { hex: '#7A2E33', label: 'Merah Marun Gelap 25%', labelEn: 'Maroon, Darker 25%' },
  ],
  [
    { hex: '#7F7F7F', label: 'Putih Gelap 50%', labelEn: 'White, Darker 50%' },
    { hex: '#0C0C0C', label: 'Hitam Terang 5%', labelEn: 'Black, Lighter 5%' },
    { hex: '#162849', label: 'Biru Navy Gelap 50%', labelEn: 'Navy Blue, Darker 50%' },
    { hex: '#041E49', label: 'Biru Aksen Gelap 50%', labelEn: 'Accent Blue, Darker 50%' },
    { hex: '#833C0C', label: 'Oranye Gelap 50%', labelEn: 'Orange, Darker 50%' },
    { hex: '#3B3B3B', label: 'Abu-abu Gelap 50%', labelEn: 'Gray, Darker 50%' },
    { hex: '#806000', label: 'Emas Gelap 50%', labelEn: 'Gold, Darker 50%' },
    { hex: '#1F4E78', label: 'Biru Langit Gelap 50%', labelEn: 'Sky Blue, Darker 50%' },
    { hex: '#375623', label: 'Hijau Gelap 50%', labelEn: 'Green, Darker 50%' },
    { hex: '#591D21', label: 'Merah Marun Gelap 50%', labelEn: 'Maroon, Darker 50%' },
  ],
];

export const MS_WORD_STANDARD_COLORS: ColorSwatchItem[] = [
  { hex: '#C00000', label: 'Merah Tua', labelEn: 'Dark Red' },
  { hex: '#FF0000', label: 'Merah', labelEn: 'Red' },
  { hex: '#FFC000', label: 'Oranye', labelEn: 'Orange' },
  { hex: '#FFFF00', label: 'Kuning', labelEn: 'Yellow' },
  { hex: '#92D050', label: 'Hijau Muda', labelEn: 'Light Green' },
  { hex: '#00B050', label: 'Hijau', labelEn: 'Green' },
  { hex: '#00B0F0', label: 'Biru Muda', labelEn: 'Light Blue' },
  { hex: '#0070C0', label: 'Biru', labelEn: 'Blue' },
  { hex: '#002060', label: 'Biru Tua', labelEn: 'Dark Blue' },
  { hex: '#7030A0', label: 'Ungu', labelEn: 'Purple' },
];

const RECENT_COLORS_STORAGE_KEY = 'awandocs_recent_colors_v1';
const RECENT_COLORS_EVENT = 'awandocs:recent-colors-changed';
const MAX_RECENT_COLORS = 10;

export function normalizePickerHex(raw: string): string | null {
  const cleaned = (raw || '').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned.split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizePickerHex(hex) || '#0B57D0';
  const n = parseInt(norm.slice(1), 16);
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clampByte(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function parseColorValue(value: string): { hex: string; opacityPct: number } {
  const trimmed = (value || '').trim();
  const hex = normalizePickerHex(trimmed);
  if (hex) return { hex, opacityPct: 100 };
  const rgbaMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbaMatch) {
    const r = Number(rgbaMatch[1]);
    const g = Number(rgbaMatch[2]);
    const b = Number(rgbaMatch[3]);
    const a = rgbaMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(rgbaMatch[4]))) : 1;
    return { hex: rgbToHex(r, g, b), opacityPct: Math.round(a * 100) };
  }
  return { hex: '#0B57D0', opacityPct: 100 };
}

function isLightHex(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum > 0.62;
}

export function loadRecentColors(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_COLORS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) => (typeof item === 'string' ? normalizePickerHex(item) : null))
      .filter((item): item is string => Boolean(item))
      .slice(0, MAX_RECENT_COLORS);
  } catch {
    return [];
  }
}

export function recordRecentColor(colorValue: string): string[] {
  if (typeof window === 'undefined') return [];
  const { hex } = parseColorValue(colorValue);
  const norm = normalizePickerHex(hex);
  if (!norm) return loadRecentColors();
  const prev = loadRecentColors().filter((c) => c.toUpperCase() !== norm);
  const next = [norm, ...prev].slice(0, MAX_RECENT_COLORS);
  try {
    window.localStorage.setItem(RECENT_COLORS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(RECENT_COLORS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export interface ColorPickerPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  value?: string;
  onSelectColor: (color: string) => void;
  resetMode?: 'automatic' | 'no-color';
  resetValue?: string;
  resetLabel?: string;
  allowOpacity?: boolean;
  placement?: PortalDropdownPlacement;
  zIndexClass?: string;
  ariaLabel?: string;
  title?: string;
  /** Optional extra top section (e.g., Page Color presets) */
  headerContent?: React.ReactNode;
}

export const ColorPickerPopover: React.FC<ColorPickerPopoverProps> = ({
  open,
  anchorEl,
  onClose,
  value = '#000000',
  onSelectColor,
  resetMode = 'no-color',
  resetValue,
  resetLabel,
  allowOpacity = false,
  placement = 'bottom-left',
  zIndexClass = 'z-50',
  ariaLabel,
  title,
  headerContent,
}) => {
  const { t, pick } = useI18n();
  const [recentColors, setRecentColors] = useState<string[]>(() => loadRecentColors());
  const [moreOpen, setMoreOpen] = useState(false);

  const initialParsed = parseColorValue(value);
  const [customHex, setCustomHex] = useState(initialParsed.hex);
  const [hexInput, setHexInput] = useState(initialParsed.hex);
  const [opacityPct, setOpacityPct] = useState(initialParsed.opacityPct);

  useEffect(() => {
    if (!open) {
      setMoreOpen(false);
      return;
    }
    const parsed = parseColorValue(value);
    setCustomHex(parsed.hex);
    setHexInput(parsed.hex);
    setOpacityPct(parsed.opacityPct);
    setRecentColors(loadRecentColors());
  }, [open, value]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncRecent = () => setRecentColors(loadRecentColors());
    window.addEventListener(RECENT_COLORS_EVENT, syncRecent);
    window.addEventListener('storage', syncRecent);
    return () => {
      window.removeEventListener(RECENT_COLORS_EVENT, syncRecent);
      window.removeEventListener('storage', syncRecent);
    };
  }, []);

  const resolvedResetValue = resetValue ?? (resetMode === 'automatic' ? '#000000' : 'transparent');
  const resolvedResetLabel =
    resetLabel ?? (resetMode === 'automatic' ? t('colorPicker.automatic') : t('colorPicker.noColor'));

  const normalizedActive = normalizePickerHex(parseColorValue(value).hex);
  const isResetActive =
    (resolvedResetValue === 'transparent' &&
      (!value || value === 'transparent' || value === 'none')) ||
    (resolvedResetValue !== 'transparent' &&
      normalizedActive !== null &&
      normalizedActive === normalizePickerHex(resolvedResetValue));

  const commitColor = useCallback(
    (selectedColor: string, trackRecent: boolean) => {
      if (trackRecent && selectedColor !== 'transparent') {
        setRecentColors(recordRecentColor(selectedColor));
      }
      onSelectColor(selectedColor);
      onClose();
    },
    [onSelectColor, onClose]
  );

  const handleApplyCustom = () => {
    const validHex = normalizePickerHex(hexInput) || customHex;
    const { r, g, b } = hexToRgb(validHex);
    const finalColor =
      allowOpacity && opacityPct < 100
        ? `rgba(${r}, ${g}, ${b}, ${(opacityPct / 100).toFixed(2)})`
        : validHex;
    commitColor(finalColor, true);
  };

  const { r: curR, g: curG, b: curB } = hexToRgb(customHex);
  const livePreviewCss =
    allowOpacity && opacityPct < 100
      ? `rgba(${curR}, ${curG}, ${curB}, ${(opacityPct / 100).toFixed(2)})`
      : customHex;

  return (
    <PortalDropdown
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      widthPx={268}
      placement={placement}
      role="dialog"
      zIndexClass={zIndexClass}
      ariaLabel={ariaLabel || title || t('colorPicker.dialogAria')}
      className="p-3 space-y-2.5"
    >
      {title && (
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5">
          {title}
        </div>
      )}

      {headerContent}

      {/* Automatic / No Color Reset */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => commitColor(resolvedResetValue, false)}
        className={`m3-tactile w-full h-8 px-2.5 rounded-lg border flex items-center gap-2 text-xs font-semibold cursor-pointer transition-colors ${
          isResetActive
            ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
            : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
        }`}
      >
        {resetMode === 'automatic' ? (
          <span className="w-4 h-4 rounded-[3px] bg-black border border-black/30 shrink-0" />
        ) : (
          <span className="relative w-4 h-4 rounded-[3px] bg-white border border-slate-400 shrink-0 overflow-hidden">
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, transparent 44%, #DC2626 45%, #DC2626 55%, transparent 56%)',
              }}
            />
          </span>
        )}
        <span>{resolvedResetLabel}</span>
        {isResetActive && <Check className="w-3.5 h-3.5 ml-auto shrink-0" />}
      </button>

      {/* Theme Colors: 10 columns x 6 rows (1 main + 5 tint/shade tiers) */}
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
          {t('colorPicker.themeColors')}
        </div>
        <div>
          {MS_WORD_THEME_COLOR_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className={`grid grid-cols-10 gap-1 ${rowIdx === 0 ? 'mb-1.5' : rowIdx < 5 ? 'mb-0.5' : ''}`}
            >
              {row.map((swatch, colIdx) => {
                const isActive = normalizedActive === swatch.hex.toUpperCase() && !isResetActive;
                const swatchLabel = pick(swatch.label, swatch.labelEn);
                return (
                  <button
                    key={`${rowIdx}-${colIdx}`}
                    type="button"
                    title={`${swatchLabel} (${swatch.hex})`}
                    aria-label={t('colorPicker.swatchAria', { label: swatchLabel, hex: swatch.hex })}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => commitColor(swatch.hex, false)}
                    className={`relative w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 hover:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--m3-primary)] flex items-center justify-center ${
                      isActive
                        ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 ring-offset-[var(--m3-surface)] border-black/40 z-10'
                        : 'border-[var(--m3-on-surface)]/25'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {isActive && (
                      <Check
                        className="w-3 h-3 stroke-[3]"
                        style={{ color: isLightHex(swatch.hex) ? '#111827' : '#FFFFFF' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Standard Colors: 10 solid colors */}
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
          {t('colorPicker.standardColors')}
        </div>
        <div className="grid grid-cols-10 gap-1">
          {MS_WORD_STANDARD_COLORS.map((swatch) => {
            const isActive = normalizedActive === swatch.hex.toUpperCase() && !isResetActive;
            const swatchLabel = pick(swatch.label, swatch.labelEn);
            return (
              <button
                key={swatch.hex}
                type="button"
                title={`${swatchLabel} (${swatch.hex})`}
                aria-label={t('colorPicker.swatchAria', { label: swatchLabel, hex: swatch.hex })}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitColor(swatch.hex, false)}
                className={`relative w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 hover:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--m3-primary)] flex items-center justify-center ${
                  isActive
                    ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 ring-offset-[var(--m3-surface)] border-black/40 z-10'
                    : 'border-[var(--m3-on-surface)]/25'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {isActive && (
                  <Check
                    className="w-3 h-3 stroke-[3]"
                    style={{ color: isLightHex(swatch.hex) ? '#111827' : '#FFFFFF' }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Colors (persisted in localStorage) */}
      {recentColors.length > 0 && (
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] mb-1.5">
            {t('colorPicker.recentColors')}
          </div>
          <div className="grid grid-cols-10 gap-1">
            {recentColors.map((hex) => {
              const isActive = normalizedActive === hex.toUpperCase() && !isResetActive;
              return (
                <button
                  key={hex}
                  type="button"
                  title={hex}
                  aria-label={t('colorPicker.swatchAria', { label: hex, hex })}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => commitColor(hex, true)}
                  className={`relative w-full aspect-square rounded-[3px] border cursor-pointer transition-transform hover:scale-115 hover:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--m3-primary)] flex items-center justify-center ${
                    isActive
                      ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1 ring-offset-[var(--m3-surface)] border-black/40 z-10'
                      : 'border-[var(--m3-on-surface)]/25'
                  }`}
                  style={{ backgroundColor: hex }}
                >
                  {isActive && (
                    <Check
                      className="w-3 h-3 stroke-[3]"
                      style={{ color: isLightHex(hex) ? '#111827' : '#FFFFFF' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* More Colors... (Color Wheel + HEX + RGB/Opacity Sliders) */}
      <div className="pt-2 border-t border-[var(--m3-outline-variant)]">
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
          className="m3-tactile w-full h-8 px-2.5 rounded-lg bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] border border-[var(--m3-outline-variant)] flex items-center justify-between text-xs font-semibold cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2">
            <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
            <span>{moreOpen ? t('colorPicker.hideMoreColors') : t('colorPicker.moreColors')}</span>
          </span>
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
        </button>

        {moreOpen && (
          <div className="mt-2.5 p-2.5 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] space-y-2.5">
            <div className="flex items-center gap-2">
              <label className="relative w-9 h-8 rounded-lg border border-[var(--m3-outline-variant)] overflow-hidden cursor-pointer shrink-0 shadow-xs">
                <input
                  type="color"
                  aria-label={t('colorPicker.customWheelAria')}
                  value={customHex}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setCustomHex(next);
                    setHexInput(next);
                  }}
                  className="absolute -inset-2 w-14 h-14 cursor-pointer border-0 bg-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ backgroundColor: livePreviewCss }}
                />
              </label>

              <div className="flex-1 min-w-0 flex items-center gap-1">
                <span className="text-[10px] font-bold text-[var(--m3-on-surface-variant)] shrink-0">
                  {t('colorPicker.hexLabel')}
                </span>
                <input
                  type="text"
                  aria-label={t('colorPicker.hexAria')}
                  value={hexInput}
                  maxLength={7}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase();
                    setHexInput(next);
                    const valid = normalizePickerHex(next);
                    if (valid) setCustomHex(valid);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCustom();
                    }
                  }}
                  placeholder="#0B57D0"
                  className="w-full min-w-0 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2 font-mono text-[11px] font-semibold text-[var(--m3-on-surface)]"
                />
              </div>
            </div>

            {/* RGB Sliders */}
            <div className="space-y-1.5">
              {(
                [
                  { label: 'R', val: curR, accent: '#DC2626', update: (v: number) => rgbToHex(v, curG, curB) },
                  { label: 'G', val: curG, accent: '#16A34A', update: (v: number) => rgbToHex(curR, v, curB) },
                  { label: 'B', val: curB, accent: '#2563EB', update: (v: number) => rgbToHex(curR, curG, v) },
                ] as const
              ).map((ch) => (
                <label key={ch.label} className="flex items-center gap-2 text-[10.5px] font-mono">
                  <span className="w-3 font-bold text-[var(--m3-on-surface-variant)]">{ch.label}</span>
                  <input
                    type="range"
                    min={0}
                    max={255}
                    value={ch.val}
                    aria-label={`${ch.label} channel`}
                    onChange={(e) => {
                      const nextHex = ch.update(Number(e.target.value));
                      setCustomHex(nextHex);
                      setHexInput(nextHex);
                    }}
                    style={{ accentColor: ch.accent }}
                    className="flex-1 h-1.5 cursor-pointer"
                  />
                  <span className="w-7 text-right text-[var(--m3-on-surface)]">{ch.val}</span>
                </label>
              ))}

              {allowOpacity && (
                <label className="flex items-center gap-2 text-[10.5px]">
                  <span className="text-[var(--m3-on-surface-variant)] font-semibold shrink-0">
                    {t('colorPicker.opacityLabel')}
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    step={5}
                    value={opacityPct}
                    aria-label={t('colorPicker.opacityLabel')}
                    onChange={(e) => setOpacityPct(Number(e.target.value))}
                    style={{ accentColor: 'var(--m3-primary)' }}
                    className="flex-1 h-1.5 cursor-pointer"
                  />
                  <span className="w-8 text-right font-mono text-[var(--m3-on-surface)]">{opacityPct}%</span>
                </label>
              )}
            </div>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleApplyCustom}
              className="m3-tactile w-full h-8 rounded-lg bg-[var(--m3-primary)] hover:bg-[var(--m3-primary-hover)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer transition-colors"
            >
              {t('colorPicker.apply')}
            </button>
          </div>
        )}
      </div>
    </PortalDropdown>
  );
};

export interface ColorPickerTriggerProps {
  value: string;
  onSelectColor: (color: string) => void;
  resetMode?: 'automatic' | 'no-color';
  resetValue?: string;
  resetLabel?: string;
  allowOpacity?: boolean;
  placement?: PortalDropdownPlacement;
  zIndexClass?: string;
  title?: string;
  ariaLabel: string;
  label?: string;
  icon?: React.ReactNode;
  className?: string;
  preserveSelection?: boolean;
}

export const ColorPickerTrigger: React.FC<ColorPickerTriggerProps> = ({
  value,
  onSelectColor,
  resetMode = 'no-color',
  resetValue,
  resetLabel,
  allowOpacity = false,
  placement = 'bottom-left',
  zIndexClass = 'z-50',
  title,
  ariaLabel,
  label,
  icon,
  className = '',
  preserveSelection = false,
}) => {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const isTransparent = !value || value === 'transparent' || value === 'none';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        title={title || ariaLabel}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onMouseDown={preserveSelection ? (e) => e.preventDefault() : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={`m3-tactile inline-flex items-center gap-1.5 px-2 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-surface-container)] text-xs font-semibold text-[var(--m3-on-surface)] cursor-pointer transition-colors ${
          open ? 'ring-2 ring-[var(--m3-primary)]/40 border-[var(--m3-primary)]' : ''
        } ${className}`}
      >
        {icon}
        <span
          className="relative w-4 h-4 rounded-[4px] border border-[var(--m3-on-surface)]/25 shrink-0 overflow-hidden"
          style={{ backgroundColor: isTransparent ? '#FFFFFF' : value }}
        >
          {isTransparent && (
            <span
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(135deg, transparent 44%, #DC2626 45%, #DC2626 55%, transparent 56%)',
              }}
            />
          )}
        </span>
        {label && <span className="truncate">{label}</span>}
        <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
      </button>

      <ColorPickerPopover
        open={open}
        anchorEl={btnRef.current}
        onClose={() => setOpen(false)}
        value={value}
        onSelectColor={onSelectColor}
        resetMode={resetMode}
        resetValue={resetValue}
        resetLabel={resetLabel}
        allowOpacity={allowOpacity}
        placement={placement}
        zIndexClass={zIndexClass}
        ariaLabel={ariaLabel}
        title={title}
      />
    </>
  );
};
