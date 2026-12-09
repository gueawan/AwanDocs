import { useState } from 'react';
import type { ChartConfig } from '../components/modals/WordChartModal';
import type { DrawingCanvasConfig } from '../components/modals/WordShapesCatalog';
import type { SmartArtConfig } from '../components/modals/WordSmartArtModal';
import type { BackstageSection } from '../components/modals/FileBackstageView';
import type { HelpCenterView } from '../components/modals/HelpCenterModals';
import { loadAppOptions } from '../utils/appOptions';

export interface EditableInsertModalState<TConfig> {
  open: boolean;
  initialConfig: TConfig | null;
  onApplyEdit: ((newHtml: string) => void) | null;
}

export function useModalManager() {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [pageSetupModalOpen, setPageSetupModalOpen] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [hyperlinkModalOpen, setHyperlinkModalOpen] = useState(false);
  const [hyperlinkInitialText, setHyperlinkInitialText] = useState('');
  const [hyperlinkInitialUrl, setHyperlinkInitialUrl] = useState('');
  const [hyperlinkTargetMediaEl, setHyperlinkTargetMediaEl] = useState<HTMLElement | null>(null);
  const [captionTargetMediaEl, setCaptionTargetMediaEl] = useState<HTMLElement | null>(null);
  const [equationModalOpen, setEquationModalOpen] = useState(false);
  const [citationModalOpen, setCitationModalOpen] = useState(false);

  const [chartModalState, setChartModalState] = useState<EditableInsertModalState<ChartConfig>>({
    open: false,
    initialConfig: null,
    onApplyEdit: null,
  });
  const [drawingCanvasModalState, setDrawingCanvasModalState] =
    useState<EditableInsertModalState<DrawingCanvasConfig>>({
      open: false,
      initialConfig: null,
      onApplyEdit: null,
    });
  const [freeformModalOpen, setFreeformModalOpen] = useState(false);
  const [smartArtModalState, setSmartArtModalState] =
    useState<EditableInsertModalState<SmartArtConfig>>({
      open: false,
      initialConfig: null,
      onApplyEdit: null,
    });

  const [vectorIconModalOpen, setVectorIconModalOpen] = useState(false);
  const [onlineVideoModalOpen, setOnlineVideoModalOpen] = useState(false);
  const [signatureLineModalOpen, setSignatureLineModalOpen] = useState(false);
  const [eSignatureModalOpen, setESignatureModalOpen] = useState(false);
  const [crossRefModalOpen, setCrossRefModalOpen] = useState(false);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [captionModalOpen, setCaptionModalOpen] = useState(false);
  const [mailMergeModalOpen, setMailMergeModalOpen] = useState(false);
  const [spellCheckModalOpen, setSpellCheckModalOpen] = useState(false);

  // Help Center & Go To (Ctrl+G)
  const [helpCenterModal, setHelpCenterModal] = useState<{
    open: boolean;
    view: HelpCenterView;
  }>({ open: false, view: 'shortcuts' });
  const [betaReleaseModalOpen, setBetaReleaseModalOpen] = useState(false);
  const [goToModalOpen, setGoToModalOpen] = useState(false);

  // MS Word Desktop 1:1 Modals & Docked Panels
  const [fontModalOpen, setFontModalOpen] = useState(false);
  const [paragraphModalOpen, setParagraphModalOpen] = useState(false);
  const [editPictureModalOpen, setEditPictureModalOpen] = useState(false);
  const [sizePositionModalOpen, setSizePositionModalOpen] = useState(false);
  const [altTextModalOpen, setAltTextModalOpen] = useState(false);
  const [formatPicturePanelOpen, setFormatPicturePanelOpen] = useState(false);
  const [formatPictureTab, setFormatPictureTab] = useState<'border' | 'effects' | 'size' | 'corrections'>('border');
  const [selectionPaneOpen, setSelectionPaneOpen] = useState(false);
  const [translateModalState, setTranslateModalState] = useState<{ open: boolean; text: string }>({
    open: false,
    text: '',
  });
  const [thesaurusModalState, setThesaurusModalState] = useState<{ open: boolean; word: string }>({
    open: false,
    word: '',
  });
  const [academicToolsOpen, setAcademicToolsOpen] = useState(false);
  const [isometricAssetsOpen, setIsometricAssetsOpen] = useState(false);
  const [manageSourcesOpen, setManageSourcesOpen] = useState(false);
  const [indexGlossaryOpen, setIndexGlossaryOpen] = useState(false);
  const [envelopeLabelModal, setEnvelopeLabelModal] = useState<{
    open: boolean;
    mode: 'envelope' | 'label' | 'rules';
  }>({ open: false, mode: 'envelope' });
  const [immersiveReaderOpen, setImmersiveReaderOpen] = useState(false);
  const [macrosModalOpen, setMacrosModalOpen] = useState(false);
  const [docPropertiesOpen, setDocPropertiesOpen] = useState(false);
  const [zoomModalOpen, setZoomModalOpen] = useState(false);

  // 5-Tab 1:1 Desktop Parity Modals
  const [pageBordersModalOpen, setPageBordersModalOpen] = useState(false);
  const [bibTexImportOpen, setBibTexImportOpen] = useState(false);
  const [toaModalState, setToaModalState] = useState<{ open: boolean; initialText: string }>({
    open: false,
    initialText: '',
  });
  const [matchFieldsModalOpen, setMatchFieldsModalOpen] = useState(false);
  const [findRecipientModalOpen, setFindRecipientModalOpen] = useState(false);
  const [accessibilityModalOpen, setAccessibilityModalOpen] = useState(false);
  const [reviewingPaneOpen, setReviewingPaneOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [protectModalOpen, setProtectModalOpen] = useState(false);

  // File Backstage View & AwanDocs Options
  const [backstageState, setBackstageState] = useState<{ open: boolean; section: BackstageSection }>(
    () => {
      const initial = loadAppOptions();
      return { open: Boolean(initial.showStartScreenOnOpen), section: 'home' };
    }
  );
  const [optionsModalOpen, setOptionsModalOpen] = useState(false);
  const [footnoteModalState, setFootnoteModalState] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    footnoteId: string;
    initialHtml: string;
  }>({
    open: false,
    mode: 'create',
    footnoteId: '1',
    initialHtml: '',
  });

  return {
    addModalOpen,
    setAddModalOpen,
    templateModalOpen,
    setTemplateModalOpen,
    pageSetupModalOpen,
    setPageSetupModalOpen,
    tableModalOpen,
    setTableModalOpen,
    imageModalOpen,
    setImageModalOpen,
    hyperlinkModalOpen,
    setHyperlinkModalOpen,
    hyperlinkInitialText,
    setHyperlinkInitialText,
    hyperlinkInitialUrl,
    setHyperlinkInitialUrl,
    hyperlinkTargetMediaEl,
    setHyperlinkTargetMediaEl,
    captionTargetMediaEl,
    setCaptionTargetMediaEl,
    equationModalOpen,
    setEquationModalOpen,
    citationModalOpen,
    setCitationModalOpen,
    chartModalState,
    setChartModalState,
    drawingCanvasModalState,
    setDrawingCanvasModalState,
    freeformModalOpen,
    setFreeformModalOpen,
    smartArtModalState,
    setSmartArtModalState,
    vectorIconModalOpen,
    setVectorIconModalOpen,
    onlineVideoModalOpen,
    setOnlineVideoModalOpen,
    signatureLineModalOpen,
    setSignatureLineModalOpen,
    eSignatureModalOpen,
    setESignatureModalOpen,
    crossRefModalOpen,
    setCrossRefModalOpen,
    bookmarkModalOpen,
    setBookmarkModalOpen,
    captionModalOpen,
    setCaptionModalOpen,
    mailMergeModalOpen,
    setMailMergeModalOpen,
    spellCheckModalOpen,
    setSpellCheckModalOpen,
    helpCenterModal,
    setHelpCenterModal,
    betaReleaseModalOpen,
    setBetaReleaseModalOpen,
    goToModalOpen,
    setGoToModalOpen,
    fontModalOpen,
    setFontModalOpen,
    paragraphModalOpen,
    setParagraphModalOpen,
    editPictureModalOpen,
    setEditPictureModalOpen,
    sizePositionModalOpen,
    setSizePositionModalOpen,
    altTextModalOpen,
    setAltTextModalOpen,
    formatPicturePanelOpen,
    setFormatPicturePanelOpen,
    formatPictureTab,
    setFormatPictureTab,
    selectionPaneOpen,
    setSelectionPaneOpen,
    translateModalState,
    setTranslateModalState,
    thesaurusModalState,
    setThesaurusModalState,
    academicToolsOpen,
    setAcademicToolsOpen,
    isometricAssetsOpen,
    setIsometricAssetsOpen,
    manageSourcesOpen,
    setManageSourcesOpen,
    indexGlossaryOpen,
    setIndexGlossaryOpen,
    envelopeLabelModal,
    setEnvelopeLabelModal,
    immersiveReaderOpen,
    setImmersiveReaderOpen,
    macrosModalOpen,
    setMacrosModalOpen,
    docPropertiesOpen,
    setDocPropertiesOpen,
    zoomModalOpen,
    setZoomModalOpen,
    pageBordersModalOpen,
    setPageBordersModalOpen,
    bibTexImportOpen,
    setBibTexImportOpen,
    toaModalState,
    setToaModalState,
    matchFieldsModalOpen,
    setMatchFieldsModalOpen,
    findRecipientModalOpen,
    setFindRecipientModalOpen,
    accessibilityModalOpen,
    setAccessibilityModalOpen,
    reviewingPaneOpen,
    setReviewingPaneOpen,
    compareModalOpen,
    setCompareModalOpen,
    protectModalOpen,
    setProtectModalOpen,
    backstageState,
    setBackstageState,
    optionsModalOpen,
    setOptionsModalOpen,
    footnoteModalState,
    setFootnoteModalState,
  };
}

export type ModalManager = ReturnType<typeof useModalManager>;
