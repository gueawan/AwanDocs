import React from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FileSpreadsheet,
  Highlighter,
  Link2,
  Mail,
  RefreshCw,
  Search,
  Send,
  Settings,
  Tag,
  UserCheck,
  Users,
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

export const MailingsTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const { t } = useI18n();
  const {
    mailMergeCount,
    mailMergeIndex,
    mailMergePreview,
    highlightMergeFields,
    onOpenMailMergeModal,
    onToggleMailMergePreview,
    onNavigateMailMerge,
    onJumpMailMergeIndex,
    onOpenEnvelopeLabel,
    onInsertAddressBlock,
    onInsertGreetingLine,
    onHighlightMergeFields,
    onCheckMailMergeErrors,
    onOpenMatchFields,
    onUpdateAllLabels,
    onOpenFindRecipient,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title={t('ribbon.mail.startMergeTitle')}
          active={openPopover === 'startMailMerge'}
          onClick={(e) => togglePopover('startMailMerge', e.currentTarget)}
        >
          <Mail className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.mail.startShort')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.mail.editRecipientsTitle')} onClick={onOpenMailMergeModal}>
          <Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.mail.recipientsCount', { count: mailMergeCount })}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.mail.insertFieldTitle')}
          active={openPopover === 'mergeField'}
          onClick={(e) => togglePopover('mergeField', e.currentTarget)}
        >
          <PlusIcon />
          <span>{t('ribbon.mail.fieldShort')}</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title={t('ribbon.mail.previewTitle')} active={mailMergePreview} onClick={onToggleMailMergePreview}>
          <Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.mail.preview')}</span>
        </SimpleBtn>
        <SimpleBtn title={t('ribbon.mail.findRecipientTitle')} onClick={() => onOpenFindRecipient?.()}>
          <Search className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.mail.findShort')}</span>
        </SimpleBtn>
        <SimpleBtn
          title={t('ribbon.mail.finishMergeTitle')}
          active={openPopover === 'finishMerge'}
          onClick={(e) => togglePopover('finishMerge', e.currentTarget)}
        >
          <Send className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{t('ribbon.mail.finishShort')}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label={t('ribbon.group.create')}>
        <BigBtn
          title={t('ribbon.mail.envelopesTitle')}
          label={t('ribbon.mail.envelopes')}
          icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenEnvelopeLabel?.('envelope')}
        />
        <BigBtn
          title={t('ribbon.mail.labelsTitle')}
          label={t('ribbon.mail.labels')}
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenEnvelopeLabel?.('label')}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.startMailMerge')}>
        <BigBtn
          title={t('ribbon.mail.startMergeTitle')}
          label={t('ribbon.mail.startMerge')}
          hasChevron
          active={openPopover === 'startMailMerge'}
          icon={<FileSpreadsheet className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('startMailMerge', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.mail.recipientsTitle')}
          label={t('ribbon.mail.recipients')}
          hasChevron
          active={openPopover === 'selectRecipients'}
          icon={<Users className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('selectRecipients', e.currentTarget)}
        />
        <BigBtn
          title={t('ribbon.mail.editRecipientsTitle')}
          label={t('ribbon.mail.editRecipients', { count: mailMergeCount })}
          icon={<UserCheck className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenMailMergeModal}
        />
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.writeInsertFields')}>
        <BigBtn
          title={t('ribbon.mail.highlightFieldsTitle')}
          label={t('ribbon.mail.highlightFields')}
          active={Boolean(highlightMergeFields)}
          icon={<Highlighter className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onHighlightMergeFields?.()}
        />
        <BigBtn
          title={t('ribbon.mail.insertFieldTitle')}
          label={t('ribbon.mail.insertField')}
          hasChevron
          active={openPopover === 'mergeField'}
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('mergeField', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.mail.addressBlockTitle')}
            label={t('ribbon.mail.addressBlock')}
            icon={<Mail className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onInsertAddressBlock?.()}
          />
          <StackBtn
            title={t('ribbon.mail.greetingLineTitle')}
            label={t('ribbon.mail.greetingLine')}
            icon={<Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onInsertGreetingLine?.()}
          />
          <StackBtn
            title={t('ribbon.mail.rulesTitle')}
            label={t('ribbon.mail.rules')}
            icon={<Settings className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenEnvelopeLabel?.('rules')}
          />
        </div>
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title={t('ribbon.mail.matchFieldsTitle')}
            label={t('ribbon.mail.matchFields')}
            icon={<Link2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenMatchFields?.()}
          />
          <StackBtn
            title={t('ribbon.mail.updateLabelsTitle')}
            label={t('ribbon.mail.updateLabels')}
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onUpdateAllLabels?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.previewResults')}>
        <BigBtn
          title={t('ribbon.mail.previewTitle')}
          label={t('ribbon.mail.preview')}
          active={mailMergePreview}
          icon={<Eye className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleMailMergePreview}
        />
        <div className="flex flex-col gap-[2px] justify-center">
          <div className="flex items-center gap-0.5 h-[22px]">
            <MiniBtn
              title={t('ribbon.mail.firstRecipient')}
              onClick={() => onNavigateMailMerge('first')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronsLeft className="w-3 h-3" />
            </MiniBtn>
            <MiniBtn
              title={t('ribbon.mail.prevRecipient')}
              onClick={() => onNavigateMailMerge('prev')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronLeft className="w-3 h-3" />
            </MiniBtn>
            <input
              type="number"
              min={1}
              max={Math.max(1, mailMergeCount)}
              aria-label={t('ribbon.mail.recipientIndexAria')}
              value={mailMergeCount > 0 ? mailMergeIndex + 1 : 0}
              onChange={(e) => {
                const n = parseInt(e.target.value, 10);
                if (Number.isFinite(n) && n >= 1 && n <= mailMergeCount) {
                  onJumpMailMergeIndex?.(n - 1);
                }
              }}
              className="h-5 w-10 rounded border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] text-center text-[10.5px] font-mono tabular-nums px-0.5"
            />
            <span className="text-[10px] font-mono text-[var(--m3-on-surface-variant)] px-0.5">
              /{mailMergeCount}
            </span>
            <MiniBtn
              title={t('ribbon.mail.nextRecipient')}
              onClick={() => onNavigateMailMerge('next')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronRight className="w-3 h-3" />
            </MiniBtn>
            <MiniBtn
              title={t('ribbon.mail.lastRecipient')}
              onClick={() => onNavigateMailMerge('last')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronsRight className="w-3 h-3" />
            </MiniBtn>
          </div>
          <StackBtn
            title={t('ribbon.mail.findRecipientTitle')}
            label={t('ribbon.mail.findRecipient')}
            icon={<Search className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenFindRecipient?.()}
          />
          <StackBtn
            title={t('ribbon.mail.checkErrorsTitle')}
            label={t('ribbon.mail.checkErrors')}
            icon={<CheckSquare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onCheckMailMergeErrors?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label={t('ribbon.group.finish')}>
        <BigBtn
          title={t('ribbon.mail.finishMergeTitle')}
          label={t('ribbon.mail.finishMerge')}
          primary
          hasChevron
          active={openPopover === 'finishMerge'}
          icon={<Send className="w-5 h-5" />}
          onClick={(e) => togglePopover('finishMerge', e.currentTarget)}
        />
      </RibbonGroup>
    </>
  );
};

const PlusIcon = () => <Tag className="w-3.5 h-3.5 text-[var(--m3-primary)]" />;
