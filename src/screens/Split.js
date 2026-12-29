import { useState } from 'react';
import { digits, tr } from '../i18n';
import { View } from 'react-native';
import { useTheme } from '../theme';
import { formatMoney, personInUse, renamePerson, personTotals, settlements, splitAll, unsplitExpenses } from '../trips';
import { Button, Card, Chips, Icon, Input, Press, Sheet, T, ui } from '../ui';

// "Me" is how the user is stored; shown in the chosen language.
const who = (name) => (name === 'Me' ? tr('Me') : name);

// "Paid by" and "Split between" inside the expense form.
export function SplitFields({ people, paidBy, sharedBy, onPaidBy, onSharedBy }) {
  const c = useTheme();
  const toggle = (p) => onSharedBy(sharedBy.includes(p) ? sharedBy.filter((x) => x !== p) : [...sharedBy, p]);
  return (
    <>
      <T variant="label" muted>{tr("Paid by")}</T>
      <Chips options={[...people.map((p) => ({ id: p, label: who(p) })), { id: '', label: tr("Don't split") }]} value={paidBy} onChange={onPaidBy} />
      {!!paidBy && (
        <>
          <T variant="label" muted>{tr("Split between")}</T>
          <View style={ui.wrap}>
            {people.map((p) => {
              const on = sharedBy.includes(p);
              return (
                <Press key={p} accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={tr('Share with {name}', { name: who(p) })} onPress={() => toggle(p)} style={[ui.chip, { backgroundColor: c.soft }]}>
                  <Icon name={on ? 'checkbox' : 'square-outline'} size={17} color={on ? c.accent : c.muted} />
                  <T variant="label">{who(p)}</T>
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
    if (!value) return true;
    const first = trip.people.length ? [] : ['Me'];
    if ([...first, ...trip.people].some((p) => [p, who(p)].some((n) => n.toLowerCase() === value.toLowerCase()))) return setError(tr('That name is already there.')) || false;
    update((t) => ({ ...t, people: [...t.people, ...first, value] }));
    setName('');
    setError(null);
    return true;
  }

  return (
    <Sheet title={tr("Who is splitting?")} onClose={onClose}>
      <T muted>{tr("Add the people you travel with. You are listed as \"Me\". Nobody needs the app.")}</T>
      {trip.people.map((p) => (
        <View key={p} style={[ui.row, { justifyContent: 'space-between' }]}>
          <T variant="strong" style={ui.grow}>{who(p)}</T>
          {/* A trip from a friend has names only, until you say which one you are. */}
          {!trip.people.includes('Me') && (
            <Press accessibilityLabel={tr('I am {name}', { name: p })} hitSlop={10} onPress={() => update((t) => ({ ...renamePerson(t, p, 'Me'), myName: p }))}>
              <T variant="strong" color={c.accent}>{tr('This is me')}</T>
            </Press>
          )}
          <Press accessibilityLabel={tr('Remove {name}', { name: who(p) })} hitSlop={10} onPress={() => {
            if (personInUse(trip, p)) return setError(tr('{name} is part of an expense. Change that expense first.', { name: who(p) }));
            update((t) => ({ ...t, people: t.people.filter((x) => x !== p) }));
          }}>
            <Icon name="close" size={18} color={c.muted} />
          </Press>
        </View>
      ))}
      <Input label={tr("Friend's name")} value={name} onChangeText={setName} onSubmitEditing={addPerson} submitBehavior="submit" maxLength={24} />
      {error && <T color={c.danger}>{error}</T>}
      <Button soft icon="person-add-outline" title={tr("Add person")} onPress={addPerson} />
      <Button title={tr("Done")} onPress={() => addPerson() && onClose()} />
    </Sheet>
  );
}

export default function Split({ trip, update }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const due = settlements(trip);
  const unsplit = unsplitExpenses(trip);
  const money = (cents) => formatMoney(cents, trip.currency);
  const sentence = (d) =>
    d.from === 'Me' ? tr('You pay {to}', d) : d.to === 'Me' ? tr('{from} pays you', d) : tr('{from} pays {to}', d);

  return (
    <Card>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <T variant="strong">{tr("Split with friends")}</T>
        <Press hitSlop={10} onPress={() => setOpen(true)}>
          <T variant="strong" color={c.accent}>{trip.people.length ? tr('People') : tr('Add people')}</T>
        </Press>
      </View>
      {trip.people.length < 2 ? (
        <T muted>{tr("See who owes whom at the end of the trip.")}</T>
      ) : (
        <>
          {unsplit.length > 0 && (
            <View style={{ gap: 8, backgroundColor: c.soft, borderRadius: 12, padding: 12 }}>
              <T>{unsplit.length === 1 ? tr('1 expense is not split yet.') : tr('{count} expenses are not split yet.', { count: digits(unsplit.length) })}</T>
              <Button title={tr("Split them equally, paid by me")} onPress={() => update((t) => splitAll(t, t.people.includes('Me') ? 'Me' : t.people[0]))} />
            </View>
          )}
          {!trip.people.includes('Me') && <T muted>{tr('Tap People to say which one is you.')}</T>}
          {due.length === 0 && unsplit.length === 0 && <T muted>{tr("All square. Add an expense and choose who paid.")}</T>}
          {due.map((d) => (
            <T key={`${d.from}-${d.to}`}>{sentence(d)}: <T variant="strong">{money(d.cents)}</T></T>
          ))}
          {personTotals(trip).some((p) => p.paid || p.share) && (
            <View style={{ gap: 6, borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }}>
              {personTotals(trip).map((p) => (
                <View key={p.name}>
                  <T variant="label">{who(p.name)}</T>
                  <T muted>{tr('Paid {paid} · own part {share}', { paid: money(p.paid), share: money(p.share) })}</T>
                </View>
              ))}
            </View>
          )}
        </>
      )}
      {open && <PeopleSheet trip={trip} update={update} onClose={() => setOpen(false)} />}
    </Card>
  );
}
