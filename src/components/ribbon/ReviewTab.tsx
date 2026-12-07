import React from 'react';
import {
  Accessibility,
  BookOpen,
  Check,
  CheckCheck,
  ChevronDown,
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
import {
  BigBtn,
  MiniBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  StackBtn,
} from './RibbonControls';

const MARKUP_LABELS: Record<string, string> = {
  all: 'Semua Markup',
  simple: 'Simple Markup',
  none: 'Tanpa Markup',
  original: 'Asli (Original)',
};

export const ReviewTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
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
    proofingLanguage = 'id',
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

  if (!isClassic) {
    return (
      <>
        <SimpleBtn title="Ejaan & Tata Bahasa (PUEBI)" onClick={onOpenSpellCheck}>
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Ejaan</span>
        </SimpleBtn>
        <SimpleBtn title="Tesaurus & Sinonim" onClick={() => onOpenThesaurus?.()}>
          <BookOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Tesaurus</span>
        </SimpleBtn>
        <SimpleBtn title="Baca Keras" active={speechStatus !== 'idle'} onClick={onToggleReadAloud}>
          <Volume2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Baca</span>
        </SimpleBtn>
        <SimpleBtn title="Cek Aksesibilitas" onClick={() => onOpenAccessibilityCheck?.()}>
          <Accessibility className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Aksesibilitas</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title="Komentar Baru" onClick={onOpenNewComment}>
          <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Komentar</span>
        </SimpleBtn>
        <SimpleBtn title="Lacak Perubahan" active={trackChangesEnabled} onClick={onToggleTrackChanges}>
          <FileDiff className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Lacak</span>
        </SimpleBtn>
        <SimpleBtn title="Bandingkan Dokumen" onClick={() => onOpenCompareModal?.()}>
          <GitCompare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Bandingkan</span>
        </SimpleBtn>
        <SimpleBtn
          title="Lindungi Dokumen (Read-Only / PIN)"
          active={Boolean(restrictEditing)}
          onClick={() => (onOpenProtectModal ? onOpenProtectModal() : onToggleRestrictEditing?.())}
        >
          <Lock className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Lindungi</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label="Pemeriksaan">
        <BigBtn
          title="Periksa Ejaan & Tata Bahasa (PUEBI)"
          label="Ejaan"
          icon={<ShieldCheck className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenSpellCheck}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Tesaurus & Sinonim Akademik"
            label="Tesaurus"
            icon={<BookOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenThesaurus?.()}
          />
          <StackBtn
            title="Statistik Jumlah Kata, Karakter & Waktu Baca"
            label="Jumlah Kata"
            icon={<Hash className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onShowStatsSummary}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Suara">
        <BigBtn
          title={speechStatus === 'speaking' ? 'Jeda Baca Keras' : 'Baca Keras (Read Aloud)'}
          label={speechStatus === 'speaking' ? 'Jeda' : 'Baca Keras'}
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
            title="Pilih Kecepatan Suara Baca Keras"
            label={`Kecepatan ${readAloudRate}x`}
            hasChevron
            active={openPopover === 'readAloudSpeed'}
            icon={<Gauge className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('readAloudSpeed', e.currentTarget)}
          />
          <StackBtn
            title="Hentikan Baca Keras"
            label="Berhenti"
            disabled={speechStatus === 'idle'}
            icon={<Square className="w-3 h-3 text-[var(--m3-on-surface-variant)]" />}
            onClick={onStopReadAloud}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Aksesibilitas">
        <BigBtn
          title="Audit Aksesibilitas (Alt Gambar, Hierarki Judul, Header Tabel, Kontras)"
          label="Cek Akses"
          icon={<Accessibility className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenAccessibilityCheck?.()}
        />
      </RibbonGroup>

      <RibbonGroup label="Bahasa">
        <BigBtn
          title="Terjemahkan Teks Terpilih (Indonesia / English)"
          label="Terjemah"
          icon={<Languages className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenTranslate?.()}
        />
        <BigBtn
          title="Atur Bahasa Pemeriksaan Ejaan & Penerjemahan"
          label={proofingLanguage === 'en' ? 'English' : 'Indonesia'}
          hasChevron
          active={openPopover === 'languageMenu'}
          icon={<Globe className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('languageMenu', e.currentTarget)}
        />
      </RibbonGroup>

      <RibbonGroup label="Komentar">
        <BigBtn
          title="Tambahkan Komentar Revisi Baru"
          label="Komentar"
          icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenNewComment}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Hapus Komentar Aktif pada Bagian Ini"
            label="Hapus"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
            onClick={() => onDeleteActiveComment?.()}
          />
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title="Komentar Sebelumnya"
              onClick={() => onNavigateComment('prev')}
              className="h-5 px-1 text-[10px]"
            >
              <ChevronLeft className="w-3 h-3" /> Sblm
            </MiniBtn>
            <MiniBtn
              title="Komentar Berikutnya"
              onClick={() => onNavigateComment('next')}
              className="h-5 px-1 text-[10px]"
            >
              Lanjut <ChevronRight className="w-3 h-3" />
            </MiniBtn>
          </div>
          <StackBtn
            title="Tampilkan / Sembunyikan Panel Komentar"
            label={`Tampil (${openCommentCount})`}
            active={commentsPanelOpen}
            icon={<MessageSquare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={onToggleCommentsPanel}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Pelacakan">
        <BigBtn
          title="Aktifkan / Matikan Lacak Perubahan (Track Changes)"
          label={trackChangesEnabled ? 'Lacak: ON' : 'Lacak'}
          active={trackChangesEnabled}
          icon={<FileDiff className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleTrackChanges}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Mode Tampilan Markup (All, Simple, No Markup, Original)"
            label={MARKUP_LABELS[markupView] || 'Semua Markup'}
            hasChevron
            active={openPopover === 'markupView'}
            icon={<Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('markupView', e.currentTarget)}
          />
          <StackBtn
            title="Filter Elemen Markup yang Ditampilkan"
            label="Tampil Markup"
            hasChevron
            active={openPopover === 'showMarkup'}
            icon={<Filter className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('showMarkup', e.currentTarget)}
          />
          <StackBtn
            title="Buka / Tutup Panel Tinjauan (Daftar Semua Revisi & Komentar)"
            label="Panel Tinjauan"
            active={Boolean(reviewingPaneOpen)}
            icon={<FileDiff className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onToggleReviewingPane?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Perubahan">
        <BigBtn
          title="Terima Revisi Terpilih"
          label="Terima"
          icon={<Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          onClick={onAcceptCurrentChange}
        />
        <BigBtn
          title="Tolak Revisi Terpilih"
          label="Tolak"
          icon={<X className="w-5 h-5 text-red-600 dark:text-red-400" />}
          onClick={onRejectCurrentChange}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Tandai Teks Terpilih sebagai Penghapusan Revisi"
            label="Tandai Hapus"
            icon={<Trash2 className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />}
            onClick={onMarkTrackedDeletion}
          />
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title="Terima Semua Revisi di Bagian Ini"
              onClick={onAcceptAllTrackedChanges}
              className="h-5 px-1 text-[10px]"
            >
              <CheckCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Semua
            </MiniBtn>
            <MiniBtn
              title="Tolak Semua Revisi di Bagian Ini"
              onClick={onRejectAllTrackedChanges}
              className="h-5 px-1 text-[10px]"
            >
              <X className="w-3 h-3 text-red-600 dark:text-red-400" /> Tolak
            </MiniBtn>
          </div>
          <div className="flex items-center gap-0.5 h-[20px]">
            <MiniBtn
              title="Revisi Sebelumnya"
              onClick={() => onNavigateTrackedChange('prev')}
              className="h-5 px-1 text-[10px]"
            >
              <ChevronLeft className="w-3 h-3" /> Sblm
            </MiniBtn>
            <MiniBtn
              title="Revisi Berikutnya"
              onClick={() => onNavigateTrackedChange('next')}
              className="h-5 px-1 text-[10px]"
            >
              Lanjut <ChevronRight className="w-3 h-3" />
            </MiniBtn>
          </div>
        </div>
      </RibbonGroup>

      <RibbonGroup label="Bandingkan">
        <BigBtn
          title="Bandingkan Dokumen Aktif dengan File .docx/.txt atau Dokumen Lain"
          label="Bandingkan"
          icon={<GitCompare className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenCompareModal?.()}
        />
      </RibbonGroup>

      <RibbonGroup label="Lindungi">
        <BigBtn
          title="Lindungi Dokumen (Mode Read-Only dengan PIN Lokal Opsional)"
          label={restrictEditing ? 'Terkunci' : 'Lindungi'}
          active={Boolean(restrictEditing)}
          icon={<Lock className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => (onOpenProtectModal ? onOpenProtectModal() : onToggleRestrictEditing?.())}
        />
      </RibbonGroup>

      <RibbonGroup label="Tinta">
        <BigBtn
          title="Sembunyikan / Tampilkan Semua Coretan Bebas & Tanda Tangan Digital"
          label={hideInk ? 'Tinta: Off' : 'Tinta'}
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
