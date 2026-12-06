/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface EraVisualTheme {
  id: string;
  eraTag: string;
  motifLabel: string;
  accentHex: string;
  secondaryHex: string;
  bandBgClass: string;
  sheetClass: string;
  sheetBorderClass: string;
  headerStripClass: string;
  calloutBgClass: string;
  calloutTextClass: string;
  labelClass: string;
  dividerClass: string;
  titleColorClass: string;
  bodyColorClass: string;
  isScientificModern: boolean;
}

const ERA_THEMES: Record<string, EraVisualTheme> = {
  egipto: {
    id: 'egipto',
    eraTag: 'Reliquia Solar del Nilo',
    motifLabel: 'Dorado solar · Lapislázuli · Arena',
    accentHex: '#D4AC62',
    secondaryHex: '#83D9D1',
    bandBgClass:
      'bg-gradient-to-br from-[#162744]/95 via-[#1C3358]/92 to-[#27394F]/92 border-[#D4AC62]/45',
    sheetClass:
      'bg-gradient-to-b from-[#F5ECDA] via-[#F2EADB] to-[#EADCC0] border-[#C89B3C]/45',
    sheetBorderClass: 'border-[#C89B3C]/45',
    headerStripClass: 'border-[#C89B3C]/28',
    calloutBgClass: 'bg-[#1D355C]/8 border-[#2B4E82]/28',
    calloutTextClass: 'text-[#1E314D]',
    labelClass: 'font-serif font-bold text-[11px] uppercase tracking-wider text-[#6D5021]',
    dividerClass: 'divide-[#B89246]/24',
    titleColorClass: 'text-[#1C2333]',
    bodyColorClass: 'text-[#2D2A24]',
    isScientificModern: false,
  },
  roma: {
    id: 'roma',
    eraTag: 'Códice de las Termas',
    motifLabel: 'Marfil · Mármol · Rojo pompeyano · Oro',
    accentHex: '#D4AC62',
    secondaryHex: '#D98583',
    bandBgClass:
      'bg-gradient-to-br from-[#231D29]/95 via-[#2B222D]/92 to-[#3A2227]/90 border-[#D4AC62]/45',
    sheetClass:
      'bg-gradient-to-b from-[#F6F1E9] via-[#F1EAE0] to-[#E8DFD2] border-[#9E4543]/38',
    sheetBorderClass: 'border-[#9E4543]/38',
    headerStripClass: 'border-[#9E4543]/24',
    calloutBgClass: 'bg-[#9E3B39]/7 border-[#9E3B39]/25',
    calloutTextClass: 'text-[#4A2222]',
    labelClass: 'font-serif font-bold text-[11px] uppercase tracking-wider text-[#7C3432]',
    dividerClass: 'divide-[#9E4543]/20',
    titleColorClass: 'text-[#23191A]',
    bodyColorClass: 'text-[#352B2B]',
    isScientificModern: false,
  },
  renacimiento: {
    id: 'renacimiento',
    eraTag: 'Manuscrito de la Botica',
    motifLabel: 'Vino · Cobre · Azul profundo · Marfil',
    accentHex: '#C9835B',
    secondaryHex: '#B9ACDF',
    bandBgClass:
      'bg-gradient-to-br from-[#1B1D34]/95 via-[#26233E]/92 to-[#3A1E2B]/90 border-[#C9835B]/45',
    sheetClass:
      'bg-gradient-to-b from-[#F4ECE1] via-[#EFE4D6] to-[#E5D7C5] border-[#8A4A36]/42',
    sheetBorderClass: 'border-[#8A4A36]/42',
    headerStripClass: 'border-[#8A4A36]/26',
    calloutBgClass: 'bg-[#6F2634]/8 border-[#6F2634]/25',
    calloutTextClass: 'text-[#461E28]',
    labelClass: 'font-serif font-bold text-[11px] uppercase tracking-wider text-[#6F332B]',
    dividerClass: 'divide-[#8A4A36]/22',
    titleColorClass: 'text-[#211822]',
    bodyColorClass: 'text-[#33262A]',
    isScientificModern: false,
  },
  siglo20: {
    id: 'siglo20',
    eraTag: 'Archivo Clínico Retro',
    motifLabel: 'Verde salvia · Azul petróleo · Crema',
    accentHex: '#83D9D1',
    secondaryHex: '#6BBF9B',
    bandBgClass:
      'bg-gradient-to-br from-[#172838]/95 via-[#213D4E]/92 to-[#224344]/90 border-[#83D9D1]/40',
    sheetClass:
      'dt-retro-archive-surface border-[#3E6A75]/40',
    sheetBorderClass: 'border-[#3E6A75]/40',
    headerStripClass: 'border-[#3E6A75]/26',
    calloutBgClass: 'bg-[#29475A]/8 border-[#29475A]/26',
    calloutTextClass: 'text-[#1E3947]',
    labelClass: 'font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5962]',
    dividerClass: 'divide-[#3E6A75]/20',
    titleColorClass: 'text-[#162934]',
    bodyColorClass: 'text-[#253B45]',
    isScientificModern: true,
  },
  actualidad: {
    id: 'actualidad',
    eraTag: 'Expediente Dermatológico',
    motifLabel: 'Azul clínico · Blanco perla · Turquesa · Plata',
    accentHex: '#83D9D1',
    secondaryHex: '#B9ACDF',
    bandBgClass:
      'bg-gradient-to-br from-[#132338]/95 via-[#1C3852]/92 to-[#1D4858]/90 border-[#83D9D1]/45',
    sheetClass:
      'dt-dossier-surface border-[#5E8299]/42',
    sheetBorderClass: 'border-[#5E8299]/42',
    headerStripClass: 'border-[#5E8299]/24',
    calloutBgClass: 'bg-[#83D9D1]/12 border-[#3C7C91]/28',
    calloutTextClass: 'text-[#173647]',
    labelClass: 'font-serif font-bold text-[11px] uppercase tracking-wider text-[#2B5972]',
    dividerClass: 'divide-[#68899E]/22',
    titleColorClass: 'text-[#132433]',
    bodyColorClass: 'text-[#213544]',
    isScientificModern: true,
  },
};

export function getEraVisualTheme(eraId: string): EraVisualTheme {
  return ERA_THEMES[eraId] ?? ERA_THEMES.egipto;
}
