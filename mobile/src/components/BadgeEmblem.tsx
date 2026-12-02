import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { TIER_STYLE, type BadgeDifficulty, type BadgeId } from '../data/badges';

type Props = {
  id: BadgeId;
  difficulty: BadgeDifficulty;
  unlocked: boolean;
  size?: number;
};

/**
 * Custom multi-layer SVG badge emblem with tier-distinct silhouette
 * (coin, shield, sunburst, diamond prism) and bespoke icon artwork.
 */
export function BadgeEmblem({ id, difficulty, unlocked, size = 60 }: Props) {
  const tier = TIER_STYLE[difficulty];
  const gradId = `g_${id}_${difficulty}_${unlocked ? 'on' : 'off'}`;
  const c1 = unlocked ? tier.primary : '#5C6175';
  const c2 = unlocked ? tier.secondary : '#8A8FA6';
  const stroke = unlocked ? '#FFFFFF' : '#E2E4EC';
  const ring = unlocked ? tier.ring : '#787E94';

  const renderFrame = () => {
    if (difficulty === 'legendary') {
      return (
        <>
          <Polygon
            points="32,3 53,11 61,32 53,53 32,61 11,53 3,32 11,11"
            fill={`url(#${gradId})`}
            stroke={ring}
            strokeWidth={2.2}
          />
          <Polygon
            points="32,8 49,15 56,32 49,49 32,56 15,49 8,32 15,15"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth={1.3}
          />
        </>
      );
    }
    if (difficulty === 'hard') {
      return (
        <>
          <Polygon
            points="32,3 39,10 49,8 53,17 61,23 58,32 61,41 53,47 49,56 39,54 32,61 25,54 15,56 11,47 3,41 6,32 3,23 11,17 15,8 25,10"
            fill={`url(#${gradId})`}
            stroke={ring}
            strokeWidth={1.8}
          />
          <Circle cx={32} cy={32} r={20} fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth={1.4} />
        </>
      );
    }
    if (difficulty === 'medium') {
      return (
        <>
          <Path
            d="M32 4 L55 12 V30 C55 45 45 55 32 60 C19 55 9 45 9 30 V12 Z"
            fill={`url(#${gradId})`}
            stroke={ring}
            strokeWidth={2}
          />
          <Path
            d="M32 9 L50 15.5 V29.5 C50 42 41.5 50 32 54.5 C22.5 50 14 42 14 29.5 V15.5 Z"
            fill="none"
            stroke="rgba(255,255,255,0.42)"
            strokeWidth={1.3}
          />
        </>
      );
    }
    return (
      <>
        <Circle cx={32} cy={32} r={27} fill={`url(#${gradId})`} stroke={ring} strokeWidth={2.2} />
        <Circle
          cx={32}
          cy={32}
          r={21.5}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={1.3}
          strokeDasharray="3 3"
        />
      </>
    );
  };

  const renderGlyph = () => {
    const p = {
      stroke,
      strokeWidth: 2.3,
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      fill: 'none',
    };
    switch (id) {
      case 'first_footprint':
        return (
          <>
            <Path {...p} d="M32 44s8.5-7.4 8.5-14.2a8.5 8.5 0 1 0-17 0C23.5 36.6 32 44 32 44z" />
            <Circle cx={32} cy={29.5} r={3} fill={stroke} />
          </>
        );
      case 'culture_curious':
        return (
          <>
            <Circle {...p} cx={32} cy={32} r={11.5} />
            <Path {...p} d="M21 32h22M32 20.5c3.5 3.6 3.5 19.4 0 23M32 20.5c-3.5 3.6-3.5 19.4 0 23" />
          </>
        );
      case 'identity_builder':
        return (
          <>
            <Rect {...p} x={20} y={22} width={24} height={20} rx={4} />
            <Circle {...p} cx={27.5} cy={30} r={2.6} />
            <Path {...p} d="M23.5 37.5c1-2.2 2.6-3 4-3s3 .8 4 3M35 28.5h5.5M35 33.5h5.5" />
          </>
        );
      case 'gastro_nomad':
        return (
          <>
            <Path {...p} d="M21 33h22a11 11 0 0 1-22 0z" />
            <Path {...p} d="M27.5 27c0-2.2 2-2.6 2-4.8M34.5 27c0-2.2 2-2.6 2-4.8" />
          </>
        );
      case 'route_architect':
        return (
          <>
            <Circle {...p} cx={23.5} cy={40} r={3} />
            <Circle {...p} cx={40.5} cy={24} r={3} />
            <Path {...p} d="M26.5 40h9.5a3.8 3.8 0 0 0 0-7.6H28a3.8 3.8 0 0 1 0-7.6h9.5" />
          </>
        );
      case 'social_spark':
        return (
          <>
            <Circle {...p} cx={27} cy={28} r={3.6} />
            <Circle {...p} cx={38} cy={29.5} r={2.8} />
            <Path {...p} d="M20.5 41c1.4-3.8 3.8-5.4 6.5-5.4s5.1 1.6 6.5 5.4M35 35.8c2.4.4 4.2 1.8 5.5 4.8" />
          </>
        );
      case 'festival_chaser':
        return (
          <>
            <Circle {...p} cx={25.5} cy={39.5} r={3.2} />
            <Circle {...p} cx={38.5} cy={36.5} r={3.2} />
            <Path {...p} d="M28.7 39.5V24.5l13-3v15M28.7 28.5l13-3" />
          </>
        );
      case 'borderless_traveler':
        return (
          <>
            <Path {...p} d="M20 36l24-10-7.5 15.5-4-6-6 3z" />
            <Path {...p} d="M21 43.5c6.5-2.2 15.5-2.2 22 0" />
          </>
        );
      case 'community_connector':
        return (
          <>
            <Circle cx={32} cy={21.5} r={3.2} fill={stroke} />
            <Circle cx={22.5} cy={39} r={3.2} fill={stroke} />
            <Circle cx={41.5} cy={39} r={3.2} fill={stroke} />
            <Path {...p} d="M30 24l-5.8 12.2M34 24l5.8 12.2M26 39h12" />
          </>
        );
      case 'zeroshock_master':
        return (
          <>
            <Path {...p} d="M21 38l2.5-11 8.5 6 8.5-6L43 38z" />
            <Path {...p} d="M21 42h22" />
            <Circle cx={32} cy={22} r={2.4} fill={stroke} />
          </>
        );
    }
  };

  return (
    <View style={{ width: size, height: size, opacity: unlocked ? 1 : 0.56 }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={c1} />
            <Stop offset="100%" stopColor={c2} />
          </LinearGradient>
        </Defs>
        {renderFrame()}
        {renderGlyph()}
      </Svg>
    </View>
  );
}
