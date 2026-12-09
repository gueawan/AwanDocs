import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Eraser,
  Frame,
  Move,
  PenTool,
  Plus,
  Search,
  Shapes,
  Trash2,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';

export type ShapeCategoryId =
  | 'Basic Shapes'
  | 'Lines'
  | 'Block Arrows'
  | 'Callouts'
  | 'Symbols & Equation'
  | 'Flowchart'
  | 'Stars and Banners';

export type ShapeDashStyle = 'solid' | 'dashed' | 'dotted';

export type ExtendedShapeKind =
  // Legacy aliases kept for full backwards compatibility
  | 'line-double'
  | 'arrow-right'
  | 'arrow-double'
  | 'rect-rounded'
  | 'circle-badge'
  | 'pill-banner'
  | 'triangle-basic'
  | 'star-badge'
  | 'callout-speech'
  | 'callout-note'
  | 'callout-banner'
  // Basic Shapes (28)
  | 'basic-textbox'
  | 'basic-rect'
  | 'basic-round-rect'
  | 'basic-oval'
  | 'basic-snip-single'
  | 'basic-snip-same'
  | 'basic-snip-diag'
  | 'basic-round-single'
  | 'basic-triangle'
  | 'basic-right-triangle'
  | 'basic-parallelogram'
  | 'basic-trapezoid'
  | 'basic-diamond'
  | 'basic-pentagon'
  | 'basic-hexagon'
  | 'basic-heptagon'
  | 'basic-octagon'
  | 'basic-decagon'
  | 'basic-dodecagon'
  | 'basic-pie'
  | 'basic-teardrop'
  | 'basic-frame'
  | 'basic-l-shape'
  | 'basic-diag-stripe'
  | 'basic-plus'
  | 'basic-cylinder'
  | 'basic-cube'
  | 'basic-bevel'
  // Lines & Connectors (15)
  | 'line-straight'
  | 'line-arrow'
  | 'line-double-arrow'
  | 'line-elbow'
  | 'line-elbow-arrow'
  | 'line-elbow-double'
  | 'line-curved'
  | 'line-curved-arrow'
  | 'line-curve'
  | 'line-freeform'
  | 'line-arc'
  | 'line-bracket-left'
  | 'line-bracket-right'
  | 'line-brace-left'
  | 'line-brace-right'
  // Block Arrows (18)
  | 'ba-right'
  | 'ba-left'
  | 'ba-up'
  | 'ba-down'
  | 'ba-left-right'
  | 'ba-up-down'
  | 'ba-quad'
  | 'ba-uturn'
  | 'ba-bent'
  | 'ba-curved-right'
  | 'ba-curved-left'
  | 'ba-curved-up'
  | 'ba-curved-down'
  | 'ba-striped-right'
  | 'ba-notched-right'
  | 'ba-chevron'
  | 'ba-callout-right'
  | 'ba-callout-quad'
  // Callouts (10)
  | 'call-rect'
  | 'call-round-rect'
  | 'call-oval'
  | 'call-cloud'
  | 'call-line-1'
  | 'call-line-2'
  | 'call-line-3'
  | 'call-line-1-dash'
  | 'call-line-2-dash'
  | 'call-folded-note'
  // Symbols & Equation (15)
  | 'sym-plus'
  | 'sym-minus'
  | 'sym-multiply'
  | 'sym-divide'
  | 'sym-equal'
  | 'sym-not-equal'
  | 'sym-donut'
  | 'sym-no'
  | 'sym-rainbow'
  | 'sym-smiley'
  | 'sym-heart'
  | 'sym-lightning'
  | 'sym-sun'
  | 'sym-moon'
  | 'sym-cloud'
  // Flowchart (20)
  | 'flow-process'
  | 'flow-alt-process'
  | 'flow-decision'
  | 'flow-data'
  | 'flow-predefined'
  | 'flow-internal-storage'
  | 'flow-document'
  | 'flow-multi-document'
  | 'flow-terminator'
  | 'flow-preparation'
  | 'flow-manual-input'
  | 'flow-manual-op'
  | 'flow-connector'
  | 'flow-offpage'
  | 'flow-delay'
  | 'flow-merge'
  | 'flow-extract'
  | 'flow-stored-data'
  | 'flow-magnetic-disk'
  | 'flow-direct-storage'
  // Stars & Banners (18)
  | 'star-exp1'
  | 'star-exp2'
  | 'star-4'
  | 'star-5'
  | 'star-6'
  | 'star-7'
  | 'star-8'
  | 'star-10'
  | 'star-12'
  | 'star-16'
  | 'star-24'
  | 'star-32'
  | 'ban-ribbon-up'
  | 'ban-ribbon-down'
  | 'ban-curved-ribbon'
  | 'ban-vscroll'
  | 'ban-hscroll'
  | 'ban-wave'
  | 'ban-double-wave';

export interface ShapeCatalogDef {
  id: ExtendedShapeKind;
  label: string;
  enLabel: string;
  category: ShapeCategoryId;
  defaultText: string;
  isLine?: boolean;
  isFreeform?: boolean;
  /** Generates SVG primitives inside a 0 0 100 100 coordinate space */
  renderPrimitives: (fill: string, stroke: string, strokeWidth: number, dashAttr: string) => string;
}

export const SHAPE_CATEGORIES: Array<{ id: ShapeCategoryId; label: string }> = [
  { id: 'Basic Shapes', label: 'Bentuk Dasar (Basic Shapes)' },
  { id: 'Lines', label: 'Garis & Konektor (Lines)' },
  { id: 'Block Arrows', label: 'Panah Blok (Block Arrows)' },
  { id: 'Callouts', label: 'Balon Teks & Catatan (Callouts)' },
  { id: 'Symbols & Equation', label: 'Simbol & Persamaan (Symbols & Equation)' },
  { id: 'Flowchart', label: 'Bagan Alir Informatika (Flowchart)' },
  { id: 'Stars and Banners', label: 'Bintang & Pita (Stars & Banners)' },
];

const RECENT_SHAPES_KEY = 'awandocs_recent_shapes_v1';

export function loadRecentShapes(): ExtendedShapeKind[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SHAPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(SHAPE_CATALOG.map((s) => s.id));
    return parsed.filter((id): id is ExtendedShapeKind => typeof id === 'string' && valid.has(id as ExtendedShapeKind)).slice(0, 12);
  } catch {
    return [];
  }
}

export function pushRecentShape(id: ExtendedShapeKind): ExtendedShapeKind[] {
  const next = [id, ...loadRecentShapes().filter((x) => x !== id)].slice(0, 12);
  try {
    window.localStorage.setItem(RECENT_SHAPES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

function escXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function regularPolygonPoints(sides: number, cx = 50, cy = 50, rx = 42, ry = 42, startDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const rad = ((startDeg + (360 / sides) * i) * Math.PI) / 180;
    pts.push(`${(cx + rx * Math.cos(rad)).toFixed(1)},${(cy + ry * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function starPolygonPoints(pointsCount: number, outerR = 44, innerR = 20, cx = 50, cy = 50): string {
  const pts: string[] = [];
  const total = pointsCount * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const rad = ((-90 + (360 / total) * i) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(1)},${(cy + r * Math.sin(rad)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function attrs(fill: string, stroke: string, sw: number, dash: string): string {
  return `fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"${dash}`;
}

export const SHAPE_CATALOG: ShapeCatalogDef[] = [
  // ================= BASIC SHAPES (28) =================
  {
    id: 'basic-textbox',
    label: 'Kotak Teks',
    enLabel: 'Text Box',
    category: 'Basic Shapes',
    defaultText: 'Kotak Teks',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="8" y="14" width="84" height="72" rx="3" ${attrs(f, s, sw, d)}/><text x="50" y="59" text-anchor="middle" font-family="Georgia,serif" font-size="30" font-weight="bold" fill="${s}" opacity="0.55">A</text>`,
  },
  {
    id: 'basic-rect',
    label: 'Persegi Panjang',
    enLabel: 'Rectangle',
    category: 'Basic Shapes',
    defaultText: 'Persegi',
    renderPrimitives: (f, s, sw, d) => `<rect x="8" y="16" width="84" height="68" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-round-rect',
    label: 'Persegi Sudut Bulat',
    enLabel: 'Rounded Rectangle',
    category: 'Basic Shapes',
    defaultText: 'Konsep Utama',
    renderPrimitives: (f, s, sw, d) => `<rect x="8" y="16" width="84" height="68" rx="16" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-oval',
    label: 'Oval / Lingkaran',
    enLabel: 'Oval / Circle',
    category: 'Basic Shapes',
    defaultText: 'Inti Topik',
    renderPrimitives: (f, s, sw, d) => `<ellipse cx="50" cy="50" rx="43" ry="34" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-snip-single',
    label: 'Potong Satu Sudut',
    enLabel: 'Snip Single Corner',
    category: 'Basic Shapes',
    defaultText: 'Catatan',
    renderPrimitives: (f, s, sw, d) => `<polygon points="8,16 74,16 92,34 92,84 8,84" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-snip-same',
    label: 'Potong Sudut Sisi Sama',
    enLabel: 'Snip Same Side Corner',
    category: 'Basic Shapes',
    defaultText: 'Label',
    renderPrimitives: (f, s, sw, d) => `<polygon points="24,16 76,16 92,32 92,84 8,84 8,32" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-snip-diag',
    label: 'Potong Sudut Diagonal',
    enLabel: 'Snip Diagonal Corner',
    category: 'Basic Shapes',
    defaultText: 'Tag',
    renderPrimitives: (f, s, sw, d) => `<polygon points="24,16 92,16 92,68 76,84 8,84 8,32" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-round-single',
    label: 'Bulat Satu Sudut',
    enLabel: 'Round Single Corner',
    category: 'Basic Shapes',
    defaultText: 'Blok',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 8 16 H 72 Q 92 16 92 36 V 84 H 8 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-triangle',
    label: 'Segitiga Sama Kaki',
    enLabel: 'Triangle',
    category: 'Basic Shapes',
    defaultText: 'Pilar',
    renderPrimitives: (f, s, sw, d) => `<polygon points="50,10 92,88 8,88" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-right-triangle',
    label: 'Segitiga Siku-Siku',
    enLabel: 'Right Triangle',
    category: 'Basic Shapes',
    defaultText: 'Siku',
    renderPrimitives: (f, s, sw, d) => `<polygon points="12,12 90,88 12,88" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-parallelogram',
    label: 'Jajar Genjang',
    enLabel: 'Parallelogram',
    category: 'Basic Shapes',
    defaultText: 'Aliran',
    renderPrimitives: (f, s, sw, d) => `<polygon points="24,18 94,18 76,82 6,82" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-trapezoid',
    label: 'Trapesium',
    enLabel: 'Trapezoid',
    category: 'Basic Shapes',
    defaultText: 'Tahap',
    renderPrimitives: (f, s, sw, d) => `<polygon points="24,18 76,18 92,82 8,82" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-diamond',
    label: 'Belah Ketupat',
    enLabel: 'Diamond',
    category: 'Basic Shapes',
    defaultText: 'Kunci',
    renderPrimitives: (f, s, sw, d) => `<polygon points="50,8 92,50 50,92 8,50" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-pentagon',
    label: 'Segilima',
    enLabel: 'Pentagon',
    category: 'Basic Shapes',
    defaultText: '5 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(5)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-hexagon',
    label: 'Segienam',
    enLabel: 'Hexagon',
    category: 'Basic Shapes',
    defaultText: '6 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(6, 50, 50, 44, 38, 0)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-heptagon',
    label: 'Segitujuh',
    enLabel: 'Heptagon',
    category: 'Basic Shapes',
    defaultText: '7 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(7)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-octagon',
    label: 'Segidelapan',
    enLabel: 'Octagon',
    category: 'Basic Shapes',
    defaultText: '8 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(8, 50, 50, 42, 42, -67.5)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-decagon',
    label: 'Segisepuluh',
    enLabel: 'Decagon',
    category: 'Basic Shapes',
    defaultText: '10 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(10)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-dodecagon',
    label: 'Segiduabelas',
    enLabel: 'Dodecagon',
    category: 'Basic Shapes',
    defaultText: '12 Sisi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${regularPolygonPoints(12)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-pie',
    label: 'Pie / Pac-man',
    enLabel: 'Pie',
    category: 'Basic Shapes',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<path d="M 50 50 L 50 10 A 40 40 0 1 0 90 50 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-teardrop',
    label: 'Tetes Air',
    enLabel: 'Teardrop',
    category: 'Basic Shapes',
    defaultText: 'Pin',
    renderPrimitives: (f, s, sw, d) => `<path d="M 50 10 Q 88 10 88 48 A 38 38 0 1 1 50 10 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-frame',
    label: 'Bingkai (Frame)',
    enLabel: 'Frame',
    category: 'Basic Shapes',
    defaultText: 'Bingkai',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 8 14 H 92 V 86 H 8 Z M 22 28 V 72 H 78 V 28 Z" fill-rule="evenodd" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-l-shape',
    label: 'Bentuk L',
    enLabel: 'L-Shape',
    category: 'Basic Shapes',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="14,12 42,12 42,60 88,60 88,88 14,88" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-diag-stripe',
    label: 'Garis Diagonal Tebal',
    enLabel: 'Diagonal Stripe',
    category: 'Basic Shapes',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="10,56 56,10 90,10 10,90" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-plus',
    label: 'Tanda Plus / Palang',
    enLabel: 'Cross / Plus',
    category: 'Basic Shapes',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="36,10 64,10 64,36 90,36 90,64 64,64 64,90 36,90 36,64 10,64 10,36 36,36" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-cylinder',
    label: 'Tabung (Silinder)',
    enLabel: 'Cylinder',
    category: 'Basic Shapes',
    defaultText: 'Data',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 16 24 V 76 A 34 12 0 0 0 84 76 V 24 Z" ${attrs(f, s, sw, d)}/><ellipse cx="50" cy="24" rx="34" ry="12" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-cube',
    label: 'Kubus 3D',
    enLabel: 'Cube',
    category: 'Basic Shapes',
    defaultText: '3D',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="12,30 70,30 70,88 12,88" ${attrs(f, s, sw, d)}/><polygon points="12,30 30,12 88,12 70,30" ${attrs(f, s, sw, d)}/><polygon points="70,30 88,12 88,70 70,88" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'basic-bevel',
    label: 'Bevel 3D',
    enLabel: 'Bevel',
    category: 'Basic Shapes',
    defaultText: 'Bevel',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="10" y="16" width="80" height="68" ${attrs(f, s, sw, d)}/><rect x="24" y="28" width="52" height="44" ${attrs(f, s, sw, d)}/><line x1="10" y1="16" x2="24" y2="28" stroke="${s}" stroke-width="${sw}"/><line x1="90" y1="16" x2="76" y2="28" stroke="${s}" stroke-width="${sw}"/><line x1="10" y1="84" x2="24" y2="72" stroke="${s}" stroke-width="${sw}"/><line x1="90" y1="84" x2="76" y2="72" stroke="${s}" stroke-width="${sw}"/>`,
  },

  // ================= LINES & CONNECTORS (15) =================
  {
    id: 'line-straight',
    label: 'Garis Lurus',
    enLabel: 'Line',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<line x1="10" y1="84" x2="90" y2="16" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-arrow',
    label: 'Garis Panah',
    enLabel: 'Line Arrow',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<line x1="12" y1="84" x2="84" y2="20" ${attrs('none', s, sw + 1, d)}/><polygon points="88,16 68,20 82,34" fill="${s}"/>`,
  },
  {
    id: 'line-double-arrow',
    label: 'Garis Panah Ganda',
    enLabel: 'Double Arrow Line',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<line x1="20" y1="78" x2="80" y2="22" ${attrs('none', s, sw + 1, d)}/><polygon points="88,16 68,20 80,34" fill="${s}"/><polygon points="12,84 32,80 20,66" fill="${s}"/>`,
  },
  {
    id: 'line-elbow',
    label: 'Konektor Siku',
    enLabel: 'Elbow Connector',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<polyline points="12,22 50,22 50,78 88,78" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-elbow-arrow',
    label: 'Konektor Siku Panah',
    enLabel: 'Elbow Arrow',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<polyline points="12,22 50,22 50,78 82,78" ${attrs('none', s, sw + 1, d)}/><polygon points="90,78 74,68 74,88" fill="${s}"/>`,
  },
  {
    id: 'line-elbow-double',
    label: 'Konektor Siku Ganda',
    enLabel: 'Elbow Double Arrow',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<polyline points="18,22 50,22 50,78 82,78" ${attrs('none', s, sw + 1, d)}/><polygon points="10,22 26,12 26,32" fill="${s}"/><polygon points="90,78 74,68 74,88" fill="${s}"/>`,
  },
  {
    id: 'line-curved',
    label: 'Konektor Lengkung',
    enLabel: 'Curved Connector',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<path d="M 12 22 C 62 22, 38 78, 88 78" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-curved-arrow',
    label: 'Panah Lengkung',
    enLabel: 'Curved Arrow',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<path d="M 12 22 C 62 22, 38 78, 82 78" ${attrs('none', s, sw + 1, d)}/><polygon points="90,78 74,68 74,88" fill="${s}"/>`,
  },
  {
    id: 'line-curve',
    label: 'Kurva Bebas',
    enLabel: 'Curve',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<path d="M 10 74 Q 32 10, 54 54 T 90 26" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-freeform',
    label: 'Gambar Bebas (Scribble)',
    enLabel: 'Freeform / Scribble',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    isFreeform: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<path d="M 12 72 C 20 20, 38 20, 44 58 C 50 86, 68 20, 88 42" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-arc',
    label: 'Busur (Arc)',
    enLabel: 'Arc',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<path d="M 18 82 A 64 64 0 0 1 82 18" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-bracket-left',
    label: 'Kurung Siku Kiri [',
    enLabel: 'Left Bracket',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<polyline points="68,12 36,12 36,88 68,88" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-bracket-right',
    label: 'Kurung Siku Kanan ]',
    enLabel: 'Right Bracket',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) => `<polyline points="32,12 64,12 64,88 32,88" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-brace-left',
    label: 'Kurung Kurawal Kiri {',
    enLabel: 'Left Brace',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<path d="M 66 12 Q 48 12 48 28 V 42 Q 48 50 32 50 Q 48 50 48 58 V 72 Q 48 88 66 88" ${attrs('none', s, sw + 1, d)}/>`,
  },
  {
    id: 'line-brace-right',
    label: 'Kurung Kurawal Kanan }',
    enLabel: 'Right Brace',
    category: 'Lines',
    defaultText: '',
    isLine: true,
    renderPrimitives: (_f, s, sw, d) =>
      `<path d="M 34 12 Q 52 12 52 28 V 42 Q 52 50 68 50 Q 52 50 52 58 V 72 Q 52 88 34 88" ${attrs('none', s, sw + 1, d)}/>`,
  },

  // ================= BLOCK ARROWS (18) =================
  {
    id: 'ba-right',
    label: 'Panah Kanan',
    enLabel: 'Right Arrow',
    category: 'Block Arrows',
    defaultText: 'Lanjut',
    renderPrimitives: (f, s, sw, d) => `<polygon points="8,32 58,32 58,14 92,50 58,86 58,68 8,68" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-left',
    label: 'Panah Kiri',
    enLabel: 'Left Arrow',
    category: 'Block Arrows',
    defaultText: 'Kembali',
    renderPrimitives: (f, s, sw, d) => `<polygon points="92,32 42,32 42,14 8,50 42,86 42,68 92,68" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-up',
    label: 'Panah Atas',
    enLabel: 'Up Arrow',
    category: 'Block Arrows',
    defaultText: 'Naik',
    renderPrimitives: (f, s, sw, d) => `<polygon points="32,92 32,42 14,42 50,8 86,42 68,42 68,92" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-down',
    label: 'Panah Bawah',
    enLabel: 'Down Arrow',
    category: 'Block Arrows',
    defaultText: 'Turun',
    renderPrimitives: (f, s, sw, d) => `<polygon points="32,8 68,8 68,58 86,58 50,92 14,58 32,58" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-left-right',
    label: 'Panah Kiri-Kanan',
    enLabel: 'Left-Right Arrow',
    category: 'Block Arrows',
    defaultText: 'Relasi',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="8,50 30,22 30,36 70,36 70,22 92,50 70,78 70,64 30,64 30,78" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-up-down',
    label: 'Panah Atas-Bawah',
    enLabel: 'Up-Down Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="50,8 78,30 64,30 64,70 78,70 50,92 22,70 36,70 36,30 22,30" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-quad',
    label: 'Panah 4 Arah',
    enLabel: 'Quad Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="50,6 64,22 57,22 57,43 78,43 78,36 94,50 78,64 78,57 57,57 57,78 64,78 50,94 36,78 43,78 43,57 22,57 22,64 6,50 22,36 22,43 43,43 43,22 36,22" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-uturn',
    label: 'Panah Putar Balik (U-Turn)',
    enLabel: 'U-Turn Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 20 88 V 36 A 26 24 0 0 1 72 36 V 58 H 84 L 64 86 L 44 58 H 56 V 36 A 10 10 0 0 0 36 36 V 88 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-bent',
    label: 'Panah Belok Siku',
    enLabel: 'Bent Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="18,88 18,32 62,32 62,16 90,42 62,68 62,52 38,52 38,88" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-curved-right',
    label: 'Panah Lengkung Kanan',
    enLabel: 'Curved Right Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 16 74 C 16 28, 42 20, 66 24 V 10 L 90 36 L 66 60 V 44 C 46 42, 34 52, 34 74 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-curved-left',
    label: 'Panah Lengkung Kiri',
    enLabel: 'Curved Left Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 84 74 C 84 28, 58 20, 34 24 V 10 L 10 36 L 34 60 V 44 C 54 42, 66 52, 66 74 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-curved-up',
    label: 'Panah Lengkung Atas',
    enLabel: 'Curved Up Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 74 84 C 28 84, 20 58, 24 34 H 10 L 36 10 L 60 34 H 44 C 42 54, 52 66, 74 66 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-curved-down',
    label: 'Panah Lengkung Bawah',
    enLabel: 'Curved Down Arrow',
    category: 'Block Arrows',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 26 16 C 72 16, 80 42, 76 66 H 90 L 64 90 L 40 66 H 56 C 58 46, 48 34, 26 34 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-striped-right',
    label: 'Panah Kanan Bergaris',
    enLabel: 'Striped Right Arrow',
    category: 'Block Arrows',
    defaultText: 'Arah',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="8" y="32" width="6" height="36" ${attrs(f, s, sw, d)}/><rect x="19" y="32" width="8" height="36" ${attrs(f, s, sw, d)}/><polygon points="32,32 60,32 60,14 92,50 60,86 60,68 32,68" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-notched-right',
    label: 'Panah Kanan Bertakik',
    enLabel: 'Notched Right Arrow',
    category: 'Block Arrows',
    defaultText: 'Langkah',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="8,30 58,30 58,14 92,50 58,86 58,70 8,70 22,50" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-chevron',
    label: 'Panah Chevron / Pentagon',
    enLabel: 'Chevron Arrow',
    category: 'Block Arrows',
    defaultText: 'Fase',
    renderPrimitives: (f, s, sw, d) => `<polygon points="10,20 72,20 92,50 72,80 10,80 28,50" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-callout-right',
    label: 'Panah Callout Kanan',
    enLabel: 'Right Arrow Callout',
    category: 'Block Arrows',
    defaultText: 'Info',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="8,16 58,16 58,38 72,38 72,26 94,50 72,74 72,62 58,62 58,84 8,84" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ba-callout-quad',
    label: 'Panah Callout 4 Arah',
    enLabel: 'Quad Arrow Callout',
    category: 'Block Arrows',
    defaultText: 'Pusat',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="50,6 60,18 54,18 54,28 72,28 72,46 82,46 82,40 94,50 82,60 82,54 72,54 72,72 54,72 54,82 60,82 50,94 40,82 46,82 46,72 28,72 28,54 18,54 18,60 6,50 18,40 18,46 28,46 28,28 46,28 46,18 40,18" ${attrs(f, s, sw, d)}/>`,
  },

  // ================= CALLOUTS (10) =================
  {
    id: 'call-rect',
    label: 'Balon Persegi',
    enLabel: 'Rectangular Callout',
    category: 'Callouts',
    defaultText: 'Catatan',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 14 H 90 V 68 H 44 L 22 90 L 28 68 H 10 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'call-round-rect',
    label: 'Balon Sudut Bulat',
    enLabel: 'Rounded Rectangular Callout',
    category: 'Callouts',
    defaultText: 'Komentar',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 22 14 H 78 Q 90 14 90 26 V 56 Q 90 68 78 68 H 44 L 22 90 L 28 68 H 22 Q 10 68 10 56 V 26 Q 10 14 22 14 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'call-oval',
    label: 'Balon Oval',
    enLabel: 'Oval Callout',
    category: 'Callouts',
    defaultText: 'Dialog',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 50 12 A 40 28 0 1 1 28 65 L 14 88 L 42 68 A 40 28 0 0 1 50 12 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'call-cloud',
    label: 'Balon Pikiran (Awan)',
    enLabel: 'Cloud Callout',
    category: 'Callouts',
    defaultText: 'Ide',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 28 62 C 12 62 10 40 24 36 C 24 18 48 12 58 24 C 74 16 90 30 84 46 C 92 54 84 68 70 66 H 28 Z" ${attrs(f, s, sw, d)}/><circle cx="30" cy="76" r="5" ${attrs(f, s, sw, d)}/><circle cx="20" cy="86" r="3" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'call-line-1',
    label: 'Line Callout 1 (Solid)',
    enLabel: 'Line Callout 1',
    category: 'Callouts',
    defaultText: 'Keterangan',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="34" y="14" width="58" height="48" ${attrs(f, s, sw, d)}/><line x1="34" y1="38" x2="10" y2="86" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'call-line-2',
    label: 'Line Callout 2 (Solid)',
    enLabel: 'Line Callout 2',
    category: 'Callouts',
    defaultText: 'Keterangan',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="36" y="14" width="56" height="48" ${attrs(f, s, sw, d)}/><polyline points="36,38 22,38 10,86" fill="none" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'call-line-3',
    label: 'Line Callout 3 (Garis Sisi)',
    enLabel: 'Line Callout 3',
    category: 'Callouts',
    defaultText: 'Keterangan',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="36" y="14" width="56" height="48" ${attrs(f, s, sw, d)}/><line x1="30" y1="14" x2="30" y2="62" stroke="${s}" stroke-width="${sw + 0.8}"/><polyline points="30,42 18,42 10,86" fill="none" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'call-line-1-dash',
    label: 'Line Callout 1 (Putus-Putus)',
    enLabel: 'Line Callout 1 Dashed',
    category: 'Callouts',
    defaultText: 'Catatan',
    renderPrimitives: (f, s, sw) =>
      `<rect x="34" y="14" width="58" height="48" fill="${f}" stroke="${s}" stroke-width="${sw}" stroke-dasharray="5 3"/><line x1="34" y1="38" x2="10" y2="86" stroke="${s}" stroke-width="${sw}" stroke-dasharray="5 3"/>`,
  },
  {
    id: 'call-line-2-dash',
    label: 'Line Callout 2 (Putus-Putus)',
    enLabel: 'Line Callout 2 Dashed',
    category: 'Callouts',
    defaultText: 'Catatan',
    renderPrimitives: (f, s, sw) =>
      `<rect x="36" y="14" width="56" height="48" fill="${f}" stroke="${s}" stroke-width="${sw}" stroke-dasharray="5 3"/><polyline points="36,38 22,38 10,86" fill="none" stroke="${s}" stroke-width="${sw}" stroke-dasharray="5 3"/>`,
  },
  {
    id: 'call-folded-note',
    label: 'Catatan Sudut Lipat',
    enLabel: 'Folded Corner Note',
    category: 'Callouts',
    defaultText: 'Catatan',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 12 12 H 72 L 88 28 V 88 H 12 Z" ${attrs(f, s, sw, d)}/><path d="M 72 12 V 28 H 88" fill="#FFFFFF" stroke="${s}" stroke-width="${sw}"/>`,
  },

  // ================= SYMBOLS & EQUATION (15) =================
  {
    id: 'sym-plus',
    label: 'Tambah (+)',
    enLabel: 'Plus',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="40,14 60,14 60,40 86,40 86,60 60,60 60,86 40,86 40,60 14,60 14,40 40,40" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-minus',
    label: 'Kurang (−)',
    enLabel: 'Minus',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<rect x="12" y="38" width="76" height="24" rx="3" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-multiply',
    label: 'Kali (×)',
    enLabel: 'Multiply',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="24,14 50,40 76,14 86,24 60,50 86,76 76,86 50,60 24,86 14,76 40,50 14,24" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-divide',
    label: 'Bagi (÷)',
    enLabel: 'Divide',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="14" y="42" width="72" height="16" rx="3" ${attrs(f, s, sw, d)}/><circle cx="50" cy="24" r="10" ${attrs(f, s, sw, d)}/><circle cx="50" cy="76" r="10" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-equal',
    label: 'Sama Dengan (=)',
    enLabel: 'Equal',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="14" y="26" width="72" height="18" rx="3" ${attrs(f, s, sw, d)}/><rect x="14" y="56" width="72" height="18" rx="3" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-not-equal',
    label: 'Tidak Sama Dengan (≠)',
    enLabel: 'Not Equal',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="14" y="28" width="72" height="16" rx="2" ${attrs(f, s, sw, d)}/><rect x="14" y="56" width="72" height="16" rx="2" ${attrs(f, s, sw, d)}/><polygon points="64,10 78,16 36,90 22,84" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-donut',
    label: 'Donat / Cincin',
    enLabel: 'Donut',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 50 8 A 42 42 0 1 0 50 92 A 42 42 0 1 0 50 8 Z M 50 30 A 20 20 0 1 1 50 70 A 20 20 0 1 1 50 30 Z" fill-rule="evenodd" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-no',
    label: 'Simbol Larangan',
    enLabel: 'No / Forbidden Symbol',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<circle cx="50" cy="50" r="40" ${attrs(f, s, sw, d)}/><circle cx="50" cy="50" r="28" fill="#FFFFFF" stroke="${s}" stroke-width="${sw}"/><line x1="29" y1="29" x2="71" y2="71" stroke="${s}" stroke-width="${sw + 3}"/>`,
  },
  {
    id: 'sym-rainbow',
    label: 'Pelangi / Busur Tebal',
    enLabel: 'Block Arc / Rainbow',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 76 A 40 40 0 0 1 90 76 H 70 A 20 20 0 0 0 30 76 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-smiley',
    label: 'Wajah Senyum',
    enLabel: 'Smiley Face',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<circle cx="50" cy="50" r="40" ${attrs(f, s, sw, d)}/><circle cx="36" cy="40" r="4" fill="${s}"/><circle cx="64" cy="40" r="4" fill="${s}"/><path d="M 32 58 Q 50 76 68 58" fill="none" stroke="${s}" stroke-width="${sw + 1}" stroke-linecap="round"/>`,
  },
  {
    id: 'sym-heart',
    label: 'Hati (Heart)',
    enLabel: 'Heart',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 50 86 C 20 64 10 46 10 32 A 20 20 0 0 1 50 28 A 20 20 0 0 1 90 32 C 90 46 80 64 50 86 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-lightning',
    label: 'Petir (Lightning Bolt)',
    enLabel: 'Lightning Bolt',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="54,8 18,54 46,54 38,92 82,42 54,42" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-sun',
    label: 'Matahari (Sun)',
    enLabel: 'Sun',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<circle cx="50" cy="50" r="22" ${attrs(f, s, sw, d)}/>` +
      [0, 45, 90, 135, 180, 225, 270, 315]
        .map((deg) => {
          const r = (deg * Math.PI) / 180;
          return `<line x1="${(50 + 29 * Math.cos(r)).toFixed(1)}" y1="${(50 + 29 * Math.sin(r)).toFixed(1)}" x2="${(50 + 42 * Math.cos(r)).toFixed(1)}" y2="${(50 + 42 * Math.sin(r)).toFixed(1)}" stroke="${s}" stroke-width="${sw + 0.8}" stroke-linecap="round"/>`;
        })
        .join(''),
  },
  {
    id: 'sym-moon',
    label: 'Bulan Sabit',
    enLabel: 'Moon',
    category: 'Symbols & Equation',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 68 16 A 36 36 0 1 0 68 84 A 28 28 0 1 1 68 16 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'sym-cloud',
    label: 'Awan (Cloud)',
    enLabel: 'Cloud',
    category: 'Symbols & Equation',
    defaultText: 'Cloud',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 26 76 C 10 76 8 50 24 46 C 24 26 48 18 60 32 C 76 22 92 38 86 56 C 94 64 86 76 72 76 Z" ${attrs(f, s, sw, d)}/>`,
  },

  // ================= FLOWCHART (20 — LENGKAP INFORMATIKA) =================
  {
    id: 'flow-process',
    label: 'Proses (Process)',
    enLabel: 'Flowchart: Process',
    category: 'Flowchart',
    defaultText: 'Proses',
    renderPrimitives: (f, s, sw, d) => `<rect x="8" y="20" width="84" height="60" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-alt-process',
    label: 'Proses Alternatif',
    enLabel: 'Flowchart: Alternate Process',
    category: 'Flowchart',
    defaultText: 'Proses Alt',
    renderPrimitives: (f, s, sw, d) => `<rect x="8" y="20" width="84" height="60" rx="14" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-decision',
    label: 'Keputusan (Decision)',
    enLabel: 'Flowchart: Decision',
    category: 'Flowchart',
    defaultText: 'Kondisi?',
    renderPrimitives: (f, s, sw, d) => `<polygon points="50,10 92,50 50,90 8,50" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-data',
    label: 'Data / Input-Output',
    enLabel: 'Flowchart: Data (I/O)',
    category: 'Flowchart',
    defaultText: 'Input / Output',
    renderPrimitives: (f, s, sw, d) => `<polygon points="22,20 94,20 78,80 6,80" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-predefined',
    label: 'Subrutin (Predefined Process)',
    enLabel: 'Flowchart: Predefined Process',
    category: 'Flowchart',
    defaultText: 'Subrutin',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="8" y="20" width="84" height="60" ${attrs(f, s, sw, d)}/><line x1="22" y1="20" x2="22" y2="80" stroke="${s}" stroke-width="${sw}"/><line x1="78" y1="20" x2="78" y2="80" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'flow-internal-storage',
    label: 'Memori Internal',
    enLabel: 'Flowchart: Internal Storage',
    category: 'Flowchart',
    defaultText: 'Memori',
    renderPrimitives: (f, s, sw, d) =>
      `<rect x="10" y="16" width="80" height="68" ${attrs(f, s, sw, d)}/><line x1="26" y1="16" x2="26" y2="84" stroke="${s}" stroke-width="${sw}"/><line x1="10" y1="32" x2="90" y2="32" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'flow-document',
    label: 'Dokumen (Document)',
    enLabel: 'Flowchart: Document',
    category: 'Flowchart',
    defaultText: 'Dokumen',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 18 H 90 V 72 Q 70 60 50 74 Q 30 88 10 74 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-multi-document',
    label: 'Multi-Dokumen',
    enLabel: 'Flowchart: Multidocument',
    category: 'Flowchart',
    defaultText: 'Arsip',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 22 12 H 92 V 62 Q 74 52 56 64 Q 38 74 22 64 Z" ${attrs(f, s, sw, d)}/><path d="M 10 24 H 80 V 76 Q 62 66 44 78 Q 26 90 10 78 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-terminator',
    label: 'Mulai / Selesai (Terminator)',
    enLabel: 'Flowchart: Terminator',
    category: 'Flowchart',
    defaultText: 'Mulai / Selesai',
    renderPrimitives: (f, s, sw, d) => `<rect x="8" y="24" width="84" height="52" rx="26" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-preparation',
    label: 'Persiapan (Preparation)',
    enLabel: 'Flowchart: Preparation',
    category: 'Flowchart',
    defaultText: 'Inisialisasi',
    renderPrimitives: (f, s, sw, d) => `<polygon points="24,20 76,20 92,50 76,80 24,80 8,50" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-manual-input',
    label: 'Input Manual',
    enLabel: 'Flowchart: Manual Input',
    category: 'Flowchart',
    defaultText: 'Input User',
    renderPrimitives: (f, s, sw, d) => `<polygon points="10,32 90,16 90,82 10,82" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-manual-op',
    label: 'Operasi Manual',
    enLabel: 'Flowchart: Manual Operation',
    category: 'Flowchart',
    defaultText: 'Manual',
    renderPrimitives: (f, s, sw, d) => `<polygon points="8,20 92,20 78,80 22,80" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-connector',
    label: 'Konektor (Lingkaran)',
    enLabel: 'Flowchart: Connector',
    category: 'Flowchart',
    defaultText: 'A',
    renderPrimitives: (f, s, sw, d) => `<circle cx="50" cy="50" r="34" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-offpage',
    label: 'Konektor Antar Halaman',
    enLabel: 'Flowchart: Off-page Connector',
    category: 'Flowchart',
    defaultText: 'B',
    renderPrimitives: (f, s, sw, d) => `<polygon points="16,14 84,14 84,60 50,88 16,60" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-delay',
    label: 'Tunda (Delay)',
    enLabel: 'Flowchart: Delay',
    category: 'Flowchart',
    defaultText: 'Tunggu',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 20 H 58 A 30 30 0 0 1 58 80 H 10 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-merge',
    label: 'Gabung (Merge)',
    enLabel: 'Flowchart: Merge',
    category: 'Flowchart',
    defaultText: 'Gabung',
    renderPrimitives: (f, s, sw, d) => `<polygon points="10,18 90,18 50,86" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-extract',
    label: 'Ekstrak (Extract)',
    enLabel: 'Flowchart: Extract',
    category: 'Flowchart',
    defaultText: 'Ekstrak',
    renderPrimitives: (f, s, sw, d) => `<polygon points="50,14 90,82 10,82" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-stored-data',
    label: 'Data Tersimpan',
    enLabel: 'Flowchart: Stored Data',
    category: 'Flowchart',
    defaultText: 'Storage',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 24 20 H 86 Q 70 50 86 80 H 24 Q 8 50 24 20 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'flow-magnetic-disk',
    label: 'Basis Data (Magnetic Disk)',
    enLabel: 'Flowchart: Magnetic Disk / Database',
    category: 'Flowchart',
    defaultText: 'Database',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 16 24 V 76 A 34 12 0 0 0 84 76 V 24 Z" ${attrs(f, s, sw, d)}/><ellipse cx="50" cy="24" rx="34" ry="12" ${attrs(f, s, sw, d)}/><path d="M 16 40 A 34 12 0 0 0 84 40" fill="none" stroke="${s}" stroke-width="${sw}"/>`,
  },
  {
    id: 'flow-direct-storage',
    label: 'Penyimpanan Akses Langsung',
    enLabel: 'Flowchart: Direct Access Storage',
    category: 'Flowchart',
    defaultText: 'Disk',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 22 22 H 78 A 14 28 0 0 1 78 78 H 22 A 14 28 0 0 1 22 22 Z" ${attrs(f, s, sw, d)}/><ellipse cx="76" cy="50" rx="12" ry="28" ${attrs(f, s, sw, d)}/>`,
  },

  // ================= STARS AND BANNERS (19) =================
  {
    id: 'star-exp1',
    label: 'Ledakan 1 (Explosion 1)',
    enLabel: 'Explosion 1',
    category: 'Stars and Banners',
    defaultText: 'Baru!',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="50,6 58,28 82,14 72,38 94,46 74,58 88,82 62,74 52,94 40,74 14,84 26,60 6,46 28,36 18,14 42,28" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-exp2',
    label: 'Ledakan 2 (Explosion 2)',
    enLabel: 'Explosion 2',
    category: 'Stars and Banners',
    defaultText: 'Penting!',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="${starPolygonPoints(11, 44, 24)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-4',
    label: 'Bintang 4 Sudut',
    enLabel: '4-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(4, 44, 16)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-5',
    label: 'Bintang 5 Sudut',
    enLabel: '5-Point Star',
    category: 'Stars and Banners',
    defaultText: 'Top',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(5, 44, 19)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-6',
    label: 'Bintang 6 Sudut',
    enLabel: '6-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(6, 44, 23)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-7',
    label: 'Bintang 7 Sudut',
    enLabel: '7-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(7, 44, 23)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-8',
    label: 'Bintang 8 Sudut',
    enLabel: '8-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(8, 44, 25)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-10',
    label: 'Bintang 10 Sudut',
    enLabel: '10-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(10, 44, 27)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-12',
    label: 'Bintang 12 Sudut',
    enLabel: '12-Point Star',
    category: 'Stars and Banners',
    defaultText: '',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(12, 44, 29)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-16',
    label: 'Bintang 16 Sudut',
    enLabel: '16-Point Star',
    category: 'Stars and Banners',
    defaultText: 'Label',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(16, 44, 31)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-24',
    label: 'Bintang 24 Sudut',
    enLabel: '24-Point Star',
    category: 'Stars and Banners',
    defaultText: 'Cap',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(24, 44, 34)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'star-32',
    label: 'Bintang 32 Sudut',
    enLabel: '32-Point Star',
    category: 'Stars and Banners',
    defaultText: 'Stempel',
    renderPrimitives: (f, s, sw, d) => `<polygon points="${starPolygonPoints(32, 44, 36)}" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-ribbon-up',
    label: 'Pita Atas (Up Ribbon)',
    enLabel: 'Up Ribbon',
    category: 'Stars and Banners',
    defaultText: 'Judul',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="6,24 24,24 24,62 6,62 14,43" ${attrs(f, s, sw, d)}/><polygon points="94,24 76,24 76,62 94,62 86,43" ${attrs(f, s, sw, d)}/><rect x="20" y="34" width="60" height="40" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-ribbon-down',
    label: 'Pita Bawah (Down Ribbon)',
    enLabel: 'Down Ribbon',
    category: 'Stars and Banners',
    defaultText: 'Subjudul',
    renderPrimitives: (f, s, sw, d) =>
      `<polygon points="6,36 24,36 24,76 6,76 14,56" ${attrs(f, s, sw, d)}/><polygon points="94,36 76,36 76,76 94,76 86,56" ${attrs(f, s, sw, d)}/><rect x="20" y="22" width="60" height="40" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-curved-ribbon',
    label: 'Pita Lengkung',
    enLabel: 'Curved Ribbon',
    category: 'Stars and Banners',
    defaultText: 'Sorotan',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 34 Q 50 14 90 34 V 68 Q 50 48 10 68 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-vscroll',
    label: 'Gulungan Vertikal',
    enLabel: 'Vertical Scroll',
    category: 'Stars and Banners',
    defaultText: 'Piagam',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 22 14 H 82 A 8 8 0 0 1 82 30 H 78 V 78 A 8 8 0 0 1 70 86 H 16 A 8 8 0 0 1 16 70 H 22 V 22 A 8 8 0 0 1 22 14 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-hscroll',
    label: 'Gulungan Horizontal',
    enLabel: 'Horizontal Scroll',
    category: 'Stars and Banners',
    defaultText: 'Banner',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 14 26 A 8 8 0 0 1 30 26 V 22 H 78 A 8 8 0 0 1 86 30 V 74 A 8 8 0 0 1 70 74 V 78 H 22 A 8 8 0 0 1 14 70 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-wave',
    label: 'Gelombang (Wave)',
    enLabel: 'Wave',
    category: 'Stars and Banners',
    defaultText: 'Gelombang',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 10 28 Q 30 12 50 28 T 90 28 V 72 Q 70 88 50 72 T 10 72 Z" ${attrs(f, s, sw, d)}/>`,
  },
  {
    id: 'ban-double-wave',
    label: 'Gelombang Ganda',
    enLabel: 'Double Wave',
    category: 'Stars and Banners',
    defaultText: 'Pita',
    renderPrimitives: (f, s, sw, d) =>
      `<path d="M 8 28 Q 20 14 30 28 T 50 28 T 70 28 T 92 28 V 72 Q 80 86 70 72 T 50 72 T 30 72 T 8 72 Z" ${attrs(f, s, sw, d)}/>`,
  },
];

const LEGACY_MAP: Record<string, ExtendedShapeKind> = {
  'line-double': 'line-straight',
  'arrow-right': 'ba-right',
  'arrow-double': 'ba-left-right',
  'rect-rounded': 'basic-round-rect',
  'circle-badge': 'basic-oval',
  'pill-banner': 'flow-terminator',
  'triangle-basic': 'basic-triangle',
  'star-badge': 'star-5',
  'callout-speech': 'call-rect',
  'callout-note': 'call-folded-note',
  'callout-banner': 'ban-ribbon-down',
};

export function resolveShapeDef(kind: ExtendedShapeKind): ShapeCatalogDef {
  const mapped = LEGACY_MAP[kind] || kind;
  return SHAPE_CATALOG.find((s) => s.id === mapped) || SHAPE_CATALOG[2];
}

export function getShapePreviewIconSvg(def: ShapeCatalogDef): string {
  const prim = def.renderPrimitives('currentColor', 'currentColor', 5, '');
  // Render sleek crisp outline thumbnails using subtle tint fill
  const styled = prim.replace(/fill="currentColor"/g, def.isLine ? 'fill="none"' : 'fill="currentColor" fill-opacity="0.14"');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="w-5 h-5">${styled}</svg>`;
}

export function buildInteractiveShapeHtml(
  kind: ExtendedShapeKind,
  fillHex: string,
  strokeHex: string,
  customText?: string,
  strokeWidth = 2.2,
  dashStyle: ShapeDashStyle = 'solid'
): string {
  if (kind === 'line-double') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="18" viewBox="0 0 520 18"><line x1="0" y1="6" x2="520" y2="6" stroke="${strokeHex}" stroke-width="2.5"/><line x1="0" y1="12" x2="520" y2="12" stroke="${strokeHex}" stroke-width="1"/></svg>`;
    return `<figure class="academic-shape interactive-shape" data-shape-kind="${kind}" data-shape-fill="${fillHex}" data-shape-stroke="${strokeHex}" data-shape-sw="${strokeWidth}" data-shape-dash="${dashStyle}"><img src="data:image/svg+xml;utf8,${encodeURIComponent(svg)}" alt="Garis Pemisah Ganda" style="width:100%;height:auto;" /></figure><p><br/></p>`;
  }

  const def = resolveShapeDef(kind);
  const text = customText !== undefined ? customText : def.defaultText;
  const safeText = escXml(text);
  const dashAttr =
    dashStyle === 'dashed'
      ? ' stroke-dasharray="6 4"'
      : dashStyle === 'dotted'
        ? ' stroke-dasharray="2 3"'
        : '';

  const isWide =
    def.category === 'Flowchart' ||
    def.category === 'Callouts' ||
    def.id.startsWith('ban-') ||
    def.id === 'basic-rect' ||
    def.id === 'basic-round-rect' ||
    def.id === 'basic-textbox' ||
    def.id === 'ba-right' ||
    def.id === 'ba-left' ||
    def.id === 'ba-left-right' ||
    def.id === 'ba-chevron';

  const outW = isWide ? 360 : 220;
  const outH = isWide ? 140 : 180;
  const sx = outW / 100;
  const sy = outH / 100;
  const swScaled = Math.max(0.8, Math.round((strokeWidth / Math.min(sx, sy)) * 10) / 10);

  const innerPrimitives = def.renderPrimitives(
    def.isLine ? 'none' : fillHex,
    strokeHex,
    swScaled,
    dashAttr
  );

  const textY = def.category === 'Callouts' ? Math.round(outH * 0.44) : Math.round(outH * 0.54);
  const textSvg =
    safeText && !def.isLine
      ? `<text x="${Math.round(outW / 2)}" y="${textY}" text-anchor="middle" font-family="Times New Roman, serif" font-size="15" font-weight="bold" fill="#0F172A">${safeText}</text>`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}" viewBox="0 0 ${outW} ${outH}"><g transform="scale(${sx.toFixed(3)},${sy.toFixed(3)})">${innerPrimitives}</g>${textSvg}</svg>`;
  const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  const widthPct = isWide ? '64%' : '38%';

  return `<figure class="academic-shape interactive-shape" data-shape-kind="${kind}" data-shape-fill="${fillHex}" data-shape-stroke="${strokeHex}" data-shape-sw="${strokeWidth}" data-shape-dash="${dashStyle}" data-shape-text="${safeText}" title="Klik ganda untuk mengubah teks &amp; warna shape"><img src="${dataUri}" alt="${safeText || def.label}" style="width:${widthPct};max-width:${outW}px;height:auto;" /></figure><p><br/></p>`;
}

/* ================= DRAWING CANVAS (UNIFIED MULTI-SHAPE DIAGRAM CONTAINER) ================= */
export interface CanvasShapeNode {
  id: string;
  kind: ExtendedShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  dashStyle: ShapeDashStyle;
}

export interface DrawingCanvasConfig {
  title: string;
  width: number;
  height: number;
  showGrid: boolean;
  items: CanvasShapeNode[];
}

export function buildDrawingCanvasSvgDataUrl(cfg: DrawingCanvasConfig): string {
  const w = Math.max(360, cfg.width || 620);
  const h = Math.max(200, cfg.height || 300);

  const itemsSvg = cfg.items
    .map((item) => {
      const def = resolveShapeDef(item.kind);
      const sx = item.w / 100;
      const sy = item.h / 100;
      const dashAttr =
        item.dashStyle === 'dashed'
          ? ' stroke-dasharray="6 4"'
          : item.dashStyle === 'dotted'
            ? ' stroke-dasharray="2 3"'
            : '';
      const swScaled = Math.max(0.8, item.strokeWidth / Math.min(sx, sy));
      const prims = def.renderPrimitives(def.isLine ? 'none' : item.fill, item.stroke, swScaled, dashAttr);
      const tx = item.x + item.w / 2;
      const ty = item.y + item.h * (def.category === 'Callouts' ? 0.44 : 0.54);
      const labelSvg =
        item.text.trim() && !def.isLine
          ? `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" font-family="Times New Roman, serif" font-size="12.5" font-weight="bold" fill="#0F172A">${escXml(item.text.slice(0, 28))}</text>`
          : '';
      return `<g transform="translate(${item.x.toFixed(1)},${item.y.toFixed(1)}) scale(${sx.toFixed(3)},${sy.toFixed(3)})">${prims}</g>${labelSvg}`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5"/>${itemsSvg}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildDrawingCanvasHtml(cfg: DrawingCanvasConfig): string {
  const dataUrl = buildDrawingCanvasSvgDataUrl(cfg);
  const serialized = escXml(JSON.stringify(cfg));
  const caption = cfg.title.trim() ? `<figcaption>${escXml(cfg.title.trim())}</figcaption>` : '';
  return `<figure class="academic-figure academic-drawing-canvas" data-drawing-canvas="${serialized}" title="Klik ganda untuk mengedit Kanvas Gambar"><img src="${dataUrl}" alt="${escXml(cfg.title || 'Kanvas Gambar AwanDocs')}" style="width:94%;height:auto;" />${caption}</figure><p><br/></p>`;
}

/* ================= SHAPES GALLERY POPOVER CONTENT (8 CATEGORIES + RECENT + NEW DRAWING CANVAS) ================= */
interface ShapesGalleryPopoverProps {
  onSelectShape: (kind: ExtendedShapeKind) => void;
  onOpenDrawingCanvas: () => void;
  onOpenFreeform: () => void;
}

export const ShapesGalleryPopoverContent: React.FC<ShapesGalleryPopoverProps> = ({
  onSelectShape,
  onOpenDrawingCanvas,
  onOpenFreeform,
}) => {
  const { t, pick } = useI18n();
  const [query, setQuery] = useState('');
  const [recentIds, setRecentIds] = useState<ExtendedShapeKind[]>(() => loadRecentShapes());

  const handlePick = (def: ShapeCatalogDef) => {
    setRecentIds(pushRecentShape(def.id));
    if (def.isFreeform) {
      onOpenFreeform();
    } else {
      onSelectShape(def.id);
    }
  };

  const q = query.trim().toLowerCase();
  const filteredByCategory = useMemo(() => {
    return SHAPE_CATEGORIES.map((cat) => ({
      ...cat,
      items: SHAPE_CATALOG.filter(
        (item) =>
          item.category === cat.id &&
          (!q ||
            item.label.toLowerCase().includes(q) ||
            item.enLabel.toLowerCase().includes(q) ||
            cat.label.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [q]);

  const recentDefs = useMemo(
    () =>
      recentIds
        .map((id) => SHAPE_CATALOG.find((s) => s.id === id))
        .filter((x): x is ShapeCatalogDef => Boolean(x)),
    [recentIds]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden max-h-[460px]">
      {/* Fixed Header with Search */}
      <div className="shrink-0 p-2.5 pb-2 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface)]">
        <div className="flex items-center gap-2 h-8 px-2.5 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
          <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('shapes.searchPlaceholder')}
            aria-label={t('shapes.searchAria')}
            className="flex-1 min-w-0 bg-transparent text-xs text-[var(--m3-on-surface)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('shapes.clearSearchAria')}
              className="text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable 8-Category Compact Icon Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 space-y-3">
        {!q && recentDefs.length > 0 && (
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-1.5">
              {t('shapes.recentlyUsed')}
            </div>
            <div className="grid grid-cols-10 gap-1">
              {recentDefs.map((item) => (
                <button
                  key={`rec-${item.id}`}
                  type="button"
                  title={pick(`${item.label} (${item.enLabel})`, item.enLabel)}
                  aria-label={pick(`${item.label} (${item.enLabel})`, item.enLabel)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handlePick(item)}
                  className="m3-tactile h-7 w-7 rounded-md border border-transparent hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] cursor-pointer transition-colors"
                >
                  <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: getShapePreviewIconSvg(item) }} />
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredByCategory.map((group) => (
          <div key={group.id}>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-0.5 mb-1.5">
              {pick(group.label, group.id)}
            </div>
            <div className="grid grid-cols-10 gap-1">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={pick(`${item.label} (${item.enLabel})`, item.enLabel)}
                  aria-label={pick(`${item.label} (${item.enLabel})`, item.enLabel)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handlePick(item)}
                  className="m3-tactile h-7 w-7 rounded-md border border-transparent hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] cursor-pointer transition-colors"
                >
                  <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: getShapePreviewIconSvg(item) }} />
                </button>
              ))}
            </div>
          </div>
        ))}

        {filteredByCategory.length === 0 && (
          <div className="py-6 text-center text-xs text-[var(--m3-on-surface-variant)]">
            {t('shapes.noResults', { query })}
          </div>
        )}
      </div>

      {/* Sticky Footer: New Drawing Canvas */}
      <div className="shrink-0 p-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]">
        <button
          type="button"
          onClick={onOpenDrawingCanvas}
          className="m3-tactile w-full h-9 px-3 rounded-xl bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] text-xs font-semibold text-[var(--m3-primary)] flex items-center justify-center gap-2 cursor-pointer"
        >
          <Frame className="w-4 h-4 shrink-0" />
          <span>{t('shapes.newCanvas')}</span>
        </button>
      </div>
    </div>
  );
};

/* ================= INTERACTIVE DRAWING CANVAS COMPOSER MODAL ================= */
const CANVAS_FILL_SWATCHES = ['#EDF2FA', '#FEF3C7', '#DCFCE7', '#FCE7F3', '#EDE9FE', '#FFFFFF'];
const CANVAS_STROKE_SWATCHES = ['#0B57D0', '#146C2E', '#D97706', '#9C2B2E', '#6750A4', '#0F172A'];
const QUICK_CANVAS_SHAPES: ExtendedShapeKind[] = [
  'flow-terminator',
  'flow-process',
  'flow-decision',
  'flow-data',
  'flow-magnetic-disk',
  'basic-round-rect',
  'basic-oval',
  'ba-right',
  'ba-down',
  'call-round-rect',
  'line-arrow',
  'star-5',
];

const DEFAULT_CANVAS_ITEMS: CanvasShapeNode[] = [
  { id: 'c1', kind: 'flow-terminator', x: 36, y: 112, w: 124, h: 58, text: 'Mulai', fill: '#EDF2FA', stroke: '#0B57D0', strokeWidth: 2, dashStyle: 'solid' },
  { id: 'c2', kind: 'ba-right', x: 168, y: 121, w: 54, h: 40, text: '', fill: '#D3E3FD', stroke: '#0B57D0', strokeWidth: 1.8, dashStyle: 'solid' },
  { id: 'c3', kind: 'flow-process', x: 230, y: 108, w: 146, h: 66, text: 'Proses Data', fill: '#DCFCE7', stroke: '#146C2E', strokeWidth: 2, dashStyle: 'solid' },
  { id: 'c4', kind: 'ba-right', x: 384, y: 121, w: 54, h: 40, text: '', fill: '#D3E3FD', stroke: '#0B57D0', strokeWidth: 1.8, dashStyle: 'solid' },
  { id: 'c5', kind: 'flow-decision', x: 446, y: 92, w: 138, h: 98, text: 'Valid?', fill: '#FEF3C7', stroke: '#D97706', strokeWidth: 2, dashStyle: 'solid' },
];

interface DrawingCanvasModalProps {
  open: boolean;
  initialConfig?: DrawingCanvasConfig | null;
  onClose: () => void;
  onInsert: (html: string, isEdit: boolean) => void;
}

export const DrawingCanvasModal: React.FC<DrawingCanvasModalProps> = ({
  open,
  initialConfig,
  onClose,
  onInsert,
}) => {
  const { t, pick } = useI18n();
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<CanvasShapeNode[]>(DEFAULT_CANVAS_ITEMS);
  const [selectedId, setSelectedId] = useState<string | null>('c3');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialConfig) {
      setTitle(initialConfig.title || '');
      setItems(initialConfig.items.length > 0 ? initialConfig.items : DEFAULT_CANVAS_ITEMS);
      setSelectedId(initialConfig.items[0]?.id || null);
    } else {
      setTitle('');
      setItems(DEFAULT_CANVAS_ITEMS.map((it) => ({ ...it })));
      setSelectedId('c3');
    }
  }, [open, initialConfig]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const selected = items.find((i) => i.id === selectedId) || null;
  const W = 620;
  const H = 300;

  const toSvgCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * H,
    };
  };

  const handlePointerDownItem = (
    e: React.PointerEvent,
    item: CanvasShapeNode,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setSelectedId(item.id);
    const pt = toSvgCoords(e.clientX, e.clientY);
    dragRef.current = {
      id: item.id,
      mode,
      startX: pt.x,
      startY: pt.y,
      origX: item.x,
      origY: item.y,
      origW: item.w,
      origH: item.h,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    const dx = pt.x - d.startX;
    const dy = pt.y - d.startY;
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== d.id) return it;
        if (d.mode === 'move') {
          return {
            ...it,
            x: Math.max(4, Math.min(W - it.w - 4, Math.round(d.origX + dx))),
            y: Math.max(4, Math.min(H - it.h - 4, Math.round(d.origY + dy))),
          };
        }
        return {
          ...it,
          w: Math.max(36, Math.min(W - it.x - 4, Math.round(d.origW + dx))),
          h: Math.max(26, Math.min(H - it.y - 4, Math.round(d.origH + dy))),
        };
      })
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const addShapeToCanvas = (kind: ExtendedShapeKind) => {
    const def = resolveShapeDef(kind);
    const id = `c-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const offset = (items.length % 6) * 18;
    const newNode: CanvasShapeNode = {
      id,
      kind,
      x: Math.min(W - 140, 48 + offset),
      y: Math.min(H - 80, 32 + offset),
      w: def.isLine ? 90 : 126,
      h: def.isLine ? 44 : 64,
      text: def.defaultText,
      fill: '#EDF2FA',
      stroke: '#0B57D0',
      strokeWidth: 2,
      dashStyle: 'solid',
    };
    setItems((prev) => [...prev, newNode]);
    setSelectedId(id);
  };

  const updateSelected = (patch: Partial<CanvasShapeNode>) => {
    if (!selectedId) return;
    setItems((prev) => prev.map((it) => (it.id === selectedId ? { ...it, ...patch } : it)));
  };

  const handleSave = () => {
    const html = buildDrawingCanvasHtml({ title, width: W, height: H, showGrid: false, items });
    onInsert(html, Boolean(initialConfig));
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={t('canvas.aria')}
    >
      <div className="m3-modal-animate w-full max-w-[820px] max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]">
        <div className="shrink-0 px-5 py-3.5 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <Frame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold">{t('canvas.title')}</h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                {t('canvas.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('canvas.closeAria')}
            className="m3-tactile h-9 w-9 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
          {/* Quick Shape Adder Strip */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
            <span className="text-[11px] font-bold text-[var(--m3-on-surface-variant)] px-1 flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> {t('canvas.addShape')}
            </span>
            {QUICK_CANVAS_SHAPES.map((k) => {
              const def = resolveShapeDef(k);
              return (
                <button
                  key={k}
                  type="button"
                  title={t('canvas.addShapeTitle', { label: pick(def.label, def.enLabel) })}
                  onClick={() => addShapeToCanvas(k)}
                  className="m3-tactile h-8 w-8 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)] hover:bg-[var(--m3-secondary-container)] flex items-center justify-center text-[var(--m3-on-surface)] cursor-pointer"
                >
                  <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: getShapePreviewIconSvg(def) }} />
                </button>
              );
            })}
          </div>

          {/* Interactive SVG Drawing Board */}
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white p-2 overflow-hidden">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onClick={() => setSelectedId(null)}
              className="w-full h-auto max-h-[300px] touch-none select-none cursor-default"
              style={{
                backgroundImage:
                  'radial-gradient(circle, #CBD5E1 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            >
              {items.map((item) => {
                const def = resolveShapeDef(item.kind);
                const sx = item.w / 100;
                const sy = item.h / 100;
                const dashAttr =
                  item.dashStyle === 'dashed'
                    ? ' stroke-dasharray="6 4"'
                    : item.dashStyle === 'dotted'
                      ? ' stroke-dasharray="2 3"'
                      : '';
                const swScaled = Math.max(0.8, item.strokeWidth / Math.min(sx, sy));
                const prims = def.renderPrimitives(
                  def.isLine ? 'none' : item.fill,
                  item.stroke,
                  swScaled,
                  dashAttr
                );
                const isSel = item.id === selectedId;
                return (
                  <g
                    key={item.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(item.id);
                    }}
                    onPointerDown={(e) => handlePointerDownItem(e, item, 'move')}
                    className="cursor-move"
                  >
                    <g
                      transform={`translate(${item.x},${item.y}) scale(${sx},${sy})`}
                      dangerouslySetInnerHTML={{ __html: prims }}
                    />
                    {item.text && !def.isLine && (
                      <text
                        x={item.x + item.w / 2}
                        y={item.y + item.h * (def.category === 'Callouts' ? 0.44 : 0.54)}
                        textAnchor="middle"
                        fontFamily="Times New Roman, serif"
                        fontSize="12.5"
                        fontWeight="bold"
                        fill="#0F172A"
                        pointerEvents="none"
                      >
                        {item.text.slice(0, 28)}
                      </text>
                    )}
                    {isSel && (
                      <>
                        <rect
                          x={item.x - 2}
                          y={item.y - 2}
                          width={item.w + 4}
                          height={item.h + 4}
                          fill="none"
                          stroke="#0B57D0"
                          strokeWidth="1.5"
                          strokeDasharray="4 2"
                          pointerEvents="none"
                        />
                        <rect
                          x={item.x + item.w - 5}
                          y={item.y + item.h - 5}
                          width={10}
                          height={10}
                          rx="2"
                          fill="#0B57D0"
                          stroke="#FFFFFF"
                          strokeWidth="1.5"
                          className="cursor-nwse-resize"
                          onPointerDown={(e) => handlePointerDownItem(e, item, 'resize')}
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Shape Properties Inspector */}
          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-3 flex flex-wrap items-center gap-3">
            {selected ? (
              <>
                <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
                  <Move className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" />
                  <input
                    type="text"
                    value={selected.text}
                    onChange={(e) => updateSelected({ text: e.target.value })}
                    placeholder={t('canvas.shapeTextPlaceholder')}
                    aria-label={t('canvas.shapeTextAria')}
                    className="flex-1 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5 text-xs"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10.5px] font-semibold text-[var(--m3-on-surface-variant)]">{t('canvas.fillLabel')}</span>
                  {CANVAS_FILL_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateSelected({ fill: hex })}
                      aria-label={t('canvas.fillAria', { hex })}
                      className={`w-5 h-5 rounded-full border cursor-pointer ${selected.fill === hex ? 'ring-2 ring-[var(--m3-primary)]' : 'border-black/20'}`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10.5px] font-semibold text-[var(--m3-on-surface-variant)]">{t('canvas.strokeLabel')}</span>
                  {CANVAS_STROKE_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateSelected({ stroke: hex })}
                      aria-label={t('canvas.strokeAria', { hex })}
                      className={`w-5 h-5 rounded-full border cursor-pointer ${selected.stroke === hex ? 'ring-2 ring-[var(--m3-primary)]' : 'border-black/20'}`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <select
                  aria-label={t('canvas.dashAria')}
                  value={selected.dashStyle}
                  onChange={(e) => updateSelected({ dashStyle: e.target.value as ShapeDashStyle })}
                  className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2 text-xs font-semibold cursor-pointer"
                >
                  <option value="solid">{t('canvas.dashSolid')}</option>
                  <option value="dashed">{t('canvas.dashDashed')}</option>
                  <option value="dotted">{t('canvas.dashDotted')}</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setItems((prev) => prev.filter((it) => it.id !== selected.id));
                    setSelectedId(null);
                  }}
                  className="m3-tactile h-8 px-2.5 rounded-lg border border-red-200 dark:border-red-800/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> {t('common.delete')}
                </button>
              </>
            ) : (
              <span className="text-xs text-[var(--m3-on-surface-variant)]">
                {t('canvas.hint')}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="canvas-caption" className="text-xs font-semibold text-[var(--m3-on-surface-variant)] shrink-0">
              {t('canvas.captionLabel')}
            </label>
            <input
              id="canvas-caption"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('canvas.captionPlaceholder')}
              className="flex-1 h-8 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-3 text-xs"
            />
          </div>
        </div>

        <div className="shrink-0 px-5 py-3 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
            {t('canvas.countLabel', { count: items.length })}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Shapes className="w-4 h-4" />
              {initialConfig ? t('canvas.updateBtn') : t('canvas.insertBtn')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= FREEFORM / SCRIBBLE DRAWING MODAL ================= */
interface FreeformScribbleModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (html: string) => void;
}

export const FreeformScribbleModal: React.FC<FreeformScribbleModalProps> = ({
  open,
  onClose,
  onInsert,
}) => {
  const { t } = useI18n();
  const [strokes, setStrokes] = useState<Array<{ color: string; width: number; pts: Array<[number, number]> }>>([]);
  const [strokeColor, setStrokeColor] = useState('#0B57D0');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const drawingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setStrokes([]);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const W = 480;
  const H = 220;

  const getPt = (e: React.PointerEvent): [number, number] => {
    const rect = svgRef.current!.getBoundingClientRect();
    return [
      Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * W * 10) / 10,
      Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * H * 10) / 10,
    ];
  };

  const handleDown = (e: React.PointerEvent) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPt(e);
    setStrokes((prev) => [...prev, { color: strokeColor, width: strokeWidth, pts: [pt] }]);
  };

  const handleMove = (e: React.PointerEvent) => {
    if (!drawingRef.current) return;
    const pt = getPt(e);
    setStrokes((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      return [...prev.slice(0, -1), { ...last, pts: [...last.pts, pt] }];
    });
  };

  const handleUp = () => {
    drawingRef.current = false;
  };

  const handleInsert = () => {
    if (strokes.length === 0) return;
    const paths = strokes
      .filter((s) => s.pts.length > 0)
      .map((s) => {
        const d = s.pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
        return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${paths}</svg>`;
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    onInsert(
      `<figure class="academic-shape" data-shape-kind="line-freeform" data-shape-stroke="${strokeColor}"><img src="${dataUri}" alt="Coretan Bebas (Scribble)" style="width:70%;max-width:460px;height:auto;" /></figure><p><br/></p>`
    );
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={t('freeform.aria')}
    >
      <div className="m3-modal-animate w-full max-w-lg max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]">
        <div className="shrink-0 px-5 py-3.5 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
              <PenTool className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold">{t('freeform.title')}</h3>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)]">{t('freeform.subtitle')}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label={t('common.close')} className="h-8 w-8 rounded-full flex items-center justify-center hover:bg-[var(--m3-surface-container-high)] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              {CANVAS_STROKE_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setStrokeColor(c)}
                  aria-label={t('freeform.penColorAria', { hex: c })}
                  className={`w-6 h-6 rounded-full border cursor-pointer ${strokeColor === c ? 'ring-2 ring-[var(--m3-primary)] ring-offset-1' : 'border-black/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label={t('freeform.strokeWidthAria')}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)] px-2 text-xs font-semibold cursor-pointer"
              >
                <option value={1.5}>{t('freeform.thin')}</option>
                <option value={3}>{t('freeform.medium')}</option>
                <option value={5}>{t('freeform.thick')}</option>
              </select>
              <button
                type="button"
                onClick={() => setStrokes([])}
                className="m3-tactile h-8 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" /> {t('freeform.clear')}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white overflow-hidden">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerCancel={handleUp}
              className="w-full h-[220px] touch-none cursor-crosshair"
            >
              {strokes.map((st, idx) => (
                <path
                  key={idx}
                  d={st.pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ')}
                  fill="none"
                  stroke={st.color}
                  strokeWidth={st.width}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}
            </svg>
          </div>
        </div>

        <div className="shrink-0 px-5 py-3 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex justify-end gap-2">
          <button type="button" onClick={onClose} className="m3-tactile h-9 px-4 rounded-full text-xs font-semibold hover:bg-[var(--m3-surface-container)] cursor-pointer">
            {t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={strokes.length === 0}
            onClick={handleInsert}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold disabled:opacity-40 cursor-pointer"
          >
            {t('freeform.insertBtn')}
          </button>
        </div>
      </div>
    </div>
  );
};
