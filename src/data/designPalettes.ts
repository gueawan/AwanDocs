import type { ShapeEffectPreset } from '../types/document';

export interface DocColorPalettePreset {
  id: string;
  label: string;
  labelEn: string;
  /** 6 harmonious MS Word theme accent swatches */
  swatches: [string, string, string, string, string, string];
  primary: string;
  secondary: string;
  heading: string;
  link: string;
  softBg: string;
}

export const DOC_COLOR_PALETTES: DocColorPalettePreset[] = [
  {
    id: 'office',
    label: 'Office',
    labelEn: 'Office',
    swatches: ['#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'],
    primary: '#4472C4',
    secondary: '#ED7D31',
    heading: '#2F5597',
    link: '#0563C1',
    softBg: '#EDF3FA',
  },
  {
    id: 'office-2007',
    label: 'Office 2007–2010',
    labelEn: 'Office 2007–2010',
    swatches: ['#4F81BD', '#C0504D', '#9BBB59', '#8064A2', '#4BACC6', '#F79646'],
    primary: '#4F81BD',
    secondary: '#C0504D',
    heading: '#1F497D',
    link: '#0000FF',
    softBg: '#EEF3F9',
  },
  {
    id: 'grayscale',
    label: 'Grayscale',
    labelEn: 'Grayscale',
    swatches: ['#3F3F3F', '#6B7280', '#9CA3AF', '#262626', '#525252', '#737373'],
    primary: '#3F3F3F',
    secondary: '#6B7280',
    heading: '#171717',
    link: '#404040',
    softBg: '#F4F4F5',
  },
  {
    id: 'blue-warm',
    label: 'Blue Warm',
    labelEn: 'Blue Warm',
    swatches: ['#4A66AC', '#629DD1', '#297FD5', '#7F8FA9', '#5AA2AE', '#9D90A0'],
    primary: '#4A66AC',
    secondary: '#629DD1',
    heading: '#2F467A',
    link: '#297FD5',
    softBg: '#EEF2FA',
  },
  {
    id: 'blue',
    label: 'Blue',
    labelEn: 'Blue',
    swatches: ['#0F6FC6', '#009DD9', '#0BD0D9', '#10CF9B', '#7CCA62', '#A5C249'],
    primary: '#0F6FC6',
    secondary: '#009DD9',
    heading: '#0A4E8C',
    link: '#0F6FC6',
    softBg: '#EBF5FC',
  },
  {
    id: 'blue-ii',
    label: 'Blue II',
    labelEn: 'Blue II',
    swatches: ['#4E67C8', '#5ECCF3', '#A7EA52', '#5DCEAF', '#FF8021', '#F14124'],
    primary: '#4E67C8',
    secondary: '#5ECCF3',
    heading: '#344796',
    link: '#3554B8',
    softBg: '#EEF1FB',
  },
  {
    id: 'blue-green',
    label: 'Blue Green',
    labelEn: 'Blue Green',
    swatches: ['#3494BA', '#58B6C0', '#75BDA7', '#7A8C8E', '#84ACB6', '#4E9A84'],
    primary: '#3494BA',
    secondary: '#58B6C0',
    heading: '#1F6A87',
    link: '#247BA0',
    softBg: '#ECF6F9',
  },
  {
    id: 'green',
    label: 'Green',
    labelEn: 'Green',
    swatches: ['#549E39', '#8AB833', '#C0CF3A', '#029676', '#4AB5C4', '#0989B1'],
    primary: '#549E39',
    secondary: '#029676',
    heading: '#386E25',
    link: '#027A60',
    softBg: '#EFF7EC',
  },
  {
    id: 'green-yellow',
    label: 'Green Yellow',
    labelEn: 'Green Yellow',
    swatches: ['#99CB38', '#63A537', '#37A76F', '#44C1A3', '#4EB3CF', '#51C3F9'],
    primary: '#63A537',
    secondary: '#37A76F',
    heading: '#3F7222',
    link: '#267D52',
    softBg: '#F2F8EC',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    labelEn: 'Yellow',
    swatches: ['#C29000', '#E6B800', '#F5C518', '#997300', '#D4A017', '#7C6000'],
    primary: '#B58500',
    secondary: '#D4A017',
    heading: '#7C5A00',
    link: '#996F00',
    softBg: '#FDF9E8',
  },
  {
    id: 'yellow-orange',
    label: 'Yellow Orange',
    labelEn: 'Yellow Orange',
    swatches: ['#E7AE00', '#DF8B00', '#F2992E', '#C76F00', '#B68B2E', '#8C5319'],
    primary: '#C77800',
    secondary: '#E7AE00',
    heading: '#8C5200',
    link: '#B56900',
    softBg: '#FEF6E7',
  },
  {
    id: 'orange',
    label: 'Orange',
    labelEn: 'Orange',
    swatches: ['#D85A1A', '#E6842A', '#F3A738', '#B84A14', '#8C3B10', '#C46D3B'],
    primary: '#D85A1A',
    secondary: '#E6842A',
    heading: '#9E3D0F',
    link: '#C24D12',
    softBg: '#FDF2EC',
  },
  {
    id: 'orange-red',
    label: 'Orange Red',
    labelEn: 'Orange Red',
    swatches: ['#D13D1F', '#E8682C', '#F28C38', '#A82E18', '#D9534F', '#8E2414'],
    primary: '#D13D1F',
    secondary: '#E8682C',
    heading: '#992813',
    link: '#C0351A',
    softBg: '#FDEFEB',
  },
  {
    id: 'red-orange',
    label: 'Red Orange',
    labelEn: 'Red Orange',
    swatches: ['#C4302B', '#DF5327', '#E87A35', '#9C2520', '#B8432E', '#7C1D1A'],
    primary: '#C4302B',
    secondary: '#DF5327',
    heading: '#8F1E1A',
    link: '#B52B26',
    softBg: '#FCEEEE',
  },
  {
    id: 'red',
    label: 'Red',
    labelEn: 'Red',
    swatches: ['#C00000', '#D9383A', '#A50021', '#7C0A02', '#E05A5A', '#8C1D40'],
    primary: '#B91C1C',
    secondary: '#D9383A',
    heading: '#881313',
    link: '#B91C1C',
    softBg: '#FDF0F0',
  },
  {
    id: 'red-violet',
    label: 'Red Violet',
    labelEn: 'Red Violet',
    swatches: ['#A62655', '#C93B72', '#871E48', '#6D214F', '#D45D8B', '#572146'],
    primary: '#A62655',
    secondary: '#C93B72',
    heading: '#78183D',
    link: '#9C204F',
    softBg: '#FBF0F4',
  },
  {
    id: 'violet',
    label: 'Violet',
    labelEn: 'Violet',
    swatches: ['#6E3CBC', '#8854D0', '#57309E', '#9C6ADE', '#4B2685', '#B084E8'],
    primary: '#6E3CBC',
    secondary: '#8854D0',
    heading: '#4C258C',
    link: '#6432B3',
    softBg: '#F4F0FA',
  },
  {
    id: 'violet-ii',
    label: 'Violet II',
    labelEn: 'Violet II',
    swatches: ['#5B4596', '#7C5CBF', '#4A65AD', '#3F7FBF', '#6B4E9B', '#8F6CC9'],
    primary: '#5B4596',
    secondary: '#4A65AD',
    heading: '#3E2E6E',
    link: '#4B3A85',
    softBg: '#F2F0F9',
  },
];

export interface DocEffectPresetItem {
  id: ShapeEffectPreset;
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
}

export const DOC_EFFECT_PRESETS: DocEffectPresetItem[] = [
  {
    id: 'office',
    label: 'Office',
    labelEn: 'Office',
    desc: 'Bayangan ringan modern & garis tepi bersih',
    descEn: 'Modern subtle shadow and clean border',
  },
  {
    id: 'office-2007',
    label: 'Office 2007–2010',
    labelEn: 'Office 2007–2010',
    desc: 'Bayangan jatuh klasik dengan kilau tepi tipis',
    descEn: 'Classic drop shadow with subtle edge highlight',
  },
  {
    id: 'subtle-solids',
    label: 'Subtle Solids',
    labelEn: 'Subtle Solids',
    desc: 'Permukaan solid datar tanpa bayangan berlebih',
    descEn: 'Clean flat solid surface with matte edges',
  },
  {
    id: 'banded-edges',
    label: 'Banded Edges',
    labelEn: 'Banded Edges',
    desc: 'Garis tepi ganda berlapis aksen tema',
    descEn: 'Layered double-banded accent border',
  },
  {
    id: 'smokey-glass',
    label: 'Smokey Glass',
    labelEn: 'Smokey Glass',
    desc: 'Efek kaca gelap transparan dengan bayangan dalam',
    descEn: 'Smoky translucent glass tint with deep shadow',
  },
  {
    id: 'glow-edge',
    label: 'Glow Edge',
    labelEn: 'Glow Edge',
    desc: 'Cahaya tepi bercahaya mengikuti warna aksen',
    descEn: 'Luminous outer glow matching accent color',
  },
  {
    id: 'grunge-texture',
    label: 'Grunge Texture',
    labelEn: 'Grunge Texture',
    desc: 'Garis tepi bertekstur kasar dan bayangan offset',
    descEn: 'Textured rough edge border with offset shadow',
  },
  {
    id: 'frosted-glass',
    label: 'Frosted Glass',
    labelEn: 'Frosted Glass',
    desc: 'Kaca buram lembut dengan tepi putih tipis',
    descEn: 'Soft frosted glass look with crisp white edge',
  },
  {
    id: 'top-shadow',
    label: 'Top Shadow',
    labelEn: 'Top Shadow',
    desc: 'Bayangan lembut mengarah ke sisi atas objek',
    descEn: 'Soft shadow cast toward the upper edge',
  },
  {
    id: 'inset',
    label: 'Inset',
    labelEn: 'Inset',
    desc: 'Efek cekung ke dalam (inner bevel shadow)',
    descEn: 'Recessed inner bevel shadow appearance',
  },
  {
    id: 'milk-glass',
    label: 'Milk Glass',
    labelEn: 'Milk Glass',
    desc: 'Kilau putih susu lembut dan kontras halus',
    descEn: 'Milky translucent sheen with soft contrast',
  },
  {
    id: 'riblet',
    label: 'Riblet',
    labelEn: 'Riblet',
    desc: 'Bingkai beralur ridge ganda yang tegas',
    descEn: 'Crisp grooved ridge frame border',
  },
  {
    id: 'reflection',
    label: 'Reflection',
    labelEn: 'Reflection',
    desc: 'Pantulan cermin halus di bagian bawah objek',
    descEn: 'Subtle mirror reflection beneath objects',
  },
  {
    id: 'extreme-shadow',
    label: 'Extreme Shadow',
    labelEn: 'Extreme Shadow',
    desc: 'Bayangan jatuh dalam dan dramatis',
    descEn: 'Deep dramatic elevated drop shadow',
  },
  {
    id: 'glossy',
    label: 'Glossy',
    labelEn: 'Glossy',
    desc: 'Kilau kaca mengilap di sisi atas dengan kontras tinggi',
    descEn: 'High-gloss specular top sheen with rich depth',
  },
];

export function computeSoftTintHex(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#F3F6FA';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Mix 91% white + 9% accent for crisp light tint background
  const mix = (ch: number) => Math.round(255 * 0.91 + ch * 0.09);
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`.toUpperCase();
}
