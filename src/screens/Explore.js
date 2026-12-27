import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, View } from 'react-native';
import { getLanguage, tr, translated } from '../i18n';
import { currentPosition } from '../location';
import { PLACE_TYPES, distanceLabel, findHere, findPlaces, findTown, placeMapUrl } from '../places';
import { useTheme } from '../theme';
import { newId, shortDate, today, tripDays, weekday, webLink } from '../trips';
import { Button, Card, Chips, Empty, Icon, Press, Sheet, T, ui } from '../ui';

const PROBLEMS = {
  denied: () => tr('Location is turned off for this app. Allow it in your settings, or use your destination.'),
  unavailable: () => tr('Your location could not be found. Try again, or use your destination.'),
  unknown: () => tr('That destination was not found on the map. Try "Near me".'),
  busy: () => tr('The map service is busy. Try again in a minute.'),
  offline: () => tr('Could not reach the map service. Check your connection.'),
};

const problemFor = (e) =>
  PROBLEMS[e.message] ? e.message : /429|504/.test(e.message) ? 'busy' : 'offline';

function AddSheet({ trip, place, onAdd, onClose }) {
  const days = tripDays(trip);
  return (
    <Sheet title={tr('Add to which day?')} onClose={onClose}>
      <T variant="strong">{place.name}</T>
      <Chips options={days.map((d) => ({ id: d, label: `${weekday(d)} ${shortDate(d)}` }))}
        value={days.includes(today()) ? today() : null} onChange={onAdd} />
    </Sheet>
  );
}

export default function Explore({ trip, update }) {
  const c = useTheme();
  const [where, setWhere] = useState(null); // 'near' or 'trip'
  const [spot, setSpot] = useState(null);
  const [type, setType] = useState(PLACE_TYPES[0]);
  const [places, setPlaces] = useState([]);
  const [status, setStatus] = useState('idle'); // idle, loading, ready, or a key of PROBLEMS
  const [adding, setAdding] = useState(null);
  const [note, setNote] = useState(null);
  const latest = useRef(0); // only the newest search may show its result
  const found = useRef({}); // keeps earlier results, to go easy on the free map service

  // Nothing is sent, and location is not asked for, until the user taps.
  async function show(source, kind, known) {
    const run = ++latest.current;
    const current = () => run === latest.current;
    setWhere(source);
    setType(kind);
    setNote(null);
    setStatus('loading');
    try {
      const lang = getLanguage();
      let center = known;
      if (!center) {
        center = source === 'near' ? await findHere(await currentPosition(), lang) : await findTown(trip.destination, lang);
        if (!center) throw new Error('unknown');
      }
      if (!current()) return;
      setSpot(center);
      const key = `${center.lat},${center.lon},${kind.id}`;
      const list = found.current[key] || (await findPlaces(kind, center, lang));
      found.current[key] = list;
      if (!current()) return;
      setPlaces(list);
      setStatus('ready');
    } catch (e) {
      if (current()) setStatus(problemFor(e));
    }
  }

  function add(day) {
    const place = adding;
    update((t) => ({
      ...t,
      activities: [...t.activities, { id: newId(), day, time: '', name: place.name, place: place.localName || place.name, type: type.activity }],
    }));
    setAdding(null);
    setNote(tr('Added {name} to {day}.', { name: place.name, day: shortDate(day) }));
  }

  const sourceButton = (source, icon, label) => {
    const on = where === source;
    return (
      <Press aria-selected={on} onPress={() => show(source, type)} style={[ui.chip, ui.grow, { justifyContent: 'center', backgroundColor: on ? c.accent : c.card }]}>
        <Icon name={icon} size={16} color={on ? c.onAccent : c.accent} />
        <T variant="label" color={on ? c.onAccent : c.text} numberOfLines={1}>{label}</T>
      </Press>
    );
  };

  return (
    <View style={ui.grow}>
      <ScrollView contentContainerStyle={ui.page}>
        <View style={ui.row}>
          {sourceButton('near', 'locate', tr('Near me'))}
          {sourceButton('trip', 'map', tr('In {name}', { name: trip.destination }))}
        </View>
        <Chips options={translated(PLACE_TYPES)} value={type.id}
          onChange={(id) => {
            const kind = PLACE_TYPES.find((p) => p.id === id);
            if (where) show(where, kind, spot);
            else setType(kind);
          }} />
        {note && <T color={c.accent}>{note}</T>}
        {status === 'idle' && (
          <Empty icon="compass-outline" title={tr('Find places to go')} text={tr('Choose "Near me" or your destination to see well known places.')} />
        )}
        {status === 'loading' && <ActivityIndicator size="large" color={c.accent} style={{ marginTop: 30 }} />}
        {PROBLEMS[status] && (
          <Card>
            <T muted>{PROBLEMS[status]()}</T>
            <Button soft title={tr('Try again')} onPress={() => show(where, type, status === 'unknown' ? null : spot)} />
          </Card>
        )}
        {status === 'ready' && (
          <>
            <T variant="heading">{[spot.town, spot.country].filter(Boolean).join(getLanguage() === 'fa' ? '، ' : ', ')}</T>
            <T muted>{tr('Well known places come first. Open a place in the map to see its ratings.')}</T>
            {places.length === 0 && <Empty icon="search-outline" title={tr('Nothing found here')} text={tr('Try another kind of place.')} />}
            {places.map((p) => (
              <Card key={p.id}>
                <View style={[ui.row, { alignItems: 'flex-start' }]}>
                  <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                  <View style={ui.grow}>
                    <T variant="strong">{p.name}</T>
                    {!!p.localName && <T muted>{p.localName}</T>}
                    <T muted>{[distanceLabel(p.km), p.cuisine].filter(Boolean).join(' · ')}</T>
                    {!!p.address && <T muted>{p.address}</T>}
                    {!!p.hours && <T variant="label" muted>{p.hours}</T>}
                  </View>
                </View>
                <View style={ui.wrap}>
                  <Press onPress={() => setAdding(p)} style={[ui.chip, { backgroundColor: c.accent }]}>
                    <Icon name="add" size={15} color={c.onAccent} />
                    <T variant="label" color={c.onAccent}>{tr('Add to plan')}</T>
                  </Press>
                  <Press accessibilityLabel={tr('Map of {name}', { name: p.name })} onPress={() => Linking.openURL(placeMapUrl(p, spot.town, Platform.OS))} style={[ui.chip, { backgroundColor: c.soft }]}>
                    <Icon name="star-half-outline" size={15} color={c.accent} />
                    <T variant="label">{tr('Map and ratings')}</T>
                  </Press>
                  {!!webLink(p.website) && (
                    <Press onPress={() => Linking.openURL(webLink(p.website))} style={[ui.chip, { backgroundColor: c.soft }]}>
                      <Icon name="globe-outline" size={15} color={c.accent} />
                      <T variant="label">{tr('Website')}</T>
                    </Press>
                  )}
                </View>
              </Card>
            ))}
            <T variant="label" muted>{tr('Map data © OpenStreetMap contributors')}</T>
          </>
        )}
      </ScrollView>
      {adding && <AddSheet trip={trip} place={adding} onAdd={add} onClose={() => setAdding(null)} />}
    </View>
  );
}
