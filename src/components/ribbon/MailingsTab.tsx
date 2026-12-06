import React from 'react';
import {
  Check,
  CheckCheck,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Eye,
  Highlighter,
  Mail,
  Printer,
  SlidersHorizontal,
  Tag,
  Users,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  MiniBtn,
  StackBtn,
  SimpleBtn,
} from './RibbonControls';

export const MailingsTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    disabledFormatting = false,
    mailMergeCount,
    mailMergeIndex,
    mailMergePreview,
    onOpenMailMergeModal,
    onToggleMailMergePreview,
    onNavigateMailMerge,
    onPrintAllMailMerge,
    onOpenEnvelopeLabel,
    onInsertAddressBlock,
    onInsertGreetingLine,
    onHighlightMergeFields,
    onCheckMailMergeErrors,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  {onOpenEnvelopeLabel && (
                    <RibbonGroup label="Buat">
                      <BigBtn title="Template Amplop Resmi" label="Amplop" disabled={disabledFormatting} icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('envelope')} />
                      <BigBtn title="Label Alamat Massal" label="Label" disabled={disabledFormatting} icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('label')} />
                    </RibbonGroup>
                  )}
                  <RibbonGroup label="Mulai Mail Merge">
                    <BigBtn title="Kelola Penerima atau Impor CSV" label={`Penerima (${mailMergeCount})`} primary icon={<Users className="w-5 h-5" />} onClick={onOpenMailMergeModal} />
                  </RibbonGroup>
                  <RibbonGroup label="Tulis & Sisipkan Field">
                    <BigBtn title="Sisipkan Field Merge" label="Insert Field" hasChevron disabled={disabledFormatting} active={openPopover === 'mergeField'} icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('mergeField', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      {onHighlightMergeFields && <StackBtn title="Sorot Field Merge" label="Highlight Fields" icon={<Highlighter className="w-3 h-3 text-amber-600 dark:text-amber-400" />} onClick={onHighlightMergeFields} />}
                      {onInsertAddressBlock && <StackBtn title="Sisipkan Blok Alamat" label="Address Block" disabled={disabledFormatting} onClick={onInsertAddressBlock} />}
                      {onInsertGreetingLine && <StackBtn title="Sisipkan Baris Salam" label="Greeting Line" disabled={disabledFormatting} onClick={onInsertGreetingLine} />}
                    </div>
                    {onOpenEnvelopeLabel && (
                      <BigBtn title="Aturan If...Then...Else" label="Rules" disabled={disabledFormatting} icon={<SlidersHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenEnvelopeLabel('rules')} />
                    )}
                  </RibbonGroup>
                  <RibbonGroup label="Pratinjau Hasil">
                    <BigBtn title="Pratinjau Hasil Mail Merge" label="Pratinjau" active={mailMergePreview} icon={<Eye className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onToggleMailMergePreview} />
                    <div className="flex flex-col justify-center gap-1">
                      <div className="flex items-center gap-0.5">
                        <MiniBtn title="Pertama" onClick={() => onNavigateMailMerge('first')}><ChevronFirst className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Sebelumnya" onClick={() => onNavigateMailMerge('prev')}><ChevronLeft className="w-3 h-3" /></MiniBtn>
                        <span className="px-1.5 text-[10.5px] font-mono tabular-nums font-bold text-[var(--m3-on-surface)]">{mailMergeCount > 0 ? `${mailMergeIndex + 1}/${mailMergeCount}` : '0/0'}</span>
                        <MiniBtn title="Berikutnya" onClick={() => onNavigateMailMerge('next')}><ChevronRight className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Terakhir" onClick={() => onNavigateMailMerge('last')}><ChevronLast className="w-3 h-3" /></MiniBtn>
                      </div>
                      {onCheckMailMergeErrors && (
                        <StackBtn title="Periksa Kesalahan Field" label="Check for Errors" icon={<CheckCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />} onClick={onCheckMailMergeErrors} />
                      )}
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Selesai">
                    <BigBtn title="Cetak / Gabung Semua Penerima" label="Finish & Merge" icon={<Printer className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onPrintAllMailMerge} />
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  {onOpenEnvelopeLabel && <SimpleBtn title="Amplop" onClick={() => onOpenEnvelopeLabel('envelope')}><span>Amplop</span></SimpleBtn>}
                  {onOpenEnvelopeLabel && <SimpleBtn title="Label" onClick={() => onOpenEnvelopeLabel('label')}><span>Label</span></SimpleBtn>}
                  <SimpleBtn title="Kelola Penerima" onClick={onOpenMailMergeModal}><Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Penerima ({mailMergeCount})</span></SimpleBtn>
                  <SimpleBtn title="Insert Field" active={openPopover === 'mergeField'} onClick={(e) => togglePopover('mergeField', e.currentTarget)}><Mail className="w-3.5 h-3.5" /><span>Field</span></SimpleBtn>
                  <SimpleBtn title="Pratinjau" active={mailMergePreview} onClick={onToggleMailMergePreview}><Eye className="w-3.5 h-3.5" /><span>Pratinjau</span></SimpleBtn>
                  <SimpleBtn title="Sebelumnya" onClick={() => onNavigateMailMerge('prev')}><ChevronLeft className="w-3.5 h-3.5" /></SimpleBtn>
                  <span className="text-xs font-mono font-bold px-1 text-[var(--m3-on-surface)]">{mailMergeCount > 0 ? `${mailMergeIndex + 1}/${mailMergeCount}` : '0/0'}</span>
                  <SimpleBtn title="Berikutnya" onClick={() => onNavigateMailMerge('next')}><ChevronRight className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Finish & Merge" onClick={onPrintAllMailMerge}><Printer className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Cetak</span></SimpleBtn>
                </>
  );
};
