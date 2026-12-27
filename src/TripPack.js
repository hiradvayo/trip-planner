import { useState } from 'react';
import { digits, getLanguage, toLatinDigits, tr } from './i18n';
import { Linking, View } from 'react-native';
import { COUNTRIES, PHRASES } from './guide';
import { useTheme } from './theme';
import { convert, formatMoney, passportWarning, readDate } from './trips';
import { Card, Chips, Input, Press, Sheet, T, ui } from './ui';

const options = (list) => list.map((id) => ({ id, label: tr(id) }));

export default function TripPack({ trip, update, onClose }) {
  const c = useTheme();
  const [amount, setAmount] = useState('');
  const set = (changes) => update((t) => ({ ...t, ...changes }));
  const country = COUNTRIES.find(([name]) => name === trip.country);
  const language = PHRASES[trip.language] ? trip.language : null;
  const home = convert(amount, trip.rate || '');
  const warning = passportWarning(trip);
  const own = getLanguage() === 'fa' ? 'Persian' : 'English'; // the phrases are explained in this one
  const currency = tr(trip.currency);

  return (
    <Sheet title={tr("Trip pack")} onClose={onClose}>
      <Input label={tr("Passport expiry (YYYY-MM-DD)")} placeholder={getLanguage() === 'fa' ? '1409/03/10' : '2030-05-31'} value={trip.passport || ''} onChangeText={(passport) => set({ passport: toLatinDigits(passport) })} />
      {!!trip.passport && !readDate(trip.passport) && <T muted>{tr("Write the full date, such as 2030-05-31.")}</T>}
      {warning && <T color={c.danger}>{warning}</T>}
      <T muted>{tr("Also check visa and entry rules on your government's travel pages.")}</T>

      <T variant="heading">{tr("Emergency numbers")}</T>
      <Chips options={options(COUNTRIES.map(([name]) => name))} value={trip.country} onChange={(value) => set({ country: value })} />
      {country && (
        <Card>
          <T variant="heading" selectable>{digits(country[1].replace(/ambulance and fire|ambulance|police|\bor\b/g, (word) => tr(word)))}</T>
          <Press onPress={() => Linking.openURL(`tel:${country[1].match(/\d{3,4}/)[0]}`)}>
            <T variant="strong" color={c.accent}>{tr('Call {number}', { number: digits(country[1].match(/\d{3,4}/)[0]) })}</T>
          </Press>
          <T muted>{tr("Check this before you travel.")}</T>
        </Card>
      )}

      <T variant="heading">{tr("Useful phrases")}</T>
      <Chips options={options(Object.keys(PHRASES).filter((l) => l !== own))} value={language} onChange={(value) => set({ language: value })} />
      {language && language !== own && PHRASES[own].map((meaning, i) => (
        <View key={meaning}>
          <T muted>{meaning}</T>
          <T variant="strong" selectable>{PHRASES[language][i]}</T>
        </View>
      ))}

      <T variant="heading">{tr("Currency converter")}</T>
      <T muted>{tr("Enter today's rate once; it then works without internet.")}</T>
      <View style={ui.row}>
        <Input style={ui.grow} label={tr('Amount ({currency})', { currency })} keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
        <Input style={ui.grow} label={tr('1 {currency} equals', { currency })} placeholder={tr("Your money")} keyboardType="decimal-pad" value={trip.rate || ''} onChangeText={(rate) => set({ rate: toLatinDigits(rate) })} />
      </View>
      {home !== null && <T variant="title">≈ {formatMoney(home)}</T>}
    </Sheet>
  );
}
