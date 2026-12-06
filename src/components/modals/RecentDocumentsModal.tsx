import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  FilePlus2,
  FileText,
  FolderOpen,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { TemplateKind } from '../../types/document';
import type { StoredDocumentSummary } from '../../utils/documentStorage';

interface RecentDocumentsModalProps {
  open: boolean;
  activeDocId: string;
  documents: StoredDocumentSummary[];
  onClose: () => void;
  onOpenDocument: (id: string) => void;
  onCreateNew: () => void;
  onDuplicateDocument: (id: string) => void;
  onRenameDocument: (id: string, newTitle: string) => void;
  onDeleteDocument: (id: string) => void;
}

const TEMPLATE_LABELS: Record<TemplateKind, string> = {
  skripsi: 'Skripsi / Tugas Akhir',
  makalah: 'Makalah Kuliah',
  laporan: 'Laporan Praktikum',
  proposal: 'Proposal Penelitian',
  soal_ujian: 'Naskah Soal Ujian',
  kosong: 'Dokumen Kosong',
};

function formatDateId(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Baru saja';
  }
}

export const RecentDocumentsModal: React.FC<RecentDocumentsModalProps> = ({
  open,
  activeDocId,
  documents,
  onClose,
  onOpenDocument,
  onCreateNew,
  onDuplicateDocument,
  onRenameDocument,
  onDeleteDocument,
}) => {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    if (!open) {
      setQuery('');
      setEditingId(null);
      setRenameDraft('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) setEditingId(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, editingId, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        (TEMPLATE_LABELS[d.templateKind] || '').toLowerCase().includes(q)
    );
  }, [documents, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Dokumen Tersimpan (IndexedDB)"
      className="no-print fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center bg-black/45"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="m3-modal-animate w-full max-w-2xl max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden rounded-3xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] shadow-2xl text-[var(--m3-on-surface)]">
        {/* Header */}
        <div className="shrink-0 px-5 py-4 border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <FolderOpen className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold tracking-tight truncate">
                Daftar Dokumen &amp; Recent Files
              </h2>
              <p className="text-[11px] text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                <Database className="w-3 h-3 text-[var(--m3-primary)] shrink-0" />
                <span>Tersimpan lokal di IndexedDB ({documents.length} dokumen, aman untuk banyak gambar)</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Daftar Dokumen"
            className="m3-tactile h-8 w-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Create Bar */}
        <div className="shrink-0 px-5 py-3 border-b border-[var(--m3-outline-variant)]/70 bg-[var(--m3-surface-container-low)] flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] h-9 px-3 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] focus-within:border-[var(--m3-primary)] focus-within:ring-2 focus-within:ring-[var(--m3-primary)]/35 transition-colors">
            <Search className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul dokumen atau jenis template..."
              aria-label="Cari dokumen tersimpan"
              className="w-full min-w-0 bg-transparent text-xs text-[var(--m3-on-surface)] focus:outline-none focus-visible:outline-none focus-visible:shadow-none"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onCreateNew();
              onClose();
            }}
            className="m3-tactile h-9 px-4 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Dokumen Baru</span>
          </button>
        </div>

        {/* Document List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--m3-on-surface-variant)]">
              Tidak ada dokumen yang cocok dengan pencarian Anda.
            </div>
          ) : (
            filtered.map((item) => {
              const isActive = item.id === activeDocId;
              const isEditing = editingId === item.id;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-[var(--m3-secondary-container)]/40 border-[var(--m3-primary)]'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)] hover:border-[var(--m3-primary)]/60'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                          : 'bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] text-[var(--m3-primary)]'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <form
                          className="flex items-center gap-1.5"
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (renameDraft.trim()) {
                              onRenameDocument(item.id, renameDraft.trim());
                            }
                            setEditingId(null);
                          }}
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label="Nama dokumen baru"
                            className="flex-1 min-w-0 h-8 rounded-lg border border-[var(--m3-primary)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] px-2.5 text-xs font-semibold focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-[var(--m3-primary)]/35"
                          />
                          <button
                            type="submit"
                            aria-label="Simpan nama baru"
                            className="m3-tactile h-8 px-2.5 rounded-lg bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" /> Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="Batal ganti nama"
                            className="m3-tactile h-8 px-2 rounded-lg border border-[var(--m3-outline-variant)] text-xs font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              onOpenDocument(item.id);
                              onClose();
                            }}
                            className="text-left text-xs sm:text-[13px] font-bold text-[var(--m3-on-surface)] hover:text-[var(--m3-primary)] truncate cursor-pointer"
                          >
                            {item.title}
                          </button>
                          {isActive && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-[10px] font-bold">
                              Aktif
                            </span>
                          )}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[var(--m3-on-surface-variant)]">
                        <span>{TEMPLATE_LABELS[item.templateKind] || 'Dokumen'}</span>
                        <span>·</span>
                        <span>{item.sectionCount} bagian</span>
                        <span>·</span>
                        <span>{item.wordCount.toLocaleString('id-ID')} kata</span>
                        <span>·</span>
                        <span>Diubah {formatDateId(item.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenDocument(item.id);
                            onClose();
                          }}
                          className="m3-tactile h-8 px-3 rounded-full bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] text-xs font-semibold cursor-pointer"
                        >
                          Buka
                        </button>
                      )}
                      <button
                        type="button"
                        title="Duplikat dokumen"
                        aria-label={`Duplikat ${item.title}`}
                        onClick={() => onDuplicateDocument(item.id)}
                        className="m3-tactile h-8 w-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Ganti nama dokumen"
                        aria-label={`Ganti nama ${item.title}`}
                        onClick={() => {
                          setEditingId(item.id);
                          setRenameDraft(item.title);
                        }}
                        className="m3-tactile h-8 w-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Hapus dokumen"
                        aria-label={`Hapus ${item.title}`}
                        disabled={documents.length <= 1}
                        onClick={() => onDeleteDocument(item.id)}
                        className="m3-tactile h-8 w-8 rounded-lg border border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] text-[var(--m3-on-surface-variant)] hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3.5 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
            Semua perubahan otomatis tersimpan ke penyimpanan lokal browser Anda.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="m3-tactile h-9 px-5 rounded-full bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)] text-xs font-semibold text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
