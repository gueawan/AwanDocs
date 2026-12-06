import React from 'react';
import {
  BarChart2,
  BookOpen,
  Info,
  Keyboard,
  MessageSquarePlus,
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
    onOpenFeedback,
    onOpenAbout,
  } = ribbonProps;

  if (isClassic) {
    return (
                <>
                  <RibbonGroup label="Panduan">
                    <BigBtn title="Daftar Pintasan Keyboard" label="Pintasan" primary icon={<Keyboard className="w-5 h-5" />} onClick={() => onOpenHelp('shortcuts')} />
                    <BigBtn title="Panduan Cepat & Training" label="Panduan" icon={<BookOpen className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={() => onOpenHelp('guide')} />
                  </RibbonGroup>
                  <RibbonGroup label="Dukungan & Info">
                    {onOpenFeedback && <BigBtn title="Umpan Balik & Laporkan Bug" label="Umpan Balik" icon={<MessageSquarePlus className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenFeedback} />}
                    {onOpenAbout && <BigBtn title="Info Aplikasi & Install PWA" label="Info App" icon={<Info className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onOpenAbout} />}
                    <BigBtn title="Statistik Dokumen" label="Statistik" icon={<BarChart2 className="w-5 h-5 text-[var(--m3-primary)]" />} onClick={onShowStatsSummary} />
                  </RibbonGroup>
                </>
    );
  }

  return (
                <>
                  <SimpleBtn title="Pintasan Keyboard" onClick={() => onOpenHelp('shortcuts')}><Keyboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" /><span>Pintasan</span></SimpleBtn>
                  <SimpleBtn title="Panduan Cepat" onClick={() => onOpenHelp('guide')}><BookOpen className="w-3.5 h-3.5" /><span>Panduan</span></SimpleBtn>
                  {onOpenFeedback && <SimpleBtn title="Umpan Balik" onClick={onOpenFeedback}><MessageSquarePlus className="w-3.5 h-3.5" /><span>Umpan Balik</span></SimpleBtn>}
                  {onOpenAbout && <SimpleBtn title="Info App" onClick={onOpenAbout}><Info className="w-3.5 h-3.5" /><span>Info</span></SimpleBtn>}
                </>
  );
};
