import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { type BadgeDifficulty, type BadgeId } from '../data/badges';
import { useTheme } from '../theme';

type Props = {
  id: BadgeId;
  difficulty: BadgeDifficulty;
  unlocked: boolean;
  size?: number;
};

type CoinPalette = {
  rim: string;
  lip: string;
  disc: string;
  fillA: string;
  fillB: string;
};

const COIN_PALETTES: Record<BadgeId, CoinPalette> = {
  first_footprint: { rim: '#1289C8', lip: '#0E6B9E', disc: '#1CA6EC', fillA: '#8FE0FF', fillB: '#53C7FB' },
  city_wanderer: { rim: '#2A7EC4', lip: '#1E5B8F', disc: '#3B97E4', fillA: '#A6DBFF', fillB: '#6BB8F8' },
  borderless_traveler: { rim: '#C84B3C', lip: '#973226', disc: '#E86151', fillA: '#FFC2B9', fillB: '#F89386' },
  world_tour: { rim: '#0E97AD', lip: '#096E7E', disc: '#16B6D0', fillA: '#A2F3FF', fillB: '#55D8EE' },
  culture_curious: { rim: '#0E7B78', lip: '#095A58', disc: '#139995', fillA: '#7EE8E4', fillB: '#3CC9C4' },
  gastro_nomad: { rim: '#229B52', lip: '#18753C', disc: '#2EC069', fillA: '#A5F4C2', fillB: '#65DF96' },
  music_soul: { rim: '#9333EA', lip: '#6B21A8', disc: '#A855F7', fillA: '#EBD4FF', fillB: '#CC9BF9' },
  festival_chaser: { rim: '#BE6B10', lip: '#8F4D07', disc: '#E0841C', fillA: '#FFD599', fillB: '#F7B05B' },
  world_gourmet: { rim: '#C95428', lip: '#933817', disc: '#EB6D3B', fillA: '#FFD0B8', fillB: '#F89A70' },
  ready_to_fly: { rim: '#1888A8', lip: '#10627A', disc: '#24A3C8', fillA: '#A3ECFF', fillB: '#5ECAE8' },
  route_architect: { rim: '#2A4DD6', lip: '#1E38A3', disc: '#3D65FB', fillA: '#B3C7FF', fillB: '#7D9EFF' },
  grand_planner: { rim: '#4338CA', lip: '#312E81', disc: '#5B4FE8', fillA: '#C8C4FF', fillB: '#8F86F8' },
  map_virtuoso: { rim: '#0F766E', lip: '#115E59', disc: '#149A8E', fillA: '#99F6E4', fillB: '#5EEAD4' },
  identity_builder: { rim: '#6B34C9', lip: '#4F2299', disc: '#844BE8', fillA: '#D5BDFF', fillB: '#AD88F7' },
  guide_buddy: { rim: '#D9468F', lip: '#A22C66', disc: '#F05CA5', fillA: '#FFD1E8', fillB: '#FA94C5' },
  social_spark: { rim: '#598D24', lip: '#406818', disc: '#71AC32', fillA: '#C7EE94', fillB: '#9AD459' },
  community_connector: { rim: '#8F32B8', lip: '#69218A', disc: '#AD48D8', fillA: '#E9BEFF', fillB: '#CD89F0' },
  zeroshock_master: { rim: '#0F9BB5', lip: '#0B7488', disc: '#1AB8D4', fillA: '#A8F5FF', fillB: '#5EDEF2' },
};

const LOCKED_LIGHT: CoinPalette = {
  rim: '#B8BDC9',
  lip: '#9EA4B3',
  disc: '#CFD4DE',
  fillA: '#9DA3B2',
  fillB: '#AEB4C2',
};

const LOCKED_DARK: CoinPalette = {
  rim: '#4E5259',
  lip: '#36393E',
  disc: '#60656D',
  fillA: '#3D4148',
  fillB: '#494E56',
};

/**
 * True circular 3D coin-style badge: concentric chamfered bezel, inner recessed groove,
 * metallic sheen, diagonal gloss stripe, and embossed filled pastel artwork.
 */
export function BadgeEmblem({ id, unlocked, size = 72 }: Props) {
  const { isDark } = useTheme();
  const c = unlocked ? COIN_PALETTES[id] : (isDark ? LOCKED_DARK : LOCKED_LIGHT);
  const clipId = `coin_${id}_${unlocked ? 'on' : 'off'}`;
  const rimGradId = `rim_${id}_${unlocked ? 'on' : 'off'}`;
  const discGradId = `disc_${id}_${unlocked ? 'on' : 'off'}`;

  const renderIllustration = () => {
    switch (id) {
      case 'first_footprint':
        return (
          <>
            <Path d="M22 21 L42 15 L47 30 L27 36 Z" fill={c.fillB} />
            <Path d="M22 21 L42 15 L44.5 22.5 L24.5 28.5 Z" fill={c.fillA} />
            <Rect x={40.5} y={13} width={4.8} height={33} rx={2.4} transform="rotate(-17 42.9 29.5)" fill={c.fillA} />
          </>
        );
      case 'city_wanderer':
        return (
          <>
            <Rect x={19} y={28} width={8} height={16} rx={2} fill={c.fillB} />
            <Rect x={28} y={20} width={9} height={24} rx={2} fill={c.fillA} />
            <Rect x={38} y={25} width={7} height={19} rx={2} fill={c.fillB} />
            <Rect x={31} y={24} width={3} height={3} rx={1} fill={c.disc} />
            <Rect x={31} y={30} width={3} height={3} rx={1} fill={c.disc} />
          </>
        );
      case 'borderless_traveler':
        return (
          <>
            <Path d="M15 44 L29 21 L41 44 Z" fill={c.fillB} />
            <Path d="M29 44 L39.5 26.5 L49 44 Z" fill={c.fillA} />
            <Path d="M29 21 L24.5 28.5 L28 30.5 L31.5 27.5 L34.5 29.8 Z" fill="#FFFFFF" opacity={unlocked ? 0.65 : 0.25} />
          </>
        );
      case 'world_tour':
        return (
          <>
            <Circle cx={32} cy={32} r={14} fill={c.fillB} />
            <Path d="M21 26 C26 22 38 22 43 26 C40 31 35 33 27 31 Z" fill={c.fillA} />
            <Path d="M23 36 C28 39 36 39 41 35 C37 42 29 43 23 36 Z" fill={c.fillA} />
            <Circle cx={43} cy={22} r={3} fill="#FFFFFF" opacity={unlocked ? 0.7 : 0.25} />
          </>
        );
      case 'culture_curious':
        return (
          <>
            <Circle cx={32} cy={32} r={14} fill={c.fillB} />
            <Path d="M18.2 30.5 C21 21 43 21 45.8 30.5 Z" fill={c.fillA} />
            <Path d="M25 20 C27.5 27 27.5 37 25 44 L39 44 C36.5 37 36.5 27 39 20 Z" fill={c.fillA} opacity={0.45} />
            <Rect x={20} y={30} width={24} height={4} rx={2} fill={c.fillA} />
          </>
        );
      case 'gastro_nomad':
        return (
          <>
            <Path d="M19 32 L45 32 L42 45 C41.6 46.5 40 47.5 38.5 47.5 L25.5 47.5 C24 47.5 22.4 46.5 22 45 Z" fill={c.fillB} />
            <Path d="M17 31 C17 22 24 17.5 32 17.5 C40 17.5 47 22 47 31 C47 33.5 45 35 42.5 35 L21.5 35 C19 35 17 33.5 17 31 Z" fill={c.fillA} />
            <Circle cx={32} cy={17} r={3.2} fill={c.fillB} />
          </>
        );
      case 'music_soul':
        return (
          <>
            <Circle cx={28} cy={34} r={11} fill={c.fillB} />
            <Rect x={35} y={18} width={4.5} height={19} rx={2.2} fill={c.fillA} />
            <Path d="M35 19 L46 23 L46 28 L35 24 Z" fill={c.fillA} />
            <Circle cx={27} cy={35} r={5} fill={c.fillA} />
          </>
        );
      case 'festival_chaser':
        return (
          <>
            <Path d="M26 39 V21 L44 17 V35" stroke={c.fillB} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M26 25 L44 21" stroke={c.fillA} strokeWidth={5} strokeLinecap="round" />
            <Circle cx={23.5} cy={40} r={5.5} fill={c.fillA} />
            <Circle cx={41.5} cy={36} r={5.5} fill={c.fillA} />
          </>
        );
      case 'world_gourmet':
        return (
          <>
            <Path d="M18 33 H46 C46 41.5 39.5 46.5 32 46.5 C24.5 46.5 18 41.5 18 33 Z" fill={c.fillA} />
            <Rect x={16} y={30.5} width={32} height={3.5} rx={1.75} fill={c.fillB} />
            <Path d="M24 27 C24 23.5 27 23.5 27 20" stroke={c.fillA} strokeWidth={3} strokeLinecap="round" fill="none" />
            <Path d="M32 27 C32 23.5 35 23.5 35 20" stroke={c.fillB} strokeWidth={3} strokeLinecap="round" fill="none" />
            <Path d="M40 27 C40 23.5 43 23.5 43 20" stroke={c.fillA} strokeWidth={3} strokeLinecap="round" fill="none" />
          </>
        );
      case 'ready_to_fly':
        return (
          <>
            <Path d="M18 34 L46 20 L38 43 L31 35 L22 39 Z" fill={c.fillA} />
            <Path d="M31 35 L46 20 L27 32 Z" fill={c.fillB} />
          </>
        );
      case 'route_architect':
        return (
          <>
            <Path
              d="M21 43 H37 C41.5 43 41.5 32 37 32 H27 C22.5 32 22.5 21 27 21 H43"
              stroke={c.fillB}
              strokeWidth={6}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={21} cy={43} r={5.2} fill={c.fillA} />
            <Circle cx={43} cy={21} r={5.2} fill={c.fillA} />
          </>
        );
      case 'grand_planner':
        return (
          <>
            <Rect x={19} y={22} width={26} height={22} rx={5} fill={c.fillB} />
            <Rect x={19} y={22} width={26} height={7} rx={3} fill={c.fillA} />
            <Circle cx={26} cy={34} r={2.3} fill={c.fillA} />
            <Circle cx={32} cy={34} r={2.3} fill={c.fillA} />
            <Circle cx={38} cy={34} r={2.3} fill={c.fillA} />
            <Circle cx={26} cy={39.5} r={2.3} fill={c.fillA} />
            <Circle cx={32} cy={39.5} r={2.3} fill={c.fillA} />
          </>
        );
      case 'map_virtuoso':
        return (
          <>
            <Circle cx={32} cy={32} r={14} fill={c.fillB} />
            <Path d="M37 23 L29.5 30 L27 41 L34.5 34 Z" fill={c.fillA} />
            <Circle cx={32} cy={32} r={2.8} fill={c.disc} />
          </>
        );
      case 'identity_builder':
        return (
          <>
            <Rect x={17} y={20} width={30} height={24} rx={6} fill={c.fillB} />
            <Rect x={17} y={20} width={30} height={9} rx={4} fill={c.fillA} />
            <Circle cx={25.5} cy={34.5} r={3.6} fill={c.fillA} />
            <Rect x={32} y={32} width={10} height={2.8} rx={1.4} fill={c.fillA} />
            <Rect x={32} y={36.8} width={7} height={2.8} rx={1.4} fill={c.fillA} />
          </>
        );
      case 'guide_buddy':
        return (
          <>
            <Path
              d="M32 45 C32 45 18 36.5 18 26.5 C18 22 21.5 19 25.8 19 C28.6 19 30.8 20.5 32 22.5 C33.2 20.5 35.4 19 38.2 19 C42.5 19 46 22 46 26.5 C46 36.5 32 45 32 45 Z"
              fill={c.fillA}
            />
          </>
        );
      case 'social_spark':
        return (
          <>
            <Circle cx={39} cy={26} r={5} fill={c.fillB} />
            <Path d="M31 43 C31 36.5 47 36.5 47 43 Z" fill={c.fillB} />
            <Circle cx={25.5} cy={25} r={6} fill={c.fillA} />
            <Path d="M16 44 C16 35.5 35 35.5 35 44 Z" fill={c.fillA} />
          </>
        );
      case 'community_connector':
        return (
          <>
            <Circle cx={32} cy={20.5} r={5.5} fill={c.fillA} />
            <Rect x={24.5} y={26.2} width={15} height={3.5} rx={1.75} fill={c.fillB} />
            <Path d="M27.5 29.5 L36.5 29.5 L39.5 41.5 L24.5 41.5 Z" fill={c.fillA} />
            <Rect x={22} y={41} width={20} height={5} rx={2.5} fill={c.fillB} />
          </>
        );
      case 'zeroshock_master':
        return (
          <>
            <Path d="M17 40 L20.5 23 L32 32 L43.5 23 L47 40 Z" fill={c.fillB} />
            <Path d="M19 40 L25 25 L32 34 L39 25 L45 40 Z" fill={c.fillA} />
            <Circle cx={20.5} cy={21.5} r={3.2} fill={c.fillA} />
            <Circle cx={32} cy={18.5} r={3.6} fill={c.fillA} />
            <Circle cx={43.5} cy={21.5} r={3.2} fill={c.fillA} />
            <Rect x={18} y={41.5} width={28} height={4.5} rx={2.25} fill={c.fillA} />
          </>
        );
    }
  };

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <ClipPath id={clipId}>
            <Circle cx={32} cy={32} r={22} />
          </ClipPath>
          <LinearGradient id={rimGradId} x1="15%" y1="0%" x2="85%" y2="100%">
            <Stop offset="0%" stopColor={c.fillB} stopOpacity={unlocked ? 0.6 : 0.35} />
            <Stop offset="45%" stopColor={c.rim} />
            <Stop offset="100%" stopColor={c.lip} />
          </LinearGradient>
          <LinearGradient id={discGradId} x1="15%" y1="0%" x2="85%" y2="100%">
            <Stop offset="0%" stopColor={c.fillB} stopOpacity={unlocked ? 0.42 : 0.16} />
            <Stop offset="48%" stopColor={c.disc} />
            <Stop offset="100%" stopColor={c.rim} />
          </LinearGradient>
        </Defs>
        {/* True concentric circular 3D coin rim */}
        <Circle cx={32} cy={32} r={28} fill={c.rim} />
        <Circle cx={32} cy={32} r={28} fill={`url(#${rimGradId})`} />
        {/* Crisp top-left circular specular edge highlight */}
        <Path
          d="M12 21 A23 23 0 0 1 43 11"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={1.6}
          strokeLinecap="round"
          opacity={unlocked ? 0.52 : 0.22}
        />
        {/* Subtle bottom-right concentric edge shade */}
        <Path
          d="M52 43 A23 23 0 0 1 21 53"
          fill="none"
          stroke={c.lip}
          strokeWidth={1.8}
          strokeLinecap="round"
          opacity={0.75}
        />
        {/* Recessed inner groove ring */}
        <Circle cx={32} cy={32} r={22.6} fill={c.lip} opacity={0.55} />
        {/* Inner coin face */}
        <Circle cx={32} cy={32} r={21.6} fill={`url(#${discGradId})`} />
        {/* Diagonal specular coin reflection */}
        <Path
          d="M8 22 L28 5 L40 5 L12 36 Z M20 56 L50 15 L58 23 L32 58 Z"
          fill="#FFFFFF"
          opacity={unlocked ? 0.15 : 0.06}
          clipPath={`url(#${clipId})`}
        />
        {/* Embossed relief shadow + crisp artwork */}
        <G transform="translate(0, 1.3)" opacity={0.24}>
          {renderIllustration()}
        </G>
        <G>{renderIllustration()}</G>
      </Svg>
    </View>
  );
}
