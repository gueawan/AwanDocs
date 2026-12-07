import React from 'react';
import {
  AlignVerticalSpaceAround,
  BookOpen,
  ChevronDown,
  Droplets,
  Frame,
  LayoutTemplate,
  PaintBucket,
  Palette,
  Save,
  SlidersHorizontal,
  Sparkles,
  SwatchBook,
  Type,
} from 'lucide-react';
import {
  BigBtn,
  RibbonGroup,
  RibbonTabRuntimeProps,
  SimpleBtn,
  SimpleDivider,
  STYLE_SETS,
  StackBtn,
} from './RibbonControls';

export const DesignTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    pageSetup,
    templatePanelOpen,
    onToggleTemplatePanel,
    onOpenTemplates,
    onApplyStyleSet,
    onSaveDesignDefault,
  } = ribbonProps;

  if (!isClassic) {
    return (
      <>
        <SimpleBtn
          title="Pilih Tema Dokumen"
          active={openPopover === 'docThemes'}
          onClick={(e) => togglePopover('docThemes', e.currentTarget)}
        >
          <SwatchBook className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Tema</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title="Galeri Style Set Dokumen"
          active={openPopover === 'docStyleSets'}
          onClick={(e) => togglePopover('docStyleSets', e.currentTarget)}
        >
          <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Style Set</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </SimpleBtn>
        <SimpleBtn
          title="Palet Warna Tema Dokumen"
          active={openPopover === 'docColors'}
          onClick={(e) => togglePopover('docColors', e.currentTarget)}
        >
          <Palette className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Warna</span>
        </SimpleBtn>
        <SimpleBtn
          title="Pasangan Font Judul & Isi"
          active={openPopover === 'docFonts'}
          onClick={(e) => togglePopover('docFonts', e.currentTarget)}
        >
          <Type className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Font</span>
        </SimpleBtn>
        <SimpleBtn
          title="Spasi Paragraf Dokumen"
          active={openPopover === 'docParagraphSpacing'}
          onClick={(e) => togglePopover('docParagraphSpacing', e.currentTarget)}
        >
          <AlignVerticalSpaceAround className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Spasi</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn
          title="Watermark Latar Halaman"
          active={openPopover === 'watermark' || Boolean(pageSetup.watermarkText)}
          onClick={(e) => togglePopover('watermark', e.currentTarget)}
        >
          <Droplets className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Watermark</span>
        </SimpleBtn>
        <SimpleBtn
          title="Warna Latar Halaman"
          active={openPopover === 'pageColor' || pageSetup.pageColor !== 'white' || Boolean(pageSetup.pageColorCustomHex)}
          onClick={(e) => togglePopover('pageColor', e.currentTarget)}
        >
          <PaintBucket className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Warna Hal.</span>
        </SimpleBtn>
        <SimpleBtn
          title="Batas Bingkai Halaman"
          active={openPopover === 'pageBorder' || pageSetup.pageBorder !== 'none'}
          onClick={(e) => togglePopover('pageBorder', e.currentTarget)}
        >
          <Frame className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Batas Hal.</span>
        </SimpleBtn>
        <SimpleDivider />
        <SimpleBtn title="Form Metadata Otomatis" active={templatePanelOpen} onClick={onToggleTemplatePanel}>
          <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Metadata</span>
        </SimpleBtn>
        <SimpleBtn title="Preset Template Akademik" onClick={onOpenTemplates}>
          <LayoutTemplate className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          <span>Template</span>
        </SimpleBtn>
      </>
    );
  }

  return (
    <>
      <RibbonGroup label="Pemformatan Dokumen">
        <BigBtn
          title="Pilih Tema Dokumen (Office, Akademik Klasik, Modern Biru, Minimalis, Monokrom)"
          label="Tema"
          hasChevron
          active={openPopover === 'docThemes'}
          icon={<SwatchBook className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docThemes', e.currentTarget)}
        />

        {/* Visual Mini Style Set Gallery + Expand Button */}
        <div className="flex items-stretch gap-1 p-1 rounded-xl bg-[var(--m3-surface)] border border-[var(--m3-outline-variant)]/80 h-[62px] box-border">
          <div className="flex items-center gap-1">
            {STYLE_SETS.map((set) => {
              const isSelected =
                (pageSetup.docAccentColor || 'ocean') === set.accentColor &&
                (set.id === 'academic-classic'
                  ? pageSetup.defaultFontFamily === 'Times New Roman'
                  : set.id === 'modern-clean'
                    ? pageSetup.defaultFontFamily === 'Calibri'
                    : set.id === 'journal-garamond'
                      ? pageSetup.defaultFontFamily === 'Garamond' || pageSetup.defaultFontFamily === 'EB Garamond'
                      : pageSetup.defaultFontFamily === 'Arial');
              return (
                <button
                  key={set.id}
                  type="button"
                  title={`${set.label}: ${set.desc}`}
                  aria-label={`Style Set ${set.label}: ${set.desc}`}
                  onClick={() => onApplyStyleSet(set.id)}
                  className={`m3-tactile w-[68px] h-full px-1.5 py-1 rounded-lg border flex flex-col justify-between text-left cursor-pointer shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-[var(--m3-secondary-container)] border-[var(--m3-primary)] ring-1 ring-inset ring-[var(--m3-primary)]/45'
                      : 'bg-[var(--m3-surface-container-low)] border-[var(--m3-outline-variant)]/70 hover:border-[var(--m3-primary)]'
                  }`}
                >
                  <div
                    className={`w-full flex flex-col ${set.lineGapClass}`}
                    style={{ fontFamily: set.fontFamily }}
                  >
                    <span
                      className={`text-[9.5px] font-bold leading-none truncate ${
                        set.titleAlign === 'center' ? 'text-center' : 'text-left'
                      }`}
                      style={{ color: set.accentHex }}
                    >
                      Title
                    </span>
                    <span className="text-[7.5px] font-semibold leading-none text-[var(--m3-on-surface)] opacity-85 truncate">
                      Heading 1
                    </span>
                    <span className="text-[6.5px] leading-none text-[var(--m3-on-surface-variant)] truncate">
                      Body text...
                    </span>
                  </div>
                  <span className="text-[8.5px] font-semibold leading-none text-[var(--m3-on-surface)] truncate">
                    {set.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            title="Buka Galeri Style Set Penuh"
            aria-label="Buka Galeri Style Set Penuh"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => togglePopover('docStyleSets', e.currentTarget)}
            className="m3-tactile w-5 h-full rounded-md bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-secondary-container)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-secondary-container)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <BigBtn
          title="Palet Warna Aksen Tema untuk Judul, Tabel, dan Grafik"
          label="Warna"
          hasChevron
          active={openPopover === 'docColors'}
          icon={<Palette className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docColors', e.currentTarget)}
        />
        <BigBtn
          title="Pasangan Font Judul dan Isi Dokumen"
          label="Font"
          hasChevron
          active={openPopover === 'docFonts'}
          icon={<Type className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('docFonts', e.currentTarget)}
        />
        <div className="flex flex-col gap-[1px] justify-center">
          <StackBtn
            title="Atur Spasi Paragraf (Tanpa Spasi, Rapat, Normal, Longgar, Ganda)"
            label="Spasi Paragraf"
            hasChevron
            active={openPopover === 'docParagraphSpacing'}
            icon={<AlignVerticalSpaceAround className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('docParagraphSpacing', e.currentTarget)}
          />
          <StackBtn
            title="Efek Visual Shapes, SmartArt & Grafik"
            label="Efek"
            hasChevron
            active={openPopover === 'shapeEffects'}
            icon={<Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={(e) => togglePopover('shapeEffects', e.currentTarget)}
          />
          <StackBtn
            title="Simpan Gaya Desain Saat Ini Sebagai Default"
            label="Jadikan Default"
            icon={<Save className="w-3.5 h-3.5 text-[var(--m3-primary)]" />}
            onClick={() => onSaveDesignDefault?.()}
          />
        </div>
      </RibbonGroup>

      <RibbonGroup label="Latar Belakang Halaman">
        <BigBtn
          title="Watermark Latar Halaman (DRAFT, RAHASIA, DILARANG MENYALIN, Kustom)"
          label="Watermark"
          hasChevron
          active={openPopover === 'watermark' || Boolean(pageSetup.watermarkText || pageSetup.watermarkImageUrl)}
          icon={<Droplets className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('watermark', e.currentTarget)}
        />
        <BigBtn
          title="Warna Latar Kertas (Putih, Krem, Abu, Warna Kustom)"
          label="Warna Hal."
          hasChevron
          active={openPopover === 'pageColor' || pageSetup.pageColor !== 'white' || Boolean(pageSetup.pageColorCustomHex)}
          icon={<PaintBucket className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageColor', e.currentTarget)}
        />
        <BigBtn
          title="Batas & Bingkai Halaman (Kotak, Bayangan, 3D, Warna, Ketebalan)"
          label="Batas Hal."
          hasChevron
          active={openPopover === 'pageBorder' || pageSetup.pageBorder !== 'none'}
          icon={<Frame className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('pageBorder', e.currentTarget)}
        />
      </RibbonGroup>

      <RibbonGroup label="Template & Metadata">
        <BigBtn
          title="Buka / Tutup Form Metadata Otomatis AwanDocs"
          label="Metadata"
          active={templatePanelOpen}
          icon={<SlidersHorizontal className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onToggleTemplatePanel}
        />
        <BigBtn
          title="Pilih Preset Template Akademik (Skripsi, Makalah, Proposal, Laporan)"
          label="Template"
          icon={<LayoutTemplate className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={onOpenTemplates}
        />
        <BigBtn
          title="Lompat Cepat ke Halaman Cover, Pengesahan, Abstrak, Daftar Isi"
          label="Lompat"
          hasChevron
          active={openPopover === 'quickJump'}
          icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />}
          onClick={(e) => togglePopover('quickJump', e.currentTarget)}
        />
      </RibbonGroup>
    </>
  );
};
