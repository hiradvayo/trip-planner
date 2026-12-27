import { useState } from 'react';
import { digits, tr } from '../i18n';
import { ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
import { FA } from '../fa';
import { SUGGESTIONS, newId } from '../trips';
import { Card, Icon, IconButton, Input, Press, Progress, T, ui } from '../ui';

export default function Packing({ trip, update, remove }) {
  const c = useTheme();
  const [name, setName] = useState('');
  const packed = trip.packing.filter((i) => i.done).length;
  const change = (fn) => update((t) => ({ ...t, packing: fn(t.packing) }));
  const has = (text) => trip.packing.some((i) => i.name.toLowerCase() === text.toLowerCase());
  const add = (text) => {
    if (text.trim() && !has(text.trim())) change((list) => [...list, { id: newId(), name: text.trim(), done: false }]);
    setName('');
  };
  // An item counts as added whichever language it was added in.
  const ideas = SUGGESTIONS.filter((s) => !has(s) && !has(FA[s] || s));

  return (
    <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
      <Card>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <T variant="heading">{tr('{packed} of {total} packed', { packed: digits(packed), total: digits(trip.packing.length) })}</T>
          {packed > 0 && packed === trip.packing.length && <Icon name="checkmark-circle" size={24} color={c.accent} />}
        </View>
        <Progress value={trip.packing.length ? packed / trip.packing.length : 0} />
      </Card>
      <View style={ui.row}>
        <Input style={ui.grow} placeholder={tr("Add an item")} value={name} onChangeText={setName} onSubmitEditing={() => add(name)} submitBehavior="submit" returnKeyType="done" />
        <IconButton name="add" label={tr("Add item")} onPress={() => add(name)} color={c.onAccent} background={c.accent} />
      </View>
      {trip.packing.length > 0 && (
        <Card style={{ paddingVertical: 4, gap: 0 }}>
          {[...trip.packing].sort((a, b) => a.done - b.done).map((item) => (
            <View key={item.id} style={[ui.row, { minHeight: 50 }]}>
              <Press accessibilityRole="checkbox" aria-checked={!!item.done} accessibilityLabel={item.name} style={[ui.row, ui.grow, { minHeight: 50 }]}
                onPress={() => change((list) => list.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i)))}>
                <Icon name={item.done ? 'checkmark-circle' : 'ellipse-outline'} size={25} color={item.done ? c.accent : c.muted} />
                <T muted={item.done} style={[ui.grow, item.done && { textDecorationLine: 'line-through' }]}>{item.name}</T>
              </Press>
              <IconButton name="close" label={tr('Delete {name}', { name: item.name })} size={17} color={c.muted}
                onPress={() => remove(tr('Item removed'), (t) => ({ ...t, packing: t.packing.filter((i) => i.id !== item.id) }))} />
            </View>
          ))}
        </Card>
      )}
      {ideas.length > 0 && (
        <>
          <T variant="label" muted>{tr("QUICK ADD")}</T>
          <View style={ui.wrap}>
            {ideas.map((idea) => (
              <Press key={idea} onPress={() => add(tr(idea))} style={[ui.chip, { backgroundColor: c.card }]}>
                <Icon name="add" size={15} color={c.accent} />
                <T variant="label">{tr(idea)}</T>
              </Press>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
