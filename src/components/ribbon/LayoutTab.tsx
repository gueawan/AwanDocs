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
          title="Atur Margin Halaman"
          active={openPopover === 'margins'}
          onClick={(e) => togglePopover('margins', e.currentTarget)}
        >
          <Ruler className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Margin</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title="Orientasi Halaman (Portrait / Landscape)"
          active={openPopover === 'pageOrientation'}
          onClick={(e) => togglePopover('pageOrientation', e.currentTarget)}
        >
          {pageSetup.orientation === 'landscape' ? (
            <RectangleHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          ) : (
            <RectangleVertical className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          )}
          <span>Orientasi</span>
        </SimpleBtn>
        <SimpleBtn
          title="Ukuran Kertas (A4, F4, Letter, Legal, B5)"
          active={openPopover === 'pageSize'}
          onClick={(e) => togglePopover('pageSize', e.currentTarget)}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>{pageSetup.paperSize}</span>
        </SimpleBtn>
        <SimpleBtn
          title="Tata Letak Kolom"
          active={openPopover === 'pageColumns'}
          onClick={(e) => togglePopover('pageColumns', e.currentTarget)}
        >
          <Columns2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Kolom</span>
        </SimpleBtn>
        <SimpleBtn
          title="Pemisah Halaman, Kolom & Bagian"
          active={openPopover === 'breaks'}
          onClick={(e) => togglePopover('breaks', e.currentTarget)}
        >
          <SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Breaks</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn
          title="Bungkus Teks Objek"
          active={openPopover === 'objWrap'}
          onClick={(e) => togglePopover('objWrap', e.currentTarget)}
        >
          <WrapText className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Wrap</span>
        </SimpleBtn>
        <SimpleBtn
          title="Panel Seleksi Objek"
          active={Boolean(selectionPaneOpen)}
          onClick={() => onToggleSelectionPane?.()}
        >
          <Layers className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Seleksi</span>
        </SimpleBtn>
        <SimpleBtn title="Pengaturan Halaman Kustom" onClick={onOpenPageSetupModal}>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Setup</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup
        label="Penataan Halaman"
        onDialogLaunch={onOpenPageSetupModal}
        dialogLaunchTitle="Buka Dialog Pengaturan Halaman (Page Setup)"
      >
        <BigBtn
          title="Margin Halaman (Normal, Sempit, Sedang, Lebar, Skripsi 4-4-3-3, Kustom)"
          label="Margin"
          hasChevron
          active={openPopover === 'margins'}
          icon={<Ruler className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('margins', e.currentTarget)}
        />
        <BigBtn
          title="Orientasi Kertas (Portrait / Landscape)"
          label="Orientasi"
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
          title="Ukuran Kertas (A4, F4/Folio, Letter, Legal, B5, Kustom)"
          label="Ukuran"
          hasChevron
          active={openPopover === 'pageSize'}
          icon={<FileSpreadsheet className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageSize', e.currentTarget)}
        />
        <BigBtn
          title="Kolom Teks (1, 2, 3, Kiri 1:2, Kanan 2:1)"
          label="Kolom"
          hasChevron
          active={openPopover === 'pageColumns'}
          icon={<Columns2 className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageColumns', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Pemisah Halaman, Kolom & Section Breaks"
            label="Pemisah"
            hasChevron
            active={openPopover === 'breaks'}
            icon={<SeparatorHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('breaks', e.currentTarget)}
          />
          <StackBtn
            title="Nomor Baris Margin Kiri (Tidak Ada, Berkelanjutan, Ulangi Tiap Halaman)"
            label="Nomor Baris"
            hasChevron
            active={Boolean(pageSetup.showLineNumbers) || openPopover === 'lineNumbers'}
            icon={<Hash className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('lineNumbers', e.currentTarget)}
          />
          <StackBtn
            title="Pemenggalan Kata Otomatis (Hyphenation)"
            label="Pemenggalan"
            hasChevron
            active={Boolean(pageSetup.hyphenation) || openPopover === 'hyphenationMenu'}
            icon={<MoveHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('hyphenationMenu', e.currentTarget)}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup
        label="Paragraf"
        onDialogLaunch={() => (onOpenParagraphModal ? onOpenParagraphModal() : onOpenPageSetupModal())}
        dialogLaunchTitle="Buka Dialog Paragraf Detail"
      >
        <div className="flex items-center gap-2.5 text-[11px] font-medium text-[var(--m3-on-surface)]">
          <div className="flex flex-col gap-1">
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">Kiri (cm)</span>
              <input
                type="number"
                step={0.2}
                min={0}
                max={6}
                aria-label="Indentasi Kiri (cm)"
                value={pageSetup.paragraphIndentLeftCm ?? 0}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphIndentLeftCm: clampNum(e.target.value, 0, 6) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">Kanan (cm)</span>
              <input
                type="number"
                step={0.2}
                min={0}
                max={6}
                aria-label="Indentasi Kanan (cm)"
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
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">Sblm (pt)</span>
              <input
                type="number"
                step={2}
                min={0}
                max={36}
                aria-label="Spasi Sebelum Paragraf (pt)"
                value={pageSetup.paragraphSpacingBeforePt ?? 0}
                onChange={(e) =>
                  onUpdatePageSetup({ paragraphSpacingBeforePt: clampNum(e.target.value, 0, 36) })
                }
                className="h-6 w-14 rounded-md bg-[var(--m3-surface)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] px-1.5 text-[11px] font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center justify-between gap-1.5">
              <span className="text-[var(--m3-on-surface-variant)] text-[10.5px]">Ssdh (pt)</span>
              <input
                type="number"
                step={2}
                min={0}
                max={36}
                aria-label="Spasi Sesudah Paragraf (pt)"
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

      <RibbonGroup label="Atur Objek">
        <BigBtn
          title="Posisi Objek di Halaman (Grid 9 Posisi + Sejajar Teks)"
          label="Posisi"
          hasChevron
          active={openPopover === 'objPosition'}
          icon={<LayoutGrid className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('objPosition', e.currentTarget)}
        />
        <BigBtn
          title="Bungkus Teks Objek (Sejajar, Square, Tight, Belakang, Depan)"
          label="Bungkus"
          hasChevron
          active={openPopover === 'objWrap'}
          icon={<WrapText className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('objWrap', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Majukan Objek ke Lapisan Lebih Depan (Bring Forward)"
            label="Majukan"
            icon={<ArrowUpFromLine className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onArrangeMedia?.('forward')}
          />
          <StackBtn
            title="Mundurkan Objek ke Lapisan Lebih Belakang (Send Backward)"
            label="Mundurkan"
            icon={<ArrowDownToLine className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onArrangeMedia?.('backward')}
          />
          <StackBtn
            title="Panel Seleksi (Daftar Layer Objek Visual)"
            label="Panel Seleksi"
            active={Boolean(selectionPaneOpen)}
            icon={<Layers className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onToggleSelectionPane?.()}
          />
        </div>
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Ratakan Objek (Kiri, Tengah, Kanan, Atas, Tengah Vertikal, Bawah)"
            label="Ratakan"
            hasChevron
            active={openPopover === 'objAlign'}
            icon={<AlignHorizontalJustifyCenter className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('objAlign', e.currentTarget)}
          />
          <StackBtn
            title="Kelompokkan / Pisahkan Objek (Group / Ungroup)"
            label="Grup"
            hasChevron
            active={openPopover === 'objGroup'}
            icon={<Group className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('objGroup', e.currentTarget)}
          />
          <StackBtn
            title="Putar & Balik Objek (90° Kanan/Kiri, Balik Vertikal/Horizontal)"
            label="Putar"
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
