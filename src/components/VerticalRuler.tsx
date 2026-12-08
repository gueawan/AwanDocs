import React, { useEffect, useRef } from 'react';
import { useI18n } from '../i18n';
import type { PageSetupConfig } from '../types/document';
import { getPaperDimensionsMm } from '../utils/documentLogic';
import { formatLengthFromCm, MeasurementUnit } from '../utils/appOptions';
import type { RulerGuideState } from './HorizontalRuler';

interface VerticalRulerProps {
  pageSetup: PageSetupConfig;
  measurementUnit?: MeasurementUnit;
  onChangeMargin?: (side: 'top' | 'bottom', valueCm: number) => void;
  onGuideChange?: (guide: RulerGuideState | null) => void;
  onOpenPageSetup: () => void;
}

function snapVerticalCm(rawCm: number, unit: MeasurementUnit, freePrecision: boolean): number {
  if (freePrecision) return Math.round(rawCm * 100) / 100;
  const step = unit === 'in' ? 0.3175 : unit === 'pt' ? 0.2117 : 0.25;
  return Math.round(Math.round(rawCm / step) * step * 100) / 100;
}

export const VerticalRuler: React.FC<VerticalRulerProps> = React.memo(({
  pageSetup,
  measurementUnit = 'cm',
  onChangeMargin,
  onGuideChange,
  onOpenPageSetup,
}) => {
  const { pick } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const cleanupDragRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);

  const orientation = pageSetup.orientation || 'portrait';
  const dim = getPaperDimensionsMm(pageSetup.paperSize, orientation);
  const totalCm = dim.heightMm / 10;
  const topCm = pageSetup.margins.top;
  const bottomCm = pageSetup.margins.bottom;
  const topPct = (topCm / totalCm) * 100;
  const bottomPct = (bottomCm / totalCm) * 100;

  const ticks: Array<{ cm: number; label?: string; major: boolean }> = [];
  if (measurementUnit === 'in') {
    const totalIn = totalCm / 2.54;
    const steps = Math.floor(totalIn * 2);
    for (let i = 0; i <= steps; i++) {
      const cm = i * 0.5 * 2.54;
      if (cm > totalCm) break;
      const major = i % 2 === 0;
      const relIn = Math.round((cm - topCm) / 2.54);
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
      const relCm = Math.round(cm - topCm);
      const labelNum =
        measurementUnit === 'pt'
          ? Math.round(Math.abs(cm - topCm) * 28.35)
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

  const startMarginDrag = (side: 'top' | 'bottom', e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    cleanupDragRef.current?.();
    e.currentTarget.setPointerCapture(e.pointerId);

    const updateFromClientY = (clientY: number, altKey: boolean) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.height <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const rawCm = ratio * totalCm;
      if (side === 'top') {
        const nextTop = Math.max(
          0.5,
          Math.min(Math.min(8, totalCm - bottomCm - 5), snapVerticalCm(rawCm, measurementUnit, altKey))
        );
        onChangeMargin?.('top', nextTop);
        onGuideChange?.({
          axis: 'horizontal',
          positionMm: nextTop * 10,
          title: pick('Margin Atas', 'Top Margin'),
          label: formatLengthFromCm(nextTop, measurementUnit),
        });
      } else {
        const rawBottom = totalCm - rawCm;
        const nextBottom = Math.max(
          0.5,
          Math.min(Math.min(8, totalCm - topCm - 5), snapVerticalCm(rawBottom, measurementUnit, altKey))
        );
        onChangeMargin?.('bottom', nextBottom);
        onGuideChange?.({
          axis: 'horizontal',
          positionMm: (totalCm - nextBottom) * 10,
          title: pick('Margin Bawah', 'Bottom Margin'),
          label: formatLengthFromCm(nextBottom, measurementUnit),
        });
      }
    };

    const onMove = (ev: PointerEvent) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      const { clientY, altKey } = ev;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        updateFromClientY(clientY, altKey);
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

    const onUp = () => {
      onGuideChange?.(null);
      detachListeners();
      cleanupDragRef.current = null;
    };

    cleanupDragRef.current = detachListeners;

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      role="region"
      aria-label={pick(
        `Penggaris Vertikal (${pageSetup.paperSize} ${orientation}, margin atas ${topCm} cm, bawah ${bottomCm} cm)`,
        `Vertical Ruler (${pageSetup.paperSize} ${orientation}, top margin ${topCm} cm, bottom ${bottomCm} cm)`
      )}
      className="no-print relative z-20 mr-1 sm:mr-2 shrink-0 select-none"
      style={{ height: `${dim.heightMm}mm` }}
    >
      <div
        ref={trackRef}
        onDoubleClick={onOpenPageSetup}
        title={pick(
          'Seret batas abu-abu/putih untuk ubah Margin Atas & Bawah (tahan Alt untuk presisi bebas)',
          'Drag gray/white boundary to adjust Top & Bottom Margins (hold Alt for free precision)'
        )}
        className="relative h-full w-5 sm:w-6 box-border rounded-sm overflow-visible bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] block"
      >
        {/* Top margin shaded zone */}
        <div
          className="absolute inset-x-0 top-0 bg-[var(--m3-surface-container-high)] border-b border-[var(--m3-outline-variant)] pointer-events-none"
          style={{ height: `${topPct}%` }}
        />

        {/* Bottom margin shaded zone */}
        <div
          className="absolute inset-x-0 bottom-0 bg-[var(--m3-surface-container-high)] border-t border-[var(--m3-outline-variant)] pointer-events-none"
          style={{ height: `${bottomPct}%` }}
        />

        {/* Tick marks */}
        {ticks.map((t) => {
          const posPct = (t.cm / totalCm) * 100;
          return (
            <div
              key={t.cm}
              style={{ top: `${posPct}%` }}
              className="absolute right-0 -translate-y-1/2 flex items-center pointer-events-none"
            >
              {t.label !== undefined && (
                <span className="text-[8.5px] font-mono tabular-nums text-[var(--m3-on-surface-variant)] leading-none mr-0.5">
                  {t.label}
                </span>
              )}
              <span
                className={`h-px ${
                  t.major
                    ? 'w-2 bg-[var(--m3-on-surface-variant)]/75'
                    : 'w-1 bg-[var(--m3-on-surface-variant)]/40'
                }`}
              />
            </div>
          );
        })}

        {/* Draggable Top Margin Boundary (ns-resize) */}
        <div
          role="slider"
          aria-label={pick('Margin Atas', 'Top Margin')}
          aria-valuenow={topCm}
          title={pick(
            `Margin Atas (${formatLengthFromCm(topCm, measurementUnit)}) - seret untuk ubah`,
            `Top Margin (${formatLengthFromCm(topCm, measurementUnit)}) - drag to adjust`
          )}
          onPointerDown={(e) => startMarginDrag('top', e)}
          style={{ top: `${topPct}%` }}
          className="absolute inset-x-0 -translate-y-1/2 h-3 cursor-ns-resize z-20 flex items-center justify-end hover:bg-[var(--m3-primary)]/20"
        >
          <span
            aria-hidden="true"
            className="w-0 h-0 border-t-[4.5px] border-b-[4.5px] border-r-[6px] border-t-transparent border-b-transparent border-r-[var(--m3-primary)]"
          />
        </div>

        {/* Draggable Bottom Margin Boundary (ns-resize) */}
        <div
          role="slider"
          aria-label={pick('Margin Bawah', 'Bottom Margin')}
          aria-valuenow={bottomCm}
          title={pick(
            `Margin Bawah (${formatLengthFromCm(bottomCm, measurementUnit)}) - seret untuk ubah`,
            `Bottom Margin (${formatLengthFromCm(bottomCm, measurementUnit)}) - drag to adjust`
          )}
          onPointerDown={(e) => startMarginDrag('bottom', e)}
          style={{ bottom: `${bottomPct}%` }}
          className="absolute inset-x-0 translate-y-1/2 h-3 cursor-ns-resize z-20 flex items-center justify-end hover:bg-[var(--m3-primary)]/20"
        >
          <span
            aria-hidden="true"
            className="w-0 h-0 border-t-[4.5px] border-b-[4.5px] border-r-[6px] border-t-transparent border-b-transparent border-r-[var(--m3-primary)]"
          />
        </div>
      </div>
    </div>
  );
});
