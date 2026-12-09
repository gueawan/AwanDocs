import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bug, ExternalLink, Info, Sparkles, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  getFallbackReleaseHighlights,
  GITHUB_NEW_ISSUE_URL,
  GITHUB_RELEASES_URL,
  isBetaNoticeDismissed,
  setBetaNoticeDismissed,
  useGitHubRelease,
} from '../../utils/releaseService';

interface BetaReleaseModalProps {
  open: boolean;
  onClose: () => void;
}

interface ParsedReleaseLine {
  kind: 'heading' | 'bullet' | 'text';
  text: string;
}

function parseReleaseNotesMarkdown(raw: string): ParsedReleaseLine[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !/^---+$/.test(line));
  const out: ParsedReleaseLine[] = [];
  for (const line of lines) {
    const cleanInline = (s: string) =>
      s
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .trim();
    if (/^#{1,4}\s+/.test(line)) {
      out.push({ kind: 'heading', text: cleanInline(line.replace(/^#{1,4}\s+/, '')) });
    } else if (/^[-*+]\s+/.test(line)) {
      out.push({ kind: 'bullet', text: cleanInline(line.replace(/^[-*+]\s+/, '')) });
    } else {
      out.push({ kind: 'text', text: cleanInline(line) });
    }
    if (out.length >= 40) break;
  }
  return out;
}

export const BetaReleaseModal: React.FC<BetaReleaseModalProps> = ({ open, onClose }) => {
  const { lang, locale, t } = useI18n();
  const { release, versionTag } = useGitHubRelease();
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(() => isBetaNoticeDismissed());

  useEffect(() => {
    if (open) {
      setDontShowAgain(isBetaNoticeDismissed());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBetaNoticeDismissed(dontShowAgain);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dontShowAgain, onClose]);

  const parsedLines = useMemo(
    () => (release.body ? parseReleaseNotesMarkdown(release.body) : []),
    [release.body]
  );

  const fallbackHighlights = useMemo(() => getFallbackReleaseHighlights(lang), [lang]);

  const formattedDate = useMemo(() => {
    if (!release.publishedAt) return '';
    try {
      return new Date(release.publishedAt).toLocaleDateString(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  }, [release.publishedAt, locale]);

  if (!open || typeof document === 'undefined') return null;

  const handleConfirmClose = () => {
    setBetaNoticeDismissed(dontShowAgain);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('betaModal.ariaLabel')}
      onClick={handleConfirmClose}
      className="no-print m3-backdrop-animate fixed inset-0 z-[75] p-3 sm:p-4 flex items-center justify-center bg-black/45"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="m3-modal-animate w-full max-w-lg max-h-[90vh] rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl flex flex-col overflow-hidden font-sans text-[var(--m3-on-surface)]"
      >
        {/* Fixed Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo.svg"
              alt="AwanDocs"
              width={32}
              height={32}
              className="h-8 w-8 rounded-xl shrink-0"
            />
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <h2 className="text-base font-bold tracking-tight text-[var(--m3-on-surface)]">
                AwanDocs
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-[11px] font-mono font-bold border border-[var(--m3-primary)]/25">
                {versionTag}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--m3-primary)]/12 text-[var(--m3-primary)] text-[10px] font-bold uppercase tracking-wider">
                Beta
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConfirmClose}
            aria-label={t('modal.common.close')}
            className="m3-tactile h-8 w-8 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Content (No outer scrollbar; only the Release Notes box scrolls internally) */}
        <div className="p-5 space-y-3.5 overflow-hidden flex flex-col min-h-0">
          {/* 1. Beta Info Box */}
          <div className="shrink-0 rounded-2xl border border-[var(--m3-primary)]/25 bg-[var(--m3-secondary-container)]/45 px-3.5 py-3 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[var(--m3-primary)] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs leading-relaxed text-[var(--m3-on-surface)]">
              {t('betaModal.betaNotice')}
            </p>
          </div>

          {/* 2. Release Notes Card (Outer overflow-hidden + single internal scroll container) */}
          <div className="flex-1 min-h-0 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex flex-col overflow-hidden">
            <div className="shrink-0 px-3.5 py-2.5 border-b border-[var(--m3-outline-variant)]/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)] shrink-0" aria-hidden="true" />
                <span className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                  {t('betaModal.releaseNotesTitle')}
                </span>
                {formattedDate && (
                  <span className="text-[10.5px] text-[var(--m3-on-surface-variant)] shrink-0">
                    · {formattedDate}
                  </span>
                )}
              </div>
              <a
                href={release.htmlUrl || GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--m3-primary)] hover:underline shrink-0"
              >
                <span>GitHub</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            </div>

            <div className="max-h-48 overflow-y-auto overscroll-contain px-3.5 py-3 space-y-1.5 text-xs">
              {parsedLines.length > 0 ? (
                parsedLines.map((item, idx) =>
                  item.kind === 'heading' ? (
                    <div
                      key={idx}
                      className="text-[11px] font-bold uppercase tracking-wider text-[var(--m3-primary)] pt-1.5 first:pt-0"
                    >
                      {item.text}
                    </div>
                  ) : item.kind === 'bullet' ? (
                    <div key={idx} className="flex items-start gap-2 text-[var(--m3-on-surface)] leading-relaxed">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--m3-primary)] shrink-0"
                      />
                      <span>{item.text}</span>
                    </div>
                  ) : (
                    <p key={idx} className="text-[var(--m3-on-surface-variant)] leading-relaxed">
                      {item.text}
                    </p>
                  )
                )
              ) : (
                fallbackHighlights.map((line, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[var(--m3-on-surface)] leading-relaxed">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[var(--m3-primary)] shrink-0"
                    />
                    <span>{line}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 3. Bug Reports & Feedback Card */}
          <div className="shrink-0 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Bug className="w-4 h-4 text-[var(--m3-primary)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--m3-on-surface)]">
                  {t('betaModal.bugCardTitle')}
                </div>
                <p className="text-[11px] text-[var(--m3-on-surface-variant)] leading-snug mt-0.5">
                  {t('betaModal.bugCardDesc')}
                </p>
              </div>
            </div>
            <a
              href={GITHUB_NEW_ISSUE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="m3-tactile shrink-0 h-8 px-3 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] hover:bg-[var(--m3-secondary-container)] hover:border-[var(--m3-primary)] text-[var(--m3-on-surface)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{t('betaModal.reportBugBtn')}</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Fixed Footer: Don't show again + Single Primary OK Button (NO Donate button) */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--m3-on-surface-variant)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              style={{ accentColor: 'var(--m3-primary)' }}
              className="h-4 w-4 rounded border-[var(--m3-outline-variant)] cursor-pointer"
            />
            <span>{t('betaModal.dontShowAgain')}</span>
          </label>
          <button
            type="button"
            onClick={handleConfirmClose}
            className="m3-tactile h-10 sm:min-w-[132px] px-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-bold cursor-pointer"
          >
            {t('betaModal.okBtn')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
