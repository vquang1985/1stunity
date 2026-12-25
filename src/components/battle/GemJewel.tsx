import React, { useId } from 'react';
import type { ElementType, SpecialGemType } from '../../core/types';

interface GemJewelProps {
  element: ElementType;
  special: SpecialGemType;
  fogged?: boolean;
}

export const GemJewel: React.FC<GemJewelProps> = ({ element, special, fogged = false }) => {
  const uid = useId().replace(/:/g, '');

  if (element === 'None') return null;

  if (fogged) {
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.65)]" aria-hidden="true">
        <defs>
          <radialGradient id={`fog_${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="55%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#334155" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="24" fill={`url(#fog_${uid})`} stroke="#94a3b8" strokeWidth="2.5" />
        <ellipse cx="24" cy="21" rx="8" ry="4.5" transform="rotate(-24 24 21)" fill="#ffffff" fillOpacity="0.4" />
        <text x="32" y="38" textAnchor="middle" fontSize="22" fontWeight="900" fill="#f8fafc">
          ?
        </text>
      </svg>
    );
  }

  // Color Bomb (Rainbow / Ngọc Truyền Quốc) — 3D Obsidian Orb studded with 6 glowing gems
  if (special === 'Rainbow') {
    const studs = [
      { cx: 32, cy: 15, c: '#ef4444' },
      { cx: 47, cy: 23, c: '#facc15' },
      { cx: 47, cy: 41, c: '#22c55e' },
      { cx: 32, cy: 49, c: '#38bdf8' },
      { cx: 17, cy: 41, c: '#a855f7' },
      { cx: 17, cy: 23, c: '#f472b6' },
    ];
    return (
      <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_4px_6px_rgba(232,121,249,0.75)]" aria-hidden="true">
        <defs>
          <radialGradient id={`rb_${uid}`} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#581c87" />
            <stop offset="55%" stopColor="#27143b" />
            <stop offset="100%" stopColor="#09050f" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="26" fill={`url(#rb_${uid})`} stroke="#fef08a" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="20" fill="none" stroke="#e879f9" strokeWidth="1.5" strokeDasharray="4 3" opacity="0.8" />
        {studs.map((s, idx) => (
          <g key={idx}>
            <circle cx={s.cx} cy={s.cy} r="5.5" fill={s.c} stroke="#ffffff" strokeWidth="1.2" />
            <circle cx={s.cx - 1.5} cy={s.cy - 1.5} r="1.6" fill="#ffffff" fillOpacity="0.85" />
          </g>
        ))}
        <circle cx="32" cy="32" r="7.5" fill="#fef08a" stroke="#ffffff" strokeWidth="1.5" />
        <circle cx="30" cy="29.5" r="2.2" fill="#ffffff" />
      </svg>
    );
  }

  const gradId = `g_${uid}`;
  const bevelId = `b_${uid}`;
  const clipId = `c_${uid}`;

  const renderShape = () => {
    switch (element) {
      case 'Fire':
        // Distinct 3-Tip Blazing Crimson-Orange Flame (clearly different from Heart!)
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="45%" cy="38%" r="68%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="28%" stopColor="#f97316" />
                <stop offset="66%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#7f1d1d" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="100%" stopColor="#450a0a" />
              </linearGradient>
              <clipPath id={clipId}>
                <path d="M32,5 C37,14 44,18 42,27 C47,23 51,18 52,14 C57,24 57,38 51,48 C46,55 39,59 32,59 C24,59 16,54 12,46 C7,36 9,23 16,15 C16,20 18,24 22,26 C20,17 25,10 32,5 Z" />
              </clipPath>
            </defs>
            <path
              d="M32,5 C37,14 44,18 42,27 C47,23 51,18 52,14 C57,24 57,38 51,48 C46,55 39,59 32,59 C24,59 16,54 12,46 C7,36 9,23 16,15 C16,20 18,24 22,26 C20,17 25,10 32,5 Z"
              fill={`url(#${gradId})`}
              stroke={`url(#${bevelId})`}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Glowing inner yellow-orange flame core */}
            <path
              d="M32,24 C38,31 42,38 40,46 C38,51 35,53 32,53 C28,53 25,50 24,45 C23,38 27,31 32,24 Z"
              fill="#fef08a"
              fillOpacity="0.62"
            />
          </>
        );

      case 'Wood':
        // Sculpted 3D Emerald Jade Rounded Square/Octagon
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="32%" cy="26%" r="75%">
                <stop offset="0%" stopColor="#d1fae5" />
                <stop offset="28%" stopColor="#34d399" />
                <stop offset="68%" stopColor="#059669" />
                <stop offset="100%" stopColor="#064e3b" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#a7f3d0" />
                <stop offset="100%" stopColor="#022c22" />
              </linearGradient>
              <clipPath id={clipId}>
                <rect x="9" y="9" width="46" height="46" rx="14" />
              </clipPath>
            </defs>
            <rect x="9" y="9" width="46" height="46" rx="14" fill={`url(#${gradId})`} stroke={`url(#${bevelId})`} strokeWidth="2.8" />
            <rect x="16" y="16" width="32" height="32" rx="9" fill="none" stroke="#a7f3d0" strokeOpacity="0.45" strokeWidth="2" />
            <path d="M16,22 Q24,14 38,16" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.68" />
            <ellipse cx="38" cy="47" rx="10" ry="3" fill="#6ee7b7" fillOpacity="0.45" />
          </>
        );

      case 'Water':
        // Sculpted 3D Sapphire Glossy Orb
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#f0f9ff" />
                <stop offset="24%" stopColor="#38bdf8" />
                <stop offset="64%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" />
                <stop offset="100%" stopColor="#172554" />
              </linearGradient>
              <clipPath id={clipId}>
                <circle cx="32" cy="32" r="24" />
              </clipPath>
            </defs>
            <circle cx="32" cy="32" r="24" fill={`url(#${gradId})`} stroke={`url(#${bevelId})`} strokeWidth="2.8" />
            <ellipse cx="23" cy="20" rx="8.5" ry="5" transform="rotate(-28 23 20)" fill="#ffffff" fillOpacity="0.72" />
            <circle cx="17" cy="27" r="2.2" fill="#ffffff" fillOpacity="0.65" />
            <path d="M18,45 Q32,54 46,45" fill="none" stroke="#7dd3fc" strokeWidth="3.5" strokeLinecap="round" opacity="0.6" />
          </>
        );

      case 'Light':
        // Sculpted 3D Golden Sun Diamond Lozenge
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="38%" cy="30%" r="72%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="25%" stopColor="#fef08a" />
                <stop offset="62%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#92400e" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fef9c3" />
                <stop offset="100%" stopColor="#78350f" />
              </linearGradient>
              <clipPath id={clipId}>
                <polygon points="32,5 58,32 32,59 6,32" />
              </clipPath>
            </defs>
            <polygon
              points="32,5 58,32 32,59 6,32"
              fill={`url(#${gradId})`}
              stroke={`url(#${bevelId})`}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <polygon points="32,14 48,32 32,50 16,32" fill="none" stroke="#fef9c3" strokeOpacity="0.55" strokeWidth="1.8" />
            <polygon points="32,10 21,28 32,24" fill="#ffffff" fillOpacity="0.68" />
            <circle cx="32" cy="32" r="4" fill="#ffffff" fillOpacity="0.55" />
          </>
        );

      case 'Dark':
        // Sculpted 3D Royal Amethyst Crystal Hexagon
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="36%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#f3e8ff" />
                <stop offset="24%" stopColor="#c084fc" />
                <stop offset="62%" stopColor="#7e22ce" />
                <stop offset="100%" stopColor="#2e1065" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e9d5ff" />
                <stop offset="100%" stopColor="#1e1b4b" />
              </linearGradient>
              <clipPath id={clipId}>
                <polygon points="32,6 54,18 54,46 32,58 10,46 10,18" />
              </clipPath>
            </defs>
            <polygon
              points="32,6 54,18 54,46 32,58 10,46 10,18"
              fill={`url(#${gradId})`}
              stroke={`url(#${bevelId})`}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <polygon
              points="32,14 46,22 46,42 32,50 18,42 18,22"
              fill="none"
              stroke="#e9d5ff"
              strokeOpacity="0.42"
              strokeWidth="1.8"
            />
            <polygon points="32,9 16,19 28,25" fill="#ffffff" fillOpacity="0.55" />
            <path d="M22,47 L32,52 L42,47" fill="none" stroke="#d8b4fe" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          </>
        );

      case 'Heart':
      default:
        // Distinct Bright Sakura-Pink Plump Heart with White Healing Cross (+)
        return (
          <>
            <defs>
              <radialGradient id={gradId} cx="34%" cy="28%" r="72%">
                <stop offset="0%" stopColor="#fdf2f8" />
                <stop offset="28%" stopColor="#f9a8d4" />
                <stop offset="68%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#9d174d" />
              </radialGradient>
              <linearGradient id={bevelId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fce7f3" />
                <stop offset="100%" stopColor="#831843" />
              </linearGradient>
              <clipPath id={clipId}>
                <path d="M32,56 C32,56 8,41 8,24 C8,14 15,9 23,9 C28,9 31,12 32,16 C33,12 36,9 41,9 C49,9 56,14 56,24 C56,41 32,56 32,56 Z" />
              </clipPath>
            </defs>
            <path
              d="M32,56 C32,56 8,41 8,24 C8,14 15,9 23,9 C28,9 31,12 32,16 C33,12 36,9 41,9 C49,9 56,14 56,24 C56,41 32,56 32,56 Z"
              fill={`url(#${gradId})`}
              stroke={`url(#${bevelId})`}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <ellipse cx="21" cy="19" rx="6" ry="3.5" transform="rotate(-24 21 19)" fill="#ffffff" fillOpacity="0.72" />
            {/* Embossed White Healing Cross (+) for instant recognition */}
            <rect x="29" y="23" width="6" height="18" rx="2.5" fill="#ffffff" fillOpacity="0.92" />
            <rect x="23" y="29" width="18" height="6" rx="2.5" fill="#ffffff" fillOpacity="0.92" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 64 64"
      className="w-full h-full block drop-shadow-[0_3px_4px_rgba(0,0,0,0.72)]"
      aria-hidden="true"
    >
      {/* Wrapped Candy (Bomb3x3) Glowing Outer Crystal Bag */}
      {special === 'Bomb3x3' && (
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill="#fbbf24"
          fillOpacity="0.28"
          stroke="#fef08a"
          strokeWidth="3"
        />
      )}

      {renderShape()}

      {/* Liquid Glass Refractive Dome + Fresnel Rim + Caustic Bounce clipped to gem silhouette */}
      <g clipPath={`url(#${clipId})`} pointerEvents="none">
        <defs>
          <linearGradient id={`lg_dome_${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.62" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="56%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="86%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.34" />
          </linearGradient>
        </defs>
        {/* Top liquid glass meniscus reflection */}
        <ellipse cx="32" cy="15" rx="22" ry="11" fill={`url(#lg_dome_${uid})`} />
        {/* Bottom translucent liquid caustic glow */}
        <ellipse cx="32" cy="52" rx="16" ry="5.5" fill="#ffffff" fillOpacity="0.26" />
        {/* Tiny liquid crystal refraction bubbles */}
        <circle cx="21" cy="21" r="2.2" fill="#ffffff" fillOpacity="0.72" />
        <circle cx="17.5" cy="26.5" r="1.2" fill="#ffffff" fillOpacity="0.58" />
        <circle cx="44" cy="43" r="1.4" fill="#ffffff" fillOpacity="0.42" />
      </g>

      {/* Striped Horizontal Candy Bands clipped inside the 3D gem */}
      {special === 'LineH' && (
        <g clipPath={`url(#${clipId})`}>
          <rect x="0" y="16" width="64" height="5" fill="#ffffff" fillOpacity="0.82" />
          <rect x="0" y="29.5" width="64" height="5" fill="#ffffff" fillOpacity="0.9" />
          <rect x="0" y="43" width="64" height="5" fill="#ffffff" fillOpacity="0.82" />
        </g>
      )}

      {/* Striped Vertical Candy Bands clipped inside the 3D gem */}
      {special === 'LineV' && (
        <g clipPath={`url(#${clipId})`}>
          <rect x="16" y="0" width="5" height="64" fill="#ffffff" fillOpacity="0.82" />
          <rect x="29.5" y="0" width="5" height="64" fill="#ffffff" fillOpacity="0.9" />
          <rect x="43" y="0" width="5" height="64" fill="#ffffff" fillOpacity="0.82" />
        </g>
      )}

      {/* Crisp Direction Indicators for Striped & Wrapped Gems */}
      {special === 'LineH' && (
        <g fill="#ffffff" stroke="#0f172a" strokeWidth="1.2">
          <polygon points="8,32 16,26 16,38" />
          <polygon points="56,32 48,26 48,38" />
        </g>
      )}
      {special === 'LineV' && (
        <g fill="#ffffff" stroke="#0f172a" strokeWidth="1.2">
          <polygon points="32,8 26,16 38,16" />
          <polygon points="32,56 26,48 38,48" />
        </g>
      )}
      {special === 'Bomb3x3' && (
        <circle cx="32" cy="32" r="10" fill="#fef08a" fillOpacity="0.45" stroke="#ffffff" strokeWidth="2" />
      )}
    </svg>
  );
};
