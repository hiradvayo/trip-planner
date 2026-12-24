import { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { formatMoney, personInUse, settlements } from '../trips';
import { Button, Card, Chips, Icon, Input, Press, Sheet, T, ui } from '../ui';

// "Paid by" and "Split between" inside the expense form.
export function SplitFields({ people, paidBy, sharedBy, onPaidBy, onSharedBy }) {
  const c = useTheme();
  const toggle = (p) => onSharedBy(sharedBy.includes(p) ? sharedBy.filter((x) => x !== p) : [...sharedBy, p]);
  return (
    <>
      <T variant="label" muted>Paid by</T>
      <Chips options={[...people.map((p) => ({ id: p, label: p })), { id: '', label: "Don't split" }]} value={paidBy} onChange={onPaidBy} />
      {!!paidBy && (
        <>
          <T variant="label" muted>Split between</T>
          <View style={ui.wrap}>
            {people.map((p) => {
              const on = sharedBy.includes(p);
              return (
                <Press key={p} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={`Share with ${p}`} onPress={() => toggle(p)} style={[ui.chip, { backgroundColor: c.soft }]}>
                  <Icon name={on ? 'checkbox' : 'square-outline'} size={17} color={on ? c.accent : c.muted} />
                  <T variant="label">{p}</T>
                </Press>
              );
            })}
          </View>
        </>
      )}
    </>
  );
}

function PeopleSheet({ trip, update, onClose }) {
  const c = useTheme();
  const [name, setName] = useState('');
  const [error, setError] = useState(null);

  function addPerson() {
    const value = name.trim();
    if (!value) return;
    const first = trip.people.length ? [] : ['Me'];
    if ([...first, ...trip.people].some((p) => p.toLowerCase() === value.toLowerCase())) return setError('That name is already there.');
    update((t) => ({ ...t, people: [...t.people, ...first, value] }));
    setName('');
    setError(null);
  }

  return (
    <Sheet title="Who is splitting?" onClose={onClose}>
      <T muted>Add the people you travel with. You are listed as "Me". Nobody needs the app.</T>
      {trip.people.map((p) => (
        <View key={p} style={[ui.row, { justifyContent: 'space-between' }]}>
          <T variant="strong">{p}</T>
          <Press accessibilityLabel={`Remove ${p}`} hitSlop={10} onPress={() => {
            if (personInUse(trip, p)) return setError(`${p} is part of an expense. Change that expense first.`);
            update((t) => ({ ...t, people: t.people.filter((x) => x !== p) }));
          }}>
            <Icon name="close" size={18} color={c.muted} />
          </Press>
        </View>
      ))}
      <Input label="Friend's name" value={name} onChangeText={setName} onSubmitEditing={addPerson} submitBehavior="submit" maxLength={24} />
      {error && <T color={c.danger}>{error}</T>}
      <Button soft icon="person-add-outline" title="Add person" onPress={addPerson} />
      <Button title="Done" onPress={onClose} />
    </Sheet>
  );
}

export default function Split({ trip, update }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const due = settlements(trip);
  return (
    <Card>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <T variant="strong">Split with friends</T>
        <Press hitSlop={10} onPress={() => setOpen(true)}>
          <T variant="strong" color={c.accent}>{trip.people.length ? 'People' : 'Add people'}</T>
        </Press>
      </View>
      {trip.people.length < 2 ? (
        <T muted>See who owes whom at the end of the trip.</T>
      ) : due.length === 0 ? (
        <T muted>All square. Add an expense and choose who paid.</T>
      ) : (
        due.map((d) => <T key={`${d.from}-${d.to}`}>{d.from} → {d.to}: <T variant="strong">{formatMoney(d.cents, trip.currency)}</T></T>)
      )}
      {open && <PeopleSheet trip={trip} update={update} onClose={() => setOpen(false)} />}
    </Card>
  );
}
