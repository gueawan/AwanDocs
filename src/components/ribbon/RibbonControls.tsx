import React, { useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { useI18n } from '../../i18n';
import type {
  CitationStyle,
  ColumnLayout,
  ColumnPresetKind,
  DocAccentColor,
  DocumentViewMode,
  LineNumberMode,
  MailMergeDocType,
  MarkupFilters,
  MarkupViewMode,
  PageBorderStyle,
  PageColorKind,
  PageMarginsCm,
  PageMovementMode,
  PageNumberingScheme,
  PageNumberPosition,
  PageOrientation,
  PageSetupConfig,
  PaperSizeKind,
  RibbonTab,
  ShapeEffectPreset,
} from '../../types/document';
import { DOC_ACCENT_HEX, PAGE_COLOR_HEX, WORD_FONT_OPTIONS } from '../../utils/documentLogic';
import {
  QuickPartKind,
  WORDART_STYLES,
  WordArtStyleId,
} from '../../data/wordArtPresets';
import type { ExtendedShapeKind } from '../modals/WordShapesCatalog';


export type VisualStyleId =
  | 'normal'
  | 'no-spacing'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'title'
  | 'subtitle'
  | 'subtle-emphasis'
  | 'emphasis'
  | 'intense-emphasis'
  | 'strong'
  | 'quote'
  | 'intense-quote'
  | 'subtle-reference'
  | 'intense-reference'
  | 'book-title'
  | 'list-paragraph'
  | 'code';

export type BulletPresetId =
  | 'none'
  | 'disc'
  | 'circle'
  | 'square'
  | 'diamond'
  | 'arrow'
  | 'check';

export type NumberingPresetId =
  | 'none'
  | 'decimal'
  | 'decimal-paren'
  | 'upper-roman'
  | 'upper-alpha'
  | 'lower-alpha-paren'
  | 'lower-alpha'
  | 'lower-roman';

export type MultilevelPresetId =
  | 'none'
  | 'paren-nested'
  | 'decimal-nested'
  | 'symbol-nested'
  | 'article-section'
  | 'heading-numbered';
export type TextCaseMode = 'upper' | 'lower' | 'title' | 'sentence';
export type TextEffectId =
  | 'outline-blue'
  | 'outline-orange'
  | 'shadow-soft'
  | 'shadow-3d'
  | 'glow-blue'
  | 'glow-gold'
  | 'glow-purple'
  | 'reflection'
  | 'gradient-blue-cyan'
  | 'gradient-gold'
  | 'gradient-red-orange'
  | 'hollow-thick'
  | 'emboss-academic'
  | 'neon-dark'
  | 'classic-title'
  | 'clear';

export interface TextEffectPreset {
  id: Exclude<TextEffectId, 'clear'>;
  label: string;
  labelEn: string;
  inlineCss: string;
  previewStyle: React.CSSProperties;
  darkPreviewBg?: boolean;
}

export const TEXT_EFFECT_PRESETS: TextEffectPreset[] = [
  {
    id: 'outline-blue',
    label: 'Outline Biru',
    labelEn: 'Blue Outline',
    inlineCss: '-webkit-text-stroke:0.9px #0B57D0;color:#FFFFFF;font-weight:700;',
    previewStyle: { color: '#FFFFFF', WebkitTextStroke: '1px #0B57D0', fontWeight: 800 },
  },
  {
    id: 'outline-orange',
    label: 'Outline Oranye',
    labelEn: 'Orange Outline',
    inlineCss: '-webkit-text-stroke:0.9px #EA580C;color:#FFFFFF;font-weight:700;',
    previewStyle: { color: '#FFFFFF', WebkitTextStroke: '1px #EA580C', fontWeight: 800 },
  },
  {
    id: 'shadow-soft',
    label: 'Shadow Halus',
    labelEn: 'Soft Shadow',
    inlineCss: 'color:#1E293B;text-shadow:1.5px 1.5px 3px rgba(15,23,42,0.38);font-weight:700;',
    previewStyle: { color: '#1E293B', textShadow: '1.5px 1.5px 3px rgba(15,23,42,0.4)', fontWeight: 800 },
  },
  {
    id: 'shadow-3d',
    label: 'Shadow Tegas 3D',
    labelEn: 'Hard 3D Shadow',
    inlineCss: 'color:#0F172A;text-shadow:1px 1px 0 #94A3B8,2px 2px 0 #64748B,3px 3px 4px rgba(15,23,42,0.45);font-weight:800;',
    previewStyle: {
      color: '#0F172A',
      textShadow: '1px 1px 0 #94A3B8, 2px 2px 0 #64748B, 3px 3px 4px rgba(15,23,42,0.45)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-blue',
    label: 'Glow Biru',
    labelEn: 'Blue Glow',
    inlineCss: 'color:#0B57D0;text-shadow:0 0 8px rgba(11,87,208,0.65),0 0 2px rgba(11,87,208,0.45);font-weight:700;',
    previewStyle: {
      color: '#0B57D0',
      textShadow: '0 0 7px rgba(11,87,208,0.7), 0 0 2px rgba(11,87,208,0.5)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-gold',
    label: 'Glow Emas',
    labelEn: 'Gold Glow',
    inlineCss: 'color:#B45309;text-shadow:0 0 8px rgba(245,158,11,0.75),0 0 3px rgba(217,119,6,0.5);font-weight:700;',
    previewStyle: {
      color: '#B45309',
      textShadow: '0 0 7px rgba(245,158,11,0.8), 0 0 3px rgba(217,119,6,0.55)',
      fontWeight: 800,
    },
  },
  {
    id: 'glow-purple',
    label: 'Glow Ungu',
    labelEn: 'Purple Glow',
    inlineCss: 'color:#7E22CE;text-shadow:0 0 8px rgba(147,51,234,0.65),0 0 2px rgba(126,34,206,0.45);font-weight:700;',
    previewStyle: {
      color: '#7E22CE',
      textShadow: '0 0 7px rgba(147,51,234,0.7), 0 0 2px rgba(126,34,206,0.5)',
      fontWeight: 800,
    },
  },
  {
    id: 'reflection',
    label: 'Refleksi Bawah',
    labelEn: 'Bottom Reflection',
    inlineCss: 'color:#1D4ED8;display:inline-block;text-shadow:0 7px 3px rgba(29,78,216,0.28);-webkit-box-reflect:below -4px linear-gradient(transparent,rgba(0,0,0,0.24));font-weight:700;',
    previewStyle: {
      color: '#1D4ED8',
      textShadow: '0 6px 2.5px rgba(29,78,216,0.32)',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-blue-cyan',
    label: 'Gradient Biru-Cyan',
    labelEn: 'Blue-Cyan Gradient',
    inlineCss: 'background:linear-gradient(135deg,#0B57D0,#06B6D4);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #0B57D0, #06B6D4)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-gold',
    label: 'Gradient Emas',
    labelEn: 'Gold Gradient',
    inlineCss: 'background:linear-gradient(135deg,#92400E,#F59E0B,#FDE047);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #92400E, #F59E0B, #EAB308)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'gradient-red-orange',
    label: 'Gradient Merah-Oranye',
    labelEn: 'Red-Orange Gradient',
    inlineCss: 'background:linear-gradient(135deg,#B91C1C,#F97316);-webkit-background-clip:text;-webkit-text-fill-color:transparent;font-weight:800;',
    previewStyle: {
      background: 'linear-gradient(135deg, #B91C1C, #F97316)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
  },
  {
    id: 'hollow-thick',
    label: 'Fill Transparan + Outline Tebal',
    labelEn: 'Hollow Fill + Thick Outline',
    inlineCss: 'color:transparent;-webkit-text-stroke:1.4px #0F172A;font-weight:800;',
    previewStyle: {
      color: 'transparent',
      WebkitTextStroke: '1.4px #0F172A',
      fontWeight: 800,
    },
  },
  {
    id: 'emboss-academic',
    label: 'Emboss Akademik',
    labelEn: 'Academic Emboss',
    inlineCss: 'color:#334155;text-shadow:-1px -1px 0 rgba(255,255,255,0.9),1px 1px 1px rgba(15,23,42,0.52);font-weight:700;',
    previewStyle: {
      color: '#475569',
      textShadow: '-1px -1px 0 rgba(255,255,255,0.95), 1px 1px 1.5px rgba(15,23,42,0.55)',
      fontWeight: 800,
    },
  },
  {
    id: 'neon-dark',
    label: 'Neon Gelap',
    labelEn: 'Dark Neon',
    inlineCss: 'color:#E0F2FE;background-color:#0F172A;padding:0 3px;border-radius:3px;text-shadow:0 0 6px #38BDF8,0 0 12px #0284C7;font-weight:700;',
    previewStyle: {
      color: '#E0F2FE',
      textShadow: '0 0 6px #38BDF8, 0 0 10px #0284C7',
      fontWeight: 800,
    },
    darkPreviewBg: true,
  },
  {
    id: 'classic-title',
    label: 'Gaya Judul Klasik',
    labelEn: 'Classic Title Style',
    inlineCss: "color:#1E3A8A;font-family:Georgia,'Times New Roman',serif;letter-spacing:0.06em;text-shadow:1px 1px 0 rgba(30,58,138,0.22);font-weight:700;",
    previewStyle: {
      color: '#1E3A8A',
      fontFamily: "Georgia, 'Times New Roman', serif",
      letterSpacing: '0.06em',
      textShadow: '1px 1px 0 rgba(30,58,138,0.25)',
      fontWeight: 700,
    },
  },
];
export type ParagraphBorderStyle =
  | 'none'
  | 'bottom'
  | 'top'
  | 'left'
  | 'right'
  | 'all'
  | 'outside'
  | 'inside'
  | 'inside-h'
  | 'inside-v'
  | 'horizontal-line';
export type ShapeKind = ExtendedShapeKind;
export type BreakKind = 'page' | 'column' | 'section-next' | 'section-continuous';
export type DocStyleSetId =
  | 'academic-classic'
  | 'basic-elegant'
  | 'basic-simple'
  | 'basic-stylish'
  | 'bw-classic'
  | 'casual'
  | 'centered'
  | 'lines-distinctive'
  | 'minimalist'
  | 'shaded'
  | 'modern-clean'
  | 'journal-garamond'
  | 'tech-report';
export type ArrangeAction =
  | 'front'
  | 'back'
  | 'forward'
  | 'backward'
  | 'align-left'
  | 'align-center'
  | 'align-right'
  | 'align-top'
  | 'align-middle'
  | 'align-bottom'
  | 'rotate-90r'
  | 'rotate-90l'
  | 'flip-h'
  | 'flip-v'
  | 'wrap-inline'
  | 'wrap-square'
  | 'wrap-tight'
  | 'wrap-infront'
  | 'wrap-behind'
  | 'pos-top-left'
  | 'pos-top-center'
  | 'pos-top-right'
  | 'pos-mid-left'
  | 'pos-mid-center'
  | 'pos-mid-right'
  | 'pos-bot-left'
  | 'pos-bot-center'
  | 'pos-bot-right'
  | 'group'
  | 'ungroup';

export interface DocumentThemePreset {
  id: string;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  fontFamily: string;
  headingFont: string;
  accentColor: DocAccentColor;
  accentHex: string;
  softBg: string;
  swatches: [string, string, string, string, string, string];
  lineSpacing: number;
  paraAfterPt: number;
}

export const DOCUMENT_THEMES: DocumentThemePreset[] = [
  {
    id: 'office',
    label: 'Office',
    labelEn: 'Office',
    desc: 'Cambria / Calibri · Biru Office',
    descEn: 'Cambria / Calibri · Office Blue',
    fontFamily: 'Calibri',
    headingFont: 'Cambria',
    accentColor: 'ocean',
    accentHex: '#4472C4',
    softBg: '#EEF3FA',
    swatches: ['#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'facet',
    label: 'Facet',
    labelEn: 'Facet',
    desc: 'Trebuchet MS · Hijau Cerah',
    descEn: 'Trebuchet MS · Fresh Lime Green',
    fontFamily: 'Trebuchet MS',
    headingFont: 'Trebuchet MS',
    accentColor: 'emerald',
    accentHex: '#54A021',
    softBg: '#F1F8EC',
    swatches: ['#90C226', '#54A021', '#E6B91E', '#E76618', '#C42F1A', '#918655'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'gallery',
    label: 'Gallery',
    labelEn: 'Gallery',
    desc: 'Arial / Calibri · Plum & Marun',
    descEn: 'Arial / Calibri · Plum & Maroon',
    fontFamily: 'Calibri',
    headingFont: 'Arial',
    accentColor: 'maroon',
    accentHex: '#813B63',
    softBg: '#F8F1F5',
    swatches: ['#813B63', '#B22600', '#F07F09', '#9F2936', '#1B587C', '#4E8542'],
    lineSpacing: 1.15,
    paraAfterPt: 8,
  },
  {
    id: 'integral',
    label: 'Integral',
    labelEn: 'Integral',
    desc: 'Trebuchet / Georgia · Cyan Biru',
    descEn: 'Trebuchet / Georgia · Cyan & Blue',
    fontFamily: 'Georgia',
    headingFont: 'Trebuchet MS',
    accentColor: 'ocean',
    accentHex: '#1CADE4',
    softBg: '#EDF8FD',
    swatches: ['#1CADE4', '#2683C6', '#27CED7', '#42BA97', '#3E8853', '#62A39F'],
    lineSpacing: 1.25,
    paraAfterPt: 6,
  },
  {
    id: 'ion',
    label: 'Ion',
    labelEn: 'Ion',
    desc: 'Segoe UI · Merah Crimson & Oranye',
    descEn: 'Segoe UI · Crimson Red & Amber',
    fontFamily: 'Segoe UI',
    headingFont: 'Segoe UI',
    accentColor: 'maroon',
    accentHex: '#B01513',
    softBg: '#FDF1F1',
    swatches: ['#B01513', '#EA6312', '#E6B729', '#6AAC90', '#54849A', '#9E5E9B'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'organic',
    label: 'Organic',
    labelEn: 'Organic',
    desc: 'Garamond · Zaitun & Hijau Alami',
    descEn: 'Garamond · Olive & Natural Green',
    fontFamily: 'Garamond',
    headingFont: 'Garamond',
    accentColor: 'emerald',
    accentHex: '#5E7A1E',
    softBg: '#F4F7EE',
    swatches: ['#83992A', '#3C9770', '#44709D', '#A23C33', '#D97828', '#DEB340'],
    lineSpacing: 1.35,
    paraAfterPt: 6,
  },
  {
    id: 'retrospect',
    label: 'Retrospect',
    labelEn: 'Retrospect',
    desc: 'Calibri · Amber & Terracotta',
    descEn: 'Calibri · Warm Amber & Terracotta',
    fontFamily: 'Calibri',
    headingFont: 'Calibri',
    accentColor: 'maroon',
    accentHex: '#C96A0A',
    softBg: '#FDF6EC',
    swatches: ['#E48312', '#BD582C', '#865640', '#9B8357', '#C2BC80', '#94A088'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'slice',
    label: 'Slice',
    labelEn: 'Slice',
    desc: 'Segoe UI · Navy & Magenta',
    descEn: 'Segoe UI · Deep Navy & Magenta',
    fontFamily: 'Segoe UI',
    headingFont: 'Segoe UI',
    accentColor: 'ocean',
    accentHex: '#052F61',
    softBg: '#EEF2F7',
    swatches: ['#052F61', '#A50E82', '#14967C', '#6A9E1F', '#E87D37', '#C62324'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'wisp',
    label: 'Wisp',
    labelEn: 'Wisp',
    desc: 'Georgia / Calibri · Bata & Sage',
    descEn: 'Georgia / Calibri · Rust & Sage',
    fontFamily: 'Calibri',
    headingFont: 'Georgia',
    accentColor: 'maroon',
    accentHex: '#A53010',
    softBg: '#FAF1EE',
    swatches: ['#A53010', '#DE7E18', '#9F8351', '#728653', '#92AA4C', '#6AAC91'],
    lineSpacing: 1.25,
    paraAfterPt: 6,
  },
  {
    id: 'banded',
    label: 'Banded',
    labelEn: 'Banded',
    desc: 'Georgia / Calibri · Teal Modern',
    descEn: 'Georgia / Calibri · Modern Teal',
    fontFamily: 'Calibri',
    headingFont: 'Georgia',
    accentColor: 'ocean',
    accentHex: '#008299',
    softBg: '#ECF7F9',
    swatches: ['#008299', '#86C1B9', '#D24726', '#F4B400', '#5C6BC0', '#455A64'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'basis',
    label: 'Basis',
    labelEn: 'Basis',
    desc: 'Calibri · Lime & Biru Baja',
    descEn: 'Calibri · Olive Lime & Steel Blue',
    fontFamily: 'Calibri',
    headingFont: 'Calibri',
    accentColor: 'emerald',
    accentHex: '#6F7D18',
    softBg: '#F5F7EC',
    swatches: ['#A6B727', '#DF5327', '#FE9E00', '#418AB3', '#F69200', '#838383'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
  {
    id: 'berlin',
    label: 'Berlin',
    labelEn: 'Berlin',
    desc: 'Trebuchet MS · Oranye & Cobalt',
    descEn: 'Trebuchet MS · Vivid Orange & Cobalt',
    fontFamily: 'Trebuchet MS',
    headingFont: 'Trebuchet MS',
    accentColor: 'maroon',
    accentHex: '#D97706',
    softBg: '#FEF7EC',
    swatches: ['#F09415', '#EA3D12', '#3A89C9', '#4E9A06', '#75507B', '#555753'],
    lineSpacing: 1.15,
    paraAfterPt: 6,
  },
];

export const DOCUMENT_FONT_PAIRINGS: Array<{
  id: string;
  label: string;
  labelEn: string;
  heading: string;
  body: string;
}> = [
  { id: 'tnr', label: 'Akademik (Times New Roman)', labelEn: 'Academic (Times New Roman)', heading: 'Times New Roman', body: 'Times New Roman' },
  { id: 'office', label: 'Office (Cambria / Calibri)', labelEn: 'Office (Cambria / Calibri)', heading: 'Cambria', body: 'Calibri' },
  { id: 'editorial', label: 'Editorial (Georgia / Segoe UI)', labelEn: 'Editorial (Georgia / Segoe UI)', heading: 'Georgia', body: 'Segoe UI' },
  { id: 'modern', label: 'Modern (Plus Jakarta Sans)', labelEn: 'Modern (Plus Jakarta Sans)', heading: 'Plus Jakarta Sans', body: 'Plus Jakarta Sans' },
  { id: 'garamond', label: 'Jurnal (EB Garamond)', labelEn: 'Journal (EB Garamond)', heading: 'EB Garamond', body: 'EB Garamond' },
  { id: 'clean-sans', label: 'Teknis (Arial / Verdana)', labelEn: 'Technical (Arial / Verdana)', heading: 'Arial', body: 'Verdana' },
];

export const PARAGRAPH_SPACING_PRESETS: Array<{
  id: string;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  lineSpacing: number;
  beforePt: number;
  afterPt: number;
}> = [
  { id: 'none', label: 'Tanpa Spasi Paragraf', labelEn: 'No Paragraph Space', desc: 'Baris 1.0 · Sebelum 0pt · Sesudah 0pt', descEn: 'Line 1.0 · Before 0pt · After 0pt', lineSpacing: 1.0, beforePt: 0, afterPt: 0 },
  { id: 'compact', label: 'Rapat (Compact)', labelEn: 'Compact', desc: 'Baris 1.15 · Sebelum 0pt · Sesudah 4pt', descEn: 'Line 1.15 · Before 0pt · After 4pt', lineSpacing: 1.15, beforePt: 0, afterPt: 4 },
  { id: 'normal', label: 'Normal (Standar)', labelEn: 'Normal (Standard)', desc: 'Baris 1.5 · Sebelum 0pt · Sesudah 6pt', descEn: 'Line 1.5 · Before 0pt · After 6pt', lineSpacing: 1.5, beforePt: 0, afterPt: 6 },
  { id: 'open', label: 'Longgar (Open)', labelEn: 'Open', desc: 'Baris 1.5 · Sebelum 4pt · Sesudah 10pt', descEn: 'Line 1.5 · Before 4pt · After 10pt', lineSpacing: 1.5, beforePt: 4, afterPt: 10 },
  { id: 'double', label: 'Ganda (Double)', labelEn: 'Double', desc: 'Baris 2.0 · Sebelum 0pt · Sesudah 12pt', descEn: 'Line 2.0 · Before 0pt · After 12pt', lineSpacing: 2.0, beforePt: 0, afterPt: 12 },
];

export interface ActiveFormatState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  subscript: boolean;
  superscript: boolean;
  align: 'left' | 'center' | 'right' | 'justify';
}

export interface WordRibbonProps {
  activeTab: RibbonTab;
  onSelectTab: (tab: RibbonTab) => void;
  disabledFormatting?: boolean;
  pageSetup: PageSetupConfig;
  citationStyle: CitationStyle;
  onChangeCitationStyle: (style: CitationStyle) => void;
  viewMode: 'single' | 'all';
  onChangeViewMode: (mode: 'single' | 'all') => void;
  readMode: boolean;
  onToggleReadMode: () => void;
  focusMode: boolean;
  onToggleFocusMode: () => void;
  showRulers: boolean;
  onToggleRulers: () => void;
  showGridlines: boolean;
  onToggleGridlines: () => void;
  showEditorFocusRing?: boolean;
  onToggleEditorFocusRing?: () => void;
  showColumnRule?: boolean;
  onToggleColumnRule?: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onZoomReset100: () => void;
  onZoomPageWidth: () => void;
  templatePanelOpen: boolean;
  onToggleTemplatePanel: () => void;
  onOpenTemplates: () => void;
  onJumpToSectionKind: (
    kind: 'cover' | 'pengesahan' | 'abstrak' | 'daftar_isi' | 'daftar_gambar' | 'daftar_tabel' | 'daftar_pustaka'
  ) => void;
  // File
  isImporting?: boolean;
  isExporting?: boolean;
  onNewBlankDocument: () => void;
  onTriggerImportFile: () => void;
  onSaveProjectJson: () => void;
  onExportDocx: () => void;
  onPrintPdf: () => void;
  onExportMarkdown: () => void;
  onCopyPlainText: () => void;
  // Home
  activeFormats: ActiveFormatState;
  formatPainterActive: boolean;
  formatPainterLocked?: boolean;
  onToggleFormatPainter: () => void;
  onLockFormatPainter?: () => void;
  onClipboardPaste: () => void;
  onClipboardCut: () => void;
  onClipboardCopy: () => void;
  onExecCommand: (cmd: string, value?: string) => void;
  onApplyVisualStyle: (styleId: VisualStyleId) => void;
  activeVisualStyle: VisualStyleId;
  onChangeFontFamily: (font: string) => void;
  onChangeFontSize: (pt: number) => void;
  onStepFontSize: (direction: 'up' | 'down') => void;
  onTransformCase: (mode: TextCaseMode) => void;
  onChangeLineSpacing: (spacing: number) => void;
  onInsertMultilevelList: () => void;
  onToggleFirstLineIndent: () => void;
  onApplyParagraphShading: (color: string) => void;
  onApplyParagraphBorder: (border: ParagraphBorderStyle) => void;
  onSortText: (order: 'asc' | 'desc') => void;
  showPilcrow: boolean;
  onTogglePilcrow: () => void;
  onClearFormatting: () => void;
  onToggleFindReplace: () => void;
  onSelectAllEditor: () => void;
  // Insert
  onInsertPageBreak: () => void;
  onInsertBreak: (kind: BreakKind) => void;
  onInsertBlankPage: () => void;
  onQuickInsertTable: (rows: number, cols: number) => void;
  onOpenInsertTable: () => void;
  onOpenInsertImage: () => void;
  onInsertShape: (shape: ShapeKind) => void;
  onOpenDrawingCanvas?: () => void;
  onOpenFreeformDraw?: () => void;
  onOpenInsertIcon: () => void;
  onOpenInsertSmartArt: () => void;
  onOpenInsertChart: () => void;
  onOpenInsertVideo: () => void;
  onInsertTextBox: () => void;
  onInsertQuickPart: (kind: QuickPartKind) => void;
  onInsertWordArt: (styleId: WordArtStyleId) => void;
  onToggleDropCap: () => void;
  onOpenSignatureLine: () => void;
  onOpenESignature: () => void;
  onOpenInsertHyperlink: () => void;
  onOpenInsertBookmark: () => void;
  onOpenCrossReference: () => void;
  onOpenInsertEquation: () => void;
  onInsertFootnote: () => void;
  onInsertEndnote: () => void;
  onOpenInsertCitation: () => void;
  onOpenInsertCaption: () => void;
  onInsertSymbol: (symbol: string) => void;
  onInsertCurrentDate: () => void;
  onFocusHeader: () => void;
  onFocusFooter: () => void;
  // Design & Layout
  onApplyStyleSet: (setId: DocStyleSetId) => void;
  onUpdatePageSetup: (patch: Partial<PageSetupConfig>) => void;
  onOpenPageSetupModal: () => void;
  // References
  onRefreshAutoIndexes: () => void;
  // Mailings
  mailMergeCount: number;
  mailMergeIndex: number;
  mailMergePreview: boolean;
  onOpenMailMergeModal: () => void;
  onInsertMailMergeField: (fieldTag: string) => void;
  onToggleMailMergePreview: () => void;
  onNavigateMailMerge: (target: 'first' | 'prev' | 'next' | 'last') => void;
  onPrintAllMailMerge: () => void;
  // Review
  onOpenSpellCheck: () => void;
  speechStatus: 'idle' | 'speaking' | 'paused';
  onToggleReadAloud: () => void;
  onStopReadAloud: () => void;
  commentsPanelOpen: boolean;
  openCommentCount: number;
  onToggleCommentsPanel: () => void;
  onOpenNewComment: () => void;
  onNavigateComment: (direction: 'prev' | 'next') => void;
  trackChangesEnabled: boolean;
  onToggleTrackChanges: () => void;
  onMarkTrackedDeletion: () => void;
  onNavigateTrackedChange: (direction: 'prev' | 'next') => void;
  onAcceptCurrentChange: () => void;
  onRejectCurrentChange: () => void;
  onAcceptAllTrackedChanges: () => void;
  onRejectAllTrackedChanges: () => void;
  onShowStatsSummary: () => void;
  // Help
  onOpenHelp: (tab: 'shortcuts' | 'guide' | 'tour' | 'whats-new' | 'bug-report' | 'about') => void;
  onOpenBetaReleaseNotes?: () => void;
  // Extended Desktop Word 1:1 handlers
  onPasteWithMode?: (mode: 'keep' | 'merge' | 'plain') => void;
  onApplyUnderlineStyle?: (style: 'solid' | 'double' | 'dashed') => void;
  onApplyTextEffect?: (effect: TextEffectId) => void;
  onApplyBulletStyle?: (preset: BulletPresetId, customGlyph?: string) => void;
  onInsertNumberingStyle?: (listType: NumberingPresetId) => void;
  onSetNumberingValue?: (startNum: number) => void;
  onApplyMultilevelStyle?: (preset: MultilevelPresetId) => void;
  onToggleParagraphSpace?: (position: 'before' | 'after') => void;
  onSelectObjects?: () => void;
  onOpenAcademicTools?: () => void;
  onOpenFontModal?: () => void;
  onApplyCoverPreset?: (preset: 'skripsi' | 'makalah' | 'laporan' | 'modern') => void;
  onOpenIsometricAssets?: () => void;
  onCaptureScreenshot?: () => void;
  onInsertTextFromFile?: () => void;
  onSaveDesignDefault?: () => void;
  onArrangeMedia?: (action: ArrangeAction) => void;
  selectionPaneOpen?: boolean;
  onToggleSelectionPane?: () => void;
  onAddTextTocLevel?: (level: 0 | 1 | 2 | 3) => void;
  onNextFootnote?: () => void;
  onOpenManageSources?: () => void;
  onOpenIndexGlossary?: () => void;
  onOpenEnvelopeLabel?: (mode: 'envelope' | 'label' | 'rules') => void;
  onInsertAddressBlock?: () => void;
  onInsertGreetingLine?: () => void;
  onHighlightMergeFields?: () => void;
  onCheckMailMergeErrors?: () => void;
  onOpenThesaurus?: () => void;
  onOpenTranslate?: () => void;
  restrictEditing?: boolean;
  onToggleRestrictEditing?: () => void;
  documentViewMode?: DocumentViewMode;
  onChangeDocumentViewMode?: (mode: DocumentViewMode) => void;
  pageMovement?: PageMovementMode;
  onChangePageMovement?: (mode: PageMovementMode) => void;
  onOpenImmersiveReader?: () => void;
  onOpenZoomModal?: () => void;
  onZoomOnePage?: () => void;
  onZoomMultiplePages?: () => void;
  splitView?: boolean;
  onToggleSplitView?: () => void;
  onOpenNewWindow?: () => void;
  onOpenMacros?: () => void;
  onOpenDocProperties?: () => void;
  onOpenRecentDocuments?: () => void;
  savedDocCount?: number;
  onOpenFeedback?: () => void;
  onOpenAbout?: () => void;
  // 5-Tab 1:1 Desktop Parity Handlers
  onApplyDocumentTheme?: (theme: DocumentThemePreset) => void;
  onResetDocumentTheme?: () => void;
  onResetStyleSet?: () => void;
  onOpenPageBordersModal?: () => void;
  onOpenParagraphModal?: () => void;
  onApplyTocPreset?: (preset: 'classic' | 'modern') => void;
  onRemoveToc?: () => void;
  onNavigateFootnote?: (direction: 'next-fn' | 'prev-fn' | 'next-en' | 'prev-en') => void;
  onShowNotes?: () => void;
  onOpenBibTexImport?: () => void;
  onMarkIndexEntry?: () => void;
  onInsertIndexBlock?: () => void;
  onOpenTableOfAuthorities?: () => void;
  onMarkAuthorityCitation?: () => void;
  mailMergeDocType?: MailMergeDocType;
  onSelectMailMergeDocType?: (kind: MailMergeDocType) => void;
  onImportMailMergeCsv?: () => void;
  highlightMergeFields?: boolean;
  onOpenMatchFields?: () => void;
  onUpdateAllLabels?: () => void;
  onOpenFindRecipient?: () => void;
  onJumpMailMergeIndex?: (index: number) => void;
  onGenerateAllMailMergePages?: () => void;
  onExportMailMergeDocx?: () => void;
  readAloudRate?: number;
  onChangeReadAloudRate?: (rate: number) => void;
  onOpenAccessibilityCheck?: () => void;
  proofingLanguage?: 'id' | 'en';
  onChangeProofingLanguage?: (lang: 'id' | 'en') => void;
  onDeleteActiveComment?: () => void;
  markupView?: MarkupViewMode;
  onChangeMarkupView?: (mode: MarkupViewMode) => void;
  markupFilters?: MarkupFilters;
  onToggleMarkupFilter?: (key: keyof MarkupFilters) => void;
  reviewingPaneOpen?: boolean;
  onToggleReviewingPane?: () => void;
  onOpenCompareModal?: () => void;
  onOpenProtectModal?: () => void;
  hideInk?: boolean;
  onToggleHideInk?: () => void;
  // Backstage View & Customize Ribbon Options
  onOpenFileBackstage?: () => void;
  visibleRibbonTabs?: Record<'design' | 'layout' | 'references' | 'mailings' | 'review' | 'view' | 'help', boolean>;
  autoCollapseRibbon?: boolean;
}

export const RIBBON_FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72];
export const RIBBON_MODE_STORAGE_KEY = 'awandocs_ribbon_mode_v1';

export const LINE_SPACINGS = [
  { label: '1.0', desc: 'Tunggal', descEn: 'Single', value: 1.0 },
  { label: '1.15', desc: 'Rapat', descEn: 'Compact', value: 1.15 },
  { label: '1.5', desc: 'Standar Skripsi', descEn: 'Thesis Standard', value: 1.5 },
  { label: '2.0', desc: 'Ganda', descEn: 'Double', value: 2.0 },
  { label: '2.5', desc: 'Longgar', descEn: 'Wide', value: 2.5 },
  { label: '3.0', desc: 'Ekstra', descEn: 'Triple', value: 3.0 },
];

// MS Word Theme Colors: 10 columns x 6 rows (1 main row + 5 light-to-dark shade tiers).
// Columns: White, Black, Navy Blue, Accent Blue, Orange, Gray, Gold, Sky Blue, Green, Maroon.
export const THEME_COLOR_ROWS: Array<Array<{ hex: string; label: string; labelEn: string }>> = [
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

export const STANDARD_COLORS: Array<{ hex: string; label: string; labelEn: string }> = [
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

// 15 Standard MS Word Highlight Colors (5x3 grid).
export const HIGHLIGHT_SWATCHES: Array<{ hex: string; label: string; labelEn: string }> = [
  { hex: '#FFFF00', label: 'Kuning', labelEn: 'Yellow' },
  { hex: '#00FF00', label: 'Hijau Neon', labelEn: 'Bright Green' },
  { hex: '#00FFFF', label: 'Cyan', labelEn: 'Turquoise' },
  { hex: '#FF00FF', label: 'Pink', labelEn: 'Pink' },
  { hex: '#0000FF', label: 'Biru', labelEn: 'Blue' },
  { hex: '#FF0000', label: 'Merah', labelEn: 'Red' },
  { hex: '#000080', label: 'Biru Tua', labelEn: 'Dark Blue' },
  { hex: '#008080', label: 'Teal', labelEn: 'Teal' },
  { hex: '#008000', label: 'Hijau Tua', labelEn: 'Green' },
  { hex: '#800080', label: 'Ungu', labelEn: 'Violet' },
  { hex: '#800000', label: 'Merah Tua', labelEn: 'Dark Red' },
  { hex: '#808000', label: 'Kuning Tua', labelEn: 'Dark Yellow' },
  { hex: '#808080', label: 'Abu Tua', labelEn: 'Gray 50%' },
  { hex: '#C0C0C0', label: 'Abu Muda', labelEn: 'Gray 25%' },
  { hex: '#000000', label: 'Hitam', labelEn: 'Black' },
];
export const SHADING_COLORS = [
  { label: 'Tanpa Latar', labelEn: 'No Color', value: 'transparent' },
  { label: 'Biru Akademik', labelEn: 'Academic Blue', value: '#EDF2FA' },
  { label: 'Kuning Lembut', labelEn: 'Soft Yellow', value: '#FEF9C3' },
  { label: 'Hijau Lembut', labelEn: 'Soft Green', value: '#DCFCE7' },
  { label: 'Merah Muda', labelEn: 'Soft Pink', value: '#FCE7F3' },
  { label: 'Abu Netral', labelEn: 'Neutral Gray', value: '#F1F5F9' },
];

export const BORDER_OPTIONS: Array<{ id: ParagraphBorderStyle; label: string; labelEn: string }> = [
  { id: 'none', label: 'Tanpa Garis Batas', labelEn: 'No Border' },
  { id: 'all', label: 'Semua Sisi (Kotak)', labelEn: 'Outside Borders (Box)' },
  { id: 'bottom', label: 'Garis Bawah', labelEn: 'Bottom Border' },
  { id: 'top', label: 'Garis Atas', labelEn: 'Top Border' },
  { id: 'left', label: 'Garis Kiri Aksen', labelEn: 'Left Accent Border' },
];

export const SPECIAL_SYMBOLS = [
  'α', 'β', 'γ', 'δ', 'θ', 'λ', 'μ', 'π', 'σ', 'Ω',
  '∑', '∫', '√', '±', '×', '÷', '≤', '≥', '≠', '≈',
  '∞', '°', '©', '®', '™',
  'ā', 'ī', 'ū', 'ṣ', 'ḍ', 'ṭ', 'ẓ', 'ḥ', '‘', '’',
];

export const MARGIN_PRESETS: Array<{ label: string; labelEn: string; desc: string; descEn: string; margins: PageMarginsCm }> = [
  { label: 'Normal', labelEn: 'Normal', desc: '2,54 cm semua sisi', descEn: '2.54 cm all sides', margins: { top: 2.54, left: 2.54, bottom: 2.54, right: 2.54 } },
  { label: 'Sempit (Narrow)', labelEn: 'Narrow', desc: '1,27 cm semua sisi', descEn: '1.27 cm all sides', margins: { top: 1.27, left: 1.27, bottom: 1.27, right: 1.27 } },
  { label: 'Sedang (Moderate)', labelEn: 'Moderate', desc: '2,54 / 1,91 cm', descEn: '2.54 / 1.91 cm', margins: { top: 2.54, left: 1.91, bottom: 2.54, right: 1.91 } },
  { label: 'Lebar (Wide)', labelEn: 'Wide', desc: '2,54 / 5,08 cm', descEn: '2.54 / 5.08 cm', margins: { top: 2.54, left: 5.08, bottom: 2.54, right: 5.08 } },
  { label: 'Skripsi 4-4-3-3', labelEn: 'Thesis 4-4-3-3', desc: 'Atas/Kiri 4 · Bawah/Kanan 3', descEn: 'Top/Left 4 · Bottom/Right 3', margins: { top: 4, left: 4, bottom: 3, right: 3 } },
  { label: 'Makalah 3-3-3-3', labelEn: 'Paper 3-3-3-3', desc: '3 cm semua sisi', descEn: '3 cm all sides', margins: { top: 3, left: 3, bottom: 3, right: 3 } },
  { label: 'Soal 2 cm', labelEn: 'Exam 2 cm', desc: 'Hemat Soal 2 cm', descEn: 'Compact 2 cm', margins: { top: 2, left: 2, bottom: 2, right: 2 } },
];

export const WATERMARK_PRESETS = [
  { label: 'Tanpa Watermark', labelEn: 'No Watermark', value: '', valueEn: '' },
  { label: 'DRAFT', labelEn: 'DRAFT', value: 'DRAFT', valueEn: 'DRAFT' },
  { label: 'RAHASIA', labelEn: 'CONFIDENTIAL', value: 'RAHASIA', valueEn: 'CONFIDENTIAL' },
  { label: 'DILARANG MENYALIN', labelEn: 'DO NOT COPY', value: 'DILARANG MENYALIN', valueEn: 'DO NOT COPY' },
  { label: 'SALINAN', labelEn: 'COPY', value: 'SALINAN', valueEn: 'COPY' },
];

export const VISUAL_STYLES: Array<{
  id: VisualStyleId;
  label: string;
  labelEn: string;
  preview: string;
  previewEn: string;
  previewClass: string;
}> = [
  { id: 'normal', label: 'Normal', labelEn: 'Normal', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[12px] font-normal text-[var(--m3-on-surface)]' },
  { id: 'no-spacing', label: 'Tanpa Spasi', labelEn: 'No Spacing', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] leading-none tracking-tight text-[var(--m3-on-surface)]' },
  { id: 'h1', label: 'Heading 1', labelEn: 'Heading 1', preview: 'AaBbCc', previewEn: 'AaBbCc', previewClass: 'font-serif text-[14px] font-bold text-[var(--m3-primary)]' },
  { id: 'h2', label: 'Heading 2', labelEn: 'Heading 2', preview: 'AaBbCc', previewEn: 'AaBbCc', previewClass: 'font-serif text-[12.5px] font-bold text-[var(--m3-primary)]/90' },
  { id: 'title', label: 'Judul (Title)', labelEn: 'Title', preview: 'AaBb', previewEn: 'AaBb', previewClass: 'font-serif text-[16px] font-extrabold tracking-tight text-[var(--m3-on-surface)]' },
  { id: 'subtitle', label: 'Subjudul', labelEn: 'Subtitle', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] italic text-[var(--m3-on-surface-variant)]' },
  { id: 'subtle-emphasis', label: 'Penekanan Halus', labelEn: 'Subtle Emphasis', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] italic text-[var(--m3-on-surface-variant)]' },
  { id: 'emphasis', label: 'Penekanan', labelEn: 'Emphasis', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] italic text-[var(--m3-on-surface)]' },
  { id: 'intense-emphasis', label: 'Penekanan Kuat', labelEn: 'Intense Emphasis', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] italic font-semibold text-[var(--m3-primary)]' },
  { id: 'strong', label: 'Tebal Kuat', labelEn: 'Strong', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[12px] font-extrabold text-[var(--m3-on-surface)]' },
  { id: 'quote', label: 'Kutipan', labelEn: 'Quote', preview: '“AaBbCc”', previewEn: '“AaBbCc”', previewClass: 'font-serif text-[11.5px] italic text-[var(--m3-on-surface-variant)] border-l-2 border-[var(--m3-primary)] pl-1.5' },
  { id: 'intense-quote', label: 'Kutipan Tegas', labelEn: 'Intense Quote', preview: 'AaBbCc', previewEn: 'AaBbCc', previewClass: 'font-serif text-[11px] italic font-medium text-[var(--m3-primary)] border-y border-[var(--m3-primary)]/70 py-0.5 px-1' },
  { id: 'subtle-reference', label: 'Referensi Halus', labelEn: 'Subtle Reference', preview: 'AABBCC', previewEn: 'AABBCC', previewClass: 'font-serif text-[10.5px] tracking-wider uppercase text-[var(--m3-on-surface-variant)]' },
  { id: 'intense-reference', label: 'Referensi Tegas', labelEn: 'Intense Reference', preview: 'AABBCC', previewEn: 'AABBCC', previewClass: 'font-serif text-[10.5px] font-bold tracking-wider uppercase text-[var(--m3-primary)] underline decoration-[var(--m3-primary)]/70 underline-offset-2' },
  { id: 'book-title', label: 'Judul Buku', labelEn: 'Book Title', preview: 'AaBbCcDd', previewEn: 'AaBbCcDd', previewClass: 'font-serif text-[11.5px] font-bold italic tracking-wide text-[var(--m3-on-surface)]' },
  { id: 'list-paragraph', label: 'Paragraf Daftar', labelEn: 'List Paragraph', preview: '↳ AaBbCc', previewEn: '↳ AaBbCc', previewClass: 'font-serif text-[11px] pl-1 text-[var(--m3-on-surface)]' },
];

export const CASE_OPTIONS: Array<{ mode: TextCaseMode; label: string; example: string; exampleEn: string }> = [
  { mode: 'sentence', label: 'Sentence case', example: 'Huruf kapital di awal kalimat', exampleEn: 'Capitalize first letter of sentence' },
  { mode: 'lower', label: 'lowercase', example: 'semua huruf kecil', exampleEn: 'all lowercase letters' },
  { mode: 'upper', label: 'UPPERCASE', example: 'SEMUA HURUF BESAR', exampleEn: 'ALL UPPERCASE LETTERS' },
  { mode: 'title', label: 'Capitalize Each Word', example: 'Kapital Setiap Awal Kata', exampleEn: 'Capitalize Each Word Start' },
];

export interface StyleSetPresetItem {
  id: DocStyleSetId;
  label: string;
  labelEn: string;
  shortLabel: string;
  shortLabelEn: string;
  desc: string;
  descEn: string;
  fontFamily: string;
  headingFont: string;
  fontSizePt: number;
  accentColor: DocAccentColor;
  accentHex: string;
  lineSpacing: number;
  paraAfterPt: number;
  titleAlign: 'center' | 'left';
  titleUppercase?: boolean;
  titleStyle: 'plain' | 'underline' | 'double-rule' | 'shaded-banner' | 'left-bar';
  h1Style: 'plain' | 'underline' | 'left-bar' | 'shaded-bar' | 'centered' | 'uppercase-light';
  lineGapClass: string;
}

export const STYLE_SETS: StyleSetPresetItem[] = [
  {
    id: 'academic-classic',
    label: 'Default / Akademik',
    labelEn: 'Default / Academic',
    shortLabel: 'Akademik',
    shortLabelEn: 'Academic',
    desc: 'Times New Roman 12pt · Spasi 1.5',
    descEn: 'Times New Roman 12pt · 1.5 Spacing',
    fontFamily: 'Times New Roman',
    headingFont: 'Times New Roman',
    fontSizePt: 12,
    accentColor: 'ocean',
    accentHex: '#0B57D0',
    lineSpacing: 1.5,
    paraAfterPt: 6,
    titleAlign: 'center',
    titleUppercase: true,
    titleStyle: 'plain',
    h1Style: 'plain',
    lineGapClass: 'gap-[3px]',
  },
  {
    id: 'basic-elegant',
    label: 'Dasar (Elegan)',
    labelEn: 'Basic (Elegant)',
    shortLabel: 'Elegan',
    shortLabelEn: 'Elegant',
    desc: 'Georgia · Judul klasik bergaris halus',
    descEn: 'Georgia · Classic centered title & subtle rule',
    fontFamily: 'Georgia',
    headingFont: 'Georgia',
    fontSizePt: 11.5,
    accentColor: 'violet',
    accentHex: '#5B4596',
    lineSpacing: 1.35,
    paraAfterPt: 6,
    titleAlign: 'center',
    titleUppercase: true,
    titleStyle: 'underline',
    h1Style: 'underline',
    lineGapClass: 'gap-[2.5px]',
  },
  {
    id: 'basic-simple',
    label: 'Dasar (Sederhana)',
    labelEn: 'Basic (Simple)',
    shortLabel: 'Sederhana',
    shortLabelEn: 'Simple',
    desc: 'Calibri 11pt · Rata kiri bersih',
    descEn: 'Calibri 11pt · Clean flush-left hierarchy',
    fontFamily: 'Calibri',
    headingFont: 'Calibri',
    fontSizePt: 11,
    accentColor: 'ocean',
    accentHex: '#1F4E79',
    lineSpacing: 1.15,
    paraAfterPt: 6,
    titleAlign: 'left',
    titleStyle: 'plain',
    h1Style: 'plain',
    lineGapClass: 'gap-[2px]',
  },
  {
    id: 'basic-stylish',
    label: 'Dasar (Bergaya)',
    labelEn: 'Basic (Stylish)',
    shortLabel: 'Bergaya',
    shortLabelEn: 'Stylish',
    desc: 'Segoe UI · Aksen vertikal modern',
    descEn: 'Segoe UI · Crisp vertical accent bars',
    fontFamily: 'Segoe UI',
    headingFont: 'Segoe UI',
    fontSizePt: 11,
    accentColor: 'emerald',
    accentHex: '#146C2E',
    lineSpacing: 1.15,
    paraAfterPt: 8,
    titleAlign: 'left',
    titleUppercase: true,
    titleStyle: 'left-bar',
    h1Style: 'left-bar',
    lineGapClass: 'gap-[2px]',
  },
  {
    id: 'bw-classic',
    label: 'Hitam & Putih (Klasik)',
    labelEn: 'Black & White (Classic)',
    shortLabel: 'B&W Klasik',
    shortLabelEn: 'B&W Classic',
    desc: 'Times New Roman · Monokrom formal',
    descEn: 'Times New Roman · Formal monochrome print',
    fontFamily: 'Times New Roman',
    headingFont: 'Times New Roman',
    fontSizePt: 12,
    accentColor: 'classic-black',
    accentHex: '#111827',
    lineSpacing: 1.5,
    paraAfterPt: 6,
    titleAlign: 'center',
    titleUppercase: true,
    titleStyle: 'underline',
    h1Style: 'underline',
    lineGapClass: 'gap-[3px]',
  },
  {
    id: 'casual',
    label: 'Kasual',
    labelEn: 'Casual',
    shortLabel: 'Kasual',
    shortLabelEn: 'Casual',
    desc: 'Verdana · Hangat & nyaman dibaca',
    descEn: 'Verdana · Relaxed spacing & warm tone',
    fontFamily: 'Verdana',
    headingFont: 'Trebuchet MS',
    fontSizePt: 10.5,
    accentColor: 'emerald',
    accentHex: '#0F766E',
    lineSpacing: 1.35,
    paraAfterPt: 8,
    titleAlign: 'left',
    titleStyle: 'plain',
    h1Style: 'plain',
    lineGapClass: 'gap-[2.5px]',
  },
  {
    id: 'centered',
    label: 'Rata Tengah',
    labelEn: 'Centered',
    shortLabel: 'Tengah',
    shortLabelEn: 'Centered',
    desc: 'Cambria · Judul & heading simetris tengah',
    descEn: 'Cambria · Symmetrical centered title & headings',
    fontFamily: 'Cambria',
    headingFont: 'Cambria',
    fontSizePt: 11.5,
    accentColor: 'ocean',
    accentHex: '#1D4ED8',
    lineSpacing: 1.25,
    paraAfterPt: 6,
    titleAlign: 'center',
    titleUppercase: true,
    titleStyle: 'double-rule',
    h1Style: 'centered',
    lineGapClass: 'gap-[2.5px]',
  },
  {
    id: 'lines-distinctive',
    label: 'Garis (Tegas)',
    labelEn: 'Lines (Distinctive)',
    shortLabel: 'Garis',
    shortLabelEn: 'Lines',
    desc: 'Calibri · Garis tipis tegas tiap heading',
    descEn: 'Calibri · Distinctive hairline rules on headings',
    fontFamily: 'Calibri',
    headingFont: 'Cambria',
    fontSizePt: 11,
    accentColor: 'maroon',
    accentHex: '#9C4146',
    lineSpacing: 1.15,
    paraAfterPt: 6,
    titleAlign: 'left',
    titleUppercase: true,
    titleStyle: 'double-rule',
    h1Style: 'underline',
    lineGapClass: 'gap-[2px]',
  },
  {
    id: 'minimalist',
    label: 'Minimalis',
    labelEn: 'Minimalist',
    shortLabel: 'Minimalis',
    shortLabelEn: 'Minimalist',
    desc: 'Arial · Tipografi lega & ultra-bersih',
    descEn: 'Arial · Airy uppercase headings, zero clutter',
    fontFamily: 'Arial',
    headingFont: 'Arial',
    fontSizePt: 11,
    accentColor: 'classic-black',
    accentHex: '#334155',
    lineSpacing: 1.35,
    paraAfterPt: 8,
    titleAlign: 'left',
    titleUppercase: true,
    titleStyle: 'plain',
    h1Style: 'uppercase-light',
    lineGapClass: 'gap-[2.5px]',
  },
  {
    id: 'shaded',
    label: 'Berbayang (Shaded)',
    labelEn: 'Shaded',
    shortLabel: 'Shaded',
    shortLabelEn: 'Shaded',
    desc: 'Segoe UI · Pita latar aksen pada judul & H1',
    descEn: 'Segoe UI · Accent-shaded title & heading bands',
    fontFamily: 'Segoe UI',
    headingFont: 'Segoe UI',
    fontSizePt: 11,
    accentColor: 'ocean',
    accentHex: '#0B57D0',
    lineSpacing: 1.15,
    paraAfterPt: 6,
    titleAlign: 'left',
    titleUppercase: true,
    titleStyle: 'shaded-banner',
    h1Style: 'shaded-bar',
    lineGapClass: 'gap-[2px]',
  },
];

export type PopoverKind =
  | 'pasteMode'
  | 'fontFamily'
  | 'fontSize'
  | 'underlineStyle'
  | 'textEffects'
  | 'lineSpacing'
  | 'textColor'
  | 'highlight'
  | 'caseMenu'
  | 'bulletLibrary'
  | 'numberingStyle'
  | 'multilevelLibrary'
  | 'sortMenu'
  | 'shading'
  | 'borders'
  | 'stylesGallery'
  | 'selectMenu'
  | 'coverGallery'
  | 'tableGrid'
  | 'shapes'
  | 'quickParts'
  | 'wordArt'
  | 'breaks'
  | 'margins'
  | 'pageNum'
  | 'symbol'
  | 'watermark'
  | 'pageColor'
  | 'pageBorder'
  | 'shapeEffects'
  | 'arrangeMenu'
  | 'addTocLevel'
  | 'quickJump'
  | 'mergeField'
  | 'docThemes'
  | 'docStyleSets'
  | 'docColors'
  | 'docFonts'
  | 'docParagraphSpacing'
  | 'pageOrientation'
  | 'pageSize'
  | 'pageColumns'
  | 'lineNumbers'
  | 'hyphenationMenu'
  | 'objPosition'
  | 'objWrap'
  | 'objAlign'
  | 'objGroup'
  | 'objRotate'
  | 'tocMenu'
  | 'nextFootnoteMenu'
  | 'listFigTableMenu'
  | 'startMailMerge'
  | 'selectRecipients'
  | 'finishMerge'
  | 'readAloudSpeed'
  | 'languageMenu'
  | 'markupView'
  | 'showMarkup'
  | null;

/* Portal Popover (Never Clipped by Overflow, Strict Single-Scroll Outer Shell) */
interface RibbonPortalPopoverProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  widthPx: number;
  align?: 'left' | 'right';
  role?: string;
  ariaLabel: string;
  /** Set true when children manage their own fixed header/footer + single flex-1 overflow-y-auto body */
  customScroll?: boolean;
  className?: string;
  children: React.ReactNode;
}

export const RibbonPortalPopover: React.FC<RibbonPortalPopoverProps> = ({
  open,
  anchorEl,
  widthPx,
  align = 'left',
  role = 'menu',
  ariaLabel,
  customScroll = false,
  className = '',
  children,
}) => {
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setCoords(null);
      return;
    }
    const updatePosition = () => {
      const rect = anchorEl.getBoundingClientRect();
      const SAFE_PAD = 12;
      const GAP = 5;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const effectiveWidth = Math.min(widthPx, vw - SAFE_PAD * 2);
      let left = align === 'right' ? rect.right - effectiveWidth : rect.left;
      left = Math.max(SAFE_PAD, Math.min(left, vw - effectiveWidth - SAFE_PAD));

      const spaceBelow = Math.max(0, vh - rect.bottom - GAP - SAFE_PAD);
      const spaceAbove = Math.max(0, rect.top - GAP - SAFE_PAD);
      const opensUp = spaceBelow < 220 && spaceAbove > spaceBelow;

      if (opensUp) {
        const bottom = Math.max(SAFE_PAD, vh - rect.top + GAP);
        const maxHeight = Math.max(150, Math.min(vh - SAFE_PAD * 2, spaceAbove));
        setCoords({ bottom, left, width: effectiveWidth, maxHeight });
      } else {
        const top = Math.max(SAFE_PAD, Math.min(rect.bottom + GAP, vh - 150));
        const maxHeight = Math.max(150, vh - top - SAFE_PAD);
        setCoords({ top, left, width: effectiveWidth, maxHeight });
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorEl, widthPx, align]);

  if (!open || !coords || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-ribbon-popover="true"
      role={role}
      aria-label={ariaLabel}
      style={{
        position: 'fixed',
        ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
        ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
        left: `${coords.left}px`,
        width: `${coords.width}px`,
        maxHeight: `${coords.maxHeight}px`,
      }}
      className="m3-popover-animate no-print z-50 flex flex-col overflow-hidden rounded-2xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]"
    >
      {customScroll ? (
        <div className={`flex-1 min-h-0 flex flex-col overflow-hidden ${className}`}>{children}</div>
      ) : (
        <div className={`flex-1 min-h-0 overflow-y-auto overscroll-contain ${className}`}>{children}</div>
      )}
    </div>,
    document.body
  );
};

/* Classic Stacked Ribbon Group Container with Uniform Full-Height Vertical Divider + Optional Dialog Launcher */
export const RibbonGroup: React.FC<{
  label: string;
  onDialogLaunch?: () => void;
  dialogLaunchTitle?: string;
  children: React.ReactNode;
}> = ({ label, onDialogLaunch, dialogLaunchTitle, children }) => {
  const { t } = useI18n();
  const launchLabel = dialogLaunchTitle || t('ribbon.dialog.open', { label });
  return (
    <div
      role="group"
      aria-label={label}
      className="group/rg flex items-stretch shrink-0 last:[&>.ribbon-sep]:hidden"
    >
      <div className="flex flex-col justify-between gap-1.5 px-2 group-first/rg:pl-0.5 shrink-0">
        <div className="flex items-center gap-1 min-h-[62px]">{children}</div>
        <div className="relative flex items-center justify-center gap-1 pb-0.5 select-none">
          <span className="text-[11px] leading-[1.3] font-medium text-[var(--m3-on-surface-variant)] text-center whitespace-nowrap">
            {label}
          </span>
          {onDialogLaunch && (
            <button
              type="button"
              title={launchLabel}
              aria-label={launchLabel}
              onMouseDown={(e) => e.preventDefault()}
              onClick={onDialogLaunch}
              className="h-4 w-4 rounded hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-primary)] flex items-center justify-center text-[10px] leading-none font-bold cursor-pointer shrink-0"
            >
              ↘
            </button>
          )}
        </div>
      </div>
      <span
        aria-hidden="true"
        className="ribbon-sep w-px bg-[var(--m3-outline-variant)]/60 self-stretch my-1 shrink-0"
      />
    </div>
  );
};

/* Large Icon-Top Label-Bottom Classic Word Button (Locked 62px height for exact parity with 2-row & 3-row stacks) */
export const BigBtn: React.FC<{
  title: string;
  label: string;
  icon: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  primary?: boolean;
  hasChevron?: boolean;
}> = ({ title, label, icon, onClick, disabled, active, primary, hasChevron }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-[62px] min-w-[46px] px-1.5 rounded-xl flex flex-col items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors shrink-0 box-border ${
      primary
        ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
        : active
          ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
          : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    <span className="shrink-0 flex items-center justify-center">{icon}</span>
    <span className="text-[10.5px] font-semibold leading-[1.15] text-center whitespace-nowrap flex items-center gap-0.5">
      <span>{label}</span>
      {hasChevron && <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0" />}
    </span>
  </button>
);

/* Compact Mini Button for 2-Row Font / Paragraph Grids (Locked h-7 = 28px) */
export const MiniBtn: React.FC<{
  title: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ title, onClick, disabled, active, className = '', children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    className={`m3-tactile h-7 min-w-7 px-1.5 rounded-md flex items-center justify-center gap-0.5 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[11px] font-semibold whitespace-nowrap shrink-0 box-border ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    } ${className}`}
  >
    {children}
  </button>
);

/* Slim Horizontal Row Button for 3-Row Vertical Stacks (3 x 20px + 2 x 1px = 62px exact match to BigBtn) */
export const StackBtn: React.FC<{
  title: string;
  label: string;
  icon?: React.ReactNode;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onDoubleClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  hasChevron?: boolean;
}> = ({ title, label, icon, onClick, onDoubleClick, disabled, active, hasChevron }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    onDoubleClick={onDoubleClick}
    className={`m3-tactile h-[20px] px-1.5 rounded-md flex items-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[10.5px] font-medium whitespace-nowrap text-left shrink-0 box-border ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold ring-1 ring-inset ring-[var(--m3-primary)]/35'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    {icon && <span className="shrink-0 flex items-center">{icon}</span>}
    <span className="leading-[1.2]">{label}</span>
    {hasChevron && <ChevronDown className="w-2.5 h-2.5 opacity-70 shrink-0 ml-auto" />}
  </button>
);

/* Simplified 1-Row Button (Mobile & Compact Mode) */
export const SimpleBtn: React.FC<{
  title: string;
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  onDoubleClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  active?: boolean;
  children: React.ReactNode;
}> = ({ title, onClick, onDoubleClick, disabled, active, children }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    aria-pressed={active}
    disabled={disabled}
    onMouseDown={(e) => e.preventDefault()}
    onClick={onClick}
    onDoubleClick={onDoubleClick}
    className={`m3-tactile h-9 sm:h-7 min-w-8 px-2 rounded-lg flex items-center justify-center gap-1 disabled:opacity-40 disabled:pointer-events-none cursor-pointer text-[11px] font-semibold whitespace-nowrap shrink-0 ${
      active
        ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] ring-1 ring-[var(--m3-primary)]/40'
        : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
    }`}
  >
    {children}
  </button>
);

export const SimpleDivider = () => (
  <div className="h-5 w-px bg-[var(--m3-outline-variant)] mx-1 shrink-0" />
);


export interface RibbonTabRuntimeProps {
  ribbonProps: WordRibbonProps;
  isClassic: boolean;
  openPopover: PopoverKind;
  togglePopover: (kind: Exclude<PopoverKind, null>, anchor: HTMLElement) => void;
  activeFontColor: string;
  activeHighlightColor: string;
}

export const isMarginEqual = (a: PageMarginsCm, b: PageMarginsCm) =>
  Math.abs(a.top - b.top) < 0.05 &&
  Math.abs(a.left - b.left) < 0.05 &&
  Math.abs(a.bottom - b.bottom) < 0.05 &&
  Math.abs(a.right - b.right) < 0.05;

export const clampNum = (raw: string, min: number, max: number) => {
  const parsed = parseFloat(raw);
  if (!Number.isFinite(parsed)) return min;
  return Math.min(max, Math.max(min, parsed));
};

export const normalizeHexColor = (raw: string): string | null => {
  const cleaned = raw.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return `#${cleaned.split('').map((c) => c + c).join('').toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
};
