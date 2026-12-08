import React from 'react';
import {
  Accessibility,
  BookOpen,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileDiff,
  Filter,
  Gauge,
  GitCompare,
  Globe,
  Hash,
  Languages,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  Pause,
  PenOff,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  BigBtn,
  MiniBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  StackBtn,
} from './RibbonControls';

export const ReviewTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t, lang } = useI18n();
  const {
    onOpenSpellCheck,
    onOpenThesaurus,
    onShowStatsSummary,
    speechStatus,
    readAloudRate = 1,
    onToggleReadAloud,
    onStopReadAloud,
    onOpenAccessibilityCheck,
    onOpenTranslate,
    commentsPanelOpen,
    openCommentCount,
    onToggleCommentsPanel,
    onOpenNewComment,
    onDeleteActiveComment,
    onNavigateComment,
    trackChangesEnabled,
    onToggleTrackChanges,
    markupView = 'all',
    reviewingPaneOpen,
    onToggleReviewingPane,
    onMarkTrackedDeletion,
    onNavigateTrackedChange,
    onAcceptCurrentChange,
    onRejectCurrentChange,
    onAcceptAllTrackedChanges,
    onRejectAllTrackedChanges,
    onOpenCompareModal,
    restrictEditing,
    onOpenProtectModal,
    onToggleRestrictEditing,
    hideInk,
    onToggleHideInk,
  } = ribbonProps;

  const markupLabels: Record<string, string> = {
    all: t('ribbon.review.markupAll'),
    simple: t('ribbon.review.markupSimple'),
    none: t('ribbon.review.markupNone'),
    original: t('ribbon.review.markupOriginal'),
  };

  if (!isClassic) {
    return (
      <>
        <SimpleBtn title={t('ribbon.review.spellingTitle')} onClick={onOpenSpellCheck}>
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.spelling')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.review.thesaurusTitle')} onClick={() => onOpenThesaurus?.()}>
          <BookOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.thesaurus')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.review.readAloudTitle')} active={speechStatus !== 'idle'} onClick={onToggleReadAloud}>
          <Volume2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.readShort')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.review.checkAccessTitle')} onClick={() => onOpenAccessibilityCheck?.()}>
          <Accessibility className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.accessShort')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.review.languageTitle')}
          active={openPopover === 'languageMenu'}
          onClick={(e) => togglePopover('languageMenu', e.currentTarget)}
        >
          <Globe className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{lang === 'en' ? 'Language' : 'Bahasa'}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title={t('ribbon.review.newCommentTitle')} onClick={onOpenNewComment}>
          <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.group.comments')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.review.trackTitle')} active={trackChangesEnabled} onClick={onToggleTrackChanges}>
          <FileDiff className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.track')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.review.compareTitle')} onClick={() => onOpenCompareModal?.()}>
          <GitCompare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.compare')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.review.protectTitle')}
          active={Boolean(restrictEditing)}
          onClick={() => (onOpenProtectModal ? onOpenProtectModal() : onToggleRestrictEditing?.())}
        >
          <Lock className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.review.protect')}</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label={t('ribbon.group.proofing')}>
        <BigBtn
          title={t('ribbon.review.spellingTitle')}
          label={t('ribbon.review.spelling')}
          icon={<ShieldCheck className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenSpellCheck}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.review.thesaurusTitle')}
            label={t('ribbon.review.thesaurus')}
            icon={<BookOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenThesaurus?.()}
          />
          <StackBtn
            title={t('ribbon.review.wordCountTitle')}
            label={t('ribbon.review.wordCount')}
            icon={<Hash className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onShowStatsSummary}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.speech')}>
        <BigBtn
          title={speechStatus === 'speaking' ? t('ribbon.review.pauseReadAloudTitle') : t('ribbon.review.readAloudTitle')}
          label={speechStatus === 'speaking' ? t('ribbon.review.pause') : t('ribbon.review.readAloud')}
          active={speechStatus !== 'idle'}
          icon={
            speechStatus === 'speaking' ? (
              <Pause className="w-5 h-5 text-[var(--m3-primary)]" />
            ) : (
              <Volume2 className="w-5 h-5 text-[var(--m3-primary)]" />
            )
          }
          onClick={onToggleReadAloud}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.review.speedTitle')}
            label={t('ribbon.review.speed', { rate: readAloudRate })}
            hasChevron
            active={openPopover === 'readAloudSpeed'}
            icon={<Gauge className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('readAloudSpeed', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.review.stopTitle')}
            label={t('ribbon.review.stop')}
            disabled={speechStatus === 'idle'}
            icon={<Square className="w-3 h-3 text-[var(--m3-on-surface-variant)]" />}
            onClick={onStopReadAloud}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.accessibility')}>
        <BigBtn
          title={t('ribbon.review.checkAccessTitle')}
          label={t('ribbon.review.checkAccess')}
          icon={<Accessibility className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenAccessibilityCheck?.()}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.language')}>
        <BigBtn
          title={t('ribbon.review.translateTitle')}
          label={t('ribbon.review.translate')}
          icon={<Languages className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenTranslate?.()}
        />
        <BigBtn
          title={t('ribbon.review.languageTitle')}
          label={lang === 'en' ? 'Language' : 'Bahasa'}
          hasChevron
          active={openPopover === 'languageMenu'}
          icon={<Globe className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('languageMenu', e.currentTarget)}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.comments')}>
        <BigBtn
          title={t('ribbon.review.newCommentTitle')}
          label={t('ribbon.review.newComment')}
          icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenNewComment}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.review.deleteCommentTitle')}
            label={t('ribbon.review.delete')}
            icon={<Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
            onClick={() => onDeleteActiveComment?.()}
          />
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title={t('ribbon.review.prevCommentTitle')}
              onClick={() => onNavigateComment('prev')}
              className="h-5 px-1 text-[10px]"
            >
              <ChevronLeft className="w-3 h-3" /> {t('ribbon.review.prev')}
            </MiniBtn>
            <MiniBtn
              title={t('ribbon.review.nextCommentTitle')}
              onClick={() => onNavigateComment('next')}
              className="h-5 px-1 text-[10px]"
            >
              {t('ribbon.review.next')} <ChevronRight className="w-3 h-3" />
            </MiniBtn>
          </div>
          <StackBtn
            title={t('ribbon.review.showCommentsTitle')}
            label={t('ribbon.review.showComments', { count: openCommentCount })}
            active={commentsPanelOpen}
            icon={<MessageSquare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onToggleCommentsPanel}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.tracking')}>
        <BigBtn
          title={t('ribbon.review.trackTitle')}
          label={trackChangesEnabled ? t('ribbon.review.trackOn') : t('ribbon.review.track')}
          active={trackChangesEnabled}
          icon={<FileDiff className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleTrackChanges}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.review.markupViewTitle')}
            label={markupLabels[markupView] || t('ribbon.review.markupAll')}
            hasChevron
            active={openPopover === 'markupView'}
            icon={<Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('markupView', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.review.showMarkupTitle')}
            label={t('ribbon.review.showMarkup')}
            hasChevron
            active={openPopover === 'showMarkup'}
            icon={<Filter className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('showMarkup', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.review.reviewingPaneTitle')}
            label={t('ribbon.review.reviewingPane')}
            active={Boolean(reviewingPaneOpen)}
            icon={<FileDiff className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onToggleReviewingPane?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.changes')}>
        <BigBtn
          title={t('ribbon.review.acceptTitle')}
          label={t('ribbon.review.accept')}
          icon={<Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          onClick={onAcceptCurrentChange}
        />
        <BigBtn
          title={t('ribbon.review.rejectTitle')}
          label={t('ribbon.review.reject')}
          icon={<X className="w-5 h-5 text-red-600 dark:text-red-400" />}
          onClick={onRejectCurrentChange}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.review.markDeletionTitle')}
            label={t('ribbon.review.markDeletion')}
            icon={<Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
            onClick={onMarkTrackedDeletion}
          />
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title={t('ribbon.review.acceptAllTitle')}
              onClick={onAcceptAllTrackedChanges}
              className="h-5 px-1 text-[10px]"
            >
              <CheckCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> {t('ribbon.review.acceptAll')}
            </MiniBtn>
            <MiniBtn
              title={t('ribbon.review.rejectAllTitle')}
              onClick={onRejectAllTrackedChanges}
              className="h-5 px-1 text-[10px]"
            >
              <X className="w-3 h-3 text-red-600 dark:text-red-400" /> {t('ribbon.review.rejectAll')}
            </MiniBtn>
          </div>
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title={t('ribbon.review.prevChangeTitle')}
              onClick={() => onNavigateTrackedChange('prev')}
              className="h-5 px-1 text-[10px]"
            >
              <ChevronLeft className="w-3 h-3" /> {t('ribbon.review.prev')}
            </MiniBtn>
            <MiniBtn
              title={t('ribbon.review.nextChangeTitle')}
              onClick={() => onNavigateTrackedChange('next')}
              className="h-5 px-1 text-[10px]"
            >
              {t('ribbon.review.next')} <ChevronRight className="w-3 h-3" />
            </MiniBtn>
          </div>
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.compare')}>
        <BigBtn
          title={t('ribbon.review.compareTitle')}
          label={t('ribbon.review.compare')}
          icon={<GitCompare className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenCompareModal?.()}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.protect')}>
        <BigBtn
          title={t('ribbon.review.protectTitle')}
          label={restrictEditing ? t('ribbon.review.locked') : t('ribbon.review.protect')}
          active={Boolean(restrictEditing)}
          icon={<Lock className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => (onOpenProtectModal ? onOpenProtectModal() : onToggleRestrictEditing?.())}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.ink')}>
        <BigBtn
          title={t('ribbon.review.inkTitle')}
          label={hideInk ? t('ribbon.review.inkOff') : t('ribbon.review.ink')}
          active={Boolean(hideInk)}
          icon={
            hideInk ? (
              <EyeOff className="w-5 h-5 text-[var(--m3-primary)]" />
            ) : (
              <PenOff className="w-5 h-5 text-[var(--m3-primary)]" />
            )
          }
          onClick={() => onToggleHideInk?.()}
        />
      </RibbonGroup>
    </>
  );
};
