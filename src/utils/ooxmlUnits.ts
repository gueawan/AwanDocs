/**
 * Centralized ECMA-376 (OOXML) measurement unit conversion utilities.
 *
 * Single source of truth shared across the DOCX importer, paper renderer,
 * and DOCX exporter to prevent rounding drift on round-trip conversions.
 *
 * Reference (ECMA-376 Part 1):
 * - 1 inch  = 1440 twips (dxa) = 914400 EMU = 72 pt = 96 px (at 96 DPI) = 2.54 cm = 25.4 mm
 * - 1 pt    = 20 twips = 12700 EMU = 2 half-points = 8 eighth-points
 * - 1 px    = 15 twips = 9525 EMU = 0.75 pt
 * - 1 twip  = 635 EMU
 */

export const TWIPS_PER_INCH = 1440;
export const EMU_PER_INCH = 914400;
export const PT_PER_INCH = 72;
export const PX_PER_INCH = 96;
export const CM_PER_INCH = 2.54;
export const MM_PER_INCH = 25.4;

export const TWIPS_PER_PT = 20;
export const TWIPS_PER_PX = 15;
export const TWIPS_PER_CM = TWIPS_PER_INCH / CM_PER_INCH; // 566.9291338582677
export const TWIPS_PER_MM = TWIPS_PER_INCH / MM_PER_INCH; // 56.69291338582677

export const EMU_PER_TWIP = 635;
export const EMU_PER_PX = 9525;
export const EMU_PER_PT = 12700;
export const EMU_PER_CM = 360000;
export const EMU_PER_MM = 36000;

export const PX_PER_CM = PX_PER_INCH / CM_PER_INCH; // 37.79527559055118
export const HALF_PT_PER_PT = 2;
export const EIGHTH_PT_PER_PT = 8;

// ─── Twips <-> Metric / Typographic / Screen ──────────────────────────────

export function twipsToCm(twips: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((twips / TWIPS_PER_CM) * factor) / factor;
}

export function cmToTwips(cm: number): number {
  return Math.round(cm * TWIPS_PER_CM);
}

export function twipsToMm(twips: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((twips / TWIPS_PER_MM) * factor) / factor;
}

export function mmToTwips(mm: number): number {
  return Math.round(mm * TWIPS_PER_MM);
}

export function twipsToPt(twips: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((twips / TWIPS_PER_PT) * factor) / factor;
}

export function ptToTwips(pt: number): number {
  return Math.round(pt * TWIPS_PER_PT);
}

export function twipsToPx(twips: number): number {
  return Math.round(twips / TWIPS_PER_PX);
}

export function pxToTwips(px: number): number {
  return Math.round(px * TWIPS_PER_PX);
}

export function inchesToTwips(inches: number): number {
  return Math.round(inches * TWIPS_PER_INCH);
}

// ─── EMU <-> Px / Cm / Twips ──────────────────────────────────────────────

export function emuToCm(emu: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((emu / EMU_PER_CM) * factor) / factor;
}

export function cmToEmu(cm: number): number {
  return Math.round(cm * EMU_PER_CM);
}

export function emuToPx(emu: number): number {
  return Math.max(1, Math.round(emu / EMU_PER_PX));
}

export function pxToEmu(px: number): number {
  return Math.round(px * EMU_PER_PX);
}

export function emuToTwips(emu: number): number {
  return Math.round(emu / EMU_PER_TWIP);
}

export function twipsToEmu(twips: number): number {
  return Math.round(twips * EMU_PER_TWIP);
}

export function cmToPx(cm: number): number {
  return Math.round(cm * PX_PER_CM);
}

// ─── Half-points & Eighth-points ──────────────────────────────────────────

export function halfPtToPt(halfPt: number): number {
  return halfPt / HALF_PT_PER_PT;
}

export function ptToHalfPt(pt: number): number {
  return Math.round(pt * HALF_PT_PER_PT);
}

export function eighthPtToPt(eighthPt: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((eighthPt / EIGHTH_PT_PER_PT) * factor) / factor;
}

export function ptToEighthPt(pt: number): number {
  return Math.round(pt * EIGHTH_PT_PER_PT);
}

// ─── CSS Length -> Twips ──────────────────────────────────────────────────

export function parseCssLengthToTwips(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  const m = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*(cm|mm|pt|in|px|tw)?$/);
  if (!m) return undefined;
  const val = parseFloat(m[1]);
  const unit = m[2] || 'px';
  if (Number.isNaN(val)) return undefined;
  switch (unit) {
    case 'cm':
      return cmToTwips(val);
    case 'mm':
      return mmToTwips(val);
    case 'pt':
      return ptToTwips(val);
    case 'in':
      return inchesToTwips(val);
    case 'px':
      return pxToTwips(val);
    case 'tw':
      return Math.round(val);
    default:
      return undefined;
  }
}
