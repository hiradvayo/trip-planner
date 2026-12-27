import { useState } from 'react';
import { tr } from './i18n';
import { View } from 'react-native';
import Calendar from './Calendar';
import { useTheme } from './theme';
import { COVERS, CURRENCIES, tripError } from './trips';
import { Button, Chips, Icon, Input, Press, Sheet, T, ui } from './ui';

export default function TripSheet({ trip, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [form, setForm] = useState({
    destination: trip?.destination || '', start: trip?.start || '', end: trip?.end || '',
    cover: trip?.cover || COVERS[0], currency: trip?.currency || '$',
  });
  const [error, setError] = useState(null);
  const set = (changes) => setForm((f) => ({ ...f, ...changes }));

  function save() {
    const problem = tripError(form);
    if (problem) return setError(problem);
    onSave({ ...form, destination: form.destination.trim(), end: form.end || form.start });
  }

  return (
    <Sheet title={trip ? tr('Edit trip') : tr('New trip')} onClose={onClose}>
      <Input label={tr("Destination")} placeholder={tr("Where to?")} value={form.destination} onChangeText={(destination) => set({ destination })} maxLength={40} />
      <Calendar start={form.start} end={form.end} onChange={(start, end) => set({ start, end })} />
      <T variant="label" muted>{tr("Cover colour")}</T>
      <View style={ui.wrap}>
        {COVERS.map((color, i) => (
          <Press key={color} accessibilityLabel={tr('Colour {n}', { n: i + 1 })} onPress={() => set({ cover: color })} style={[ui.badge, { backgroundColor: color, borderRadius: 20 }]}>
            {form.cover === color && <Icon name="checkmark" size={20} color="#fff" />}
          </Press>
        ))}
      </View>
      <T variant="label" muted>{tr("Currency")}</T>
      <Chips options={CURRENCIES.map((id) => ({ id, label: tr(id) }))} value={form.currency} onChange={(currency) => set({ currency })} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title={trip ? tr('Save changes') : tr('Create trip')} onPress={save} />
      {onDelete && <Button danger icon="trash-outline" title={tr("Delete trip")} onPress={onDelete} />}
    </Sheet>
  );
}
