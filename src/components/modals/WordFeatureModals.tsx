import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Keyboard,
  Mail,
  Plus,
  SpellCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { MailMergeRecipient } from '../../types/document';
import { PuebiIssue } from '../../utils/documentLogic';
export {
  buildChartHtml,
  buildChartSvgDataUrl,
  CHART_PALETTES,
  InsertChartModal,
} from './WordChartModal';
export type {
  ChartCategoryId,
  ChartConfig,
  ChartDataRow,
  ChartSubtypeId,
} from './WordChartModal';

interface FeatureModalShellProps {
  open: boolean;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  maxWidthClass?: string;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
}

const FeatureModalShell: React.FC<FeatureModalShellProps> = ({
  open,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-lg',
  onClose,
  onSubmit,
  footer,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onEsc);
    return () => document.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const inner = (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4">{children}</div>
      <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-end gap-2">
        {footer}
      </div>
    </>
  );

  return (
    <div
      className="no-print m3-backdrop-animate fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`m3-modal-animate w-full ${maxWidthClass} max-h-[calc(100dvh-1.5rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-xl text-[var(--m3-on-surface)]`}
      >
        <div className="shrink-0 px-5 py-4 bg-[var(--m3-surface-container)] flex items-start justify-between gap-4 border-b border-[var(--m3-outline-variant)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[var(--m3-on-surface)]">{title}</h3>
              {subtitle && (
                <p className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${title}`}
            className="m3-tactile h-9 w-9 sm:h-8 sm:w-8 shrink-0 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {inner}
          </form>
        ) : (
          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">{inner}</div>
        )}
      </div>
    </div>
  );
};

/* 1. Insert Multi-Type Chart SVG Modal re-exported from ./WordChartModal */

/* 2. Insert Bookmark Modal */
interface InsertBookmarkModalProps {
  open: boolean;
  existingBookmarks: string[];
  onClose: () => void;
  onInsertBookmark: (name: string) => void;
  onJumpToBookmark: (name: string) => void;
}

export const InsertBookmarkModal: React.FC<InsertBookmarkModalProps> = ({
  open,
  existingBookmarks,
  onClose,
  onInsertBookmark,
  onJumpToBookmark,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setError('Nama penanda (bookmark) wajib diisi.');
      return;
    }
    onInsertBookmark(clean);
    setName('');
    setError('');
    onClose();
  };

  return (
    <FeatureModalShell
      open={open}
      title="Penanda Bagian (Bookmark)"
      subtitle="Tandai posisi penting pada naskah untuk lompat cepat saat menyunting."
      icon={<Bookmark className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Bookmark className="w-4 h-4" />
            Sisipkan Bookmark
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="bm-name" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Nama Bookmark Baru
          </label>
          <input
            id="bm-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="Contoh: Definisi_Utama atau Tabel_Evaluasi"
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
          {error && <span className="text-xs text-red-600 dark:text-red-400">{error}</span>}
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Bookmark pada Bagian Ini ({existingBookmarks.length})
          </div>
          {existingBookmarks.length === 0 ? (
            <p className="text-xs text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container-low)] rounded-xl p-3">
              Belum ada bookmark pada bagian aktif.
            </p>
          ) : (
            <div className="space-y-1.5">
              {existingBookmarks.map((bm) => (
                <div
                  key={bm}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] text-xs"
                >
                  <span className="font-semibold text-[var(--m3-on-surface)] truncate">{bm}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToBookmark(bm);
                      onClose();
                    }}
                    className="m3-tactile h-7 px-3 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold cursor-pointer"
                  >
                    Lompat
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </FeatureModalShell>
  );
};

/* 3. Insert Caption Modal (Referensi Tab) */
interface InsertCaptionModalProps {
  open: boolean;
  nextFigurePrefix: string;
  nextTablePrefix: string;
  nextSequentialFigurePrefix: string;
  nextSequentialTablePrefix: string;
  nextEquationNumber?: string;
  onClose: () => void;
  onInsertCaption: (kind: 'gambar' | 'tabel' | 'persamaan', text: string) => void;
}

export const InsertCaptionModal: React.FC<InsertCaptionModalProps> = ({
  open,
  nextFigurePrefix,
  nextTablePrefix,
  nextSequentialFigurePrefix,
  nextSequentialTablePrefix,
  nextEquationNumber = '(1.1)',
  onClose,
  onInsertCaption,
}) => {
  const [kind, setKind] = useState<'gambar' | 'tabel' | 'persamaan'>('gambar');
  const [numberingMode, setNumberingMode] = useState<'sequential' | 'chapter'>('sequential');
  const [label, setLabel] = useState('Ilustrasi Pendukung Penelitian');

  const cleanEqNum = nextEquationNumber.replace(/[()]/g, '') || '1.1';
  const prefix =
    kind === 'gambar'
      ? numberingMode === 'sequential'
        ? nextSequentialFigurePrefix
        : nextFigurePrefix
      : kind === 'tabel'
        ? numberingMode === 'sequential'
          ? nextSequentialTablePrefix
          : nextTablePrefix
        : `Persamaan ${cleanEqNum}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onInsertCaption(kind, `${prefix} ${label.trim() || 'Keterangan'}`);
    onClose();
  };

  return (
    <FeatureModalShell
      open={open}
      title="Sisipkan Keterangan (Caption) Otomatis"
      subtitle="Nomor urut otomatis tersinkron ke Daftar Gambar atau Daftar Tabel."
      icon={<Tag className="w-5 h-5" />}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            Sisipkan Caption
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {(['gambar', 'tabel', 'persamaan'] as const).map((k) => {
            const pfx =
              k === 'gambar'
                ? numberingMode === 'sequential'
                  ? nextSequentialFigurePrefix
                  : nextFigurePrefix
                : k === 'tabel'
                  ? numberingMode === 'sequential'
                    ? nextSequentialTablePrefix
                    : nextTablePrefix
                  : `Persamaan ${cleanEqNum}`;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`m3-tactile h-9 px-2 rounded-xl border text-xs font-semibold cursor-pointer truncate ${
                  kind === k
                    ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                    : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] text-[var(--m3-on-surface)]'
                }`}
              >
                {k === 'gambar' ? `Gambar (${pfx})` : k === 'tabel' ? `Tabel (${pfx})` : `Persamaan (${cleanEqNum})`}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">Penomoran:</span>
          {(
            [
              ['sequential', 'Berurutan (1, 2, 3)'],
              ['chapter', 'Per Bab (1.1, 2.1)'],
            ] as const
          ).map(([mode, lbl]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setNumberingMode(mode)}
              className={`m3-tactile h-8 px-3 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                numberingMode === mode
                  ? 'border-[var(--m3-primary)] bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cap-text" className="text-xs font-semibold text-[var(--m3-on-surface-variant)]">
            Teks Keterangan ({prefix})
          </label>
          <input
            id="cap-text"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="h-10 rounded-2xl border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3.5 text-sm text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus:border-[var(--m3-primary)] focus:ring-2 focus:ring-[var(--m3-primary)]/35"
          />
        </div>
      </div>
    </FeatureModalShell>
  );
};

/* 4. Mail Merge Recipient Manager Modal */
interface MailMergeModalProps {
  open: boolean;
  recipients: MailMergeRecipient[];
  onClose: () => void;
  onSaveRecipients: (next: MailMergeRecipient[]) => void;
  onInsertField: (fieldTag: string) => void;
}

export const MailMergeModal: React.FC<MailMergeModalProps> = ({
  open,
  recipients,
  onClose,
  onSaveRecipients,
  onInsertField,
}) => {
  const [draft, setDraft] = useState<MailMergeRecipient[]>(recipients);

  useEffect(() => {
    if (open) {
      setDraft(recipients.map((r) => ({ ...r })));
    }
  }, [open, recipients]);

  const handleUpdate = (id: string, field: keyof Omit<MailMergeRecipient, 'id'>, value: string) => {
    setDraft((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleAddRow = () => {
    setDraft((prev) => [
      ...prev,
      {
        id: `mm-${Date.now()}`,
        nama: 'Nama Penerima Baru',
        nim: '210411100000',
        prodi: 'Teknik Informatika',
        keterangan: 'Keterangan',
      },
    ]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveRecipients(draft);
    onClose();
  };

  const handleImportCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) return;
      const startIdx = /nama|name/i.test(lines[0]) ? 1 : 0;
      const parsed: MailMergeRecipient[] = lines.slice(startIdx).map((line, i) => {
        const cols = line.split(/[,;]/).map((c) => c.replace(/^"|"$/g, '').trim());
        return {
          id: `csv-${Date.now()}-${i}`,
          nama: cols[0] || `Penerima ${i + 1}`,
          nim: cols[1] || '-',
          prodi: cols[2] || '-',
          keterangan: cols[3] || '-',
        };
      });
      if (parsed.length > 0) setDraft(parsed);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <FeatureModalShell
      open={open}
      title="Kelola Data Penerima Mail Merge"
      subtitle="Gunakan placeholder {{Nama}}, {{NIM}}, {{Prodi}}, dan {{Keterangan}}, atau impor file CSV."
      icon={<Mail className="w-5 h-5" />}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
      onSubmit={handleSave}
      footer={
        <>
          <div className="mr-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddRow}
              className="m3-tactile h-9 px-3.5 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
            <label className="m3-tactile h-9 px-3.5 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:bg-[var(--m3-surface-container-high)]">
              Impor CSV
              <input type="file" accept=".csv,.txt" onChange={handleImportCsv} className="hidden" />
            </label>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
          >
            Simpan Data ({draft.length})
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-[var(--m3-outline-variant)]">
          <span className="text-[11px] font-semibold text-[var(--m3-on-surface-variant)] mr-1">
            Sisipkan Field Cepat:
          </span>
          {['{{Nama}}', '{{NIM}}', '{{Prodi}}', '{{Keterangan}}'].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onInsertField(tag)}
              className="m3-tactile h-7 px-2.5 rounded-lg bg-[var(--m3-surface-container)] hover:bg-[var(--m3-secondary-container)] text-[11px] font-mono font-semibold text-[var(--m3-primary)] cursor-pointer"
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {draft.map((rec, idx) => (
            <div
              key={rec.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]"
            >
              <input
                type="text"
                aria-label={`Nama penerima ${idx + 1}`}
                value={rec.nama}
                onChange={(e) => handleUpdate(rec.id, 'nama', e.target.value)}
                placeholder="Nama"
                className="sm:col-span-3 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2 text-xs text-[var(--m3-on-surface)]"
              />
              <input
                type="text"
                aria-label={`NIM penerima ${idx + 1}`}
                value={rec.nim}
                onChange={(e) => handleUpdate(rec.id, 'nim', e.target.value)}
                placeholder="NIM"
                className="sm:col-span-2 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2 text-xs font-mono text-[var(--m3-on-surface)]"
              />
              <input
                type="text"
                aria-label={`Prodi penerima ${idx + 1}`}
                value={rec.prodi}
                onChange={(e) => handleUpdate(rec.id, 'prodi', e.target.value)}
                placeholder="Prodi"
                className="sm:col-span-3 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2 text-xs text-[var(--m3-on-surface)]"
              />
              <input
                type="text"
                aria-label={`Keterangan penerima ${idx + 1}`}
                value={rec.keterangan}
                onChange={(e) => handleUpdate(rec.id, 'keterangan', e.target.value)}
                placeholder="Keterangan"
                className="sm:col-span-3 h-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] px-2 text-xs text-[var(--m3-on-surface)]"
              />
              <button
                type="button"
                disabled={draft.length <= 1}
                onClick={() => setDraft((prev) => prev.filter((item) => item.id !== rec.id))}
                aria-label={`Hapus penerima ${idx + 1}`}
                className="sm:col-span-1 h-8 w-8 mx-auto rounded-lg flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </FeatureModalShell>
  );
};

/* 5. Spell Check & PUEBI Scanner Modal */
interface SpellCheckModalProps {
  open: boolean;
  sectionTitle: string;
  issues: PuebiIssue[];
  onClose: () => void;
  onFixOne: (issue: PuebiIssue) => void;
  onFixAll: () => void;
}

export const SpellCheckModal: React.FC<SpellCheckModalProps> = ({
  open,
  sectionTitle,
  issues,
  onClose,
  onFixOne,
  onFixAll,
}) => {
  return (
    <FeatureModalShell
      open={open}
      title="Pemeriksa Ejaan & PUEBI Dasar"
      subtitle={`Memindai bagian "${sectionTitle}" untuk spasi ganda, kapitalisasi kalimat, dan kata baku KBBI.`}
      icon={<SpellCheck className="w-5 h-5" />}
      onClose={onClose}
      footer={
        <>
          {issues.length > 0 && (
            <button
              type="button"
              onClick={onFixAll}
              className="m3-tactile mr-auto h-9 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
            >
              Perbaiki Semua ({issues.length})
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full text-xs font-semibold text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer"
          >
            Tutup
          </button>
        </>
      }
    >
      {issues.length === 0 ? (
        <div className="rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)] p-6 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <div className="text-sm font-bold text-[var(--m3-on-surface)]">
            Tidak ditemukan masalah ejaan dasar
          </div>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Spasi, huruf kapital awal kalimat, dan daftar kata baku KBBI pada bagian ini sudah bersih.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {issues.map((issue) => (
            <div
              key={issue.id}
              className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--m3-on-surface)] flex items-center gap-2 flex-wrap">
                  <span className="px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 font-mono">
                    {issue.original === '  ' ? '[Spasi Ganda]' : issue.original}
                  </span>
                  <span className="text-[var(--m3-on-surface-variant)]">-&gt;</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-mono">
                    {issue.suggestion === ' ' ? '[1 Spasi]' : issue.suggestion}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--m3-on-surface-variant)] mt-1">
                  {issue.reason}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onFixOne(issue)}
                className="m3-tactile h-8 px-3.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold shrink-0 cursor-pointer"
              >
                Ganti
              </button>
            </div>
          ))}
        </div>
      )}
    </FeatureModalShell>
  );
};

/* 6. Help & Keyboard Shortcuts Modal */
interface HelpShortcutsModalProps {
  open: boolean;
  initialTab?: 'shortcuts' | 'guide';
  onClose: () => void;
}

const SHORTCUT_ITEMS = [
  ['Ctrl + B / I / U', 'Tebal, Miring, Garis Bawah teks terpilih'],
  ['Ctrl + Z / Y', 'Undo dan Redo penyuntingan'],
  ['Ctrl + F / H', 'Buka Cari & Ganti teks pada bagian aktif'],
  ['Ctrl + K', 'Sisipkan Hyperlink pada teks terpilih'],
  ['Ctrl + A', 'Pilih seluruh teks pada editor kertas aktif'],
  ['Ctrl + Enter', 'Sisipkan Pemisah Halaman (Page Break)'],
  ['Alt + Q', 'Fokus ke kotak Pencarian Cepat Alat & Teks di Top Bar'],
  ['Tab / Shift + Tab', 'Indentasi baris di dalam editor manual'],
  ['Escape', 'Keluar dari Focus Mode, Mode Baca, atau tutup modal/menu'],
];

export const HelpShortcutsModal: React.FC<HelpShortcutsModalProps> = ({
  open,
  initialTab = 'shortcuts',
  onClose,
}) => {
  const [tab, setTab] = useState<'shortcuts' | 'guide'>(initialTab);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  return (
    <FeatureModalShell
      open={open}
      title="Bantuan & Pintasan Keyboard AwanDocs"
      subtitle="Referensi cepat pintasan penyuntingan dan panduan fitur pengolah kata AwanDocs."
      icon={tab === 'shortcuts' ? <Keyboard className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
      maxWidthClass="max-w-xl"
      onClose={onClose}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold cursor-pointer"
        >
          Tutup
        </button>
      }
    >
      <div className="space-y-4">
        <div className="inline-flex rounded-full border border-[var(--m3-outline-variant)] overflow-hidden h-9">
          <button
            type="button"
            onClick={() => setTab('shortcuts')}
            className={`px-4 text-xs font-semibold cursor-pointer ${
              tab === 'shortcuts'
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            Pintasan Keyboard
          </button>
          <button
            type="button"
            onClick={() => setTab('guide')}
            className={`px-4 text-xs font-semibold cursor-pointer ${
              tab === 'guide'
                ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                : 'bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            Panduan Cepat
          </button>
        </div>

        {tab === 'shortcuts' ? (
          <div className="divide-y divide-[var(--m3-outline-variant)] rounded-2xl border border-[var(--m3-outline-variant)] overflow-hidden">
            {SHORTCUT_ITEMS.map(([keys, desc]) => (
              <div
                key={keys}
                className="flex items-center justify-between gap-4 px-3.5 py-2.5 bg-[var(--m3-surface-container-low)] text-xs"
              >
                <span className="text-[var(--m3-on-surface)]">{desc}</span>
                <kbd className="px-2 py-1 rounded-lg bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] font-mono text-[11px] font-bold text-[var(--m3-primary)] whitespace-nowrap">
                  {keys}
                </kbd>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3 text-xs leading-relaxed text-[var(--m3-on-surface)]">
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
              <div className="font-bold text-[var(--m3-primary)] mb-1">
                1. Mode Template vs Mode Manual Word
              </div>
              <p className="text-[var(--m3-on-surface-variant)]">
                Gunakan tombol <strong>Form Metadata Otomatis</strong> di tab <strong>Desain</strong> untuk mengisi metadata resmi (Cover, Pengesahan, Abstrak, Daftar Pustaka) serta memilih set gaya dokumen. Pada bagian isi bab, ketik dan format langsung di atas kertas melalui tab <strong>Beranda</strong> atau <strong>Sisipkan</strong> layaknya Microsoft Word desktop.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
              <div className="font-bold text-[var(--m3-primary)] mb-1">
                2. Preset Naskah Soal Ujian 2 Kolom &amp; Mail Merge
              </div>
              <p className="text-[var(--m3-on-surface-variant)]">
                Pilih <strong>File &gt; Baru dari Preset &gt; Naskah Soal Ujian (2 Kolom)</strong> untuk membuat soal dengan kop 1 kolom penuh dan butir soal 2 kolom kiri-kanan. Gunakan tab <strong>Surat</strong> untuk mengelola penerima dan mencetak surat/kartu massal secara otomatis.
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]">
              <div className="font-bold text-[var(--m3-primary)] mb-1">
                3. Pemeriksaan Ejaan PUEBI, Track Changes &amp; Ekspor
              </div>
              <p className="text-[var(--m3-on-surface-variant)]">
                Aktifkan <strong>Ejaan &amp; PUEBI</strong>, <strong>Baca Lantang</strong>, <strong>Komentar Revisi</strong>, dan <strong>Track Changes</strong> di tab <strong>Tinjauan</strong>. Simpan cadangan proyek ke <code>.json</code> atau ekspor langsung ke <code>.DOCX</code> dan cetak PDF.
              </p>
            </div>
          </div>
        )}
      </div>
    </FeatureModalShell>
  );
};
