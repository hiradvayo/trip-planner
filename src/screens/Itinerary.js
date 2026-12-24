import { useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import Checks from './Checks';
import { useTheme } from '../theme';
import { ACTIVITY_TYPES, activitiesOn, formatTimeInput, mapUrl, newId, parseTime, shortDate, today, tripDays, upsert, weekday } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, IconButton, Input, Press, Sheet, T, ui } from '../ui';

function ActivitySheet({ item, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [name, setName] = useState(item.name || '');
  const [time, setTime] = useState(item.time || '');
  const [place, setPlace] = useState(item.place || '');
  const [type, setType] = useState(item.type || 'sight');
  const [error, setError] = useState(null);

  function save() {
    const parsed = parseTime(time);
    if (!name.trim()) return setError('Give the activity a name.');
    if (parsed === null) return setError('That time does not exist. Use 24-hour time, such as 14:30.');
    onSave({ id: item.id || newId(), day: item.day, name: name.trim(), place: place.trim(), time: parsed, type });
  }

  return (
    <Sheet title={item.id ? 'Edit activity' : 'Add activity'} onClose={onClose}>
      <Input label="What" placeholder="Visit the Colosseum" value={name} onChangeText={setName} />
      <View style={ui.row}>
        <Input style={{ width: 110 }} label="Time" placeholder="14:30" keyboardType="number-pad" value={time} onChangeText={(t) => setTime(formatTimeInput(t))} />
        <Input style={ui.grow} label="Place or note" placeholder="Optional" value={place} onChangeText={setPlace} />
      </View>
      <Chips options={ACTIVITY_TYPES} value={type} onChange={setType} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title="Save activity" onPress={save} />
      {item.id && <Button danger icon="trash-outline" title="Delete activity" onPress={onDelete} />}
    </Sheet>
  );
}

export default function Itinerary({ trip, update, remove }) {
  const c = useTheme();
  const days = tripDays(trip);
  const [selected, setSelected] = useState(days.includes(today()) ? today() : trip.start);
  const day = days.includes(selected) ? selected : days[0];
  const [editing, setEditing] = useState(null);
  const items = activitiesOn(trip, day);

  return (
    <View style={ui.grow}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 14, gap: 8 }}>
          {days.map((d) => {
            const on = d === day;
            return (
              <Press key={d} accessibilityLabel={`Day ${d}`} aria-selected={on} onPress={() => setSelected(d)}
                style={{ width: 62, paddingVertical: 10, borderRadius: 16, alignItems: 'center', backgroundColor: on ? c.accent : c.card }}>
                <T variant="label" color={on ? c.onAccent : c.muted}>{weekday(d)}</T>
                <T variant="heading" color={on ? c.onAccent : c.text}>{+d.slice(8)}</T>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: activitiesOn(trip, d).length ? (on ? c.onAccent : c.accent) : 'transparent' }} />
              </Press>
            );
          })}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={[ui.page, { paddingTop: 4 }]}>
        <Checks trip={trip} />
        <T variant="heading">
          {day >= trip.start && day <= trip.end ? `Day ${days.filter((d) => d >= trip.start && d <= day).length}` : 'Outside trip dates'} · {shortDate(day)}
        </T>
        {items.map((a) => {
          const type = ACTIVITY_TYPES.find((t) => t.id === a.type) || ACTIVITY_TYPES[4];
          return (
            <View key={a.id} style={[ui.row, { alignItems: 'flex-start' }]}>
              <T variant="label" muted style={{ width: 42, paddingTop: 20 }}>{a.time || '—'}</T>
              <Card style={[ui.grow, ui.row]}>
                <Press accessibilityLabel={`Edit ${a.name}`} onPress={() => setEditing(a)} style={[ui.row, ui.grow]}>
                  <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                  <View style={ui.grow}>
                    <T variant="strong">{a.name}</T>
                    {!!a.place && <T muted>{a.place}</T>}
                  </View>
                </Press>
                {!!a.place && (
                  <IconButton name="navigate-outline" label={`Map of ${a.place}`} color={c.accent}
                    onPress={() => Linking.openURL(mapUrl(a.place, trip.destination, Platform.OS))} />
                )}
              </Card>
            </View>
          );
        })}
        {items.length === 0 && <Empty icon="sunny-outline" title="A free day" text="Nothing planned yet. Add the first thing you want to do." />}
      </ScrollView>
      <Fab label="Add activity" onPress={() => setEditing({ day })} />
      {editing && (
        <ActivitySheet
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            update((t) => ({ ...t, activities: upsert(t.activities, item) }));
            setEditing(null);
          }}
          onDelete={() => {
            remove('Activity deleted', (t) => ({ ...t, activities: t.activities.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </View>
  );
}
