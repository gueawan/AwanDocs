import type React from 'react';

export type QuickPartKind = 'keaslian' | 'pengesahan' | 'abstrak_box' | 'kop_surat';
export type WordArtStyleId =
  | 'ocean-grad'
  | 'classic-shadow'
  | 'clean-outline'
  | 'emerald-accent'
  | 'maroon-banner'
  | 'amber-editorial';

export const WORDART_STYLES: Array<{
  id: WordArtStyleId;
  label: string;
  previewStyle: React.CSSProperties;
  inlineCss: string;
}> = [
  {
    id: 'ocean-grad',
    label: 'Gradien Samudra',
    previewStyle: {
      background: 'linear-gradient(90deg, #0B57D0 0%, #0EA5E9 100%)',
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      fontWeight: 800,
    },
    inlineCss:
      'font-size:24pt;font-weight:800;letter-spacing:0.02em;text-align:center;color:#0B57D0;background:linear-gradient(90deg,#0B57D0 0%,#0EA5E9 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;',
  },
  {
    id: 'classic-shadow',
    label: 'Bayangan Klasik',
    previewStyle: {
      color: '#111827',
      fontWeight: 800,
      textShadow: '2px 2px 0px #CBD5E1',
    },
    inlineCss:
      'font-size:24pt;font-weight:800;letter-spacing:0.03em;text-align:center;color:#111827;text-shadow:2px 2px 0px #CBD5E1;',
  },
  {
    id: 'clean-outline',
    label: 'Garis Tepi (Outline)',
    previewStyle: {
      color: '#FFFFFF',
      WebkitTextStroke: '1.5px #0B57D0',
      fontWeight: 900,
    },
    inlineCss:
      'font-size:24pt;font-weight:900;letter-spacing:0.04em;text-align:center;color:#0B57D0;-webkit-text-stroke:1.2px #0B57D0;text-shadow:1px 1px 0px #E2E8F0;',
  },
  {
    id: 'emerald-accent',
    label: 'Aksen Zamrud',
    previewStyle: {
      color: '#146C2E',
      fontWeight: 800,
      borderBottom: '3px solid #146C2E',
    },
    inlineCss:
      'font-size:22pt;font-weight:800;text-align:center;color:#146C2E;border-bottom:3px solid #146C2E;padding-bottom:4pt;display:inline-block;',
  },
  {
    id: 'maroon-banner',
    label: 'Pita Marun Resmi',
    previewStyle: {
      backgroundColor: '#7F1D1D',
      color: '#FFFFFF',
      fontWeight: 700,
      padding: '2px 8px',
      borderRadius: '4px',
    },
    inlineCss:
      'font-size:20pt;font-weight:700;text-align:center;color:#FFFFFF;background-color:#7F1D1D;padding:6pt 16pt;border-radius:6px;display:inline-block;',
  },
  {
    id: 'amber-editorial',
    label: 'Editorial Emas',
    previewStyle: {
      color: '#92400E',
      fontWeight: 800,
      fontStyle: 'italic',
      textShadow: '1px 1px 0px #FDE68A',
    },
    inlineCss:
      'font-size:24pt;font-weight:800;font-style:italic;text-align:center;color:#92400E;text-shadow:1px 1px 0px #FDE68A;',
  },
];
