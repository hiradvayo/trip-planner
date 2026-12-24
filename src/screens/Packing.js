import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTheme } from '../theme';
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
  const ideas = SUGGESTIONS.filter((s) => !has(s));

  return (
    <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
      <Card>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <T variant="heading">{packed} of {trip.packing.length} packed</T>
          {packed > 0 && packed === trip.packing.length && <Icon name="checkmark-circle" size={24} color={c.accent} />}
        </View>
        <Progress value={trip.packing.length ? packed / trip.packing.length : 0} />
      </Card>
      <View style={ui.row}>
        <Input style={ui.grow} placeholder="Add an item" value={name} onChangeText={setName} onSubmitEditing={() => add(name)} submitBehavior="submit" returnKeyType="done" />
        <IconButton name="add" label="Add item" onPress={() => add(name)} color={c.onAccent} background={c.accent} />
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
              <IconButton name="close" label={`Delete ${item.name}`} size={17} color={c.muted}
                onPress={() => remove('Item removed', (t) => ({ ...t, packing: t.packing.filter((i) => i.id !== item.id) }))} />
            </View>
          ))}
        </Card>
      )}
      {ideas.length > 0 && (
        <>
          <T variant="label" muted>QUICK ADD</T>
          <View style={ui.wrap}>
            {ideas.map((idea) => (
              <Press key={idea} onPress={() => add(idea)} style={[ui.chip, { backgroundColor: c.card }]}>
                <Icon name="add" size={15} color={c.accent} />
                <T variant="label">{idea}</T>
              </Press>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}
