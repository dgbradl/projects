import { StyleSheet, View } from 'react-native';

import { Sparkle } from './Icons';

// A loose scatter of retro four-point sparkles behind/around content.
export function SparkleRow({ color = 'rgba(38,34,29,0.6)', size = 14 }: { color?: string; size?: number }) {
  return (
    <View style={styles.row} pointerEvents="none">
      <Sparkle size={size * 0.7} color={color} />
      <Sparkle size={size} color={color} />
      <Sparkle size={size * 0.55} color={color} />
    </View>
  );
}

// Positions sparkles at the corners of whatever it's laid over.
export function SparkleCorners({ color = 'rgba(38,34,29,0.45)' }: { color?: string }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.corner, { top: 6, left: 10 }]}>
        <Sparkle size={12} color={color} />
      </View>
      <View style={[styles.corner, { top: 22, right: 14 }]}>
        <Sparkle size={16} color={color} />
      </View>
      <View style={[styles.corner, { bottom: 18, left: 18 }]}>
        <Sparkle size={14} color={color} />
      </View>
      <View style={[styles.corner, { bottom: 8, right: 26 }]}>
        <Sparkle size={10} color={color} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  corner: { position: 'absolute' },
});
