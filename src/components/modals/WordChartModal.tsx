import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart2,
  BarChart3,
  Clock,
  Filter,
  Grid2x2,
  Layers,
  LineChart,
  PieChart,
  Plus,
  Radar,
  ScatterChart,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';

export type ChartCategoryId =
  | 'recent'
  | 'column'
  | 'line'
  | 'pie'
  | 'bar'
  | 'area'
  | 'scatter'
  | 'radar'
  | 'treemap'
  | 'histogram'
  | 'waterfall'
  | 'funnel'
  | 'combo';

export type ChartSubtypeId =
  | 'column-clustered'
  | 'column-stacked'
  | 'column-100'
  | 'column-3d'
  | 'line-basic'
  | 'line-markers'
  | 'line-smooth'
  | 'line-stacked'
  | 'pie-basic'
  | 'pie-doughnut'
  | 'pie-exploded'
  | 'bar-clustered'
  | 'bar-stacked'
  | 'bar-100'
  | 'area-basic'
  | 'area-stacked'
  | 'area-100'
  | 'scatter-basic'
  | 'scatter-smooth'
  | 'scatter-bubble'
  | 'radar-basic'
  | 'radar-filled'
  | 'treemap-basic'
  | 'histogram-basic'
  | 'histogram-pareto'
  | 'waterfall-basic'
  | 'funnel-basic'
  | 'combo-col-line'
  | 'combo-stacked-line';

export interface ChartDataRow {
  category: string;
  values: number[];
}

export interface ChartConfig {
  category: Exclude<ChartCategoryId, 'recent'>;
  subtype: ChartSubtypeId;
  title: string;
  paletteId: string;
  showLegend: boolean;
  showLabels: boolean;
  seriesNames: string[];
  rows: ChartDataRow[];
}

export const CHART_PALETTES: Array<{ id: string; label: string; colors: string[] }> = [
  { id: 'academic-blue', label: 'Biru Akademik', colors: ['#0B57D0', '#3B82F6', '#06B6D4', '#1E3A8A', '#60A5FA', '#0284C7'] },
  { id: 'office-color', label: 'Warna-Warni Office', colors: ['#4472C4', '#ED7D31', '#70AD47', '#FFC000', '#5B9BD5', '#9C4146'] },
  { id: 'emerald-nature', label: 'Hijau Zamrud', colors: ['#146C2E', '#22C55E', '#0D9488', '#84CC16', '#047857', '#65A30D'] },
  { id: 'warm-editorial', label: 'Hangat Editorial', colors: ['#9C2B2E', '#EA580C', '#D97706', '#BE185D', '#F59E0B', '#7C2D12'] },
  { id: 'mono-slate', label: 'Monokrom Elegan', colors: ['#0F172A', '#334155', '#64748B', '#94A3B8', '#1E293B', '#475569'] },
];

interface SubtypeMeta {
  id: ChartSubtypeId;
  category: Exclude<ChartCategoryId, 'recent'>;
  label: string;
  miniSvg: string;
}

const CHART_SUBTYPES: SubtypeMeta[] = [
  // Column
  { id: 'column-clustered', category: 'column', label: 'Clustered Column', miniSvg: '<rect x="5" y="14" width="6" height="16" fill="#0B57D0"/><rect x="12" y="9" width="6" height="21" fill="#ED7D31"/><rect x="21" y="11" width="6" height="19" fill="#0B57D0"/><rect x="28" y="6" width="6" height="24" fill="#ED7D31"/>' },
  { id: 'column-stacked', category: 'column', label: 'Stacked Column', miniSvg: '<rect x="6" y="18" width="9" height="12" fill="#0B57D0"/><rect x="6" y="10" width="9" height="8" fill="#ED7D31"/><rect x="22" y="15" width="9" height="15" fill="#0B57D0"/><rect x="22" y="5" width="9" height="10" fill="#ED7D31"/>' },
  { id: 'column-100', category: 'column', label: '100% Stacked Column', miniSvg: '<rect x="6" y="16" width="9" height="14" fill="#0B57D0"/><rect x="6" y="6" width="9" height="10" fill="#ED7D31"/><rect x="22" y="12" width="9" height="18" fill="#0B57D0"/><rect x="22" y="6" width="9" height="6" fill="#ED7D31"/>' },
  { id: 'column-3d', category: 'column', label: '3D Clustered Column', miniSvg: '<rect x="5" y="13" width="8" height="17" fill="#0B57D0"/><polygon points="5,13 9,10 17,10 13,13" fill="#60A5FA"/><polygon points="13,13 17,10 17,27 13,30" fill="#1E3A8A"/><rect x="21" y="8" width="8" height="22" fill="#ED7D31"/><polygon points="21,8 25,5 33,5 29,8" fill="#FDBA74"/>' },
  // Line
  { id: 'line-basic', category: 'line', label: 'Line', miniSvg: '<polyline points="4,26 14,16 24,20 34,8" fill="none" stroke="#0B57D0" stroke-width="2.5"/><polyline points="4,22 14,24 24,13 34,16" fill="none" stroke="#ED7D31" stroke-width="2.5"/>' },
  { id: 'line-markers', category: 'line', label: 'Line with Markers', miniSvg: '<polyline points="5,25 15,14 25,19 34,8" fill="none" stroke="#0B57D0" stroke-width="2"/><circle cx="5" cy="25" r="2.5" fill="#0B57D0"/><circle cx="15" cy="14" r="2.5" fill="#0B57D0"/><circle cx="25" cy="19" r="2.5" fill="#0B57D0"/><circle cx="34" cy="8" r="2.5" fill="#0B57D0"/>' },
  { id: 'line-smooth', category: 'line', label: 'Smooth Spline', miniSvg: '<path d="M 4 26 C 12 26, 12 12, 20 15 C 28 18, 28 7, 35 8" fill="none" stroke="#0B57D0" stroke-width="2.5"/><path d="M 4 20 C 12 22, 16 26, 22 16 C 28 8, 30 14, 35 16" fill="none" stroke="#70AD47" stroke-width="2"/>' },
  { id: 'line-stacked', category: 'line', label: 'Stacked Line', miniSvg: '<polyline points="4,26 15,21 25,22 35,18" fill="none" stroke="#0B57D0" stroke-width="2.2"/><polyline points="4,18 15,12 25,13 35,7" fill="none" stroke="#ED7D31" stroke-width="2.2"/>' },
  // Pie
  { id: 'pie-basic', category: 'pie', label: 'Pie', miniSvg: '<circle cx="19" cy="18" r="12" fill="#0B57D0"/><path d="M 19 18 L 19 6 A 12 12 0 0 1 31 18 Z" fill="#ED7D31"/><path d="M 19 18 L 31 18 A 12 12 0 0 1 19 30 Z" fill="#70AD47"/>' },
  { id: 'pie-doughnut', category: 'pie', label: 'Doughnut', miniSvg: '<circle cx="19" cy="18" r="12" fill="#0B57D0"/><path d="M 19 18 L 19 6 A 12 12 0 0 1 31 18 Z" fill="#ED7D31"/><circle cx="19" cy="18" r="5.5" fill="#FFFFFF"/>' },
  { id: 'pie-exploded', category: 'pie', label: 'Exploded Pie', miniSvg: '<path d="M 18 18 L 18 7 A 11 11 0 1 0 29 18 Z" fill="#0B57D0"/><path d="M 21 16 L 21 5 A 11 11 0 0 1 32 16 Z" fill="#ED7D31"/>' },
  // Bar
  { id: 'bar-clustered', category: 'bar', label: 'Clustered Bar', miniSvg: '<rect x="5" y="6" width="22" height="5" fill="#0B57D0"/><rect x="5" y="12" width="16" height="5" fill="#ED7D31"/><rect x="5" y="20" width="28" height="5" fill="#0B57D0"/><rect x="5" y="26" width="20" height="5" fill="#ED7D31"/>' },
  { id: 'bar-stacked', category: 'bar', label: 'Stacked Bar', miniSvg: '<rect x="5" y="8" width="14" height="7" fill="#0B57D0"/><rect x="19" y="8" width="11" height="7" fill="#ED7D31"/><rect x="5" y="19" width="18" height="7" fill="#0B57D0"/><rect x="23" y="19" width="10" height="7" fill="#ED7D31"/>' },
  { id: 'bar-100', category: 'bar', label: '100% Stacked Bar', miniSvg: '<rect x="5" y="8" width="16" height="7" fill="#0B57D0"/><rect x="21" y="8" width="13" height="7" fill="#ED7D31"/><rect x="5" y="19" width="21" height="7" fill="#0B57D0"/><rect x="26" y="19" width="8" height="7" fill="#ED7D31"/>' },
  // Area
  { id: 'area-basic', category: 'area', label: 'Area', miniSvg: '<polygon points="4,29 4,18 14,12 24,16 35,7 35,29" fill="#0B57D0" fill-opacity="0.45"/><polygon points="4,29 4,23 14,19 24,22 35,16 35,29" fill="#ED7D31" fill-opacity="0.55"/>' },
  { id: 'area-stacked', category: 'area', label: 'Stacked Area', miniSvg: '<polygon points="4,29 4,16 15,10 25,12 35,6 35,29" fill="#ED7D31" fill-opacity="0.7"/><polygon points="4,29 4,22 15,18 25,20 35,16 35,29" fill="#0B57D0" fill-opacity="0.85"/>' },
  { id: 'area-100', category: 'area', label: '100% Stacked Area', miniSvg: '<rect x="4" y="6" width="31" height="23" fill="#ED7D31" fill-opacity="0.65"/><polygon points="4,29 4,17 15,20 25,14 35,18 35,29" fill="#0B57D0" fill-opacity="0.85"/>' },
  // Scatter
  { id: 'scatter-basic', category: 'scatter', label: 'X Y Scatter', miniSvg: '<circle cx="9" cy="24" r="2.5" fill="#0B57D0"/><circle cx="15" cy="18" r="2.5" fill="#0B57D0"/><circle cx="22" cy="14" r="2.5" fill="#ED7D31"/><circle cx="30" cy="9" r="2.5" fill="#ED7D31"/><circle cx="26" cy="21" r="2.5" fill="#70AD47"/>' },
  { id: 'scatter-smooth', category: 'scatter', label: 'Scatter Smooth Lines', miniSvg: '<path d="M 7 25 Q 16 14 23 17 T 33 8" fill="none" stroke="#0B57D0" stroke-width="2"/><circle cx="7" cy="25" r="2" fill="#0B57D0"/><circle cx="23" cy="17" r="2" fill="#0B57D0"/><circle cx="33" cy="8" r="2" fill="#0B57D0"/>' },
  { id: 'scatter-bubble', category: 'scatter', label: 'Bubble Chart', miniSvg: '<circle cx="11" cy="22" r="4.5" fill="#0B57D0" fill-opacity="0.65"/><circle cx="21" cy="14" r="6" fill="#ED7D31" fill-opacity="0.65"/><circle cx="30" cy="21" r="3.5" fill="#70AD47" fill-opacity="0.65"/>' },
  // Radar
  { id: 'radar-basic', category: 'radar', label: 'Radar', miniSvg: '<polygon points="19,5 31,14 27,28 11,28 7,14" fill="none" stroke="#CBD5E1" stroke-width="1"/><polygon points="19,8 28,15 24,25 13,24 11,14" fill="none" stroke="#0B57D0" stroke-width="2"/>' },
  { id: 'radar-filled', category: 'radar', label: 'Filled Radar', miniSvg: '<polygon points="19,5 31,14 27,28 11,28 7,14" fill="none" stroke="#CBD5E1" stroke-width="1"/><polygon points="19,8 28,15 24,25 13,24 11,14" fill="#0B57D0" fill-opacity="0.35" stroke="#0B57D0" stroke-width="1.8"/>' },
  // Treemap
  { id: 'treemap-basic', category: 'treemap', label: 'Treemap', miniSvg: '<rect x="4" y="6" width="18" height="23" fill="#0B57D0" stroke="#FFF"/><rect x="22" y="6" width="13" height="13" fill="#ED7D31" stroke="#FFF"/><rect x="22" y="19" width="13" height="10" fill="#70AD47" stroke="#FFF"/>' },
  // Histogram
  { id: 'histogram-basic', category: 'histogram', label: 'Histogram', miniSvg: '<rect x="5" y="18" width="7" height="12" fill="#0B57D0" stroke="#FFF"/><rect x="12" y="8" width="7" height="22" fill="#0B57D0" stroke="#FFF"/><rect x="19" y="12" width="7" height="18" fill="#0B57D0" stroke="#FFF"/><rect x="26" y="21" width="7" height="9" fill="#0B57D0" stroke="#FFF"/>' },
  { id: 'histogram-pareto', category: 'histogram', label: 'Pareto', miniSvg: '<rect x="5" y="8" width="7" height="22" fill="#0B57D0" stroke="#FFF"/><rect x="12" y="14" width="7" height="16" fill="#0B57D0" stroke="#FFF"/><rect x="19" y="20" width="7" height="10" fill="#0B57D0" stroke="#FFF"/><polyline points="8,16 15,11 22,8 30,6" fill="none" stroke="#ED7D31" stroke-width="2"/>' },
  // Waterfall
  { id: 'waterfall-basic', category: 'waterfall', label: 'Waterfall', miniSvg: '<rect x="5" y="16" width="6" height="14" fill="#0B57D0"/><rect x="13" y="10" width="6" height="6" fill="#70AD47"/><rect x="21" y="10" width="6" height="8" fill="#DC2626"/><rect x="29" y="18" width="6" height="12" fill="#334155"/>' },
  // Funnel
  { id: 'funnel-basic', category: 'funnel', label: 'Funnel', miniSvg: '<rect x="4" y="6" width="30" height="5" rx="1" fill="#0B57D0"/><rect x="8" y="13" width="22" height="5" rx="1" fill="#3B82F6"/><rect x="12" y="20" width="14" height="5" rx="1" fill="#60A5FA"/><rect x="15" y="27" width="8" height="4" rx="1" fill="#93C5FD"/>' },
  // Combo
  { id: 'combo-col-line', category: 'combo', label: 'Clustered Column - Line', miniSvg: '<rect x="5" y="16" width="6" height="14" fill="#0B57D0"/><rect x="16" y="11" width="6" height="19" fill="#0B57D0"/><rect x="27" y="14" width="6" height="16" fill="#0B57D0"/><polyline points="8,14 19,8 30,11" fill="none" stroke="#ED7D31" stroke-width="2.2"/>' },
  { id: 'combo-stacked-line', category: 'combo', label: 'Stacked Column - Line', miniSvg: '<rect x="6" y="19" width="8" height="11" fill="#0B57D0"/><rect x="6" y="13" width="8" height="6" fill="#60A5FA"/><rect x="22" y="15" width="8" height="15" fill="#0B57D0"/><rect x="22" y="8" width="8" height="7" fill="#60A5FA"/><polyline points="10,12 26,7" fill="none" stroke="#ED7D31" stroke-width="2.2"/>' },
];

const CHART_CATEGORIES: Array<{ id: ChartCategoryId; label: string; icon: React.ReactNode }> = [
  { id: 'recent', label: 'Recent', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'column', label: 'Column', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: 'line', label: 'Line', icon: <LineChart className="w-3.5 h-3.5" /> },
  { id: 'pie', label: 'Pie', icon: <PieChart className="w-3.5 h-3.5" /> },
  { id: 'bar', label: 'Bar', icon: <BarChart2 className="w-3.5 h-3.5 rotate-90" /> },
  { id: 'area', label: 'Area', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'scatter', label: 'X Y (Scatter)', icon: <ScatterChart className="w-3.5 h-3.5" /> },
  { id: 'radar', label: 'Radar', icon: <Radar className="w-3.5 h-3.5" /> },
  { id: 'treemap', label: 'Treemap', icon: <Grid2x2 className="w-3.5 h-3.5" /> },
  { id: 'histogram', label: 'Histogram', icon: <BarChart2 className="w-3.5 h-3.5" /> },
  { id: 'waterfall', label: 'Waterfall', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: 'funnel', label: 'Funnel', icon: <Filter className="w-3.5 h-3.5" /> },
  { id: 'combo', label: 'Combo', icon: <TrendingUp className="w-3.5 h-3.5" /> },
];

const RECENT_CHARTS_KEY = 'awandocs_recent_charts_v1';

function loadRecentChartSubtypes(): ChartSubtypeId[] {
  if (typeof window === 'undefined') return ['column-clustered', 'line-markers', 'pie-basic'];
  try {
    const raw = window.localStorage.getItem(RECENT_CHARTS_KEY);
    if (!raw) return ['column-clustered', 'line-markers', 'pie-basic'];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return ['column-clustered', 'line-markers', 'pie-basic'];
    const valid = new Set(CHART_SUBTYPES.map((s) => s.id));
    return parsed.filter((x): x is ChartSubtypeId => typeof x === 'string' && valid.has(x as ChartSubtypeId)).slice(0, 6);
  } catch {
    return ['column-clustered', 'line-markers', 'pie-basic'];
  }
}

function pushRecentChartSubtype(id: ChartSubtypeId) {
  try {
    const next = [id, ...loadRecentChartSubtypes().filter((x) => x !== id)].slice(0, 6);
    window.localStorage.setItem(RECENT_CHARTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function smoothPath(pts: Array<{ x: number; y: number }>): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const cx = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function buildChartSvgDataUrl(cfg: ChartConfig): string {
  const palette = CHART_PALETTES.find((p) => p.id === cfg.paletteId) || CHART_PALETTES[0];
  const colors = palette.colors;
  const rows = cfg.rows.length > 0 ? cfg.rows : [{ category: 'Kategori 1', values: [40, 30, 20] }];
  const sNames = cfg.seriesNames.length > 0 ? cfg.seriesNames : ['Seri 1'];
  const sCount = Math.max(1, sNames.length);

  const W = 580;
  const H = 300;
  const titleSvg = `<text x="${W / 2}" y="25" text-anchor="middle" font-family="Times New Roman, serif" font-size="14" font-weight="bold" fill="#0F172A">${esc(cfg.title || 'Judul Grafik')}</text>`;

  const legendSvg = (items: Array<{ label: string; color: string }>) => {
    if (!cfg.showLegend || items.length === 0) return '';
    const itemW = Math.min(115, Math.floor((W - 40) / items.length));
    const startX = Math.max(20, Math.round((W - itemW * items.length) / 2));
    return items
      .map((it, i) => {
        const x = startX + i * itemW;
        return `<rect x="${x}" y="${H - 22}" width="10" height="10" rx="2" fill="${it.color}"/><text x="${x + 14}" y="${H - 13}" font-family="Arial, sans-serif" font-size="10" fill="#334155">${esc(it.label.slice(0, 14))}</text>`;
      })
      .join('');
  };

  // 1. PIE / DOUGHNUT / EXPLODED
  if (cfg.category === 'pie') {
    const vals = rows.map((r) => Math.max(0, r.values[0] ?? 0));
    const total = Math.max(1, vals.reduce((a, b) => a + b, 0));
    const cx = cfg.showLegend ? 165 : W / 2;
    const cy = 158;
    const radius = 92;
    let angle = -Math.PI / 2;
    const isDonut = cfg.subtype === 'pie-doughnut';
    const isExploded = cfg.subtype === 'pie-exploded';

    const slices = rows
      .map((row, idx) => {
        const val = vals[idx];
        const frac = val / total;
        const sweep = frac * Math.PI * 2;
        const mid = angle + sweep / 2;
        const color = colors[idx % colors.length];
        const offX = isExploded ? Math.cos(mid) * 7 : 0;
        const offY = isExploded ? Math.sin(mid) * 7 : 0;
        const scx = cx + offX;
        const scy = cy + offY;
        const x1 = scx + radius * Math.cos(angle);
        const y1 = scy + radius * Math.sin(angle);
        const end = angle + sweep;
        const x2 = scx + radius * Math.cos(end);
        const y2 = scy + radius * Math.sin(end);
        const large = sweep > Math.PI ? 1 : 0;
        const lr = isDonut ? radius * 0.72 : radius * 0.62;
        const lx = scx + lr * Math.cos(mid);
        const ly = scy + lr * Math.sin(mid);
        angle = end;
        const pct = Math.round(frac * 100);
        const shape =
          frac >= 0.999
            ? `<circle cx="${scx.toFixed(1)}" cy="${scy.toFixed(1)}" r="${radius}" fill="${color}" stroke="#FFFFFF" stroke-width="1.5"/>`
            : `<path d="M ${scx.toFixed(1)} ${scy.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${radius} ${radius} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${color}" stroke="#FFFFFF" stroke-width="1.5"/>`;
        const lbl =
          cfg.showLabels && pct >= 6
            ? `<text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" fill="#FFFFFF">${pct}%</text>`
            : '';
        return shape + lbl;
      })
      .join('');

    const hole = isDonut
      ? `<circle cx="${cx}" cy="${cy}" r="46" fill="#FFFFFF"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#334155">Total: ${total}</text>`
      : '';

    const rightLegend = cfg.showLegend
      ? rows
          .map((row, idx) => {
            const ly = 78 + idx * 23;
            const pct = Math.round((vals[idx] / total) * 100);
            return `<rect x="308" y="${ly - 10}" width="12" height="12" rx="3" fill="${colors[idx % colors.length]}"/><text x="326" y="${ly}" font-family="Times New Roman, serif" font-size="11.5" fill="#1E293B">${esc(row.category.slice(0, 20))} (${vals[idx]} · ${pct}%)</text>`;
          })
          .join('')
      : '';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${slices}${hole}${rightLegend}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 2. RADAR
  if (cfg.category === 'radar') {
    const cx = W / 2;
    const cy = 152;
    const R = 95;
    const n = Math.max(3, rows.length);
    const maxV = Math.max(1, ...rows.flatMap((r) => r.values.slice(0, sCount).map((v) => Math.max(0, v))));
    const rings = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const pts = Array.from({ length: n }, (_, i) => {
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          return `${(cx + R * f * Math.cos(a)).toFixed(1)},${(cy + R * f * Math.sin(a)).toFixed(1)}`;
        }).join(' ');
        return `<polygon points="${pts}" fill="none" stroke="#CBD5E1" stroke-width="1"/>`;
      })
      .join('');
    const axes = rows
      .map((r, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
        const x = cx + R * Math.cos(a);
        const y = cy + R * Math.sin(a);
        const lx = cx + (R + 18) * Math.cos(a);
        const ly = cy + (R + 16) * Math.sin(a);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#CBD5E1" stroke-width="1"/><text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#334155">${esc(r.category.slice(0, 12))}</text>`;
      })
      .join('');
    const filled = cfg.subtype === 'radar-filled';
    const polys = Array.from({ length: sCount }, (_, sIdx) => {
      const col = colors[sIdx % colors.length];
      const pts = rows
        .map((r, i) => {
          const v = Math.max(0, r.values[sIdx] ?? 0);
          const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const rr = (v / maxV) * R;
          return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
        })
        .join(' ');
      return `<polygon points="${pts}" fill="${col}" fill-opacity="${filled ? '0.28' : '0.06'}" stroke="${col}" stroke-width="2.2"/>`;
    }).join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${rings}${axes}${polys}${legendSvg(sNames.map((l, i) => ({ label: l, color: colors[i % colors.length] })))}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 3. TREEMAP
  if (cfg.category === 'treemap') {
    const items = rows
      .map((r, i) => ({ label: r.category, val: Math.max(1, r.values[0] ?? 10), color: colors[i % colors.length] }))
      .sort((a, b) => b.val - a.val);
    let x = 32;
    let y = 44;
    let remW = W - 64;
    let remH = H - 84;
    let remSum = items.reduce((a, b) => a + b.val, 0);
    const rects = items
      .map((it) => {
        const ratio = it.val / Math.max(1, remSum);
        remSum -= it.val;
        let rw: number;
        let rh: number;
        let rx = x;
        let ry = y;
        if (remW >= remH) {
          rw = remW * ratio;
          rh = remH;
          x += rw;
          remW -= rw;
        } else {
          rw = remW;
          rh = remH * ratio;
          y += rh;
          remH -= rh;
        }
        const lbl =
          rw > 42 && rh > 26
            ? `<text x="${(rx + 8).toFixed(1)}" y="${(ry + 18).toFixed(1)}" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">${esc(it.label.slice(0, 14))}</text>${cfg.showLabels ? `<text x="${(rx + 8).toFixed(1)}" y="${(ry + 33).toFixed(1)}" font-family="Arial, sans-serif" font-size="10" fill="#FFFFFF" opacity="0.9">${it.val}</text>` : ''}`
            : '';
        return `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${Math.max(4, rw).toFixed(1)}" height="${Math.max(4, rh).toFixed(1)}" rx="4" fill="${it.color}" stroke="#FFFFFF" stroke-width="2"/>${lbl}`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${rects}${legendSvg(items.slice(0, 5).map((i) => ({ label: i.label, color: i.color })))}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 4. FUNNEL
  if (cfg.category === 'funnel') {
    const vals = rows.map((r) => Math.max(0, r.values[0] ?? 0));
    const maxV = Math.max(1, ...vals);
    const topY = 48;
    const availH = H - 92;
    const barH = Math.min(38, Math.floor(availH / rows.length) - 6);
    const maxW = 360;
    const cx = W / 2 + 45;
    const body = rows
      .map((r, i) => {
        const bw = Math.max(36, (vals[i] / maxV) * maxW);
        const y = topY + i * (barH + 6);
        const x = cx - bw / 2;
        return `<text x="115" y="${(y + barH / 2 + 4).toFixed(1)}" text-anchor="end" font-family="Times New Roman, serif" font-size="11.5" fill="#1E293B">${esc(r.category.slice(0, 14))}</text><rect x="${x.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="${barH}" rx="4" fill="${colors[i % colors.length]}"/>${cfg.showLabels ? `<text x="${cx}" y="${(y + barH / 2 + 4).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">${vals[i]}</text>` : ''}`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${body}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 5. HORIZONTAL BAR
  if (cfg.category === 'bar') {
    const left = 96;
    const right = W - 30;
    const top = 46;
    const bottom = H - 52;
    const plotW = right - left;
    const plotH = bottom - top;
    const isStacked = cfg.subtype === 'bar-stacked' || cfg.subtype === 'bar-100';
    const is100 = cfg.subtype === 'bar-100';
    const maxV = is100
      ? 100
      : Math.max(
          1,
          ...rows.map((r) =>
            isStacked
              ? r.values.slice(0, sCount).reduce((a, b) => a + Math.max(0, b), 0)
              : Math.max(...r.values.slice(0, sCount).map((v) => Math.max(0, v)))
          )
        );
    const grid = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const gx = left + f * plotW;
        const lbl = is100 ? `${Math.round(f * 100)}%` : String(Math.round(maxV * f));
        return `<line x1="${gx.toFixed(1)}" y1="${top}" x2="${gx.toFixed(1)}" y2="${bottom}" stroke="#E2E8F0" stroke-width="1"/><text x="${gx.toFixed(1)}" y="${bottom + 15}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" fill="#64748B">${lbl}</text>`;
      })
      .join('');
    const rowStep = plotH / rows.length;
    const bars = rows
      .map((r, rIdx) => {
        const yCenter = top + rIdx * rowStep + rowStep / 2;
        const catLbl = `<text x="${left - 8}" y="${(yCenter + 4).toFixed(1)}" text-anchor="end" font-family="Times New Roman, serif" font-size="11" fill="#1E293B">${esc(r.category.slice(0, 12))}</text>`;
        if (isStacked) {
          const sum = Math.max(1, r.values.slice(0, sCount).reduce((a, b) => a + Math.max(0, b), 0));
          const bh = Math.min(26, rowStep * 0.62);
          let cursor = left;
          const segs = Array.from({ length: sCount }, (_, sIdx) => {
            const raw = Math.max(0, r.values[sIdx] ?? 0);
            const val = is100 ? (raw / sum) * 100 : raw;
            const bw = (val / maxV) * plotW;
            const seg = `<rect x="${cursor.toFixed(1)}" y="${(yCenter - bh / 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${colors[sIdx % colors.length]}"/>`;
            cursor += bw;
            return seg;
          }).join('');
          return catLbl + segs;
        }
        const bh = Math.min(18, (rowStep * 0.72) / sCount);
        const startY = yCenter - (bh * sCount) / 2;
        const group = Array.from({ length: sCount }, (_, sIdx) => {
          const val = Math.max(0, r.values[sIdx] ?? 0);
          const bw = (val / maxV) * plotW;
          const by = startY + sIdx * bh;
          return `<rect x="${left}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(4, bh - 1.5).toFixed(1)}" rx="2" fill="${colors[sIdx % colors.length]}"/>${cfg.showLabels ? `<text x="${(left + bw + 4).toFixed(1)}" y="${(by + bh / 2 + 3).toFixed(1)}" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#334155">${val}</text>` : ''}`;
        }).join('');
        return catLbl + group;
      })
      .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${grid}<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#334155" stroke-width="1.2"/><line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#94A3B8" stroke-width="1"/>${bars}${legendSvg(sNames.map((l, i) => ({ label: l, color: colors[i % colors.length] })))}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // Common Cartesian setup for Column, Line, Area, Scatter, Histogram, Waterfall, Combo
  const left = 52;
  const right = W - 26;
  const top = 46;
  const bottom = H - 60;
  const plotW = right - left;
  const plotH = bottom - top;
  const step = plotW / Math.max(1, rows.length);

  // 6. SCATTER / BUBBLE
  if (cfg.category === 'scatter') {
    const maxY = Math.max(1, ...rows.flatMap((r) => r.values.slice(0, sCount).map((v) => Math.max(0, v))));
    const grid = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const gy = bottom - f * plotH;
        return `<line x1="${left}" y1="${gy.toFixed(1)}" x2="${right}" y2="${gy.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/><text x="${left - 6}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-family="Arial, sans-serif" font-size="9.5" fill="#64748B">${Math.round(maxY * f)}</text>`;
      })
      .join('');
    const seriesSvg = Array.from({ length: sCount }, (_, sIdx) => {
      const col = colors[sIdx % colors.length];
      const pts = rows.map((r, i) => ({
        x: left + ((i + 0.5) / rows.length) * plotW,
        y: bottom - (Math.max(0, r.values[sIdx] ?? 0) / maxY) * plotH,
        val: r.values[sIdx] ?? 0,
      }));
      const line = cfg.subtype === 'scatter-smooth' ? `<path d="${smoothPath(pts)}" fill="none" stroke="${col}" stroke-width="2"/>` : '';
      const dots = pts
        .map((p) => {
          const r = cfg.subtype === 'scatter-bubble' ? Math.max(5, Math.min(20, (p.val / maxY) * 18)) : 5;
          return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="${cfg.subtype === 'scatter-bubble' ? '0.6' : '1'}" stroke="#FFFFFF" stroke-width="1.5"/>${cfg.showLabels ? `<text x="${p.x.toFixed(1)}" y="${(p.y - r - 4).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#334155">${p.val}</text>` : ''}`;
        })
        .join('');
      return line + dots;
    }).join('');
    const xLbls = rows
      .map((r, i) => `<text x="${(left + (i + 0.5) * step).toFixed(1)}" y="${bottom + 16}" text-anchor="middle" font-family="Times New Roman, serif" font-size="10.5" fill="#1E293B">${esc(r.category.slice(0, 12))}</text>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${grid}<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#94A3B8" stroke-width="1.2"/><line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#334155" stroke-width="1.2"/>${seriesSvg}${xLbls}${legendSvg(sNames.map((l, i) => ({ label: l, color: colors[i % colors.length] })))}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 7. WATERFALL
  if (cfg.category === 'waterfall') {
    const vals = rows.map((r) => r.values[0] ?? 0);
    let running = 0;
    const segs = vals.map((v, i) => {
      const start = i === 0 ? 0 : running;
      const end = start + v;
      running = end;
      return { label: rows[i].category, val: v, start, end, isStart: i === 0 };
    });
    const maxV = Math.max(1, ...segs.map((s) => Math.max(s.start, s.end, 0)));
    const minV = Math.min(0, ...segs.map((s) => Math.min(s.start, s.end, 0)));
    const span = Math.max(1, maxV - minV);
    const toY = (v: number) => bottom - ((v - minV) / span) * plotH;
    const bw = Math.min(48, step * 0.56);
    const bars = segs
      .map((s, i) => {
        const y1 = toY(Math.max(s.start, s.end));
        const y2 = toY(Math.min(s.start, s.end));
        const x = left + i * step + (step - bw) / 2;
        const fill = s.isStart ? colors[0] : s.val >= 0 ? '#16A34A' : '#DC2626';
        return `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(3, y2 - y1).toFixed(1)}" rx="3" fill="${fill}"/>${cfg.showLabels ? `<text x="${(x + bw / 2).toFixed(1)}" y="${(y1 - 5).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#1E293B">${s.val >= 0 && !s.isStart ? `+${s.val}` : s.val}</text>` : ''}<text x="${(x + bw / 2).toFixed(1)}" y="${bottom + 16}" text-anchor="middle" font-family="Times New Roman, serif" font-size="10.5" fill="#1E293B">${esc(s.label.slice(0, 12))}</text>`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#94A3B8" stroke-width="1.2"/><line x1="${left}" y1="${toY(0).toFixed(1)}" x2="${right}" y2="${toY(0).toFixed(1)}" stroke="#334155" stroke-width="1.2"/>${bars}${legendSvg([{ label: 'Awal', color: colors[0] }, { label: 'Naik (+)', color: '#16A34A' }, { label: 'Turun (-)', color: '#DC2626' }])}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 8. LINE / AREA
  if (cfg.category === 'line' || cfg.category === 'area') {
    const isArea = cfg.category === 'area';
    const isStacked = cfg.subtype === 'line-stacked' || cfg.subtype === 'area-stacked' || cfg.subtype === 'area-100';
    const is100 = cfg.subtype === 'area-100';
    const maxV = is100
      ? 100
      : Math.max(
          1,
          ...rows.map((r) =>
            isStacked
              ? r.values.slice(0, sCount).reduce((a, b) => a + Math.max(0, b), 0)
              : Math.max(...r.values.slice(0, sCount).map((v) => Math.max(0, v)))
          )
        );
    const grid = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const gy = bottom - f * plotH;
        const lbl = is100 ? `${Math.round(f * 100)}%` : String(Math.round(maxV * f));
        return `<line x1="${left}" y1="${gy.toFixed(1)}" x2="${right}" y2="${gy.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/><text x="${left - 6}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-family="Arial, sans-serif" font-size="9.5" fill="#64748B">${lbl}</text>`;
      })
      .join('');

    const seriesPts = Array.from({ length: sCount }, (_, sIdx) =>
      rows.map((r, rIdx) => {
        const raw = Math.max(0, r.values[sIdx] ?? 0);
        const sumRow = Math.max(1, r.values.slice(0, sCount).reduce((a, b) => a + Math.max(0, b), 0));
        let acc = raw;
        if (isStacked) {
          acc = r.values.slice(0, sIdx + 1).reduce((a, b) => a + Math.max(0, b), 0);
          if (is100) acc = (acc / sumRow) * 100;
        }
        return {
          x: left + rIdx * step + step / 2,
          y: bottom - (acc / maxV) * plotH,
          raw,
        };
      })
    );

    const layers = seriesPts
      .map((pts, sIdx) => {
        const col = colors[sIdx % colors.length];
        const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const pathD = cfg.subtype === 'line-smooth' ? smoothPath(pts) : `M ${poly.replace(/ /g, ' L ')}`;
        const fillPoly = isArea
          ? `<polygon points="${pts[0].x.toFixed(1)},${bottom} ${poly} ${pts[pts.length - 1].x.toFixed(1)},${bottom}" fill="${col}" fill-opacity="${isStacked ? '0.68' : '0.26'}"/>`
          : '';
        const markers =
          cfg.subtype === 'line-markers' || cfg.showLabels
            ? pts
                .map(
                  (p) =>
                    `${cfg.subtype === 'line-markers' ? `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#FFFFFF" stroke="${col}" stroke-width="2.2"/>` : ''}${cfg.showLabels ? `<text x="${p.x.toFixed(1)}" y="${Math.max(top - 4, p.y - 7).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" font-weight="bold" fill="#1E293B">${p.raw}</text>` : ''}`
                )
                .join('')
            : '';
        return `${fillPoly}<path d="${pathD}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>${markers}`;
      })
      .reverse()
      .join('');

    const xLbls = rows
      .map((r, i) => `<text x="${(left + i * step + step / 2).toFixed(1)}" y="${bottom + 16}" text-anchor="middle" font-family="Times New Roman, serif" font-size="10.5" fill="#1E293B">${esc(r.category.slice(0, 12))}</text>`)
      .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${grid}<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#94A3B8" stroke-width="1.2"/><line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#334155" stroke-width="1.2"/>${layers}${xLbls}${legendSvg(sNames.map((l, i) => ({ label: l, color: colors[i % colors.length] })))}</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // 9. COLUMN / HISTOGRAM / PARETO / COMBO
  const isHistogram = cfg.category === 'histogram';
  const isPareto = cfg.subtype === 'histogram-pareto';
  const isCombo = cfg.category === 'combo';
  const isStacked = cfg.subtype === 'column-stacked' || cfg.subtype === 'column-100' || cfg.subtype === 'combo-stacked-line';
  const is100 = cfg.subtype === 'column-100';
  const is3d = cfg.subtype === 'column-3d';

  const activeRows = isPareto
    ? [...rows].sort((a, b) => (b.values[0] ?? 0) - (a.values[0] ?? 0))
    : rows;
  const barSeriesCount = isHistogram ? 1 : isCombo && sCount > 1 ? sCount - 1 : sCount;
  const maxV = is100
    ? 100
    : Math.max(
        1,
        ...activeRows.map((r) =>
          isStacked
            ? r.values.slice(0, barSeriesCount).reduce((a, b) => a + Math.max(0, b), 0)
            : Math.max(...r.values.slice(0, sCount).map((v) => Math.max(0, v)))
        )
      );

  const grid = [0.25, 0.5, 0.75, 1]
    .map((f) => {
      const gy = bottom - f * plotH;
      const lbl = is100 ? `${Math.round(f * 100)}%` : String(Math.round(maxV * f));
      return `<line x1="${left}" y1="${gy.toFixed(1)}" x2="${right}" y2="${gy.toFixed(1)}" stroke="#E2E8F0" stroke-width="1"/><text x="${left - 6}" y="${(gy + 3).toFixed(1)}" text-anchor="end" font-family="Arial, sans-serif" font-size="9.5" fill="#64748B">${lbl}</text>`;
    })
    .join('');

  const barsSvg = activeRows
    .map((r, rIdx) => {
      const gx = left + rIdx * step;
      const cx = gx + step / 2;
      const xLbl = `<text x="${cx.toFixed(1)}" y="${bottom + 16}" text-anchor="middle" font-family="Times New Roman, serif" font-size="10.5" fill="#1E293B">${esc(r.category.slice(0, 12))}</text>`;
      if (isStacked) {
        const bw = Math.min(48, step * 0.58);
        const bx = cx - bw / 2;
        const sum = Math.max(1, r.values.slice(0, barSeriesCount).reduce((a, b) => a + Math.max(0, b), 0));
        let curY = bottom;
        const segs = Array.from({ length: barSeriesCount }, (_, sIdx) => {
          const raw = Math.max(0, r.values[sIdx] ?? 0);
          const v = is100 ? (raw / sum) * 100 : raw;
          const bh = (v / maxV) * plotH;
          curY -= bh;
          return `<rect x="${bx.toFixed(1)}" y="${curY.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${colors[sIdx % colors.length]}"/>${cfg.showLabels && bh > 14 ? `<text x="${cx.toFixed(1)}" y="${(curY + bh / 2 + 3.5).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="bold" fill="#FFFFFF">${is100 ? `${Math.round(v)}%` : raw}</text>` : ''}`;
        }).join('');
        return segs + xLbl;
      }

      const groupW = isHistogram ? step * 0.94 : Math.min(step * 0.72, barSeriesCount * 36);
      const bw = groupW / barSeriesCount;
      const startX = cx - groupW / 2;
      const group = Array.from({ length: barSeriesCount }, (_, sIdx) => {
        const raw = Math.max(0, r.values[sIdx] ?? 0);
        const bh = (raw / maxV) * plotH;
        const bx = startX + sIdx * bw + (isHistogram ? 0 : 1);
        const actualW = Math.max(6, bw - (isHistogram ? 1.5 : 2));
        const by = bottom - bh;
        const col = colors[sIdx % colors.length];
        const side3d = is3d
          ? `<polygon points="${bx.toFixed(1)},${by.toFixed(1)} ${(bx + 6).toFixed(1)},${(by - 5).toFixed(1)} ${(bx + actualW + 6).toFixed(1)},${(by - 5).toFixed(1)} ${(bx + actualW).toFixed(1)},${by.toFixed(1)}" fill="${col}" fill-opacity="0.65"/><polygon points="${(bx + actualW).toFixed(1)},${by.toFixed(1)} ${(bx + actualW + 6).toFixed(1)},${(by - 5).toFixed(1)} ${(bx + actualW + 6).toFixed(1)},${(bottom - 5).toFixed(1)} ${(bx + actualW).toFixed(1)},${bottom}" fill="#0F172A" fill-opacity="0.22"/>`
          : '';
        return `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${actualW.toFixed(1)}" height="${bh.toFixed(1)}" rx="${isHistogram ? 1 : 3}" fill="${col}"/>${side3d}${cfg.showLabels ? `<text x="${(bx + actualW / 2).toFixed(1)}" y="${Math.max(top - 4, by - (is3d ? 8 : 4)).toFixed(1)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9.5" font-weight="bold" fill="#1E293B">${raw}</text>` : ''}`;
      }).join('');
      return group + xLbl;
    })
    .join('');

  let overlayLine = '';
  if (isPareto) {
    const total = Math.max(1, activeRows.reduce((s, r) => s + Math.max(0, r.values[0] ?? 0), 0));
    let cum = 0;
    const pts = activeRows.map((r, i) => {
      cum += Math.max(0, r.values[0] ?? 0);
      return `${(left + i * step + step / 2).toFixed(1)},${(bottom - (cum / total) * plotH).toFixed(1)}`;
    });
    overlayLine = `<polyline points="${pts.join(' ')}" fill="none" stroke="#ED7D31" stroke-width="2.4"/>`;
  } else if (isCombo) {
    const lineIdx = sCount > 1 ? sCount - 1 : 0;
    const col = colors[lineIdx % colors.length];
    const pts = activeRows.map((r, i) => {
      const v = Math.max(0, r.values[lineIdx] ?? 0);
      return { x: left + i * step + step / 2, y: bottom - (v / maxV) * plotH, v };
    });
    overlayLine =
      `<polyline points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${col}" stroke-width="2.6"/>` +
      pts.map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#FFFFFF" stroke="${col}" stroke-width="2.2"/>`).join('');
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#FFFFFF"/>${titleSvg}${grid}<line x1="${left}" y1="${top}" x2="${left}" y2="${bottom}" stroke="#94A3B8" stroke-width="1.2"/><line x1="${left}" y1="${bottom}" x2="${right}" y2="${bottom}" stroke="#334155" stroke-width="1.2"/>${barsSvg}${overlayLine}${legendSvg(sNames.slice(0, isHistogram ? 1 : sCount).map((l, i) => ({ label: l, color: colors[i % colors.length] })))}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function buildChartHtml(cfg: ChartConfig, suggestedPrefix?: string): string {
  const dataUrl = buildChartSvgDataUrl(cfg);
  const serialized = esc(JSON.stringify(cfg));
  const fullCaption = suggestedPrefix
    ? `${suggestedPrefix} ${cfg.title.trim() || 'Grafik Data'}`
    : cfg.title.trim() || 'Grafik Data';
  return `<figure class="academic-figure academic-chart" data-chart="${serialized}" title="Klik ganda untuk mengedit data &amp; tipe grafik"><img src="${dataUrl}" alt="${esc(fullCaption)}" style="width:90%;height:auto;" /><figcaption>${esc(fullCaption)}</figcaption></figure><p><br/></p>`;
}

const DEFAULT_CHART_CONFIG: ChartConfig = {
  category: 'column',
  subtype: 'column-clustered',
  title: 'Perbandingan Kinerja per Kuartal',
  paletteId: 'office-color',
  showLegend: true,
  showLabels: true,
  seriesNames: ['Seri 1', 'Seri 2', 'Seri 3'],
  rows: [
    { category: 'Kategori 1', values: [43, 24, 20] },
    { category: 'Kategori 2', values: [25, 44, 28] },
    { category: 'Kategori 3', values: [35, 18, 32] },
    { category: 'Kategori 4', values: [45, 28, 50] },
  ],
};

interface InsertChartModalProps {
  open: boolean;
  initialConfig?: ChartConfig | null;
  suggestedPrefix: string;
  accentHex?: string;
  onClose: () => void;
  onInsert: (html: string, isEdit?: boolean) => void;
}

export const InsertChartModal: React.FC<InsertChartModalProps> = ({
  open,
  initialConfig,
  suggestedPrefix,
  onClose,
  onInsert,
}) => {
  const { t, pick } = useI18n();
  const [activeCategory, setActiveCategory] = useState<ChartCategoryId>('column');
  const [config, setConfig] = useState<ChartConfig>(DEFAULT_CHART_CONFIG);
  const [recentSubtypes, setRecentSubtypes] = useState<ChartSubtypeId[]>(() => loadRecentChartSubtypes());
  const [rightTab, setRightTab] = useState<'preview' | 'data'>('preview');

  useEffect(() => {
    if (!open) return;
    setRecentSubtypes(loadRecentChartSubtypes());
    if (initialConfig) {
      setConfig(initialConfig);
      setActiveCategory(initialConfig.category);
    } else {
      setConfig({
        ...DEFAULT_CHART_CONFIG,
        seriesNames: [...DEFAULT_CHART_CONFIG.seriesNames],
        rows: DEFAULT_CHART_CONFIG.rows.map((r) => ({ ...r, values: [...r.values] })),
      });
      setActiveCategory('column');
    }
    setRightTab('preview');
  }, [open, initialConfig]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  const visibleSubtypes = useMemo(() => {
    if (activeCategory === 'recent') {
      return recentSubtypes
        .map((id) => CHART_SUBTYPES.find((s) => s.id === id))
        .filter((x): x is SubtypeMeta => Boolean(x));
    }
    return CHART_SUBTYPES.filter((s) => s.category === activeCategory);
  }, [activeCategory, recentSubtypes]);

  const activeSubtypeMeta =
    CHART_SUBTYPES.find((s) => s.id === config.subtype) || visibleSubtypes[0] || CHART_SUBTYPES[0];

  const previewUrl = useMemo(() => buildChartSvgDataUrl(config), [config]);

  if (!open) return null;

  const selectCategory = (cat: ChartCategoryId) => {
    setActiveCategory(cat);
    if (cat === 'recent') return;
    const first = CHART_SUBTYPES.find((s) => s.category === cat);
    if (first) {
      setConfig((prev) => ({ ...prev, category: cat, subtype: first.id }));
    }
  };

  const selectSubtype = (sub: SubtypeMeta) => {
    setConfig((prev) => ({ ...prev, category: sub.category, subtype: sub.id }));
  };

  const addRow = () => {
    if (config.rows.length >= 10) return;
    setConfig((prev) => ({
      ...prev,
      rows: [
        ...prev.rows,
        {
          category: `Kategori ${prev.rows.length + 1}`,
          values: prev.seriesNames.map(() => Math.floor(20 + Math.random() * 45)),
        },
      ],
    }));
  };

  const addSeries = () => {
    if (config.seriesNames.length >= 5) return;
    setConfig((prev) => ({
      ...prev,
      seriesNames: [...prev.seriesNames, `Seri ${prev.seriesNames.length + 1}`],
      rows: prev.rows.map((r) => ({ ...r, values: [...r.values, Math.floor(20 + Math.random() * 40)] })),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushRecentChartSubtype(config.subtype);
    const html = buildChartHtml(config, initialConfig ? undefined : suggestedPrefix);
    onInsert(html, Boolean(initialConfig));
    onClose();
  };

  const chartCatEn: Record<ChartCategoryId, string> = {
    recent: 'Recent',
    column: 'Column',
    line: 'Line',
    pie: 'Pie',
    bar: 'Bar',
    area: 'Area',
    scatter: 'X Y (Scatter)',
    radar: 'Radar',
    treemap: 'Treemap',
    histogram: 'Histogram',
    waterfall: 'Waterfall',
    funnel: 'Funnel',
    combo: 'Combo',
  };

  return (
    <div
      className="no-print fixed inset-0 z-[60] p-3 sm:p-4 flex items-center justify-center bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={t('chart.aria')}
    >
      <form
        onSubmit={handleSubmit}
        className="m3-modal-animate w-full max-w-[780px] max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]"
      >
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-3.5 bg-[var(--m3-surface-container)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold">
                {initialConfig ? t('chart.titleEdit') : t('chart.titleNew')}
              </h3>
              <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                {t('chart.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('chart.closeAria')}
            className="m3-tactile h-9 w-9 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row overflow-hidden">
          {/* Left Sidebar: 13 Categories */}
          <nav
            aria-label={t('chart.categoriesAria')}
            className="sm:w-[176px] shrink-0 border-b sm:border-b-0 sm:border-r border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-2 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto no-scrollbar"
          >
            {CHART_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => selectCategory(cat.id)}
                  className={`m3-tactile h-8 px-2.5 rounded-xl flex items-center gap-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  <span className="shrink-0">{cat.icon}</span>
                  <span>{pick(cat.label, chartCatEn[cat.id] || cat.label)}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Panel: Subtypes + Preview + Mini Spreadsheet */}
          <div className="flex-1 min-w-0 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3">
            {/* Top Sub-type Icon Strip */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {visibleSubtypes.map((sub) => {
                  const selected = config.subtype === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      title={sub.label}
                      aria-label={sub.label}
                      onClick={() => selectSubtype(sub)}
                      className={`m3-tactile h-10 w-12 rounded-xl border flex items-center justify-center bg-white cursor-pointer transition-colors ${
                        selected
                          ? 'border-[var(--m3-primary)] ring-2 ring-[var(--m3-primary)]/30'
                          : 'border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60'
                      }`}
                    >
                      <svg viewBox="0 0 38 34" className="w-9 h-8" dangerouslySetInnerHTML={{ __html: sub.miniSvg }} />
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-full p-0.5 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]">
                <button
                  type="button"
                  onClick={() => setRightTab('preview')}
                  className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer ${rightTab === 'preview' ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface-variant)]'}`}
                >
                  {t('chart.tabPreview')}
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('data')}
                  className={`h-7 px-3 rounded-full text-[11px] font-semibold cursor-pointer ${rightTab === 'data' ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]' : 'text-[var(--m3-on-surface-variant)]'}`}
                >
                  {t('chart.tabData', { rows: config.rows.length, cols: config.seriesNames.length })}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--m3-on-surface)]">{activeSubtypeMeta.label}</span>
              <div className="flex items-center gap-3 text-[11px] font-medium">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={config.showLegend}
                    onChange={(e) => setConfig((p) => ({ ...p, showLegend: e.target.checked }))}
                    style={{ accentColor: 'var(--m3-primary)' }}
                  />
                  <span>{t('chart.legend')}</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={config.showLabels}
                    onChange={(e) => setConfig((p) => ({ ...p, showLabels: e.target.checked }))}
                    style={{ accentColor: 'var(--m3-primary)' }}
                  />
                  <span>{t('chart.dataLabels')}</span>
                </label>
              </div>
            </div>

            {/* Live High-Res SVG Preview */}
            <div className="rounded-2xl border border-[var(--m3-outline-variant)] bg-white p-2 text-center">
              <img
                src={previewUrl}
                alt={t('chart.previewAlt', { label: activeSubtypeMeta.label })}
                className="w-full max-h-[210px] mx-auto object-contain"
              />
            </div>

            {rightTab === 'preview' ? (
              <div className="space-y-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="word-chart-title" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                    {t('chart.titleLabel', { prefix: suggestedPrefix })}
                  </label>
                  <input
                    id="word-chart-title"
                    type="text"
                    value={config.title}
                    onChange={(e) => setConfig((p) => ({ ...p, title: e.target.value }))}
                    className="h-9 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 text-xs text-[var(--m3-on-surface)]"
                  />
                </div>

                <div>
                  <div className="text-xs font-semibold text-[var(--m3-on-surface-variant)] mb-1.5">{t('chart.paletteHeading')}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {CHART_PALETTES.map((pal) => {
                      const active = config.paletteId === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => setConfig((p) => ({ ...p, paletteId: pal.id }))}
                          className={`m3-tactile h-8 px-2.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                            active
                              ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                              : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
                          }`}
                        >
                          <span className="flex items-center -space-x-1">
                            {pal.colors.slice(0, 3).map((hex) => (
                              <span key={hex} className="w-3 h-3 rounded-full border border-white" style={{ backgroundColor: hex }} />
                            ))}
                          </span>
                          <span>{pal.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Mini Spreadsheet Editor */
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
                    {t('chart.spreadsheetTitle')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={config.rows.length >= 10}
                      onClick={addRow}
                      className="m3-tactile h-7 px-2.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> {t('chart.addRow')}
                    </button>
                    <button
                      type="button"
                      disabled={config.seriesNames.length >= 5}
                      onClick={addSeries}
                      className="m3-tactile h-7 px-2.5 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> {t('chart.addSeries')}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-[var(--m3-outline-variant)]">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-[var(--m3-surface-container)]">
                        <th className="p-1.5 text-left font-bold border-b border-r border-[var(--m3-outline-variant)] min-w-[110px]">
                          {t('chart.categoryCol')}
                        </th>
                        {config.seriesNames.map((sn, sIdx) => (
                          <th key={sIdx} className="p-1 border-b border-r border-[var(--m3-outline-variant)] min-w-[78px]">
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                aria-label={t('chart.seriesNameAria', { index: sIdx + 1 })}
                                value={sn}
                                onChange={(e) =>
                                  setConfig((p) => ({
                                    ...p,
                                    seriesNames: p.seriesNames.map((x, i) => (i === sIdx ? e.target.value : x)),
                                  }))
                                }
                                className="w-full h-6 px-1.5 rounded bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-transparent focus:border-[var(--m3-primary)] font-bold text-[11px]"
                              />
                              {config.seriesNames.length > 1 && (
                                <button
                                  type="button"
                                  title={t('chart.deleteSeriesTitle')}
                                  onClick={() =>
                                    setConfig((p) => ({
                                      ...p,
                                      seriesNames: p.seriesNames.filter((_, i) => i !== sIdx),
                                      rows: p.rows.map((r) => ({ ...r, values: r.values.filter((_, i) => i !== sIdx) })),
                                    }))
                                  }
                                  className="text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </th>
                        ))}
                        <th className="w-8 border-b border-[var(--m3-outline-variant)]" />
                      </tr>
                    </thead>
                    <tbody>
                      {config.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="border-b last:border-b-0 border-[var(--m3-outline-variant)]/70">
                          <td className="p-1 border-r border-[var(--m3-outline-variant)]">
                            <input
                              type="text"
                              aria-label={t('chart.rowCategoryAria', { index: rIdx + 1 })}
                              value={row.category}
                              onChange={(e) =>
                                setConfig((p) => ({
                                  ...p,
                                  rows: p.rows.map((r, i) => (i === rIdx ? { ...r, category: e.target.value } : r)),
                                }))
                              }
                              className="w-full h-7 px-1.5 rounded bg-transparent focus:bg-[var(--m3-surface-container-low)] text-xs font-medium"
                            />
                          </td>
                          {config.seriesNames.map((_, sIdx) => (
                            <td key={sIdx} className="p-1 border-r border-[var(--m3-outline-variant)]">
                              <input
                                type="number"
                                aria-label={t('chart.cellValueAria', { row: rIdx + 1, col: sIdx + 1 })}
                                value={row.values[sIdx] ?? 0}
                                onChange={(e) => {
                                  const num = Number(e.target.value);
                                  setConfig((p) => ({
                                    ...p,
                                    rows: p.rows.map((r, i) =>
                                      i === rIdx
                                        ? {
                                            ...r,
                                            values: p.seriesNames.map((__, j) =>
                                              j === sIdx ? (Number.isFinite(num) ? num : 0) : (r.values[j] ?? 0)
                                            ),
                                          }
                                        : r
                                    ),
                                  }));
                                }}
                                className="w-full h-7 px-1.5 rounded bg-transparent focus:bg-[var(--m3-surface-container-low)] font-mono tabular-nums text-xs text-right"
                              />
                            </td>
                          ))}
                          <td className="p-1 text-center">
                            <button
                              type="button"
                              disabled={config.rows.length <= 1}
                              onClick={() =>
                                setConfig((p) => ({ ...p, rows: p.rows.filter((_, i) => i !== rIdx) }))
                              }
                              aria-label={t('chart.deleteRowAria', { index: rIdx + 1 })}
                              className="h-6 w-6 rounded flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="shrink-0 px-5 py-3 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--m3-on-surface-variant)] hidden sm:inline">
            {t('chart.footerHint')}
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <BarChart3 className="w-4 h-4" />
              {initialConfig ? t('chart.updateBtn') : t('chart.insertBtn')}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
