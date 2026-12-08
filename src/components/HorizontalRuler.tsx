import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import type { PageSetupConfig, RulerTabStop, TabStopAlignment } from '../types/document';
import { getPaperDimensionsMm } from '../utils/documentLogic';
import { formatLengthFromCm, MeasurementUnit } from '../utils/appOptions';

export interface RulerGuideState {
  axis: 'vertical' | 'horizontal';
  positionMm: number;
  label: string;
  title: string;
}

export interface ActiveParagraphIndent {
  leftCm: number;
  rightCm: number;
  firstLineDeltaCm: number; // positive = first-line indent, negative = hanging indent
}

interface HorizontalRulerProps {
  pageSetup: PageSetupConfig;
  activeIndent?: ActiveParagraphIndent;
  measurementUnit?: MeasurementUnit;
  activeTabType?: TabStopAlignment;
  onChangeMargin?: (side: 'left' | 'right', valueCm: number) => void;
  onChangeIndent?: (next: ActiveParagraphIndent) => void;
  onChangeTabStops?: (next: RulerTabStop[]) => void;
  onGuideChange?: (guide: RulerGuideState | null) => void;
  onOpenPageSetup: () => void;
}

type DragKind =
  | { type: 'margin-left' }
  | { type: 'margin-right' }
  | { type: 'first-line' }
  | { type: 'hanging'; fixedFirstLineAbsCm: number }
  | { type: 'left-indent'; preservedDeltaCm: number }
  | { type: 'right-indent' }
  | { type: 'tab-stop'; tabId: string; alignment: TabStopAlignment };

function snapCm(rawCm: number, unit: MeasurementUnit, freePrecision: boolean): number {
  if (freePrecision) return Math.round(rawCm * 100) / 100;
  const step = unit === 'in' ? 0.3175 : unit === 'pt' ? 0.2117 : 0.25;
  return Math.round(Math.round(rawCm / step) * step * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function TabGlyph({ alignment }: { alignment: TabStopAlignment }) {
  if (alignment === 'center') {
    return (
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M5 1.5V8.5M1.5 8.5H8.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" />
      </svg>
    );
  }
  if (alignment === 'right') {
    return (
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M8 1.5V8.5H2" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" />
      </svg>
    );
  }
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M2 1.5V8.5H8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="square" />
    </svg>
  );
}

export const HorizontalRuler: React.FC<HorizontalRulerProps> = React.memo(({
  pageSetup,
  activeIndent,
  measurementUnit = 'cm',
  activeTabType = 'left',
  onChangeMargin,
  onChangeIndent,
  onChangeTabStops,
  onGuideChange,
  onOpenPageSetup,
}) => {
  const { pick } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const dragRef = useRef<DragKind | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const [removingTabId, setRemovingTabId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);

  const orientation = pageSetup.orientation || 'portrait';
  const dim = getPaperDimensionsMm(pageSetup.paperSize, orientation);
  const totalCm = dim.widthMm / 10;
  const leftMarginCm = pageSetup.margins.left;
  const rightMarginCm = pageSetup.margins.right;
  const contentWidthCm = Math.max(4, totalCm - leftMarginCm - rightMarginCm);

  const fallbackLeft = pageSetup.paragraphIndentLeftCm ?? 0;
  const fallbackRight = pageSetup.paragraphIndentRightCm ?? 0;
  const fallbackDelta =
    (pageSetup.paragraphHangingIndentCm ?? 0) > 0
      ? -(pageSetup.paragraphHangingIndentCm ?? 0)
      : (pageSetup.paragraphFirstLineIndentCm ?? 1.27);

  const paraLeftCm = activeIndent ? activeIndent.leftCm : fallbackLeft;
  const paraRightCm = activeIndent ? activeIndent.rightCm : fallbackRight;
  const paraFirstDeltaCm = activeIndent ? activeIndent.firstLineDeltaCm : fallbackDelta;

  const firstLineAbsCm = clamp(leftMarginCm + paraLeftCm + paraFirstDeltaCm, 0.2, totalCm - rightMarginCm - 0.5);
  const hangingAbsCm = clamp(leftMarginCm + paraLeftCm, 0.2, totalCm - rightMarginCm - 0.5);
  const rightIndentAbsCm = clamp(totalCm - rightMarginCm - paraRightCm, leftMarginCm + 1, totalCm - 0.2);

  const leftPct = (leftMarginCm / totalCm) * 100;
  const rightPct = (rightMarginCm / totalCm) * 100;
  const firstLinePct = (firstLineAbsCm / totalCm) * 100;
  const hangingPct = (hangingAbsCm / totalCm) * 100;
  const rightIndentPct = (rightIndentAbsCm / totalCm) * 100;

  const tabStops = pageSetup.tabStops || [];

  const ticks: Array<{ cm: number; label?: string; major: boolean }> = [];
  if (measurementUnit === 'in') {
    const totalIn = totalCm / 2.54;
    const steps = Math.floor(totalIn * 2);
    for (let i = 0; i <= steps; i++) {
      const cm = i * 0.5 * 2.54;
      if (cm > totalCm) break;
      const major = i % 2 === 0;
      const relIn = Math.round((cm - leftMarginCm) / 2.54);
      ticks.push({
        cm,
        major,
        label: major && cm > 0.3 && cm < totalCm - 0.3 ? String(Math.abs(relIn)) : undefined,
      });
    }
  } else {
    const wholeCmTicks = Math.floor(totalCm);
    for (let i = 0; i <= wholeCmTicks * 2; i++) {
      const cm = i * 0.5;
      if (cm > totalCm) break;
      const major = i % 2 === 0;
      const relCm = Math.round(cm - leftMarginCm);
      const labelNum =
        measurementUnit === 'pt'
          ? Math.round(Math.abs(cm - leftMarginCm) * 28.35)
          : Math.abs(relCm);
      const showLabel =
        measurementUnit === 'pt'
          ? major && i % 4 === 0 && cm > 0 && cm < totalCm
          : major && cm > 0 && cm < totalCm;
      ticks.push({
        cm,
        major,
        label: showLabel ? String(labelNum) : undefined,
      });
    }
  }

  const clientXToPaperCm = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return leftMarginCm;
    const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
    return ratio * totalCm;
  };

  const startDrag = (kind: DragKind, e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    cleanupDragRef.current?.();
    dragRef.current = kind;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const processPoint = (clientX: number, clientY: number, altKey: boolean) => {
      const active = dragRef.current;
      if (!active) return;
      const rawPaperCm = clientXToPaperCm(clientX);

      if (active.type === 'margin-left') {
        const nextLeft = clamp(snapCm(rawPaperCm, measurementUnit, altKey), 0.5, Math.min(8, totalCm - rightMarginCm - 4));
        onChangeMargin?.('left', nextLeft);
        onGuideChange?.({
          axis: 'vertical',
          positionMm: nextLeft * 10,
          title: pick('Margin Kiri', 'Left Margin'),
          label: formatLengthFromCm(nextLeft, measurementUnit),
        });
      } else if (active.type === 'margin-right') {
        const rawRight = totalCm - rawPaperCm;
        const nextRight = clamp(snapCm(rawRight, measurementUnit, altKey), 0.5, Math.min(8, totalCm - leftMarginCm - 4));
        onChangeMargin?.('right', nextRight);
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (totalCm - nextRight) * 10,
          title: pick('Margin Kanan', 'Right Margin'),
          label: formatLengthFromCm(nextRight, measurementUnit),
        });
      } else if (active.type === 'first-line') {
        const relToMargin = snapCm(rawPaperCm - leftMarginCm, measurementUnit, altKey);
        const clampedRel = clamp(relToMargin, 0, contentWidthCm - paraRightCm - 1);
        const nextDelta = Math.round((clampedRel - paraLeftCm) * 100) / 100;
        onChangeIndent?.({
          leftCm: paraLeftCm,
          rightCm: paraRightCm,
          firstLineDeltaCm: nextDelta,
        });
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (leftMarginCm + clampedRel) * 10,
          title: pick('Indentasi Baris Pertama', 'First-Line Indent'),
          label: formatLengthFromCm(clampedRel, measurementUnit),
        });
      } else if (active.type === 'hanging') {
        const relToMargin = snapCm(rawPaperCm - leftMarginCm, measurementUnit, altKey);
        const nextHangingLeft = clamp(relToMargin, 0, contentWidthCm - paraRightCm - 1);
        const fixedFirstRel = active.fixedFirstLineAbsCm - leftMarginCm;
        const nextDelta = Math.round((fixedFirstRel - nextHangingLeft) * 100) / 100;
        onChangeIndent?.({
          leftCm: nextHangingLeft,
          rightCm: paraRightCm,
          firstLineDeltaCm: nextDelta,
        });
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (leftMarginCm + nextHangingLeft) * 10,
          title: pick('Indentasi Menggantung', 'Hanging Indent'),
          label: formatLengthFromCm(nextHangingLeft, measurementUnit),
        });
      } else if (active.type === 'left-indent') {
        const relToMargin = snapCm(rawPaperCm - leftMarginCm, measurementUnit, altKey);
        const nextLeft = clamp(relToMargin, 0, contentWidthCm - paraRightCm - 1);
        onChangeIndent?.({
          leftCm: nextLeft,
          rightCm: paraRightCm,
          firstLineDeltaCm: active.preservedDeltaCm,
        });
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (leftMarginCm + nextLeft) * 10,
          title: pick('Indentasi Kiri', 'Left Indent'),
          label: formatLengthFromCm(nextLeft, measurementUnit),
        });
      } else if (active.type === 'right-indent') {
        const relFromRight = snapCm(totalCm - rightMarginCm - rawPaperCm, measurementUnit, altKey);
        const nextRight = clamp(relFromRight, 0, contentWidthCm - paraLeftCm - 1);
        onChangeIndent?.({
          leftCm: paraLeftCm,
          rightCm: nextRight,
          firstLineDeltaCm: paraFirstDeltaCm,
        });
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (totalCm - rightMarginCm - nextRight) * 10,
          title: pick('Indentasi Kanan', 'Right Indent'),
          label: formatLengthFromCm(nextRight, measurementUnit),
        });
      } else if (active.type === 'tab-stop') {
        const rect = trackRef.current?.getBoundingClientRect();
        const pulledOut = rect ? clientY > rect.bottom + 22 : false;
        setRemovingTabId(pulledOut ? active.tabId : null);
        const relToMargin = clamp(
          snapCm(rawPaperCm - leftMarginCm, measurementUnit, altKey),
          0.25,
          contentWidthCm - 0.25
        );
        if (!pulledOut) {
          onChangeTabStops?.(
            tabStops.map((ts) => (ts.id === active.tabId ? { ...ts, positionCm: relToMargin } : ts))
          );
        }
        const tabTitle =
          active.alignment === 'center'
            ? pick('Tab Tengah', 'Center Tab')
            : active.alignment === 'right'
              ? pick('Tab Kanan', 'Right Tab')
              : pick('Tab Kiri', 'Left Tab');
        onGuideChange?.({
          axis: 'vertical',
          positionMm: (leftMarginCm + relToMargin) * 10,
          title: pulledOut ? pick('Lepas untuk Hapus Tab', 'Release to Remove Tab') : tabTitle,
          label: formatLengthFromCm(relToMargin, measurementUnit),
        });
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      const { clientX, clientY, altKey } = ev;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        processPoint(clientX, clientY, altKey);
      });
    };

    const detachListeners = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    const onUp = (ev: PointerEvent) => {
      const active = dragRef.current;
      if (active?.type === 'tab-stop') {
        const rect = trackRef.current?.getBoundingClientRect();
        if (rect && ev.clientY > rect.bottom + 22) {
          onChangeTabStops?.(tabStops.filter((ts) => ts.id !== active.tabId));
        }
      }
      dragRef.current = null;
      setRemovingTabId(null);
      onGuideChange?.(null);
      detachListeners();
      cleanupDragRef.current = null;
    };

    cleanupDragRef.current = () => {
      dragRef.current = null;
      detachListeners();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ruler-handle="true"]')) return;
    const rawPaperCm = clientXToPaperCm(e.clientX);
    if (rawPaperCm <= leftMarginCm + 0.15 || rawPaperCm >= totalCm - rightMarginCm - 0.15) {
      return;
    }
    const relCm = clamp(snapCm(rawPaperCm - leftMarginCm, measurementUnit, e.altKey), 0.25, contentWidthCm - 0.25);
    const existingNear = tabStops.find((ts) => Math.abs(ts.positionCm - relCm) < 0.2);
    if (existingNear) return;
    const nextTab: RulerTabStop = {
      id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      positionCm: relCm,
      alignment: activeTabType,
    };
    onChangeTabStops?.([...tabStops, nextTab].sort((a, b) => a.positionCm - b.positionCm));
  };

  return (
    <div
      role="region"
      aria-label={pick(
        `Penggaris Horizontal (${pageSetup.paperSize} ${orientation}, margin kiri ${leftMarginCm} cm, kanan ${rightMarginCm} cm)`,
        `Horizontal Ruler (${pageSetup.paperSize} ${orientation}, left margin ${leftMarginCm} cm, right ${rightMarginCm} cm)`
      )}
      className="no-print relative z-20 select-none shrink-0"
      style={{ width: `${dim.widthMm}mm` }}
    >
      <div
        ref={trackRef}
        onClick={handleTrackClick}
        onDoubleClick={(e) => {
          if ((e.target as HTMLElement).closest('[data-ruler-handle="true"]')) return;
          const rawCm = clientXToPaperCm(e.clientX);
          if (rawCm < leftMarginCm || rawCm > totalCm - rightMarginCm) {
            onOpenPageSetup();
          }
        }}
        title={pick(
          'Klik area putih untuk tambah Tab Stop · Seret segitiga/margin (tahan Alt untuk presisi bebas)',
          'Click white area to add Tab Stop · Drag triangles/margins (hold Alt for free precision)'
        )}
        className="relative w-full h-7 box-border rounded-sm bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] cursor-pointer overflow-visible"
      >
        {/* Left margin shaded zone */}
        <div
          className="absolute inset-y-0 left-0 bg-[var(--m3-surface-container-high)] border-r border-[var(--m3-outline-variant)] pointer-events-none"
          style={{ width: `${leftPct}%` }}
        />

        {/* Right margin shaded zone */}
        <div
          className="absolute inset-y-0 right-0 bg-[var(--m3-surface-container-high)] border-l border-[var(--m3-outline-variant)] pointer-events-none"
          style={{ width: `${rightPct}%` }}
        />

        {/* Tick Marks */}
        {ticks.map((t) => {
          const posPct = (t.cm / totalCm) * 100;
          return (
            <div
              key={t.cm}
              style={{ left: `${posPct}%` }}
              className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
            >
              {t.label !== undefined && (
                <span className="text-[9px] font-mono tabular-nums text-[var(--m3-on-surface-variant)] leading-none mb-0.5">
                  {t.label}
                </span>
              )}
              <span
                className={`w-px ${
                  t.major
                    ? 'h-2 bg-[var(--m3-on-surface-variant)]/75'
                    : 'h-1 bg-[var(--m3-on-surface-variant)]/40'
                }`}
              />
            </div>
          );
        })}

        {/* Draggable Left Margin Boundary (ew-resize, biased slightly into gray margin so 0cm indent never occludes it) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Margin Kiri', 'Left Margin')}
          aria-valuenow={leftMarginCm}
          title={pick(
            `Margin Kiri (${formatLengthFromCm(leftMarginCm, measurementUnit)}) - seret untuk ubah`,
            `Left Margin (${formatLengthFromCm(leftMarginCm, measurementUnit)}) - drag to adjust`
          )}
          onPointerDown={(e) => startDrag({ type: 'margin-left' }, e)}
          style={{ left: `${leftPct}%` }}
          className="absolute inset-y-0 -translate-x-[75%] w-3 cursor-ew-resize z-10 hover:bg-[var(--m3-primary)]/20"
        />

        {/* Draggable Right Margin Boundary (ew-resize, biased slightly into gray margin so 0cm right indent never occludes it) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Margin Kanan', 'Right Margin')}
          aria-valuenow={rightMarginCm}
          title={pick(
            `Margin Kanan (${formatLengthFromCm(rightMarginCm, measurementUnit)}) - seret untuk ubah`,
            `Right Margin (${formatLengthFromCm(rightMarginCm, measurementUnit)}) - drag to adjust`
          )}
          onPointerDown={(e) => startDrag({ type: 'margin-right' }, e)}
          style={{ right: `${rightPct}%` }}
          className="absolute inset-y-0 translate-x-[75%] w-3 cursor-ew-resize z-10 hover:bg-[var(--m3-primary)]/20"
        />

        {/* Tab Stops (Click white area to add, drag to move, drag down to remove) */}
        {tabStops.map((ts) => {
          const posPct = ((leftMarginCm + ts.positionCm) / totalCm) * 100;
          if (posPct < leftPct || posPct > 100 - rightPct) return null;
          const isRemoving = removingTabId === ts.id;
          return (
            <div
              key={ts.id}
              data-ruler-handle="true"
              title={pick(
                `Tab ${ts.alignment === 'center' ? 'Tengah' : ts.alignment === 'right' ? 'Kanan' : 'Kiri'} (${formatLengthFromCm(ts.positionCm, measurementUnit)}) - seret geser, tarik ke bawah untuk hapus`,
                `${ts.alignment === 'center' ? 'Center' : ts.alignment === 'right' ? 'Right' : 'Left'} Tab (${formatLengthFromCm(ts.positionCm, measurementUnit)}) - drag to move, pull down to remove`
              )}
              onPointerDown={(e) =>
                startDrag({ type: 'tab-stop', tabId: ts.id, alignment: ts.alignment }, e)
              }
              style={{ left: `${posPct}%` }}
              className={`absolute bottom-0.5 -translate-x-1/2 w-3.5 h-3.5 flex items-center justify-center text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] cursor-ew-resize z-10 ${
                isRemoving ? 'opacity-25 translate-y-2' : 'opacity-100'
              }`}
            >
              <TabGlyph alignment={ts.alignment} />
            </div>
          );
        })}

        {/* First-Line Indent Handle (Top Downward Triangle) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Indentasi Baris Pertama', 'First-Line Indent')}
          aria-valuenow={Math.round((paraLeftCm + paraFirstDeltaCm) * 100) / 100}
          title={pick(
            `Indentasi Baris Pertama (${formatLengthFromCm(Math.max(0, paraLeftCm + paraFirstDeltaCm), measurementUnit)})`,
            `First-Line Indent (${formatLengthFromCm(Math.max(0, paraLeftCm + paraFirstDeltaCm), measurementUnit)})`
          )}
          onPointerDown={(e) => startDrag({ type: 'first-line' }, e)}
          style={{ left: `${firstLinePct}%` }}
          className="absolute top-0 -translate-x-1/2 w-3.5 h-3 flex items-start justify-center cursor-ew-resize z-20 group"
        >
          <span
            aria-hidden="true"
            className="mt-0.5 w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6.5px] border-l-transparent border-r-transparent border-t-[var(--m3-primary)] group-hover:scale-110 transition-transform"
          />
        </div>

        {/* Hanging Indent Handle (Bottom Upward Triangle) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Indentasi Menggantung', 'Hanging Indent')}
          aria-valuenow={paraLeftCm}
          title={pick(
            `Indentasi Menggantung (${formatLengthFromCm(paraLeftCm, measurementUnit)})`,
            `Hanging Indent (${formatLengthFromCm(paraLeftCm, measurementUnit)})`
          )}
          onPointerDown={(e) => startDrag({ type: 'hanging', fixedFirstLineAbsCm: firstLineAbsCm }, e)}
          style={{ left: `${hangingPct}%` }}
          className="absolute bottom-[5px] -translate-x-1/2 w-3.5 h-2.5 flex items-end justify-center cursor-ew-resize z-20 group"
        >
          <span
            aria-hidden="true"
            className="w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[var(--m3-primary)] group-hover:scale-110 transition-transform"
          />
        </div>

        {/* Left Indent Handle (Bottom Small Rectangle beneath Hanging Triangle) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Indentasi Kiri', 'Left Indent')}
          aria-valuenow={paraLeftCm}
          title={pick(
            `Indentasi Kiri (${formatLengthFromCm(paraLeftCm, measurementUnit)}) - geser baris pertama & hanging bersamaan`,
            `Left Indent (${formatLengthFromCm(paraLeftCm, measurementUnit)}) - move first-line & hanging indent together`
          )}
          onPointerDown={(e) => startDrag({ type: 'left-indent', preservedDeltaCm: paraFirstDeltaCm }, e)}
          style={{ left: `${hangingPct}%` }}
          className="absolute -bottom-[2px] -translate-x-1/2 w-3.5 h-2 flex items-center justify-center cursor-ew-resize z-20 group"
        >
          <span
            aria-hidden="true"
            className="w-2.5 h-1.5 rounded-[1px] bg-[var(--m3-primary)] border border-[var(--m3-surface)] group-hover:scale-110 transition-transform"
          />
        </div>

        {/* Right Indent Handle (Right Bottom Upward Triangle) */}
        <div
          data-ruler-handle="true"
          role="slider"
          aria-label={pick('Indentasi Kanan', 'Right Indent')}
          aria-valuenow={paraRightCm}
          title={pick(
            `Indentasi Kanan (${formatLengthFromCm(paraRightCm, measurementUnit)})`,
            `Right Indent (${formatLengthFromCm(paraRightCm, measurementUnit)})`
          )}
          onPointerDown={(e) => startDrag({ type: 'right-indent' }, e)}
          style={{ left: `${rightIndentPct}%` }}
          className="absolute bottom-0 -translate-x-1/2 w-3.5 h-3.5 flex items-end justify-center cursor-ew-resize z-20 group"
        >
          <span
            aria-hidden="true"
            className="mb-0.5 w-0 h-0 border-l-[5px] border-r-[5px] border-b-[6.5px] border-l-transparent border-r-transparent border-b-[var(--m3-primary)] group-hover:scale-110 transition-transform"
          />
        </div>
      </div>
    </div>
  );
});
