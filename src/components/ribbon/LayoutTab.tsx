import React from 'react';
import {
  AlignHorizontalJustifyCenter,
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  Columns2,
  FileSpreadsheet,
  Group,
  Hash,
  Layers,
  LayoutGrid,
  MoveHorizontal,
  RectangleHorizontal,
  RectangleVertical,
  RotateCw,
  Ruler,
  SeparatorHorizontal,
  SlidersHorizontal,
  WrapText,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import {
  BigBtn,
  clampNum,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  StackBtn,
} from './RibbonControls';

export const LayoutTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t } = useI18n();
  const {
    pageSetup,
    onUpdatePageSetup,
    onOpenPageSetupModal,
    onOpenParagraphModal,
    onArrangeMedia,
    selectionPaneOpen,
    onToggleSelectionPane,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title={t('ribbon.layout.marginsTitle')}
          active={openPopover === 'margins'}
          onClick={(e) => togglePopover('margins', e.currentTarget)}
        >
          <Ruler className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.margins')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.layout.orientationTitle')}
          active={openPopover === 'pageOrientation'}
          onClick={(e) => togglePopover('pageOrientation', e.currentTarget)}
        >
          {pageSetup.orientation === 'landscape' ? (
            <RectangleHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          ) : (
            <RectangleVertical className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          )}
          <span>{t('ribbon.layout.orientation')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.layout.sizeTitle')}
          active={openPopover === 'pageSize'}
          onClick={(e) => togglePopover('pageSize', e.currentTarget)}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{pageSetup.paperSize}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.layout.columnsTitle')}
          active={openPopover === 'pageColumns'}
          onClick={(e) => togglePopover('pageColumns', e.currentTarget)}
        >
          <Columns2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.columns')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.layout.breaksTitle')}
          active={openPopover === 'breaks'}
          onClick={(e) => togglePopover('breaks', e.currentTarget)}
        >
          <SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.breaksShort')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn
          title={t('ribbon.layout.wrapTitle')}
          active={openPopover === 'objWrap'}
          onClick={(e) => togglePopover('objWrap', e.currentTarget)}
        >
          <WrapText className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.wrapShort')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.layout.selectionPaneTitle')}
          active={Boolean(selectionPaneOpen)}
          onClick={() => onToggleSelectionPane?.()}
        >
          <Layers className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.selectionPaneShort')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.layout.setupTitle')} onClick={onOpenPageSetupModal}>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.layout.setup')}</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup
        label={t('ribbon.group.pageSetup')}
        onDialogLaunch={onOpenPageSetupModal}
        dialogLaunchTitle={t('ribbon.layout.pageSetupDialog')}
      >
        <BigBtn
          title={t('ribbon.layout.marginsTitle')}
          label={t('ribbon.layout.margins')}
          hasChevron
          active={openPopover === 'margins'}
          icon={<Ruler className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('margins', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.layout.orientationTitle')}
          label={t('ribbon.layout.orientation')}
          hasChevron
          active={openPopover === 'pageOrientation'}
          icon={
            pageSetup.orientation === 'landscape' ? (
              <RectangleHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />
            ) : (
              <RectangleVertical className="w-5 h-5 text-[var(--m3-primary)]" />
            )
          }
          onClick={(e) => togglePopover('pageOrientation', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.layout.sizeTitle')}
          label={t('ribbon.layout.size')}
          hasChevron
          active={openPopover === 'pageSize'}
          icon={<FileSpreadsheet className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageSize', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.layout.columnsTitle')}
          label={t('ribbon.layout.columns')}
          hasChevron
          active={openPopover === 'pageColumns'}
          icon={<Columns2 className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageColumns', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.layout.breaksTitle')}
            label={t('ribbon.layout.breaks')}
            hasChevron
            active={openPopover === 'breaks'}
            icon={<SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('breaks', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.layout.lineNumbersTitle')}
            label={t('ribbon.layout.lineNumbers')}
            hasChevron
            active={Boolean(pageSetup.showLineNumbers) || openPopover === 'lineNumbers'}
            icon={<Hash className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('lineNumbers', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.layout.hyphenationTitle')}
            label={t('ribbon.layout.hyphenation')}
            hasChevron
            active={Boolean(pageSetup.hyphenation) || openPopover === 'hyphenationMenu'}
            icon={<MoveHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('hyphenationMenu', e.currentTarget)}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup
        label={t('ribbon.group.paragraph')}
        onDialogLaunch={() => (onOpenParagraphModal ? onOpenParagraphModal() : onOpenPageSetupModal())}
        dialogLaunchTitle={t('ribbon.layout.paragraphDialog')}
      >
        <div className="flex items-center gap-2.5 text-[11px] font-medium text-[var(--m3-on-surface)]">
          <div className="flex flex-col gap-1">
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">{t('ribbon.layout.indentLeft')}</span>
              <input
                type="number"
                step={0.2}
                min={0}
                max={6}
                aria-label={t('ribbon.layout.indentLeftAria')}
                value={pageSetup.paragraphIndentLeftCm ?? 0}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphIndentLeftCm: clampNum(e.target.value, 0, 6) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">{t('ribbon.layout.indentRight')}</span>
              <input
                type="number"
                step={0.2}
                min={0}
                max={6}
                aria-label={t('ribbon.layout.indentRightAria')}
                value={pageSetup.paragraphIndentRightCm ?? 0}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphIndentRightCm: clampNum(e.target.value, 0, 6) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
          </div>
          <div className="flex flex-col gap-1">
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">{t('ribbon.layout.spaceBefore')}</span>
              <input
                type="number"
                step={2}
                min={0}
                max={36}
                aria-label={t('ribbon.layout.spaceBeforeAria')}
                value={pageSetup.paragraphSpacingBeforePt ?? 0}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphSpacingBeforePt: clampNum(e.target.value, 0, 36) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">{t('ribbon.layout.spaceAfter')}</span>
              <input
                type="number"
                step={2}
                min={0}
                max={36}
                aria-label={t('ribbon.layout.spaceAfterAria')}
                value={pageSetup.paragraphSpacingAfterPt ?? 6}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphSpacingAfterPt: clampNum(e.target.value, 0, 36) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
          </div>
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.arrange')}>
        <BigBtn
          title={t('ribbon.layout.positionTitle')}
          label={t('ribbon.layout.position')}
          hasChevron
          active={openPopover === 'objPosition'}
          icon={<LayoutGrid className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('objPosition', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.layout.wrapTitle')}
          label={t('ribbon.layout.wrap')}
          hasChevron
          active={openPopover === 'objWrap'}
          icon={<WrapText className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('objWrap', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.layout.bringForwardTitle')}
            label={t('ribbon.layout.bringForward')}
            icon={<ArrowUpFromLine className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onArrangeMedia?.('forward')}
          />
          <StackBtn
            title={t('ribbon.layout.sendBackwardTitle')}
            label={t('ribbon.layout.sendBackward')}
            icon={<ArrowDownToLine className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onArrangeMedia?.('backward')}
          />
          <StackBtn
            title={t('ribbon.layout.selectionPaneTitle')}
            label={t('ribbon.layout.selectionPane')}
            active={Boolean(selectionPaneOpen)}
            icon={<Layers className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onToggleSelectionPane?.()}
          />
        </div>
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.layout.alignTitle')}
            label={t('ribbon.layout.align')}
            hasChevron
            active={openPopover === 'objAlign'}
            icon={<AlignHorizontalJustifyCenter className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('objAlign', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.layout.groupTitle')}
            label={t('ribbon.layout.group')}
            hasChevron
            active={openPopover === 'objGroup'}
            icon={<Group className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('objGroup', e.currentTarget)}
          />
          <StackBtn
            title={t('ribbon.layout.rotateTitle')}
            label={t('ribbon.layout.rotate')}
            hasChevron
            active={openPopover === 'objRotate'}
            icon={<RotateCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('objRotate', e.currentTarget)}
          />
        </div>
      </RibbonGroup>
    </>
  );
};
