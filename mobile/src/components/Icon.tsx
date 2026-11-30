import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';

export type IconName =
  | 'home' | 'globe' | 'compass' | 'route' | 'chat' | 'user' | 'search' | 'chevronDown' | 'chevronLeft'
  | 'swap' | 'arrowRight' | 'warning' | 'check' | 'bookmark' | 'food' | 'calendar' | 'plane' | 'walk'
  | 'play' | 'phone' | 'eye' | 'eyeOff' | 'copy' | 'sparkle' | 'send' | 'close' | 'external' | 'logout'
  | 'mail' | 'info' | 'shield' | 'sun' | 'moon' | 'monitor';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string };

export function Icon({ name, size = 22, color, strokeWidth = 1.9, fill = 'none' }: Props) {
  const { colors } = useTheme();
  const strokeColor = color ?? colors.text;
  const p = { stroke: strokeColor, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path {...p} d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />}
      {name === 'globe' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>)}
      {name === 'compass' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M15.5 8.5l-2 5-5 2 2-5z" /></>)}
      {name === 'route' && (<><Circle {...p} cx={6} cy={18} r={2.5} /><Circle {...p} cx={18} cy={6} r={2.5} /><Path {...p} d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" /></>)}
      {name === 'chat' && <Path {...p} d="M4 5h16v11H9l-5 4zM9 10h6" />}
      {name === 'user' && (<><Circle {...p} cx={12} cy={8} r={4} /><Path {...p} d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>)}
      {name === 'search' && (<><Circle {...p} cx={11} cy={11} r={7} /><Path {...p} d="M20 20l-4-4" /></>)}
      {name === 'chevronDown' && <Path {...p} d="M6 9l6 6 6-6" />}
      {name === 'chevronLeft' && <Path {...p} d="M15 5l-7 7 7 7" />}
      {name === 'swap' && <Path {...p} d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />}
      {name === 'arrowRight' && <Path {...p} d="M5 12h14M13 6l6 6-6 6" />}
      {name === 'warning' && <Path {...p} d="M12 3l10 18H2zM12 10v5M12 18v.5" />}
      {name === 'check' && <Path {...p} d="M5 12l5 5 9-10" />}
      {name === 'bookmark' && <Path {...p} d="M6 3h12v18l-6-4-6 4z" />}
      {name === 'food' && <Path {...p} d="M3 11h18a9 9 0 0 1-18 0zM8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4" />}
      {name === 'calendar' && (<><Rect {...p} x={3} y={5} width={18} height={16} rx={2} /><Path {...p} d="M3 10h18M8 3v4M16 3v4" /></>)}
      {name === 'plane' && <Path {...p} d="M2 16l20-8-6 12-3-5zM13 15l-3 5" />}
      {name === 'walk' && (<><Circle {...p} cx={13} cy={4} r={2} /><Path {...p} d="M9 21l3-7 3 3v4M10 9l3-2 3 4 3 1M7 12l3-3" /></>)}
      {name === 'play' && <Path stroke="none" fill={strokeColor} d="M7 4l13 8-13 8z" />}
      {name === 'phone' && <Path {...p} d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />}
      {name === 'eye' && (<><Path {...p} d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><Circle {...p} cx={12} cy={12} r={3} /></>)}
      {name === 'eyeOff' && (<><Path {...p} d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 4.2A10.4 10.4 0 0 1 12 4c6.5 0 10 8 10 8a17.5 17.5 0 0 1-3.2 4.3M6.6 6.6C4.1 8.3 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4.4-1" /></>)}
      {name === 'copy' && (<><Rect {...p} x={9} y={9} width={11} height={11} rx={2} /><Path {...p} d="M5 15V5a2 2 0 0 1 2-2h10" /></>)}
      {name === 'sparkle' && <Path {...p} d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" />}
      {name === 'send' && <Path {...p} d="M12 19V5M5 12l7-7 7 7" />}
      {name === 'close' && <Path {...p} d="M6 6l12 12M18 6L6 18" />}
      {name === 'external' && <Path {...p} d="M7 17L17 7M9 7h8v8" />}
      {name === 'logout' && <Path {...p} d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />}
      {name === 'mail' && (<><Rect {...p} x={3} y={5} width={18} height={14} rx={2} /><Path {...p} d="M3 7l9 6 9-6" /></>)}
      {name === 'info' && (<><Circle {...p} cx={12} cy={12} r={9} /><Path {...p} d="M12 16v-4M12 8h.01" /></>)}
      {name === 'shield' && <Path {...p} d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z" />}
      {name === 'sun' && (<><Circle {...p} cx={12} cy={12} r={4} /><Path {...p} d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>)}
      {name === 'moon' && <Path {...p} d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />}
      {name === 'monitor' && (<><Rect {...p} x={3} y={4} width={18} height={12} rx={2} /><Path {...p} d="M8 20h8M12 16v4" /></>)}
    </Svg>
  );
}
