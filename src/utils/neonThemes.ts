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

/**
 * Cohesive Midnight Velvet & Luminous Iris palette:
 * Subtle tonal variations of iris violet, soft orchid, slate-indigo, and whisper champagne rose-gold
 * instead of competing multi-color rainbow neons.
 */
export const NEON_CARD_THEMES: NeonCardTheme[] = [
  {
    id: 'iris',
    hex: '#9D7AFF',
    hexSecondary: '#C4B5FD',
    borderClass: 'border-white/[0.08] hover:border-[#A78BFA]/55',
    glowShadow: '0 10px 30px -16px rgba(157,122,255,0.22)',
    sideBarGradient: 'linear-gradient(180deg, #9D7AFF 0%, #C084FC 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#7C5CE0] to-[#B794F6] text-white shadow-[0_0_20px_-2px_rgba(157,122,255,0.72)]',
    titleHoverClass: 'group-hover:text-[#DDD6FE]',
    activeTextClass: 'text-[#C4B5FD]',
    surfaceTint: 'bg-gradient-to-br from-[#161026]/92 via-[#0F0B1A]/95 to-[#0B0814]/96',
    tagTextClass: 'text-[#C4B5FD]',
  },
  {
    id: 'orchid',
    hex: '#B784F7',
    hexSecondary: '#D8B4FE',
    borderClass: 'border-white/[0.08] hover:border-[#C084FC]/50',
    glowShadow: '0 10px 30px -16px rgba(192,132,252,0.2)',
    sideBarGradient: 'linear-gradient(180deg, #C084FC 0%, #9D7AFF 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#8B5CF6] to-[#C084FC] text-white shadow-[0_0_20px_-2px_rgba(192,132,252,0.68)]',
    titleHoverClass: 'group-hover:text-[#E9D5FF]',
    activeTextClass: 'text-[#D8B4FE]',
    surfaceTint: 'bg-gradient-to-br from-[#181028]/92 via-[#100B1B]/95 to-[#0B0814]/96',
    tagTextClass: 'text-[#D8B4FE]',
  },
  {
    id: 'champagne',
    hex: '#E6B29E',
    hexSecondary: '#F2C9B8',
    borderClass: 'border-white/[0.08] hover:border-[#E6B29E]/45',
    glowShadow: '0 10px 30px -16px rgba(230,178,158,0.16)',
    sideBarGradient: 'linear-gradient(180deg, #F2B8A2 0%, #9D7AFF 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#8E6BE8] to-[#D9A7C7] text-white shadow-[0_0_20px_-2px_rgba(182,140,235,0.68)]',
    titleHoverClass: 'group-hover:text-[#F5DCD1]',
    activeTextClass: 'text-[#F2C9B8]',
    surfaceTint: 'bg-gradient-to-br from-[#171022]/92 via-[#100B19]/95 to-[#0B0814]/96',
    tagTextClass: 'text-[#F2C9B8]',
  },
  {
    id: 'indigo',
    hex: '#818CF8',
    hexSecondary: '#C7D2FE',
    borderClass: 'border-white/[0.08] hover:border-[#818CF8]/50',
    glowShadow: '0 10px 30px -16px rgba(129,140,248,0.2)',
    sideBarGradient: 'linear-gradient(180deg, #818CF8 0%, #A78BFA 100%)',
    playBtnClass:
      'bg-gradient-to-tr from-[#6366F1] to-[#A78BFA] text-white shadow-[0_0_20px_-2px_rgba(129,140,248,0.68)]',
    titleHoverClass: 'group-hover:text-[#E0E7FF]',
    activeTextClass: 'text-[#C7D2FE]',
    surfaceTint: 'bg-gradient-to-br from-[#121026]/92 via-[#0E0B1B]/95 to-[#0A0814]/96',
    tagTextClass: 'text-[#C7D2FE]',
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
