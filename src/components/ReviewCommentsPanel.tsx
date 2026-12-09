import React, { useState } from 'react';
import { CheckCircle2, MessageSquarePlus, RotateCcw, Trash2, X } from 'lucide-react';
import { DocSection, ReviewComment } from '../types/document';
import { useI18n } from '../i18n';

interface ReviewCommentsPanelProps {
  open: boolean;
  sections: DocSection[];
  activeSectionId: string;
  comments: ReviewComment[];
  defaultAuthor: string;
  selectedQuote: string;
  onClose: () => void;
  onAddComment: (payload: { sectionId: string; author: string; text: string; quote?: string }) => void;
  onToggleResolve: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onJumpToSection: (sectionId: string) => void;
}

export const ReviewCommentsPanel: React.FC<ReviewCommentsPanelProps> = ({
  open,
  sections,
  activeSectionId,
  comments,
  defaultAuthor,
  selectedQuote,
  onClose,
  onAddComment,
  onToggleResolve,
  onDeleteComment,
  onJumpToSection,
}) => {
  const { t, locale } = useI18n();
  const [filterScope, setFilterScope] = useState<'section' | 'all'>('all');
  const [draftText, setDraftText] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthor || '');

  if (!open) return null;

  const sectionTitleMap = new Map(sections.map((s) => [s.id, s.title]));
  const visibleComments =
    filterScope === 'section'
      ? comments.filter((c) => c.sectionId === activeSectionId)
      : comments;

  const unresolvedCount = comments.filter((c) => !c.resolved).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draftText.trim();
    if (!clean) return;
    onAddComment({
      sectionId: activeSectionId,
      author: authorName.trim() || defaultAuthor || t('comments.defaultAuthor'),
      text: clean,
      quote: selectedQuote.trim() || undefined,
    });
    setDraftText('');
  };

  return (
    <>
      <div
        onClick={onClose}
        className="no-print m3-backdrop-animate fixed inset-0 bg-black/40 z-30 lg:hidden"
        aria-hidden="true"
      />
      <aside
        aria-label={t('comments.panelAria')}
        className="no-print m3-slide-in-right fixed lg:static inset-y-0 right-0 z-40 lg:z-30 w-80 max-w-[92vw] shrink-0 bg-[var(--m3-surface)] border-l border-[var(--m3-outline-variant)] flex flex-col overflow-hidden shadow-xl lg:shadow-none"
      >
      {/* Panel Header */}
      <div className="px-4 py-3 bg-[var(--m3-surface-container-low)] border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold text-[var(--m3-on-surface)] tracking-tight">
            {t('comments.title')}
          </h2>
          <p className="text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums">
            {t('comments.summary', { open: unresolvedCount, total: comments.length })}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('comments.closeAria')}
          className="m3-tactile h-11 w-11 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Pills */}
      <div className="px-3 pt-2.5 pb-2 border-b border-[var(--m3-outline-variant)] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFilterScope('all')}
          aria-pressed={filterScope === 'all'}
          className={`m3-tactile flex-1 h-11 sm:h-7 rounded-full text-[11px] font-semibold cursor-pointer ${
            filterScope === 'all'
              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
              : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
          }`}
        >
          {t('comments.filterAll', { count: comments.length })}
        </button>
        <button
          type="button"
          onClick={() => setFilterScope('section')}
          aria-pressed={filterScope === 'section'}
          className={`m3-tactile flex-1 h-11 sm:h-7 rounded-full text-[11px] font-semibold cursor-pointer ${
            filterScope === 'section'
              ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
              : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
          }`}
        >
          {t('comments.filterSection', {
            count: comments.filter((c) => c.sectionId === activeSectionId).length,
          })}
        </button>
      </div>

      {/* Add Comment Form */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-[var(--m3-surface-container-low)] border-b border-[var(--m3-outline-variant)] space-y-2"
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="review-comment-author"
            className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]"
          >
            {t('comments.authorLabel')}
          </label>
          <input
            id="review-comment-author"
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={t('comments.authorPlaceholder')}
            className="h-9 sm:h-8 rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2.5 text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
        </div>

        {selectedQuote.trim() && (
          <div className="rounded-lg bg-[var(--m3-secondary-container)]/70 px-2.5 py-1.5 text-[11px] text-[var(--m3-on-secondary-container)] italic line-clamp-2">
            &ldquo;{selectedQuote.trim()}&rdquo;
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label
            htmlFor="review-comment-input"
            className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)]"
          >
            {t('comments.noteLabel', {
              section: sectionTitleMap.get(activeSectionId) || t('comments.activeSection'),
            })}
          </label>
          <textarea
            id="review-comment-input"
            rows={2}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={t('comments.notePlaceholder')}
            className="w-full rounded-xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2.5 py-2 text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={!draftText.trim()}
          className="m3-tactile w-full h-11 sm:h-8 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] disabled:opacity-45 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <MessageSquarePlus className="w-3.5 h-3.5" />
          {t('comments.addBtn')}
        </button>
      </form>

      {/* Comment Cards List */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 space-y-2.5">
        {visibleComments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] p-4 text-center">
            <p className="text-xs font-semibold text-[var(--m3-on-surface)]">
              {t('comments.emptyTitle')}
            </p>
            <p className="text-[11px] text-[var(--m3-on-surface-variant)] mt-1">
              {t('comments.emptyDesc')}
            </p>
          </div>
        ) : (
          visibleComments.map((comment) => {
            const secTitle = sectionTitleMap.get(comment.sectionId) || t('comments.docSection');
            const timeLabel = new Date(comment.createdAt).toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={comment.id}
                className={`rounded-2xl border p-3 space-y-2 ${
                  comment.resolved
                    ? 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] opacity-75'
                    : 'bg-[var(--m3-surface)] border-[var(--m3-outline-variant)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[var(--m3-on-surface)] truncate">
                      {comment.author}
                    </div>
                    <button
                      type="button"
                      onClick={() => onJumpToSection(comment.sectionId)}
                      className="text-[10.5px] font-medium text-[var(--m3-primary)] hover:underline truncate block max-w-full text-left cursor-pointer"
                    >
                      {secTitle} · {timeLabel}
                    </button>
                  </div>
                  {comment.resolved && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] shrink-0">
                      {t('comments.resolvedBadge')}
                    </span>
                  )}
                </div>

                {comment.quote && (
                  <div className="border-l-2 border-[var(--m3-primary)] pl-2 text-[11px] italic text-[var(--m3-on-surface-variant)] line-clamp-2">
                    &ldquo;{comment.quote}&rdquo;
                  </div>
                )}

                <p className="text-xs text-[var(--m3-on-surface)] leading-relaxed whitespace-pre-wrap">
                  {comment.text}
                </p>

                <div className="flex items-center justify-end gap-1 pt-1 border-t border-[var(--m3-outline-variant)]/60">
                  <button
                    type="button"
                    onClick={() => onToggleResolve(comment.id)}
                    className="m3-tactile h-11 sm:h-7 px-3 sm:px-2.5 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] hover:text-[var(--m3-on-secondary-container)] text-[11px] font-semibold text-[var(--m3-on-surface)] flex items-center gap-1 cursor-pointer"
                  >
                    {comment.resolved ? (
                      <>
                        <RotateCcw className="w-3 h-3" />
                        {t('comments.reopen')}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-[var(--m3-primary)]" />
                        {t('comments.resolve')}
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteComment(comment.id)}
                    aria-label={t('comments.deleteAria')}
                    className="m3-tactile h-11 w-11 sm:h-7 sm:w-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/60 text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
      </aside>
    </>
  );
};
