import { useState } from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
import { BOOKING_TYPES, mapUrl, newId, upsert } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, IconButton, Input, Press, Sheet, T, ui } from '../ui';

function BookingSheet({ item, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [form, setForm] = useState({ type: 'flight', title: '', code: '', when: '', address: '', ...item });
  const [error, setError] = useState(null);
  const field = (key) => ({ value: form[key], onChangeText: (value) => setForm((f) => ({ ...f, [key]: value })) });
  const save = () => {
    if (!form.title.trim()) return setError('Give the booking a name.');
    onSave({ ...form, id: item.id || newId(), title: form.title.trim() });
  };

  return (
    <Sheet title={item.id ? 'Edit booking' : 'Add booking'} onClose={onClose}>
      <Chips options={BOOKING_TYPES} value={form.type} onChange={(type) => setForm((f) => ({ ...f, type }))} />
      <Input label="Name" placeholder="Flight to Rome" {...field('title')} />
      <Input label="Confirmation code or flight number" placeholder="Optional" autoCapitalize="characters" autoCorrect={false} {...field('code')} />
      <Input label="When" placeholder="15 Jun, 08:40" {...field('when')} />
      <Input label="Address" placeholder="Optional" {...field('address')} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title="Save booking" onPress={save} />
      {item.id && <Button danger icon="trash-outline" title="Delete booking" onPress={onDelete} />}
    </Sheet>
  );
}

export default function Bookings({ trip, update, remove }) {
  const c = useTheme();
  const [editing, setEditing] = useState(null);

  return (
    <View style={ui.grow}>
      <ScrollView contentContainerStyle={ui.page}>
        {trip.bookings.map((b) => {
          const type = BOOKING_TYPES.find((t) => t.id === b.type) || BOOKING_TYPES[4];
          return (
            <Card key={b.id} style={ui.row}>
              <Press accessibilityLabel={`Edit ${b.title}`} onPress={() => setEditing(b)} style={[ui.row, ui.grow]}>
                <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                <View style={ui.grow}>
                  <T variant="strong">{b.title}</T>
                  {!!b.when && <T muted>{b.when}</T>}
                  {!!b.code && <T variant="strong" color={c.accent} selectable>{b.code}</T>}
                  {!!b.address && <T muted>{b.address}</T>}
                </View>
              </Press>
              {!!b.address && (
                <IconButton name="navigate-outline" label={`Map of ${b.title}`} color={c.accent}
                  onPress={() => Linking.openURL(mapUrl(b.address, trip.destination, Platform.OS))} />
              )}
            </Card>
          );
        })}
        {trip.bookings.length === 0 && <Empty icon="document-text-outline" title="No bookings yet" text="Keep flight numbers, hotel addresses and confirmation codes here." />}
      </ScrollView>
      <Fab label="Add booking" onPress={() => setEditing({})} />
      {editing && (
        <BookingSheet
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(item) => { update((t) => ({ ...t, bookings: upsert(t.bookings, item) })); setEditing(null); }}
          onDelete={() => {
            remove('Booking deleted', (t) => ({ ...t, bookings: t.bookings.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </View>
  );
}
