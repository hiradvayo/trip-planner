import { useState } from 'react';
import { digits, tr, translated } from '../i18n';
import { Image, Linking, Platform, ScrollView, View } from 'react-native';
import Checks from './Checks';
import InfoSheet from '../InfoSheet';
import MapSheet from '../MapSheet';
import MenuSheet from '../MenuSheet';
import PlanSheet from '../PlanSheet';
import WeatherRow from '../WeatherRow';
import { photoUri, photosSupported, pickPhotos } from '../photos';
import { useTheme } from '../theme';
import { ACTIVITY_TYPES, activitiesOn, closedNote, dateParts, dayStops, formatTimeInput, hotelOf, MAX_STOPS, PHONE_BROWSER_STOPS, routeUrl, hasMenu, mapUrl, newId, parseTime, shortDate, today, tripDays, upsert, weekday } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, IconButton, Input, Press, Sheet, T, ui } from '../ui';

function ActivitySheet({ item, onSave, onDelete, onClose }) {
  const c = useTheme();
  const [name, setName] = useState(item.name || '');
  const [time, setTime] = useState(item.time || '');
  const [place, setPlace] = useState(item.place || '');
  const [type, setType] = useState(item.type || 'sight');
  const [menuLink, setMenuLink] = useState(item.menuLink || '');
  const [menu, setMenu] = useState(item.menu || '');
  const [menuPhotos, setMenuPhotos] = useState(item.menuPhotos || []);

  async function addMenuPhotos() {
    try {
      const names = await pickPhotos();
      setMenuPhotos((list) => [...list, ...names]);
    } catch {
      setError(tr('Could not add those photos.'));
    }
  }
  const [error, setError] = useState(null);

  function save() {
    const parsed = parseTime(time);
    if (!name.trim()) return setError(tr('Give the activity a name.'));
    if (parsed === null) return setError(tr('That time does not exist. Use 24-hour time, such as 14:30.'));
    onSave({ ...item, id: item.id || newId(), day: item.day, name: name.trim(), place: place.trim(), time: parsed, type,
      menuLink: menuLink.trim(), menu: menu.trim(), menuPhotos,
      info: name.trim() === item.name && place.trim() === (item.place || '') ? item.info : undefined });
  }

  return (
    <Sheet title={item.id ? tr('Edit activity') : tr('Add activity')} onClose={onClose}>
      <Input label={tr("What")} placeholder={tr("Visit the Colosseum")} value={name} onChangeText={setName} />
      <View style={ui.row}>
        <Input style={{ width: 110 }} label={tr("Time")} placeholder="14:30" keyboardType="number-pad" value={digits(time)} onChangeText={(t) => setTime(formatTimeInput(t))} />
        <Input style={ui.grow} label={tr("Place or note")} placeholder={tr("Optional")} value={place} onChangeText={setPlace} />
      </View>
      <Chips options={translated(ACTIVITY_TYPES)} value={type} onChange={setType} />
      {type === 'food' && (
        <>
          <T variant="heading">{tr("Restaurant menu")}</T>
          <Input label={tr("Menu link")} placeholder="restaurant.com/menu" keyboardType="url" autoCapitalize="none" autoCorrect={false} value={menuLink} onChangeText={setMenuLink} />
          <Input label={tr("Menu or dishes to try")} placeholder={tr("Type or paste the menu")} value={menu} onChangeText={setMenu} multiline />
          {photosSupported && <Button soft icon="camera-outline" title={tr("Add menu photos")} onPress={addMenuPhotos} />}
          {photosSupported && menuPhotos.length > 0 && (
            <>
              <View style={ui.wrap}>
                {menuPhotos.map((photo) => (
                  <Press key={photo} accessibilityLabel={tr("Remove menu photo")} onLongPress={() => setMenuPhotos((list) => list.filter((p) => p !== photo))}>
                    <Image source={{ uri: photoUri(photo) }} style={{ width: 80, height: 80, borderRadius: 10, backgroundColor: c.soft }} />
                  </Press>
                ))}
              </View>
              <T variant="label" muted>{tr("Press and hold a photo to remove it.")}</T>
            </>
          )}
        </>
      )}
      {error && <T color={c.danger}>{error}</T>}
      <Button title={tr("Save activity")} onPress={save} />
      {item.id && <Button danger icon="trash-outline" title={tr("Delete activity")} onPress={onDelete} />}
    </Sheet>
  );
}

// A phone's web browser shows fewer stops on a Google Maps route than the Maps app does.
const phoneBrowser = Platform.OS === 'web' && typeof navigator !== 'undefined' && /Android|iPhone|iPad/i.test(navigator.userAgent);

export default function Itinerary({ trip, update, remove }) {
  const c = useTheme();
  const days = tripDays(trip);
  const [selected, setSelected] = useState(days.includes(today()) ? today() : trip.start);
  const day = days.includes(selected) ? selected : days[0];
  const [editing, setEditing] = useState(null);
  const [menuOf, setMenuOf] = useState(null);
  const [infoOf, setInfoOf] = useState(null);
  const [planning, setPlanning] = useState(false);
  const [mapping, setMapping] = useState(false);
  const items = activitiesOn(trip, day);
  const hotel = hotelOf(trip);
  const stops = dayStops(trip, day);

  return (
    <View style={ui.grow}>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 14, gap: 8 }}>
          {days.map((d) => {
            const on = d === day;
            return (
              <Press key={d} accessibilityLabel={tr('Day {n}', { n: d })} aria-selected={on} onPress={() => setSelected(d)}
                style={{ width: 62, paddingVertical: 10, borderRadius: 16, alignItems: 'center', backgroundColor: on ? c.accent : c.card }}>
                <T variant="label" color={on ? c.onAccent : c.muted}>{weekday(d)}</T>
                <T variant="heading" color={on ? c.onAccent : c.text}>{digits(dateParts(d).day)}</T>
                <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: activitiesOn(trip, d).length ? (on ? c.onAccent : c.accent) : 'transparent' }} />
              </Press>
            );
          })}
        </ScrollView>
      </View>
      <ScrollView contentContainerStyle={[ui.page, { paddingTop: 4 }]}>
        <Checks trip={trip} />
        <T variant="heading">
          {day >= trip.start && day <= trip.end ? tr('Day {n}', { n: digits(days.filter((d) => d >= trip.start && d <= day).length) }) : tr('Outside trip dates')} · {shortDate(day)}
        </T>
        <WeatherRow key={day} trip={trip} day={day} update={update} />
        {stops.length > 0 && (
          <View style={ui.row}>
            <View style={ui.grow}><Button icon="shuffle-outline" title={tr('Plan this day')} onPress={() => setPlanning(true)} /></View>
            <Button soft icon="map-outline" title={tr('Map')} onPress={() => setMapping(true)} />
          </View>
        )}
        {stops.length > 0 && (hotel ? (
          <View style={{ gap: 6 }}>
            <Button soft icon="walk-outline" title={tr('Route for this day from {name}', { name: hotel.name })}
              onPress={() => Linking.openURL(routeUrl(hotel.point, stops.map((a) => a.place), trip.destination, 'walking'))} />
            {stops.length > MAX_STOPS && <T muted>{tr('Google Maps takes at most {n} stops, so later ones are left out.', { n: digits(MAX_STOPS) })}</T>}
            {phoneBrowser && stops.length > PHONE_BROWSER_STOPS && <T muted>{tr('In a phone browser, Google Maps may show only the first {n} stops.', { n: digits(PHONE_BROWSER_STOPS) })}</T>}
          </View>
        ) : (
          <T muted>{tr('Add your hotel in Bookings, or choose it in Explore, to get directions from it.')}</T>
        ))}
        {items.map((a) => {
          const type = ACTIVITY_TYPES.find((t) => t.id === a.type) || ACTIVITY_TYPES[4];
          return (
            <View key={a.id} style={[ui.row, { alignItems: 'flex-start' }]}>
              <T variant="label" muted style={{ width: 42, paddingTop: 20 }}>{a.time ? digits(a.time) : '—'}</T>
              <Card style={[ui.grow, ui.row]}>
                <Press accessibilityLabel={tr('Edit {name}', { name: a.name })} onPress={() => setEditing(a)} style={[ui.row, ui.grow]}>
                  <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                  <View style={ui.grow}>
                    <T variant="strong">{a.name}</T>
                    {!!a.place && <T muted>{a.place}</T>}
                    {!!closedNote(trip, a) && <T variant="label" color={c.danger}>{closedNote(trip, a)}</T>}
                  </View>
                </Press>
                {a.type === 'sight' && (
                  <IconButton name="information-circle-outline" label={tr('About {name}', { name: a.place || a.name })} color={c.accent} onPress={() => setInfoOf(a)} />
                )}
                {a.type === 'food' && hasMenu(a) && (
                  <IconButton name="reader-outline" label={tr('Menu of {name}', { name: a.name })} color={c.accent} onPress={() => setMenuOf(a)} />
                )}
                {!!a.place && (
                  <IconButton name="navigate-outline" color={c.accent}
                    label={hotel && a.type !== 'stay' ? tr('Directions from {from} to {to}', { from: hotel.name, to: a.place }) : tr('Map of {name}', { name: a.place })}
                    onPress={() => Linking.openURL(hotel && a.type !== 'stay'
                      ? routeUrl(hotel.point, [a.place], trip.destination)
                      : mapUrl(a.place, trip.destination, Platform.OS))} />
                )}
              </Card>
            </View>
          );
        })}
        {items.length === 0 && <Empty icon="sunny-outline" title={tr("A free day")} text={tr("Nothing planned yet. Add the first thing you want to do.")} />}
      </ScrollView>
      {infoOf && (
        <InfoSheet activity={infoOf} destination={trip.destination} onClose={() => setInfoOf(null)}
          onSave={(info) => update((t) => ({ ...t, activities: t.activities.map((a) => (a.id === infoOf.id ? { ...a, info } : a)) }))} />
      )}
      {planning && <PlanSheet trip={trip} day={day} update={update} remove={remove} onClose={() => setPlanning(false)} />}
      {mapping && <MapSheet trip={trip} day={day} update={update} onClose={() => setMapping(false)} />}
      {menuOf && <MenuSheet activity={menuOf} onClose={() => setMenuOf(null)} />}
      <Fab label={tr("Add activity")} onPress={() => setEditing({ day })} />
      {editing && (
        <ActivitySheet
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(item) => {
            update((t) => ({ ...t, activities: upsert(t.activities, item) }));
            setEditing(null);
          }}
          onDelete={() => {
            remove(tr('Activity deleted'), (t) => ({ ...t, activities: t.activities.filter((x) => x.id !== editing.id) }));
            setEditing(null);
          }}
        />
      )}
    </View>
  );
}
