import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart2,
  BookA,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  GitCompareArrows,
  Languages,
  Lock,
  MessageSquare,
  MessageSquarePlus,
  RemoveFormatting,
  SpellCheck,
  Strikethrough,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  MiniBtn,
  StackBtn,
  SimpleBtn,
} from './RibbonControls';

export const ReviewTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
}) => {
  const {
    disabledFormatting = false,
    onOpenSpellCheck,
    speechStatus,
    onToggleReadAloud,
    onStopReadAloud,
    commentsPanelOpen,
    openCommentCount,
    onToggleCommentsPanel,
    onOpenNewComment,
    onNavigateComment,
    trackChangesEnabled,
    onToggleTrackChanges,
    onMarkTrackedDeletion,
    onNavigateTrackedChange,
    onAcceptCurrentChange,
    onRejectCurrentChange,
    onAcceptAllTrackedChanges,
    onRejectAllTrackedChanges,
    onShowStatsSummary,
    onOpenThesaurus,
    onOpenTranslate,
    restrictEditing = false,
    onToggleRestrictEditing,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Pemeriksaan">
                    <BigBtn title="Pemeriksa Ejaan & PUEBI" label="Ejaan PUEBI" icon={<SpellCheck className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenSpellCheck} />
                    <div className="flex flex-col justify-center gap-0.5">
                      {onOpenThesaurus && <StackBtn title="Tesaurus & Sinonim" label="Tesaurus" icon={<BookA className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenThesaurus} />}
                      <StackBtn title="Statistik Jumlah Kata" label="Word Count" icon={<BarChart2 className="w-3 h-3" />} onClick={onShowStatsSummary} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Suara & Bahasa">
                    <BigBtn
                      title={speechStatus === 'speaking' ? 'Jeda Baca Lantang' : 'Baca Lantang (id-ID)'}
                      label={speechStatus === 'speaking' ? 'Jeda' : speechStatus === 'paused' ? 'Lanjut' : 'Read Aloud'}
                      active={speechStatus !== 'idle'}
                      icon={<Volume2 className="w-5 h-5 text-[var(--m3-primary)]" />}
                      onClick={onToggleReadAloud}
                    />
                    {speechStatus !== 'idle' && (
                      <BigBtn title="Hentikan Suara" label="Stop" icon={<VolumeX className="w-5 h-5 text-red-600 dark:text-red-400" />} onClick={onStopReadAloud} />
                    )}
                    {onOpenTranslate && (
                      <BigBtn title="Terjemahkan Teks (ID ↔ EN)" label="Translate" icon={<Languages className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTranslate} />
                    )}
                  </RibbonGroup>
                  <RibbonGroup label="Komentar">
                    <BigBtn title="Tambahkan Komentar Baru" label="Komentar" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenNewComment} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <div className="flex items-center gap-0.5">
                        <MiniBtn title="Komentar Sebelumnya" onClick={() => onNavigateComment('prev')}><ChevronLeft className="w-3 h-3" /></MiniBtn>
                        <MiniBtn title="Komentar Berikutnya" onClick={() => onNavigateComment('next')}><ChevronRight className="w-3 h-3" /></MiniBtn>
                      </div>
                      <StackBtn title="Tampilkan Panel Komentar" label={`Panel (${openCommentCount})`} active={commentsPanelOpen} icon={<MessageSquare className="w-3 h-3" />} onClick={onToggleCommentsPanel} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Pelacakan & Perubahan">
                    <BigBtn title="Aktif/Nonaktifkan Track Changes" label={`Track: ${trackChangesEnabled ? 'ON' : 'OFF'}`} primary={trackChangesEnabled} icon={<GitCompareArrows className="w-5 h-5" />} onClick={onToggleTrackChanges} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Terima Perubahan Terpilih" label="Terima" disabled={disabledFormatting} icon={<Check className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />} onClick={onAcceptCurrentChange} />
                      <StackBtn title="Tolak Perubahan Terpilih" label="Tolak" disabled={disabledFormatting} icon={<X className="w-3 h-3 text-red-600 dark:text-red-400" />} onClick={onRejectCurrentChange} />
                      <StackBtn title="Tandai Penghapusan" label="Tandai Hapus" disabled={disabledFormatting} icon={<Strikethrough className="w-3 h-3 text-red-600 dark:text-red-400" />} onClick={onMarkTrackedDeletion} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Terima Semua Perubahan" label="Terima Semua" disabled={disabledFormatting} icon={<CheckCheck className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />} onClick={onAcceptAllTrackedChanges} />
                      <StackBtn title="Tolak Semua Perubahan" label="Tolak Semua" disabled={disabledFormatting} icon={<RemoveFormatting className="w-3 h-3 text-red-600 dark:text-red-400" />} onClick={onRejectAllTrackedChanges} />
                      <div className="flex items-center gap-0.5">
                        <StackBtn title="Revisi Sebelumnya" label="Sblm" disabled={disabledFormatting} icon={<ArrowLeft className="w-3 h-3" />} onClick={() => onNavigateTrackedChange('prev')} />
                        <StackBtn title="Revisi Berikutnya" label="Lanjut" disabled={disabledFormatting} icon={<ArrowRight className="w-3 h-3" />} onClick={() => onNavigateTrackedChange('next')} />
                      </div>
                    </div>
                  </RibbonGroup>
                  {onToggleRestrictEditing && (
                    <RibbonGroup label="Lindungi">
                      <BigBtn
                        title={restrictEditing ? 'Buka Kunci Penyuntingan' : 'Restrict Editing (Read-Only)'}
                        label={restrictEditing ? 'Terkunci' : 'Restrict'}
                        active={restrictEditing}
                        icon={restrictEditing ? <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" /> : <Unlock className="w-5 h-5 text-[var(--m3-primary)]" />}
                        onClick={onToggleRestrictEditing}
                      />
                    </RibbonGroup>
                  )}
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Ejaan & PUEBI" onClick={onOpenSpellCheck}><SpellCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>PUEBI</span></SimpleBtn>
                  {onOpenThesaurus && <SimpleBtn title="Tesaurus" onClick={onOpenThesaurus}><BookA className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Baca Lantang" active={speechStatus !== 'idle'} onClick={onToggleReadAloud}><Volume2 className="w-3.5 h-3.5" /></SimpleBtn>
                  {onOpenTranslate && <SimpleBtn title="Translate" onClick={onOpenTranslate}><Languages className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Komentar Baru" onClick={onOpenNewComment}><MessageSquarePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Panel Komentar" active={commentsPanelOpen} onClick={onToggleCommentsPanel}><MessageSquare className="w-3.5 h-3.5" /><span>({openCommentCount})</span></SimpleBtn>
                  <SimpleBtn title="Track Changes" active={trackChangesEnabled} onClick={onToggleTrackChanges}><GitCompareArrows className="w-3.5 h-3.5" /><span>{trackChangesEnabled ? 'ON' : 'OFF'}</span></SimpleBtn>
                  <SimpleBtn title="Terima" disabled={disabledFormatting} onClick={onAcceptCurrentChange}><Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /></SimpleBtn>
                  <SimpleBtn title="Tolak" disabled={disabledFormatting} onClick={onRejectCurrentChange}><X className="w-3.5 h-3.5 text-red-600 dark:text-red-400" /></SimpleBtn>
                  {onToggleRestrictEditing && <SimpleBtn title="Restrict Editing" active={restrictEditing} onClick={onToggleRestrictEditing}>{restrictEditing ? <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> : <Unlock className="w-3.5 h-3.5" />}</SimpleBtn>}
                </>
  );
};
