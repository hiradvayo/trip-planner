import { useState } from 'react';
import { Linking, View } from 'react-native';
import { COUNTRIES, PHRASES } from './guide';
import { useTheme } from './theme';
import { convert, formatMoney, parseDate, passportWarning } from './trips';
import { Card, Chips, Input, Press, Sheet, T, ui } from './ui';

const options = (list) => list.map((id) => ({ id, label: id }));

export default function TripPack({ trip, update, onClose }) {
  const c = useTheme();
  const [amount, setAmount] = useState('');
  const set = (changes) => update((t) => ({ ...t, ...changes }));
  const country = COUNTRIES.find(([name]) => name === trip.country);
  const language = PHRASES[trip.language] ? trip.language : null;
  const home = convert(amount, trip.rate || '');
  const warning = passportWarning(trip);

  return (
    <Sheet title="Trip pack" onClose={onClose}>
      <Input label="Passport expiry (YYYY-MM-DD)" placeholder="2030-05-31" value={trip.passport || ''} onChangeText={(passport) => set({ passport })} />
      {!!trip.passport && !parseDate(trip.passport) && <T muted>Write the full date, such as 2030-05-31.</T>}
      {warning && <T color={c.danger}>{warning}</T>}
      <T muted>Also check visa and entry rules on your government's travel pages.</T>

      <T variant="heading">Emergency numbers</T>
      <Chips options={options(COUNTRIES.map(([name]) => name))} value={trip.country} onChange={(value) => set({ country: value })} />
      {country && (
        <Card>
          <T variant="heading" selectable>{country[1]}</T>
          <Press onPress={() => Linking.openURL(`tel:${country[1].match(/\d{3,4}/)[0]}`)}>
            <T variant="strong" color={c.accent}>Call {country[1].match(/\d{3,4}/)[0]}</T>
          </Press>
          <T muted>Check this before you travel.</T>
        </Card>
      )}

      <T variant="heading">Useful phrases</T>
      <Chips options={options(Object.keys(PHRASES).filter((l) => l !== 'English'))} value={language} onChange={(value) => set({ language: value })} />
      {language && PHRASES.English.map((english, i) => (
        <View key={english}>
          <T muted>{english}</T>
          <T variant="strong" selectable>{PHRASES[language][i]}</T>
        </View>
      ))}

      <T variant="heading">Currency converter</T>
      <T muted>Enter today's rate once; it then works without internet.</T>
      <View style={ui.row}>
        <Input style={ui.grow} label={`Amount (${trip.currency})`} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
        <Input style={ui.grow} label={`1 ${trip.currency} equals`} placeholder="Your money" keyboardType="decimal-pad" value={trip.rate || ''} onChangeText={(rate) => set({ rate })} />
      </View>
      {home !== null && <T variant="title">≈ {formatMoney(home)}</T>}
    </Sheet>
  );
}
