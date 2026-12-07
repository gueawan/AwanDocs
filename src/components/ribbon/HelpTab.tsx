import React from 'react';
import {
  BarChart2,
  Bug,
  Compass,
  Info,
  Keyboard,
  Sparkles,
} from 'lucide-react';
import {
  RibbonTabRuntimeProps,
  RibbonGroup,
  BigBtn,
  SimpleBtn,
} from './RibbonControls';

export const HelpTab: React.FC<RibbonTabRuntimeProps> = ({
  ribbonProps,
  isClassic,
}) => {
  const {
    onShowStatsSummary,
    onOpenHelp,
  } = ribbonProps;

  if (isClassic) {
    return (
      <>
        <RibbonGroup label="Panduan">
          <BigBtn
            title="Daftar Pintasan Keyboard Interaktif (Cari Pintasan)"
            label="Pintasan"
            primary
            icon={<Keyboard className="w-5 h-5" />}
            onClick={() => onOpenHelp('shortcuts')}
          />
          <BigBtn
            title="Tur Panduan Interaktif AwanDocs (Take a Tour)"
            label="Tur Panduan"
            icon={<Compass className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('tour')}
          />
          <BigBtn
            title="Catatan Rilis & Pembaruan Terbaru (What's New)"
            label="Catatan Rilis"
            icon={<Sparkles className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('whats-new')}
          />
        </RibbonGroup>
        <RibbonGroup label="Dukungan & Info">
          <BigBtn
            title="Lapor Bug / Masukan di GitHub Issues"
            label="Lapor Bug"
            icon={<Bug className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('bug-report')}
          />
          <BigBtn
            title="Tentang AwanDocs & Privasi Lokal"
            label="Info App"
            icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={() => onOpenHelp('about')}
          />
          <BigBtn
            title="Statistik Dokumen Detail"
            label="Statistik"
            icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />}
            onClick={onShowStatsSummary}
          />
        </RibbonGroup>
      </>
    );
  }

  return (
    <>
      <SimpleBtn title="Daftar Pintasan Keyboard" onClick={() => onOpenHelp('shortcuts')}>
        <Keyboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>Pintasan</span>
      </SimpleBtn>
      <SimpleBtn title="Tur Panduan Interaktif" onClick={() => onOpenHelp('tour')}>
        <Compass className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>Tur</span>
      </SimpleBtn>
      <SimpleBtn title="Catatan Rilis" onClick={() => onOpenHelp('whats-new')}>
        <Sparkles className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
        <span>Rilis</span>
      </SimpleBtn>
      <SimpleBtn title="Lapor Bug / Masukan" onClick={() => onOpenHelp('bug-report')}>
        <Bug className="w-3.5 h-3.5" />
        <span>Lapor Bug</span>
      </SimpleBtn>
      <SimpleBtn title="Tentang AwanDocs" onClick={() => onOpenHelp('about')}>
        <Info className="w-3.5 h-3.5" />
        <span>Info</span>
      </SimpleBtn>
    </>
  );
};
