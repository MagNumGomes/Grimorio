import { Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useColors } from '../theme/ThemeProvider';

/** Derived from the existing clock; no animation loop or screen wake lock. */
export function FocusDial({ elapsedMinutes, plannedMinutes, label }: { elapsedMinutes: number; plannedMinutes?: number; label: string }) {
  const c = useColors();
  const timed = !!plannedMinutes && plannedMinutes > 0;
  const seconds = Math.max(0, Math.floor((timed ? plannedMinutes! - elapsedMinutes : elapsedMinutes) * 60));
  const fraction = timed ? Math.max(0, Math.min(1, seconds / (plannedMinutes! * 60))) : 0;
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  return <View style={{ alignItems: 'center', gap: 8, paddingVertical: 12 }}>
    <View accessible accessibilityLabel={`${label}. ${timed ? 'Tempo restante' : 'Tempo decorrido'}: ${time}`} style={{ width: 180, height: 180, alignItems: 'center', justifyContent: 'center' }}>
      <Svg accessible={false} width={180} height={180} viewBox="0 0 180 180" style={{ position: 'absolute' }}>
        <Circle cx={90} cy={90} r={70} fill={c.paper} stroke={c.line} strokeWidth={7} />
        {timed && <Circle cx={90} cy={90} r={70} fill="none" stroke={c.goldDark} strokeWidth={7} strokeDasharray={`${2 * Math.PI * 70} ${2 * Math.PI * 70}`} strokeDashoffset={2 * Math.PI * 70 * (1 - fraction)} rotation={-90} origin="90,90" />}
        {Array.from({ length: 12 }, (_, i) => <Line key={i} x1={90} y1={5} x2={90} y2={11} stroke={c.goldDark} strokeWidth={2} rotation={i * 30} origin="90,90" />)}
      </Svg>
      <Text style={{ color: c.ink, fontSize: 28, fontWeight: '800' }}>{time}</Text>
    </View>
    <Text style={{ color: c.muted }}>{timed ? 'Tempo restante' : 'Tempo decorrido · cronômetro livre'}</Text>
    <Text style={{ color: c.ink, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{label}</Text>
  </View>;
}
