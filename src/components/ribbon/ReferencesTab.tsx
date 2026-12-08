import React from 'react';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  ChevronDown,
  Eye,
  FileUp,
  ListChecks,
  ListOrdered,
  ListTree,
  Plus,
  Quote,
  RefreshCw,
  Scale,
  StickyNote,
  Tag,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import type { CitationStyle } from '../../types/document';
import {
  BigBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  StackBtn,
} from './RibbonControls';

export const ReferencesTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t } = useI18n();
  const {
    citationStyle,
    onChangeCitationStyle,
    onJumpToSectionKind,
    onRefreshAutoIndexes,
    onInsertFootnote,
    onInsertEndnote,
    onShowNotes,
    onOpenInsertCitation,
    onOpenManageSources,
    onOpenBibTexImport,
    onOpenInsertCaption,
    onOpenCrossReference,
    onMarkIndexEntry,
    onInsertIndexBlock,
    onOpenIndexGlossary,
    onOpenTableOfAuthorities,
    onMarkAuthorityCitation,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title={t('ribbon.ref.tocTitle')}
          active={openPopover === 'tocMenu'}
          onClick={(e) => togglePopover('tocMenu', e.currentTarget)}
        >
          <ListTree className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.toc')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.ref.updateAllTitle')} onClick={onRefreshAutoIndexes}>
          <RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.updateShort')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title={t('ribbon.ref.footnoteTitle')} onClick={onInsertFootnote}>
          <StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.footnoteShort')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.ref.endnoteTitle')} onClick={onInsertEndnote}>
          <StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.endnoteShort')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title={t('ribbon.ref.citationTitle')} onClick={onOpenInsertCitation}>
          <Quote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.citation')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.ref.importBibTexTitle')} onClick={() => onOpenBibTexImport?.()}>
          <FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>BibTeX</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.ref.captionTitle')} onClick={onOpenInsertCaption}>
          <Tag className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.captionShort')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.ref.toaTitle')} onClick={() => onOpenTableOfAuthorities?.()}>
          <Scale className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.ref.toaShort')}</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label={t('ribbon.group.toc')}>
        <BigBtn
          title={t('ribbon.ref.tocTitle')}
          label={t('ribbon.ref.toc')}
          hasChevron
          active={openPopover === 'tocMenu'}
          icon={<ListTree className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('tocMenu', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.addTextTitle')}
            label={t('ribbon.ref.addText')}
            hasChevron
            active={openPopover === 'addTocLevel'}
            icon={<Plus className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('addTocLevel', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.ref.updateTableTitle')}
            label={t('ribbon.ref.updateTable')}
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onRefreshAutoIndexes}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.footnotes')}>
        <BigBtn
          title={t('ribbon.ref.footnoteTitle')}
          label={t('ribbon.ref.footnote')}
          icon={<StickyNote className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onInsertFootnote}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.endnoteTitle')}
            label={t('ribbon.ref.endnote')}
            icon={<StickyNote className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onInsertEndnote}
          />
          <StackBtn
            title={t('ribbon.ref.nextNoteTitle')}
            label={t('ribbon.ref.nextNote')}
            hasChevron
            active={openPopover === 'nextFootnoteMenu'}
            icon={<ArrowRight className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('nextFootnoteMenu', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.ref.showNotesTitle')}
            label={t('ribbon.ref.showNotes')}
            icon={<Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onShowNotes?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.citations')}>
        <BigBtn
          title={t('ribbon.ref.citationTitle')}
          label={t('ribbon.ref.citation')}
          icon={<Quote className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenInsertCitation}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.manageSourcesTitle')}
            label={t('ribbon.ref.manageSources')}
            icon={<BookMarked className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenManageSources?.()}
          />
          <div className="flex items-center gap-1 px-1 h-[20px]">
            <span className="text-[10px] font-semibold text-[var(--m3-on-surface-variant)]">{t('ribbon.ref.style')}</span>
            <select
              aria-label={t('ribbon.ref.styleAria')}
              value={citationStyle}
              onChange={(e) => onChangeCitationStyle(e.target.value as CitationStyle)}
              className="h-[19px] rounded bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1 text-[10.5px] font-semibold cursor-pointer"
            >
              <option value="APA">APA 7th</option>
              <option value="IEEE">IEEE</option>
              <option value="Chicago">Chicago</option>
              <option value="Harvard">Harvard</option>
              <option value="MLA">MLA</option>
            </select>
          </div>
          <StackBtn
            title={t('ribbon.ref.importBibTexTitle')}
            label={t('ribbon.ref.importBibTex')}
            icon={<FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenBibTexImport?.()}
          />
        </div>
        <BigBtn
          title={t('ribbon.ref.bibliographyTitle')}
          label={t('ribbon.ref.bibliography')}
          icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onJumpToSectionKind('daftar_pustaka')}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.captions')}>
        <BigBtn
          title={t('ribbon.ref.captionTitle')}
          label={t('ribbon.ref.caption')}
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenInsertCaption}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.listOfFiguresTitle')}
            label={t('ribbon.ref.listOfFigures')}
            hasChevron
            active={openPopover === 'listFigTableMenu'}
            icon={<ListOrdered className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('listFigTableMenu', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.ref.updateFigTableTitle')}
            label={t('ribbon.ref.updateTable')}
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onRefreshAutoIndexes}
          />
          <StackBtn
            title={t('ribbon.ref.crossRefTitle')}
            label={t('ribbon.ref.crossRef')}
            icon={<ListChecks className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onOpenCrossReference}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.index')}>
        <BigBtn
          title={t('ribbon.ref.markEntryTitle')}
          label={t('ribbon.ref.markEntry')}
          icon={<BookMarked className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => (onMarkIndexEntry ? onMarkIndexEntry() : onOpenIndexGlossary?.())}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.insertIndexTitle')}
            label={t('ribbon.ref.insertIndex')}
            icon={<ListTree className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => (onInsertIndexBlock ? onInsertIndexBlock() : onOpenIndexGlossary?.())}
          />
          <StackBtn
            title={t('ribbon.ref.updateIndexTitle')}
            label={t('ribbon.ref.updateIndex')}
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenIndexGlossary?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.toa')}>
        <BigBtn
          title={t('ribbon.ref.markCitationTitle')}
          label={t('ribbon.ref.markCitation')}
          icon={<Scale className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onMarkAuthorityCitation?.()}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.ref.toaTitle')}
            label={t('ribbon.ref.toa')}
            icon={<ListOrdered className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenTableOfAuthorities?.()}
          />
          <StackBtn
            title={t('ribbon.ref.updateToaTitle')}
            label={t('ribbon.ref.updateShort')}
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenTableOfAuthorities?.()}
          />
        </div>
      </RibbonGroup>
    </>
  );
};
