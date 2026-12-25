import React, { useId } from 'react';
import { ELEMENT_META } from '../../core/elementChart';
import type { ElementType, FactionType, HeroAvatarVisual, HeroData } from '../../core/types';
import { FACTION_META, HERO_MAP } from '../../data/heroes';

export const SPECIAL_AVATARS: Record<string, HeroAvatarVisual> = {
  Main_Calm: {
    headgear: 'strategistHat',
    beard: 'none',
    weapon: 'fan',
    skinTone: '#f6d8c2',
    hairColor: '#1e1b4b',
    armorPrimary: '#312e81',
    armorAccent: '#fbbf24',
    bgFrom: '#312e81',
    bgTo: '#09090b',
  },
  Shadow_Glitch: {
    headgear: 'tyrantCrown',
    beard: 'none',
    weapon: 'sword',
    skinTone: '#3f3f46',
    hairColor: '#09090b',
    armorPrimary: '#18181b',
    armorAccent: '#e879f9',
    bgFrom: '#4a044e',
    bgTo: '#020617',
  },
  OSao_Guard: {
    headgear: 'ironHelm',
    beard: 'wildBeard',
    weapon: 'axe',
    skinTone: '#d49e7a',
    hairColor: '#18181b',
    armorPrimary: '#7c2d12',
    armorAccent: '#f97316',
    bgFrom: '#451a03',
    bgTo: '#0f172a',
  },
};

export function resolvePortraitVisual(portraitId: string): { visual: HeroAvatarVisual; rarity?: number } {
  if (SPECIAL_AVATARS[portraitId]) return { visual: SPECIAL_AVATARS[portraitId], rarity: 5 };
  if (portraitId.includes('TrieuVan')) return { visual: HERO_MAP['trieu_van'].avatar, rarity: 4 };
  if (portraitId.includes('LuBo')) return { visual: HERO_MAP['lu_bo'].avatar, rarity: 5 };
  if (portraitId.includes('DieuThuyen')) return { visual: HERO_MAP['dieu_thuyen'].avatar, rarity: 4 };
  if (portraitId.includes('GiaCat')) return { visual: HERO_MAP['gia_cat_luong'].avatar, rarity: 5 };
  if (portraitId.includes('ChuDu')) return { visual: HERO_MAP['chu_du'].avatar, rarity: 5 };
  if (portraitId.includes('DongTrac')) return { visual: HERO_MAP['dong_trac'].avatar, rarity: 5 };
  if (portraitId.includes('KhanVang')) return { visual: HERO_MAP['truong_giac'].avatar, rarity: 4 };
  return { visual: SPECIAL_AVATARS.Main_Calm, rarity: 4 };
}

export function resolveEnemyVisual(enemyId: string): HeroAvatarVisual {
  if (enemyId.includes('lu_bo')) return HERO_MAP['lu_bo'].avatar;
  if (enemyId.includes('dong_trac')) return HERO_MAP['dong_trac'].avatar;
  if (enemyId.includes('khan_vang')) return HERO_MAP['truong_giac'].avatar;
  if (enemyId.includes('xich_bich')) return HERO_MAP['tao_thao'].avatar;
  if (enemyId.includes('o_sao')) return SPECIAL_AVATARS.OSao_Guard;
  return HERO_MAP['quan_hoi'].avatar;
}

interface HeroAvatarProps {
  hero?: HeroData;
  visual?: HeroAvatarVisual;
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
  visual: visualProp,
  rarity: rarityProp,
  faction: factionProp,
  element: elementProp,
  size = 'md',
  showBadges = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const v = visualProp ?? hero?.avatar ?? SPECIAL_AVATARS.Main_Calm;
  const rarity = rarityProp ?? hero?.baseRarity ?? 4;
  const faction = factionProp ?? hero?.faction;
  const element = elementProp ?? hero?.element;

  const frameBorder =
    rarity >= 5
      ? 'border-amber-300 shadow-amber-500/35'
      : rarity === 4
      ? 'border-purple-300 shadow-purple-500/30'
      : 'border-sky-300/80 shadow-sky-500/20';

  const gradId = `bg_${uid}`;
  const haloId = `halo_${uid}`;

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border-2 shadow-md ${frameBorder} ${SIZE_CLASS[size]} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full block" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={v.bgFrom} />
            <stop offset="100%" stopColor={v.bgTo} />
          </linearGradient>
          <radialGradient id={haloId} cx="50%" cy="42%" r="48%">
            <stop offset="0%" stopColor={v.armorAccent} stopOpacity="0.42" />
            <stop offset="100%" stopColor={v.armorAccent} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Backdrop & Imperial Halo */}
        <rect width="120" height="120" fill={`url(#${gradId})`} />
        <circle cx="60" cy="52" r="52" fill={`url(#${haloId})`} />
        <circle cx="60" cy="52" r="36" fill="none" stroke={v.armorAccent} strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4" />

        {/* Weapon Silhouette Behind Character */}
        {v.weapon === 'spear' && (
          <g>
            <line x1="22" y1="115" x2="96" y2="16" stroke="#94a3b8" strokeWidth="3.5" />
            <polygon points="99,11 88,20 94,25" fill="#f8fafc" />
            <path d="M88,24 Q96,30 85,35" stroke="#ef4444" strokeWidth="3.5" fill="none" />
          </g>
        )}
        {v.weapon === 'halberd' && (
          <g>
            <line x1="20" y1="116" x2="98" y2="18" stroke="#d4d4d8" strokeWidth="4" />
            <path d="M88,20 Q106,12 103,32 Q95,28 89,26 Z" fill="#e2e8f0" />
            <path d="M84,26 Q72,18 76,34 Z" fill="#cbd5e1" />
          </g>
        )}
        {v.weapon === 'guandao' && (
          <g>
            <line x1="24" y1="116" x2="94" y2="26" stroke="#a16207" strokeWidth="4" />
            <path d="M84,30 Q108,10 104,38 Q94,42 86,36 Z" fill="#e2e8f0" />
          </g>
        )}
        {v.weapon === 'fan' && (
          <g transform="translate(86, 62) rotate(18)">
            <path d="M0,26 L-18,-6 Q0,-22 18,-6 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />
            <line x1="0" y1="26" x2="0" y2="-12" stroke="#94a3b8" strokeWidth="1.2" />
            <line x1="0" y1="26" x2="-9" y2="-9" stroke="#94a3b8" strokeWidth="1" />
            <line x1="0" y1="26" x2="9" y2="-9" stroke="#94a3b8" strokeWidth="1" />
          </g>
        )}
        {v.weapon === 'sword' && (
          <g>
            <polygon points="94,14 98,18 38,94 34,90" fill="#e2e8f0" />
            <line x1="82" y1="24" x2="96" y2="34" stroke="#facc15" strokeWidth="3.5" />
          </g>
        )}
        {v.weapon === 'bow' && (
          <path d="M90,18 Q112,58 90,102" fill="none" stroke="#d97706" strokeWidth="4" />
        )}
        {v.weapon === 'staff' && (
          <g>
            <line x1="94" y1="116" x2="94" y2="20" stroke="#92400e" strokeWidth="4" />
            <circle cx="94" cy="18" r="7" fill={v.armorAccent} stroke="#fef08a" strokeWidth="2" />
          </g>
        )}
        {v.weapon === 'axe' && (
          <g>
            <line x1="22" y1="114" x2="94" y2="24" stroke="#78350f" strokeWidth="4.5" />
            <path d="M84,22 Q108,16 105,40 L84,34 Z" fill="#cbd5e1" />
          </g>
        )}
        {v.weapon === 'ribbon' && (
          <path d="M12,74 Q32,46 60,64 T108,52" fill="none" stroke={v.armorAccent} strokeWidth="6" strokeOpacity="0.65" strokeLinecap="round" />
        )}

        {/* Back Hair */}
        {v.feminine ? (
          <path d="M32,48 Q26,82 34,112 L86,112 Q94,82 88,48 Z" fill={v.hairColor} />
        ) : (
          <path d="M36,48 Q34,72 40,86 L80,86 Q86,72 84,48 Z" fill={v.hairColor} />
        )}

        {/* Shoulders / Armor / Robe */}
        <path d="M16,120 Q20,86 44,82 L76,82 Q100,86 104,120 Z" fill={v.armorPrimary} />
        {/* Layered Pauldrons */}
        <path d="M18,96 Q28,82 44,86 L38,104 Z" fill={v.armorAccent} fillOpacity="0.88" />
        <path d="M102,96 Q92,82 76,86 L82,104 Z" fill={v.armorAccent} fillOpacity="0.88" />
        {/* Imperial Collar & Chest Crest */}
        <path d="M46,82 L60,104 L74,82" fill="none" stroke={v.armorAccent} strokeWidth="4" strokeLinejoin="round" />
        <circle cx="60" cy="104" r="5.5" fill={v.armorAccent} stroke="#fffbeb" strokeWidth="1.2" />

        {/* Neck */}
        <rect x="52" y="70" width="16" height="16" rx="6" fill={v.skinTone} />

        {/* Ears */}
        <circle cx="38" cy="57" r="5" fill={v.skinTone} />
        <circle cx="82" cy="57" r="5" fill={v.skinTone} />

        {/* Head / Face */}
        <path
          d={v.feminine ? 'M40,42 Q40,74 60,78 Q80,74 80,42 Q80,28 60,28 Q40,28 40,42 Z' : 'M38,40 Q38,74 60,79 Q82,74 82,40 Q82,26 60,26 Q38,26 38,40 Z'}
          fill={v.skinTone}
        />

        {/* Hair Fringe */}
        <path d="M38,44 Q46,31 60,33 Q74,31 82,44 Q82,25 60,24 Q38,25 38,44 Z" fill={v.hairColor} />

        {/* Eyebrows */}
        {v.feminine ? (
          <>
            <path d="M45,49 Q50,46 55,49" fill="none" stroke={v.hairColor} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M65,49 Q70,46 75,49" fill="none" stroke={v.hairColor} strokeWidth="1.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M44,48 L56,51" stroke={v.hairColor} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M76,48 L64,51" stroke={v.hairColor} strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}

        {/* Eyes */}
        <ellipse cx="50" cy="55" rx="3.4" ry={v.feminine ? 3.2 : 2.6} fill="#ffffff" />
        <circle cx="50.5" cy="55" r="2" fill="#0f172a" />
        <circle cx="49.7" cy="54.2" r="0.7" fill="#ffffff" />

        {v.eyepatch ? (
          <g>
            <line x1="42" y1="42" x2="82" y2="62" stroke="#0f172a" strokeWidth="2.2" />
            <ellipse cx="70" cy="55" rx="5.5" ry="4.5" fill="#18181b" stroke="#94a3b8" strokeWidth="1.2" />
          </g>
        ) : (
          <>
            <ellipse cx="70" cy="55" rx="3.4" ry={v.feminine ? 3.2 : 2.6} fill="#ffffff" />
            <circle cx="69.5" cy="55" r="2" fill="#0f172a" />
            <circle cx="68.7" cy="54.2" r="0.7" fill="#ffffff" />
          </>
        )}

        {/* Blush for feminine heroes */}
        {v.feminine && (
          <>
            <ellipse cx="45" cy="61" rx="3.5" ry="1.8" fill="#fb7185" fillOpacity="0.35" />
            <ellipse cx="75" cy="61" rx="3.5" ry="1.8" fill="#fb7185" fillOpacity="0.35" />
          </>
        )}

        {/* Nose & Mouth */}
        <path d="M60,57 L59,62 L61.5,62" fill="none" stroke="#9a6b52" strokeWidth="1.2" strokeLinecap="round" />
        {v.feminine ? (
          <path d="M56,67 Q60,70 64,67" fill="none" stroke="#e11d48" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M55,68 Q60,69.5 65,68" fill="none" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Beard Styles */}
        {v.beard === 'mustache' && (
          <path d="M51,66 Q60,63 69,66 Q65,68 60,66.5 Q55,68 51,66 Z" fill={v.hairColor} />
        )}
        {v.beard === 'goatee' && (
          <g fill={v.hairColor}>
            <path d="M52,65 Q60,63 68,65" stroke={v.hairColor} strokeWidth="2" fill="none" />
            <path d="M55,72 Q60,86 65,72 Z" />
          </g>
        )}
        {v.beard === 'longBeard' && (
          <g fill={v.hairColor}>
            <path d="M49,65 Q60,62 71,65 Q66,68 60,66 Q54,68 49,65 Z" />
            <path d="M48,70 Q60,104 72,70 Q60,78 48,70 Z" />
          </g>
        )}
        {v.beard === 'wildBeard' && (
          <path
            d="M42,60 L46,74 L52,82 L60,86 L68,82 L74,74 L78,60 Q70,70 60,70 Q50,70 42,60 Z"
            fill={v.hairColor}
          />
        )}

        {/* Headgear Styles */}
        {v.headgear === 'phoenixCrown' && (
          <g>
            {/* Lữ Bố Twin Crimson Pheasant Plumes */}
            <path d="M54,24 Q34,2 14,14" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M66,24 Q86,2 106,14" fill="none" stroke="#ef4444" strokeWidth="3.5" strokeLinecap="round" />
            <polygon points="42,35 48,18 60,24 72,18 78,35" fill="#facc15" stroke="#b45309" strokeWidth="1.5" />
            <circle cx="60" cy="28" r="3.5" fill="#dc2626" />
          </g>
        )}
        {v.headgear === 'dragonHelm' && (
          <g>
            <path d="M36,42 Q38,18 60,16 Q82,18 84,42 L78,36 Q60,30 42,36 Z" fill={v.armorPrimary} stroke={v.armorAccent} strokeWidth="2" />
            <polygon points="60,8 55,22 65,22" fill={v.armorAccent} />
            <path d="M60,8 Q72,10 74,20" fill="none" stroke="#ef4444" strokeWidth="3" strokeLinecap="round" />
          </g>
        )}
        {v.headgear === 'strategistHat' && (
          <g>
            <path d="M40,36 L44,18 Q60,12 76,18 L80,36 Z" fill="#1e293b" stroke={v.armorAccent} strokeWidth="1.8" />
            <rect x="44" y="30" width="32" height="5" rx="2" fill={v.armorAccent} />
            <circle cx="60" cy="24" r="3" fill="#fef08a" />
          </g>
        )}
        {v.headgear === 'emperorCrown' && (
          <g>
            <rect x="34" y="18" width="52" height="6" rx="2" fill="#facc15" stroke="#92400e" strokeWidth="1.5" />
            <rect x="44" y="24" width="32" height="12" fill="#1e1b4b" stroke="#facc15" strokeWidth="1.5" />
            <line x1="40" y1="24" x2="40" y2="38" stroke="#fde047" strokeWidth="1.5" strokeDasharray="2 2" />
            <line x1="80" y1="24" x2="80" y2="38" stroke="#fde047" strokeWidth="1.5" strokeDasharray="2 2" />
          </g>
        )}
        {v.headgear === 'yellowTurban' && (
          <g>
            <path d="M36,40 Q38,20 60,18 Q82,20 84,40 Q60,32 36,40 Z" fill="#facc15" stroke="#b45309" strokeWidth="1.8" />
            <rect x="55" y="21" width="10" height="13" rx="1.5" fill="#dc2626" stroke="#fef08a" strokeWidth="1" />
            <path d="M82,34 L94,48 L88,52 L79,38 Z" fill="#eab308" />
          </g>
        )}
        {v.headgear === 'hairpin' && (
          <g>
            <circle cx="44" cy="26" r="6.5" fill={v.hairColor} />
            <circle cx="76" cy="26" r="6.5" fill={v.hairColor} />
            <line x1="32" y1="22" x2="50" y2="28" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="88" y1="22" x2="70" y2="28" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="60" cy="26" r="4" fill={v.armorAccent} stroke="#fef08a" strokeWidth="1.2" />
          </g>
        )}
        {v.headgear === 'ironHelm' && (
          <g>
            <path d="M36,42 Q38,18 60,17 Q82,18 84,42 L78,37 Q60,32 42,37 Z" fill="#475569" stroke={v.armorAccent} strokeWidth="2" />
            <rect x="57" y="16" width="6" height="18" rx="2" fill={v.armorAccent} />
          </g>
        )}
        {v.headgear === 'tyrantCrown' && (
          <g>
            <polygon points="38,36 42,16 52,26 60,12 68,26 78,16 82,36" fill="#3b0764" stroke="#facc15" strokeWidth="1.8" />
            <circle cx="60" cy="27" r="3.5" fill="#f59e0b" />
          </g>
        )}
        {v.headgear === 'bandana' && (
          <g>
            <path d="M38,38 Q60,30 82,38 L82,44 Q60,36 38,44 Z" fill={v.armorAccent} />
            <circle cx="60" cy="36" r="3" fill="#fef08a" />
          </g>
        )}
      </svg>

      {showBadges && element && element !== 'None' && (
        <span
          className={`absolute top-0.5 left-0.5 rounded px-1 py-0.2 text-[9px] font-black text-white bg-gradient-to-br ${ELEMENT_META[element].bg} border border-white/50 leading-tight shadow`}
        >
          {ELEMENT_META[element].symbol}
        </span>
      )}
      {showBadges && faction && (
        <span
          className={`absolute bottom-0.5 right-0.5 rounded px-1 text-[8px] font-extrabold border leading-tight ${FACTION_META[faction].badgeClass}`}
        >
          {FACTION_META[faction].shortLabel}
        </span>
      )}
    </div>
  );
};
