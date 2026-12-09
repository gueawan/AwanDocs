import React, { Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { createDocumentFromGalleryTemplate } from '../data/templates';
import { useI18n } from '../i18n';
import type { EditorActions } from '../hooks/useEditorActions';
import { escapeHtml } from '../hooks/useEditorActions';
import type { ModalManager } from '../hooks/useModalManager';
import type {
  AwanDocument,
  BibliographyItem,
  CaptionEntry,
  DocSection,
  DocumentStats,
  MailMergeFieldMapping,
  PageNumberInfo,
  ThemeMode,
  ThemePalette,
} from '../types/document';
import type { AwanDocsOptions } from '../utils/appOptions';
import { stripHtml } from '../utils/documentLogic';
import {
  loadDocumentFromIndexedDB,
  saveDocumentToIndexedDB,
  StoredDocumentSummary,
} from '../utils/documentStorage';

// Lazy-loaded heavy modals & docked panels (loaded on-demand only when opened)
const InsertCitationModal = lazy(() =>
  import('./modals/CitationEquationModals').then((m) => ({ default: m.InsertCitationModal }))
);
const InsertEquationModal = lazy(() =>
  import('./modals/CitationEquationModals').then((m) => ({ default: m.InsertEquationModal }))
);
const AddSectionModal = lazy(() =>
  import('./modals/Modals').then((m) => ({ default: m.AddSectionModal }))
);
const InsertHyperlinkModal = lazy(() =>
  import('./modals/Modals').then((m) => ({ default: m.InsertHyperlinkModal }))
);
const InsertImageModal = lazy(() =>
  import('./modals/Modals').then((m) => ({ default: m.InsertImageModal }))
);
const InsertTableModal = lazy(() =>
  import('./modals/Modals').then((m) => ({ default: m.InsertTableModal }))
);
const TemplatePickerModal = lazy(() =>
  import('./modals/Modals').then((m) => ({ default: m.TemplatePickerModal }))
);
const PageSetupModal = lazy(() =>
  import('./modals/PageSetupModal').then((m) => ({ default: m.PageSetupModal }))
);
const InsertChartModal = lazy(() =>
  import('./modals/WordChartModal').then((m) => ({ default: m.InsertChartModal }))
);
const DrawingCanvasModal = lazy(() =>
  import('./modals/WordShapesCatalog').then((m) => ({ default: m.DrawingCanvasModal }))
);
const FreeformScribbleModal = lazy(() =>
  import('./modals/WordShapesCatalog').then((m) => ({ default: m.FreeformScribbleModal }))
);
const SmartArtModal = lazy(() =>
  import('./modals/WordSmartArtModal').then((m) => ({ default: m.SmartArtModal }))
);
const CrossReferenceModal = lazy(() =>
  import('./modals/WordInsertBuilders').then((m) => ({ default: m.CrossReferenceModal }))
);
const ESignatureModal = lazy(() =>
  import('./modals/WordInsertBuilders').then((m) => ({ default: m.ESignatureModal }))
);
const OnlineVideoModal = lazy(() =>
  import('./modals/WordInsertBuilders').then((m) => ({ default: m.OnlineVideoModal }))
);
const SignatureLineModal = lazy(() =>
  import('./modals/WordInsertBuilders').then((m) => ({ default: m.SignatureLineModal }))
);
const VectorIconModal = lazy(() =>
  import('./modals/WordInsertBuilders').then((m) => ({ default: m.VectorIconModal }))
);
const InsertBookmarkModal = lazy(() =>
  import('./modals/WordFeatureModals').then((m) => ({ default: m.InsertBookmarkModal }))
);
const RichFootnoteModal = lazy(() =>
  import('./modals/RichFootnoteModal').then((m) => ({ default: m.RichFootnoteModal }))
);
const InsertCaptionModal = lazy(() =>
  import('./modals/WordFeatureModals').then((m) => ({ default: m.InsertCaptionModal }))
);
const MailMergeModal = lazy(() =>
  import('./modals/WordFeatureModals').then((m) => ({ default: m.MailMergeModal }))
);
const SpellCheckModal = lazy(() =>
  import('./modals/WordFeatureModals').then((m) => ({ default: m.SpellCheckModal }))
);
const AcademicToolsModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.AcademicToolsModal }))
);
const AltTextModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.AltTextModal }))
);
const DocumentPropertiesModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.DocumentPropertiesModal }))
);
const EditPictureModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.EditPictureModal }))
);
const EnvelopesLabelsModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.EnvelopesLabelsModal }))
);
const FontDetailModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.FontDetailModal }))
);
const FormatPictureSidebar = lazy(() =>
  import('./modals/FormatPictureSidebar').then((m) => ({ default: m.FormatPictureSidebar }))
);
const ImmersiveReaderOverlay = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.ImmersiveReaderOverlay }))
);
const IndexGlossaryModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.IndexGlossaryModal }))
);
const IsometricAssetsModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.IsometricAssetsModal }))
);
const MacrosModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.MacrosModal }))
);
const ManageSourcesModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.ManageSourcesModal }))
);
const ParagraphDetailModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.ParagraphDetailModal }))
);
const SelectionPanePanel = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.SelectionPanePanel }))
);
const SizePositionModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.SizePositionModal }))
);
const ThesaurusModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.ThesaurusModal }))
);
const TranslateModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.TranslateModal }))
);
const ZoomCustomModal = lazy(() =>
  import('./modals/WordDesktopModals').then((m) => ({ default: m.ZoomCustomModal }))
);
const PageBordersModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.PageBordersModal }))
);
const BibTexImportModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.BibTexImportModal }))
);
const TableOfAuthoritiesModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.TableOfAuthoritiesModal }))
);
const MatchFieldsModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.MatchFieldsModal }))
);
const FindRecipientModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.FindRecipientModal }))
);
const AccessibilityCheckModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.AccessibilityCheckModal }))
);
const CompareDocumentsModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.CompareDocumentsModal }))
);
const ProtectDocumentModal = lazy(() =>
  import('./modals/RibbonToolsModals').then((m) => ({ default: m.ProtectDocumentModal }))
);
const FileBackstageView = lazy(() =>
  import('./modals/FileBackstageView').then((m) => ({ default: m.FileBackstageView }))
);
const AwanDocsOptionsModal = lazy(() =>
  import('./modals/AwanDocsOptionsModal').then((m) => ({ default: m.AwanDocsOptionsModal }))
);
const HelpCenterModal = lazy(() =>
  import('./modals/HelpCenterModals').then((m) => ({ default: m.HelpCenterModal }))
);
const BetaReleaseModal = lazy(() =>
  import('./modals/BetaReleaseModal').then((m) => ({ default: m.BetaReleaseModal }))
);
const GoToPageModal = lazy(() =>
  import('./modals/HelpCenterModals').then((m) => ({ default: m.GoToPageModal }))
);

interface AppModalsHostProps {
  doc: AwanDocument;
  setDoc: React.Dispatch<React.SetStateAction<AwanDocument>>;
  resetDocHistory: (nextDoc: AwanDocument) => void;
  activeSection: DocSection;
  babList: DocSection[];
  pageMap: Record<string, PageNumberInfo>;
  figures: CaptionEntry[];
  tables: CaptionEntry[];
  docStats: DocumentStats;
  totalPages: number;
  storedDocuments: StoredDocumentSummary[];
  openStoredDocument: (id: string) => Promise<AwanDocument | null>;
  duplicateDocumentById: (id: string) => Promise<AwanDocument | null>;
  renameDocumentById: (id: string, title: string) => Promise<AwanDocument | null>;
  deleteDocumentById: (id: string) => Promise<unknown>;
  isSaving: boolean;
  themeMode: ThemeMode;
  themePalette: ThemePalette;
  appOptions: AwanDocsOptions;
  zoomPercent: number;
  setZoomPercent: React.Dispatch<React.SetStateAction<number>>;
  selectedQuote: string;
  selectedMediaEl: HTMLElement | null;
  setSelectedMediaEl: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  onStartCropMedia?: (el: HTMLElement) => void;
  manualEditorRef: React.MutableRefObject<HTMLDivElement | null>;
  setActiveSectionId: React.Dispatch<React.SetStateAction<string>>;
  setSyncToken: React.Dispatch<React.SetStateAction<number>>;
  setTemplatePanelOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setShowRulers: React.Dispatch<React.SetStateAction<boolean>>;
  activeAccentHex: string;
  nextTablePrefix: string;
  nextFigurePrefix: string;
  nextSequentialTablePrefix: string;
  nextSequentialFigurePrefix: string;
  nextEquationNumber: string;
  mailMergeFieldMapping: MailMergeFieldMapping;
  setMailMergeFieldMapping: React.Dispatch<React.SetStateAction<MailMergeFieldMapping>>;
  modals: ModalManager;
  actions: EditorActions;
  updateMetadata: (patch: Partial<AwanDocument['metadata']>) => void;
  updatePageSetup: (patch: Partial<AwanDocument['pageSetup']>) => void;
  showToast: (msg: string) => void;
}

export const AppModalsHost: React.FC<AppModalsHostProps> = ({
  doc,
  setDoc,
  resetDocHistory,
  activeSection,
  babList,
  pageMap,
  figures,
  tables,
  docStats,
  totalPages,
  storedDocuments,
  openStoredDocument,
  duplicateDocumentById,
  renameDocumentById,
  deleteDocumentById,
  isSaving,
  themeMode,
  themePalette,
  appOptions,
  zoomPercent,
  setZoomPercent,
  selectedQuote,
  selectedMediaEl,
  setSelectedMediaEl,
  onStartCropMedia,
  manualEditorRef,
  setActiveSectionId,
  setSyncToken,
  setTemplatePanelOpen,
  setShowRulers,
  activeAccentHex,
  nextTablePrefix,
  nextFigurePrefix,
  nextSequentialTablePrefix,
  nextSequentialFigurePrefix,
  nextEquationNumber,
  mailMergeFieldMapping,
  setMailMergeFieldMapping,
  modals,
  actions,
  updateMetadata,
  updatePageSetup,
  showToast,
}) => {
  const { locale, t } = useI18n();
  if (typeof document === 'undefined') return null;
  return createPortal(
    <Suspense fallback={null}>
      {modals.addModalOpen && (
        <AddSectionModal
          open={modals.addModalOpen}
          babList={babList}
          defaultParentId={
            activeSection.kind === 'bab'
              ? activeSection.id
              : activeSection.parentId || babList[0]?.id
          }
          onClose={() => modals.setAddModalOpen(false)}
          onConfirm={actions.handleAddSection}
        />
      )}

      {modals.templateModalOpen && (
        <TemplatePickerModal
          open={modals.templateModalOpen}
          currentTemplate={doc.templateKind}
          onClose={() => modals.setTemplateModalOpen(false)}
          onSelectTemplate={actions.handleSwitchTemplate}
        />
      )}

      {modals.pageSetupModalOpen && (
        <PageSetupModal
          open={modals.pageSetupModalOpen}
          pageSetup={doc.pageSetup}
          defaultColumnSep={appOptions.showColumnRule}
          citationStyle={doc.citationStyle}
          onClose={() => modals.setPageSetupModalOpen(false)}
          onSave={(nextSetup, nextStyle) => {
            setDoc((prev) => ({
              ...prev,
              pageSetup: nextSetup,
              citationStyle: nextStyle,
              ...(nextSetup.columnSep !== undefined
                ? {
                    sections: prev.sections.map((s) =>
                      s.pageSetupOverride && (s.pageSetupOverride.columnCount ?? 1) > 1
                        ? {
                            ...s,
                            pageSetupOverride: {
                              ...s.pageSetupOverride,
                              columnSep: nextSetup.columnSep,
                            },
                          }
                        : s
                    ),
                  }
                : {}),
              updatedAt: new Date().toISOString(),
            }));
            if (
              nextSetup.columnSep !== undefined &&
              nextSetup.columnSep !== appOptions.showColumnRule
            ) {
              actions.handleSaveAppOptions({
                ...appOptions,
                showColumnRule: nextSetup.columnSep,
              });
            }
            showToast(
              t('toast.pageSetupDetailUpdated', {
                paper: nextSetup.paperSize,
                orientation: nextSetup.orientation === 'landscape' ? t('status.landscape') : t('status.portrait'),
                columns: nextSetup.columns || 1,
                margins: `${nextSetup.margins.top}-${nextSetup.margins.left}-${nextSetup.margins.bottom}-${nextSetup.margins.right}`,
              })
            );
          }}
        />
      )}

      {modals.tableModalOpen && (
        <InsertTableModal
          open={modals.tableModalOpen}
          suggestedPrefix={nextTablePrefix}
          onClose={() => modals.setTableModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.tableInserted'))}
        />
      )}

      {modals.imageModalOpen && (
        <InsertImageModal
          open={modals.imageModalOpen}
          suggestedPrefix={nextFigurePrefix}
          onClose={() => modals.setImageModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.imageInserted'))}
        />
      )}

      {modals.chartModalState.open && (
        <InsertChartModal
          open={modals.chartModalState.open}
          initialConfig={modals.chartModalState.initialConfig}
          suggestedPrefix={nextFigurePrefix}
          accentHex={activeAccentHex}
          onClose={() => modals.setChartModalState({ open: false, initialConfig: null, onApplyEdit: null })}
          onInsert={(html, isEdit) => {
            if (isEdit && modals.chartModalState.onApplyEdit) {
              modals.chartModalState.onApplyEdit(html);
              showToast(t('toast.chartUpdated'));
            } else {
              actions.handleInsertHtmlBlock(html, t('toast.chartInserted'));
            }
          }}
        />
      )}

      {modals.drawingCanvasModalState.open && (
        <DrawingCanvasModal
          open={modals.drawingCanvasModalState.open}
          initialConfig={modals.drawingCanvasModalState.initialConfig}
          onClose={() =>
            modals.setDrawingCanvasModalState({ open: false, initialConfig: null, onApplyEdit: null })
          }
          onInsert={(html, isEdit) => {
            if (isEdit && modals.drawingCanvasModalState.onApplyEdit) {
              modals.drawingCanvasModalState.onApplyEdit(html);
              showToast(t('toast.canvasUpdated'));
            } else {
              actions.handleInsertHtmlBlock(html, t('toast.canvasInserted'));
            }
          }}
        />
      )}

      {modals.freeformModalOpen && (
        <FreeformScribbleModal
          open={modals.freeformModalOpen}
          onClose={() => modals.setFreeformModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.freeformInserted'))}
        />
      )}

      {modals.smartArtModalState.open && (
        <SmartArtModal
          open={modals.smartArtModalState.open}
          initialConfig={modals.smartArtModalState.initialConfig}
          suggestedPrefix={nextFigurePrefix}
          onClose={() =>
            modals.setSmartArtModalState({ open: false, initialConfig: null, onApplyEdit: null })
          }
          onInsert={(html, isEdit) => {
            if (isEdit && modals.smartArtModalState.onApplyEdit) {
              modals.smartArtModalState.onApplyEdit(html);
              showToast(t('toast.smartArtUpdated'));
            } else {
              actions.handleInsertHtmlBlock(html, t('toast.smartArtInserted'));
            }
          }}
        />
      )}

      {modals.vectorIconModalOpen && (
        <VectorIconModal
          open={modals.vectorIconModalOpen}
          accentHex={activeAccentHex}
          onClose={() => modals.setVectorIconModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.vectorIconInserted'))}
        />
      )}

      {modals.onlineVideoModalOpen && (
        <OnlineVideoModal
          open={modals.onlineVideoModalOpen}
          onClose={() => modals.setOnlineVideoModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.onlineVideoInserted'))}
        />
      )}

      {modals.signatureLineModalOpen && (
        <SignatureLineModal
          open={modals.signatureLineModalOpen}
          defaultCity={doc.metadata.city || 'Yogyakarta'}
          onClose={() => modals.setSignatureLineModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.signatureLineInserted'))}
        />
      )}

      {modals.eSignatureModalOpen && (
        <ESignatureModal
          open={modals.eSignatureModalOpen}
          onClose={() => modals.setESignatureModalOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.eSignatureInserted'))}
        />
      )}

      {modals.crossRefModalOpen && (
        <CrossReferenceModal
          open={modals.crossRefModalOpen}
          sections={doc.sections}
          figures={figures}
          tables={tables}
          onClose={() => modals.setCrossRefModalOpen(false)}
          onInsertReference={actions.handleInsertCrossReference}
        />
      )}

      {modals.bookmarkModalOpen && (
        <InsertBookmarkModal
          open={modals.bookmarkModalOpen}
          existingBookmarks={actions.existingBookmarks}
          onClose={() => modals.setBookmarkModalOpen(false)}
          onInsertBookmark={actions.handleInsertBookmark}
          onJumpToBookmark={actions.handleJumpToBookmark}
          onDeleteBookmark={actions.handleDeleteBookmark}
        />
      )}

      {modals.captionModalOpen && (
        <InsertCaptionModal
          open={modals.captionModalOpen}
          nextFigurePrefix={nextFigurePrefix}
          nextTablePrefix={nextTablePrefix}
          nextSequentialFigurePrefix={nextSequentialFigurePrefix}
          nextSequentialTablePrefix={nextSequentialTablePrefix}
          nextEquationNumber={nextEquationNumber}
          onClose={() => modals.setCaptionModalOpen(false)}
          onInsertCaption={actions.handleInsertCaption}
        />
      )}

      {modals.mailMergeModalOpen && (
        <MailMergeModal
          open={modals.mailMergeModalOpen}
          recipients={actions.mailMergeRecipients}
          onClose={() => modals.setMailMergeModalOpen(false)}
          onSaveRecipients={actions.handleSaveMailMergeRecipients}
          onInsertField={actions.handleInsertMailMergeField}
        />
      )}

      {modals.spellCheckModalOpen && (
        <SpellCheckModal
          open={modals.spellCheckModalOpen}
          sectionTitle={activeSection.title}
          issues={actions.puebiIssues}
          onClose={() => modals.setSpellCheckModalOpen(false)}
          onFixOne={actions.handleFixOnePuebiIssue}
          onFixAll={actions.handleFixAllPuebiIssues}
        />
      )}

      {modals.helpCenterModal.open && (
        <HelpCenterModal
          open={modals.helpCenterModal.open}
          view={modals.helpCenterModal.view}
          onChangeView={(view) => modals.setHelpCenterModal({ open: true, view })}
          onClose={() => modals.setHelpCenterModal((prev) => ({ ...prev, open: false }))}
          onOpenReleaseNotes={() => modals.setBetaReleaseModalOpen(true)}
          onJumpToFeature={(feature) => {
            if (feature === 'metadata') setTemplatePanelOpen(true);
            else if (feature === 'rulers') {
              setShowRulers(true);
              showToast(t('toast.rulersShown'));
            } else if (feature === 'backstage') {
              modals.setBackstageState({ open: true, section: 'new' });
            } else if (feature === 'export') {
              actions.handleExportDocx();
            }
          }}
        />
      )}

      {modals.goToModalOpen && (
        <GoToPageModal
          open={modals.goToModalOpen}
          sections={doc.sections}
          pageMap={pageMap}
          activeSectionId={activeSection.id}
          totalPages={totalPages}
          onClose={() => modals.setGoToModalOpen(false)}
          onJumpToSection={actions.handleSelectSection}
        />
      )}

      {modals.hyperlinkModalOpen && (
        <InsertHyperlinkModal
          open={modals.hyperlinkModalOpen}
          initialText={modals.hyperlinkInitialText}
          initialUrl={modals.hyperlinkInitialUrl}
          isMediaTarget={Boolean(modals.hyperlinkTargetMediaEl)}
          bookmarks={actions.existingBookmarks}
          headings={actions.documentHeadingTargets}
          onClose={() => {
            modals.setHyperlinkModalOpen(false);
            modals.setHyperlinkTargetMediaEl(null);
            modals.setHyperlinkInitialUrl('');
          }}
          onInsert={actions.handleInsertHyperlink}
          onRemoveLink={actions.handleRemoveMediaLink}
        />
      )}

      {modals.footnoteModalState.open && (
        <RichFootnoteModal
          open={modals.footnoteModalState.open}
          mode={modals.footnoteModalState.mode}
          footnoteId={modals.footnoteModalState.footnoteId}
          initialHtml={modals.footnoteModalState.initialHtml}
          onClose={() => modals.setFootnoteModalState((prev) => ({ ...prev, open: false }))}
          onSave={actions.handleSaveFootnote}
          onDelete={actions.handleDeleteFootnote}
        />
      )}

      {modals.equationModalOpen && (
        <InsertEquationModal
          open={modals.equationModalOpen}
          equationNumber={nextEquationNumber}
          onClose={() => modals.setEquationModalOpen(false)}
          onInsert={(html) =>
            actions.handleInsertHtmlBlock(html, t('toast.equationInserted', { num: nextEquationNumber }))
          }
        />
      )}

      {modals.citationModalOpen && (
        <InsertCitationModal
          open={modals.citationModalOpen}
          bibliography={doc.bibliography}
          citationStyle={doc.citationStyle}
          onChangeStyle={(style) =>
            setDoc((prev) => ({
              ...prev,
              citationStyle: style,
              updatedAt: new Date().toISOString(),
            }))
          }
          onClose={() => modals.setCitationModalOpen(false)}
          onInsertExisting={(_item, inlineText) => actions.handleInsertInlineCitation(inlineText)}
          onCreateAndInsert={actions.handleCreateAndInsertCitation}
        />
      )}

      {modals.formatPicturePanelOpen && (
        <FormatPictureSidebar
          open={modals.formatPicturePanelOpen}
          targetEl={selectedMediaEl}
          initialTab={modals.formatPictureTab}
          onClose={() => modals.setFormatPicturePanelOpen(false)}
          onStartCrop={onStartCropMedia}
          onCommit={() => {
            if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          }}
        />
      )}

      {modals.selectionPaneOpen && (
        <SelectionPanePanel
          open={modals.selectionPaneOpen}
          editorEl={manualEditorRef.current}
          onClose={() => modals.setSelectionPaneOpen(false)}
          onSelectMedia={(el) => {
            setSelectedMediaEl(el);
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
          onCommit={() => {
            if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
          }}
        />
      )}

      {modals.fontModalOpen && (
        <FontDetailModal
          open={modals.fontModalOpen}
          initialFont={doc.pageSetup.defaultFontFamily}
          initialSizePt={doc.pageSetup.defaultFontSizePt}
          onClose={() => modals.setFontModalOpen(false)}
          onApply={actions.handleApplyFontDetail}
        />
      )}

      {modals.paragraphModalOpen && (
        <ParagraphDetailModal
          open={modals.paragraphModalOpen}
          pageSetup={doc.pageSetup}
          onClose={() => modals.setParagraphModalOpen(false)}
          onApply={actions.handleApplyParagraphDetail}
        />
      )}

      {modals.editPictureModalOpen && (
        <EditPictureModal
          open={modals.editPictureModalOpen}
          targetEl={selectedMediaEl}
          onClose={() => modals.setEditPictureModalOpen(false)}
          onCommit={() => {
            if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
            showToast(t('toast.picCorrectionsApplied'));
          }}
        />
      )}

      {modals.sizePositionModalOpen && (
        <SizePositionModal
          open={modals.sizePositionModalOpen}
          targetEl={selectedMediaEl}
          onClose={() => modals.setSizePositionModalOpen(false)}
          onCommit={() => {
            if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
            showToast(t('toast.picSizeUpdated'));
          }}
        />
      )}

      {modals.altTextModalOpen && (
        <AltTextModal
          open={modals.altTextModalOpen}
          targetEl={selectedMediaEl}
          onClose={() => modals.setAltTextModalOpen(false)}
          onCommit={() => {
            if (manualEditorRef.current) actions.commitFocusedEditorHtml(manualEditorRef.current.innerHTML);
            showToast(t('toast.altTextSaved'));
          }}
        />
      )}

      {modals.translateModalState.open && (
        <TranslateModal
          open={modals.translateModalState.open}
          initialText={modals.translateModalState.text}
          onClose={() => modals.setTranslateModalState({ open: false, text: '' })}
          onInsertTranslated={(tr) =>
            actions.handleInsertHtmlBlock(`<span>${escapeHtml(tr)}</span>`, t('toast.translationInserted'))
          }
        />
      )}

      {modals.thesaurusModalState.open && (
        <ThesaurusModal
          open={modals.thesaurusModalState.open}
          initialWord={modals.thesaurusModalState.word}
          onClose={() => modals.setThesaurusModalState({ open: false, word: '' })}
          onInsertWord={actions.handleReplaceWordWithSynonym}
        />
      )}

      {modals.academicToolsOpen && (
        <AcademicToolsModal
          open={modals.academicToolsOpen}
          doc={doc}
          onClose={() => modals.setAcademicToolsOpen(false)}
          onApplyStandard4433={() => {
            updatePageSetup({
              margins: { top: 4, left: 4, bottom: 3, right: 3 },
              defaultFontFamily: 'Times New Roman',
              defaultFontSizePt: 12,
              defaultLineSpacing: 1.5,
            });
            showToast(t('toast.standard4433Applied'));
          }}
          onInsertHtml={(html) => actions.handleInsertHtmlBlock(html, t('toast.academicContentInserted'))}
        />
      )}

      {modals.isometricAssetsOpen && (
        <IsometricAssetsModal
          open={modals.isometricAssetsOpen}
          onClose={() => modals.setIsometricAssetsOpen(false)}
          onInsert={(html) => actions.handleInsertHtmlBlock(html, t('toast.isometricInserted'))}
        />
      )}

      {modals.manageSourcesOpen && (
        <ManageSourcesModal
          open={modals.manageSourcesOpen}
          bibliography={doc.bibliography}
          onClose={() => modals.setManageSourcesOpen(false)}
          onSave={(items) => {
            setDoc((prev) => ({ ...prev, bibliography: items, updatedAt: new Date().toISOString() }));
            showToast(t('toast.sourcesSaved', { count: items.length }));
          }}
        />
      )}

      {modals.indexGlossaryOpen && (
        <IndexGlossaryModal
          open={modals.indexGlossaryOpen}
          indexEntries={doc.indexEntries || []}
          glossaryEntries={doc.glossaryEntries || []}
          selectedText={selectedQuote}
          onClose={() => modals.setIndexGlossaryOpen(false)}
          onAddIndexEntry={(term) => {
            setDoc((prev) => ({
              ...prev,
              indexEntries: Array.from(new Set([...(prev.indexEntries || []), term])).sort(),
            }));
            showToast(t('toast.indexTermAdded', { term }));
          }}
          onInsertIndexTable={() => {
            const sorted = [...(doc.indexEntries || [])].sort((a, b) => a.localeCompare(b, locale));
            const html =
              sorted.length === 0
                ? '<p class="no-indent"><em>Belum ada entri indeks. Gunakan Mark Entry terlebih dahulu.</em></p>'
                : `<h2>INDEKS ISTILAH</h2><p class="no-indent">${sorted.map((item) => escapeHtml(item)).join(' · ')}</p><p><br/></p>`;
            actions.handleInsertHtmlBlock(html, t('toast.indexTableInserted'));
          }}
          onSaveGlossary={(entries) => {
            setDoc((prev) => ({ ...prev, glossaryEntries: entries }));
            showToast(t('toast.glossarySaved'));
          }}
          onInsertGlossaryTable={(entries) => {
            const rows = entries
              .map((e) => `<tr><td><strong>${escapeHtml(e.term)}</strong></td><td>${escapeHtml(e.definition)}</td></tr>`)
              .join('');
            actions.handleInsertHtmlBlock(
              `<h2>GLOSARIUM</h2><table class="academic-table"><thead><tr><th>Istilah</th><th>Definisi</th></tr></thead><tbody>${rows || '<tr><td>Istilah</td><td>Definisi</td></tr>'}</tbody></table><p><br/></p>`,
              t('toast.glossaryTableInserted')
            );
          }}
        />
      )}

      {modals.envelopeLabelModal.open && (
        <EnvelopesLabelsModal
          open={modals.envelopeLabelModal.open}
          mode={modals.envelopeLabelModal.mode}
          onClose={() => modals.setEnvelopeLabelModal((prev) => ({ ...prev, open: false }))}
          onInsertHtml={(html) => actions.handleInsertHtmlBlock(html, t('toast.mailMergeTemplateInserted'))}
        />
      )}

      {modals.immersiveReaderOpen && (
        <ImmersiveReaderOverlay
          open={modals.immersiveReaderOpen}
          title={activeSection.title}
          plainText={stripHtml(activeSection.contentHtml)}
          speechStatus={actions.speechStatus}
          onToggleReadAloud={actions.handleToggleReadAloud}
          onStopReadAloud={actions.handleStopReadAloud}
          onClose={() => modals.setImmersiveReaderOpen(false)}
        />
      )}

      {modals.macrosModalOpen && (
        <MacrosModal
          open={modals.macrosModalOpen}
          onClose={() => modals.setMacrosModalOpen(false)}
          onRunMacro={actions.handleRunMacro}
        />
      )}

      {modals.docPropertiesOpen && (
        <DocumentPropertiesModal
          open={modals.docPropertiesOpen}
          metadata={doc.metadata}
          onClose={() => modals.setDocPropertiesOpen(false)}
          onSave={(patch) => {
            updateMetadata(patch);
            showToast(t('toast.docPropsUpdated'));
          }}
        />
      )}

      {modals.zoomModalOpen && (
        <ZoomCustomModal
          open={modals.zoomModalOpen}
          currentZoom={zoomPercent}
          onClose={() => modals.setZoomModalOpen(false)}
          onApplyZoom={(pct) => {
            setZoomPercent(pct);
            showToast(t('toast.zoomSet', { pct }));
          }}
        />
      )}

      {modals.pageBordersModalOpen && (
        <PageBordersModal
          open={modals.pageBordersModalOpen}
          currentBorder={doc.pageSetup.pageBorder}
          currentConfig={doc.pageSetup.pageBorderConfig}
          defaultColorHex={activeAccentHex}
          onClose={() => modals.setPageBordersModalOpen(false)}
          onApply={(border, config) => {
            updatePageSetup({ pageBorder: border, pageBorderConfig: config });
            showToast(
              border === 'none'
                ? t('toast.pageBorderRemoved')
                : t('toast.pageBorderApplied', { type: config.boxType })
            );
          }}
        />
      )}

      {modals.bibTexImportOpen && (
        <BibTexImportModal
          open={modals.bibTexImportOpen}
          onClose={() => modals.setBibTexImportOpen(false)}
          onImportItems={(items) => {
            const added: BibliographyItem[] = items.map((it, i) => ({
              ...it,
              id: `bib-imp-${Date.now()}-${i}`,
            }));
            setDoc((prev) => ({
              ...prev,
              bibliography: [...prev.bibliography, ...added],
              updatedAt: new Date().toISOString(),
            }));
            showToast(t('toast.bibTexImported', { count: added.length }));
          }}
        />
      )}

      {modals.toaModalState.open && (
        <TableOfAuthoritiesModal
          open={modals.toaModalState.open}
          initialText={modals.toaModalState.initialText}
          activeSectionId={activeSection.id}
          citations={doc.authorityCitations || []}
          onClose={() => modals.setToaModalState({ open: false, initialText: '' })}
          onAddCitation={actions.handleAddAuthorityCitation}
          onRemoveCitation={actions.handleRemoveAuthorityCitation}
          onInsertTableOfAuthorities={actions.handleInsertTableOfAuthorities}
        />
      )}

      {modals.matchFieldsModalOpen && (
        <MatchFieldsModal
          open={modals.matchFieldsModalOpen}
          mapping={mailMergeFieldMapping}
          onClose={() => modals.setMatchFieldsModalOpen(false)}
          onSave={(next) => {
            setMailMergeFieldMapping(next);
            showToast(t('toast.matchFieldsSaved'));
          }}
        />
      )}

      {modals.findRecipientModalOpen && (
        <FindRecipientModal
          open={modals.findRecipientModalOpen}
          recipients={actions.mailMergeRecipients}
          onClose={() => modals.setFindRecipientModalOpen(false)}
          onSelectIndex={(idx) => {
            actions.setMailMergeIndex(idx);
            actions.setMailMergePreview(true);
            showToast(
              t('toast.jumpedRecipient', {
                index: idx + 1,
                name: actions.mailMergeRecipients[idx]?.nama || '',
              })
            );
          }}
        />
      )}

      {modals.accessibilityModalOpen && (
        <AccessibilityCheckModal
          open={modals.accessibilityModalOpen}
          doc={doc}
          onClose={() => modals.setAccessibilityModalOpen(false)}
          onJumpToSection={actions.handleSelectSection}
          onAutoFixIssue={actions.handleAutoFixAccessibilityIssue}
        />
      )}

      {modals.compareModalOpen && (
        <CompareDocumentsModal
          open={modals.compareModalOpen}
          activeDoc={doc}
          storedDocuments={storedDocuments}
          onLoadStoredDocument={loadDocumentFromIndexedDB}
          onClose={() => modals.setCompareModalOpen(false)}
        />
      )}

      {modals.protectModalOpen && (
        <ProtectDocumentModal
          open={modals.protectModalOpen}
          isLocked={Boolean(doc.restrictEditing)}
          existingPinHash={doc.protectPinHash}
          onClose={() => modals.setProtectModalOpen(false)}
          onLock={(pinHash) => {
            setDoc((prev) => ({
              ...prev,
              restrictEditing: true,
              protectPinHash: pinHash,
              updatedAt: new Date().toISOString(),
            }));
            showToast(pinHash ? t('toast.docLockedPin') : t('toast.docLocked'));
          }}
          onUnlock={() => {
            setDoc((prev) => ({
              ...prev,
              restrictEditing: false,
              protectPinHash: undefined,
              updatedAt: new Date().toISOString(),
            }));
            showToast(t('toast.docUnlocked'));
          }}
        />
      )}

      {modals.backstageState.open && (
        <FileBackstageView
          open={modals.backstageState.open}
          initialSection={modals.backstageState.section}
          doc={doc}
          docStats={docStats}
          totalPages={totalPages}
          storedDocuments={storedDocuments}
          isSaving={isSaving}
          isExporting={actions.isExporting}
          isImporting={actions.isImporting}
          themeMode={themeMode}
          themePalette={themePalette}
          options={appOptions}
          onClose={() => modals.setBackstageState((prev) => ({ ...prev, open: false }))}
          onOpenOptions={() => modals.setOptionsModalOpen(true)}
          onSelectGalleryTemplate={actions.handleSelectGalleryTemplate}
          onOpenStoredDocument={async (id) => {
            const opened = await openStoredDocument(id);
            if (opened) {
              setSyncToken((n) => n + 1);
              showToast(t('toast.docOpened', { title: opened.metadata.projectTitle }));
            }
          }}
          onDeleteStoredDocument={async (id) => {
            await deleteDocumentById(id);
            setSyncToken((n) => n + 1);
            showToast(t('toast.docDeletedLocal'));
          }}
          onDuplicateDocument={async (id) => {
            const copy = await duplicateDocumentById(id);
            if (copy) showToast(t('toast.docDuplicated', { title: copy.metadata.projectTitle }));
          }}
          onSaveAsNewCopy={async (newTitle) => {
            const clean = newTitle.trim() || `${doc.metadata.projectTitle} (Copy)`;
            const cloned: AwanDocument = {
              ...structuredClone(doc),
              id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              updatedAt: new Date().toISOString(),
              metadata: {
                ...doc.metadata,
                projectTitle: clean,
              },
            };
            await saveDocumentToIndexedDB(cloned);
            resetDocHistory(cloned);
            setActiveSectionId(cloned.sections[0]?.id || '');
            setSyncToken((n) => n + 1);
            const hhmm = new Date().toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit',
            });
            showToast(t('toast.docCopySavedAt', { title: clean, time: hhmm }));
          }}
          onRenameDocument={async (id, newTitle) => {
            const updated = await renameDocumentById(id, newTitle);
            if (updated) showToast(t('toast.docRenamed', { title: newTitle }));
          }}
          onSaveNow={async () => {
            await saveDocumentToIndexedDB(doc);
            const hhmm = new Date().toLocaleTimeString(locale, {
              hour: '2-digit',
              minute: '2-digit',
            });
            showToast(t('toast.changesSavedAt', { time: hhmm }));
          }}
          onImportDroppedFile={actions.handleImportDroppedFile}
          onTriggerImportDialog={actions.handleTriggerImportFile}
          onUpdateMetadata={updateMetadata}
          onExportDocx={actions.handleExportDocx}
          onPrintPdf={actions.handlePrintPdf}
          onExportHtml={actions.handleExportHtmlFile}
          onExportPlainTextFile={actions.handleExportPlainTextFile}
          onExportMarkdown={actions.handleExportMarkdown}
          onSaveProjectJson={actions.handleSaveProjectJson}
          onCopyShareSummary={actions.handleCopyShareSummary}
          onOpenProtectModal={() => modals.setProtectModalOpen(true)}
          onOpenAccessibilityCheck={() => modals.setAccessibilityModalOpen(true)}
          onOpenReleaseNotes={() => modals.setBetaReleaseModalOpen(true)}
          onCloseDocumentToBlank={(stayInBackstage) => {
            const fresh = createDocumentFromGalleryTemplate('kosong', appOptions.userName);
            resetDocHistory(fresh);
            setActiveSectionId(fresh.sections[0]?.id || '');
            setSyncToken((n) => n + 1);
            if (!stayInBackstage) {
              modals.setBackstageState({ open: false, section: 'home' });
            }
            showToast(t('toast.docClosedBlank'));
          }}
        />
      )}

      {modals.optionsModalOpen && (
        <AwanDocsOptionsModal
          open={modals.optionsModalOpen}
          options={appOptions}
          onClose={() => modals.setOptionsModalOpen(false)}
          onSaveOptions={actions.handleSaveAppOptions}
          onClearCache={actions.handleClearAppCache}
          onClearAllLocalData={actions.handleClearAllLocalData}
        />
      )}

      {modals.betaReleaseModalOpen && (
        <BetaReleaseModal
          open={modals.betaReleaseModalOpen}
          onClose={() => modals.setBetaReleaseModalOpen(false)}
        />
      )}
    </Suspense>,
    document.body
  );
};
