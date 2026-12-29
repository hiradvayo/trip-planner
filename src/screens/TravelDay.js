import { useEffect, useState } from 'react';
import { digits, isRTL, tr } from '../i18n';
import { Linking, Modal, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MenuSheet from '../MenuSheet';
import { useTheme } from '../theme';
import { BOOKING_TYPES, bookingsFor, closedNote, dayPlan, directionsTo, hasMenu, hotelOf, mapUrl, shortDate, today, tripDays, weekday, whenLabel } from '../trips';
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
  const [menuOf, setMenuOf] = useState(null);
  const day = days.includes(picked) ? picked : days.includes(now.day) ? now.day : days[0];
  const at = days.indexOf(day);
  const live = day === now.day;
  const plan = dayPlan(trip, day, live ? now.time : null);
  const bookings = bookingsFor(trip, day);
  const hotel = hotelOf(trip);
  const directions = (place) => Linking.openURL(mapUrl(place, trip.destination, Platform.OS));

  const row = (a, faded) => (
    <Card key={a.id} style={[ui.row, faded && { opacity: 0.5 }]}>
      <T variant="strong" style={{ width: 48 }}>{a.time ? digits(a.time) : '—'}</T>
      <View style={ui.grow}>
        <T variant="strong">{a.name}</T>
        {!!a.place && <T muted>{a.place}</T>}
        {!!closedNote(trip, a) && <T variant="label" color={c.danger}>{closedNote(trip, a)}</T>}
      </View>
      {a.type === 'food' && hasMenu(a) && <IconButton name="reader-outline" label={tr('Menu of {name}', { name: a.name })} color={c.accent} onPress={() => setMenuOf(a)} />}
      {!!a.place && <IconButton name="navigate-outline" label={tr('Directions to {name}', { name: a.place })} color={c.accent} onPress={() => directions(a.place)} />}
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
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, direction: isRTL() ? 'rtl' : 'ltr' }}>
        {card ? (
          <ScrollView contentContainerStyle={[ui.page, { flexGrow: 1, justifyContent: 'center', gap: 24 }]}>
            <T variant="title" style={{ textAlign: 'center' }}>{card.title}</T>
            <T selectable style={{ textAlign: 'center', fontSize: 38, lineHeight: 48, fontWeight: '800' }}>{card.address}</T>
            <Button icon="navigate" title={tr("Directions")} onPress={() => directions(card.address)} />
            <Button soft title={tr("Back")} onPress={() => setCard(null)} />
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={ui.page}>
            <View style={ui.row}>
              <View style={ui.grow}>
                <T variant="label" color={c.accent}>{live ? tr('TODAY') : tr('PREVIEW')} · {trip.destination.toUpperCase()}</T>
                <T variant="title">{weekday(day)} {shortDate(day)}</T>
              </View>
              <IconButton name="close" label={tr("Close travel day")} onPress={onClose} background={c.soft} />
            </View>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <IconButton name={isRTL() ? 'chevron-forward' : 'chevron-back'} label={tr("Previous day")} color={at > 0 ? c.text : c.line} onPress={() => at > 0 && setPicked(days[at - 1])} />
              <T muted>{tr('Day {n} of {total}', { n: digits(at + 1), total: digits(days.length) })}</T>
              <IconButton name={isRTL() ? 'chevron-back' : 'chevron-forward'} label={tr("Next day")} color={at < days.length - 1 ? c.text : c.line} onPress={() => at < days.length - 1 && setPicked(days[at + 1])} />
            </View>

            {plan.next ? (
              <View style={{ backgroundColor: trip.cover, borderRadius: 22, padding: 20, gap: 8 }}>
                <T variant="label" color="#fff">{plan.wait ? tr('NEXT · {wait}', { wait: plan.wait.toUpperCase() }) : tr('FIRST UP')}</T>
                <T variant="title" color="#fff">{plan.next.name}</T>
                <T color="#fff">{digits(plan.next.time)}{plan.next.place ? ` · ${plan.next.place}` : ''}</T>
                {!!plan.next.place && <Button soft icon="navigate" title={tr("Directions")} onPress={() => directions(plan.next.place)} />}
                {!!plan.next.info && <T color="#fff">{plan.next.info.text}</T>}
                {!!closedNote(trip, plan.next) && <T variant="strong" color="#fff">⚠ {closedNote(trip, plan.next)}</T>}
                {plan.next.type === 'food' && hasMenu(plan.next) && <Button soft icon="reader-outline" title={tr("See the menu")} onPress={() => setMenuOf(plan.next)} />}
              </View>
            ) : (
              <Card>
                <T variant="heading">{plan.current ? tr('Nothing else with a time today') : tr('No timed plans this day')}</T>
                <T muted>{plan.anytime.length ? tr('See your any-time ideas below.') : tr('Enjoy the free time.')}</T>
              </Card>
            )}

            {hotel && (
              <Button soft icon="bed-outline" title={tr('Directions back to {name}', { name: hotel.name })}
                onPress={() => Linking.openURL(directionsTo(hotel.point))} />
            )}

            {section(tr('STARTED'), plan.current ? [plan.current] : [], false)}
            {section(tr('LATER'), plan.later, false)}
            {section(tr('ANY TIME'), plan.anytime, false)}
            {section(tr('EARLIER'), plan.earlier, true)}

            {bookings.length > 0 && <T variant="label" muted style={{ marginTop: 6 }}>{tr("HAVE AT HAND")}</T>}
            {bookings.map((b) => {
              const type = BOOKING_TYPES.find((t) => t.id === b.type) || BOOKING_TYPES[4];
              return (
                <Card key={b.id}>
                  <View style={ui.row}>
                    <Icon name={type.icon} size={20} color={c.accent} />
                    <View style={ui.grow}>
                      <T variant="strong">{b.title}</T>
                      {!!b.when && <T muted>{whenLabel(b.when)}</T>}
                    </View>
                  </View>
                  {!!b.code && <T variant="title" color={c.accent} selectable>{b.code}</T>}
                  {!!b.address && <Button soft icon="expand-outline" title={tr("Show address large")} onPress={() => setCard(b)} />}
                </Card>
              );
            })}
          </ScrollView>
        )}
      </View>
      {menuOf && <MenuSheet activity={menuOf} onClose={() => setMenuOf(null)} />}
    </Modal>
  );
}
