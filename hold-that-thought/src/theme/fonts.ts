import { Caveat_400Regular, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { DancingScript_600SemiBold, DancingScript_700Bold } from '@expo-google-fonts/dancing-script';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_600SemiBold } from '@expo-google-fonts/lora';
import { Oswald_500Medium } from '@expo-google-fonts/oswald';
import { PlayfairDisplay_700Bold, PlayfairDisplay_800ExtraBold } from '@expo-google-fonts/playfair-display';
import { useFonts } from 'expo-font';

export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    PlayfairDisplay_700Bold,
    PlayfairDisplay_800ExtraBold,
    DancingScript_600SemiBold,
    DancingScript_700Bold,
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_600SemiBold,
    Oswald_500Medium,
    Caveat_400Regular,
    Caveat_700Bold,
  });
  return loaded;
}
