import React from 'react';
import { PageSetupConfig } from '../types/document';
import { getPaperDimensionsMm } from '../utils/documentLogic';

interface HorizontalRulerProps {
  pageSetup: PageSetupConfig;
  firstLineIndentCm?: number;
  onOpenPageSetup: () => void;
}

export const HorizontalRuler: React.FC<HorizontalRulerProps> = React.memo(({
  pageSetup,
  firstLineIndentCm = 1.27,
  onOpenPageSetup,
}) => {
  const orientation = pageSetup.orientation || 'portrait';
  const dim = getPaperDimensionsMm(pageSetup.paperSize, orientation);
  const totalCm = dim.widthMm / 10;
  const leftCm = pageSetup.margins.left;
  const rightCm = pageSetup.margins.right;
  const leftPct = (leftCm / totalCm) * 100;
  const rightPct = (rightCm / totalCm) * 100;
  const indentPct = ((leftCm + firstLineIndentCm) / totalCm) * 100;

  const wholeCmTicks = Math.floor(totalCm);
  const ticks: Array<{ cm: number; label?: string; major: boolean }> = [];
  for (let i = 0; i <= wholeCmTicks * 2; i++) {
    const cm = i * 0.5;
    if (cm > totalCm) break;
    const major = i % 2 === 0;
    const relCm = Math.round(cm - leftCm);
    ticks.push({
      cm,
      major,
      label: major && cm > 0 && cm < totalCm ? String(Math.abs(relCm)) : undefined,
    });
  }

  return (
    <div
      role="region"
      aria-label={`Penggaris Horizontal (${pageSetup.paperSize} ${orientation}, margin kiri ${leftCm} cm, kanan ${rightCm} cm)`}
      className="no-print select-none shrink-0"
      style={{ width: `${dim.widthMm}mm` }}
    >
      <button
        type="button"
        onClick={onOpenPageSetup}
        title="Klik untuk membuka Pengaturan Margin & Ukuran Kertas"
        className="relative w-full h-6 rounded-sm overflow-hidden bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] cursor-pointer block"
      >
        {/* Left margin shaded zone */}
        <div
          className="absolute inset-y-0 left-0 bg-[var(--m3-surface-container-high)] border-r border-[var(--m3-primary)]"
          style={{ width: `${leftPct}%` }}
        />

        {/* Right margin shaded zone */}
        <div
          className="absolute inset-y-0 right-0 bg-[var(--m3-surface-container-high)] border-l border-[var(--m3-primary)]"
          style={{ width: `${rightPct}%` }}
        />

        {/* Cm & 0.5cm tick marks */}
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

        {/* Left Margin Marker (Triangle) */}
        <span
          aria-hidden="true"
          style={{ left: `${leftPct}%` }}
          className="absolute bottom-0 -translate-x-1/2 w-0 h-0 border-l-[4.5px] border-r-[4.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[var(--m3-primary)]"
        />

        {/* First-Line Indent Marker (1.27 cm) */}
        <span
          aria-hidden="true"
          style={{ left: `${Math.min(indentPct, 96 - rightPct)}%` }}
          className="absolute top-0.5 -translate-x-1/2 w-2.5 h-1.5 rounded-[1px] bg-[var(--m3-primary)]"
          title={`First-Line Indent (${firstLineIndentCm} cm)`}
        />

        {/* Right Margin Marker */}
        <span
          aria-hidden="true"
          style={{ right: `${rightPct}%` }}
          className="absolute bottom-0 translate-x-1/2 w-0 h-0 border-l-[4.5px] border-r-[4.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[var(--m3-primary)]"
        />
      </button>
    </div>
  );
});
