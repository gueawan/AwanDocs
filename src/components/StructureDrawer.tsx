import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronRight,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  ListOrdered,
  Plus,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import { DocSection, PageNumberInfo, SectionProgressSummary } from '../types/document';
import { useI18n } from '../i18n';

interface StructureDrawerProps {
  open: boolean;
  onCloseMobile: () => void;
  sections: DocSection[];
  activeSectionId: string;
  pageMap: Record<string, PageNumberInfo>;
  progress: SectionProgressSummary;
  onSelectSection: (id: string) => void;
  onRenameSection?: (id: string, newTitle: string) => void;
  onOpenAddModal: () => void;
  onReorderSection: (id: string, dir: 'up' | 'down') => void;
  onDeleteSection: (id: string) => void;
}

function getSectionIcon(kind: DocSection['kind']) {
  switch (kind) {
    case 'cover':
      return BookOpen;
    case 'persetujuan':
    case 'pengesahan':
      return FileCheck2;
    case 'daftar_isi':
      return ListOrdered;
    case 'daftar_gambar':
      return ImageIcon;
    case 'daftar_tabel':
      return TableIcon;
    case 'daftar_pustaka':
      return FileSpreadsheet;
    default:
      return FileText;
  }
}

export const StructureDrawer: React.FC<StructureDrawerProps> = React.memo(({
  open,
  onCloseMobile,
  sections,
  activeSectionId,
  pageMap,
  progress,
  onSelectSection,
  onRenameSection,
  onOpenAddModal,
  onReorderSection,
  onDeleteSection,
}) => {
  const { t } = useI18n();
  const [collapsedBabs, setCollapsedBabs] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState<string>('');

  const startInlineRename = (id: string, currentTitle: string) => {
    if (!onRenameSection) return;
    setEditingId(id);
    setEditingDraft(currentTitle);
  };

  const commitInlineRename = () => {
    if (editingId && onRenameSection) {
      const cleaned = editingDraft.replace(/\s+/g, ' ').trim();
      if (cleaned) {
        onRenameSection(editingId, cleaned);
      }
    }
    setEditingId(null);
    setEditingDraft('');
  };

  const toggleBab = (babId: string) => {
    setCollapsedBabs((prev) => ({ ...prev, [babId]: !prev[babId] }));
  };

  const topLevelSections = sections.filter((s) => s.kind !== 'subbab');
  const getChildren = (babId: string) => sections.filter((s) => s.parentId === babId);

  if (!open) return null;

  return (
    <>
      {/* Solid dark scrim on mobile/tablet (zero blur) */}
      <div
        onClick={onCloseMobile}
        className="no-print m3-backdrop-animate fixed inset-0 bg-black/40 z-30 lg:hidden"
        aria-hidden="true"
      />

      <aside
        aria-label={t('drawer.title')}
        className="no-print m3-slide-in-left fixed lg:static inset-y-0 left-0 z-40 lg:z-30 w-[288px] max-w-[85vw] shrink-0 bg-[var(--m3-surface)] border-r border-[var(--m3-outline-variant)] flex flex-col overflow-hidden shadow-xl lg:shadow-none"
      >
        {/* Drawer Header + Completion Progress Bar */}
        <div className="px-4 pt-3.5 pb-3 bg-[var(--m3-surface-container-low)] border-b border-[var(--m3-outline-variant)] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[13px] font-bold text-[var(--m3-on-surface)] tracking-tight">
                {t('drawer.title')}
              </h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5 tabular-nums">
                {t('drawer.progressText', { filled: progress.filled, total: progress.total })}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono font-bold tabular-nums text-[var(--m3-primary)]">
                {progress.percent}%
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={t('drawer.closeAria')}
                className="m3-tactile lg:hidden h-11 w-11 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label={t('drawer.progressAria')}
            aria-valuenow={progress.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="w-full h-1.5 rounded-full bg-[var(--m3-surface-container-high)] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-[var(--m3-primary)] transition-[width] duration-300 ease-out"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>

        {/* Tree-view List */}
        <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-2 space-y-0.5" aria-label={t('drawer.navAria')}>
          {topLevelSections.map((section) => {
            const children = section.kind === 'bab' ? getChildren(section.id) : [];
            const hasChildren = children.length > 0;
            const isCollapsed = !!collapsedBabs[section.id];
            const isActive = activeSectionId === section.id;
            const isFilled = !!progress.filledMap[section.id];
            const pageLabel = pageMap[section.id]?.displayLabel ?? '';
            const Icon = getSectionIcon(section.kind);
            const canReorder = section.kind === 'bab';
            const canDelete = section.kind !== 'cover' && section.kind !== 'daftar_isi';

            return (
              <div key={section.id} className="select-none">
                <div
                  className={`group flex items-center gap-2 rounded-xl pr-2.5 pl-2 py-1 hover:translate-x-0.5 transition-[transform,background-color,color] duration-150 ${
                    isActive
                      ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                      : 'text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container)]'
                  }`}
                >
                  {hasChildren ? (
                    <button
                      type="button"
                      onClick={() => toggleBab(section.id)}
                      aria-label={
                        isCollapsed
                          ? t('drawer.expandSubAria', { title: section.title })
                          : t('drawer.collapseSubAria', { title: section.title })
                      }
                      aria-expanded={!isCollapsed}
                      className="h-11 w-11 sm:h-6 sm:w-6 shrink-0 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                    >
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform duration-200 ease-out ${
                          isCollapsed ? '' : 'rotate-90'
                        }`}
                      />
                    </button>
                  ) : (
                    <span className="w-6 h-6 shrink-0 flex items-center justify-center text-[var(--m3-on-surface-variant)]">
                      <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[var(--m3-primary)]' : ''}`} />
                    </span>
                  )}

                  {editingId === section.id ? (
                    <input
                      type="text"
                      autoFocus
                      aria-label={t('drawer.renameAria', { title: section.title })}
                      value={editingDraft}
                      onChange={(e) => setEditingDraft(e.target.value)}
                      onBlur={commitInlineRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitInlineRename();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setEditingId(null);
                        }
                      }}
                      className="flex-1 min-w-0 h-7 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-primary)] px-1.5 text-[12px] font-semibold focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/40"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSection(section.id);
                        onCloseMobile();
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        startInlineRename(section.id, section.title);
                      }}
                      className={`flex-1 min-w-0 min-h-[44px] sm:min-h-0 text-left py-0.5 pl-1 text-[12px] leading-snug truncate cursor-pointer ${
                        isActive
                          ? 'font-bold text-[var(--m3-on-secondary-container)]'
                          : !isFilled
                          ? 'font-normal text-[var(--m3-on-surface-variant)]'
                          : section.kind === 'bab'
                          ? 'font-semibold text-[var(--m3-on-surface)]'
                          : 'font-medium text-[var(--m3-on-surface)]'
                      }`}
                      title={t('drawer.doubleClickRename', { title: section.title })}
                    >
                      {section.title}
                    </button>
                  )}

                  <div className="hidden group-hover:flex group-focus-within:flex items-center gap-0.5 shrink-0">
                    {canReorder && (
                      <>
                        <button
                          type="button"
                          onClick={() => onReorderSection(section.id, 'up')}
                          aria-label={t('drawer.moveUpAria', { title: section.title })}
                          className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface)] hover:text-[var(--m3-primary)] cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onReorderSection(section.id, 'down')}
                          aria-label={t('drawer.moveDownAria', { title: section.title })}
                          className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface)] hover:text-[var(--m3-primary)] cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteSection(section.id)}
                        aria-label={t('drawer.deleteAria', { title: section.title })}
                        className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-red-50 dark:hover:bg-red-900/40 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <span
                    className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 min-w-[22px] text-center ${
                      isActive
                        ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold'
                        : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
                    }`}
                  >
                    {pageLabel || '-'}
                  </span>
                </div>

                {/* Sub-bab Children with Tree-Lines & Smooth CSS Grid Accordion */}
                {hasChildren && (
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="ml-4 pl-3 pr-1 py-0.5 border-l border-[var(--m3-outline-variant)] my-0.5 space-y-0.5">
                        {children.map((child) => {
                          const childActive = activeSectionId === child.id;
                          const childFilled = !!progress.filledMap[child.id];
                          const childPage = pageMap[child.id]?.displayLabel ?? '';

                          return (
                            <div
                              key={child.id}
                              className={`group relative flex items-center gap-2 rounded-lg pl-2 pr-2.5 py-1 hover:translate-x-0.5 transition-[transform,background-color,color] duration-150 ${
                                childActive
                                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="absolute -left-3 top-1/2 w-3 h-px bg-[var(--m3-outline-variant)]"
                              />

                              {editingId === child.id ? (
                                <input
                                  type="text"
                                  autoFocus
                                  aria-label={t('drawer.renameAria', { title: child.title })}
                                  value={editingDraft}
                                  onChange={(e) => setEditingDraft(e.target.value)}
                                  onBlur={commitInlineRename}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      commitInlineRename();
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setEditingId(null);
                                    }
                                  }}
                                  className="flex-1 min-w-0 h-6 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-primary)] px-1.5 text-[11.5px] font-semibold focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/40"
                                />
                              ) : (
                                <button
                                  type="button"
                                  tabIndex={isCollapsed ? -1 : 0}
                                  onClick={() => {
                                    onSelectSection(child.id);
                                    onCloseMobile();
                                  }}
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    startInlineRename(child.id, child.title);
                                  }}
                                  className={`flex-1 min-w-0 min-h-[44px] sm:min-h-0 text-left py-0.5 text-[11.5px] leading-snug truncate cursor-pointer ${
                                    childActive
                                      ? 'font-semibold text-[var(--m3-on-secondary-container)]'
                                      : childFilled
                                      ? 'font-medium text-[var(--m3-on-surface)]'
                                      : 'font-normal text-[var(--m3-on-surface-variant)]'
                                  }`}
                                  title={t('drawer.doubleClickRename', { title: child.title })}
                                >
                                  {child.title}
                                </button>
                              )}

                              <div className="hidden group-hover:flex group-focus-within:flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  tabIndex={isCollapsed ? -1 : 0}
                                  onClick={() => onReorderSection(child.id, 'up')}
                                  aria-label={t('drawer.moveUpAria', { title: child.title })}
                                  className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface)] hover:text-[var(--m3-primary)] cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  tabIndex={isCollapsed ? -1 : 0}
                                  onClick={() => onReorderSection(child.id, 'down')}
                                  aria-label={t('drawer.moveDownAria', { title: child.title })}
                                  className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface)] hover:text-[var(--m3-primary)] cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  tabIndex={isCollapsed ? -1 : 0}
                                  onClick={() => onDeleteSection(child.id)}
                                  aria-label={t('drawer.deleteAria', { title: child.title })}
                                  className="h-11 w-11 sm:h-5 sm:w-5 rounded-md flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-red-50 dark:hover:bg-red-900/40 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>

                              <span
                                className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md shrink-0 min-w-[20px] text-center ${
                                  childActive
                                    ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold'
                                    : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)]'
                                }`}
                              >
                                {childPage}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Drawer Footer */}
        <div className="p-2.5 bg-[var(--m3-surface-container-low)] border-t border-[var(--m3-outline-variant)]">
          <button
            type="button"
            onClick={onOpenAddModal}
            className="m3-tactile w-full h-9 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('drawer.addChapter')}
          </button>
        </div>
      </aside>
    </>
  );
});
