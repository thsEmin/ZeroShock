// A bottom sheet over a map that works like the one in Google Maps: drag it down to see the map,
// drag it up to fill the screen. It rests at one of three heights.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';

export type Snap = 'peek' | 'half' | 'full';
type Heights = Record<Snap, number>;
type PointerLike = { pointerId: number; pointerType: string; offsetX: number; target: { clientWidth: number; setPointerCapture: (id: number) => void } };

type Props = {
  snap: Snap;
  onSnap: (snap: Snap) => void;
  heights: Heights;
  handleLabel: string;
  /** Stays visible when the sheet is down. */
  header: ReactNode;
  onHeaderHeight: (height: number) => void;
  /** The scrolling part. Changing `listKey` starts it from the top again. */
  children: ReactNode;
  listKey: string;
  footer: ReactNode;
  /** Desktop: a fixed panel along the right edge instead of a sheet that slides up over the map. */
  side?: boolean;
};

/** Width of the side panel on wide screens; the map takes the rest. */
export const SIDE_PANEL_WIDTH = 460;

const SLOP = 6; // px of movement before a tap becomes a drag
const THROW_MS = 200; // how far ahead a flick carries the sheet
const NEXT: Record<Snap, Snap> = { peek: 'half', half: 'full', full: 'peek' }; // tapping the handle

// With a mouse the wheel scrolls the list at any height. With a finger, a swipe moves the sheet until it is full.
const hasMouse = () => Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;

/** Browser only: letting go of a drag also clicks whatever is under the mouse, such as the handle or a place. Ignore that click. */
function swallowClick() {
  const stop = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
  document.addEventListener('click', stop, true);
  setTimeout(() => document.removeEventListener('click', stop, true), 0);
}

/** The sheet's moving parts. Made once, so a drag is not interrupted when the screen redraws. */
function createSheet(start: Snap, startHeights: Heights, onDragging: (on: boolean) => void, onRest: (snap: Snap) => void) {
  const height = new Animated.Value(startHeights[start]);
  let snap = start;
  let heights = startHeights;
  let onSnap: Props['onSnap'] = () => {};
  let from = heights[start]; // height when the drag began
  let lead = 0; // distance moved before the move was recognised as a drag
  let scrollY = 0;

  const settle = (to: Snap) => {
    Animated.spring(height, { toValue: heights[to], bounciness: 0, useNativeDriver: false })
      .start(({ finished }) => { if (finished) onRest(to); });
  };
  const at = (dy: number) => Math.max(heights.peek, Math.min(heights.full, from - lead - dy));
  const release = (dy: number, vy: number) => {
    const aim = at(dy) - vy * THROW_MS;
    const to = (['peek', 'half', 'full'] as const).reduce((best, s) => (Math.abs(heights[s] - aim) < Math.abs(heights[best] - aim) ? s : best));
    snap = to;
    if (Platform.OS === 'web') swallowClick();
    onDragging(false);
    onSnap(to);
    settle(to);
  };
  const pan = (mayDrag: (dy: number) => boolean) => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => {
      const drag = Math.abs(g.dy) > SLOP && Math.abs(g.dy) > Math.abs(g.dx) && mayDrag(g.dy);
      if (drag) lead = g.dy;
      return drag;
    },
    onPanResponderGrant: () => {
      onDragging(true);
      height.stopAnimation((value) => { from = value; });
    },
    onPanResponderMove: (_, g) => height.setValue(at(g.dy)),
    onPanResponderRelease: (_, g) => release(g.dy, g.vy),
    onPanResponderTerminate: (_, g) => release(g.dy, 0),
    onPanResponderTerminationRequest: () => false,
  });

  return {
    height,
    headerPan: pan(() => true),
    // When the sheet is full, the list scrolls; pulling down from its top lowers the sheet.
    bodyPan: pan((dy) => snap !== 'full' || (dy > 0 && scrollY <= 0)),
    moveTo(to: Snap, nextHeights: Heights, listener: Props['onSnap']) {
      snap = to;
      heights = nextHeights;
      onSnap = listener;
      settle(to);
    },
    scrolled(y: number) { scrollY = y; },
  };
}

export function DraggableSheet({ snap, onSnap, heights, handleLabel, header, onHeaderHeight, children, listKey, footer, side }: Props) {
  const { colors } = useTheme();
  const [dragging, setDragging] = useState(false);
  const [resting, setResting] = useState<Snap>(snap); // the height the last animation finished at
  const [sheet] = useState(() => createSheet(snap, heights, setDragging, setResting));
  const [mouse] = useState(hasMouse);
  const list = useRef<ScrollViewInstance>(null);
  const { peek, half, full } = heights;
  const listScrolls = snap === 'full' || mouse;

  useEffect(() => { sheet.moveTo(snap, { peek, half, full }, onSnap); }, [sheet, snap, peek, half, full, onSnap]);
  useEffect(() => { sheet.scrolled(0); }, [sheet, listKey]);
  useEffect(() => { if (!listScrolls) list.current?.scrollTo({ y: 0, animated: false }); }, [listScrolls]);

  const hidden = snap === 'peek' && resting === 'peek' && !dragging;

  if (side) {
    return (
      <View style={[styles.side, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.header, styles.sideHeader]}>{header}</View>
        <ScrollView key={listKey} style={styles.body} contentContainerStyle={styles.list}>
          {children}
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </View>
    );
  }

  return (
    <Animated.View style={[styles.sheet, { height: sheet.height, backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View {...sheet.headerPan.panHandlers} {...holdMouse} style={webDrag} onLayout={(e) => onHeaderHeight(Math.ceil(e.nativeEvent.layout.height))}>
        <Pressable accessibilityRole="button" accessibilityLabel={handleLabel} accessibilityState={{ expanded: snap !== 'peek' }}
          aria-expanded={snap !== 'peek'} onPress={() => onSnap(NEXT[snap])} style={styles.handleArea}>
          <View style={[styles.handle, { backgroundColor: colors.handle }]} />
        </Pressable>
        <View style={styles.header}>{header}</View>
      </View>
      <View {...sheet.bodyPan.panHandlers} {...holdMouse} style={[styles.body, !listScrolls && webDrag, hidden && { display: 'none' }]}>
        <ScrollView key={listKey} ref={list} style={styles.body} contentContainerStyle={styles.list} scrollEnabled={listScrolls}
          bounces={false} overScrollMode="never" scrollEventThrottle={16} onScroll={(e) => sheet.scrolled(e.nativeEvent.contentOffset.y)}>
          {children}
        </ScrollView>
        <View style={styles.footer}>{footer}</View>
      </View>
    </Animated.View>
  );
}

// Browser-only styles: a drag moves the sheet instead of scrolling the page or selecting text.
const webDrag = (Platform.OS === 'web' ? { touchAction: 'none', userSelect: 'none' } : {}) as ViewStyle;

// Browser only: a mouse drag that leaves the sheet still belongs to it (a finger already behaves this way).
const holdMouse = (Platform.OS === 'web' ? {
  onPointerDown: ({ nativeEvent: e }: { nativeEvent: PointerLike }) => {
    const { clientWidth } = e.target;
    if (e.pointerType === 'mouse' && !(clientWidth && e.offsetX > clientWidth)) e.target.setPointerCapture(e.pointerId); // not on a scrollbar
  },
} : {}) as ViewProps;

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 1 },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, width: SIDE_PANEL_WIDTH, borderLeftWidth: StyleSheet.hairlineWidth },
  sideHeader: { paddingTop: 16 },
  handleArea: { paddingVertical: 12 },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  header: { paddingHorizontal: 16, paddingBottom: 10, gap: 8 },
  body: { flex: 1 },
  list: { paddingHorizontal: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, gap: 4 },
});
