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
          title="Mulai Mail Merge"
          active={openPopover === 'startMailMerge'}
          onClick={(e) => togglePopover('startMailMerge', e.currentTarget)}
        >
          <Mail className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Mulai</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn title="Edit Daftar Penerima" onClick={onOpenMailMergeModal}>
          <Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Penerima ({mailMergeCount})</span>
        </SimpleBtn>
        <SimpleBtn
          title="Sisipkan Field Mail Merge"
          active={openPopover === 'mergeField'}
          onClick={(e) => togglePopover('mergeField', e.currentTarget)}
        >
          <PlusIcon />
          <span>Bidang</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title="Pratinjau Hasil" active={mailMergePreview} onClick={onToggleMailMergePreview}>
          <Eye className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Pratinjau</span>
        </SimpleBtn>
        <SimpleBtn title="Cari Penerima" onClick={() => onOpenFindRecipient?.()}>
          <Search className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Cari</span>
        </SimpleBtn>
        <SimpleBtn
          title="Selesai & Gabungkan (Generate, Cetak PDF, Ekspor .DOCX Massal)"
          active={openPopover === 'finishMerge'}
          onClick={(e) => togglePopover('finishMerge', e.currentTarget)}
        >
          <Send className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Selesai</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label="Buat">
        <BigBtn
          title="Buat Amplop Surat Resmi"
          label="Amplop"
          icon={<Mail className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenEnvelopeLabel?.('envelope')}
        />
        <BigBtn
          title="Buat Lembar Label Alamat"
          label="Label"
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onOpenEnvelopeLabel?.('label')}
        />
      </RibbonGroup>

      <RibbonGroup label="Mulai Mail Merge">
        <BigBtn
          title="Pilih Jenis Dokumen Mail Merge (Surat, Amplop, Label, Direktori)"
          label="Mulai Merge"
          hasChevron
          active={openPopover === 'startMailMerge'}
          icon={<FileSpreadsheet className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('startMailMerge', e.currentTarget)}
        />
        <BigBtn
          title="Pilih Sumber Data Penerima (Ketik Daftar Baru atau Impor .CSV/.JSON)"
          label="Penerima"
          hasChevron
          active={openPopover === 'selectRecipients'}
          icon={<Users className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('selectRecipients', e.currentTarget)}
        />
        <BigBtn
          title="Edit & Kelola Daftar Penerima Aktif"
          label={`Edit (${mailMergeCount})`}
          icon={<UserCheck className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenMailMergeModal}
        />
      </RibbonGroup>

      <RibbonGroup label="Tulis & Sisipkan Bidang">
        <BigBtn
          title="Sorot Semua Bidang Mail Merge ({{...}}) di Kertas"
          label="Sorot Bidang"
          active={Boolean(highlightMergeFields)}
          icon={<Highlighter className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={() => onHighlightMergeFields?.()}
        />
        <BigBtn
          title="Sisipkan Bidang Data Penerima (Insert Merge Field)"
          label="Sisip Bidang"
          hasChevron
          active={openPopover === 'mergeField'}
          icon={<Tag className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('mergeField', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Sisipkan Blok Alamat Tujuan Otomatis"
            label="Blok Alamat"
            icon={<Mail className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onInsertAddressBlock?.()}
          />
          <StackBtn
            title="Sisipkan Baris Salam Pembuka Otomatis"
            label="Baris Salam"
            icon={<Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onInsertGreetingLine?.()}
          />
          <StackBtn
            title="Sisipkan Aturan Kondisi (If...Then...Else)"
            label="Aturan (Rules)"
            icon={<Settings className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenEnvelopeLabel?.('rules')}
          />
        </div>
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Cocokkan Nama Bidang Surat dengan Kolom Data"
            label="Cocokkan"
            icon={<Link2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenMatchFields?.()}
          />
          <StackBtn
            title="Salin Format Sel Label Pertama ke Seluruh Label"
            label="Perbarui Label"
            icon={<RefreshCw className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onUpdateAllLabels?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Pratinjau Hasil">
        <BigBtn
          title="Aktifkan / Matikan Pratinjau Hasil Mail Merge di Kertas"
          label="Pratinjau"
          active={mailMergePreview}
          icon={<Eye className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleMailMergePreview}
        />
        <div className="flex flex-col gap-[2px] justify-center">
          <div className="flex items-center gap-0.5 h-[22px]">
            <MiniBtn
              title="Penerima Pertama"
              onClick={() => onNavigateMailMerge('first')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronsLeft className="w-3 h-3" />
            </MiniBtn>
            <MiniBtn
              title="Penerima Sebelumnya"
              onClick={() => onNavigateMailMerge('prev')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronLeft className="w-3 h-3" />
            </MiniBtn>
            <input
              type="number"
              min={1}
              max={Math.max(1, mailMergeCount)}
              aria-label="Nomor urut penerima Mail Merge"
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
              title="Penerima Berikutnya"
              onClick={() => onNavigateMailMerge('next')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronRight className="w-3 h-3" />
            </MiniBtn>
            <MiniBtn
              title="Penerima Terakhir"
              onClick={() => onNavigateMailMerge('last')}
              className="h-5 min-w-5 px-0.5"
            >
              <ChevronsRight className="w-3 h-3" />
            </MiniBtn>
          </div>
          <StackBtn
            title="Cari Penerima Berdasarkan Nama, NIM, atau Prodi"
            label="Cari Penerima"
            icon={<Search className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenFindRecipient?.()}
          />
          <StackBtn
            title="Periksa Kesalahan Nama Bidang Mail Merge"
            label="Cek Kesalahan"
            icon={<CheckSquare className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onCheckMailMergeErrors?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Selesai">
        <BigBtn
          title="Selesai & Gabungkan (Generate Semua Halaman, Cetak/PDF Massal, Ekspor .DOCX Massal)"
          label="Selesai & Gabung"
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
