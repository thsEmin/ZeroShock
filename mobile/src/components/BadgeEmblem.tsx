import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Path, Rect } from 'react-native-svg';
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
  first_footprint: {
    rim: '#1289C8',
    lip: '#0E6B9E',
    disc: '#1CA6EC',
    fillA: '#8FE0FF',
    fillB: '#53C7FB',
  },
  culture_curious: {
    rim: '#0E7B78',
    lip: '#095A58',
    disc: '#139995',
    fillA: '#7EE8E4',
    fillB: '#3CC9C4',
  },
  identity_builder: {
    rim: '#6B34C9',
    lip: '#4F2299',
    disc: '#844BE8',
    fillA: '#D5BDFF',
    fillB: '#AD88F7',
  },
  gastro_nomad: {
    rim: '#229B52',
    lip: '#18753C',
    disc: '#2EC069',
    fillA: '#A5F4C2',
    fillB: '#65DF96',
  },
  route_architect: {
    rim: '#2A4DD6',
    lip: '#1E38A3',
    disc: '#3D65FB',
    fillA: '#B3C7FF',
    fillB: '#7D9EFF',
  },
  social_spark: {
    rim: '#598D24',
    lip: '#406818',
    disc: '#71AC32',
    fillA: '#C7EE94',
    fillB: '#9AD459',
  },
  festival_chaser: {
    rim: '#BE6B10',
    lip: '#8F4D07',
    disc: '#E0841C',
    fillA: '#FFD599',
    fillB: '#F7B05B',
  },
  borderless_traveler: {
    rim: '#C84B3C',
    lip: '#973226',
    disc: '#E86151',
    fillA: '#FFC2B9',
    fillB: '#F89386',
  },
  community_connector: {
    rim: '#8F32B8',
    lip: '#69218A',
    disc: '#AD48D8',
    fillA: '#E9BEFF',
    fillB: '#CD89F0',
  },
  zeroshock_master: {
    rim: '#0F9BB5',
    lip: '#0B7488',
    disc: '#1AB8D4',
    fillA: '#A8F5FF',
    fillB: '#5EDEF2',
  },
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
 * Circular coin-style badge with thick outer rim, subtle 3D bottom lip,
 * soft diagonal gloss stripe, and filled pastel vector illustration.
 */
export function BadgeEmblem({ id, unlocked, size = 72 }: Props) {
  const { isDark } = useTheme();
  const c = unlocked ? COIN_PALETTES[id] : (isDark ? LOCKED_DARK : LOCKED_LIGHT);
  const clipId = `coin_${id}_${unlocked ? 'on' : 'off'}`;

  const renderIllustration = () => {
    switch (id) {
      case 'first_footprint':
        // Tilted soft flag (like January badge)
        return (
          <>
            <Path d="M22 21 L42 15 L47 30 L27 36 Z" fill={c.fillB} />
            <Path d="M22 21 L42 15 L44.5 22.5 L24.5 28.5 Z" fill={c.fillA} />
            <Rect x={40.5} y={13} width={4.8} height={33} rx={2.4} transform="rotate(-17 42.9 29.5)" fill={c.fillA} />
          </>
        );
      case 'culture_curious':
        // Classical temple dome / globe lantern
        return (
          <>
            <Circle cx={32} cy={32} r={14} fill={c.fillB} />
            <Path d="M18.2 30.5 C21 21 43 21 45.8 30.5 Z" fill={c.fillA} />
            <Path d="M25 20 C27.5 27 27.5 37 25 44 L39 44 C36.5 37 36.5 27 39 20 Z" fill={c.fillA} opacity={0.45} />
            <Rect x={20} y={30} width={24} height={4} rx={2} fill={c.fillA} />
          </>
        );
      case 'identity_builder':
        // Cute rounded explorer badge / passport card
        return (
          <>
            <Rect x={17} y={20} width={30} height={24} rx={6} fill={c.fillB} />
            <Rect x={17} y={20} width={30} height={9} rx={4} fill={c.fillA} />
            <Circle cx={25.5} cy={34.5} r={3.6} fill={c.fillA} />
            <Rect x={32} y={32} width={10} height={2.8} rx={1.4} fill={c.fillA} />
            <Rect x={32} y={36.8} width={7} height={2.8} rx={1.4} fill={c.fillA} />
          </>
        );
      case 'gastro_nomad':
        // Soft filled pastry / ramen bowl (like June cupcake)
        return (
          <>
            <Path d="M19 32 L45 32 L42 45 C41.6 46.5 40 47.5 38.5 47.5 L25.5 47.5 C24 47.5 22.4 46.5 22 45 Z" fill={c.fillB} />
            <Path d="M17 31 C17 22 24 17.5 32 17.5 C40 17.5 47 22 47 31 C47 33.5 45 35 42.5 35 L21.5 35 C19 35 17 33.5 17 31 Z" fill={c.fillA} />
            <Circle cx={32} cy={17} r={3.2} fill={c.fillB} />
          </>
        );
      case 'route_architect':
        // Soft curved road & destination pins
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
      case 'social_spark':
        // Cozy duo of rounded travelers
        return (
          <>
            <Circle cx={39} cy={26} r={5} fill={c.fillB} />
            <Path d="M31 43 C31 36.5 47 36.5 47 43 Z" fill={c.fillB} />
            <Circle cx={25.5} cy={25} r={6} fill={c.fillA} />
            <Path d="M16 44 C16 35.5 35 35.5 35 44 Z" fill={c.fillA} />
          </>
        );
      case 'festival_chaser':
        // Bold music notes with soft spark (like March badge)
        return (
          <>
            <Path d="M26 39 V21 L44 17 V35" stroke={c.fillB} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M26 25 L44 21" stroke={c.fillA} strokeWidth={5} strokeLinecap="round" />
            <Circle cx={23.5} cy={40} r={5.5} fill={c.fillA} />
            <Circle cx={41.5} cy={36} r={5.5} fill={c.fillA} />
          </>
        );
      case 'borderless_traveler':
        // Crisp mountain peaks & soaring plane (like September mountain)
        return (
          <>
            <Path d="M15 44 L29 21 L41 44 Z" fill={c.fillB} />
            <Path d="M29 44 L39.5 26.5 L49 44 Z" fill={c.fillA} />
            <Path d="M29 21 L24.5 28.5 L28 30.5 L31.5 27.5 L34.5 29.8 Z" fill="#FFFFFF" opacity={unlocked ? 0.65 : 0.25} />
          </>
        );
      case 'community_connector':
        // Playful chess pawn / beacon piece (like November pawn)
        return (
          <>
            <Circle cx={32} cy={20.5} r={5.5} fill={c.fillA} />
            <Rect x={24.5} y={26.2} width={15} height={3.5} rx={1.75} fill={c.fillB} />
            <Path d="M27.5 29.5 L36.5 29.5 L39.5 41.5 L24.5 41.5 Z" fill={c.fillA} />
            <Rect x={22} y={41} width={20} height={5} rx={2.5} fill={c.fillB} />
          </>
        );
      case 'zeroshock_master':
        // Radiant layered crown medallion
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
            <Circle cx={32} cy={31.5} r={22.5} />
          </ClipPath>
        </Defs>
        {/* Subtle 3D bottom lip */}
        <Circle cx={32} cy={33.5} r={28.5} fill={c.lip} />
        {/* Outer bezel rim */}
        <Circle cx={32} cy={31.5} r={28.5} fill={c.rim} />
        {/* Inner coin face */}
        <Circle cx={32} cy={31.5} r={22.5} fill={c.disc} />
        {/* Diagonal coin sheen */}
        <Path
          d="M8 22 L28 6 L40 6 L12 36 Z M20 56 L50 16 L58 24 L32 58 Z"
          fill="#FFFFFF"
          opacity={unlocked ? 0.14 : 0.06}
          clipPath={`url(#${clipId})`}
        />
        {renderIllustration()}
      </Svg>
    </View>
  );
}
