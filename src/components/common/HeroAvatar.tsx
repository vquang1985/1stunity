import React from 'react';
import { ELEMENT_META } from '../../core/elementChart';
import type { ElementType, FactionType, HeroData } from '../../core/types';
import { FACTION_META } from '../../data/heroes';

export function resolvePortraitHeroId(portraitId: string): { heroId: string; rarity: number } {
  if (portraitId.includes('TrieuVan')) return { heroId: 'trieu_van', rarity: 4 };
  if (portraitId.includes('LuBo')) return { heroId: 'lu_bo', rarity: 5 };
  if (portraitId.includes('DieuThuyen')) return { heroId: 'dieu_thuyen', rarity: 4 };
  if (portraitId.includes('GiaCat')) return { heroId: 'gia_cat_luong', rarity: 5 };
  if (portraitId.includes('ChuDu')) return { heroId: 'chu_du', rarity: 5 };
  if (portraitId.includes('DongTrac')) return { heroId: 'dong_trac', rarity: 5 };
  if (portraitId.includes('KhanVang')) return { heroId: 'truong_giac', rarity: 4 };
  if (portraitId.includes('OSao')) return { heroId: 'hoa_hung', rarity: 4 };
  if (portraitId.includes('Shadow')) return { heroId: 'tu_ma_y', rarity: 5 };
  return { heroId: 'quach_gia', rarity: 5 };
}

export function resolveEnemyHeroId(enemyId: string): string {
  if (enemyId.includes('lu_bo')) return 'lu_bo';
  if (enemyId.includes('dong_trac')) return 'dong_trac';
  if (enemyId.includes('khan_vang')) return 'truong_giac';
  if (enemyId.includes('truong_bao')) return 'truong_bao';
  if (enemyId.includes('quan_hoi')) return 'quan_hoi';
  if (enemyId.includes('hoa_hung')) return 'hoa_hung';
  if (enemyId.includes('ly_nho')) return 'ly_nho';
  if (enemyId.includes('tu_hoang')) return 'tu_hoang';
  if (enemyId.includes('truong_cap')) return 'truong_cap';
  if (enemyId.includes('truong_lieu')) return 'truong_lieu';
  if (enemyId.includes('ha_hau_don')) return 'ha_hau_don';
  if (enemyId.includes('xich_bich')) return 'tao_thao';
  if (enemyId.includes('o_sao')) return 'hoa_hung';
  return 'quan_hoi';
}

export function getPortraitUrl(heroId: string): string {
  return `./assets/portraits/${heroId}.webp`;
}

interface HeroAvatarProps {
  hero?: HeroData;
  heroId?: string;
  rarity?: number;
  faction?: FactionType;
  element?: ElementType;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showBadges?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<NonNullable<HeroAvatarProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-12 h-12',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-28 h-28',
};

export const HeroAvatar: React.FC<HeroAvatarProps> = ({
  hero,
  heroId: heroIdProp,
  rarity: rarityProp,
  faction: factionProp,
  element: elementProp,
  size = 'md',
  showBadges = false,
  className = '',
}) => {
  const resolvedId = hero?.id ?? heroIdProp ?? 'trieu_van';
  const rarity = rarityProp ?? hero?.baseRarity ?? 4;
  const faction = factionProp ?? hero?.faction;
  const element = elementProp ?? hero?.element;

  const frameBorder =
    rarity >= 5
      ? 'border-amber-300 ring-1 ring-amber-400/60 shadow-amber-500/40'
      : rarity === 4
      ? 'border-purple-300 ring-1 ring-purple-400/50 shadow-purple-500/30'
      : 'border-sky-300/80 shadow-sky-500/20';

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border-2 bg-slate-900 shadow-md ${frameBorder} ${SIZE_CLASS[size]} ${className}`}
    >
      <img
        src={getPortraitUrl(resolvedId)}
        alt={hero?.name ?? resolvedId}
        loading="lazy"
        draggable={false}
        className="w-full h-full object-cover object-top select-none"
      />
      {/* Subtle golden inner bevel sheen */}
      <div className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/15" />

      {showBadges && element && element !== 'None' && (
        <span
          className={`absolute top-0.5 left-0.5 rounded px-1 text-[9px] font-black text-white bg-gradient-to-br ${ELEMENT_META[element].bg} border border-white/60 leading-tight shadow`}
        >
          {ELEMENT_META[element].symbol}
        </span>
      )}
      {showBadges && faction && (
        <span
          className={`absolute bottom-0.5 right-0.5 rounded px-1 text-[8px] font-extrabold border leading-tight shadow ${FACTION_META[faction].badgeClass}`}
        >
          {FACTION_META[faction].shortLabel}
        </span>
      )}
    </div>
  );
};
