import React from 'react';
import { PageSetupConfig } from '../types/document';
import { getPaperDimensionsMm } from '../utils/documentLogic';

interface VerticalRulerProps {
  pageSetup: PageSetupConfig;
  onOpenPageSetup: () => void;
}

export const VerticalRuler: React.FC<VerticalRulerProps> = React.memo(({
  pageSetup,
  onOpenPageSetup,
}) => {
  const orientation = pageSetup.orientation || 'portrait';
  const dim = getPaperDimensionsMm(pageSetup.paperSize, orientation);
  const totalCm = dim.heightMm / 10;
  const topCm = pageSetup.margins.top;
  const bottomCm = pageSetup.margins.bottom;
  const topPct = (topCm / totalCm) * 100;
  const bottomPct = (bottomCm / totalCm) * 100;

  const wholeCmTicks = Math.floor(totalCm);
  const ticks: Array<{ cm: number; label?: string; major: boolean }> = [];
  for (let i = 0; i <= wholeCmTicks * 2; i++) {
    const cm = i * 0.5;
    if (cm > totalCm) break;
    const major = i % 2 === 0;
    const relCm = Math.round(cm - topCm);
    ticks.push({
      cm,
      major,
      label: major && cm > 0 && cm < totalCm ? String(Math.abs(relCm)) : undefined,
    });
  }

  return (
    <div
      role="region"
      aria-label={`Penggaris Vertikal (${pageSetup.paperSize} ${orientation}, margin atas ${topCm} cm, bawah ${bottomCm} cm)`}
      className="no-print mr-1 sm:mr-2 shrink-0 select-none"
      style={{ height: `${dim.heightMm}mm` }}
    >
      <button
        type="button"
        onClick={onOpenPageSetup}
        title="Klik untuk membuka Pengaturan Margin & Ukuran Kertas"
        className="relative h-full w-4 sm:w-6 rounded-sm overflow-hidden bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] cursor-pointer block"
      >
        {/* Top margin shaded zone */}
        <div
          className="absolute inset-x-0 top-0 bg-[var(--m3-surface-container-high)] border-b border-[var(--m3-primary)]"
          style={{ height: `${topPct}%` }}
        />

        {/* Bottom margin shaded zone */}
        <div
          className="absolute inset-x-0 bottom-0 bg-[var(--m3-surface-container-high)] border-t border-[var(--m3-primary)]"
          style={{ height: `${bottomPct}%` }}
        />

        {/* Cm & 0.5cm tick marks */}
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

        {/* Top margin marker */}
        <span
          aria-hidden="true"
          style={{ top: `${topPct}%` }}
          className="absolute right-0 -translate-y-1/2 w-0 h-0 border-t-[4.5px] border-b-[4.5px] border-r-[6px] border-t-transparent border-b-transparent border-r-[var(--m3-primary)]"
        />

        {/* Bottom margin marker */}
        <span
          aria-hidden="true"
          style={{ bottom: `${bottomPct}%` }}
          className="absolute right-0 translate-y-1/2 w-0 h-0 border-t-[4.5px] border-b-[4.5px] border-r-[6px] border-t-transparent border-b-transparent border-r-[var(--m3-primary)]"
        />
      </button>
    </div>
  );
});
