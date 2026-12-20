import type { TimerTheme } from '../types/rubik';

export function getThemeClasses(theme: TimerTheme) {
  const isNight = theme === 'night';
  return {
    isNight,
    textPrimary: isNight ? 'text-[#EAE3D5]' : 'text-[#4A3F35]',
    textMuted: isNight ? 'text-[#A8B4C2]' : 'text-[#7A6C5D]',
    card: isNight
      ? 'bg-[#26303D]/92 border-[#3A4858] shadow-[0_6px_22px_rgba(0,0,0,0.24)]'
      : 'bg-[#FAF6EE]/92 border-[#E2D8C5] shadow-[0_6px_20px_rgba(74,63,53,0.06)]',
    cardSolid: isNight
      ? 'bg-[#232C38] border-[#3A4858] shadow-xl'
      : 'bg-[#FFFDF8] border-[#E2D8C5] shadow-xl',
    pill: isNight
      ? 'bg-[#2F3B4A]/90 border-[#3F4E60] text-[#EAE3D5] hover:bg-[#384658]'
      : 'bg-[#F3ECE0]/90 border-[#DFD3BF] text-[#4A3F35] hover:bg-[#EAE0CF]',
    input: isNight
      ? 'bg-[#1A222D] border-[#3A4858] text-[#EAE3D5] placeholder-[#7B8B9E] focus:border-[#8FB6C4]'
      : 'bg-[#FFFDF9] border-[#DCD0BC] text-[#4A3F35] placeholder-[#9D8E7E] focus:border-[#6E8F6A]',
    accentSage: isNight ? 'bg-[#6E8F6A] text-[#FAF6EE]' : 'bg-[#6E8F6A] text-[#FAF6EE]',
    badgeSage: isNight
      ? 'bg-[#6E8F6A]/20 text-[#9FC49A] border-[#6E8F6A]/40'
      : 'bg-[#6E8F6A]/15 text-[#466343] border-[#6E8F6A]/30',
    badgeSky: isNight
      ? 'bg-[#8FB6C4]/20 text-[#A7CCD9] border-[#8FB6C4]/40'
      : 'bg-[#8FB6C4]/20 text-[#3F6B7A] border-[#8FB6C4]/40',
    badgeSunset: isNight
      ? 'bg-[#E09F7D]/20 text-[#F0B89A] border-[#E09F7D]/40'
      : 'bg-[#E09F7D]/20 text-[#995736] border-[#E09F7D]/40',
  };
}
