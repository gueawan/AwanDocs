import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns3,
  Maximize2,
  Merge,
  Minus,
  Plus,
  Rows3,
  SplitSquareHorizontal,
  TableProperties,
  X,
} from 'lucide-react';
import {
  AwanDocument,
  BibliographyItem,
  CaptionEntry,
  CitationStyle,
  ColumnPresetKind,
  DocMetadata,
  DocSection,
  DocumentViewMode,
  EditorMode,
  MailMergeRecipient,
  MarkupFilters,
  MarkupViewMode,
  PageNumberInfo,
  PageNumberingScheme,
  PageNumberPosition,
  PageOrientation,
  PageSetupConfig,
  SectionPageSetupOverride,
  TocEntry,
} from '../types/document';
import { twipsToMm } from '../utils/ooxmlUnits';
import { layoutOoxmlTabStopsInContainer } from '../utils/ooxmlTabLayout';
import { sanitizeFootnoteHtml, triggerHighlightPulse } from '../utils/richFootnoteAndBookmark';
import {
  applyMailMergeToHtml,
  DOC_ACCENT_HEX,
  formatBibliographyEntryText,
  getFontCssStack,
  getPaperDimensionsMm,
  PAGE_COLOR_HEX,
  sortBibliography,
} from '../utils/documentLogic';
import {
  getMediaElement,
  InteractiveMediaOverlay,
} from './InteractiveMediaOverlay';
import { TableBorderPreset, TableToolbar } from './TableToolbar';
import { ColorPickerTrigger } from './ColorPickerPopover';
import { plainTextToSanitizedHtml, sanitizePastedHtml } from '../utils/pasteSanitizer';
import type {
  DrawingCanvasConfig,
  ExtendedShapeKind,
  ShapeDashStyle,
  SmartArtConfig,
} from './modals/WordInsertBuilders';
import type { ChartConfig } from './modals/WordChartModal';

export interface SurfaceContextMenuPayload {
  x: number;
  y: number;
  mode: 'text' | 'media';
  inTable?: boolean;
  selectedText: string;
  wordUnderCursor: string;
  targetMediaEl: HTMLElement | null;
  sectionId: string;
}

interface EditableRichSurfaceProps {
  sectionId: string;
  html: string;
  syncToken: number;
  editable: boolean;
  italic?: boolean;
  columns?: 1 | 2 | 3;
  columnGapMm?: number;
  columnSep?: boolean;
  columnPreset?: ColumnPresetKind;
  hyphenation?: boolean;
  structured?: boolean;
  minHeightClass?: string;
  trackChangesEnabled?: boolean;
  editorRef?: React.RefObject<HTMLDivElement | null>;
  externalCropMediaEl?: HTMLElement | null;
  onClearExternalCrop?: () => void;
  onSelectedMediaChange?: (el: HTMLElement | null) => void;
  onOpenFormatPicture?: (el: HTMLElement) => void;
  onOpenContextMenu?: (payload: SurfaceContextMenuPayload) => void;
  onChangeHtml: (html: string, immediate?: boolean) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onFocusSurface?: (sectionId: string, el: HTMLDivElement) => void;
  onEditorMouseUp?: () => void;
  onOpenHyperlink?: () => void;
  onInsertPageBreak?: () => void;
  onInsertTableCaption?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onJumpToAnchor?: (anchorName: string) => void;
  onEditFootnote?: (footnoteId: string) => void;
  onEditSmartArt?: (config: SmartArtConfig, onApplyHtml: (newHtml: string) => void) => void;
  onEditChart?: (config: ChartConfig, onApplyHtml: (newHtml: string) => void) => void;
  onEditDrawingCanvas?: (config: DrawingCanvasConfig, onApplyHtml: (newHtml: string) => void) => void;
}

const CELL_BG_SWATCHES = [
  { label: 'Putih', value: '#FFFFFF' },
  { label: 'Biru Akademik', value: '#EDF2FA' },
  { label: 'Kuning Sorot', value: '#FEF9C3' },
  { label: 'Abu Lembut', value: '#F1F5F9' },
];

const EditableRichSurface: React.FC<EditableRichSurfaceProps> = ({
  sectionId,
  html,
  syncToken,
  editable,
  italic,
  columns = 1,
  columnGapMm,
  columnSep,
  columnPreset,
  hyphenation = false,
  structured = false,
  minHeightClass = 'min-h-[110mm]',
  trackChangesEnabled = false,
  editorRef,
  externalCropMediaEl = null,
  onClearExternalCrop,
  onSelectedMediaChange,
  onOpenFormatPicture,
  onOpenContextMenu,
  onChangeHtml,
  onUndo,
  onRedo,
  onFocusSurface,
  onEditorMouseUp,
  onOpenHyperlink,
  onInsertPageBreak,
  onInsertTableCaption,
  onNavigateSection,
  onJumpToAnchor,
  onEditFootnote,
  onEditSmartArt,
  onEditChart,
  onEditDrawingCanvas,
}) => {
  const { pick } = useI18n();
  const internalRef = useRef<HTMLDivElement | null>(null);
  const staticContentRef = useRef<HTMLDivElement | null>(null);
  const targetRef = editorRef || internalRef;
  const tabLayoutRafRef = useRef<number | null>(null);
  const surfaceBoxRef = useRef<HTMLDivElement | null>(null);
  const shapeTextInputRef = useRef<HTMLInputElement | null>(null);
  const lastHtmlRef = useRef<string>('');
  const plainPasteFlagRef = useRef<boolean>(false);

  // Active contextual selections inside Manual Mode
  const activeCellRef = useRef<HTMLTableCellElement | null>(null);
  const activeImageRef = useRef<HTMLImageElement | null>(null);
  const activeShapeRef = useRef<HTMLElement | null>(null);
  const activeSmartArtRef = useRef<HTMLElement | null>(null);
  const [selectedMediaEl, setSelectedMediaEl] = useState<HTMLElement | null>(null);
  const [cropMode, setCropMode] = useState(false);
  const [tableMenuOpen, setTableMenuOpen] = useState(false);
  const [tableBorderPreset, setTableBorderPreset] = useState<TableBorderPreset>('all');
  const [tableRepeatHeader, setTableRepeatHeader] = useState<boolean>(true);
  const [imageMenuState, setImageMenuState] = useState<{
    open: boolean;
    widthPct: number;
    align: 'left' | 'center' | 'right';
  }>({ open: false, widthPct: 85, align: 'center' });
  const [shapeMenuState, setShapeMenuState] = useState<{
    open: boolean;
    kind: ExtendedShapeKind;
    text: string;
    fill: string;
    stroke: string;
    strokeWidth: number;
    dashStyle: ShapeDashStyle;
  }>({
    open: false,
    kind: 'basic-round-rect',
    text: '',
    fill: '#EDF2FA',
    stroke: '#0B57D0',
    strokeWidth: 2.2,
    dashStyle: 'solid',
  });
  const [smartArtConfig, setSmartArtConfig] = useState<SmartArtConfig | null>(null);

  useEffect(() => {
    if (externalCropMediaEl && targetRef.current?.contains(externalCropMediaEl)) {
      setSelectedMediaEl(externalCropMediaEl);
      setCropMode(true);
    }
  }, [externalCropMediaEl, targetRef]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    if (el.innerHTML !== html) {
      el.innerHTML = html || '<p><br/></p>';
    }
    lastHtmlRef.current = html;
    setTableMenuOpen(false);
    setImageMenuState((prev) => ({ ...prev, open: false }));
    setShapeMenuState((prev) => ({ ...prev, open: false }));
    setSmartArtConfig(null);
    setSelectedMediaEl(null);
    setCropMode(false);
    activeCellRef.current = null;
    activeImageRef.current = null;
    activeShapeRef.current = null;
    activeSmartArtRef.current = null;
  }, [sectionId, syncToken, editable]);

  // Cursor-safe external HTML sync (updates paper live when metadata or TemplateFormCard changes)
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    if (html === lastHtmlRef.current) return;
    if (el.innerHTML !== html) {
      el.innerHTML = html || '<p><br/></p>';
    }
    lastHtmlRef.current = html;
  }, [html, editable]);

  const scheduleTabStopLayout = () => {
    if (typeof window === 'undefined') return;
    if (tabLayoutRafRef.current !== null) {
      window.cancelAnimationFrame(tabLayoutRafRef.current);
    }
    tabLayoutRafRef.current = window.requestAnimationFrame(() => {
      tabLayoutRafRef.current = null;
      const hostEl = editable ? targetRef.current : staticContentRef.current;
      layoutOoxmlTabStopsInContainer(hostEl);
    });
  };

  // Generic WYSIWYG layout pass for OOXML tab stops & leaders (pure view layer; never mutates export semantics)
  useEffect(() => {
    const hostEl = editable ? targetRef.current : staticContentRef.current;
    if (!hostEl) return;
    scheduleTabStopLayout();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => scheduleTabStopLayout());
      ro.observe(hostEl);
    }
    let cancelled = false;
    const fontsReady = typeof document !== 'undefined' ? (document as Document & { fonts?: FontFaceSet }).fonts?.ready : undefined;
    if (fontsReady) {
      fontsReady.then(() => {
        if (!cancelled) scheduleTabStopLayout();
      }).catch(() => {});
    }
    return () => {
      cancelled = true;
      if (ro) ro.disconnect();
      if (tabLayoutRafRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(tabLayoutRafRef.current);
        tabLayoutRafRef.current = null;
      }
    };
  }, [sectionId, syncToken, html, editable, columns, columnGapMm]);

  const emitHtml = (immediate = true) => {
    const el = targetRef.current;
    if (!el) return;
    const nextHtml = el.innerHTML;
    lastHtmlRef.current = nextHtml;
    onChangeHtml(nextHtml, immediate);
    scheduleTabStopLayout();
  };

  const inspectTargetContext = (node: EventTarget | null) => {
    if (!(node instanceof HTMLElement)) return;

    const crossRef = node.closest('a.doc-crossref') as HTMLAnchorElement | null;
    if (crossRef && targetRef.current?.contains(crossRef)) {
      const targetSecId = crossRef.getAttribute('data-ref-section');
      if (targetSecId && onNavigateSection) {
        onNavigateSection(targetSecId);
        return;
      }
    }

    const smartArtFig = node.closest('figure.academic-smartart') as HTMLElement | null;
    if (smartArtFig && targetRef.current?.contains(smartArtFig)) {
      activeSmartArtRef.current = smartArtFig;
      try {
        const raw = smartArtFig.getAttribute('data-smartart') || '';
        const parsed = JSON.parse(raw) as SmartArtConfig;
        setSmartArtConfig(parsed);
      } catch {
        setSmartArtConfig(null);
      }
    } else if (!node.closest('[data-smartart-toolbar="true"]')) {
      activeSmartArtRef.current = null;
      setSmartArtConfig(null);
    }

    const shapeFig = node.closest('figure.interactive-shape') as HTMLElement | null;
    if (shapeFig && targetRef.current?.contains(shapeFig)) {
      activeShapeRef.current = shapeFig;
      setShapeMenuState({
        open: true,
        kind: (shapeFig.getAttribute('data-shape-kind') as ExtendedShapeKind) || 'basic-round-rect',
        text: shapeFig.getAttribute('data-shape-text') || '',
        fill: shapeFig.getAttribute('data-shape-fill') || '#EDF2FA',
        stroke: shapeFig.getAttribute('data-shape-stroke') || '#0B57D0',
        strokeWidth: Number(shapeFig.getAttribute('data-shape-sw') || 2.2),
        dashStyle: ((shapeFig.getAttribute('data-shape-dash') as ShapeDashStyle) || 'solid'),
      });
    } else if (!node.closest('[data-shape-toolbar="true"]') && !node.closest('[data-portal-dropdown="true"]')) {
      activeShapeRef.current = null;
      setShapeMenuState((prev) => ({ ...prev, open: false }));
    }

    const cell = node.closest('td, th') as HTMLTableCellElement | null;
    if (cell && targetRef.current?.contains(cell)) {
      activeCellRef.current = cell;
      const tbl = cell.closest('table');
      if (tbl) {
        setTableBorderPreset(
          tbl.classList.contains('borderless')
            ? 'none'
            : tbl.classList.contains('horizontal-only')
              ? 'academic'
              : 'all'
        );
        const attr = tbl.getAttribute('data-repeat-header');
        setTableRepeatHeader(attr !== 'false' && Boolean(tbl.querySelector('thead') || tbl.rows[0]?.cells[0]?.tagName === 'TH'));
      }
      setTableMenuOpen(true);
    } else if (!node.closest('[data-table-toolbar="true"]') && !node.closest('[data-portal-dropdown="true"]')) {
      activeCellRef.current = null;
      setTableMenuOpen(false);
    }

    const mediaHit = getMediaElement(node);
    if (mediaHit && targetRef.current?.contains(mediaHit)) {
      setSelectedMediaEl(mediaHit);
      onSelectedMediaChange?.(mediaHit);
    } else if (
      !node.closest('[data-media-overlay="true"]') &&
      !node.closest('[data-image-toolbar="true"]') &&
      !node.closest('[data-shape-toolbar="true"]') &&
      !node.closest('[data-format-picture-panel="true"]') &&
      !node.closest('[data-portal-dropdown="true"]')
    ) {
      setSelectedMediaEl(null);
      setCropMode(false);
      onSelectedMediaChange?.(null);
    }

    if (node.tagName === 'IMG' && targetRef.current?.contains(node) && !shapeFig && !smartArtFig) {
      const img = node as HTMLImageElement;
      activeImageRef.current = img;
      const fig = img.closest('figure');
      const currentWidth = parseInt(img.style.width, 10) || 85;
      const currentAlign = (fig?.style.textAlign as 'left' | 'center' | 'right') || 'center';
      setImageMenuState({ open: true, widthPct: currentWidth, align: currentAlign });
    } else if (
      !node.closest('[data-image-toolbar="true"]') &&
      !node.closest('[data-format-picture-panel="true"]') &&
      !node.closest('[data-portal-dropdown="true"]')
    ) {
      activeImageRef.current = null;
      setImageMenuState((prev) => ({ ...prev, open: false }));
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!onOpenContextMenu) return;
    e.preventDefault();
    if (targetRef.current) onFocusSurface?.(sectionId, targetRef.current);

    const targetNode = e.target instanceof HTMLElement ? e.target : null;
    const mediaHit = getMediaElement(targetNode);
    if (mediaHit && targetRef.current?.contains(mediaHit)) {
      setSelectedMediaEl(mediaHit);
      onSelectedMediaChange?.(mediaHit);
      onOpenContextMenu({
        x: e.clientX,
        y: e.clientY,
        mode: 'media',
        selectedText: '',
        wordUnderCursor: '',
        targetMediaEl: mediaHit,
        sectionId,
      });
      return;
    }

    const sel = window.getSelection();
    const selectedText = sel?.toString().trim() || '';
    let wordUnderCursor = selectedText.split(/\s+/)[0] || '';
    if (!wordUnderCursor && sel && sel.anchorNode && sel.anchorNode.nodeType === Node.TEXT_NODE) {
      const txt = sel.anchorNode.textContent || '';
      const off = sel.anchorOffset;
      const left = txt.slice(0, off).match(/[a-zA-Z\u00C0-\u024F]+$/)?.[0] || '';
      const right = txt.slice(off).match(/^[a-zA-Z\u00C0-\u024F]+/)?.[0] || '';
      wordUnderCursor = `${left}${right}`;
    }

    const hitCell = targetNode?.closest('td, th') as HTMLTableCellElement | null;
    const inTable = Boolean(hitCell && targetRef.current?.contains(hitCell));
    if (inTable && hitCell) {
      activeCellRef.current = hitCell;
      setTableMenuOpen(true);
    }

    onOpenContextMenu({
      x: e.clientX,
      y: e.clientY,
      mode: 'text',
      inTable,
      selectedText,
      wordUnderCursor,
      targetMediaEl: null,
      sectionId,
    });
  };

  const applyInteractiveShapeUpdate = async (next: {
    text?: string;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    dashStyle?: ShapeDashStyle;
  }) => {
    const fig = activeShapeRef.current;
    if (!fig) return;
    const updated = {
      kind: shapeMenuState.kind,
      text: next.text !== undefined ? next.text : shapeMenuState.text,
      fill: next.fill !== undefined ? next.fill : shapeMenuState.fill,
      stroke: next.stroke !== undefined ? next.stroke : shapeMenuState.stroke,
      strokeWidth: next.strokeWidth !== undefined ? next.strokeWidth : shapeMenuState.strokeWidth,
      dashStyle: next.dashStyle !== undefined ? next.dashStyle : shapeMenuState.dashStyle,
    };
    setShapeMenuState((prev) => ({ ...prev, ...updated }));
    const { buildInteractiveShapeHtml } = await import('./modals/WordShapesCatalog');
    const wrapper = document.createElement('div');
    wrapper.innerHTML = buildInteractiveShapeHtml(
      updated.kind,
      updated.fill,
      updated.stroke,
      updated.text,
      updated.strokeWidth,
      updated.dashStyle
    );
    const freshFig = wrapper.querySelector('figure');
    if (freshFig) {
      // Preserve interactive transform/wrap geometry when restyling or editing text on a shape.
      const keepAttrs = [
        'data-width-cm',
        'data-height-cm',
        'data-rotation',
        'data-wrap',
        'data-x',
        'data-y',
        'data-z',
        'data-float-side',
        'style',
      ];
      keepAttrs.forEach((attr) => {
        const val = fig.getAttribute(attr);
        if (val) freshFig.setAttribute(attr, val);
      });
      const prevImg = fig.querySelector('img');
      const freshImg = freshFig.querySelector('img');
      if (prevImg && freshImg && prevImg.getAttribute('style')) {
        freshImg.setAttribute('style', prevImg.getAttribute('style') || '');
      }
      fig.replaceWith(freshFig);
      activeShapeRef.current = freshFig;
      setSelectedMediaEl(freshFig);
      emitHtml(true);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const node = e.target instanceof HTMLElement ? e.target : null;
    if (!node || !targetRef.current) return;

    const replaceFigureFromHtml = (targetFig: HTMLElement, newHtml: string) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = newHtml;
      const fresh = wrap.querySelector('figure');
      if (fresh) {
        targetFig.replaceWith(fresh);
        setSelectedMediaEl(fresh);
        emitHtml(true);
      }
    };

    const chartFig = node.closest('figure.academic-chart') as HTMLElement | null;
    if (chartFig && targetRef.current.contains(chartFig) && onEditChart) {
      e.preventDefault();
      try {
        const parsed = JSON.parse(chartFig.getAttribute('data-chart') || '') as ChartConfig;
        onEditChart(parsed, (newHtml) => replaceFigureFromHtml(chartFig, newHtml));
      } catch {
        // Ignore invalid serialized chart JSON
      }
      return;
    }

    const smartArtFig = node.closest('figure.academic-smartart') as HTMLElement | null;
    if (smartArtFig && targetRef.current.contains(smartArtFig) && onEditSmartArt) {
      e.preventDefault();
      try {
        const parsed = JSON.parse(smartArtFig.getAttribute('data-smartart') || '') as SmartArtConfig;
        onEditSmartArt(parsed, (newHtml) => replaceFigureFromHtml(smartArtFig, newHtml));
      } catch {
        // Ignore invalid serialized SmartArt JSON
      }
      return;
    }

    const canvasFig = node.closest('figure.academic-drawing-canvas') as HTMLElement | null;
    if (canvasFig && targetRef.current.contains(canvasFig) && onEditDrawingCanvas) {
      e.preventDefault();
      try {
        const parsed = JSON.parse(canvasFig.getAttribute('data-drawing-canvas') || '') as DrawingCanvasConfig;
        onEditDrawingCanvas(parsed, (newHtml) => replaceFigureFromHtml(canvasFig, newHtml));
      } catch {
        // Ignore invalid serialized Drawing Canvas JSON
      }
      return;
    }

    const shapeFig = node.closest('figure.interactive-shape') as HTMLElement | null;
    if (shapeFig && targetRef.current.contains(shapeFig)) {
      e.preventDefault();
      inspectTargetContext(shapeFig);
      window.setTimeout(() => {
        shapeTextInputRef.current?.focus();
        shapeTextInputRef.current?.select();
      }, 20);
    }
  };

  // Interactive Table Operations
  const handleAddTableRow = () => {
    const cell = activeCellRef.current;
    const row = cell?.parentElement as HTMLTableRowElement | null;
    const table = cell?.closest('table');
    if (!row || !table) return;
    const newRow = document.createElement('tr');
    const colCount = row.cells.length || 3;
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement('td');
      td.textContent = 'Isi baru';
      newRow.appendChild(td);
    }
    row.insertAdjacentElement('afterend', newRow);
    emitHtml();
  };

  const handleAddTableRowAbove = () => {
    const cell = activeCellRef.current;
    const row = cell?.parentElement as HTMLTableRowElement | null;
    if (!row) return;
    const colCount = Math.max(1, row.cells.length);
    const newRow = document.createElement('tr');
    const isThRow = row.cells[0]?.tagName === 'TH';
    for (let i = 0; i < colCount; i++) {
      const td = document.createElement(isThRow ? 'th' : 'td');
      td.textContent = isThRow ? 'Judul Kolom' : 'Isi baru';
      newRow.appendChild(td);
    }
    row.insertAdjacentElement('beforebegin', newRow);
    emitHtml();
  };

  const handleRemoveTableRow = () => {
    const cell = activeCellRef.current;
    const row = cell?.parentElement as HTMLTableRowElement | null;
    const table = cell?.closest('table');
    if (!row || !table) return;
    if (table.rows.length <= 1) return;
    row.remove();
    activeCellRef.current = null;
    setTableMenuOpen(false);
    emitHtml();
  };

  const handleAddTableCol = (side: 'left' | 'right' = 'right') => {
    const cell = activeCellRef.current;
    const table = cell?.closest('table');
    if (!cell || !table) return;
    const colIdx = cell.cellIndex;
    Array.from(table.rows).forEach((tr, rIdx) => {
      const tag = rIdx === 0 && tr.cells[0]?.tagName === 'TH' ? 'th' : 'td';
      const newCell = document.createElement(tag);
      newCell.textContent = tag === 'th' ? 'Kolom Baru' : 'Data';
      const refCell = side === 'left' ? tr.cells[colIdx] || null : tr.cells[colIdx + 1] || null;
      tr.insertBefore(newCell, refCell);
    });
    emitHtml();
  };

  const handleRemoveTableCol = () => {
    const cell = activeCellRef.current;
    const table = cell?.closest('table');
    if (!cell || !table) return;
    const colIdx = cell.cellIndex;
    if ((table.rows[0]?.cells.length || 0) <= 1) return;
    Array.from(table.rows).forEach((tr) => {
      if (tr.cells[colIdx]) tr.cells[colIdx].remove();
    });
    activeCellRef.current = null;
    setTableMenuOpen(false);
    emitHtml();
  };

  const handleMergeCellRight = () => {
    const cell = activeCellRef.current;
    const nextSibling = cell?.nextElementSibling as HTMLTableCellElement | null;
    if (!cell || !nextSibling) return;
    cell.colSpan = (cell.colSpan || 1) + (nextSibling.colSpan || 1);
    if (nextSibling.textContent?.trim()) {
      cell.innerHTML = `${cell.innerHTML} ${nextSibling.innerHTML}`;
    }
    nextSibling.remove();
    emitHtml();
  };

  const handleSplitCell = () => {
    const cell = activeCellRef.current;
    if (!cell || !cell.parentElement) return;
    if ((cell.colSpan || 1) > 1) {
      cell.colSpan = cell.colSpan - 1;
      const td = document.createElement(cell.tagName.toLowerCase());
      td.textContent = 'Sel Baru';
      cell.insertAdjacentElement('afterend', td);
    } else {
      const td = document.createElement(cell.tagName.toLowerCase());
      td.textContent = 'Sel Baru';
      cell.insertAdjacentElement('afterend', td);
    }
    emitHtml();
  };

  const handleCellAlign9 = (vAlign: 'top' | 'middle' | 'bottom', hAlign: 'left' | 'center' | 'right') => {
    const cell = activeCellRef.current;
    if (!cell) return;
    cell.style.verticalAlign = vAlign;
    cell.style.textAlign = hAlign;
    emitHtml();
  };

  const handleToggleTableAutoFit = () => {
    const table = activeCellRef.current?.closest('table') as HTMLTableElement | null;
    if (!table) return;
    if (table.style.tableLayout === 'auto') {
      table.style.tableLayout = 'fixed';
      table.style.width = '100%';
    } else {
      table.style.tableLayout = 'auto';
      table.style.width = '100%';
    }
    emitHtml();
  };

  const handleCellBgColor = (color: string) => {
    const cell = activeCellRef.current;
    if (!cell) return;
    cell.style.backgroundColor = color;
    emitHtml();
  };

  const handleSetTableBorderPreset = (preset: TableBorderPreset) => {
    const table = activeCellRef.current?.closest('table');
    if (!table) return;
    table.classList.remove('horizontal-only', 'borderless');
    if (preset === 'academic') table.classList.add('horizontal-only');
    else if (preset === 'none') table.classList.add('borderless');
    setTableBorderPreset(preset);
    emitHtml();
  };

  const handleToggleRepeatHeaderRow = () => {
    const table = activeCellRef.current?.closest('table');
    if (!table || table.rows.length === 0) return;
    const nextVal = !tableRepeatHeader;
    table.setAttribute('data-repeat-header', nextVal ? 'true' : 'false');
    const firstRow = table.rows[0];
    if (nextVal && firstRow) {
      // Promote first row into <thead> with <th> cells so print & DOCX repeat header across pages
      let thead = table.querySelector('thead');
      if (!thead) {
        thead = document.createElement('thead');
        table.insertBefore(thead, table.firstChild);
      }
      if (firstRow.parentElement !== thead) {
        thead.appendChild(firstRow);
      }
      Array.from(firstRow.cells).forEach((c) => {
        if (c.tagName.toLowerCase() === 'td') {
          const th = document.createElement('th');
          th.innerHTML = c.innerHTML;
          if (c.colSpan > 1) th.colSpan = c.colSpan;
          if (c.getAttribute('style')) th.setAttribute('style', c.getAttribute('style') || '');
          c.replaceWith(th);
        }
      });
    }
    setTableRepeatHeader(nextVal);
    emitHtml();
  };

  // Resizable Image Operations
  const handleResizeImage = (pct: number) => {
    const img = activeImageRef.current;
    if (!img) return;
    img.style.width = `${pct}%`;
    img.style.height = 'auto';
    setImageMenuState((prev) => ({ ...prev, widthPct: pct }));
    emitHtml();
  };

  const handleAlignImage = (align: 'left' | 'center' | 'right') => {
    const img = activeImageRef.current;
    const fig = img?.closest('figure');
    if (!fig) return;
    fig.style.textAlign = align;
    setImageMenuState((prev) => ({ ...prev, align }));
    emitHtml();
  };

  // Word-style Keyboard Shortcuts (Ctrl+B/I/U/Z/Y & Tab indentation)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        document.execCommand('outdent');
      } else {
        document.execCommand('insertHTML', false, '&nbsp;&nbsp;&nbsp;&nbsp;');
      }
      emitHtml();
      return;
    }

    if (e.ctrlKey || e.metaKey) {
      if (e.key === 'Enter') {
        e.preventDefault();
        onInsertPageBreak?.();
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'a') {
        const el = targetRef.current;
        if (el) {
          e.preventDefault();
          const range = document.createRange();
          range.selectNodeContents(el);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }
        return;
      }
      if (lower === 'k') {
        e.preventDefault();
        onOpenHyperlink?.();
        return;
      } else if (lower === 'b') {
        e.preventDefault();
        document.execCommand('bold');
        emitHtml();
      } else if (lower === 'i') {
        e.preventDefault();
        document.execCommand('italic');
        emitHtml();
      } else if (lower === 'u') {
        e.preventDefault();
        document.execCommand('underline');
        emitHtml();
      } else if (lower === 'v' && e.shiftKey) {
        // Ctrl+Shift+V: flag next paste event as plain text without formatting, or read clipboard directly if browser does not fire paste
        plainPasteFlagRef.current = true;
        window.setTimeout(() => {
          plainPasteFlagRef.current = false;
        }, 120);
        return;
      } else if (lower === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (onUndo) onUndo();
        else {
          document.execCommand('undo');
          emitHtml(true);
        }
      } else if (lower === 'y' || (lower === 'z' && e.shiftKey)) {
        e.preventDefault();
        if (onRedo) onRedo();
        else {
          document.execCommand('redo');
          emitHtml(true);
        }
      }
      return;
    }

    // Track Changes: intercept printable insertions and selection deletions
    if (trackChangesEnabled) {
      const sel = window.getSelection();
      if ((e.key === 'Backspace' || e.key === 'Delete') && sel && !sel.isCollapsed) {
        e.preventDefault();
        const selected = sel.toString();
        const safe = selected.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        document.execCommand('insertHTML', false, `<del class="track-del">${safe}</del>`);
        emitHtml();
        return;
      }
      if (e.key.length === 1 && !e.altKey) {
        const anchorEl =
          sel?.anchorNode instanceof HTMLElement
            ? sel.anchorNode
            : sel?.anchorNode?.parentElement;
        if (!anchorEl?.closest('ins.track-ins')) {
          e.preventDefault();
          const safeChar = e.key.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          document.execCommand('insertHTML', false, `<ins class="track-ins">${safeChar}</ins>`);
          emitHtml();
        }
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const dt = e.clipboardData;
    if (!dt) return;
    // Let native image-file paste proceed or handle text/HTML with Smart Paste Sanitizer
    const htmlData = dt.getData('text/html');
    const plainData = dt.getData('text/plain');
    if (!htmlData && !plainData) return;

    e.preventDefault();
    const forcePlain = plainPasteFlagRef.current;
    plainPasteFlagRef.current = false;

    const sanitized =
      forcePlain || !htmlData
        ? plainTextToSanitizedHtml(plainData)
        : sanitizePastedHtml(htmlData, plainData);

    if (sanitized) {
      document.execCommand('insertHTML', false, sanitized);
      emitHtml(true);
    }
  };

  const colClass =
    columnPreset === 'left'
      ? 'a4-columns-left'
      : columnPreset === 'right'
        ? 'a4-columns-right'
        : columns === 3
          ? 'a4-columns-3'
          : columns === 2
            ? 'a4-columns-2'
            : '';
  const colRuleClass = columns > 1 && columnSep === false ? 'a4-columns-no-rule' : '';
  const colInlineStyle: React.CSSProperties | undefined =
    columns > 1 && columnPreset !== 'left' && columnPreset !== 'right'
      ? {
          columnCount: columns,
          ...(columnGapMm && columnGapMm > 0 ? { columnGap: `${columnGapMm}mm` } : {}),
          ...(columnSep === false ? { columnRule: 'none' } : {}),
        }
      : undefined;
  const hypClass = hyphenation ? 'a4-hyphenate' : '';

  const handleSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (editable) inspectTargetContext(e.target);
    const targetNode = e.target instanceof HTMLElement ? e.target : null;
    if (!targetNode) return;

    const anchorEl = targetNode.closest('a[data-internal-anchor], a[href^="#"]') as HTMLAnchorElement | null;
    if (anchorEl) {
      const anchorName = (
        anchorEl.getAttribute('data-internal-anchor') ||
        (anchorEl.getAttribute('href') || '').replace(/^#/, '')
      ).trim();
      if (anchorName) {
        e.preventDefault();
        const sel = window.getSelection();
        const hasDraggedSelection = Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
        if (!editable || e.ctrlKey || e.metaKey || !hasDraggedSelection) {
          onJumpToAnchor?.(anchorName);
        }
        return;
      }
    }

    const fnRefEl = targetNode.closest('sup[data-footnote-id]') as HTMLElement | null;
    if (fnRefEl) {
      const fnId = fnRefEl.getAttribute('data-footnote-id');
      if (fnId) {
        const sel = window.getSelection();
        const hasDraggedSelection = Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
        if (!hasDraggedSelection) {
          e.preventDefault();
          const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(fnId) : fnId;
          const fnItemEl = document.querySelector<HTMLElement>(`[data-footnote-item-id="${escapedId}"]`);
          if (fnItemEl) {
            fnItemEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            fnItemEl.focus?.({ preventScroll: true });
            triggerHighlightPulse(fnItemEl);
          }
          if (editable && onEditFootnote) {
            if (e.ctrlKey || e.metaKey || !fnItemEl) {
              onEditFootnote(fnId);
            } else {
              window.setTimeout(() => onEditFootnote(fnId), 260);
            }
          }
        }
        return;
      }
    }

    // Clicking an Endnote superscript reference in body -> jump to endnote block, focus & pulse
    const enRefEl = targetNode.closest('sup[data-endnote-id]') as HTMLElement | null;
    if (enRefEl) {
      const enId = enRefEl.getAttribute('data-endnote-id');
      if (enId) {
        const sel = window.getSelection();
        const hasDraggedSelection = Boolean(sel && !sel.isCollapsed && sel.toString().length > 0);
        if (!hasDraggedSelection) {
          e.preventDefault();
          const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(enId) : enId;
          const endnoteBlock =
            document.querySelector<HTMLElement>(`[data-endnote-block-id="${escapedId}"]`) ||
            Array.from(document.querySelectorAll<HTMLElement>('.academic-endnote')).find((block) =>
              (block.textContent || '').trim().startsWith(`e${enId}`)
            );
          if (endnoteBlock) {
            endnoteBlock.scrollIntoView({ behavior: 'smooth', block: 'center' });
            triggerHighlightPulse(endnoteBlock);
            // Move editable caret into the endnote text so user can edit immediately
            if (editable && targetRef.current?.contains(endnoteBlock)) {
              const range = document.createRange();
              range.selectNodeContents(endnoteBlock);
              range.collapse(false);
              const selection = window.getSelection();
              if (selection) {
                selection.removeAllRanges();
                selection.addRange(range);
              }
            }
          }
        }
        return;
      }
    }

    // Clicking an Endnote backref number -> jump BACK to body reference & pulse
    const enBackrefEl =
      (targetNode.closest('sup[data-endnote-backref]') as HTMLElement | null) ||
      (targetNode.closest('.academic-endnote > sup:first-child') as HTMLElement | null);
    if (enBackrefEl) {
      const rawId =
        enBackrefEl.getAttribute('data-endnote-backref') ||
        enBackrefEl.closest('.academic-endnote')?.getAttribute('data-endnote-block-id') ||
        (enBackrefEl.textContent || '').replace(/^e/i, '').trim();
      if (rawId) {
        e.preventDefault();
        e.stopPropagation();
        const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(rawId) : rawId;
        const bodyRef = document.querySelector<HTMLElement>(`sup[data-endnote-id="${escapedId}"]`);
        const bodyAnchor = document.querySelector<HTMLElement>(`span[data-endnote-anchor="${escapedId}"]`);
        const jumpTarget = bodyRef || bodyAnchor;
        if (jumpTarget) {
          jumpTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
          triggerHighlightPulse(bodyRef);
          triggerHighlightPulse(bodyAnchor);
        }
      }
    }
  };

  if (!editable) {
    return (
      <div
        ref={staticContentRef}
        style={colInlineStyle}
        onClick={handleSurfaceClick}
        className={`a4-content ${structured ? 'a4-structured-surface' : ''} ${italic ? 'italic' : ''} ${colClass} ${colRuleClass} ${hypClass}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div className="relative">
      {/* Contextual Interactive Table Editor Toolbar */}
      <TableToolbar
        open={tableMenuOpen}
        borderPreset={tableBorderPreset}
        repeatHeaderRow={tableRepeatHeader}
        onAddRowAbove={handleAddTableRowAbove}
        onAddRowBelow={handleAddTableRow}
        onDeleteRow={handleRemoveTableRow}
        onAddColLeft={() => handleAddTableCol('left')}
        onAddColRight={() => handleAddTableCol('right')}
        onDeleteCol={handleRemoveTableCol}
        onMergeRight={handleMergeCellRight}
        onSplitCell={handleSplitCell}
        onToggleAutoFit={handleToggleTableAutoFit}
        onSetBorderPreset={handleSetTableBorderPreset}
        onToggleRepeatHeaderRow={handleToggleRepeatHeaderRow}
        onSetCellAlign={handleCellAlign9}
        onSetCellBgColor={handleCellBgColor}
        onInsertTableCaption={onInsertTableCaption}
        onClose={() => setTableMenuOpen(false)}
      />

      {/* Contextual Floating Resizable Image Toolbar */}
      {imageMenuState.open && (
        <div
          data-image-toolbar="true"
          role="toolbar"
          aria-label={pick('Toolbar Ukuran dan Posisi Gambar', 'Image Size and Position Toolbar')}
          className="m3-popover-enter no-print mb-3 p-2 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] shadow-md flex flex-wrap items-center gap-1.5 font-sans text-[11px] text-[var(--m3-on-surface)]"
        >
          <span className="font-bold text-[var(--m3-primary)] px-1.5">{pick('Ukuran Gambar:', 'Image Size:')}</span>
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handleResizeImage(pct)}
              className={`m3-tactile h-7 px-2.5 rounded-lg font-semibold cursor-pointer transition-colors border ${
                imageMenuState.widthPct === pct
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)] border-[var(--m3-primary)]'
                  : 'bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] border-[var(--m3-outline-variant)]'
              }`}
            >
              {pct}%
            </button>
          ))}

          <input
            type="range"
            aria-label={pick('Geser Lebar Gambar', 'Image Width Slider')}
            min={20}
            max={100}
            value={imageMenuState.widthPct}
            onChange={(e) => handleResizeImage(Number(e.target.value))}
            style={{ accentColor: 'var(--m3-primary)' }}
            className="w-20 cursor-pointer"
          />

          <div className="flex items-center gap-0.5 pl-1.5 border-l border-[var(--m3-outline-variant)]">
            <button
              type="button"
              aria-label={pick('Gambar Rata Kiri', 'Align Image Left')}
              onClick={() => handleAlignImage('left')}
              className={`m3-tactile h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer ${
                imageMenuState.align === 'left'
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)]'
              }`}
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={pick('Gambar Rata Tengah', 'Align Image Center')}
              onClick={() => handleAlignImage('center')}
              className={`m3-tactile h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer ${
                imageMenuState.align === 'center'
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)]'
              }`}
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label={pick('Gambar Rata Kanan', 'Align Image Right')}
              onClick={() => handleAlignImage('right')}
              className={`m3-tactile h-7 w-7 rounded-lg flex items-center justify-center cursor-pointer ${
                imageMenuState.align === 'right'
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)]'
              }`}
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setImageMenuState((p) => ({ ...p, open: false }))}
            aria-label={pick('Tutup Toolbar Gambar', 'Close Image Toolbar')}
            className="ml-auto h-6 w-6 rounded-lg hover:bg-[var(--m3-surface)] flex items-center justify-center cursor-pointer text-[var(--m3-on-surface-variant)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Contextual Interactive Shape Toolbar (Text, Fill, Stroke, Stroke Width, Dash Style) */}
      {shapeMenuState.open && (
        <div
          data-shape-toolbar="true"
          role="toolbar"
          aria-label={pick('Toolbar Edit Bentuk SVG', 'SVG Shape Edit Toolbar')}
          className="m3-popover-enter no-print mb-3 p-2 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] shadow-md flex flex-wrap items-center gap-2 font-sans text-[11px] text-[var(--m3-on-surface)]"
        >
          <span className="font-bold text-[var(--m3-primary)] px-1">{pick('Edit Bentuk', 'Edit Shape')}</span>
          {shapeMenuState.kind !== 'line-double' && (
            <input
              ref={shapeTextInputRef}
              type="text"
              aria-label={pick('Teks di dalam bentuk', 'Text inside shape')}
              value={shapeMenuState.text}
              onChange={(e) => applyInteractiveShapeUpdate({ text: e.target.value })}
              placeholder={pick('Ketik teks di dalam bentuk...', 'Type text inside shape...')}
              className="h-7 px-2.5 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs text-[var(--m3-on-surface)] w-40"
            />
          )}
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-[var(--m3-on-surface-variant)]">{pick('Isi:', 'Fill:')}</span>
            <ColorPickerTrigger
              value={shapeMenuState.fill}
              onSelectColor={(c) => applyInteractiveShapeUpdate({ fill: c })}
              resetMode="no-color"
              resetValue="transparent"
              allowOpacity
              title={pick('Warna Isi Bentuk', 'Shape Fill Color')}
              ariaLabel={pick('Pilih warna isi bentuk', 'Choose shape fill color')}
              className="h-7 px-1.5"
            />
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-[var(--m3-on-surface-variant)]">{pick('Garis:', 'Stroke:')}</span>
            <ColorPickerTrigger
              value={shapeMenuState.stroke}
              onSelectColor={(c) => applyInteractiveShapeUpdate({ stroke: c })}
              resetMode="automatic"
              resetValue="#0B57D0"
              title={pick('Warna Garis Bentuk', 'Shape Stroke Color')}
              ariaLabel={pick('Pilih warna garis bentuk', 'Choose shape stroke color')}
              className="h-7 px-1.5"
            />
          </div>
          <select
            aria-label={pick('Ketebalan garis bentuk', 'Shape border width')}
            value={shapeMenuState.strokeWidth}
            onChange={(e) => applyInteractiveShapeUpdate({ strokeWidth: Number(e.target.value) })}
            className="h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-1.5 text-[11px] font-semibold cursor-pointer"
          >
            <option value={1}>1 pt</option>
            <option value={2.2}>2 pt</option>
            <option value={3.5}>3.5 pt</option>
            <option value={5}>5 pt</option>
          </select>
          <select
            aria-label={pick('Gaya garis bentuk', 'Shape border style')}
            value={shapeMenuState.dashStyle}
            onChange={(e) => applyInteractiveShapeUpdate({ dashStyle: e.target.value as ShapeDashStyle })}
            className="h-7 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-1.5 text-[11px] font-semibold cursor-pointer"
          >
            <option value="solid">{pick('Solid', 'Solid')}</option>
            <option value="dashed">{pick('Putus-putus', 'Dashed')}</option>
            <option value="dotted">{pick('Titik-titik', 'Dotted')}</option>
          </select>
          <button
            type="button"
            onClick={() => setShapeMenuState((p) => ({ ...p, open: false }))}
            aria-label={pick('Tutup Toolbar Bentuk', 'Close Shape Toolbar')}
            className="ml-auto h-6 w-6 rounded-lg hover:bg-[var(--m3-surface)] flex items-center justify-center cursor-pointer text-[var(--m3-on-surface-variant)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Contextual SmartArt Re-Edit Banner */}
      {smartArtConfig && onEditSmartArt && (
        <div
          data-smartart-toolbar="true"
          role="toolbar"
          aria-label={pick('Toolbar SmartArt', 'SmartArt Toolbar')}
          className="m3-popover-enter no-print mb-3 p-2 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] shadow-md flex items-center justify-between gap-2 font-sans text-[11px]"
        >
          <span className="font-bold text-[var(--m3-primary)] px-1">
            {pick(
              `Diagram SmartArt terpilih (${smartArtConfig.nodes.length} kotak)`,
              `SmartArt diagram selected (${smartArtConfig.nodes.length} items)`
            )}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const targetFig = activeSmartArtRef.current;
                onEditSmartArt(smartArtConfig, (newHtml) => {
                  if (!targetFig) return;
                  const wrap = document.createElement('div');
                  wrap.innerHTML = newHtml;
                  const fresh = wrap.querySelector('figure');
                  if (fresh) {
                    targetFig.replaceWith(fresh);
                    activeSmartArtRef.current = fresh;
                    emitHtml();
                  }
                });
                setSmartArtConfig(null);
              }}
              className="m3-tactile h-7 px-3 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold cursor-pointer"
            >
              {pick('Edit Ulang SmartArt', 'Edit SmartArt')}
            </button>
            <button
              type="button"
              onClick={() => setSmartArtConfig(null)}
              aria-label={pick('Tutup Toolbar SmartArt', 'Close SmartArt Toolbar')}
              className="h-6 w-6 rounded-lg hover:bg-[var(--m3-surface)] flex items-center justify-center cursor-pointer text-[var(--m3-on-surface-variant)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Stable single-box editor frame holds min-height and overlay positioning */}
      <div
        ref={surfaceBoxRef}
        className={`a4-editor-frame relative ${minHeightClass}`}
      >
        <div
          ref={targetRef}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={pick('Area Editor Kertas', 'Document Paper Editor Area')}
          onFocus={() => {
            if (targetRef.current) onFocusSurface?.(sectionId, targetRef.current);
          }}
          onMouseDown={() => {
            if (targetRef.current) onFocusSurface?.(sectionId, targetRef.current);
          }}
          onClick={handleSurfaceClick}
          onDoubleClick={(e) => {
            const targetNode = e.target instanceof HTMLElement ? e.target : null;
            const fnRefEl = targetNode?.closest('sup[data-footnote-id]') as HTMLElement | null;
            if (fnRefEl) {
              const fnId = fnRefEl.getAttribute('data-footnote-id');
              if (fnId && onEditFootnote) {
                e.preventDefault();
                onEditFootnote(fnId);
                return;
              }
            }
            handleDoubleClick(e);
          }}
          onContextMenu={handleContextMenu}
          onDragStart={(e) => {
            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'IMG' || target.closest('figure.academic-figure, figure.interactive-shape, figure.academic-smartart'))) {
              e.preventDefault();
            }
          }}
          onMouseUp={() => onEditorMouseUp?.()}
          onKeyUp={(e) => inspectTargetContext(e.target)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onInput={() => emitHtml(false)}
          style={colInlineStyle}
          className={`a4-content outline-none focus:outline-none focus:ring-0 focus-visible:outline-none ${structured ? 'a4-structured-surface' : ''} ${italic ? 'italic' : ''} ${colClass} ${colRuleClass} ${hypClass}`}
        />
        <InteractiveMediaOverlay
          targetEl={selectedMediaEl}
          containerEl={surfaceBoxRef.current}
          cropMode={cropMode}
          onSetCropMode={(v) => {
            setCropMode(v);
            if (!v) onClearExternalCrop?.();
          }}
          onOpenFormatPicture={onOpenFormatPicture}
          onCommitChange={() => emitHtml(true)}
          onDeselect={() => {
            setSelectedMediaEl(null);
            setCropMode(false);
            onSelectedMediaChange?.(null);
            onClearExternalCrop?.();
          }}
        />
      </div>
    </div>
  );
};

function escapeHtmlText(raw: string): string {
  return (raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const DEFAULT_CREST_DATA_URL = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="112" height="112">
    <polygon points="60,8 106,34 106,86 60,112 14,86 14,34" fill="none" stroke="#041E49" stroke-width="3.2"/>
    <polygon points="60,16 98,38 98,82 60,104 22,82 22,38" fill="#EDF2FA" stroke="#041E49" stroke-width="1.4"/>
    <path d="M38 66 C45 61, 53 61, 60 66 C67 61, 75 61, 82 66 L82 47 C75 43, 67 43, 60 48 C53 43, 45 43, 38 47 Z" fill="#FFFFFF" stroke="#041E49" stroke-width="2"/>
    <line x1="60" y1="48" x2="60" y2="66" stroke="#041E49" stroke-width="1.8"/>
    <circle cx="60" cy="34" r="5" fill="#0B57D0"/>
    <text x="60" y="86" text-anchor="middle" font-family="Times New Roman, serif" font-size="9" font-weight="bold" fill="#041E49" letter-spacing="1.2">AKADEMIKA</text>
  </svg>`
)}`;

export function buildCoverHtml(m: DocMetadata): string {
  const logoSrc = m.logoDataUrl || DEFAULT_CREST_DATA_URL;
  return `<div style="min-height:224mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center;">
  <div>
    <h1 style="font-size:14pt;font-weight:bold;text-transform:uppercase;line-height:1.6;margin:0 0 24px 0;text-align:center;">${escapeHtmlText(m.documentTitle || 'JUDUL DOKUMEN AKADEMIK')}</h1>
    <p style="font-size:13pt;font-weight:bold;text-transform:uppercase;margin:0 0 8px 0;text-align:center;">${escapeHtmlText(m.documentType)}</p>
    <p style="font-size:11pt;line-height:1.4;max-width:115mm;margin:0 auto;text-align:center;">${escapeHtmlText(m.purposeStatement)}</p>
  </div>
  <figure style="margin:32px auto;text-align:center;">
    <img src="${logoSrc}" alt="Logo Universitas" style="width:112px;max-height:128px;object-fit:contain;margin:0 auto;display:block;" />
  </figure>
  <div style="margin:16px 0;text-align:center;">
    <p style="font-size:12pt;margin:0 0 8px 0;text-align:center;">Disusun Oleh:</p>
    <p style="font-size:12pt;font-weight:bold;text-decoration:underline;text-underline-offset:4px;margin:0;text-align:center;">${escapeHtmlText(m.authorName || 'Nama Penulis')}</p>
    <p style="font-size:12pt;margin:4px 0 0 0;text-align:center;">NIM. ${escapeHtmlText(m.nim || '000000000')}</p>
  </div>
  <div style="padding-top:32px;font-weight:bold;text-transform:uppercase;font-size:13pt;line-height:1.4;text-align:center;">
    <p style="margin:0;text-align:center;">${escapeHtmlText(m.studyProgram)}</p>
    <p style="margin:0;text-align:center;">${escapeHtmlText(m.faculty)}</p>
    <p style="margin:0;text-align:center;">${escapeHtmlText(m.university)}</p>
    <p style="margin:4px 0 0 0;text-align:center;">${escapeHtmlText(m.city)}, ${escapeHtmlText(m.year)}</p>
  </div>
</div>`;
}

export function buildPersetujuanHtml(m: DocMetadata): string {
  return `<div style="text-align:center;">
  <h1 style="font-size:14pt;font-weight:bold;text-transform:uppercase;margin:0 0 32px 0;text-align:center;">LEMBAR PERSETUJUAN</h1>
  <p style="font-weight:bold;text-transform:uppercase;margin:0 0 24px 0;line-height:1.6;text-align:center;">${escapeHtmlText(m.documentTitle)}</p>
  <p style="margin:0 0 32px 0;text-align:justify;text-indent:1.27cm;">${escapeHtmlText(m.documentType)} ini disusun oleh <strong>${escapeHtmlText(m.authorName)}</strong> (NIM. ${escapeHtmlText(m.nim)}) telah diperiksa dan disetujui oleh dosen pembimbing untuk diajukan pada sidang akhir ${escapeHtmlText(m.studyProgram)}, ${escapeHtmlText(m.faculty)}, ${escapeHtmlText(m.university)}.</p>
  <p style="margin:0 0 40px 0;text-align:center;">${escapeHtmlText(m.city)}, ${escapeHtmlText(m.approvalDate)}</p>
  <table class="borderless" style="width:100%;border-collapse:collapse;margin-bottom:56px;text-align:center;">
    <tbody>
      <tr>
        <td style="width:50%;border:none;text-align:center;vertical-align:top;padding:0 12px;">
          <p style="margin:0 0 76px 0;text-align:center;">Pembimbing I,</p>
          <p style="font-weight:bold;text-decoration:underline;text-underline-offset:3px;margin:0;text-align:center;">${escapeHtmlText(m.advisor1Name)}</p>
          <p style="font-size:11pt;margin:2px 0 0 0;text-align:center;">NIP. ${escapeHtmlText(m.advisor1Nip)}</p>
        </td>
        <td style="width:50%;border:none;text-align:center;vertical-align:top;padding:0 12px;">
          <p style="margin:0 0 76px 0;text-align:center;">Pembimbing II,</p>
          <p style="font-weight:bold;text-decoration:underline;text-underline-offset:3px;margin:0;text-align:center;">${escapeHtmlText(m.advisor2Name)}</p>
          <p style="font-size:11pt;margin:2px 0 0 0;text-align:center;">NIP. ${escapeHtmlText(m.advisor2Nip)}</p>
        </td>
      </tr>
    </tbody>
  </table>
  <div style="margin-top:32px;text-align:center;">
    <p style="margin:0;text-align:center;">Mengetahui,</p>
    <p style="margin:0 0 76px 0;text-align:center;">Ketua ${escapeHtmlText(m.studyProgram)}</p>
    <p style="font-weight:bold;text-decoration:underline;text-underline-offset:3px;margin:0;text-align:center;">${escapeHtmlText(m.headOfProgramName)}</p>
    <p style="font-size:11pt;margin:2px 0 0 0;text-align:center;">NIP. ${escapeHtmlText(m.headOfProgramNip)}</p>
  </div>
</div>`;
}

export function buildPengesahanHtml(m: DocMetadata): string {
  return `<div>
  <h1 style="font-size:14pt;font-weight:bold;text-transform:uppercase;text-align:center;margin:0 0 32px 0;">LEMBAR PENGESAHAN</h1>
  <p style="text-align:justify;text-indent:1.27cm;margin:0 0 24px 0;">${escapeHtmlText(m.documentType)} berjudul <strong>&ldquo;${escapeHtmlText(m.documentTitle)}&rdquo;</strong> yang disusun oleh <strong>${escapeHtmlText(m.authorName)}</strong> (NIM. ${escapeHtmlText(m.nim)}) telah dipertahankan di hadapan Dewan Penguji ${escapeHtmlText(m.faculty)}, ${escapeHtmlText(m.university)} pada tanggal ${escapeHtmlText(m.approvalDate)} dan dinyatakan lulus serta diterima sebagai syarat kelulusan akademik.</p>
  <p style="font-weight:bold;margin:28px 0 12px 0;text-align:left;">Dewan Penguji:</p>
  <table class="borderless" style="width:100%;font-size:12pt;border-collapse:collapse;margin-bottom:32px;">
    <tbody>
      <tr>
        <td style="padding:8px 4px;width:28px;border:none;">1.</td>
        <td style="padding:8px 4px;width:130px;border:none;">Penguji I</td>
        <td style="padding:8px 4px;border:none;">: ${escapeHtmlText(m.examiner1Name)}</td>
        <td style="padding:8px 4px;width:110px;text-align:right;border:none;">(..................)</td>
      </tr>
      <tr>
        <td style="padding:8px 4px;border:none;">2.</td>
        <td style="padding:8px 4px;border:none;">Penguji II</td>
        <td style="padding:8px 4px;border:none;">: ${escapeHtmlText(m.examiner2Name)}</td>
        <td style="padding:8px 4px;text-align:right;border:none;">(..................)</td>
      </tr>
      <tr>
        <td style="padding:8px 4px;border:none;">3.</td>
        <td style="padding:8px 4px;border:none;">Pembimbing</td>
        <td style="padding:8px 4px;border:none;">: ${escapeHtmlText(m.advisor1Name)}</td>
        <td style="padding:8px 4px;text-align:right;border:none;">(..................)</td>
      </tr>
    </tbody>
  </table>
  <div style="margin-top:52px;text-align:center;">
    <p style="margin:0;text-align:center;">Mengesahkan,</p>
    <p style="margin:0 0 76px 0;text-align:center;">Dekan ${escapeHtmlText(m.faculty)}</p>
    <p style="font-weight:bold;text-decoration:underline;text-underline-offset:3px;margin:0;text-align:center;">${escapeHtmlText(m.deanName)}</p>
    <p style="font-size:11pt;margin:2px 0 0 0;text-align:center;">NIP. ${escapeHtmlText(m.deanNip)}</p>
  </div>
</div>`;
}

export function buildDaftarPustakaHtml(
  bibliography: BibliographyItem[],
  citationStyle: CitationStyle
): string {
  const header = `<h1 style="font-size:14pt;font-weight:bold;text-transform:uppercase;text-align:center;margin:0 0 24px 0;">DAFTAR PUSTAKA</h1>`;
  if (bibliography.length === 0) {
    return `${header}<p style="text-align:center;font-style:italic;color:#444746;margin-top:32px;">Belum ada referensi. Tambahkan melalui tombol Sitasi, Form Metadata, atau ketik langsung daftar pustaka di sini.</p>`;
  }
  const rows = sortBibliography(bibliography)
    .map((item, idx) => {
      if (citationStyle === 'IEEE') {
        return `<p style="padding-left:1cm;text-indent:-1cm;line-height:1.45;margin:0 0 10px 0;text-align:justify;">[${idx + 1}] ${escapeHtmlText(item.author)}, &ldquo;${escapeHtmlText(item.title)},&rdquo; <em>${escapeHtmlText(item.publisher)}</em>, ${escapeHtmlText(item.year)}.</p>`;
      }
      if (citationStyle === 'APA') {
        return `<p style="padding-left:1.27cm;text-indent:-1.27cm;line-height:1.45;margin:0 0 10px 0;text-align:justify;">${escapeHtmlText(item.author)} (${escapeHtmlText(item.year)}). <em>${escapeHtmlText(item.title)}</em>. ${escapeHtmlText(item.publisher)}.</p>`;
      }
      const formatted = formatBibliographyEntryText(item, citationStyle, idx);
      return `<p style="padding-left:1.27cm;text-indent:-1.27cm;line-height:1.45;margin:0 0 10px 0;text-align:justify;">${escapeHtmlText(formatted)}</p>`;
    })
    .join('');
  return `${header}<div>${rows}</div>`;
}

function splitBabTitle(title: string): [string, string] | null {
  const match = title.match(/^((?:BAB|CHAPTER)\s+[IVXLC0-9]+)[\s\r\n]+([\s\S]+)$/i);
  if (!match) return null;
  return [match[1].toUpperCase(), match[2].trim().toUpperCase()];
}

function parseHeadingStyleCss(css: string | undefined): React.CSSProperties | undefined {
  if (!css || !css.trim()) return undefined;
  const out: Record<string, string> = {};
  for (const part of css.split(';')) {
    const colon = part.indexOf(':');
    if (colon <= 0) continue;
    const rawProp = part.slice(0, colon).trim().toLowerCase();
    const val = part.slice(colon + 1).trim();
    if (!rawProp || !val) continue;
    const camel = rawProp.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    out[camel] = val;
  }
  return Object.keys(out).length > 0 ? (out as React.CSSProperties) : undefined;
}

/* Seamless on-paper contentEditable heading with Two-Way Sync & Natural Keyboard Flow */
interface EditablePaperHeadingProps {
  as?: 'h1' | 'h2' | 'div';
  value: string;
  editable: boolean;
  className?: string;
  style?: React.CSSProperties;
  ariaLabel: string;
  splitBab?: boolean;
  onChange: (nextText: string) => void;
  onEnterNext?: () => void;
}

const EditablePaperHeading: React.FC<EditablePaperHeadingProps> = ({
  as = 'h2',
  value,
  editable,
  className = '',
  style,
  ariaLabel,
  splitBab = false,
  onChange,
  onEnterNext,
}) => {
  const elRef = useRef<HTMLElement | null>(null);
  const lastCommittedRef = useRef<string>(value);

  const formattedDisplay = (raw: string) => {
    if (!splitBab) return raw;
    const sp = splitBabTitle(raw);
    return sp ? `${sp[0]}\n${sp[1]}` : raw;
  };

  useEffect(() => {
    const node = elRef.current;
    if (!node) return;
    if (document.activeElement === node) return;
    const expected = formattedDisplay(value);
    if (node.innerText !== expected) {
      node.innerText = expected;
    }
    lastCommittedRef.current = value;
  }, [value, splitBab]);

  const readNormalized = (node: HTMLElement) => {
    const rawHtml = (node.innerHTML || '')
      .replace(/<br\b[^>]*>/gi, '\n')
      .replace(/<\/(?:div|p|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"');
    return rawHtml
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
  };

  const handleInput = () => {
    const node = elRef.current;
    if (!node) return;
    const next = readNormalized(node);
    if (next && next !== lastCommittedRef.current) {
      lastCommittedRef.current = next;
      onChange(next);
    }
  };

  const handleBlur = () => {
    const node = elRef.current;
    if (!node) return;
    const next = readNormalized(node);
    if (!next) {
      node.innerText = formattedDisplay(lastCommittedRef.current || value);
      return;
    }
    if (next !== lastCommittedRef.current) {
      lastCommittedRef.current = next;
      onChange(next);
    }
    if (splitBab) {
      const formatted = formattedDisplay(next);
      if (node.innerText !== formatted) node.innerText = formatted;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      const node = elRef.current;
      if (node) {
        const clean = readNormalized(node);
        if (clean) {
          lastCommittedRef.current = clean;
          node.innerText = formattedDisplay(clean);
          onChange(clean);
        }
      }
      if (onEnterNext) {
        onEnterNext();
      } else if (node) {
        // Walk up ancestors until we find the nearest editable body surface following this heading
        let parent: HTMLElement | null = node.parentElement;
        let nextEditable: HTMLElement | null = null;
        for (let depth = 0; depth < 4 && parent && !nextEditable; depth++) {
          const candidates = Array.from(
            parent.querySelectorAll<HTMLElement>('[contenteditable="true"].a4-content')
          );
          nextEditable =
            candidates.find(
              (c) => Boolean(node.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)
            ) || null;
          parent = parent.parentElement;
        }
        if (nextEditable) {
          nextEditable.focus();
          const sel = window.getSelection();
          if (sel) {
            const range = document.createRange();
            range.selectNodeContents(nextEditable);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        } else {
          node.blur();
        }
      }
      return;
    }
    if (e.key === 'Backspace') {
      const node = elRef.current;
      if (node && readNormalized(node).length === 0) {
        e.preventDefault();
      }
      return;
    }
    if (e.key === 'Escape') {
      elRef.current?.blur();
    }
  };

  if (!editable) {
    if (splitBab) {
      const sp = splitBabTitle(value);
      return (
        <div className={className} style={style}>
          {sp ? (
            <>
              <div>{sp[0]}</div>
              <div>{sp[1]}</div>
            </>
          ) : (
            <div>{value}</div>
          )}
        </div>
      );
    }
    const Tag = as;
    return <Tag className={`whitespace-pre-line ${className}`} style={style}>{value}</Tag>;
  }

  const Tag = as;
  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        elRef.current = node;
      }}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      style={style}
      onInput={handleInput}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={`a4-editable-heading outline-none focus:outline-none focus:ring-0 focus-visible:outline-none whitespace-pre-line ${className}`}
    >
      {formattedDisplay(value)}
    </Tag>
  );
};

/* Inline Editable Metadata Span on Paper (Keywords, Signature Date/Name) */
const EditableInlineSpan: React.FC<{
  value: string;
  editable: boolean;
  placeholder: string;
  ariaLabel: string;
  className?: string;
  onChange: (next: string) => void;
}> = ({ value, editable, placeholder, ariaLabel, className = '', onChange }) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const node = spanRef.current;
    if (!node || document.activeElement === node) return;
    if (node.innerText !== (value || '')) {
      node.innerText = value || '';
    }
  }, [value]);

  if (!editable) return <span className={className}>{value}</span>;

  return (
    <span
      ref={spanRef}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      data-placeholder={placeholder}
      onInput={() => {
        const next = (spanRef.current?.innerText || '').replace(/\r?\n/g, ' ').trim();
        onChange(next);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          spanRef.current?.blur();
        }
      }}
      className={`a4-editable-heading outline-none focus:outline-none focus:ring-0 focus-visible:outline-none inline-block min-w-[40px] ${className}`}
    >
      {value}
    </span>
  );
};

export /**
 * Calibrates Word's single/1.15/1.5/2.0 line-spacing multiplier to browser CSS line-height
 * (e.g. MS Word 1.5 spacing for Times New Roman maps closely to ~1.72 CSS line-height).
 */
function wordLineSpacingToCss(wordSpacing: number): number {
  const safe = Number.isFinite(wordSpacing) && wordSpacing > 0 ? wordSpacing : 1.5;
  return Math.round(safe * 1.147 * 100) / 100;
}

function buildPaperCssVars(
  doc: AwanDocument,
  sectionOverride?: SectionPageSetupOverride
): React.CSSProperties {
  const orientation = sectionOverride?.orientation || doc.pageSetup.orientation || 'portrait';
  const presetDim = getPaperDimensionsMm(doc.pageSetup.paperSize, orientation);
  const customPortraitW = sectionOverride?.pageWidthTwips || doc.pageSetup.customWidthTwips;
  const customPortraitH = sectionOverride?.pageHeightTwips || doc.pageSetup.customHeightTwips;
  const dim =
    customPortraitW && customPortraitH
      ? orientation === 'landscape'
        ? { widthMm: twipsToMm(customPortraitH, 1), heightMm: twipsToMm(customPortraitW, 1) }
        : { widthMm: twipsToMm(customPortraitW, 1), heightMm: twipsToMm(customPortraitH, 1) }
      : presetDim;
  const {
    margins: baseMargins,
    defaultFontFamily,
    defaultFontSizePt,
    defaultLineSpacing,
    paragraphSpacingBeforePt = 0,
    paragraphSpacingAfterPt = 6,
    paragraphIndentLeftCm = 0,
    paragraphIndentRightCm = 0,
    paragraphFirstLineIndentCm = doc.importedFromWord ? 0 : 1.27,
    paragraphHangingIndentCm = 0,
    pageColor = 'white',
    pageColorCustomHex,
    pageBorderConfig,
    docAccentColor = 'ocean',
  } = doc.pageSetup;
  const margins = sectionOverride?.marginsCm || baseMargins;
  const pageColorCfg = PAGE_COLOR_HEX[pageColor] || PAGE_COLOR_HEX.white;
  const accentCfg = DOC_ACCENT_HEX[docAccentColor] || DOC_ACCENT_HEX.ocean;
  const effectivePageBg = pageColorCustomHex?.trim() ? pageColorCustomHex.trim() : pageColorCfg.bg;
  const borderStyleCss =
    pageBorderConfig?.lineStyle === 'double'
      ? 'double'
      : pageBorderConfig?.lineStyle === 'dashed'
        ? 'dashed'
        : 'solid';
  const borderWidthCss = pageBorderConfig
    ? `${pageBorderConfig.lineStyle === 'double' ? Math.max(3, pageBorderConfig.widthPx) : pageBorderConfig.widthPx}px`
    : '1.5px';
  const accentPrimary = doc.pageSetup.docAccentCustomHex || accentCfg.primary;
  const accentSecondary = doc.pageSetup.docAccentSecondaryHex || accentPrimary;
  const headingColor = doc.pageSetup.docHeadingColorHex || accentPrimary;
  const linkColor = doc.pageSetup.docLinkColorHex || accentPrimary;
  const accentSoft = doc.pageSetup.docAccentSoftHex || accentCfg.softBg;
  const headingFontStack = getFontCssStack(doc.pageSetup.headingFontFamily || defaultFontFamily);
  const borderColorCss = pageBorderConfig?.colorHex || accentPrimary;
  const borderShadowCss =
    pageBorderConfig?.boxType === 'shadow'
      ? `4px 4px 0 ${borderColorCss}55`
      : pageBorderConfig?.boxType === '3d'
        ? `inset 1px 1px 0 rgba(255,255,255,0.7), 3px 3px 0 ${borderColorCss}66`
        : 'none';

  return {
    '--paper-w': `${dim.widthMm}mm`,
    '--paper-h': `${dim.heightMm}mm`,
    '--margin-top': `${margins.top * 10}mm`,
    '--margin-left': `${margins.left * 10}mm`,
    '--margin-bottom': `${margins.bottom * 10}mm`,
    '--margin-right': `${margins.right * 10}mm`,
    '--doc-font': getFontCssStack(defaultFontFamily),
    '--doc-heading-font': headingFontStack,
    '--doc-font-size': `${defaultFontSizePt}pt`,
    '--doc-line-height': String(wordLineSpacingToCss(defaultLineSpacing)),
    '--para-before': `${paragraphSpacingBeforePt}pt`,
    '--para-after': `${paragraphSpacingAfterPt}pt`,
    '--para-indent-left': `${
      paragraphHangingIndentCm > 0
        ? Math.max(paragraphIndentLeftCm, paragraphHangingIndentCm)
        : paragraphIndentLeftCm
    }cm`,
    '--para-indent-right': `${paragraphIndentRightCm}cm`,
    '--para-first-line': `${
      paragraphHangingIndentCm > 0
        ? -Math.abs(paragraphHangingIndentCm)
        : paragraphFirstLineIndentCm
    }cm`,
    '--page-bg': effectivePageBg,
    '--doc-accent': accentPrimary,
    '--doc-accent-secondary': accentSecondary,
    '--doc-heading-color': headingColor,
    '--doc-link': linkColor,
    '--doc-accent-soft': accentSoft,
    '--page-border-style': borderStyleCss,
    '--page-border-width': borderWidthCss,
    '--page-border-color': borderColorCss,
    '--page-border-shadow': borderShadowCss,
  } as React.CSSProperties;
}

const LINE_NUMBER_ITEMS = Array.from({ length: 38 }, (_, i) => i + 1);

export interface VisualSheetGroup {
  primary: DocSection;
  continuations: DocSection[];
}

/**
 * Groups consecutive sections separated by `sectionBreakType === 'continuous'` (with matching orientation)
 * into the same visual paper sheet so mixed 1-column headers and 2-column bodies flow on one page like MS Word.
 */
export function groupSectionsIntoVisualSheets(
  sections: DocSection[],
  fallbackOrientation: PageOrientation = 'portrait'
): VisualSheetGroup[] {
  const groups: VisualSheetGroup[] = [];
  for (const sec of sections) {
    const secOrient = sec.pageSetupOverride?.orientation || fallbackOrientation;
    const prev = groups[groups.length - 1];
    const prevOrient = prev ? prev.primary.pageSetupOverride?.orientation || fallbackOrientation : undefined;
    if (
      prev &&
      sec.pageSetupOverride?.sectionBreakType === 'continuous' &&
      secOrient === prevOrient
    ) {
      prev.continuations.push(sec);
    } else {
      groups.push({ primary: sec, continuations: [] });
    }
  }
  return groups;
}

interface SingleSheetProps {
  doc: AwanDocument;
  section: DocSection;
  continuationSections?: DocSection[];
  pageMap: Record<string, PageNumberInfo>;
  tocEntries: TocEntry[];
  figures: CaptionEntry[];
  tables: CaptionEntry[];
  editorMode: EditorMode;
  syncToken: number;
  headerFocusToken?: number;
  footerFocusToken?: number;
  showPilcrow?: boolean;
  showGridlines?: boolean;
  showCropMarks?: boolean;
  showWhitespaceMarks?: boolean;
  showEditorFocusRing?: boolean;
  showColumnRule?: boolean;
  spellCheck?: boolean;
  readMode?: boolean;
  documentViewMode?: DocumentViewMode;
  markupView?: MarkupViewMode;
  markupFilters?: MarkupFilters;
  hideInk?: boolean;
  highlightMergeFields?: boolean;
  formatPainterActive?: boolean;
  mailMergeRecipient?: MailMergeRecipient | null;
  manualEditorRef?: React.RefObject<HTMLDivElement | null>;
  externalCropMediaEl?: HTMLElement | null;
  onClearExternalCrop?: () => void;
  onSelectedMediaChange?: (el: HTMLElement | null) => void;
  onOpenFormatPicture?: (el: HTMLElement) => void;
  onOpenContextMenu?: (payload: SurfaceContextMenuPayload) => void;
  isPrint?: boolean;
  onChangeHtml?: (sectionId: string, html: string, immediate?: boolean) => void;
  onChangeAutoSectionHtml?: (sectionId: string, html: string, immediate?: boolean) => void;
  onRenameSection?: (sectionId: string, newTitle: string) => void;
  onUpdateMetadata?: (patch: Partial<DocMetadata>) => void;
  onUpdatePageSetup?: (patch: Partial<PageSetupConfig>) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  onFocusSurface?: (sectionId: string, el: HTMLDivElement) => void;
  onEditorMouseUp?: () => void;
  onOpenHyperlink?: () => void;
  onInsertPageBreak?: () => void;
  onInsertTableCaption?: () => void;
  onNavigateSection?: (sectionId: string) => void;
  onJumpToAnchor?: (anchorName: string) => void;
  onEditFootnote?: (footnoteId: string) => void;
  onChangeHeaderText?: (val: string) => void;
  onChangeFooterText?: (val: string) => void;
  onEditSmartArt?: (config: SmartArtConfig, onApplyHtml: (newHtml: string) => void) => void;
  onEditChart?: (config: ChartConfig, onApplyHtml: (newHtml: string) => void) => void;
  onEditDrawingCanvas?: (config: DrawingCanvasConfig, onApplyHtml: (newHtml: string) => void) => void;
}

export const A4SingleSheet: React.FC<SingleSheetProps> = ({
  doc,
  section,
  continuationSections = [],
  pageMap,
  tocEntries,
  figures,
  tables,
  editorMode: _editorMode,
  syncToken,
  headerFocusToken = 0,
  footerFocusToken = 0,
  showPilcrow = false,
  showGridlines = false,
  showCropMarks = false,
  showWhitespaceMarks = false,
  showEditorFocusRing = false,
  showColumnRule = true,
  spellCheck = true,
  readMode = false,
  documentViewMode = 'print',
  markupView = 'all',
  markupFilters,
  hideInk = false,
  highlightMergeFields = false,
  formatPainterActive = false,
  mailMergeRecipient = null,
  manualEditorRef,
  externalCropMediaEl = null,
  onClearExternalCrop,
  onSelectedMediaChange,
  onOpenFormatPicture,
  onOpenContextMenu,
  isPrint = false,
  onChangeHtml,
  onChangeAutoSectionHtml,
  onRenameSection,
  onUpdateMetadata,
  onUpdatePageSetup,
  onUndo,
  onRedo,
  onFocusSurface,
  onEditorMouseUp,
  onOpenHyperlink,
  onInsertPageBreak,
  onInsertTableCaption,
  onNavigateSection,
  onJumpToAnchor,
  onEditFootnote,
  onChangeHeaderText,
  onChangeFooterText,
  onEditSmartArt,
  onEditChart,
  onEditDrawingCanvas,
}) => {
  const m = doc.metadata;
  const pageInfo = pageMap[section.id];
  const pageLabel = pageInfo?.displayLabel ?? '';
  const isStaticView = isPrint || readMode || documentViewMode === 'read';
  const isManualEditable = !isStaticView && !mailMergeRecipient && !doc.restrictEditing;
  const paperVars = buildPaperCssVars(doc, section.pageSetupOverride);

  const renderHtml = (raw: string) =>
    mailMergeRecipient ? applyMailMergeToHtml(raw, mailMergeRecipient) : raw;

  const [headerFooterMode, setHeaderFooterMode] = useState<'header' | 'footer' | null>(null);
  const isEditingHeaderFooter = !isStaticView && headerFooterMode !== null;

  useEffect(() => {
    if (headerFocusToken > 0 && !isStaticView) {
      setHeaderFooterMode('header');
    }
  }, [headerFocusToken, isStaticView]);

  useEffect(() => {
    if (footerFocusToken > 0 && !isStaticView) {
      setHeaderFooterMode('footer');
    }
  }, [footerFocusToken, isStaticView]);

  useEffect(() => {
    if (!isEditingHeaderFooter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHeaderFooterMode(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isEditingHeaderFooter]);

  const { pick } = useI18n();
  const childSubbabs =
    section.kind === 'bab' ? doc.sections.filter((s) => s.parentId === section.id) : [];

  const parentBab =
    section.kind === 'subbab' && section.parentId
      ? doc.sections.find((s) => s.id === section.parentId)
      : null;

  const isFirstSubbabOfBab =
    section.kind === 'subbab' && parentBab
      ? doc.sections.find((s) => s.parentId === parentBab.id)?.id === section.id
      : false;

  const babSplit = section.kind === 'bab' ? splitBabTitle(section.title) : null;
  const parentBabSplit = parentBab ? splitBabTitle(parentBab.title) : null;

  const watermarkText = doc.pageSetup.watermarkText?.trim() || '';
  const watermarkImageUrl = doc.pageSetup.watermarkImageUrl?.trim() || '';
  const rawSectionCols = section.pageSetupOverride?.columnCount ?? doc.pageSetup.columns ?? 1;
  const activeColumns = (rawSectionCols >= 3 ? 3 : rawSectionCols === 2 ? 2 : 1) as 1 | 2 | 3;
  const activeColumnGapMm =
    section.pageSetupOverride?.columnSpaceTwips && section.pageSetupOverride.columnSpaceTwips > 0
      ? twipsToMm(section.pageSetupOverride.columnSpaceTwips, 1)
      : undefined;
  const effectiveDocColumnSep =
    doc.pageSetup.columnSep !== undefined ? doc.pageSetup.columnSep : showColumnRule;
  const activeColumnSep =
    section.pageSetupOverride?.columnSep !== undefined
      ? section.pageSetupOverride.columnSep
      : effectiveDocColumnSep;
  const activeColumnPreset = section.pageSetupOverride?.columnCount ? undefined : doc.pageSetup.columnPreset;
  const hyphenationEnabled = Boolean(doc.pageSetup.hyphenation);
  const trackChangesEnabled = Boolean(doc.trackChangesEnabled);
  const pageBorder = doc.pageSetup.pageBorder || 'none';
  const hasCustomBorder = Boolean(doc.pageSetup.pageBorderConfig && doc.pageSetup.pageBorderConfig.boxType !== 'none');
  const pageBorderClass = hasCustomBorder
    ? 'page-border-custom'
    : pageBorder === 'single'
      ? 'page-border-single'
      : pageBorder === 'double'
        ? 'page-border-double'
        : pageBorder === 'dashed'
          ? 'page-border-dashed'
          : '';
  const markupClass =
    markupView === 'simple'
      ? 'markup-view-simple'
      : markupView === 'none'
        ? 'markup-view-none'
        : markupView === 'original'
          ? 'markup-view-original'
          : '';
  const hideInsertionsClass = markupFilters && !markupFilters.insertions ? 'markup-hide-insertions' : '';
  const hideInkClass = hideInk ? 'a4-hide-ink' : '';
  const mergeHighlightClass = highlightMergeFields ? 'a4-highlight-merge-fields' : '';
  const lineNumberOffset =
    doc.pageSetup.lineNumberMode === 'continuous'
      ? Math.max(0, (pageInfo?.pageNumber ? pageInfo.pageNumber - 1 : 0) * LINE_NUMBER_ITEMS.length)
      : 0;
  const isImportedDoc = Boolean(doc.importedFromWord || section.preserveOriginalStyle);
  const importedDocClass = isImportedDoc ? 'a4-imported-doc' : '';
  const docStyleSetClass = doc.pageSetup.docStyleSetId
    ? `doc-styleset-${doc.pageSetup.docStyleSetId}`
    : '';
  const docColorPaletteClass =
    doc.pageSetup.docColorPaletteId || doc.pageSetup.docHeadingColorHex || doc.pageSetup.docLinkColorHex
      ? 'has-doc-color-palette'
      : '';
  const shapeFxClass =
    doc.pageSetup.shapeEffectPreset && doc.pageSetup.shapeEffectPreset !== 'clean'
      ? `shape-fx-${doc.pageSetup.shapeEffectPreset}`
      : '';
  const docViewClass =
    !isPrint && documentViewMode === 'web'
      ? 'view-web-layout'
      : !isPrint && documentViewMode === 'draft'
        ? 'view-draft-layout'
        : !isPrint && documentViewMode === 'outline'
          ? 'view-outline-layout'
          : '';
  const pageNumPos = doc.pageSetup.pageNumberPosition || 'bottom-center';
  const differentFirstPage = doc.pageSetup.differentFirstPage !== false;
  const pageNumberingScheme = doc.pageSetup.pageNumberingScheme || 'academic';
  const hideHeaderFooterOnFirst = differentFirstPage && section.kind === 'cover';
  const effectivePageLabel =
    pageLabel ||
    (!differentFirstPage && section.kind === 'cover'
      ? pageNumberingScheme === 'arabic'
        ? '1'
        : 'i'
      : '');
  const commonSurfaceProps = {
    externalCropMediaEl,
    onClearExternalCrop,
    onSelectedMediaChange,
    onOpenFormatPicture,
    onOpenContextMenu,
    onUndo,
    onRedo,
    onInsertTableCaption,
    onJumpToAnchor,
    onEditFootnote,
    hyphenation: hyphenationEnabled,
    columnGapMm: activeColumnGapMm,
    columnSep: activeColumnSep,
    columnPreset: activeColumnPreset,
  };

  return (
    <article
      data-testid={isPrint ? undefined : 'a4-paper-sheet'}
      data-section-id={section.id}
      style={paperVars}
      className={`${isPrint ? 'print-a4-page' : 'a4-sheet'} ${importedDocClass} ${pageBorderClass} ${docStyleSetClass} ${docColorPaletteClass} ${shapeFxClass} ${docViewClass} ${markupClass} ${hideInsertionsClass} ${hideInkClass} ${mergeHighlightClass} ${
        !isPrint && showPilcrow ? 'show-pilcrow' : ''
      } ${!isPrint && showGridlines ? 'show-gridlines' : ''} ${
        !isPrint && showCropMarks ? 'show-crop-marks' : ''
      } ${!isPrint && showWhitespaceMarks ? 'show-whitespace-marks' : ''} ${
        !isPrint && showEditorFocusRing ? 'show-editor-focus-ring' : ''
      } ${
        !isPrint && formatPainterActive ? 'a4-format-painter-cursor' : ''
      }`}
      spellCheck={spellCheck}
    >
      {/* Left-Margin Line Numbers (when enabled in Layout Tab) */}
      {doc.pageSetup.showLineNumbers && section.kind !== 'cover' && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute left-[10mm] top-[var(--margin-top,30mm)] bottom-[var(--margin-bottom,30mm)] w-[12mm] flex flex-col justify-between text-right text-[8.5pt] font-mono tabular-nums text-slate-400 z-10"
        >
          {LINE_NUMBER_ITEMS.map((num) => (
            <span key={num} className="leading-none">
              {num + lineNumberOffset}
            </span>
          ))}
        </div>
      )}

      {/* Diagonal Page Watermark (Text or Image, visible on screen & print PDF) */}
      {(watermarkText || watermarkImageUrl) && (
        <div
          aria-hidden="true"
          data-testid={isPrint ? undefined : 'paper-watermark'}
          className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
        >
          {watermarkImageUrl ? (
            <img
              src={watermarkImageUrl}
              alt=""
              className="max-w-[65%] max-h-[55%] object-contain opacity-[0.12]"
            />
          ) : (
            <span className="-rotate-[35deg] uppercase font-sans font-extrabold text-[54pt] tracking-[0.22em] text-slate-900/[0.065] whitespace-nowrap">
              {watermarkText}
            </span>
          )}
        </div>
      )}

      {/* Top Margin Double-Click Hotzone (allows entering Header/Footer Mode on any page including Cover) */}
      {!isStaticView && (
        <div
          data-testid="paper-header-hotzone"
          onDoubleClick={(e) => {
            e.stopPropagation();
            setHeaderFooterMode('header');
          }}
          title={pick('Klik ganda untuk masuk Mode Sunting Header & Footer', 'Double-click to edit Header & Footer')}
          className={`no-print absolute top-0 inset-x-0 h-[var(--margin-top,30mm)] z-[12] ${
            isEditingHeaderFooter
              ? 'border-b border-dashed border-[#0B57D0] bg-[#0B57D0]/[0.03]'
              : 'pointer-events-auto cursor-text'
          }`}
        >
          {isEditingHeaderFooter && (
            <span className="absolute -bottom-[11px] left-3 px-2 py-0.5 rounded bg-[#0B57D0] text-white text-[9.5px] font-sans font-bold tracking-wide shadow-sm">
              {hideHeaderFooterOnFirst ? pick('Header Halaman Pertama (Disembunyikan)', 'First Page Header (Hidden)') : 'Header'}
            </span>
          )}
        </div>
      )}

      {/* Contextual Floating Header & Footer Tools Bar (MS Word Style) */}
      {isEditingHeaderFooter && (
        <div
          role="toolbar"
          aria-label={pick('Alat Header & Footer', 'Header & Footer Tools')}
          data-testid="header-footer-toolbar"
          onMouseDown={(e) => e.stopPropagation()}
          className="no-print m3-popover-animate absolute top-[calc(var(--margin-top,30mm)+6px)] left-3 right-3 z-[15] rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-primary)]/45 shadow-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-sans text-[var(--m3-on-surface)]"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={differentFirstPage}
                onChange={(e) => onUpdatePageSetup?.({ differentFirstPage: e.target.checked })}
                style={{ accentColor: 'var(--m3-primary)' }}
                className="w-3.5 h-3.5 cursor-pointer"
              />
              <span>{pick('Halaman Pertama Berbeda', 'Different First Page')}</span>
            </label>

            <span aria-hidden="true" className="h-4 w-px bg-[var(--m3-outline-variant)] hidden sm:inline-block" />

            <label className="inline-flex items-center gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] font-medium">{pick('Penomoran:', 'Numbering:')}</span>
              <select
                aria-label={pick('Skema Penomoran Halaman', 'Page Numbering Scheme')}
                value={pageNumberingScheme}
                onChange={(e) =>
                  onUpdatePageSetup?.({
                    pageNumberingScheme: e.target.value as PageNumberingScheme,
                  })
                }
                className="h-7 px-2 rounded-lg bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] text-[11px] font-semibold text-[var(--m3-on-surface)] cursor-pointer focus:border-[var(--m3-primary)] focus:outline-none"
              >
                <option value="academic">{pick('Akademik (i, ii & 1, 2)', 'Academic (i, ii & 1, 2)')}</option>
                <option value="arabic">{pick('Angka Arab (1, 2, 3)', 'Arabic (1, 2, 3)')}</option>
                <option value="roman">{pick('Angka Romawi (i, ii, iii)', 'Roman (i, ii, iii)')}</option>
              </select>
            </label>

            <div className="inline-flex items-center gap-1" role="group" aria-label={pick('Posisi Nomor Halaman', 'Page Number Position')}>
              {(
                [
                  { id: 'top-right', label: pick('Atas Kanan', 'Top Right') },
                  { id: 'bottom-center', label: pick('Bawah Tengah', 'Bottom Center') },
                  { id: 'bottom-right', label: pick('Bawah Kanan', 'Bottom Right') },
                ] as Array<{ id: PageNumberPosition; label: string }>
              ).map((pos) => (
                <button
                  key={pos.id}
                  type="button"
                  onClick={() => onUpdatePageSetup?.({ pageNumberPosition: pos.id })}
                  className={`m3-tactile h-7 px-2 rounded-lg text-[10.5px] font-semibold cursor-pointer ${
                    pageNumPos === pos.id
                      ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                      : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)]'
                  }`}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHeaderFooterMode(null)}
            className="m3-tactile h-7 px-2.5 rounded-lg bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>{pick('Tutup Header & Footer (Esc)', 'Close Header & Footer (Esc)')}</span>
          </button>
        </div>
      )}

      {/* Interactive Editable Header Zone */}
      {!hideHeaderFooterOnFirst && (
        <div
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!isStaticView) setHeaderFooterMode('header');
          }}
          className="absolute top-[11mm] left-[var(--margin-left,40mm)] right-[var(--margin-right,30mm)] text-right text-[9.5pt] text-[#5F6368] select-none z-10 flex items-center justify-between gap-2"
        >
          <div className="flex-1">
            {isEditingHeaderFooter ? (
              <input
                type="text"
                autoFocus={headerFooterMode === 'header'}
                aria-label={pick('Edit Teks Header Halaman', 'Edit Page Header Text')}
                value={doc.headerText}
                onChange={(e) => onChangeHeaderText?.(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setHeaderFooterMode(null);
                }}
                placeholder={pick('Ketik teks header (misal: Judul Singkat Skripsi)...', 'Type header text (e.g., Running Title)...')}
                className="w-full text-right text-[9.5pt] bg-white text-black placeholder:text-slate-500 px-2 py-0.5 rounded border border-[var(--m3-primary)] focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/35 font-serif"
              />
            ) : !isStaticView ? (
              <button
                type="button"
                onClick={() => setHeaderFooterMode('header')}
                onDoubleClick={() => setHeaderFooterMode('header')}
                aria-label={pick('Klik ganda untuk mengedit Header halaman', 'Double-click to edit page Header')}
                className="w-full text-right rounded px-2 py-0.5 border border-dashed border-slate-300/80 hover:border-[var(--m3-primary)] hover:bg-slate-100/90 transition-colors cursor-pointer italic min-h-[20px]"
              >
                {doc.headerText || (
                  <span className="no-print text-[10px] not-italic font-sans text-[#595E66]">
                    {pick('Header halaman (klik ganda untuk sunting)', 'Page header (double-click to edit)')}
                  </span>
                )}
              </button>
            ) : (
              doc.headerText && <span className="italic">{doc.headerText}</span>
            )}
          </div>
          {effectivePageLabel && (pageNumPos === 'top-right' || pageNumPos === 'top-center') && (
            <div className={`text-[11pt] tabular-nums text-black shrink-0 ${pageNumPos === 'top-center' ? 'mx-auto' : ''}`}>
              {effectivePageLabel}
            </div>
          )}
        </div>
      )}

      <div
        onMouseDown={() => {
          if (isEditingHeaderFooter) setHeaderFooterMode(null);
        }}
        className={`relative z-10 transition-opacity duration-150 ${
          isEditingHeaderFooter ? 'opacity-55' : 'opacity-100'
        }`}
      >

      {/* COVER (Hybrid: auto-synced from metadata until edited directly on paper) */}
      {section.kind === 'cover' && (
        <EditableRichSurface
          sectionId={section.id}
          html={renderHtml(
            section.manualOverride && section.contentHtml ? section.contentHtml : buildCoverHtml(m)
          )}
          syncToken={syncToken}
          editable={isManualEditable}
          structured
          minHeightClass="min-h-[224mm]"
          trackChangesEnabled={trackChangesEnabled}
          editorRef={manualEditorRef}
          onChangeHtml={(next, imm) => (onChangeAutoSectionHtml || onChangeHtml)?.(section.id, next, imm)}
          onFocusSurface={onFocusSurface}
          onEditorMouseUp={onEditorMouseUp}
          onOpenHyperlink={onOpenHyperlink}
          onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
        />
      )}

      {/* LEMBAR PERSETUJUAN (Hybrid: auto-synced from metadata until edited directly on paper) */}
      {section.kind === 'persetujuan' && (
        <EditableRichSurface
          sectionId={section.id}
          html={renderHtml(
            section.manualOverride && section.contentHtml
              ? section.contentHtml
              : buildPersetujuanHtml(m)
          )}
          syncToken={syncToken}
          editable={isManualEditable}
          structured
          minHeightClass="min-h-[160mm]"
          trackChangesEnabled={trackChangesEnabled}
          editorRef={manualEditorRef}
          onChangeHtml={(next, imm) => (onChangeAutoSectionHtml || onChangeHtml)?.(section.id, next, imm)}
          onFocusSurface={onFocusSurface}
          onEditorMouseUp={onEditorMouseUp}
          onOpenHyperlink={onOpenHyperlink}
          onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
        />
      )}

      {/* LEMBAR PENGESAHAN (Hybrid: auto-synced from metadata until edited directly on paper) */}
      {section.kind === 'pengesahan' && (
        <EditableRichSurface
          sectionId={section.id}
          html={renderHtml(
            section.manualOverride && section.contentHtml
              ? section.contentHtml
              : buildPengesahanHtml(m)
          )}
          syncToken={syncToken}
          editable={isManualEditable}
          structured
          minHeightClass="min-h-[160mm]"
          trackChangesEnabled={trackChangesEnabled}
          editorRef={manualEditorRef}
          onChangeHtml={(next, imm) => (onChangeAutoSectionHtml || onChangeHtml)?.(section.id, next, imm)}
          onFocusSurface={onFocusSurface}
          onEditorMouseUp={onEditorMouseUp}
          onOpenHyperlink={onOpenHyperlink}
          onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
        />
      )}

      {/* ABSTRAK & ABSTRACT */}
      {(section.kind === 'abstrak' || section.kind === 'abstract') && (
        <div>
          {!section.headingInContent && (
            <EditablePaperHeading
              as="h1"
              value={section.title}
              editable={isManualEditable}
              ariaLabel={`Edit judul ${section.title}`}
              onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
              className={`text-[14pt] font-bold uppercase text-center mb-6 ${
                section.kind === 'abstract' ? 'italic' : ''
              }`}
            />
          )}
          <EditableRichSurface
            sectionId={section.id}
            html={renderHtml(section.contentHtml)}
            syncToken={syncToken}
            editable={isManualEditable}
            italic={!section.headingInContent && section.kind === 'abstract'}
            trackChangesEnabled={trackChangesEnabled}
            editorRef={manualEditorRef}
            onChangeHtml={(next, imm) => onChangeHtml?.(section.id, next, imm)}
            onFocusSurface={onFocusSurface}
            onEditorMouseUp={onEditorMouseUp}
            onOpenHyperlink={onOpenHyperlink}
            onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
          />
          {!section.headingInContent && (
            <p className={`mt-5 text-justify ${section.kind === 'abstract' ? 'italic' : ''}`}>
              <strong>{section.kind === 'abstract' ? 'Keywords:' : 'Kata Kunci:'}</strong>{' '}
              <EditableInlineSpan
                value={section.kind === 'abstract' ? m.abstractKeywordsEn : m.abstractKeywordsId}
                editable={isManualEditable}
                placeholder="kata kunci..."
                ariaLabel={section.kind === 'abstract' ? 'Edit Keywords Abstract' : 'Edit Kata Kunci Abstrak'}
                onChange={(next) =>
                  onUpdateMetadata?.(
                    section.kind === 'abstract'
                      ? { abstractKeywordsEn: next }
                      : { abstractKeywordsId: next }
                  )
                }
              />
            </p>
          )}
        </div>
      )}

      {/* KATA PENGANTAR */}
      {section.kind === 'kata_pengantar' && (
        <div>
          {!section.headingInContent && (
            <EditablePaperHeading
              as="h1"
              value={section.title || 'KATA PENGANTAR'}
              editable={isManualEditable}
              ariaLabel="Edit judul Kata Pengantar"
              onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
              className="text-[14pt] font-bold uppercase text-center mb-6"
            />
          )}
          <EditableRichSurface
            sectionId={section.id}
            html={renderHtml(section.contentHtml)}
            syncToken={syncToken}
            editable={isManualEditable}
            trackChangesEnabled={trackChangesEnabled}
            editorRef={manualEditorRef}
            onChangeHtml={(next, imm) => onChangeHtml?.(section.id, next, imm)}
            onFocusSurface={onFocusSurface}
            onEditorMouseUp={onEditorMouseUp}
            onOpenHyperlink={onOpenHyperlink}
            onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
          />
          {!section.manualOverride &&
            Boolean(m.city || m.approvalDate || m.authorName) &&
            !/\b(penyusun|penulis,)/i.test(section.contentHtml || '') && (
              <div className="mt-10 ml-auto w-60 text-left">
                <p>
                  <EditableInlineSpan
                    value={m.city}
                    editable={isManualEditable}
                    placeholder="Kota"
                    ariaLabel="Edit Kota"
                    onChange={(city) => onUpdateMetadata?.({ city })}
                  />
                  {', '}
                  <EditableInlineSpan
                    value={m.approvalDate}
                    editable={isManualEditable}
                    placeholder="Tanggal"
                    ariaLabel="Edit Tanggal Kata Pengantar"
                    onChange={(approvalDate) => onUpdateMetadata?.({ approvalDate })}
                  />
                </p>
                <p className="mt-16 font-bold">Penulis,</p>
                <p>
                  <EditableInlineSpan
                    value={m.authorName}
                    editable={isManualEditable}
                    placeholder="Nama Penulis"
                    ariaLabel="Edit Nama Penulis"
                    onChange={(authorName) => onUpdateMetadata?.({ authorName })}
                  />
                </p>
              </div>
            )}
        </div>
      )}

      {/* DAFTAR ISI */}
      {section.kind === 'daftar_isi' && (
        <div>
          {(doc.importedFromWord || section.manualOverride) && section.contentHtml.trim() ? (
            <EditableRichSurface
              sectionId={section.id}
              html={renderHtml(section.contentHtml)}
              syncToken={syncToken}
              editable={isManualEditable}
              columns={activeColumns}
              columnPreset={activeColumnPreset}
              minHeightClass="min-h-[140mm]"
              editorRef={manualEditorRef}
              trackChangesEnabled={trackChangesEnabled}
              onChangeHtml={(next, imm) => onChangeHtml?.(section.id, next, imm)}
              onFocusSurface={onFocusSurface}
              onEditorMouseUp={onEditorMouseUp}
              onOpenHyperlink={onOpenHyperlink}
              onInsertPageBreak={onInsertPageBreak}
              onNavigateSection={onNavigateSection}
              onEditSmartArt={onEditSmartArt}
              onEditChart={onEditChart}
              onEditDrawingCanvas={onEditDrawingCanvas}
              {...commonSurfaceProps}
            />
          ) : (
            <>
              <EditablePaperHeading
                as="h1"
                value={section.title || 'DAFTAR ISI'}
                editable={isManualEditable}
                ariaLabel="Edit judul Daftar Isi"
                onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
                className="text-[14pt] font-bold uppercase text-center mb-6"
              />
              <div className="space-y-1">
                {tocEntries.map((entry) => (
                  <div
                    key={entry.sectionId}
                    className={`toc-row ${entry.level === 1 ? 'pl-7' : 'font-bold mt-1.5'}`}
                  >
                    {isPrint ? (
                      <span>{entry.title}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onNavigateSection?.(entry.sectionId)}
                        className="text-left hover:text-[var(--m3-primary)] hover:underline cursor-pointer"
                      >
                        {entry.title}
                      </button>
                    )}
                    <span className="toc-dots" aria-hidden="true" />
                    <span className="toc-page">{entry.pageLabel}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* DAFTAR GAMBAR */}
      {section.kind === 'daftar_gambar' && (
        <div>
          <EditablePaperHeading
            as="h1"
            value={section.title || 'DAFTAR GAMBAR'}
            editable={isManualEditable}
            ariaLabel="Edit judul Daftar Gambar"
            onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
            className="text-[14pt] font-bold uppercase text-center mb-6"
          />
          {figures.length === 0 ? (
            <p className="text-center italic text-[#444746] mt-10">
              Belum ada gambar dengan caption. Sisipkan gambar melalui Mode Template atau Mode Manual.
            </p>
          ) : (
            <div className="space-y-1.5">
              {figures.map((fig) => (
                <div key={fig.id} className="toc-row">
                  {isPrint ? (
                    <span>{fig.label}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateSection?.(fig.sectionId)}
                      className="text-left hover:text-[var(--m3-primary)] hover:underline cursor-pointer"
                    >
                      {fig.label}
                    </button>
                  )}
                  <span className="toc-dots" aria-hidden="true" />
                  <span className="toc-page">{fig.pageLabel}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* DAFTAR TABEL */}
      {section.kind === 'daftar_tabel' && (
        <div>
          <EditablePaperHeading
            as="h1"
            value={section.title || 'DAFTAR TABEL'}
            editable={isManualEditable}
            ariaLabel="Edit judul Daftar Tabel"
            onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
            className="text-[14pt] font-bold uppercase text-center mb-6"
          />
          {tables.length === 0 ? (
            <p className="text-center italic text-[#444746] mt-10">
              Belum ada tabel dengan judul tabel. Sisipkan tabel melalui Mode Template atau Mode Manual.
            </p>
          ) : (
            <div className="space-y-1.5">
              {tables.map((tbl) => (
                <div key={tbl.id} className="toc-row">
                  {isPrint ? (
                    <span>{tbl.label}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateSection?.(tbl.sectionId)}
                      className="text-left hover:text-[var(--m3-primary)] hover:underline cursor-pointer"
                    >
                      {tbl.label}
                    </button>
                  )}
                  <span className="toc-dots" aria-hidden="true" />
                  <span className="toc-page">{tbl.pageLabel}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BAB */}
      {section.kind === 'bab' && (
        <div>
          {!section.headingInContent && !/exam-header-block/i.test(section.contentHtml) && (
            <EditablePaperHeading
              as="div"
              value={section.title}
              editable={isManualEditable}
              splitBab={!section.preserveOriginalStyle}
              style={section.preserveOriginalStyle ? parseHeadingStyleCss(section.headingStyleCss) : undefined}
              ariaLabel={`Edit judul Bab ${section.title}`}
              onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
              className={
                section.preserveOriginalStyle
                  ? 'bab-heading-full font-bold mb-4 leading-snug'
                  : 'bab-heading-full text-center font-bold uppercase text-[14pt] mb-6 leading-snug'
              }
            />
          )}

          {(section.contentHtml || isManualEditable) && (
            <div className="mb-4">
              <EditableRichSurface
                sectionId={section.id}
                html={renderHtml(section.contentHtml)}
                syncToken={syncToken}
                editable={isManualEditable}
                columns={activeColumns}
                columnPreset={activeColumnPreset}
                minHeightClass={childSubbabs.length > 0 ? 'min-h-[10mm]' : 'min-h-[110mm]'}
                trackChangesEnabled={trackChangesEnabled}
                editorRef={manualEditorRef}
                onChangeHtml={(next, imm) => onChangeHtml?.(section.id, next, imm)}
                onFocusSurface={onFocusSurface}
                onEditorMouseUp={onEditorMouseUp}
                onOpenHyperlink={onOpenHyperlink}
                onInsertPageBreak={onInsertPageBreak}
                onNavigateSection={onNavigateSection}
                onEditSmartArt={onEditSmartArt}
                onEditChart={onEditChart}
                onEditDrawingCanvas={onEditDrawingCanvas}
                {...commonSurfaceProps}
              />
            </div>
          )}

          {childSubbabs.length > 0 && (
            <div className="space-y-4">
              {childSubbabs.map((sub) => (
                <div key={sub.id} className="group relative">
                  {!sub.headingInContent && (
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <EditablePaperHeading
                        as="h2"
                        value={sub.title}
                        editable={isManualEditable}
                        style={sub.preserveOriginalStyle ? parseHeadingStyleCss(sub.headingStyleCss) : undefined}
                        ariaLabel={`Edit judul Sub-bab ${sub.title}`}
                        onChange={(nextTitle) => onRenameSection?.(sub.id, nextTitle)}
                        className={
                          sub.preserveOriginalStyle
                            ? 'font-bold flex-1'
                            : 'text-[12pt] font-bold text-left flex-1'
                        }
                      />
                      {!isStaticView && (
                        <button
                          type="button"
                          onClick={() => onNavigateSection?.(sub.id)}
                          className="no-print text-[11px] font-sans font-semibold text-[var(--m3-primary)] opacity-75 group-hover:opacity-100 hover:underline cursor-pointer shrink-0"
                        >
                          Fokus Sub-bab
                        </button>
                      )}
                    </div>
                  )}
                  <EditableRichSurface
                    sectionId={sub.id}
                    html={renderHtml(sub.contentHtml)}
                    syncToken={syncToken}
                    editable={isManualEditable}
                    columns={activeColumns}
                    columnPreset={activeColumnPreset}
                    minHeightClass="min-h-[14mm]"
                    trackChangesEnabled={trackChangesEnabled}
                    onChangeHtml={(next, imm) => onChangeHtml?.(sub.id, next, imm)}
                    onFocusSurface={onFocusSurface}
                    onEditorMouseUp={onEditorMouseUp}
                    onOpenHyperlink={onOpenHyperlink}
                    onInsertPageBreak={onInsertPageBreak}
                    onNavigateSection={onNavigateSection}
                    onEditSmartArt={onEditSmartArt}
                    onEditChart={onEditChart}
                    onEditDrawingCanvas={onEditDrawingCanvas}
                    {...commonSurfaceProps}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-BAB */}
      {section.kind === 'subbab' && (
        <div>
          {isFirstSubbabOfBab && parentBab && !parentBab.headingInContent && !/exam-header-block/i.test(parentBab.contentHtml) && (
            <EditablePaperHeading
              as="div"
              value={parentBab.title}
              editable={isManualEditable}
              splitBab={!parentBab.preserveOriginalStyle}
              style={parentBab.preserveOriginalStyle ? parseHeadingStyleCss(parentBab.headingStyleCss) : undefined}
              ariaLabel={`Edit judul Bab induk ${parentBab.title}`}
              onChange={(nextTitle) => onRenameSection?.(parentBab.id, nextTitle)}
              className={
                parentBab.preserveOriginalStyle
                  ? 'bab-heading-full font-bold mb-4 leading-snug'
                  : 'bab-heading-full text-center font-bold uppercase text-[14pt] mb-6 leading-snug'
              }
            />
          )}

          {!section.headingInContent && (
            <EditablePaperHeading
              as="h2"
              value={section.title}
              editable={isManualEditable}
              style={section.preserveOriginalStyle ? parseHeadingStyleCss(section.headingStyleCss) : undefined}
              ariaLabel={`Edit judul Sub-bab ${section.title}`}
              onChange={(nextTitle) => onRenameSection?.(section.id, nextTitle)}
              className={section.preserveOriginalStyle ? 'font-bold mb-2' : 'text-[12pt] font-bold mb-2'}
            />
          )}
          <EditableRichSurface
            sectionId={section.id}
            html={renderHtml(section.contentHtml)}
            syncToken={syncToken}
            editable={isManualEditable}
            columns={activeColumns}
            trackChangesEnabled={trackChangesEnabled}
            editorRef={manualEditorRef}
            onChangeHtml={(next, imm) => onChangeHtml?.(section.id, next, imm)}
            onFocusSurface={onFocusSurface}
            onEditorMouseUp={onEditorMouseUp}
            onOpenHyperlink={onOpenHyperlink}
            onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
          />
        </div>
      )}

      {/* DAFTAR PUSTAKA (Hybrid: APA 7th / IEEE Auto-Sorted or Direct Manual Edit) */}
      {section.kind === 'daftar_pustaka' && (
        <EditableRichSurface
          sectionId={section.id}
          html={renderHtml(
            section.manualOverride && section.contentHtml
              ? section.contentHtml
              : buildDaftarPustakaHtml(doc.bibliography, doc.citationStyle)
          )}
          syncToken={syncToken}
          editable={isManualEditable}
          structured
          minHeightClass="min-h-[140mm]"
          trackChangesEnabled={trackChangesEnabled}
          editorRef={manualEditorRef}
          onChangeHtml={(next, imm) => (onChangeAutoSectionHtml || onChangeHtml)?.(section.id, next, imm)}
          onFocusSurface={onFocusSurface}
          onEditorMouseUp={onEditorMouseUp}
          onOpenHyperlink={onOpenHyperlink}
          onInsertPageBreak={onInsertPageBreak}
            onNavigateSection={onNavigateSection}
            onEditSmartArt={onEditSmartArt}
            onEditChart={onEditChart}
            onEditDrawingCanvas={onEditDrawingCanvas}
            {...commonSurfaceProps}
        />
      )}

      {/* Continuous-break follow-up sections flowing on the SAME paper sheet (e.g. 1-col header -> 2-col body) */}
      {continuationSections.length > 0 && (
        <div className="mt-3 space-y-3">
          {continuationSections.map((cont) => {
            const cColsRaw = cont.pageSetupOverride?.columnCount ?? doc.pageSetup.columns ?? 1;
            const cCols = (cColsRaw >= 3 ? 3 : cColsRaw === 2 ? 2 : 1) as 1 | 2 | 3;
            const cGapMm =
              cont.pageSetupOverride?.columnSpaceTwips && cont.pageSetupOverride.columnSpaceTwips > 0
                ? Math.round((cont.pageSetupOverride.columnSpaceTwips / 56.6929) * 10) / 10
                : undefined;
            const cSep =
              cont.pageSetupOverride?.columnSep !== undefined
                ? cont.pageSetupOverride.columnSep
                : effectiveDocColumnSep;
            return (
              <div key={cont.id} data-continuous-section={cont.id}>
                <EditableRichSurface
                  sectionId={cont.id}
                  html={renderHtml(cont.contentHtml)}
                  syncToken={syncToken}
                  editable={isManualEditable}
                  columns={cCols}
                  columnGapMm={cGapMm}
                  columnSep={cSep}
                  columnPreset={undefined}
                  minHeightClass="min-h-[20mm]"
                  trackChangesEnabled={trackChangesEnabled}
                  onChangeHtml={(next, imm) => onChangeHtml?.(cont.id, next, imm)}
                  onFocusSurface={onFocusSurface}
                  onEditorMouseUp={onEditorMouseUp}
                  onOpenHyperlink={onOpenHyperlink}
                  onInsertPageBreak={onInsertPageBreak}
                  onNavigateSection={onNavigateSection}
                  onEditSmartArt={onEditSmartArt}
                  onEditChart={onEditChart}
                  onEditDrawingCanvas={onEditDrawingCanvas}
                  externalCropMediaEl={externalCropMediaEl}
                  onClearExternalCrop={onClearExternalCrop}
                  onSelectedMediaChange={onSelectedMediaChange}
                  onOpenFormatPicture={onOpenFormatPicture}
                  onOpenContextMenu={onOpenContextMenu}
                  onUndo={onUndo}
                  onRedo={onRedo}
                  onInsertTableCaption={onInsertTableCaption}
                  hyphenation={hyphenationEnabled}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Native Footnotes Area (always rendered cleanly at the bottom of the page/section, never mid-paragraph) */}
      {(() => {
        if (!doc.footnotes) return null;
        const combinedHtml = [
          section.contentHtml || '',
          ...childSubbabs.map((s) => s.contentHtml || ''),
          ...continuationSections.map((s) => s.contentHtml || ''),
        ].join(' ');
        const ids: string[] = [];
        const seen = new Set<string>();
        const re = /data-footnote-id=["'](\d+)["']/gi;
        let m: RegExpExecArray | null;
        while ((m = re.exec(combinedHtml)) !== null) {
          const id = m[1];
          if (!seen.has(id) && doc.footnotes[id]) {
            seen.add(id);
            ids.push(id);
          }
        }
        if (ids.length === 0) return null;
        return (
          <section
            aria-label={pick('Catatan Kaki', 'Footnotes')}
            data-testid="paper-footnotes-area"
            className="a4-footnotes-area mt-8 pt-2 text-[9.5pt] leading-snug text-black"
          >
            <div className="w-1/3 border-t border-black/70 mb-1.5" aria-hidden="true" />
            <div className="space-y-1">
              {ids.map((id) => {
                const richHtml = sanitizeFootnoteHtml(doc.footnotes![id]);
                const handleJumpBackToFootnoteRef = (e: React.MouseEvent | React.KeyboardEvent) => {
                  e.preventDefault();
                  e.stopPropagation();
                  const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(id) : id;
                  const refSup = document.querySelector<HTMLElement>(`sup[data-footnote-id="${escapedId}"]`);
                  const refSpan = document.querySelector<HTMLElement>(`span[data-footnote-anchor="${escapedId}"]`);
                  const jumpTarget = refSup || refSpan;
                  if (jumpTarget) {
                    jumpTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    triggerHighlightPulse(refSup);
                    triggerHighlightPulse(refSpan);
                  }
                };
                return (
                  <div
                    key={id}
                    id={`footnote-item-${id}`}
                    data-footnote-item-id={id}
                    tabIndex={-1}
                    onClick={(e) => {
                      const targetNode = e.target instanceof HTMLElement ? e.target : null;
                      if (targetNode?.closest('[data-footnote-backref]')) return;
                      const internalLink = targetNode?.closest('a[data-internal-anchor], a[href^="#"]') as HTMLAnchorElement | null;
                      if (internalLink) {
                        const anchor = (
                          internalLink.getAttribute('data-internal-anchor') ||
                          (internalLink.getAttribute('href') || '').replace(/^#/, '')
                        ).trim();
                        if (anchor) {
                          e.preventDefault();
                          onJumpToAnchor?.(anchor);
                          return;
                        }
                      }
                      if (targetNode?.closest('a[href]')) return;
                      if (!isStaticView && onEditFootnote) {
                        onEditFootnote(id);
                      }
                    }}
                    title={!isStaticView ? pick('Klik teks untuk mengedit catatan kaki ini', 'Click text to edit this footnote') : undefined}
                    className={`a4-footnote-item m-0 text-justify indent-0 flex items-baseline gap-1 outline-none ${
                      !isStaticView
                        ? 'rounded px-1 -mx-1 hover:bg-blue-50/70 transition-colors cursor-pointer'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      data-footnote-backref={id}
                      onClick={handleJumpBackToFootnoteRef}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') handleJumpBackToFootnoteRef(e);
                      }}
                      title={pick(
                        'Klik nomor untuk kembali ke posisi referensi di badan teks',
                        'Click number to jump back to reference in body text'
                      )}
                      aria-label={pick(
                        `Kembali ke referensi catatan kaki ${id}`,
                        `Jump back to footnote ${id} reference`
                      )}
                      className="a4-footnote-backref shrink-0 border-0 bg-transparent p-0 leading-none select-none align-super text-[0.75em]"
                    >
                      {id}
                    </button>
                    <span
                      className="a4-footnote-rich flex-1 min-w-0"
                      dangerouslySetInnerHTML={{ __html: richHtml }}
                    />
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}

      </div>

      {/* Bottom Margin Double-Click Hotzone + Dashed Boundary in Header/Footer Edit Mode */}
      {!isStaticView && (
        <div
          data-testid="paper-footer-hotzone"
          onDoubleClick={(e) => {
            e.stopPropagation();
            setHeaderFooterMode('footer');
          }}
          title={pick('Klik ganda untuk masuk Mode Sunting Header & Footer', 'Double-click to edit Header & Footer')}
          className={`no-print absolute bottom-0 inset-x-0 h-[var(--margin-bottom,30mm)] z-[12] ${
            isEditingHeaderFooter
              ? 'border-t border-dashed border-[#0B57D0] bg-[#0B57D0]/[0.03]'
              : 'pointer-events-auto cursor-text'
          }`}
        >
          {isEditingHeaderFooter && (
            <span className="absolute -top-[11px] left-3 px-2 py-0.5 rounded bg-[#0B57D0] text-white text-[9.5px] font-sans font-bold tracking-wide shadow-sm">
              {hideHeaderFooterOnFirst ? pick('Footer Halaman Pertama (Disembunyikan)', 'First Page Footer (Hidden)') : 'Footer'}
            </span>
          )}
        </div>
      )}

      {/* Editable Footer + Page Number Band */}
      {!hideHeaderFooterOnFirst && (
        <footer
          aria-label={effectivePageLabel ? pick(`Nomor Halaman ${effectivePageLabel}`, `Page Number ${effectivePageLabel}`) : pick('Footer Halaman', 'Page Footer')}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!isStaticView) setHeaderFooterMode('footer');
          }}
          className="absolute bottom-[10mm] left-[var(--margin-left,40mm)] right-[var(--margin-right,30mm)] flex flex-col items-center gap-0.5 select-none z-10"
        >
          {isEditingHeaderFooter ? (
            <input
              type="text"
              autoFocus={headerFooterMode === 'footer'}
              aria-label={pick('Edit Teks Footer Halaman', 'Edit Page Footer Text')}
              value={doc.footerText}
              onChange={(e) => onChangeFooterText?.(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setHeaderFooterMode(null);
              }}
              placeholder={pick('Ketik catatan kaki / footer dokumen...', 'Type document footer text...')}
              className="w-full text-center text-[9.5pt] bg-white text-black placeholder:text-slate-500 px-2 py-0.5 rounded border border-[var(--m3-primary)] focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/35 font-serif"
            />
          ) : !isStaticView ? (
            <button
              type="button"
              onClick={() => setHeaderFooterMode('footer')}
              onDoubleClick={() => setHeaderFooterMode('footer')}
              aria-label={pick('Klik ganda untuk mengedit Footer halaman', 'Double-click to edit page Footer')}
              className="w-full text-center text-[9.5pt] text-[#5F6368] rounded px-2 py-0.5 border border-dashed border-slate-300/80 hover:border-[var(--m3-primary)] hover:bg-slate-100/90 transition-colors cursor-pointer italic min-h-[20px]"
            >
              {doc.footerText || (
                <span className="no-print text-[10px] not-italic font-sans text-[#595E66]">
                  {pick('Footer halaman (klik ganda untuk sunting)', 'Page footer (double-click to edit)')}
                </span>
              )}
            </button>
          ) : (
            doc.footerText && <div className="text-[9.5pt] italic text-[#5F6368]">{doc.footerText}</div>
          )}

          {effectivePageLabel && (pageNumPos === 'bottom-center' || pageNumPos === 'bottom-right') && (
            <div className={`w-full text-[11pt] tabular-nums ${pageNumPos === 'bottom-right' ? 'text-right' : 'text-center'}`}>
              {effectivePageLabel}
            </div>
          )}
        </footer>
      )}
    </article>
  );
};

interface PrintDocumentStackProps {
  doc: AwanDocument;
  pageMap: Record<string, PageNumberInfo>;
  tocEntries: TocEntry[];
  figures: CaptionEntry[];
  tables: CaptionEntry[];
  showColumnRule?: boolean;
  mailMergePrintRecipients?: MailMergeRecipient[] | null;
}

export const PrintDocumentStack: React.FC<PrintDocumentStackProps> = ({
  doc,
  pageMap,
  tocEntries,
  figures,
  tables,
  showColumnRule = true,
  mailMergePrintRecipients = null,
}) => {
  const printableTopSections = doc.sections.filter((s) => s.kind !== 'subbab');
  const visualGroups = groupSectionsIntoVisualSheets(
    printableTopSections,
    doc.pageSetup.orientation || 'portrait'
  );

  if (mailMergePrintRecipients && mailMergePrintRecipients.length > 0) {
    return (
      <div className="print-only-container" aria-hidden="true">
        {mailMergePrintRecipients.map((recipient) =>
          visualGroups.map((grp) => (
            <A4SingleSheet
              key={`print-mm-${recipient.id}-${grp.primary.id}`}
              doc={doc}
              section={grp.primary}
              continuationSections={grp.continuations}
              pageMap={pageMap}
              tocEntries={tocEntries}
              figures={figures}
              tables={tables}
              editorMode="template"
              syncToken={0}
              showColumnRule={showColumnRule}
              mailMergeRecipient={recipient}
              isPrint
            />
          ))
        )}
      </div>
    );
  }

  return (
    <div className="print-only-container" aria-hidden="true">
      {visualGroups.map((grp) => (
        <A4SingleSheet
          key={`print-${grp.primary.id}`}
          doc={doc}
          section={grp.primary}
          continuationSections={grp.continuations}
          pageMap={pageMap}
          tocEntries={tocEntries}
          figures={figures}
          tables={tables}
          editorMode="template"
          syncToken={0}
          showColumnRule={showColumnRule}
          isPrint
        />
      ))}
    </div>
  );
};
