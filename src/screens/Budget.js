import { useState } from 'react';
import { tr, translated } from '../i18n';
import Split, { SplitFields } from './Split';
import { ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
import { EXPENSE_TYPES, budgetSummary, formatMoney, newId, parseMoney, upsert } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, Input, Press, Progress, Sheet, T, ui } from '../ui';

const asText = (cents) => (cents ? String(cents / 100) : '');

function ExpenseSheet({ item, people, currency, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [amount, setAmount] = useState(asText(item.cents));
  const [name, setName] = useState(item.name || '');
  const [type, setType] = useState(item.type || 'food');
  const [paidBy, setPaidBy] = useState(item.id ? item.paidBy || '' : people[0] || '');
  const [sharedBy, setSharedBy] = useState(item.sharedBy?.length ? item.sharedBy : people);
  const [noSplit, setNoSplit] = useState(!!item.noSplit);
  const [error, setError] = useState(null);

  function save() {
    const cents = parseMoney(amount);
    if (!cents) return setError(tr('Enter an amount above zero.'));
    if (paidBy && !sharedBy.length) return setError(tr('Choose who shares this cost.'));
    onSave({ id: item.id || newId(), cents, type, paidBy, sharedBy: paidBy ? sharedBy : [], noSplit: !paidBy && noSplit, name: name.trim() || tr(EXPENSE_TYPES.find((t) => t.id === type).label) });
  }

  return (
    <Sheet title={item.id ? tr('Edit expense') : tr('Add expense')} onClose={onClose}>
      <Input label={tr('Amount ({currency})', { currency: tr(currency) })} placeholder="0.00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
      <Chips options={translated(EXPENSE_TYPES)} value={type} onChange={setType} />
      {people.length > 1 && <SplitFields people={people} paidBy={paidBy} sharedBy={sharedBy} onPaidBy={(value) => { setPaidBy(value); setNoSplit(!value); }} onSharedBy={setSharedBy} />}
      <Input label={tr("Description")} placeholder={tr("Optional")} value={name} onChangeText={setName} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title={tr("Save expense")} onPress={save} />
      {item.id && <Button danger icon="trash-outline" title={tr("Delete expense")} onPress={onDelete} />}
    </Sheet>
  );
}

function LimitSheet({ cents, currency, onSave, onClose }) {
  const c = useTheme();
  const [text, setText] = useState(asText(cents));
  const [error, setError] = useState(null);
  const save = () => {
    const value = parseMoney(text || '0');
    if (value === null) return setError(tr('Enter a number, such as 1200.'));
    onSave(value);
  };
  return (
    <Sheet title={tr("Trip budget")} onClose={onClose}>
      <Input label={tr('Total ({currency})', { currency: tr(currency) })} placeholder="1200" keyboardType="decimal-pad" value={text} onChangeText={setText} onSubmitEditing={save} />
      {error && <T color={c.danger}>{error}</T>}
      <Button title={tr("Save budget")} onPress={save} />
    </Sheet>
  );
}

export default function Budget({ trip, update, remove }) {
  const c = useTheme();
  const [editing, setEditing] = useState(null);
  const [limit, setLimit] = useState(false);
  const { budget, spent, left, byType } = budgetSummary(trip);
  const money = (cents) => formatMoney(cents, trip.currency);
  const over = budget > 0 && left < 0;

  return (
    <View style={ui.grow}>
      <ScrollView contentContainerStyle={ui.page}>
        <Card>
          <T variant="label" muted>{tr("SPENT")}</T>
          <T variant="title">{money(spent)}</T>
          {budget > 0 && <Progress value={spent / budget} color={over ? c.danger : c.accent} />}
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <T color={over ? c.danger : c.muted}>
              {!budget ? tr('No budget set') : over ? tr('{amount} over {budget}', { amount: money(-left), budget: money(budget) }) : tr('{amount} left of {budget}', { amount: money(left), budget: money(budget) })}
            </T>
            <Press onPress={() => setLimit(true)} hitSlop={10}>
              <T variant="strong" color={c.accent}>{budget ? tr('Change') : tr('Set budget')}</T>
            </Press>
          </View>
        </Card>
        {byType.length > 0 && (
          <Card>
            <T variant="strong">{tr("By category")}</T>
            {byType.map((t) => (
              <View key={t.id} style={{ gap: 5 }}>
                <View style={[ui.row, { justifyContent: 'space-between' }]}>
                  <T>{tr(t.label)}</T>
                  <T muted>{money(t.cents)}</T>
                </View>
                <Progress value={t.cents / spent} />
              </View>
            ))}
          </Card>
        )}
        <Split trip={trip} update={update} />
        {[...trip.expenses].reverse().map((e) => (
          <Press key={e.id} accessibilityLabel={tr('Edit {name}', { name: e.name })} onPress={() => setEditing(e)}>
            <Card style={ui.row}>
              <View style={[ui.badge, { backgroundColor: c.soft }]}>
                <Icon name={(EXPENSE_TYPES.find((t) => t.id === e.type) || EXPENSE_TYPES[4]).icon} size={19} color={c.accent} />
              </View>
              {/* A long amount (toman, rial) goes under the name so the name stays readable. */}
              <View style={[ui.grow, money(e.cents).length <= 12 && ui.row]}>
                <T variant="strong" style={money(e.cents).length <= 12 && ui.grow} numberOfLines={1}>{e.name}</T>
                <T variant="strong">{money(e.cents)}</T>
              </View>
            </Card>
          </Press>
        ))}
        {trip.expenses.length === 0 && <Empty icon="wallet-outline" title={tr("No expenses yet")} text={tr("Log what you book and buy to see where the money goes.")} />}
      </ScrollView>
      <Fab label={tr("Add expense")} onPress={() => setEditing({})} />
      {limit && (
        <LimitSheet cents={budget} currency={trip.currency} onClose={() => setLimit(false)}
          onSave={(value) => { update((t) => ({ ...t, budget: value })); setLimit(false); }} />
      )}
      {editing && (
        <ExpenseSheet
          item={editing}
          people={trip.people}
          currency={trip.currency}
          onClose={() => setEditing(null)}
          onSave={(item) => { update((t) => ({ ...t, expenses: upsert(t.expenses, item) })); setEditing(null); }}
          onDelete={() => {
            remove(tr('Expense deleted'), (t) => ({ ...t, expenses: t.expenses.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </View>
  );
}
