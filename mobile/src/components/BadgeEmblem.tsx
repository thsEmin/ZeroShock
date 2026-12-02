import { View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { type BadgeDifficulty, type BadgeId } from '../data/badges';
import { useTheme } from '../theme';

type Props = {
  id: BadgeId;
  difficulty: BadgeDifficulty;
  unlocked: boolean;
  size?: number;
};

const SOFT_TIERS: Record<
  BadgeDifficulty,
  { bg: string; darkBg: string; stroke: string; accent: string; ring: string }
> = {
  easy: {
    bg: '#FBF1E8',
    darkBg: '#231A13',
    stroke: '#C07A4B',
    accent: '#E2A679',
    ring: 'rgba(192, 122, 75, 0.25)',
  },
  medium: {
    bg: '#EEF2FF',
    darkBg: '#161C33',
    stroke: '#5B7CFA',
    accent: '#9CB2FF',
    ring: 'rgba(91, 124, 250, 0.26)',
  },
  hard: {
    bg: '#FEF6E4',
    darkBg: '#241D0E',
    stroke: '#D4942A',
    accent: '#F1C66E',
    ring: 'rgba(212, 148, 42, 0.28)',
  },
  legendary: {
    bg: '#EAF9FC',
    darkBg: '#10242B',
    stroke: '#2FA4C7',
    accent: '#82D9EE',
    ring: 'rgba(47, 164, 199, 0.30)',
  },
};

/**
 * Minimal, soft-toned custom SVG badge emblem; clicking zooms it in via BadgeModal.
 */
export function BadgeEmblem({ id, difficulty, unlocked, size = 50 }: Props) {
  const { isDark } = useTheme();
  const t = SOFT_TIERS[difficulty];

  const bg = unlocked ? (isDark ? t.darkBg : t.bg) : (isDark ? '#14151D' : '#EEF0F6');
  const ring = unlocked ? t.ring : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(23,22,27,0.08)');
  const stroke = unlocked ? t.stroke : (isDark ? '#686D82' : '#9AA0B4');
  const accent = unlocked ? t.accent : (isDark ? '#4E5366' : '#B8BDCD');

  const p = {
    stroke,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  const renderFrame = () => {
    if (difficulty === 'legendary') {
      return (
        <>
          <Polygon
            points="32,4 52,12 60,32 52,52 32,60 12,52 4,32 12,12"
            fill={bg}
            stroke={ring}
            strokeWidth={1.8}
          />
          {unlocked && (
            <Polygon
              points="32,9 48,16 55,32 48,48 32,55 16,48 9,32 16,16"
              fill="none"
              stroke={accent}
              strokeWidth={1}
              strokeOpacity={0.45}
            />
          )}
        </>
      );
    }
    if (difficulty === 'hard') {
      return (
        <>
          <Circle cx={32} cy={32} r={27} fill={bg} stroke={ring} strokeWidth={1.8} />
          <Circle
            cx={32}
            cy={32}
            r={22.5}
            fill="none"
            stroke={accent}
            strokeWidth={1.1}
            strokeOpacity={unlocked ? 0.5 : 0.25}
          />
        </>
      );
    }
    if (difficulty === 'medium') {
      return (
        <Rect x={6} y={6} width={52} height={52} rx={18} fill={bg} stroke={ring} strokeWidth={1.8} />
      );
    }
    return <Circle cx={32} cy={32} r={26} fill={bg} stroke={ring} strokeWidth={1.8} />;
  };

  const renderGlyph = () => {
    switch (id) {
      case 'first_footprint':
        return (
          <>
            <Path {...p} d="M32 43s8-7 8-13.5a8 8 0 1 0-16 0C24 36 32 43 32 43z" />
            <Circle cx={32} cy={29} r={2.6} fill={stroke} />
          </>
        );
      case 'culture_curious':
        return (
          <>
            <Circle {...p} cx={32} cy={32} r={10.5} />
            <Path {...p} d="M22 32h20M32 21.5c3.2 3.3 3.2 17.7 0 21M32 21.5c-3.2 3.3-3.2 17.7 0 21" />
          </>
        );
      case 'identity_builder':
        return (
          <>
            <Rect {...p} x={21} y={23} width={22} height={18} rx={4} />
            <Circle {...p} cx={28} cy={30.5} r={2.3} />
            <Path {...p} d="M24.2 37c.9-2 2.3-2.6 3.8-2.6s2.9.6 3.8 2.6M35 29h5M35 33.5h5" />
          </>
        );
      case 'gastro_nomad':
        return (
          <>
            <Path {...p} d="M22 33h20a10 10 0 0 1-20 0z" />
            <Path {...p} d="M28 27.5c0-2 1.8-2.3 1.8-4.2M34.5 27.5c0-2 1.8-2.3 1.8-4.2" />
          </>
        );
      case 'route_architect':
        return (
          <>
            <Circle {...p} cx={24} cy={39.5} r={2.8} />
            <Circle {...p} cx={40} cy={24.5} r={2.8} />
            <Path {...p} d="M26.8 39.5h8.8a3.6 3.6 0 0 0 0-7.2h-7.2a3.6 3.6 0 0 1 0-7.2h8.8" />
          </>
        );
      case 'social_spark':
        return (
          <>
            <Circle {...p} cx={27.5} cy={28.5} r={3.3} />
            <Circle {...p} cx={37.5} cy={30} r={2.6} />
            <Path {...p} d="M21.5 40c1.3-3.5 3.4-4.9 6-4.9s4.7 1.4 6 4.9M35 35.6c2.2.4 3.8 1.6 5 4.3" />
          </>
        );
      case 'festival_chaser':
        return (
          <>
            <Circle {...p} cx={26} cy={39} r={3} />
            <Circle {...p} cx={38} cy={36.2} r={3} />
            <Path {...p} d="M29 39V25l12-2.8v14M29 29l12-2.8" />
          </>
        );
      case 'borderless_traveler':
        return (
          <>
            <Path {...p} d="M21 35.5l22-9.2-6.8 14.2-3.8-5.4-5.4 2.8z" />
            <Path {...p} d="M22 42.5c6-2 14-2 20 0" />
          </>
        );
      case 'community_connector':
        return (
          <>
            <Circle cx={32} cy={22.5} r={2.8} fill={stroke} />
            <Circle cx={23.5} cy={38.5} r={2.8} fill={stroke} />
            <Circle cx={40.5} cy={38.5} r={2.8} fill={stroke} />
            <Path {...p} d="M30.2 25l-5.2 11M33.8 25l5.2 11M26.5 38.5h11" />
          </>
        );
      case 'zeroshock_master':
        return (
          <>
            <Path {...p} d="M22 37.5l2.2-10 7.8 5.5 7.8-5.5 2.2 10z" />
            <Path {...p} d="M22 41h20" />
            <Circle cx={32} cy={23} r={2.1} fill={stroke} />
          </>
        );
    }
  };

  return (
    <View style={{ width: size, height: size, opacity: unlocked ? 1 : 0.72 }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {renderFrame()}
        {renderGlyph()}
      </Svg>
    </View>
  );
}
