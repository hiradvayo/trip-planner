import { useState } from 'react';
import { digits, isRTL, tr } from './i18n';
import { View } from 'react-native';
import { useTheme } from './theme';
import { dayState, monthGrid, monthName, shortDate, today } from './trips';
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
        {!start ? tr('Dates · tap the first day') : !end ? tr('From {date} · tap the last day', { date: shortDate(start) }) : `${shortDate(start)} – ${shortDate(end)}`}
      </T>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <IconButton name={isRTL() ? 'chevron-forward' : 'chevron-back'} label={tr("Previous month")} onPress={() => move(-1)} />
        <T variant="strong">{monthName(view.month)} {digits(view.year)}</T>
        <IconButton name={isRTL() ? 'chevron-back' : 'chevron-forward'} label={tr("Next month")} onPress={() => move(1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {(isRTL() ? ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S']).map((d, i) => (
          <T key={i} variant="label" muted style={{ width: '14.28%', textAlign: 'center' }}>{d}</T>
        ))}
        {monthGrid(view.year, view.month, isRTL() ? 6 : 1).map((day, i) => {
          if (!day) return <View key={`empty${i}`} style={{ width: '14.28%' }} />;
          const { edge, inside } = dayState(day, start, end);
          return (
            <Press key={day} accessibilityLabel={day} aria-selected={edge || inside} onPress={() => pick(day)} style={{ width: '14.28%', height: 40, padding: 2 }}>
              <View style={{ flex: 1, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: edge ? c.accent : inside ? c.soft : 'transparent' }}>
                <T color={edge ? c.onAccent : day === today() ? c.accent : c.text} style={day === today() && { fontWeight: '800' }}>{digits(+day.slice(8))}</T>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
