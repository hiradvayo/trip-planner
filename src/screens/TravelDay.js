import { useEffect, useState } from 'react';
import { Linking, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { BOOKING_TYPES, bookingsFor, dayPlan, mapUrl, shortDate, today, tripDays, weekday } from '../trips';
import { Button, Card, Icon, IconButton, T, ui } from '../ui';

const clockNow = () => new Date().toTimeString().slice(0, 5);

function useClock() {
  const [now, setNow] = useState({ day: today(), time: clockNow() });
  useEffect(() => {
    const timer = setInterval(() => setNow({ day: today(), time: clockNow() }), 15000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export default function TravelDay({ trip, onClose }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const now = useClock();
  const days = tripDays(trip);
  const [picked, setPicked] = useState(null); // null follows the real date
  const [card, setCard] = useState(null); // booking shown in large text
  const day = days.includes(picked) ? picked : days.includes(now.day) ? now.day : days[0];
  const at = days.indexOf(day);
  const live = day === now.day;
  const plan = dayPlan(trip, day, live ? now.time : null);
  const bookings = bookingsFor(trip, day);
  const directions = (place) => Linking.openURL(mapUrl(place, trip.destination, Platform.OS));

  const row = (a, faded) => (
    <Card key={a.id} style={[ui.row, faded && { opacity: 0.5 }]}>
      <T variant="strong" style={{ width: 48 }}>{a.time || '—'}</T>
      <View style={ui.grow}>
        <T variant="strong">{a.name}</T>
        {!!a.place && <T muted>{a.place}</T>}
      </View>
      {!!a.place && <IconButton name="navigate-outline" label={`Directions to ${a.place}`} color={c.accent} onPress={() => directions(a.place)} />}
    </Card>
  );
  const section = (title, list, faded) =>
    list.length > 0 && (
      <>
        <T variant="label" muted style={{ marginTop: 6 }}>{title}</T>
        {list.map((a) => row(a, faded))}
      </>
    );

  return (
    <Modal animationType="slide" onRequestClose={() => (card ? setCard(null) : onClose())}>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom }}>
        {card ? (
          <ScrollView contentContainerStyle={[ui.page, { flexGrow: 1, justifyContent: 'center', gap: 24 }]}>
            <T variant="title" style={{ textAlign: 'center' }}>{card.title}</T>
            <T selectable style={{ textAlign: 'center', fontSize: 38, lineHeight: 48, fontWeight: '800' }}>{card.address}</T>
            <Button icon="navigate" title="Directions" onPress={() => directions(card.address)} />
            <Button soft title="Back" onPress={() => setCard(null)} />
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={ui.page}>
            <View style={ui.row}>
              <View style={ui.grow}>
                <T variant="label" color={c.accent}>{live ? 'TODAY' : 'PREVIEW'} · {trip.destination.toUpperCase()}</T>
                <T variant="title">{weekday(day)} {shortDate(day)}</T>
              </View>
              <IconButton name="close" label="Close travel day" onPress={onClose} background={c.soft} />
            </View>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <IconButton name="chevron-back" label="Previous day" color={at > 0 ? c.text : c.line} onPress={() => at > 0 && setPicked(days[at - 1])} />
              <T muted>Day {at + 1} of {days.length}</T>
              <IconButton name="chevron-forward" label="Next day" color={at < days.length - 1 ? c.text : c.line} onPress={() => at < days.length - 1 && setPicked(days[at + 1])} />
            </View>

            {plan.next ? (
              <View style={{ backgroundColor: trip.cover, borderRadius: 22, padding: 20, gap: 8 }}>
                <T variant="label" color="#fff">{plan.wait ? `NEXT · ${plan.wait.toUpperCase()}` : 'FIRST UP'}</T>
                <T variant="title" color="#fff">{plan.next.name}</T>
                <T color="#fff">{plan.next.time}{plan.next.place ? ` · ${plan.next.place}` : ''}</T>
                {!!plan.next.place && <Button soft icon="navigate" title="Directions" onPress={() => directions(plan.next.place)} />}
              </View>
            ) : (
              <Card>
                <T variant="heading">{plan.current ? 'Nothing else with a time today' : 'No timed plans this day'}</T>
                <T muted>{plan.anytime.length ? 'See your any-time ideas below.' : 'Enjoy the free time.'}</T>
              </Card>
            )}

            {section('STARTED', plan.current ? [plan.current] : [], false)}
            {section('LATER', plan.later, false)}
            {section('ANY TIME', plan.anytime, false)}
            {section('EARLIER', plan.earlier, true)}

            {bookings.length > 0 && <T variant="label" muted style={{ marginTop: 6 }}>HAVE AT HAND</T>}
            {bookings.map((b) => {
              const type = BOOKING_TYPES.find((t) => t.id === b.type) || BOOKING_TYPES[4];
              return (
                <Card key={b.id}>
                  <View style={ui.row}>
                    <Icon name={type.icon} size={20} color={c.accent} />
                    <View style={ui.grow}>
                      <T variant="strong">{b.title}</T>
                      {!!b.when && <T muted>{b.when}</T>}
                    </View>
                  </View>
                  {!!b.code && <T variant="title" color={c.accent} selectable>{b.code}</T>}
                  {!!b.address && <Button soft icon="expand-outline" title="Show address large" onPress={() => setCard(b)} />}
                </Card>
              );
            })}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}
