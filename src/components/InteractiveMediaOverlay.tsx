import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCw, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { PX_PER_CM } from '../utils/ooxmlUnits';
import { PortalDropdown } from './PortalDropdown';

export type MediaWrapMode = 'inline' | 'square' | 'tight' | 'top-bottom' | 'behind' | 'in-front';
export type PictureStyleId = 'none' | 'sharp' | 'rounded' | 'circle' | 'soft-shadow' | 'polaroid' | 'double-border';
export type MediaBorderStyle = 'none' | 'solid' | 'dashed' | 'dotted' | 'double';
export type MediaColorTone = 'none' | 'grayscale' | 'sepia';

export interface MediaGeometryPatch {
  wrapMode?: MediaWrapMode;
  widthPx?: number;
  heightPx?: number;
  xPx?: number;
  yPx?: number;
  rotation?: number;
  zIndex?: number;
  picStyle?: PictureStyleId;
  crop?: { top: number; right: number; bottom: number; left: number };
  altText?: string;
  opacity?: number;
  brightness?: number;
  contrast?: number;
  saturation?: number;
  blurPx?: number;
  colorTone?: MediaColorTone;
  flipH?: boolean;
  flipV?: boolean;
  tiltX?: number;
  tiltY?: number;
  borderColor?: string;
  borderWidthPx?: number;
  borderStyle?: MediaBorderStyle;
  borderRadiusPx?: number;
  shadow?: boolean;
  shadowBlur?: number;
  shadowDist?: number;
  shadowAngle?: number;
  shadowOpacity?: number;
  shadowColor?: string;
  reflection?: boolean;
  reflectionIntensity?: number;
  glow?: boolean;
  glowSize?: number;
  glowOpacity?: number;
  glowColor?: string;
  softEdgesPx?: number;
  floatSide?: 'left' | 'right';
}

export const WRAP_MODE_OPTIONS: Array<{
  id: MediaWrapMode;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  iconSvg: string;
}> = [
  {
    id: 'inline',
    label: 'In Line with Text',
    labelEn: 'In Line with Text',
    desc: 'Sebaris mengikuti aliran teks',
    descEn: 'Flows inline with surrounding text',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M3 9h5M16 9h5M3 13h5M16 13h5M3 19h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="9" y="8" width="6" height="6" rx="1" fill="#0B57D0"/></svg>',
  },
  {
    id: 'square',
    label: 'Square (Persegi)',
    labelEn: 'Square',
    desc: 'Mengambang kiri/kanan, teks mengalir di samping',
    descEn: 'Floats left/right, text wraps beside',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M13 9h8M13 13h8M3 18h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="3" y="8" width="8" height="7" rx="1" fill="#0B57D0"/></svg>',
  },
  {
    id: 'tight',
    label: 'Tight (Rapat)',
    labelEn: 'Tight',
    desc: 'Teks mengalir rapat mengikuti tepi objek',
    descEn: 'Text wraps tightly around object edges',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M12 9h9M13 12h8M12 15h9M3 19h18" stroke="currentColor" stroke-width="1.6" fill="none"/><circle cx="7" cy="12" r="4" fill="#0B57D0"/></svg>',
  },
  {
    id: 'top-bottom',
    label: 'Top and Bottom',
    labelEn: 'Top and Bottom',
    desc: 'Teks hanya di atas dan bawah objek',
    descEn: 'Text appears only above and below object',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M3 19h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="6" y="8" width="12" height="8" rx="1.5" fill="#0B57D0"/></svg>',
  },
  {
    id: 'behind',
    label: 'Behind Text',
    labelEn: 'Behind Text',
    desc: 'Di belakang teks (stempel, TTD, latar)',
    descEn: 'Placed behind text (stamp, signature, backdrop)',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><rect x="6" y="6" width="12" height="12" rx="2" fill="#93C5FD"/><path d="M3 8h18M3 12h18M3 16h18" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>',
  },
  {
    id: 'in-front',
    label: 'In Front of Text',
    labelEn: 'In Front of Text',
    desc: 'Bebas digeser ke posisi (X, Y) di atas teks',
    descEn: 'Freely positioned (X, Y) above text',
    iconSvg: '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 6h18M3 18h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="5" y="7" width="14" height="10" rx="2" fill="#0B57D0" stroke="#FFFFFF" stroke-width="1.2"/></svg>',
  },
];

export const PICTURE_STYLE_OPTIONS: Array<{
  id: PictureStyleId;
  label: string;
  labelEn: string;
  previewClass: string;
}> = [
  { id: 'none', label: 'Asli', labelEn: 'Original', previewClass: 'border border-slate-300' },
  { id: 'sharp', label: 'Bingkai Tajam', labelEn: 'Sharp Frame', previewClass: 'border-2 border-slate-900 rounded-none' },
  { id: 'rounded', label: 'Sudut Membulat', labelEn: 'Rounded Corners', previewClass: 'rounded-xl border border-slate-300' },
  { id: 'circle', label: 'Lingkaran / Oval', labelEn: 'Circle / Oval', previewClass: 'rounded-full border border-slate-300' },
  { id: 'soft-shadow', label: 'Bayangan Lembut', labelEn: 'Soft Shadow', previewClass: 'rounded-lg shadow-md border border-slate-200' },
  { id: 'polaroid', label: 'Bingkai Polaroid', labelEn: 'Polaroid Frame', previewClass: 'border-4 border-b-8 border-white shadow-md bg-white' },
  { id: 'double-border', label: 'Garis Ganda', labelEn: 'Double Border', previewClass: 'border-4 border-double border-slate-800' },
];

export function pxToCm(px: number): number {
  return Math.round((px / PX_PER_CM) * 100) / 100;
}

export function cmToPx(cm: number): number {
  return Math.round(cm * PX_PER_CM);
}

/**
 * Computes the effective CSS zoom/transform scale of a container element
 * (e.g. 0.7 when the A4 paper is zoomed to 70%, 1.5 at 150%) so overlay coordinates
 * and Pointer Events deltas stay 1:1 with the cursor at every zoom level.
 */
export function getContainerScale(containerEl: HTMLElement | null): number {
  if (!containerEl) return 1;
  const rect = containerEl.getBoundingClientRect();
  if (containerEl.offsetWidth > 0 && rect.width > 0) {
    const scale = rect.width / containerEl.offsetWidth;
    if (Number.isFinite(scale) && scale > 0.1) return scale;
  }
  return 1;
}

function hexToRgba(hex: string, opacityPct: number): string {
  const clean = (hex || '#0F172A').trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.length === 6
        ? clean
        : '0F172A';
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const a = Math.max(0, Math.min(1, opacityPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export function getMediaElement(rawEl: HTMLElement | null): HTMLElement | null {
  if (!rawEl) return null;
  const mediaSelector =
    'figure.academic-figure, figure.academic-shape, figure.academic-smartart, figure.academic-chart, figure.academic-drawing-canvas, figure.academic-esignature, aside.academic-textbox';
  if (rawEl.matches(mediaSelector)) {
    return rawEl;
  }
  const fig = rawEl.closest(mediaSelector) as HTMLElement | null;
  if (fig) return fig;
  if (rawEl.tagName === 'IMG') return rawEl;
  return null;
}

export function readMediaState(el: HTMLElement) {
  const img = el.tagName === 'IMG' ? (el as HTMLImageElement) : (el.querySelector('img') as HTMLImageElement | null);
  const hostFrame = (el.closest('.a4-editor-frame') as HTMLElement | null) || el.parentElement;
  const scale = getContainerScale(hostFrame);
  const rect = el.getBoundingClientRect();
  const logicalW = el.offsetWidth > 0 ? el.offsetWidth : Math.round(rect.width / scale);
  const logicalH = el.offsetHeight > 0 ? el.offsetHeight : Math.round(rect.height / scale);

  const wrapMode =
    ((el.getAttribute('data-wrap') || el.getAttribute('data-wrap-mode')) as MediaWrapMode) || 'inline';
  const rotation = Number(el.getAttribute('data-rotation') || 0);
  const xPx = Number(el.getAttribute('data-x') || el.getAttribute('data-pos-x') || 0);
  const yPx = Number(el.getAttribute('data-y') || el.getAttribute('data-pos-y') || 0);
  const zIndex = Number(el.getAttribute('data-z') || (wrapMode === 'behind' ? 1 : wrapMode === 'in-front' ? 20 : 5));
  const picStyle = (el.getAttribute('data-pic-style') as PictureStyleId) || 'none';
  const cropParts = (el.getAttribute('data-crop') || '0,0,0,0').split(',').map((n) => Number(n) || 0);
  const crop = {
    top: cropParts[0] || 0,
    right: cropParts[1] || 0,
    bottom: cropParts[2] || 0,
    left: cropParts[3] || 0,
  };
  const altText = el.getAttribute('data-alt') || img?.getAttribute('alt') || '';
  const opacity = Number(el.getAttribute('data-opacity') || 100);
  const brightness = Number(el.getAttribute('data-brightness') || 100);
  const contrast = Number(el.getAttribute('data-contrast') || 100);
  const saturation = Number(el.getAttribute('data-saturation') || 100);
  const blurPx = Number(el.getAttribute('data-blur') || 0);
  const colorTone = ((el.getAttribute('data-color-tone') as MediaColorTone) || 'none');
  const flipH = el.getAttribute('data-flip-h') === '1';
  const flipV = el.getAttribute('data-flip-v') === '1';
  const tiltX = Number(el.getAttribute('data-tilt-x') || 0);
  const tiltY = Number(el.getAttribute('data-tilt-y') || 0);
  const floatSide = (el.getAttribute('data-float-side') as 'left' | 'right') || 'left';

  const borderStyle = ((el.getAttribute('data-border-style') as MediaBorderStyle) || 'none');
  const borderWidthPx = Number(el.getAttribute('data-border-width') || 2);
  const borderColor = el.getAttribute('data-border-color') || '#0F172A';
  const borderRadiusPx = Number(el.getAttribute('data-border-radius') || 0);

  const shadow = el.getAttribute('data-shadow') === '1';
  const shadowBlur = Number(el.getAttribute('data-shadow-blur') || 18);
  const shadowDist = Number(el.getAttribute('data-shadow-dist') || 8);
  const shadowAngle = Number(el.getAttribute('data-shadow-angle') || 90);
  const shadowOpacity = Number(el.getAttribute('data-shadow-opacity') || 24);
  const shadowColor = el.getAttribute('data-shadow-color') || '#0F172A';

  const reflection = el.getAttribute('data-reflection') === '1';
  const reflectionIntensity = Number(el.getAttribute('data-reflection-intensity') || 35);

  const glow = el.getAttribute('data-glow') === '1';
  const glowSize = Number(el.getAttribute('data-glow-size') || 12);
  const glowOpacity = Number(el.getAttribute('data-glow-opacity') || 55);
  const glowColor = el.getAttribute('data-glow-color') || '#0B57D0';

  const softEdgesPx = Number(el.getAttribute('data-soft-edges') || 0);

  return {
    img,
    widthPx: Math.max(36, Math.round(logicalW)),
    heightPx: Math.max(24, Math.round(logicalH)),
    naturalWidth: img?.naturalWidth || Math.max(36, Math.round(logicalW)),
    naturalHeight: img?.naturalHeight || Math.max(24, Math.round(logicalH)),
    wrapMode,
    rotation,
    xPx,
    yPx,
    zIndex,
    picStyle,
    crop,
    altText,
    opacity,
    brightness,
    contrast,
    saturation,
    blurPx,
    colorTone,
    flipH,
    flipV,
    tiltX,
    tiltY,
    floatSide,
    borderStyle,
    borderWidthPx,
    borderColor,
    borderRadiusPx,
    shadow,
    shadowBlur,
    shadowDist,
    shadowAngle,
    shadowOpacity,
    shadowColor,
    reflection,
    reflectionIntensity,
    glow,
    glowSize,
    glowOpacity,
    glowColor,
    softEdgesPx,
  };
}

export function applyMediaGeometry(el: HTMLElement, patch: MediaGeometryPatch) {
  const curr = readMediaState(el);
  const nextWrap = patch.wrapMode ?? curr.wrapMode;
  const nextRot = patch.rotation !== undefined ? Math.round(patch.rotation) : curr.rotation;
  const nextX = patch.xPx !== undefined ? Math.round(patch.xPx) : curr.xPx;
  const nextY = patch.yPx !== undefined ? Math.round(patch.yPx) : curr.yPx;
  const nextZ =
    patch.zIndex !== undefined
      ? patch.zIndex
      : patch.wrapMode === 'behind'
        ? 1
        : patch.wrapMode === 'in-front'
          ? 20
          : curr.zIndex;
  const nextStyle = patch.picStyle ?? curr.picStyle;
  const nextCrop = patch.crop ?? curr.crop;
  const nextOpacity = patch.opacity !== undefined ? patch.opacity : curr.opacity;
  const nextBrightness = patch.brightness !== undefined ? patch.brightness : curr.brightness;
  const nextContrast = patch.contrast !== undefined ? patch.contrast : curr.contrast;
  const nextSaturation = patch.saturation !== undefined ? patch.saturation : curr.saturation;
  const nextBlur = patch.blurPx !== undefined ? patch.blurPx : curr.blurPx;
  const nextTone = patch.colorTone ?? curr.colorTone;
  const nextFlipH = patch.flipH !== undefined ? patch.flipH : curr.flipH;
  const nextFlipV = patch.flipV !== undefined ? patch.flipV : curr.flipV;
  const nextTiltX = patch.tiltX !== undefined ? Math.round(patch.tiltX) : curr.tiltX;
  const nextTiltY = patch.tiltY !== undefined ? Math.round(patch.tiltY) : curr.tiltY;
  const nextFloat = patch.floatSide ?? curr.floatSide;

  const nextBorderStyle = patch.borderStyle ?? curr.borderStyle;
  const nextBorderWidth = patch.borderWidthPx !== undefined ? patch.borderWidthPx : curr.borderWidthPx;
  const nextBorderColor = patch.borderColor ?? curr.borderColor;
  const nextBorderRadius = patch.borderRadiusPx !== undefined ? patch.borderRadiusPx : curr.borderRadiusPx;

  const nextShadow = patch.shadow !== undefined ? patch.shadow : curr.shadow;
  const nextShadowBlur = patch.shadowBlur !== undefined ? patch.shadowBlur : curr.shadowBlur;
  const nextShadowDist = patch.shadowDist !== undefined ? patch.shadowDist : curr.shadowDist;
  const nextShadowAngle = patch.shadowAngle !== undefined ? patch.shadowAngle : curr.shadowAngle;
  const nextShadowOpacity = patch.shadowOpacity !== undefined ? patch.shadowOpacity : curr.shadowOpacity;
  const nextShadowColor = patch.shadowColor ?? curr.shadowColor;

  const nextReflection = patch.reflection !== undefined ? patch.reflection : curr.reflection;
  const nextReflectionIntensity =
    patch.reflectionIntensity !== undefined ? patch.reflectionIntensity : curr.reflectionIntensity;

  const nextGlow = patch.glow !== undefined ? patch.glow : curr.glow;
  const nextGlowSize = patch.glowSize !== undefined ? patch.glowSize : curr.glowSize;
  const nextGlowOpacity = patch.glowOpacity !== undefined ? patch.glowOpacity : curr.glowOpacity;
  const nextGlowColor = patch.glowColor ?? curr.glowColor;

  const nextSoftEdges = patch.softEdgesPx !== undefined ? patch.softEdgesPx : curr.softEdgesPx;

  // Prevent browser native ghost-image dragging so Pointer Events free drag works seamlessly
  el.setAttribute('draggable', 'false');
  if (curr.img) curr.img.setAttribute('draggable', 'false');

  el.setAttribute('data-wrap', nextWrap);
  el.setAttribute('data-wrap-mode', nextWrap);
  el.setAttribute('data-behind-doc', nextWrap === 'behind' ? '1' : '0');
  el.setAttribute('data-rotation', String(nextRot));
  el.setAttribute('data-x', String(nextX));
  el.setAttribute('data-y', String(nextY));
  el.setAttribute('data-pos-x', String(nextX));
  el.setAttribute('data-pos-y', String(nextY));
  el.setAttribute('data-z', String(nextZ));
  el.setAttribute('data-pic-style', nextStyle);
  el.setAttribute('data-crop', `${nextCrop.top},${nextCrop.right},${nextCrop.bottom},${nextCrop.left}`);
  el.setAttribute('data-opacity', String(nextOpacity));
  el.setAttribute('data-brightness', String(nextBrightness));
  el.setAttribute('data-contrast', String(nextContrast));
  el.setAttribute('data-saturation', String(nextSaturation));
  el.setAttribute('data-blur', String(nextBlur));
  el.setAttribute('data-color-tone', nextTone);
  el.setAttribute('data-flip-h', nextFlipH ? '1' : '0');
  el.setAttribute('data-flip-v', nextFlipV ? '1' : '0');
  el.setAttribute('data-tilt-x', String(nextTiltX));
  el.setAttribute('data-tilt-y', String(nextTiltY));
  el.setAttribute('data-float-side', nextFloat);

  el.setAttribute('data-border-style', nextBorderStyle);
  el.setAttribute('data-border-width', String(nextBorderWidth));
  el.setAttribute('data-border-color', nextBorderColor);
  el.setAttribute('data-border-radius', String(nextBorderRadius));

  el.setAttribute('data-shadow', nextShadow ? '1' : '0');
  el.setAttribute('data-shadow-blur', String(nextShadowBlur));
  el.setAttribute('data-shadow-dist', String(nextShadowDist));
  el.setAttribute('data-shadow-angle', String(nextShadowAngle));
  el.setAttribute('data-shadow-opacity', String(nextShadowOpacity));
  el.setAttribute('data-shadow-color', nextShadowColor);

  el.setAttribute('data-reflection', nextReflection ? '1' : '0');
  el.setAttribute('data-reflection-intensity', String(nextReflectionIntensity));

  el.setAttribute('data-glow', nextGlow ? '1' : '0');
  el.setAttribute('data-glow-size', String(nextGlowSize));
  el.setAttribute('data-glow-opacity', String(nextGlowOpacity));
  el.setAttribute('data-glow-color', nextGlowColor);

  el.setAttribute('data-soft-edges', String(nextSoftEdges));

  if (patch.xPx !== undefined) el.removeAttribute('data-pos-x-emu');
  if (patch.yPx !== undefined) el.removeAttribute('data-pos-y-emu');
  if (patch.wrapMode !== undefined || patch.floatSide !== undefined) {
    if (nextWrap === 'square' || nextWrap === 'tight') {
      el.setAttribute('data-align', nextFloat);
      el.removeAttribute('data-pos-x-emu');
      el.removeAttribute('data-pos-y-emu');
    } else if (nextWrap === 'top-bottom') {
      el.setAttribute('data-align', 'center');
      el.removeAttribute('data-pos-x-emu');
      el.removeAttribute('data-pos-y-emu');
    } else if (nextWrap === 'in-front' || nextWrap === 'behind') {
      el.removeAttribute('data-align');
      el.removeAttribute('data-valign');
    } else {
      el.removeAttribute('data-align');
      el.removeAttribute('data-valign');
      el.removeAttribute('data-pos-x-emu');
      el.removeAttribute('data-pos-y-emu');
    }
  }

  if (patch.altText !== undefined) {
    el.setAttribute('data-alt', patch.altText);
    if (curr.img) curr.img.setAttribute('alt', patch.altText);
  }

  if (patch.widthPx !== undefined) {
    const w = Math.max(40, Math.round(patch.widthPx));
    el.style.width = `${w}px`;
    el.setAttribute('data-width-cm', String(pxToCm(w)));
    el.removeAttribute('data-width-emu');
    if (curr.img && curr.img !== el) {
      curr.img.style.width = '100%';
      curr.img.style.maxWidth = '100%';
    }
  }
  if (patch.heightPx !== undefined) {
    const h = Math.max(24, Math.round(patch.heightPx));
    if (curr.img && curr.img !== el) {
      curr.img.style.height = `${h}px`;
      curr.img.style.objectFit = 'contain';
    } else {
      el.style.height = `${h}px`;
    }
    el.setAttribute('data-height-cm', String(pxToCm(h)));
    el.removeAttribute('data-height-emu');
  }

  // Apply wrap positioning CSS
  el.style.position = '';
  el.style.left = '';
  el.style.top = '';
  el.style.float = '';
  el.style.clear = '';
  el.style.margin = '';
  el.style.zIndex = String(nextZ);

  if (nextWrap === 'in-front' || nextWrap === 'behind') {
    el.style.position = 'absolute';
    el.style.left = `${nextX}px`;
    el.style.top = `${nextY}px`;
    el.style.margin = '0';
    // Keep floating images strictly inside the paper layer (z-1..z-12), always below selection overlay (z-[15]) & rulers (z-20)
    el.style.zIndex = nextWrap === 'behind' ? '1' : String(Math.max(4, Math.min(12, nextZ)));
  } else if (nextWrap === 'square' || nextWrap === 'tight') {
    el.style.float = nextFloat;
    const topMargin = nextY > 0 ? `${nextY}px` : '4pt';
    const sidePad = nextX > 0 && nextFloat === 'left' ? `${nextX}px` : '0';
    el.style.margin =
      nextFloat === 'left' ? `${topMargin} 12pt 6pt ${sidePad}` : `${topMargin} ${sidePad} 6pt 12pt`;
    if (nextWrap === 'tight' && (nextStyle === 'circle' || nextBorderRadius >= 40)) {
      el.style.shapeOutside = 'circle(50%)';
    } else {
      el.style.shapeOutside = '';
    }
  } else if (nextWrap === 'top-bottom') {
    el.style.clear = 'both';
    el.style.display = 'block';
    el.style.margin = '12pt auto';
  } else {
    el.style.display = 'block';
    el.style.margin = '8pt auto';
  }

  // Apply transforms (3D tilt + rotation + flips)
  const transforms: string[] = [];
  if (nextTiltX !== 0 || nextTiltY !== 0) {
    transforms.push('perspective(700px)');
    if (nextTiltX !== 0) transforms.push(`rotateX(${nextTiltX}deg)`);
    if (nextTiltY !== 0) transforms.push(`rotateY(${nextTiltY}deg)`);
  }
  if (nextRot !== 0) transforms.push(`rotate(${nextRot}deg)`);
  if (nextFlipH) transforms.push('scaleX(-1)');
  if (nextFlipV) transforms.push('scaleY(-1)');
  el.style.transform = transforms.length > 0 ? transforms.join(' ') : '';

  // Apply visual styling to inner <img> or element
  const visualTarget = curr.img || el;
  visualTarget.style.opacity = nextOpacity < 100 ? String(nextOpacity / 100) : '';

  const filters: string[] = [];
  if (nextBrightness !== 100) filters.push(`brightness(${nextBrightness}%)`);
  if (nextContrast !== 100) filters.push(`contrast(${nextContrast}%)`);
  if (nextSaturation !== 100) filters.push(`saturate(${nextSaturation}%)`);
  if (nextBlur > 0) filters.push(`blur(${nextBlur}px)`);
  if (nextTone === 'grayscale') filters.push('grayscale(100%)');
  else if (nextTone === 'sepia') filters.push('sepia(100%)');
  visualTarget.style.filter = filters.length > 0 ? filters.join(' ') : '';

  // Crop clip-path
  if (nextCrop.top || nextCrop.right || nextCrop.bottom || nextCrop.left) {
    visualTarget.style.clipPath = `inset(${nextCrop.top}% ${nextCrop.right}% ${nextCrop.bottom}% ${nextCrop.left}%)`;
  } else {
    visualTarget.style.clipPath = '';
  }

  // Soft edges feathering via CSS mask-image
  if (nextSoftEdges > 0) {
    const pct = Math.min(45, Math.max(4, Math.round(nextSoftEdges * 1.4)));
    const mask = `radial-gradient(ellipse at center, black ${100 - pct * 1.5}%, transparent 100%)`;
    visualTarget.style.maskImage = mask;
    visualTarget.style.webkitMaskImage = mask;
  } else {
    visualTarget.style.maskImage = '';
    visualTarget.style.webkitMaskImage = '';
  }

  // Reflection (CSS box-reflect)
  const targetStyleAny = visualTarget.style as unknown as Record<string, string>;
  if (nextReflection) {
    const alpha = Math.max(0.1, Math.min(0.85, nextReflectionIntensity / 100)).toFixed(2);
    targetStyleAny.webkitBoxReflect = `below 2px linear-gradient(transparent 35%, rgba(0, 0, 0, ${alpha}))`;
  } else {
    targetStyleAny.webkitBoxReflect = '';
  }

  // Picture styles base
  visualTarget.style.borderRadius = '';
  visualTarget.style.padding = '';
  visualTarget.style.backgroundColor = '';
  visualTarget.style.border = '';

  const boxShadows: string[] = [];

  if (nextStyle === 'sharp') {
    visualTarget.style.border = '2px solid #0F172A';
  } else if (nextStyle === 'rounded') {
    visualTarget.style.borderRadius = '14px';
    visualTarget.style.border = '1px solid #CBD5E1';
  } else if (nextStyle === 'circle') {
    visualTarget.style.borderRadius = '9999px';
    visualTarget.style.border = '1.5px solid #94A3B8';
  } else if (nextStyle === 'soft-shadow') {
    visualTarget.style.borderRadius = '10px';
    boxShadows.push('0 10px 24px rgba(15, 23, 42, 0.18)');
  } else if (nextStyle === 'polaroid') {
    visualTarget.style.padding = '8px 8px 24px 8px';
    visualTarget.style.backgroundColor = '#FFFFFF';
    visualTarget.style.border = '1px solid #E2E8F0';
    boxShadows.push('0 6px 18px rgba(15, 23, 42, 0.14)');
  } else if (nextStyle === 'double-border') {
    visualTarget.style.border = '4px double #0F172A';
    visualTarget.style.padding = '2px';
  }

  // Custom Border & Radius overrides from Format Picture Sidebar
  if (nextBorderStyle !== 'none' && nextBorderWidth > 0) {
    visualTarget.style.border = `${nextBorderWidth}px ${nextBorderStyle} ${nextBorderColor}`;
  } else if (patch.borderStyle === 'none') {
    visualTarget.style.border = 'none';
  }
  if (nextBorderRadius > 0) {
    visualTarget.style.borderRadius = `${nextBorderRadius}px`;
  }

  // Custom Shadow & Glow effects
  if (nextShadow) {
    const rad = (nextShadowAngle * Math.PI) / 180;
    const ox = Math.round(Math.cos(rad) * nextShadowDist);
    const oy = Math.round(Math.sin(rad) * nextShadowDist);
    boxShadows.push(`${ox}px ${oy}px ${nextShadowBlur}px ${hexToRgba(nextShadowColor, nextShadowOpacity)}`);
  }
  if (nextGlow && nextGlowSize > 0) {
    boxShadows.push(`0 0 ${nextGlowSize}px ${Math.max(1, Math.round(nextGlowSize / 3))}px ${hexToRgba(nextGlowColor, nextGlowOpacity)}`);
  }
  visualTarget.style.boxShadow = boxShadows.length > 0 ? boxShadows.join(', ') : '';
}

export function resetMediaFormatting(el: HTMLElement) {
  applyMediaGeometry(el, {
    picStyle: 'none',
    borderStyle: 'none',
    borderWidthPx: 2,
    borderColor: '#0F172A',
    borderRadiusPx: 0,
    shadow: false,
    shadowBlur: 18,
    shadowDist: 8,
    shadowAngle: 90,
    shadowOpacity: 24,
    shadowColor: '#0F172A',
    reflection: false,
    reflectionIntensity: 35,
    glow: false,
    glowSize: 12,
    glowOpacity: 55,
    glowColor: '#0B57D0',
    softEdgesPx: 0,
    rotation: 0,
    flipH: false,
    flipV: false,
    tiltX: 0,
    tiltY: 0,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blurPx: 0,
    opacity: 100,
    colorTone: 'none',
    crop: { top: 0, right: 0, bottom: 0, left: 0 },
  });
}

/**
 * Switch Wrap Mode while preserving the element's visual position inside the editor frame
 * when entering free-float (`in-front` / `behind`) so it never jumps to (0, 0).
 */
export function switchMediaWrapMode(
  el: HTMLElement,
  nextWrap: MediaWrapMode,
  floatSide?: 'left' | 'right'
): void {
  const curr = readMediaState(el);
  const enteringFree =
    (nextWrap === 'in-front' || nextWrap === 'behind') &&
    curr.wrapMode !== 'in-front' &&
    curr.wrapMode !== 'behind';
  let nextX = curr.xPx;
  let nextY = curr.yPx;
  if (enteringFree) {
    const frame =
      (el.closest('.a4-editor-frame') as HTMLElement | null) ||
      (el.offsetParent as HTMLElement | null);
    if (frame) {
      const scale = getContainerScale(frame);
      const fRect = frame.getBoundingClientRect();
      const tRect = el.getBoundingClientRect();
      nextX = Math.max(0, Math.round((tRect.left - fRect.left) / scale));
      nextY = Math.max(0, Math.round((tRect.top - fRect.top) / scale));
    }
  } else if (nextWrap !== 'in-front' && nextWrap !== 'behind') {
    nextX = 0;
    nextY = 0;
  }
  applyMediaGeometry(el, {
    wrapMode: nextWrap,
    ...(floatSide ? { floatSide } : {}),
    xPx: nextX,
    yPx: nextY,
  });
}

interface InteractiveMediaOverlayProps {
  targetEl: HTMLElement | null;
  containerEl: HTMLElement | null;
  cropMode: boolean;
  onSetCropMode: (v: boolean) => void;
  onOpenFormatPicture?: (el: HTMLElement) => void;
  onCommitChange: () => void;
  onDeselect: () => void;
}

export const InteractiveMediaOverlay: React.FC<InteractiveMediaOverlayProps> = ({
  targetEl,
  containerEl,
  cropMode,
  onSetCropMode,
  onOpenFormatPicture,
  onCommitChange,
  onDeselect,
}) => {
  const { t, pick } = useI18n();
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number; rotation: number } | null>(null);
  const [layoutMenuOpen, setLayoutMenuOpen] = useState(false);
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const [liveHud, setLiveHud] = useState<string>('');
  const [snapGuideX, setSnapGuideX] = useState<number | null>(null);
  const layoutBtnRef = useRef<HTMLButtonElement | null>(null);
  const styleBtnRef = useRef<HTMLButtonElement | null>(null);
  const [draftCrop, setDraftCrop] = useState<{ top: number; right: number; bottom: number; left: number }>({
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  });

  const syncBox = useCallback(() => {
    if (!targetEl || !containerEl || !containerEl.contains(targetEl)) {
      setBox(null);
      return;
    }
    const scale = getContainerScale(containerEl);
    const cRect = containerEl.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    const state = readMediaState(targetEl);
    setBox({
      left: (tRect.left - cRect.left) / scale,
      top: (tRect.top - cRect.top) / scale,
      width: tRect.width / scale,
      height: tRect.height / scale,
      rotation: state.rotation,
    });
    setDraftCrop(state.crop);
  }, [targetEl, containerEl]);

  useEffect(() => {
    syncBox();
    setLayoutMenuOpen(false);
    setStyleMenuOpen(false);
  }, [targetEl, syncBox]);

  // Keep overlay box glued 100% to target across zoom changes, scroll, window resize, and Format Picture edits
  useEffect(() => {
    if (!targetEl || !containerEl) return;
    const onSync = () => syncBox();
    window.addEventListener('resize', onSync);
    window.addEventListener('scroll', onSync, true);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(onSync);
      ro.observe(containerEl);
      ro.observe(targetEl);
    }
    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => {
        if (!targetEl.isConnected || !containerEl.contains(targetEl)) {
          setBox(null);
          onDeselect();
          return;
        }
        onSync();
      });
      mo.observe(targetEl, {
        attributes: true,
        attributeFilter: ['style', 'class', 'data-wrap', 'data-rotation', 'data-pos-x', 'data-pos-y', 'data-crop'],
      });
      if (targetEl.parentNode) {
        mo.observe(targetEl.parentNode, { childList: true });
      }
    }
    return () => {
      window.removeEventListener('resize', onSync);
      window.removeEventListener('scroll', onSync, true);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [targetEl, containerEl, syncBox]);

  useEffect(() => {
    if (!cropMode || !targetEl) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyMediaGeometry(targetEl, { crop: draftCrop });
        onCommitChange();
        onSetCropMode(false);
      } else if (e.key === 'Escape') {
        onSetCropMode(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cropMode, targetEl, draftCrop, onCommitChange, onSetCropMode]);

  const startResize = (handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w') => (e: React.PointerEvent) => {
    if (!targetEl || !containerEl) return;
    e.preventDefault();
    e.stopPropagation();
    const scale = getContainerScale(containerEl);
    const startX = e.clientX;
    const startY = e.clientY;
    const startRect = targetEl.getBoundingClientRect();
    const startW = startRect.width / scale;
    const startH = startRect.height / scale;
    const aspect = startW / Math.max(1, startH);
    const isCorner = handle.length === 2;
    const rot = readMediaState(targetEl).rotation;
    const maxW = Math.max(160, containerEl.offsetWidth || containerEl.getBoundingClientRect().width / scale);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / scale;
      const dy = (ev.clientY - startY) / scale;
      let nextW = startW;
      let nextH = startH;

      if (handle.includes('e')) nextW = startW + dx;
      if (handle.includes('w')) nextW = startW - dx;
      if (handle.includes('s')) nextH = startH + dy;
      if (handle.includes('n')) nextH = startH - dy;

      nextW = Math.max(48, Math.min(maxW, nextW));
      nextH = Math.max(28, Math.min(900, nextH));

      if (isCorner) {
        nextH = Math.round(nextW / aspect);
      }

      applyMediaGeometry(targetEl, {
        widthPx: nextW,
        heightPx: isCorner ? undefined : nextH,
      });
      setLiveHud(`${pxToCm(nextW)} cm × ${pxToCm(nextH)} cm | ${rot}°`);
      syncBox();
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLiveHud('');
      onCommitChange();
      syncBox();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startRotate = (e: React.PointerEvent) => {
    if (!targetEl || !containerEl) return;
    e.preventDefault();
    e.stopPropagation();
    const scale = getContainerScale(containerEl);
    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const logicalW = rect.width / scale;
    const logicalH = rect.height / scale;

    const onMove = (ev: PointerEvent) => {
      const rad = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      deg = ((deg % 360) + 360) % 360;
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      applyMediaGeometry(targetEl, { rotation: deg });
      setLiveHud(`${pxToCm(logicalW)} cm × ${pxToCm(logicalH)} cm | ${deg}°`);
      syncBox();
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLiveHud('');
      onCommitChange();
      syncBox();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const startMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!targetEl || !containerEl || cropMode) return;
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }

    const scale = getContainerScale(containerEl);
    const state = readMediaState(targetEl);
    const cRect = containerEl.getBoundingClientRect();
    const containerLogicalW = containerEl.offsetWidth > 0 ? containerEl.offsetWidth : cRect.width / scale;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const initX = state.wrapMode === 'in-front' || state.wrapMode === 'behind' ? state.xPx : (box?.left || 0);
    const initY = state.wrapMode === 'in-front' || state.wrapMode === 'behind' ? state.yPx : (box?.top || 0);
    const initSquareY = state.yPx;
    let lastSiblingSwapClientY = startClientY;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startClientX) / scale;
      const dy = (ev.clientY - startClientY) / scale;

      if (state.wrapMode === 'in-front' || state.wrapMode === 'behind') {
        const maxX = Math.max(0, containerLogicalW - state.widthPx);
        let nx = Math.max(0, Math.min(maxX, initX + dx));
        const ny = Math.max(0, initY + dy);
        const centerX = (containerLogicalW - state.widthPx) / 2;
        if (Math.abs(nx - centerX) < 10) {
          nx = centerX;
          setSnapGuideX(containerLogicalW / 2);
        } else if (nx < 8) {
          nx = 0;
          setSnapGuideX(0);
        } else {
          setSnapGuideX(null);
        }
        applyMediaGeometry(targetEl, { xPx: nx, yPx: ny });
        setLiveHud(`X: ${pxToCm(nx)} cm · Y: ${pxToCm(ny)} cm`);
        syncBox();
      } else if (state.wrapMode === 'square' || state.wrapMode === 'tight') {
        // Free drag for Square & Tight: choose left/right float side from cursor position + vertical movement across paragraphs & fine Y offset
        const relLogicalX = (ev.clientX - cRect.left) / scale;
        const side: 'left' | 'right' = relLogicalX > containerLogicalW / 2 ? 'right' : 'left';
        const stepDy = (ev.clientY - lastSiblingSwapClientY) / scale;
        if (Math.abs(stepDy) > 34) {
          const sibling = stepDy > 0 ? targetEl.nextElementSibling : targetEl.previousElementSibling;
          if (sibling && sibling.parentElement === targetEl.parentElement) {
            if (stepDy > 0) sibling.after(targetEl);
            else sibling.before(targetEl);
            lastSiblingSwapClientY = ev.clientY;
          }
        }
        const nextMarginY = Math.max(0, Math.min(120, Math.round(initSquareY + dy)));
        const nextOffsetX = Math.max(0, Math.min(Math.max(0, Math.round(containerLogicalW - state.widthPx - 24)), Math.round(Math.abs(dx) > 12 ? (side === 'left' ? Math.max(0, relLogicalX - state.widthPx / 2) : Math.max(0, containerLogicalW - relLogicalX - state.widthPx / 2)) : 0)));
        applyMediaGeometry(targetEl, {
          floatSide: side,
          xPx: nextOffsetX,
          yPx: nextMarginY,
        });
        setLiveHud(
          `${side === 'right' ? pick('Kanan', 'Right') : pick('Kiri', 'Left')} · X: ${pxToCm(nextOffsetX)} cm · Y: ${pxToCm(nextMarginY)} cm`
        );
        syncBox();
      } else if (Math.abs((ev.clientY - lastSiblingSwapClientY) / scale) > 32) {
        // Move inline/top-bottom block up or down relative to sibling paragraphs
        const stepDy = (ev.clientY - lastSiblingSwapClientY) / scale;
        const sibling = stepDy > 0 ? targetEl.nextElementSibling : targetEl.previousElementSibling;
        if (sibling && sibling.parentElement === targetEl.parentElement) {
          if (stepDy > 0) sibling.after(targetEl);
          else sibling.before(targetEl);
          lastSiblingSwapClientY = ev.clientY;
          syncBox();
        }
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      setLiveHud('');
      setSnapGuideX(null);
      onCommitChange();
      syncBox();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const startCropDrag = (side: 'top' | 'right' | 'bottom' | 'left') => (e: React.PointerEvent) => {
    if (!targetEl || !box || !containerEl) return;
    e.preventDefault();
    e.stopPropagation();
    const scale = getContainerScale(containerEl);
    const startX = e.clientX;
    const startY = e.clientY;
    const init = { ...draftCrop };

    const onMove = (ev: PointerEvent) => {
      const dxPct = ((ev.clientX - startX) / scale / Math.max(40, box.width)) * 100;
      const dyPct = ((ev.clientY - startY) / scale / Math.max(40, box.height)) * 100;
      const next = { ...init };
      if (side === 'top') next.top = Math.max(0, Math.min(70 - init.bottom, Math.round(init.top + dyPct)));
      if (side === 'bottom') next.bottom = Math.max(0, Math.min(70 - init.top, Math.round(init.bottom - dyPct)));
      if (side === 'left') next.left = Math.max(0, Math.min(70 - init.right, Math.round(init.left + dxPct)));
      if (side === 'right') next.right = Math.max(0, Math.min(70 - init.left, Math.round(init.right - dxPct)));
      setDraftCrop(next);
      applyMediaGeometry(targetEl, { crop: next });
      setLiveHud(`Crop: T${next.top}% R${next.right}% B${next.bottom}% L${next.left}%`);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      setLiveHud('');
      onCommitChange();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const stateRef = useRef<ReturnType<typeof readMediaState> | null>(null);
  stateRef.current = targetEl ? readMediaState(targetEl) : null;

  if (!box || !targetEl || !stateRef.current) return null;
  const currentState = stateRef.current;

  const handles: Array<{ id: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'; cls: string; cursor: string }> = [
    { id: 'nw', cls: '-top-1.5 -left-1.5', cursor: 'nwse-resize' },
    { id: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
    { id: 'ne', cls: '-top-1.5 -right-1.5', cursor: 'nesw-resize' },
    { id: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2', cursor: 'ew-resize' },
    { id: 'se', cls: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize' },
    { id: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
    { id: 'sw', cls: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize' },
    { id: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2', cursor: 'ew-resize' },
  ];

  const layoutPresets: Array<{
    key: string;
    wrapMode: MediaWrapMode;
    floatSide?: 'left' | 'right';
    label: string;
    desc: string;
    iconSvg: string;
  }> = [
    {
      key: 'inline',
      wrapMode: 'inline',
      label: t('mediaLayout.inline'),
      desc: t('mediaLayout.inlineDesc'),
      iconSvg: WRAP_MODE_OPTIONS[0].iconSvg,
    },
    {
      key: 'square-left',
      wrapMode: 'square',
      floatSide: 'left',
      label: t('mediaLayout.squareLeft'),
      desc: t('mediaLayout.squareLeftDesc'),
      iconSvg:
        '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M13 9h8M13 13h8M3 18h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="3" y="8" width="8" height="7" rx="1" fill="#0B57D0"/></svg>',
    },
    {
      key: 'square-right',
      wrapMode: 'square',
      floatSide: 'right',
      label: t('mediaLayout.squareRight'),
      desc: t('mediaLayout.squareRightDesc'),
      iconSvg:
        '<svg viewBox="0 0 24 24" class="w-5 h-5"><path d="M3 5h18M3 9h8M3 13h8M3 18h18" stroke="currentColor" stroke-width="1.6" fill="none"/><rect x="13" y="8" width="8" height="7" rx="1" fill="#0B57D0"/></svg>',
    },
    {
      key: 'tight',
      wrapMode: 'tight',
      floatSide: currentState.floatSide,
      label: t('mediaLayout.tight'),
      desc: t('mediaLayout.tightDesc'),
      iconSvg: WRAP_MODE_OPTIONS[2].iconSvg,
    },
    {
      key: 'top-bottom',
      wrapMode: 'top-bottom',
      label: t('mediaLayout.topBottom'),
      desc: t('mediaLayout.topBottomDesc'),
      iconSvg: WRAP_MODE_OPTIONS[3].iconSvg,
    },
    {
      key: 'behind',
      wrapMode: 'behind',
      label: t('mediaLayout.behind'),
      desc: t('mediaLayout.behindDesc'),
      iconSvg: WRAP_MODE_OPTIONS[4].iconSvg,
    },
    {
      key: 'in-front',
      wrapMode: 'in-front',
      label: t('mediaLayout.inFront'),
      desc: t('mediaLayout.inFrontDesc'),
      iconSvg: WRAP_MODE_OPTIONS[5].iconSvg,
    },
  ];
  const isFreeFloat = currentState.wrapMode === 'behind' || currentState.wrapMode === 'in-front';

  return (
    <>
      {/* Smart Snap Guideline */}
      {snapGuideX !== null && (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none absolute top-0 bottom-0 z-[15] border-l border-dashed border-[var(--m3-primary)]"
          style={{ left: `${snapGuideX}px` }}
        />
      )}

      {/* Selection Frame (rendered inside paper logical coordinate space -> 100% zoom-exact) */}
      <div
        data-media-overlay="true"
        className="no-print absolute z-[15] pointer-events-none"
        style={{
          left: `${box.left}px`,
          top: `${box.top}px`,
          width: `${box.width}px`,
          height: `${box.height}px`,
        }}
      >
        {/* Selection Border + Free Drag surface */}
        <div
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={startMove}
          style={{ touchAction: 'none' }}
          title={pick('Geser untuk memindahkan objek', 'Drag to move object')}
          className={`pointer-events-auto absolute inset-0 border-2 select-none ${
            cropMode ? 'border-slate-900 border-dashed' : 'border-[var(--m3-primary)] cursor-move'
          } bg-transparent`}
        />

        {/* Live Dimensions & Angle Tooltip */}
        {liveHud && (
          <div className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-mono font-semibold shadow-md">
            {liveHud}
          </div>
        )}

        {/* Top-Center Rotate Handle */}
        {!cropMode && (
          <div className="pointer-events-auto absolute -top-9 left-1/2 -translate-x-1/2 flex flex-col items-center">
            <button
              type="button"
              onPointerDown={startRotate}
              style={{ touchAction: 'none' }}
              title={pick('Tarik untuk memutar objek (tahan Shift untuk kelipatan 15 derajat)', 'Drag to rotate object (hold Shift for 15 deg steps)')}
              aria-label={pick('Putar objek', 'Rotate object')}
              className="h-6 w-6 rounded-full bg-white border-2 border-[var(--m3-primary)] text-[var(--m3-primary)] flex items-center justify-center shadow-sm cursor-grab active:cursor-grabbing"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <div className="w-0.5 h-3 bg-[var(--m3-primary)]" />
          </div>
        )}

        {/* 8 Resize Handles */}
        {!cropMode &&
          handles.map((h) => (
            <button
              key={h.id}
              type="button"
              aria-label={pick(`Ubah ukuran ${h.id}`, `Resize ${h.id}`)}
              onPointerDown={startResize(h.id)}
              style={{ cursor: h.cursor, touchAction: 'none' }}
              className={`pointer-events-auto absolute ${h.cls} h-3.5 w-3.5 rounded-full bg-white border-2 border-[var(--m3-primary)] shadow-sm`}
            />
          ))}

        {/* Interactive Crop Handles */}
        {cropMode && (
          <>
            <button
              type="button"
              aria-label={pick('Potong sisi atas', 'Crop top edge')}
              onPointerDown={startCropDrag('top')}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-2 bg-slate-900 cursor-ns-resize"
            />
            <button
              type="button"
              aria-label={pick('Potong sisi bawah', 'Crop bottom edge')}
              onPointerDown={startCropDrag('bottom')}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-2 bg-slate-900 cursor-ns-resize"
            />
            <button
              type="button"
              aria-label={pick('Potong sisi kiri', 'Crop left edge')}
              onPointerDown={startCropDrag('left')}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-8 bg-slate-900 cursor-ew-resize"
            />
            <button
              type="button"
              aria-label={pick('Potong sisi kanan', 'Crop right edge')}
              onPointerDown={startCropDrag('right')}
              style={{ touchAction: 'none' }}
              className="pointer-events-auto absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-8 bg-slate-900 cursor-ew-resize"
            />
            <div className="pointer-events-auto absolute -top-10 right-0 flex items-center gap-1 bg-slate-900 text-white rounded-xl px-2 py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  applyMediaGeometry(targetEl, { crop: draftCrop });
                  onCommitChange();
                  onSetCropMode(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-emerald-600 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3 h-3" /> {pick('Terapkan Crop', 'Apply Crop')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftCrop({ top: 0, right: 0, bottom: 0, left: 0 });
                  applyMediaGeometry(targetEl, { crop: { top: 0, right: 0, bottom: 0, left: 0 } });
                  onCommitChange();
                  onSetCropMode(false);
                }}
                className="px-2 py-0.5 rounded-lg bg-slate-700 text-[11px] font-semibold cursor-pointer"
              >
                {t('common.reset')}
              </button>
            </div>
          </>
        )}

        {/* Floating Top-Right Action Strip: Layout Options, Crop, Styles, Format Picture, Close */}
        {!cropMode && (
          <div className="pointer-events-auto absolute -top-1 -right-10 flex flex-col gap-1">
            <button
              ref={layoutBtnRef}
              type="button"
              title={t('mediaLayout.title')}
              aria-label={t('mediaLayout.title')}
              aria-haspopup="dialog"
              aria-expanded={layoutMenuOpen}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setLayoutMenuOpen((o) => !o);
                setStyleMenuOpen(false);
              }}
              className={`m3-tactile h-8 w-8 rounded-xl border shadow-md flex items-center justify-center cursor-pointer ${
                layoutMenuOpen
                  ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                  : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] text-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)]'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18M3 18h18" />
                <path d="M5 14a7 7 0 0 1 14 0" stroke="currentColor" strokeWidth="2.2" />
              </svg>
            </button>
            <button
              type="button"
              title={pick('Mode Crop Gambar', 'Crop Image Mode')}
              aria-label={pick('Aktifkan Mode Crop', 'Enable Crop Mode')}
              onClick={(e) => {
                e.stopPropagation();
                onSetCropMode(true);
                setLayoutMenuOpen(false);
                setStyleMenuOpen(false);
              }}
              className="m3-tactile h-8 w-8 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-md flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] cursor-pointer"
            >
              <Crop className="w-3.5 h-3.5" />
            </button>
            <button
              ref={styleBtnRef}
              type="button"
              title={pick('Picture Styles (Gaya Bingkai)', 'Picture Styles')}
              aria-label={pick('Pilih Gaya Bingkai Gambar', 'Choose Picture Style')}
              aria-haspopup="dialog"
              aria-expanded={styleMenuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setStyleMenuOpen((o) => !o);
                setLayoutMenuOpen(false);
              }}
              className={`m3-tactile h-8 w-8 rounded-xl border shadow-md flex items-center justify-center cursor-pointer ${
                styleMenuOpen
                  ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                  : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            {onOpenFormatPicture && (
              <button
                type="button"
                title={t('ctxMenu.formatPicture')}
                aria-label={t('ctxMenu.formatPicture')}
                onClick={(e) => {
                  e.stopPropagation();
                  setLayoutMenuOpen(false);
                  setStyleMenuOpen(false);
                  onOpenFormatPicture(targetEl);
                }}
                className="m3-tactile h-8 w-8 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-md flex items-center justify-center text-[var(--m3-on-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-primary)] cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              title={pick('Selesai Seleksi', 'Done Selecting')}
              aria-label={pick('Tutup Seleksi Objek', 'Deselect Object')}
              onClick={(e) => {
                e.stopPropagation();
                onDeselect();
              }}
              className="m3-tactile h-7 w-8 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-sm flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Portalized Wrap Text Popover (viewport collision-clamped, never clipped at screen edges or zoomed!) */}
      <PortalDropdown
        open={layoutMenuOpen}
        anchorEl={layoutBtnRef.current}
        onClose={() => setLayoutMenuOpen(false)}
        widthPx={268}
        placement="bottom-left"
        role="dialog"
        ariaLabel={t('mediaLayout.title')}
        className="p-2.5"
      >
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
          {t('mediaLayout.title')}
        </div>
        <div className="space-y-1">
          {layoutPresets.map((opt) => {
            const active =
              opt.wrapMode === 'square'
                ? currentState.wrapMode === 'square' && currentState.floatSide === opt.floatSide
                : currentState.wrapMode === opt.wrapMode;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  applyMediaGeometry(targetEl, {
                    wrapMode: opt.wrapMode,
                    ...(opt.floatSide ? { floatSide: opt.floatSide } : {}),
                    xPx:
                      opt.wrapMode === 'in-front' || opt.wrapMode === 'behind'
                        ? currentState.wrapMode === 'in-front' || currentState.wrapMode === 'behind'
                          ? currentState.xPx
                          : Math.max(0, Math.round(box.left))
                        : 0,
                    yPx:
                      opt.wrapMode === 'in-front' || opt.wrapMode === 'behind'
                        ? currentState.wrapMode === 'in-front' || currentState.wrapMode === 'behind'
                          ? currentState.yPx
                          : Math.max(0, Math.round(box.top))
                        : 0,
                  });
                  onCommitChange();
                  syncBox();
                  if (opt.wrapMode !== 'in-front' && opt.wrapMode !== 'behind') {
                    setLayoutMenuOpen(false);
                  }
                }}
                className={`m3-tactile w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl text-left cursor-pointer border ${
                  active
                    ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] text-[var(--m3-on-secondary-container)]'
                    : 'border-transparent hover:bg-[var(--m3-surface-container-high)]'
                }`}
              >
                <span className="shrink-0" dangerouslySetInnerHTML={{ __html: opt.iconSvg }} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{opt.label}</div>
                  <div className="text-[10px] text-[var(--m3-on-surface-variant)] truncate">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {isFreeFloat && (
          <div className="mt-2 pt-2 border-t border-[var(--m3-outline-variant)] space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
              {t('mediaLayout.positionOffset')}
            </div>
            <div className="grid grid-cols-2 gap-1.5 px-0.5">
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                <span>X:</span>
                <input
                  type="number"
                  value={Math.round(currentState.xPx)}
                  onChange={(e) => {
                    const nextX = Math.max(0, Math.round(Number(e.target.value) || 0));
                    applyMediaGeometry(targetEl, { xPx: nextX });
                    onCommitChange();
                    syncBox();
                  }}
                  className="w-full h-7 px-1.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--m3-primary)]"
                />
                <span className="text-[10px]">px</span>
              </label>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-on-surface-variant)]">
                <span>Y:</span>
                <input
                  type="number"
                  value={Math.round(currentState.yPx)}
                  onChange={(e) => {
                    const nextY = Math.max(0, Math.round(Number(e.target.value) || 0));
                    applyMediaGeometry(targetEl, { yPx: nextY });
                    onCommitChange();
                    syncBox();
                  }}
                  className="w-full h-7 px-1.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-xs font-mono text-[var(--m3-on-surface)] focus:outline-none focus:border-[var(--m3-primary)]"
                />
                <span className="text-[10px]">px</span>
              </label>
            </div>
            <p className="text-[10px] text-[var(--m3-on-surface-variant)] px-1">
              {t('mediaLayout.dragHint')}
            </p>
          </div>
        )}
      </PortalDropdown>

      {/* Portalized Picture Styles Popover (viewport collision-clamped) */}
      <PortalDropdown
        open={styleMenuOpen}
        anchorEl={styleBtnRef.current}
        onClose={() => setStyleMenuOpen(false)}
        widthPx={236}
        placement="bottom-left"
        role="dialog"
        ariaLabel={pick('Galeri Picture Styles', 'Picture Styles Gallery')}
        className="p-2.5"
      >
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1 mb-1.5">
          Picture Styles
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {PICTURE_STYLE_OPTIONS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => {
                applyMediaGeometry(targetEl, { picStyle: st.id });
                onCommitChange();
                syncBox();
                setStyleMenuOpen(false);
              }}
              className={`m3-tactile p-2 rounded-xl border text-center cursor-pointer ${
                currentState.picStyle === st.id
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] hover:border-[var(--m3-primary)]'
              }`}
            >
              <div className={`h-7 w-10 mx-auto bg-slate-200 ${st.previewClass}`} />
              <div className="text-[10px] font-semibold mt-1 truncate">{pick(st.label, st.labelEn)}</div>
            </button>
          ))}
        </div>
      </PortalDropdown>
    </>
  );
};
