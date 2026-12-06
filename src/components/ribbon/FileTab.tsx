import React from 'react';
import {
  BarChart2,
  Clock,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FilePlus2,
  FileUp,
  FolderOpen,
  Info,
  Printer,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
  SimpleDivider,
} from './RibbonControls';

export const FileTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
}) => {
  const {
    onOpenTemplates,
    isImporting = false,
    isExporting = false,
    onNewBlankDocument,
    onTriggerImportFile,
    onSaveProjectJson,
    onExportDocx,
    onPrintPdf,
    onExportMarkdown,
    onCopyPlainText,
    onShowStatsSummary,
    onOpenDocProperties,
    onOpenRecentDocuments,
    savedDocCount = 1,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Dokumen Baru">
                    <BigBtn title="Dokumen Kosong Baru" label="Kosong" icon={<FilePlus2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onNewBlankDocument} />
                    <BigBtn title="Baru dari Galeri Preset Akademik" label="Dari Preset" icon={<FolderOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenTemplates} />
                  </RibbonGroup>
                  <RibbonGroup label="Buka & Simpan">
                    {onOpenRecentDocuments && (
                      <BigBtn
                        title="Buka Daftar Dokumen Tersimpan (IndexedDB)"
                        label={`Dokumen (${savedDocCount})`}
                        icon={<Clock className="w-5 h-5 text-[var(--m3-primary)]" />}
                        onClick={onOpenRecentDocuments}
                      />
                    )}
                    <BigBtn
                      title="Buka atau Impor file .docx, .md, .txt, .json"
                      label={isImporting ? 'Mengimpor...' : 'Buka / Impor'}
                      primary
                      disabled={isImporting}
                      icon={<FileUp className="w-5 h-5" />}
                      onClick={onTriggerImportFile}
                    />
                    <BigBtn title="Simpan proyek ke berkas .JSON" label="Simpan .JSON" icon={<FileJson className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onSaveProjectJson} />
                  </RibbonGroup>
                  <RibbonGroup label="Ekspor">
                    <BigBtn title="Unduh Microsoft Word (.DOCX)" label=".DOCX" disabled={isExporting} icon={<Download className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onExportDocx} />
                    <BigBtn title="Cetak atau Simpan PDF" label="Cetak PDF" icon={<Printer className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onPrintPdf} />
                    <div className="flex flex-col gap-0.5">
                      <StackBtn title="Unduh Markdown (.MD)" label="Ekspor .MD" icon={<FileCode2 className="w-3.5 h-3.5" />} onClick={onExportMarkdown} />
                      <StackBtn title="Salin Seluruh Teks Polos" label="Salin Teks" icon={<Copy className="w-3.5 h-3.5" />} onClick={onCopyPlainText} />
                    </div>
                  </RibbonGroup>
                  <RibbonGroup label="Informasi">
                    <BigBtn title="Info Statistik & Ringkasan Dokumen" label="Statistik" icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onShowStatsSummary} />
                    {onOpenDocProperties && (
                      <BigBtn title="Properti Metadata Dokumen" label="Properti" icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenDocProperties} />
                    )}
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Dokumen Kosong" onClick={onNewBlankDocument}><FilePlus2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Kosong</span></SimpleBtn>
                  <SimpleBtn title="Baru dari Preset" onClick={onOpenTemplates}><FolderOpen className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Preset</span></SimpleBtn>
                  {onOpenRecentDocuments && (
                    <SimpleBtn title="Daftar Dokumen Tersimpan (IndexedDB)" onClick={onOpenRecentDocuments}>
                      <Clock className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                      <span>Dokumen ({savedDocCount})</span>
                    </SimpleBtn>
                  )}
                  <SimpleDivider />
                  <SimpleBtn title="Buka / Impor" disabled={isImporting} onClick={onTriggerImportFile}><FileUp className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>{isImporting ? 'Impor...' : 'Impor'}</span></SimpleBtn>
                  <SimpleBtn title="Simpan .JSON" onClick={onSaveProjectJson}><FileJson className="w-3.5 h-3.5" /><span>.JSON</span></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Unduh .DOCX" disabled={isExporting} onClick={onExportDocx}><Download className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>.DOCX</span></SimpleBtn>
                  <SimpleBtn title="Cetak PDF" onClick={onPrintPdf}><Printer className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>PDF</span></SimpleBtn>
                  <SimpleBtn title="Unduh .MD" onClick={onExportMarkdown}><FileCode2 className="w-3.5 h-3.5" /><span>.MD</span></SimpleBtn>
                  <SimpleBtn title="Salin Teks" onClick={onCopyPlainText}><Copy className="w-3.5 h-3.5" /><span>Salin</span></SimpleBtn>
                  <SimpleBtn title="Info Statistik" onClick={onShowStatsSummary}><BarChart2 className="w-3.5 h-3.5" /></SimpleBtn>
                </>
  );
};
