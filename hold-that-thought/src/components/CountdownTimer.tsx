import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { colors, type } from '@/theme/tokens';

function format(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (days > 0) return `${days}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${String(sec).padStart(2, '0')}s`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function CountdownTimer({ until, onDone }: { until: number; onDone?: () => void }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (now >= until) onDone?.();
  }, [now, until, onDone]);

  return (
    <Text style={[type.labelBig, styles.time]} testID="countdown">
      {format(until - now)}
    </Text>
  );
}

const styles = StyleSheet.create({
  time: { color: colors.stamp, textAlign: 'center' },
});
