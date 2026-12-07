import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useTheme } from '../theme';

export type IconName =
  | 'home' | 'globe' | 'compass' | 'route' | 'chat' | 'user' | 'userPlus' | 'search' | 'chevronDown' | 'chevronLeft'
  | 'swap' | 'arrowRight' | 'warning' | 'check' | 'bookmark' | 'food' | 'calendar' | 'plane' | 'walk'
  | 'play' | 'phone' | 'eye' | 'eyeOff' | 'copy' | 'sparkle' | 'send' | 'close' | 'external' | 'logout'
  | 'mail' | 'info' | 'shield' | 'sun' | 'moon' | 'monitor' | 'camera' | 'cameraPlus' | 'mapPin' | 'sliders' | 'bell' | 'music' | 'shirt' | 'award' | 'share' | 'edit' | 'palette' | 'lock' | 'menu'
  | 'users' | 'heart' | 'repeat' | 'image' | 'plus' | 'messageCircle' | 'trash' | 'moreVertical' | 'whatsapp' | 'telegram' | 'xBrand' | 'instagram';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string };

export function Icon({ name, size = 22, color, strokeWidth = 1.65, fill = 'none' }: Props) {
  const { colors } = useTheme();
  const strokeColor = color ?? colors.text;
  const p = { stroke: strokeColor, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'home' && <Path {...p} d="M4.5 10.5L12 4.5l7.5 6V18.5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM9.5 20.5v-5a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v5" />}
      {name === 'globe' && (<><Circle {...p} cx={12} cy={12} r={8.5} /><Path {...p} d="M3.8 12h16.4M12 3.5c2.6 2.8 2.6 14.2 0 17M12 3.5c-2.6 2.8-2.6 14.2 0 17" /></>)}
      {name === 'compass' && (<><Circle {...p} cx={12} cy={12} r={8.5} /><Path {...p} d="M15.2 8.8l-1.8 4.6-4.6 1.8 1.8-4.6z" /></>)}
      {name === 'route' && (<><Circle {...p} cx={6.5} cy={17.5} r={2.3} /><Circle {...p} cx={17.5} cy={6.5} r={2.3} /><Path {...p} d="M8.8 17.5H15a2.8 2.8 0 0 0 0-5.6H9a2.8 2.8 0 0 1 0-5.6h6.2" /></>)}
      {name === 'chat' && <Path {...p} d="M5.5 5.5h13a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2H9.5l-4.5 3.5v-3.5a2 2 0 0 1-1.5-1.9V7.5a2 2 0 0 1 2-2zM8.5 11.2h7" />}
      {name === 'user' && (<><Circle {...p} cx={12} cy={8.5} r={3.5} /><Path {...p} d="M5 19.5c1.6-3.4 4.2-4.8 7-4.8s5.4 1.4 7 4.8" /></>)}
      {name === 'userPlus' && (<><Circle {...p} cx={9.5} cy={8.5} r={3.5} /><Path {...p} d="M3.5 19.5c1.3-3.1 3.6-4.5 6-4.5s4.7 1.4 6 4.5M19 8.2v5M16.5 10.7h5" /></>)}
      {name === 'search' && (<><Circle {...p} cx={11} cy={11} r={6.8} /><Path {...p} d="M19.5 19.5l-3.6-3.6" /></>)}
      {name === 'chevronDown' && <Path {...p} d="M7 9.5l5 5 5-5" />}
      {name === 'chevronLeft' && <Path {...p} d="M14.5 6l-5.5 6 5.5 6" />}
      {name === 'swap' && <Path {...p} d="M7.5 5v14M7.5 19l-2.8-2.8M7.5 19l2.8-2.8M16.5 19V5M16.5 5l-2.8 2.8M16.5 5l2.8 2.8" />}
      {name === 'arrowRight' && <Path {...p} d="M5.5 12h13M13.5 7l5 5-5 5" />}
      {name === 'warning' && <Path {...p} d="M10.4 4.8L3.4 17.2a1.8 1.8 0 0 0 1.6 2.7h14a1.8 1.8 0 0 0 1.6-2.7L13.6 4.8a1.8 1.8 0 0 0-3.2 0zM12 10v4M12 17v.4" />}
      {name === 'check' && <Path {...p} d="M5.5 12.5l4.2 4.2 8.8-9.2" />}
      {name === 'bookmark' && <Path {...p} d="M7 4.8A1.8 1.8 0 0 1 8.8 3h6.4A1.8 1.8 0 0 1 17 4.8V20l-5-3.4L7 20z" />}
      {name === 'food' && <Path {...p} d="M4 11.5h16a8 8 0 0 1-16 0zM8.5 7.5c0-1.6 1.5-1.8 1.5-3.3M13.5 7.5c0-1.6 1.5-1.8 1.5-3.3" />}
      {name === 'calendar' && (<><Rect {...p} x={4} y={5.5} width={16} height={15} rx={3} /><Path {...p} d="M4 10.5h16M8.5 3.5v3.2M15.5 3.5v3.2" /></>)}
      {name === 'plane' && <Path {...p} d="M3 15.5l18-7.5-5.5 11.5-2.8-4.5zM12.5 14.5l-2.5 4.2" />}
      {name === 'walk' && (<><Circle {...p} cx={13} cy={4.5} r={1.8} /><Path {...p} d="M9.5 20.5l2.8-6.5 2.8 2.8V20.5M10 9.5l2.8-1.8 2.8 3.6 2.8 1M7.5 12l2.5-2.5" /></>)}
      {name === 'play' && <Path {...p} fill={strokeColor} d="M8 6.2a1 1 0 0 1 1.5-.86l9.2 5.8a1 1 0 0 1 0 1.72l-9.2 5.8A1 1 0 0 1 8 17.8z" />}
      {name === 'phone' && <Path {...p} d="M5.5 4.5h3.6l1.8 4.4-2.2 1.4a10.5 10.5 0 0 0 4.9 4.9l1.4-2.2 4.4 1.8v3.6a1.8 1.8 0 0 1-1.8 1.8A15 15 0 0 1 3.7 6.3a1.8 1.8 0 0 1 1.8-1.8z" />}
      {name === 'eye' && (<><Path {...p} d="M2.8 12s3.3-6.2 9.2-6.2 9.2 6.2 9.2 6.2-3.3 6.2-9.2 6.2S2.8 12 2.8 12z" /><Circle {...p} cx={12} cy={12} r={2.8} /></>)}
      {name === 'eyeOff' && (<><Path {...p} d="M3.5 3.5l17 17M10.7 10.7a2.8 2.8 0 0 0 3.8 3.8M10 4.8A10 10 0 0 1 12 4.5c5.8 0 9.2 6.2 9.2 6.2a16 16 0 0 1-3 3.9M6.8 6.8C4.4 8.4 2.8 12 2.8 12s3.3 6.2 9.2 6.2a9.2 9.2 0 0 0 4-.9" /></>)}
      {name === 'copy' && (<><Rect {...p} x={9} y={9} width={10.5} height={10.5} rx={2.5} /><Path {...p} d="M5.5 14.5V6.5a2 2 0 0 1 2-2h8" /></>)}
      {name === 'sparkle' && <Path {...p} d="M12 3.5l1.6 4.4L18 9.5l-4.4 1.6L12 15.5l-1.6-4.4L6 9.5l4.4-1.6z" />}
      {name === 'send' && <Path {...p} d="M12 18.5V5.5M6.5 11L12 5.5 17.5 11" />}
      {name === 'close' && <Path {...p} d="M6.8 6.8l10.4 10.4M17.2 6.8L6.8 17.2" />}
      {name === 'external' && <Path {...p} d="M7.5 16.5l9-9M10 7.5h6.5V14" />}
      {name === 'logout' && <Path {...p} d="M14.5 4.5H17a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-2.5M10.5 8.5L7 12l3.5 3.5M7 12h9" />}
      {name === 'mail' && (<><Rect {...p} x={3.5} y={5.5} width={17} height={13} rx={2.5} /><Path {...p} d="M4 7l8 5.5L20 7" /></>)}
      {name === 'info' && (<><Circle {...p} cx={12} cy={12} r={8.5} /><Path {...p} d="M12 15.5v-4M12 8.2h.01" /></>)}
      {name === 'shield' && <Path {...p} d="M12 3.8l6.5 2.6v5.4c0 4.2-2.7 7.2-6.5 8.4-3.8-1.2-6.5-4.2-6.5-8.4V6.4z" />}
      {name === 'sun' && (<><Circle {...p} cx={12} cy={12} r={3.8} /><Path {...p} d="M12 2.8v1.8M12 19.4v1.8M5.4 5.4l1.3 1.3M17.3 17.3l1.3 1.3M2.8 12h1.8M19.4 12h1.8M5.4 18.6l1.3-1.3M17.3 6.7l1.3-1.3" /></>)}
      {name === 'moon' && <Path {...p} d="M20.2 13a8.2 8.2 0 1 1-9.2-9.2 6.5 6.5 0 0 0 9.2 9.2z" />}
      {name === 'monitor' && (<><Rect {...p} x={3.5} y={4.5} width={17} height={11.5} rx={2.5} /><Path {...p} d="M8.5 19.5h7M12 16v3.5" /></>)}
      {name === 'camera' && (<><Path {...p} d="M4 8.5a2 2 0 0 1 2-2h2.2l1.3-2h5l1.3 2H18a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><Circle {...p} cx={12} cy={12.5} r={3.2} /></>)}
      {name === 'cameraPlus' && (<><Path {...p} d="M13.5 6.5l-1.2-2h-4l-1.3 2H5.5a2 2 0 0 0-2 2v8.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V11.5" /><Circle {...p} cx={11.5} cy={12.8} r={3} /><Path {...p} d="M18.5 3.8v4.4M16.3 6h4.4" /></>)}
      {name === 'mapPin' && (<><Path {...p} d="M12 20.5s6-5.2 6-10.2a6 6 0 1 0-12 0c0 5 6 10.2 6 10.2z" /><Circle {...p} cx={12} cy={10.3} r={2.2} /></>)}
      {name === 'sliders' && <Path {...p} d="M4.5 7h15M7.5 12h9M10 17h4" />}
      {name === 'bell' && (<><Path {...p} d="M6.2 15.8h11.6c-.8-.9-1.3-2.1-1.3-3.5V9.8a4.5 4.5 0 0 0-9 0v2.5c0 1.4-.5 2.6-1.3 3.5z" /><Path {...p} d="M9.8 18.5a2.4 2.4 0 0 0 4.4 0" /></>)}
      {name === 'music' && (<><Circle {...p} cx={7.5} cy={17.5} r={2.5} /><Circle {...p} cx={16.5} cy={15.5} r={2.5} /><Path {...p} d="M10 17.5V6.5l9-2v11M10 9.5l9-2" /></>)}
      {name === 'shirt' && <Path {...p} d="M8.5 4.5a3.5 3.5 0 0 0 7 0l3.5 2 1.5 4-3 1.2V19.5a1.5 1.5 0 0 1-1.5 1.5H8a1.5 1.5 0 0 1-1.5-1.5v-7.8L3.5 10.5l1.5-4z" />}
      {name === 'award' && (<><Circle {...p} cx={12} cy={9.2} r={5.4} /><Path {...p} d="M9.2 14.1L7.8 21l4.2-2.2L16.2 21l-1.4-6.9" /></>)}
      {name === 'share' && (<><Circle {...p} cx={18} cy={5.5} r={2.5} /><Circle {...p} cx={6} cy={12} r={2.5} /><Circle {...p} cx={18} cy={18.5} r={2.5} /><Path {...p} d="M8.3 10.9l7.4-4.2M8.3 13.1l7.4 4.2" /></>)}
      {name === 'edit' && <Path {...p} d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7.5 18.5 3.5 19.5l1-4zM14 6l3 3" />}
      {name === 'palette' && (<><Path {...p} d="M12 3.5a8.5 8.5 0 0 0 0 17 1.8 1.8 0 0 0 1.8-1.8c0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.2 0-1 .8-1.8 1.8-1.8H16a4.5 4.5 0 0 0 4.5-4.5C20.5 6.4 16.7 3.5 12 3.5z" /><Circle cx={8} cy={10} r={1.1} fill={strokeColor} /><Circle cx={11} cy={7.2} r={1.1} fill={strokeColor} /><Circle cx={15} cy={8.5} r={1.1} fill={strokeColor} /><Circle cx={8.8} cy={14.2} r={1.1} fill={strokeColor} /></>)}
      {name === 'lock' && (<><Rect {...p} x={5.5} y={11} width={13} height={9} rx={2.5} /><Path {...p} d="M8.5 11V7.8a3.5 3.5 0 0 1 7 0V11" /></>)}
      {name === 'menu' && <Path {...p} d="M4.5 7h15M4.5 12h15M4.5 17h15" />}
      {name === 'moreVertical' && (<><Circle cx={12} cy={5} r={1.3} fill={strokeColor} /><Circle cx={12} cy={12} r={1.3} fill={strokeColor} /><Circle cx={12} cy={19} r={1.3} fill={strokeColor} /></>)}
      {name === 'users' && (<><Circle {...p} cx={9} cy={8.5} r={3} /><Path {...p} d="M3.5 19c1.2-2.8 3.2-4 5.5-4s4.3 1.2 5.5 4" /><Circle {...p} cx={16.5} cy={9.5} r={2.3} /><Path {...p} d="M16.5 14.8c1.8.2 3.3 1.3 4.2 3.4" /></>)}
      {name === 'heart' && <Path {...p} d="M12 20s-7-4.5-7-9.8A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7 3.2C19 15.5 12 20 12 20z" />}
      {name === 'repeat' && <Path {...p} d="M17 4l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 20l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" />}
      {name === 'image' && (<><Rect {...p} x={3.5} y={4.5} width={17} height={15} rx={3} /><Circle {...p} cx={8.8} cy={9.5} r={1.6} /><Path {...p} d="M20.5 15.5l-4.5-4.5-6.5 6.5-2.5-2.5-3.5 3.5" /></>)}
      {name === 'plus' && <Path {...p} d="M12 5v14M5 12h14" />}
      {name === 'messageCircle' && <Path {...p} d="M12 20a8 8 0 1 0-6.8-3.8L4 20.2l4-1.1A8 8 0 0 0 12 20z" />}
      {name === 'trash' && <Path {...p} d="M4.5 7h15M9.5 4.5h5M7.5 7l.8 11.5a1.5 1.5 0 0 0 1.5 1.4h4.4a1.5 1.5 0 0 0 1.5-1.4L16.5 7M10 10.5v5.5M14 10.5v5.5" />}
      {name === 'whatsapp' && (<><Path {...p} d="M12 3.8a8.2 8.2 0 0 0-7 12.4L4 20.2l4.2-1A8.2 8.2 0 1 0 12 3.8z" /><Path {...p} d="M9.6 9.2c-.2-.5-.5-.5-.8-.5h-.5c-.3 0-.7.2-.9.6-.2.4-.7 1.3-.3 2.5.4 1.2 1.6 2.6 3.1 3.4 1.5.7 2.2.6 2.7.5.5-.1 1.2-.6 1.4-1.1.2-.5.2-.9.1-1-.1-.2-.4-.3-.9-.5-.5-.3-1-.5-1.2-.3-.2.2-.5.6-.7.8-.2.2-.4.2-.7 0-.3-.1-1.3-.5-2-1.4-.5-.6-.9-1.3-1-1.6-.1-.3 0-.5.2-.7.2-.2.4-.5.5-.7.1-.2.1-.4 0-.7z" /></>)}
      {name === 'telegram' && <Path {...p} d="M20.2 4.8L3.8 11.3c-.7.3-.7 1.3.1 1.5l4.2 1.3 1.7 5.1c.2.6 1 .7 1.4.2l2.4-2.8 4.4 3.2c.6.4 1.4.1 1.6-.6l2.4-13c.2-.9-.7-1.6-1.8-1.4zM8.1 14.1l9.5-6.1-7.4 7.7" />}
      {name === 'xBrand' && <Path {...p} d="M4.5 4.5l6.4 8.5L4.5 19.5h2l5.1-5.4 4.1 5.4h3.8l-6.7-8.9L18.8 4.5h-2l-4.7 5-3.8-5z" />}
      {name === 'instagram' && (<><Rect {...p} x={3.8} y={3.8} width={16.4} height={16.4} rx={4.5} /><Circle {...p} cx={12} cy={12} r={3.6} /><Circle cx={16.8} cy={7.2} r={1} fill={strokeColor} /></>)}
    </Svg>
  );
}
