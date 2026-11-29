import Svg, { Circle, Path } from 'react-native-svg';

/** Decorative, non-interactive seal. Meaning is always expressed in nearby text. */
export function ArcaneSigil({ size = 56, color = '#f4dba6' }: { size?: number; color?: string }) {
  return <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false} pointerEvents="none">
    <Circle cx={50} cy={50} r={45} fill="none" stroke={color} strokeWidth={1} opacity={0.45} />
    <Circle cx={50} cy={50} r={35} fill="none" stroke={color} strokeWidth={1} strokeDasharray="2 6" />
    <Path d="M50 11 L63 37 L89 50 L63 63 L50 89 L37 63 L11 50 L37 37 Z" fill="none" stroke={color} strokeWidth={1.5} />
    <Path d="M55 30 A21 21 0 1 0 69 62 A25 25 0 0 1 55 30 Z" fill={color} />
    <Circle cx={67} cy={34} r={2} fill={color} />
  </Svg>;
}
