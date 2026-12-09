import { PX_PER_CM, TWIPS_PER_PX } from './ooxmlUnits';

export type OoxmlTabAlignment = 'left' | 'center' | 'right' | 'decimal' | 'bar';
export type OoxmlTabLeader = 'none' | 'dot' | 'middleDot' | 'hyphen' | 'underscore' | 'heavy';

export interface OoxmlLayoutTabStop {
  posTwips: number;
  posPx: number;
  val: OoxmlTabAlignment;
  leader: OoxmlTabLeader;
}

export interface ComputeTabWidthInput {
  currentXFromMarginPx: number;
  followingSegmentWidthPx: number;
  followingDecimalPrefixWidthPx?: number;
  stops: OoxmlLayoutTabStop[];
  defaultTabIntervalPx?: number;
  minTabWidthPx?: number;
}

export interface ComputeTabWidthResult {
  widthPx: number;
  leader: OoxmlTabLeader;
  targetPosPx: number;
  matchedStop?: OoxmlLayoutTabStop;
}

/** Word's default 0.5-inch (720 twips = 48px at 96 DPI) tab stop interval per ECMA-376 §17.15.1.25. */
export const DEFAULT_WORD_TAB_INTERVAL_PX = 720 / TWIPS_PER_PX;

/**
 * Parses serialized `data-tab-stops` attribute (`2835tw:left:none,9026tw:right:dot` or `cm` legacy)
 * into sorted pixel coordinates using centralized ECMA-376 unit factors.
 */
export function parseOoxmlTabStopsAttr(raw: string | null | undefined): OoxmlLayoutTabStop[] {
  if (!raw || !raw.trim()) return [];
  const stops: OoxmlLayoutTabStop[] = [];
  for (const token of raw.split(',')) {
    const [posStrRaw, valStrRaw, leaderStrRaw] = token.trim().split(':');
    const posStr = (posStrRaw || '').trim().toLowerCase();
    if (!posStr) continue;

    let posTwips = 0;
    let posPx = 0;
    if (posStr.endsWith('tw')) {
      const tw = parseFloat(posStr.slice(0, -2));
      if (!Number.isFinite(tw) || tw <= 0) continue;
      posTwips = Math.round(tw);
      posPx = posTwips / TWIPS_PER_PX;
    } else {
      const cm = parseFloat(posStr);
      if (!Number.isFinite(cm) || cm <= 0) continue;
      posPx = cm * PX_PER_CM;
      posTwips = Math.round(posPx * TWIPS_PER_PX);
    }

    const valNorm = (valStrRaw || 'left').trim().toLowerCase();
    const val: OoxmlTabAlignment =
      valNorm === 'right' || valNorm === 'end'
        ? 'right'
        : valNorm === 'center'
          ? 'center'
          : valNorm === 'decimal'
            ? 'decimal'
            : valNorm === 'bar'
              ? 'bar'
              : 'left';

    const ldrNorm = (leaderStrRaw || 'none').trim().toLowerCase();
    const leader: OoxmlTabLeader =
      ldrNorm === 'dot'
        ? 'dot'
        : ldrNorm === 'middledot'
          ? 'middleDot'
          : ldrNorm === 'hyphen'
            ? 'hyphen'
            : ldrNorm === 'heavy'
              ? 'heavy'
              : ldrNorm === 'underscore'
                ? 'underscore'
                : 'none';

    stops.push({ posTwips, posPx, val, leader });
  }
  stops.sort((a, b) => a.posPx - b.posPx);
  return stops;
}

/**
 * Pure ECMA-376 §17.3.1.37 visual tab-width calculator.
 * Given the current horizontal cursor coordinate relative to the paragraph's left margin,
 * selects the next tab stop (or Word's default 0.5in interval) and computes the visual
 * span width for `left`, `center`, `right`, or `decimal` alignment plus its leader style.
 */
export function computeTabVisualWidthPx(input: ComputeTabWidthInput): ComputeTabWidthResult {
  const {
    currentXFromMarginPx,
    followingSegmentWidthPx,
    followingDecimalPrefixWidthPx,
    stops,
    defaultTabIntervalPx = DEFAULT_WORD_TAB_INTERVAL_PX,
    minTabWidthPx = 4,
  } = input;

  const currentX = Math.max(0, Number.isFinite(currentXFromMarginPx) ? currentXFromMarginPx : 0);
  const segW = Math.max(0, Number.isFinite(followingSegmentWidthPx) ? followingSegmentWidthPx : 0);

  const matchedStop = stops.find((stop) => stop.val !== 'bar' && stop.posPx > currentX + 0.5);

  if (!matchedStop) {
    const interval = defaultTabIntervalPx > 0 ? defaultTabIntervalPx : DEFAULT_WORD_TAB_INTERVAL_PX;
    const nextPosPx = (Math.floor((currentX + 0.5) / interval) + 1) * interval;
    const rawW = nextPosPx - currentX;
    return {
      widthPx: Math.max(minTabWidthPx, Math.round(rawW * 10) / 10),
      leader: 'none',
      targetPosPx: nextPosPx,
    };
  }

  let rawWidth: number;
  switch (matchedStop.val) {
    case 'right':
      rawWidth = matchedStop.posPx - currentX - segW;
      break;
    case 'center':
      rawWidth = matchedStop.posPx - currentX - segW / 2;
      break;
    case 'decimal': {
      const decPrefix =
        followingDecimalPrefixWidthPx !== undefined && Number.isFinite(followingDecimalPrefixWidthPx)
          ? Math.max(0, followingDecimalPrefixWidthPx)
          : segW;
      rawWidth = matchedStop.posPx - currentX - decPrefix;
      break;
    }
    case 'left':
    default:
      rawWidth = matchedStop.posPx - currentX;
      break;
  }

  return {
    widthPx: Math.max(minTabWidthPx, Math.round(rawWidth * 10) / 10),
    leader: matchedStop.leader,
    targetPosPx: matchedStop.posPx,
    matchedStop,
  };
}

const STOP_BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'UL', 'OL', 'TABLE']);

function measureFollowingInlineSegment(
  blockEl: HTMLElement,
  tabSpan: HTMLElement,
  scaleFactor: number,
  needDecimalPrefix: boolean
): { totalWidthPx: number; decimalPrefixWidthPx?: number } {
  if (typeof document === 'undefined' || typeof document.createRange !== 'function') {
    return { totalWidthPx: 0 };
  }

  const walker = document.createTreeWalker(
    blockEl,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT
  );
  walker.currentNode = tabSpan;

  let totalWidthPx = 0;
  let decimalPrefixWidthPx: number | undefined;
  let foundDecimal = false;

  const range = document.createRange();
  let node = walker.nextNode();
  while (node) {
    // Skip descendants inside the tabSpan itself (such as its internal \t text node)
    if (tabSpan.contains(node)) {
      node = walker.nextNode();
      continue;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      if (
        el.getAttribute('data-ooxml-tab') === '1' ||
        el.tagName === 'BR' ||
        STOP_BLOCK_TAGS.has(el.tagName)
      ) {
        break;
      }
      if (el.tagName === 'IMG' || el.tagName === 'SVG') {
        const r = el.getBoundingClientRect();
        const w = r.width / scaleFactor;
        totalWidthPx += w;
        if (needDecimalPrefix && !foundDecimal) {
          decimalPrefixWidthPx = totalWidthPx;
        }
      }
      node = walker.nextNode();
      continue;
    }

    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      if (!text) {
        node = walker.nextNode();
        continue;
      }
      const rawTabIdx = text.indexOf('\t');
      const effectiveLen = rawTabIdx >= 0 ? rawTabIdx : text.length;
      if (effectiveLen > 0) {
        range.setStart(node, 0);
        range.setEnd(node, effectiveLen);
        const rects = range.getClientRects();
        const nodeW =
          rects.length > 0
            ? rects[0].width / scaleFactor
            : range.getBoundingClientRect().width / scaleFactor;

        if (needDecimalPrefix && !foundDecimal) {
          const slice = text.slice(0, effectiveLen);
          const decMatch = slice.match(/[.,]/);
          if (decMatch && decMatch.index !== undefined) {
            range.setStart(node, 0);
            range.setEnd(node, decMatch.index);
            const preRects = range.getClientRects();
            const preW =
              preRects.length > 0
                ? preRects[0].width / scaleFactor
                : range.getBoundingClientRect().width / scaleFactor;
            decimalPrefixWidthPx = totalWidthPx + preW;
            foundDecimal = true;
          }
        }
        totalWidthPx += nodeW;
      }
      if (rawTabIdx >= 0) break;
    }

    node = walker.nextNode();
  }

  return {
    totalWidthPx,
    decimalPrefixWidthPx: foundDecimal ? decimalPrefixWidthPx : undefined,
  };
}

/**
 * Pure visual-layer layout pass for OOXML tab stops & leaders inside an editor/preview container.
 * Updates only inline visual `width` and `data-tab-leader` on `<span data-ooxml-tab="1">`
 * without mutating exported `<w:tab/>` or `data-tab-stops` metadata.
 */
export function layoutOoxmlTabStopsInContainer(containerEl: HTMLElement | null | undefined): void {
  if (!containerEl || typeof window === 'undefined' || typeof document === 'undefined') return;

  const blocks = containerEl.querySelectorAll<HTMLElement>(
    'p[data-tab-stops], h1[data-tab-stops], h2[data-tab-stops], h3[data-tab-stops], li[data-tab-stops], p:has([data-ooxml-tab="1"]), h1:has([data-ooxml-tab="1"]), h2:has([data-ooxml-tab="1"]), h3:has([data-ooxml-tab="1"]), li:has([data-ooxml-tab="1"])'
  );
  if (blocks.length === 0) return;

  blocks.forEach((blockEl) => {
    const allSpans = Array.from(blockEl.querySelectorAll<HTMLElement>('span[data-ooxml-tab="1"]')).filter(
      (span) => span.closest('p, h1, h2, h3, li') === blockEl
    );
    if (allSpans.length === 0) return;

    const blockRect = blockEl.getBoundingClientRect();
    if (blockRect.width <= 0) return;

    const scaleFactor =
      blockEl.offsetWidth > 0 && blockRect.width > 0 ? blockRect.width / blockEl.offsetWidth : 1;
    const computed = window.getComputedStyle(blockEl);
    const marginLeftPx = parseFloat(computed.marginLeft) || 0;
    // OOXML w:pos is measured from the paragraph's left margin origin (page/column/cell inner edge).
    const leftMarginOriginPx = blockRect.left - marginLeftPx * scaleFactor;
    const maxBlockContentWidthPx = Math.max(
      40,
      blockEl.offsetWidth + marginLeftPx
    );

    const stops = parseOoxmlTabStopsAttr(blockEl.getAttribute('data-tab-stops'));

    for (const span of allSpans) {
      // Collapse current tab momentarily to 0px so its measured left coordinate reflects exact preceding text + prior tabs.
      span.style.width = '0px';
      const spanRect = span.getBoundingClientRect();
      const currentX = Math.max(0, (spanRect.left - leftMarginOriginPx) / scaleFactor);

      const nextStop = stops.find((s) => s.val !== 'bar' && s.posPx > currentX + 0.5);
      let segW = 0;
      let decPrefixW: number | undefined;
      if (
        nextStop &&
        (nextStop.val === 'right' || nextStop.val === 'center' || nextStop.val === 'decimal')
      ) {
        const measured = measureFollowingInlineSegment(
          blockEl,
          span,
          scaleFactor,
          nextStop.val === 'decimal'
        );
        segW = measured.totalWidthPx;
        decPrefixW = measured.decimalPrefixWidthPx;
      }

      const result = computeTabVisualWidthPx({
        currentXFromMarginPx: currentX,
        followingSegmentWidthPx: segW,
        followingDecimalPrefixWidthPx: decPrefixW,
        stops,
      });

      const clampedWidth = Math.min(result.widthPx, Math.max(4, maxBlockContentWidthPx - currentX));
      span.style.width = `${Math.round(clampedWidth * 10) / 10}px`;
      if (result.leader !== 'none') {
        span.setAttribute('data-tab-leader', result.leader);
      } else {
        span.removeAttribute('data-tab-leader');
      }
    }
  });
}
