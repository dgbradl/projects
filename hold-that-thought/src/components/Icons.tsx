import Svg, { Circle, Path, Rect } from 'react-native-svg';

import type { CategoryId } from '@/domain/types';

interface IconProps {
  size?: number;
  color?: string;
}

// Four-point retro sparkle, the design's signature ornament.
export function Sparkle({ size = 16, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1 C13 8 16 11 23 12 C16 13 13 16 12 23 C11 16 8 13 1 12 C8 11 11 8 12 1 Z" fill={color} />
    </Svg>
  );
}

export function Heart({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 21 C5 15.5 2 12 2 8.2 C2 5.3 4.3 3 7.2 3 C9.1 3 10.9 4 12 5.6 C13.1 4 14.9 3 16.8 3 C19.7 3 22 5.3 22 8.2 C22 12 19 15.5 12 21 Z"
        fill={color}
      />
    </Svg>
  );
}

export function Flame({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2 C12.5 6 16 7.5 17.5 11 C19 14.5 17.5 19 13.5 20.6 C14.6 18.8 14.3 16.8 13 15.5 C11.9 17 9.9 17.4 9.5 19.7 C7 18 5.5 15 6.5 11.8 C7.5 8.6 11 7 12 2 Z"
        fill={color}
      />
    </Svg>
  );
}

export function Starburst({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 2 L13.6 8.5 L19 5 L15.5 10.4 L22 12 L15.5 13.6 L19 19 L13.6 15.5 L12 22 L10.4 15.5 L5 19 L8.5 13.6 L2 12 L8.5 10.4 L5 5 L10.4 8.5 Z"
        fill={color}
      />
    </Svg>
  );
}

export function Coffee({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 8 H17 V15 A5 5 0 0 1 12 20 H9 A5 5 0 0 1 4 15 Z" fill={color} />
      <Path d="M17 9.5 H19 A2.5 2.5 0 0 1 19 14.5 H17 V12.5 H18.8 A0.7 0.7 0 0 0 18.8 11.3 H17 Z" fill={color} />
      <Path d="M7.5 2.5 C7 4 8.5 4.5 8 6 M11.5 2.5 C11 4 12.5 4.5 12 6" stroke={color} strokeWidth={1.4} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function Leaf({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M20 4 C10 4 4 10 4 20 C14 20 20 14 20 4 Z" fill={color} />
      <Path d="M6 18 C10 14 14 10 18 6" stroke="#F8F3E7" strokeWidth={1.3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function Sprout({ size = 20, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 21 V10" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M12 11 C12 6.5 9 4 4.5 4 C4.5 8.5 7.5 11 12 11 Z" fill={color} />
      <Path d="M12 13 C12 9.5 14.5 7.5 19.5 7.5 C19.5 11.5 16.5 13.5 12 13 Z" fill={color} />
    </Svg>
  );
}

export function Lock({ size = 44, color = '#26221D' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={4} y={10} width={16} height={11} rx={2.5} fill={color} />
      <Path d="M8 10 V7.5 A4 4 0 0 1 16 7.5 V10" stroke={color} strokeWidth={2.6} fill="none" />
      <Circle cx={12} cy={15} r={1.6} fill="#F8F3E7" />
      <Path d="M12 15.8 L12 18" stroke="#F8F3E7" strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function Dice({ size = 18, color = '#F8F3E7' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={3} width={18} height={18} rx={4} fill={color} />
      <Circle cx={8.5} cy={8.5} r={1.7} fill="#211E1B" />
      <Circle cx={15.5} cy={8.5} r={1.7} fill="#211E1B" />
      <Circle cx={8.5} cy={15.5} r={1.7} fill="#211E1B" />
      <Circle cx={15.5} cy={15.5} r={1.7} fill="#211E1B" />
      <Circle cx={12} cy={12} r={1.7} fill="#211E1B" />
    </Svg>
  );
}

// --- bottom-nav icons ---

export function HomeIcon({ size = 22, color = '#F8F3E7' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 11 L12 3 L21 11 V20 A1.5 1.5 0 0 1 19.5 21.5 H14.5 V15 H9.5 V21.5 H4.5 A1.5 1.5 0 0 1 3 20 Z" fill={color} />
    </Svg>
  );
}

export function CardsIcon({ size = 22, color = '#F8F3E7' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={7.5} y={3.5} width={12} height={16} rx={2.5} fill={color} transform="rotate(8 13.5 11.5)" />
      <Rect x={4} y={4.5} width={12} height={16} rx={2.5} fill={color} stroke="#211E1B" strokeWidth={1.2} transform="rotate(-6 10 12.5)" />
    </Svg>
  );
}

export function PlusIcon({ size = 22, color = '#211E1B' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4 V20 M4 12 H20" stroke={color} strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
}

export function PersonIcon({ size = 22, color = '#F8F3E7' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={8} r={4} fill={color} />
      <Path d="M4 21 C4 16.5 7.5 14 12 14 C16.5 14 20 16.5 20 21 Z" fill={color} />
    </Svg>
  );
}

export function CategoryIcon({ categoryId, size = 22, color = '#26221D' }: IconProps & { categoryId: CategoryId }) {
  switch (categoryId) {
    case 'relationship':
      return <Heart size={size} color={color} />;
    case 'spicy':
      return <Flame size={size} color={color} />;
    case 'silly':
      return <Starburst size={size} color={color} />;
    case 'intimate':
      return <Sparkle size={size} color={color} />;
    case 'mundane':
      return <Coffee size={size} color={color} />;
    case 'conflict':
      return <Leaf size={size} color={color} />;
    case 'enhancing':
      return <Sprout size={size} color={color} />;
  }
}

// Google's four-colour "G". Brand guidelines require the mark keep its own
// colours on a light surface, so this one deliberately ignores `color`.
export function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M23.06 12.25c0-.85-.08-1.67-.22-2.45H12v4.64h6.2c-.27 1.44-1.08 2.66-2.3 3.48v2.9h3.72c2.18-2 3.44-4.96 3.44-8.57z"
        fill="#4285F4"
      />
      <Path
        d="M12 23.5c3.1 0 5.7-1.03 7.62-2.78l-3.72-2.9c-1.03.69-2.35 1.1-3.9 1.1-2.98 0-5.5-2.02-6.4-4.73H1.75v2.98C3.66 20.92 7.53 23.5 12 23.5z"
        fill="#34A853"
      />
      <Path
        d="M5.6 14.19a6.9 6.9 0 0 1 0-4.38V6.83H1.75a11.5 11.5 0 0 0 0 10.34l3.85-2.98z"
        fill="#FBBC05"
      />
      <Path
        d="M12 4.75c1.68 0 3.19.58 4.38 1.72l3.28-3.28C17.7 1.3 15.1.25 12 .25 7.53.25 3.66 2.83 1.75 6.83L5.6 9.81C6.5 7.1 9.02 4.75 12 4.75z"
        fill="#EA4335"
      />
    </Svg>
  );
}
