import { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from './theme';
import { monthGrid, monthName, shortDate, today } from './trips';
import { IconButton, Press, T, ui } from './ui';

// First tap picks the start, second tap the end.
export default function Calendar({ start, end, onChange }) {
  const c = useTheme();
  const [view, setView] = useState(() => {
    const iso = start || today();
    return { year: +iso.slice(0, 4), month: +iso.slice(5, 7) - 1 };
  });
  const move = (step) => {
    const d = new Date(Date.UTC(view.year, view.month + step, 1));
    setView({ year: d.getUTCFullYear(), month: d.getUTCMonth() });
  };
  const pick = (day) => (!start || end || day < start ? onChange(day, '') : onChange(start, day));

  return (
    <View style={{ gap: 6 }}>
      <T variant="label" muted>
        {!start ? 'Dates · tap the first day' : !end ? `From ${shortDate(start)} · tap the last day` : `${shortDate(start)} – ${shortDate(end)}`}
      </T>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <IconButton name="chevron-back" label="Previous month" onPress={() => move(-1)} />
        <T variant="strong">{monthName(view.month)} {view.year}</T>
        <IconButton name="chevron-forward" label="Next month" onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <T key={i} variant="label" muted style={{ width: '14.28%', textAlign: 'center' }}>{d}</T>
        ))}
        {monthGrid(view.year, view.month).map((day, i) => {
          if (!day) return <View key={`empty${i}`} style={{ width: '14.28%' }} />;
          const edge = day === start || day === end;
          const inside = start && end && day > start && day < end;
          return (
            <Press key={day} accessibilityLabel={day} aria-selected={edge || inside} onPress={() => pick(day)} style={{ width: '14.28%', height: 40, padding: 2 }}>
              <View style={{ flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? c.accent : inside ? c.soft : 'transparent' }}>
                <T color={edge ? c.onAccent : day === today() ? c.accent : c.text} style={day === today() && { fontWeight: '800' }}>{+day.slice(8)}</T>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
