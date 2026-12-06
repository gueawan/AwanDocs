import React from 'react';
import {
  BarChart3,
  Bookmark,
  Boxes,
  CalendarDays,
  Camera,
  FileInput,
  FilePlus,
  FilePlus2,
  FileText,
  GitCompareArrows,
  Hash,
  ImagePlus,
  Link2,
  MessageSquarePlus,
  Network,
  Omega,
  PanelBottom,
  PanelTop,
  PenTool,
  SeparatorHorizontal,
  Shapes,
  Sigma,
  Sparkles,
  Table2,
  TextQuote,
  Type,
  UserCheck,
  Video,
  Wand2,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  StackBtn,
  SimpleBtn,
  SimpleDivider,
} from './RibbonControls';

export const InsertTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
  openPopover,
  togglePopover,
}) => {
  const {
    disabledFormatting = false,
    onInsertPageBreak,
    onInsertBlankPage,
    onOpenInsertImage,
    onOpenInsertIcon,
    onOpenInsertSmartArt,
    onOpenInsertChart,
    onOpenInsertVideo,
    onInsertTextBox,
    onToggleDropCap,
    onOpenSignatureLine,
    onOpenESignature,
    onOpenInsertHyperlink,
    onOpenInsertBookmark,
    onOpenCrossReference,
    onOpenInsertEquation,
    onInsertCurrentDate,
    onFocusHeader,
    onFocusFooter,
    onOpenNewComment,
    onOpenIsometricAssets,
    onCaptureScreenshot,
    onInsertTextFromFile,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Halaman">
                    <BigBtn title="Galeri Cover Page" label="Cover" hasChevron active={openPopover === 'coverGallery'} icon={<FileText className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('coverGallery', e.currentTarget)} />
                    <div className="flex flex-col justify-center gap-0.5">
                      <StackBtn title="Sisipkan Halaman Kosong" label="Hal. Kosong" disabled={disabledFormatting} icon={<FilePlus className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertBlankPage} />
                      <StackBtn title="Pemisah Halaman (Ctrl+Enter)" label="Page Break" disabled={disabledFormatting} icon={<SeparatorHorizontal className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onInsertPageBreak} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Tabel">
                    <BigBtn title="Sisipkan Tabel (Grid 10×8)" label="Tabel" hasChevron disabled={disabledFormatting} active={openPopover === 'tableGrid'} icon={<Table2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('tableGrid', e.currentTarget)} />
                  </RibbonGroup>

                  <RibbonGroup label="Ilustrasi">
                    <BigBtn title="Sisipkan Gambar" label="Gambar" disabled={disabledFormatting} icon={<ImagePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertImage} />
                    <BigBtn title="Galeri Shapes SVG" label="Bentuk" hasChevron disabled={disabledFormatting} active={openPopover === 'shapes'} icon={<Shapes className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('shapes', e.currentTarget)} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Galeri Ikon Vektor SVG" label="Ikon Vektor" disabled={disabledFormatting} icon={<Sparkles className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertIcon} />
                      <StackBtn title="SmartArt Diagram Builder" label="SmartArt" disabled={disabledFormatting} icon={<Network className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertSmartArt} />
                      <StackBtn title="Generator Grafik SVG" label="Grafik" disabled={disabledFormatting} icon={<BarChart3 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertChart} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      {onOpenIsometricAssets && (
                        <StackBtn title="3D / Vektor Aset Isometrik" label="3D Aset" disabled={disabledFormatting} icon={<Boxes className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenIsometricAssets} />
                      )}
                      {onCaptureScreenshot && (
                        <StackBtn title="Tangkap Layar / Screenshot" label="Screenshot" disabled={disabledFormatting} icon={<Camera className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onCaptureScreenshot} />
                      )}
                      <StackBtn title="Kartu Video Online" label="Video" disabled={disabledFormatting} icon={<Video className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertVideo} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Tautan & Komentar">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Sisipkan Hyperlink (Ctrl+K)" label="Hyperlink" disabled={disabledFormatting} icon={<Link2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertHyperlink} />
                      <StackBtn title="Penanda Bagian (Bookmark)" label="Bookmark" disabled={disabledFormatting} icon={<Bookmark className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenInsertBookmark} />
                      <StackBtn title="Rujuk Silang (Cross-Reference)" label="Rujuk Silang" disabled={disabledFormatting} icon={<GitCompareArrows className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenCrossReference} />
                    </div>
                    <BigBtn title="Komentar Baru" label="Komentar" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenNewComment} />
                  </RibbonGroup>

                  <RibbonGroup label="Header & Footer">
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Edit Header Halaman" label="Header" icon={<PanelTop className="w-3 h-3" />} onClick={onFocusHeader} />
                      <StackBtn title="Edit Footer Halaman" label="Footer" icon={<PanelBottom className="w-3 h-3" />} onClick={onFocusFooter} />
                      <StackBtn title="Format & Posisi Nomor Halaman" label="No. Hal." hasChevron active={openPopover === 'pageNum'} icon={<Hash className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('pageNum', e.currentTarget)} />
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Teks & TTD">
                    <BigBtn title="Sisipkan Kotak Teks" label="Kotak Teks" disabled={disabledFormatting} icon={<TextQuote className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onInsertTextBox} />
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Quick Parts Akademik" label="Quick Parts" hasChevron disabled={disabledFormatting} active={openPopover === 'quickParts'} icon={<FilePlus2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('quickParts', e.currentTarget)} />
                      <StackBtn title="WordArt (6 Gaya)" label="WordArt" hasChevron disabled={disabledFormatting} active={openPopover === 'wordArt'} icon={<Wand2 className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('wordArt', e.currentTarget)} />
                      <StackBtn title="Drop Cap Awal Paragraf" label="Drop Cap" disabled={disabledFormatting} icon={<Type className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onToggleDropCap} />
                    </div>
                    <div className="flex flex-col justify-between h-[62px]">
                      <StackBtn title="Garis Tanda Tangan Resmi" label="Garis TTD" disabled={disabledFormatting} icon={<UserCheck className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenSignatureLine} />
                      <StackBtn title="Kanvas TTD Digital (eSignature)" label="TTD Digital" disabled={disabledFormatting} icon={<PenTool className="w-3 h-3 text-[var(--m3-primary)]" />} onClick={onOpenESignature} />
                      <div className="flex items-center gap-0.5">
                        <StackBtn title="Tanggal Hari Ini" label="Tgl" disabled={disabledFormatting} icon={<CalendarDays className="w-3 h-3" />} onClick={onInsertCurrentDate} />
                        {onInsertTextFromFile && (
                          <StackBtn title="Objek: Sisip Teks dari File" label="Objek" disabled={disabledFormatting} icon={<FileInput className="w-3 h-3" />} onClick={onInsertTextFromFile} />
                        )}
                      </div>
                    </div>
                  </RibbonGroup>

                  <RibbonGroup label="Simbol">
                    <BigBtn title="Sisipkan Rumus Matematika" label="Rumus" disabled={disabledFormatting} icon={<Sigma className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenInsertEquation} />
                    <BigBtn title="Sisipkan Simbol & Transliterasi Arab" label="Simbol" hasChevron disabled={disabledFormatting} active={openPopover === 'symbol'} icon={<Omega className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={(e) => togglePopover('symbol', e.currentTarget)} />
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Cover Page" active={openPopover === 'coverGallery'} onClick={(e) => togglePopover('coverGallery', e.currentTarget)}><FileText className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Cover</span></SimpleBtn>
                  <SimpleBtn title="Hal. Kosong" disabled={disabledFormatting} onClick={onInsertBlankPage}><FilePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Page Break" disabled={disabledFormatting} onClick={onInsertPageBreak}><SeparatorHorizontal className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Tabel" disabled={disabledFormatting} active={openPopover === 'tableGrid'} onClick={(e) => togglePopover('tableGrid', e.currentTarget)}><Table2 className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Tabel</span></SimpleBtn>
                  <SimpleBtn title="Gambar" disabled={disabledFormatting} onClick={onOpenInsertImage}><ImagePlus className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Gambar</span></SimpleBtn>
                  <SimpleBtn title="Bentuk" disabled={disabledFormatting} active={openPopover === 'shapes'} onClick={(e) => togglePopover('shapes', e.currentTarget)}><Shapes className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Bentuk</span></SimpleBtn>
                  <SimpleBtn title="Ikon" disabled={disabledFormatting} onClick={onOpenInsertIcon}><Sparkles className="w-3.5 h-3.5" /><span>Ikon</span></SimpleBtn>
                  {onOpenIsometricAssets && <SimpleBtn title="3D Aset" disabled={disabledFormatting} onClick={onOpenIsometricAssets}><Boxes className="w-3.5 h-3.5" /><span>3D</span></SimpleBtn>}
                  <SimpleBtn title="SmartArt" disabled={disabledFormatting} onClick={onOpenInsertSmartArt}><Network className="w-3.5 h-3.5" /><span>SmartArt</span></SimpleBtn>
                  <SimpleBtn title="Grafik" disabled={disabledFormatting} onClick={onOpenInsertChart}><BarChart3 className="w-3.5 h-3.5" /><span>Grafik</span></SimpleBtn>
                  {onCaptureScreenshot && <SimpleBtn title="Screenshot" disabled={disabledFormatting} onClick={onCaptureScreenshot}><Camera className="w-3.5 h-3.5" /></SimpleBtn>}
                  <SimpleBtn title="Video Online" disabled={disabledFormatting} onClick={onOpenInsertVideo}><Video className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Hyperlink" disabled={disabledFormatting} onClick={onOpenInsertHyperlink}><Link2 className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Bookmark" disabled={disabledFormatting} onClick={onOpenInsertBookmark}><Bookmark className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Rujuk Silang" disabled={disabledFormatting} onClick={onOpenCrossReference}><GitCompareArrows className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Komentar" onClick={onOpenNewComment}><MessageSquarePlus className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleDivider />
                  <SimpleBtn title="Header" onClick={onFocusHeader}><PanelTop className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Footer" onClick={onFocusFooter}><PanelBottom className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="No. Halaman" active={openPopover === 'pageNum'} onClick={(e) => togglePopover('pageNum', e.currentTarget)}><Hash className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Kotak Teks" disabled={disabledFormatting} onClick={onInsertTextBox}><TextQuote className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Quick Parts" disabled={disabledFormatting} active={openPopover === 'quickParts'} onClick={(e) => togglePopover('quickParts', e.currentTarget)}><span>Quick Parts</span></SimpleBtn>
                  <SimpleBtn title="WordArt" disabled={disabledFormatting} active={openPopover === 'wordArt'} onClick={(e) => togglePopover('wordArt', e.currentTarget)}><span>WordArt</span></SimpleBtn>
                  <SimpleBtn title="Garis TTD" disabled={disabledFormatting} onClick={onOpenSignatureLine}><UserCheck className="w-3.5 h-3.5" /><span>TTD</span></SimpleBtn>
                  <SimpleBtn title="TTD Digital" disabled={disabledFormatting} onClick={onOpenESignature}><PenTool className="w-3.5 h-3.5" /><span>eSign</span></SimpleBtn>
                  <SimpleBtn title="Rumus" disabled={disabledFormatting} onClick={onOpenInsertEquation}><Sigma className="w-3.5 h-3.5" /></SimpleBtn>
                  <SimpleBtn title="Simbol" disabled={disabledFormatting} active={openPopover === 'symbol'} onClick={(e) => togglePopover('symbol', e.currentTarget)}><Omega className="w-3.5 h-3.5" /></SimpleBtn>
                </>
  );
};
