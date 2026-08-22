import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, radii } from '@/theme/tokens';

import { Sparkle, Starburst } from './Icons';

// The title-card lockup from the design file: "Hold" on a skewed sage panel,
// "That" in a script oval, "Thought" on a tilted cream panel — with halftone
// dots, diamonds and sparkles scattered around.

function Halftone({ size = 46, color = 'rgba(38,34,29,0.4)' }: { size?: number; color?: string }) {
  const dots = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4 - r; c++) {
      dots.push(<Circle key={`${r}-${c}`} cx={5 + c * 12} cy={5 + r * 12} r={2.4 - r * 0.3} fill={color} />);
    }
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 46 46">
      {dots}
    </Svg>
  );
}

function Diamond({ size = 10, color = colors.charcoal }: { size?: number; color?: string }) {
  return <View style={{ width: size, height: size, backgroundColor: color, transform: [{ rotate: '45deg' }] }} />;
}

export function RetroLogo() {
  return (
    <View style={styles.stage}>
      {/* scattered ornaments */}
      <View style={[styles.orn, { top: -6, left: 6 }]}>
        <Sparkle size={20} color={colors.charcoal} />
      </View>
      <View style={[styles.orn, { top: 30, right: -2 }]}>
        <Starburst size={16} color={colors.charcoal} />
      </View>
      <View style={[styles.orn, { top: 88, left: -10 }]}>
        <Diamond size={9} />
      </View>
      <View style={[styles.orn, { bottom: 10, right: 2 }]}>
        <Sparkle size={14} color={colors.charcoal} />
      </View>
      <View style={[styles.orn, { top: -2, right: 54 }]}>
        <Halftone />
      </View>
      <View style={[styles.orn, { bottom: -8, left: 30 }]}>
        <Halftone color="rgba(38,34,29,0.3)" />
      </View>

      {/* HOLD on a skewed sage panel */}
      <View style={[styles.panelShadow, styles.holdShadow]} />
      <View style={[styles.panel, styles.holdPanel]}>
        <Text style={styles.holdText}>Hold</Text>
      </View>

      {/* THAT in a script oval, overlapping */}
      <View style={styles.thatOvalWrap}>
        <View style={styles.thatOval}>
          <Text style={styles.thatText}>That</Text>
        </View>
      </View>

      {/* THOUGHT on a tilted cream panel */}
      <View style={[styles.panelShadow, styles.thoughtShadow]} />
      <View style={[styles.panel, styles.thoughtPanel]}>
        <Text style={styles.thoughtText}>Thought</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingVertical: 18, width: 300, alignSelf: 'center' },
  orn: { position: 'absolute', zIndex: 3 },
  panel: {
    borderWidth: 2.5,
    borderColor: colors.charcoal,
    borderRadius: radii.card / 3,
    paddingHorizontal: 26,
    paddingVertical: 8,
  },
  panelShadow: {
    position: 'absolute',
    backgroundColor: colors.charcoal,
    borderRadius: radii.card / 3,
  },
  holdPanel: {
    backgroundColor: colors.sage,
    transform: [{ rotate: '-4deg' }, { skewX: '-6deg' }],
    zIndex: 1,
  },
  holdShadow: {
    top: 24,
    left: 66,
    width: 158,
    height: 62,
    transform: [{ rotate: '-4deg' }, { skewX: '-6deg' }, { translateX: 5 }, { translateY: 5 }],
  },
  holdText: {
    fontFamily: 'PlayfairDisplay_800ExtraBold',
    fontSize: 40,
    color: colors.ink,
  },
  thatOvalWrap: { zIndex: 2, marginTop: -14, alignSelf: 'flex-end', marginRight: 34 },
  thatOval: {
    borderWidth: 2.5,
    borderColor: colors.charcoal,
    backgroundColor: colors.cream,
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 2,
    transform: [{ rotate: '-7deg' }],
  },
  thatText: {
    fontFamily: 'DancingScript_700Bold',
    fontSize: 30,
    color: colors.ink,
  },
  thoughtPanel: {
    backgroundColor: colors.card,
    transform: [{ rotate: '2.5deg' }],
    marginTop: -10,
    zIndex: 1,
  },
  thoughtShadow: {
    bottom: 12,
    left: 32,
    width: 236,
    height: 70,
    transform: [{ rotate: '2.5deg' }, { translateX: 6 }, { translateY: 6 }],
  },
  thoughtText: {
    fontFamily: 'PlayfairDisplay_800ExtraBold',
    fontSize: 44,
    color: colors.ink,
  },
});
