import type { ReactNode } from 'react';
import { ImageBackground, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { grainDataUri } from '@/theme/grainDataUri';
import { colors } from '@/theme/tokens';

const grain = require('../../assets/textures/paper-grain.png');

export type ScreenTone = 'cream' | 'sage' | 'charcoal' | 'pink';

const toneColors: Record<ScreenTone, string> = {
  cream: colors.cream,
  sage: colors.sage,
  charcoal: colors.charcoal,
  pink: colors.pink,
};

interface Props {
  children: ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  tone?: ScreenTone;
}

// Textured paper backdrop in the design file's screen tones (cream, sage,
// charcoal, pink). react-native-web doesn't support resizeMode="repeat", so
// web tiles the grain with CSS instead.
export function PaperScreen({ children, style, edges = ['top', 'left', 'right'], tone = 'cream' }: Props) {
  return (
    <View style={[styles.base, { backgroundColor: toneColors[tone] }]}>
      {Platform.OS === 'web' ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.grain,
            { backgroundImage: `url(${grainDataUri})`, backgroundRepeat: 'repeat' } as ViewStyle,
          ]}
        />
      ) : (
        <ImageBackground source={grain} resizeMode="repeat" style={StyleSheet.absoluteFill} imageStyle={styles.grain} />
      )}
      <SafeAreaView edges={edges} style={[styles.content, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  base: { flex: 1 },
  grain: { opacity: 0.5 },
  content: { flex: 1 },
});
