import { AlfaSlabOne_400Regular } from '@expo-google-fonts/alfa-slab-one';
import { Caveat_400Regular, Caveat_700Bold } from '@expo-google-fonts/caveat';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_700Bold } from '@expo-google-fonts/lora';
import { Oswald_500Medium } from '@expo-google-fonts/oswald';
import { useFonts } from 'expo-font';

export function useAppFonts(): boolean {
  const [loaded] = useFonts({
    AlfaSlabOne_400Regular,
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_700Bold,
    Oswald_500Medium,
    Caveat_400Regular,
    Caveat_700Bold,
  });
  return loaded;
}
