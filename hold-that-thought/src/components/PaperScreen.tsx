import type { ReactNode } from 'react';
import { ImageBackground, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { grainDataUri } from '@/theme/grainDataUri';
import { colors } from '@/theme/tokens';

const grain = require('../../assets/textures/paper-grain.png');

interface Props {
  children: ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

// Aged-paper backdrop for every screen: flat cream base with a tiled grain
// overlay. react-native-web doesn't support resizeMode="repeat", so web tiles
// the texture with CSS instead.
export function PaperScreen({ children, style, edges = ['top', 'left', 'right'] }: Props) {
  return (
    <View style={styles.base}>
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
  base: { flex: 1, backgroundColor: colors.paper },
  grain: { opacity: 0.5 },
  content: { flex: 1 },
});
