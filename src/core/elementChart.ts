import type { ElementType, WeatherType } from './types';

export function getElementMultiplier(attacker: ElementType, defender: ElementType): number {
  if (attacker === 'None' || defender === 'None' || attacker === 'Heart' || defender === 'Heart') {
    return 1.0;
  }

  // Hỏa > Mộc > Thủy > Hỏa
  if (attacker === 'Fire' && defender === 'Wood') return 1.5;
  if (attacker === 'Wood' && defender === 'Water') return 1.5;
  if (attacker === 'Water' && defender === 'Fire') return 1.5;

  if (attacker === 'Wood' && defender === 'Fire') return 0.75;
  if (attacker === 'Water' && defender === 'Wood') return 0.75;
  if (attacker === 'Fire' && defender === 'Water') return 0.75;

  // Quang <-> Ám cùng gây 1.5x lên nhau
  if ((attacker === 'Light' && defender === 'Dark') || (attacker === 'Dark' && defender === 'Light')) {
    return 1.5;
  }

  return 1.0;
}

export function getWeatherMultiplier(attacker: ElementType, weather: WeatherType): number {
  if (weather === 'SoutheastWind' && attacker === 'Fire') {
    return 1.3;
  }
  return 1.0;
}

export const ELEMENT_META: Record<
  ElementType,
  { label: string; bg: string; border: string; glow: string; text: string; symbol: string }
> = {
  Fire: {
    label: 'Hỏa',
    bg: 'from-red-500 to-orange-700',
    border: 'border-orange-300',
    glow: 'shadow-red-500/50',
    text: 'text-red-300',
    symbol: '火',
  },
  Wood: {
    label: 'Mộc',
    bg: 'from-emerald-500 to-green-700',
    border: 'border-emerald-300',
    glow: 'shadow-emerald-500/50',
    text: 'text-emerald-300',
    symbol: '木',
  },
  Water: {
    label: 'Thủy',
    bg: 'from-sky-400 to-blue-700',
    border: 'border-sky-200',
    glow: 'shadow-sky-500/50',
    text: 'text-sky-300',
    symbol: '水',
  },
  Light: {
    label: 'Quang',
    bg: 'from-amber-300 to-yellow-600',
    border: 'border-yellow-100',
    glow: 'shadow-amber-400/50',
    text: 'text-amber-300',
    symbol: '光',
  },
  Dark: {
    label: 'Ám',
    bg: 'from-purple-500 to-indigo-900',
    border: 'border-purple-300',
    glow: 'shadow-purple-500/50',
    text: 'text-purple-300',
    symbol: '暗',
  },
  Heart: {
    label: 'Tâm',
    bg: 'from-pink-400 to-rose-600',
    border: 'border-pink-200',
    glow: 'shadow-pink-500/50',
    text: 'text-pink-300',
    symbol: '♥',
  },
  None: {
    label: '-',
    bg: 'from-slate-700 to-slate-800',
    border: 'border-slate-600',
    glow: '',
    text: 'text-slate-400',
    symbol: '',
  },
};
