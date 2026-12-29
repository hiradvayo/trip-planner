import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { digits, getLanguage, tr } from './i18n';
import { locate } from './locate';
import { planDay, toTime } from './planner';
import { useTheme } from './theme';
import { dayStops, geoOf, hotelSpot, shortDate, weekday, withGeo } from './trips';
import { Button, Card, Chips, Icon, Press, Sheet, T, ui } from './ui';

const STARTS = [8 * 60, 9 * 60, 10 * 60, 11 * 60];

// Proposes an order and times for one day. Nothing changes until the user accepts.
export default function PlanSheet({ trip, day, update, remove, onClose }) {
  const c = useTheme();
  const stops = dayStops(trip, day);
  const [status, setStatus] = useState('finding');
  const [progress, setProgress] = useState(null);
  const [missing, setMissing] = useState([]);
  const [start, setStart] = useState(9 * 60);
  // Meals and journeys with a time are usually booked, so they start out kept.
  const [kept, setKept] = useState(() => stops.filter((a) => a.time && a.type !== 'sight').map((a) => a.id));

  async function find() {
    setStatus('finding');
    try {
      const result = await locate(trip, stops, getLanguage(), (n, total) => setProgress({ n, total }));
      update((t) => withGeo(t, result));
      setMissing(result.missing);
      setStatus('ready');
    } catch (e) {
      setStatus(/429|504/.test(e.message) ? 'busy' : 'offline');
    }
  }
  useEffect(() => {
    find();
  }, []);

  const origin = hotelSpot(trip);
  const items = stops.flatMap((a) => {
    const geo = geoOf(a, trip.destination);
    return geo ? [{ id: a.id, name: a.name, type: a.type, time: a.time, fixed: Boolean(a.time) && kept.includes(a.id), lat: geo.lat, lon: geo.lon, hours: geo.hours }] : [];
  });
  const key = JSON.stringify([items, origin, start, day]);
  const plan = useMemo(() => (status === 'ready' && items.length ? planDay(items, { origin, dayStart: start, date: day }) : null), [key, status]);
  const changed = plan?.best.stops.some((s) => toTime(s.start) !== s.item.time);
  const unplaced = trip.activities.filter((a) => a.day === day && a.type !== 'stay' && !a.place?.trim());

  function use() {
    const times = Object.fromEntries(plan.best.stops.map((s) => [s.item.id, toTime(s.start)]));
    remove(tr('Day re-planned'), (t) => ({ ...t, activities: t.activities.map((a) => (a.id in times ? { ...a, time: times[a.id] } : a)) }));
    onClose();
  }

  const leg = (l) => (l.mode === 'walk' ? tr('{n} min walk', { n: digits(l.minutes) }) : tr('About {n} min by bus, train or taxi', { n: digits(l.minutes) }));

  return (
    <Sheet title={tr('Plan {day}', { day: `${weekday(day)} ${shortDate(day)}` })} onClose={onClose}>
      {status === 'finding' && (
        <View style={{ gap: 10, alignItems: 'center', paddingVertical: 20 }}>
          <ActivityIndicator size="large" color={c.accent} />
          {progress && <T muted>{tr('Finding place {n} of {total}', { n: digits(progress.n), total: digits(progress.total) })}</T>}
        </View>
      )}
      {(status === 'offline' || status === 'busy') && (
        <>
          <T muted>{status === 'busy' ? tr('The map service is busy. Try again in a minute.') : tr('Could not reach the map service. Check your connection.')}</T>
          <Button soft title={tr('Try again')} onPress={find} />
        </>
      )}
      {status === 'ready' && (
        <>
          {!origin && <T muted>{tr('Add your hotel to start and end the day there.')}</T>}
          <T variant="label" muted>{tr('Start the day at')}</T>
          <Chips options={STARTS.map((m) => ({ id: m, label: digits(toTime(m)) }))} value={start} onChange={setStart} />
          {stops.some((a) => a.time) && (
            <>
              <T variant="label" muted>{tr('Booked times to keep')}</T>
              <View style={ui.wrap}>
                {stops.filter((a) => a.time).map((a) => {
                  const on = kept.includes(a.id);
                  return (
                    <Press key={a.id} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={tr('Keep the time of {name}', { name: a.name })}
                      onPress={() => setKept(on ? kept.filter((id) => id !== a.id) : [...kept, a.id])} style={[ui.chip, { backgroundColor: c.soft }]}>
                      <Icon name={on ? 'lock-closed' : 'lock-open-outline'} size={15} color={on ? c.accent : c.muted} />
                      <T variant="label">{digits(a.time)} {a.name}</T>
                    </Press>
                  );
                })}
              </View>
            </>
          )}
          {plan && (
            <>
              <T variant="heading">
                {!plan.reordered ? tr('This order is already a good one.')
                  : tr('Travelling: about {new} min instead of {old} min', { new: digits(plan.best.travelling), old: digits(plan.current.travelling) })}
              </T>
              <Card style={{ gap: 12 }}>
                {plan.best.stops.map((s) => (
                  <View key={s.item.id} style={{ gap: 2 }}>
                    {s.leg && <T variant="label" muted>{leg(s.leg)}</T>}
                    <View style={[ui.row, { alignItems: 'flex-start' }]}>
                      <T variant="strong" style={{ width: 48 }}>{toTime(s.start) ? digits(toTime(s.start)) : '—'}</T>
                      <View style={ui.grow}>
                        <T variant="strong">{s.item.name}</T>
                        {s.closed && <T color={c.danger}>{tr('The map says it is closed then.')}</T>}
                        {s.late > 0 && <T color={c.danger}>{tr('You would be about {n} min late.', { n: digits(s.late) })}</T>}
                      </View>
                    </View>
                  </View>
                ))}
                {plan.best.back && <T variant="label" muted>{tr('Back to the hotel:')} {leg(plan.best.back)}</T>}
              </Card>
              {changed && <Button icon="checkmark" title={tr('Use this plan')} onPress={use} />}
            </>
          )}
          {!plan && <T muted>{tr('None of these places were found on the map.')}</T>}
          {missing.length > 0 && <T color={c.danger}>{tr('Not found on the map: {names}. Try a clearer place name.', { names: missing.join(', ') })}</T>}
          {unplaced.length > 0 && <T muted>{tr('Left as they are, without a place: {names}', { names: unplaced.map((a) => a.name).join(', ') })}</T>}
          <T variant="label" muted>{tr('Times are estimates from straight-line distances. Check real directions with the arrow.')}</T>
        </>
      )}
    </Sheet>
  );
}
