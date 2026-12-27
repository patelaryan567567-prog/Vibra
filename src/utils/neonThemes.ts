export interface NeonCardTheme {
  id: string;
  hex: string;
  hexSecondary: string;
  borderClass: string;
  glowShadow: string;
  sideBarGradient: string;
  playBtnClass: string;
  titleHoverClass: string;
  activeTextClass: string;
  surfaceTint: string;
  tagTextClass: string;
}

export const NEON_CARD_THEMES: NeonCardTheme[] = [
  {
    id: 'magenta',
    hex: '#FF2E97',
    hexSecondary: '#FF85C0',
    borderClass: 'border-[#FF2E97]/45 hover:border-[#FF55B8]/85',
    glowShadow:
      '0 0 18px -6px rgba(255,46,151,0.55), inset 0 0 16px -10px rgba(255,46,151,0.4)',
    sideBarGradient: 'linear-gradient(180deg, #FF2E97 0%, #FFBE0B 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#FF2E97] to-[#FF7A18] text-white shadow-[0_0_16px_rgba(255,46,151,0.75)]',
    titleHoverClass: 'group-hover:text-[#FF85C0]',
    activeTextClass: 'text-[#FF85C0]',
    surfaceTint: 'bg-gradient-to-br from-[#230C2A]/95 via-[#130B22]/96 to-[#0E091A]/96',
    tagTextClass: 'text-[#FF85C0]',
  },
  {
    id: 'cyan',
    hex: '#00F5FF',
    hexSecondary: '#67E8F9',
    borderClass: 'border-[#00F5FF]/42 hover:border-[#00F5FF]/85',
    glowShadow:
      '0 0 18px -6px rgba(0,245,255,0.52), inset 0 0 16px -10px rgba(0,245,255,0.38)',
    sideBarGradient: 'linear-gradient(180deg, #00F5FF 0%, #00F5A0 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#00D4FF] to-[#00F5A0] text-[#051018] shadow-[0_0_16px_rgba(0,245,255,0.72)]',
    titleHoverClass: 'group-hover:text-[#7EF9FF]',
    activeTextClass: 'text-[#7EF9FF]',
    surfaceTint: 'bg-gradient-to-br from-[#081F2D]/95 via-[#0F1028]/96 to-[#0C091A]/96',
    tagTextClass: 'text-[#67E8F9]',
  },
  {
    id: 'gold',
    hex: '#FFBE0B',
    hexSecondary: '#FFE066',
    borderClass: 'border-[#FFBE0B]/45 hover:border-[#FFE066]/85',
    glowShadow:
      '0 0 18px -6px rgba(255,190,11,0.52), inset 0 0 16px -10px rgba(255,190,11,0.38)',
    sideBarGradient: 'linear-gradient(180deg, #FFE066 0%, #FF5400 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#FFBE0B] to-[#FF5400] text-[#190A02] shadow-[0_0_16px_rgba(255,190,11,0.72)]',
    titleHoverClass: 'group-hover:text-[#FFE066]',
    activeTextClass: 'text-[#FFE066]',
    surfaceTint: 'bg-gradient-to-br from-[#271808]/95 via-[#180D20]/96 to-[#0D091A]/96',
    tagTextClass: 'text-[#FFD166]',
  },
  {
    id: 'emerald',
    hex: '#00F5A0',
    hexSecondary: '#6EE7B7',
    borderClass: 'border-[#00F5A0]/42 hover:border-[#00F5A0]/85',
    glowShadow:
      '0 0 18px -6px rgba(0,245,160,0.5), inset 0 0 16px -10px rgba(0,245,160,0.36)',
    sideBarGradient: 'linear-gradient(180deg, #00F5A0 0%, #00D4FF 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#00F5A0] to-[#10B981] text-[#031710] shadow-[0_0_16px_rgba(0,245,160,0.7)]',
    titleHoverClass: 'group-hover:text-[#6EE7B7]',
    activeTextClass: 'text-[#6EE7B7]',
    surfaceTint: 'bg-gradient-to-br from-[#07211B]/95 via-[#0E1124]/96 to-[#0B091A]/96',
    tagTextClass: 'text-[#6EE7B7]',
  },
  {
    id: 'violet',
    hex: '#C084FC',
    hexSecondary: '#E879F9',
    borderClass: 'border-[#C084FC]/45 hover:border-[#E879F9]/85',
    glowShadow:
      '0 0 18px -6px rgba(192,132,252,0.55), inset 0 0 16px -10px rgba(192,132,252,0.4)',
    sideBarGradient: 'linear-gradient(180deg, #A855F7 0%, #FF2E97 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#A855F7] to-[#EC4899] text-white shadow-[0_0_16px_rgba(192,132,252,0.75)]',
    titleHoverClass: 'group-hover:text-[#E879F9]',
    activeTextClass: 'text-[#E879F9]',
    surfaceTint: 'bg-gradient-to-br from-[#1E0E32]/95 via-[#130C24]/96 to-[#0C0818]/96',
    tagTextClass: 'text-[#D8B4FE]',
  },
  {
    id: 'coral',
    hex: '#FF5400',
    hexSecondary: '#FF9E64',
    borderClass: 'border-[#FF5400]/45 hover:border-[#FF7A18]/85',
    glowShadow:
      '0 0 18px -6px rgba(255,84,0,0.55), inset 0 0 16px -10px rgba(255,84,0,0.38)',
    sideBarGradient: 'linear-gradient(180deg, #FF5400 0%, #FF2E97 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#FF5400] to-[#FF2E97] text-white shadow-[0_0_16px_rgba(255,84,0,0.72)]',
    titleHoverClass: 'group-hover:text-[#FF9E64]',
    activeTextClass: 'text-[#FF9E64]',
    surfaceTint: 'bg-gradient-to-br from-[#2B100A]/95 via-[#1A0D20]/96 to-[#0D091A]/96',
    tagTextClass: 'text-[#FF9E64]',
  },
];

export function getNeonThemeByKey(key: string, fallbackIndex = 0): NeonCardTheme {
  if (!key) {
    return NEON_CARD_THEMES[Math.abs(fallbackIndex) % NEON_CARD_THEMES.length];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return NEON_CARD_THEMES[Math.abs(hash + fallbackIndex) % NEON_CARD_THEMES.length];
}
