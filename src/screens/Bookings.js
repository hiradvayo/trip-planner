import { useState } from 'react';
import { toLatinDigits, tr, translated } from '../i18n';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { parseBooking } from '../paste';
import { useTheme } from '../theme';
import { BOOKING_TYPES, mapUrl, newId, shortDate, tripDays, upsert, weekday, whenLabel } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, IconButton, Input, Press, Sheet, T, ui } from '../ui';

function BookingSheet({ item, days, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [form, setForm] = useState({ type: 'flight', title: '', code: '', when: '', address: '', day: '', ...item });
  const [error, setError] = useState(null);
  const [pasted, setPasted] = useState(null); // null while the paste box is closed
  const [filled, setFilled] = useState(false);
  const fill = () => {
    if (!pasted.trim()) return setError(tr('Paste the confirmation text first.'));
    const found = Object.entries(parseBooking(toLatinDigits(pasted), days));
    // Anything already typed stays; only the type and day chips are replaced.
    setForm((f) => ({ ...f, ...Object.fromEntries(found.filter(([key, value]) => value && (!f[key] || key === 'type' || key === 'day'))) }));
    setPasted(null);
    setFilled(true);
    setError(null);
  };
  const field = (key) => ({ value: form[key], onChangeText: (value) => setForm((f) => ({ ...f, [key]: value })) });
  const save = () => {
    if (!form.title.trim()) return setError(tr('Give the booking a name.'));
    onSave({ ...form, id: item.id || newId(), title: form.title.trim() });
  };

  return (
    <Sheet title={item.id ? tr('Edit booking') : tr('Add booking')} onClose={onClose}>
      {!item.id && pasted === null && <Button soft icon="clipboard-outline" title={tr("Paste a confirmation")} onPress={() => setPasted('')} />}
      {pasted !== null && (
        <>
          <Input label={tr("Confirmation text")} placeholder={tr("Paste the email or message here")} value={pasted} onChangeText={setPasted} multiline />
          <Button title={tr("Fill in the details")} onPress={fill} />
        </>
      )}
      {filled && <T color={c.accent}>{tr("Filled in from your text. Check each field before saving.")}</T>}
      <Chips options={translated(BOOKING_TYPES)} value={form.type} onChange={(type) => setForm((f) => ({ ...f, type }))} />
      <Input label={tr("Name")} placeholder={tr("Flight to Rome")} {...field('title')} />
      <Input label={tr("Confirmation code or flight number")} placeholder={tr("Optional")} autoCapitalize="characters" autoCorrect={false} {...field('code')} />
      <T variant="label" muted>{tr("Day (shows it in travel day mode)")}</T>
      <Chips options={[{ id: '', label: tr('Any') }, ...days.map((d) => ({ id: d, label: `${weekday(d)} ${shortDate(d)}` }))]}
        value={form.day} onChange={(day) => setForm((f) => ({ ...f, day }))} />
      <Input label={tr("When")} placeholder={tr("15 Jun, 08:40")} {...field('when')} />
      <Input label={tr("Address")} placeholder={tr("Optional")} {...field('address')} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title={tr("Save booking")} onPress={save} />
      {item.id && <Button danger icon="trash-outline" title={tr("Delete booking")} onPress={onDelete} />}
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
              <Press accessibilityLabel={tr('Edit {name}', { name: b.title })} onPress={() => setEditing(b)} style={[ui.row, ui.grow]}>
                <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                <View style={ui.grow}>
                  <T variant="strong">{b.title}</T>
                  {!!b.when && <T muted>{whenLabel(b.when)}</T>}
                  {!!b.code && <T variant="strong" color={c.accent} selectable>{b.code}</T>}
                  {!!b.address && <T muted>{b.address}</T>}
                </View>
              </Press>
              {!!b.address && (
                <IconButton name="navigate-outline" label={tr('Map of {name}', { name: b.title })} color={c.accent}
                  onPress={() => Linking.openURL(mapUrl(b.address, trip.destination, Platform.OS))} />
              )}
            </Card>
          );
        })}
        {trip.bookings.length === 0 && <Empty icon="document-text-outline" title={tr("No bookings yet")} text={tr("Keep flight numbers, hotel addresses and confirmation codes here.")} />}
      </ScrollView>
      <Fab label={tr("Add booking")} onPress={() => setEditing({})} />
      {editing && (
        <BookingSheet
          item={editing}
          days={tripDays(trip)}
          onClose={() => setEditing(null)}
          onSave={(item) => { update((t) => ({ ...t, bookings: upsert(t.bookings, item) })); setEditing(null); }}
          onDelete={() => {
            remove(tr('Booking deleted'), (t) => ({ ...t, bookings: t.bookings.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </View>
  );
}
