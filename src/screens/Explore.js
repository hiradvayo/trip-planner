import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, View } from 'react-native';
import { digits, getLanguage, tr, translated } from '../i18n';
import { currentPosition } from '../location';
import { PLACE_TYPES, distanceKm, distanceLabel, findCities, findHere, findPlaces, findTown, reviewsUrl } from '../places';
import { useTheme } from '../theme';
import { cityOf, geoKey, newId, shortDate, today, tripDays, weekday, webLink } from '../trips';
import { Button, Card, Chips, Empty, Icon, Input, Press, Sheet, T, ui } from '../ui';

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
  // The hotel distances start from, if the user chose one for this destination.
  const base = trip.base?.for === trip.destination ? trip.base : null;
  const booked = trip.bookings.find((b) => b.type === 'hotel' && b.address?.trim());
  const found = useRef({}); // keeps earlier results, to go easy on the free map service
  const [cities, setCities] = useState([]); // to choose from in a country or region
  const [typed, setTyped] = useState('');
  const cityList = useRef({});
  const city = cityOf(trip);

  // Nothing is sent, and location is not asked for, until the user taps.
  async function show(source, kind, known, stay = base, chosen = city) {
    const run = ++latest.current;
    const current = () => run === latest.current;
    setWhere(source);
    setType(kind);
    setNote(null);
    setStatus('loading');
    if (!known) setSpot(null);
    try {
      const lang = getLanguage();
      let center = known;
      if (!center) {
        if (source === 'near') center = await findHere(await currentPosition(), lang);
        else if (chosen) center = { lat: chosen.lat, lon: chosen.lon, town: chosen.name, country: chosen.country || '' };
        else {
          center = await findTown(trip.destination, lang);
          if (center?.wide) return current() && askCity(center, lang);
        }
        if (!center) throw new Error('unknown');
        // a hotel in another of the trip's cities is not the place to search from
        if (source === 'trip' && stay && (!chosen || distanceKm(chosen, stay) < 50)) center = { ...center, lat: stay.lat, lon: stay.lon, stay: stay.name };
      }
      if (!current()) return;
      setSpot({ ...center, source });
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

  // Offers the best known cities; any other can be typed.
  async function askCity(town, lang) {
    setStatus('city');
    setSpot(null);
    setNote(null);
    const key = `${trip.destination}|${lang}`;
    try {
      cityList.current[key] ||= await findCities(town, lang);
      setCities(cityList.current[key]);
    } catch {
      setCities([]); // typing a city still works
    }
  }

  async function changeCity() {
    setStatus('loading');
    try {
      const town = await findTown(trip.destination, getLanguage());
      if (!town) throw new Error('unknown');
      await askCity(town, getLanguage());
    } catch (e) {
      setStatus(problemFor(e));
    }
  }

  async function chooseCity(name, search = name) {
    if (!search.trim()) return;
    setNote(null);
    setStatus('loading');
    try {
      const town = await findTown(`${search.trim()}, ${trip.destination}`, getLanguage());
      if (!town || town.wide) {
        setStatus('city');
        return setNote(tr('That city was not found. Check the spelling.'));
      }
      const next = { for: trip.destination, name: name.trim(), lat: town.lat, lon: town.lon, country: town.country };
      update((t) => ({ ...t, city: next, weather: undefined })); // the old forecast was for somewhere else
      setTyped('');
      show('trip', type, null, base, next);
    } catch (e) {
      setStatus(problemFor(e));
    }
  }

  // Distances in the destination then start at this hotel, or at the town centre again when null.
  function stayAt(stay) {
    const next = stay ? { name: stay.name, lat: stay.lat, lon: stay.lon, for: trip.destination } : undefined;
    update((t) => ({ ...t, base: next }));
    setNote(null);
    show('trip', type, null, next || null);
  }

  async function useBooking() {
    setNote(null);
    try {
      const found = await findTown(booked.address, getLanguage());
      if (!found) return setNote(tr('That address was not found on the map.'));
      stayAt({ name: booked.title, lat: found.lat, lon: found.lon });
    } catch (e) {
      setNote(PROBLEMS[problemFor(e)]());
    }
  }

  const startsAt = !spot ? '' : spot.source === 'near'
    ? tr('Distances are straight lines from where you are now.')
    : spot.stay ? tr('Distances are straight lines from {name}.', { name: spot.stay })
      : tr('Distances are straight lines from the centre of {name}, not from your hotel.', { name: city?.name || trip.destination });

  function add(day) {
    const place = adding;
    update((t) => ({
      ...t,
      activities: [...t.activities, {
        id: newId(), day, time: '', name: place.name, place: place.localName || place.name, type: type.activity,
        geo: { for: geoKey(place.localName || place.name, t.destination), lat: place.lat, lon: place.lon, hours: place.hours },
      }],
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
          {sourceButton('trip', 'map', tr('In {name}', { name: city?.name || trip.destination }))}
        </View>
        <Chips options={translated(PLACE_TYPES)} value={type.id}
          onChange={(id) => {
            const kind = PLACE_TYPES.find((p) => p.id === id);
            if (where) show(where, kind, spot?.source === where ? spot : null);
            else setType(kind);
          }} />
        {note && <T color={c.accent}>{note}</T>}
        {status === 'idle' && (
          <Empty icon="compass-outline" title={tr('Find places to go')} text={tr('Choose "Near me" or your destination to see well known places.')} />
        )}
        {status === 'city' && (
          <Card>
            <T variant="strong">{tr('{name} is a large area. Which city are you visiting?', { name: trip.destination })}</T>
            <View style={ui.wrap}>
              {cities.map((option) => (
                <Press key={option.name} onPress={() => chooseCity(option.name, option.search)} style={[ui.chip, { backgroundColor: c.soft }]}>
                  <T variant="label">{option.name}</T>
                </Press>
              ))}
            </View>
            <Input label={tr('Another city')} value={typed} onChangeText={setTyped} onSubmitEditing={() => chooseCity(typed)} returnKeyType="search" />
            <Button soft icon="search-outline" title={tr('Search this city')} onPress={() => chooseCity(typed)} />
          </Card>
        )}
        {status === 'loading' && <ActivityIndicator size="large" color={c.accent} style={{ marginTop: 30 }} />}
        {PROBLEMS[status] && (
          <Card>
            <T muted>{PROBLEMS[status]()}</T>
            <Button soft title={tr('Try again')} onPress={() => show(where, type, spot?.source === where ? spot : null)} />
          </Card>
        )}
        {status === 'ready' && (
          <>
            <T variant="heading">{[spot.town, spot.country].filter(Boolean).join(getLanguage() === 'fa' ? '، ' : ', ')}</T>
            {spot.source === 'trip' && !!city && <Button soft icon="swap-horizontal-outline" title={tr('Change city')} onPress={changeCity} />}
            <T muted>{startsAt}</T>
            {spot.source === 'trip' && !!spot.stay && (
              <Button soft title={tr('Measure from the centre instead')} onPress={() => stayAt(null)} />
            )}
            {spot.source === 'trip' && !!booked && spot.stay !== booked.title && (
              <Button soft icon="bed-outline" title={tr('Measure from {name}', { name: booked.title })} onPress={useBooking} />
            )}
            <T muted>{tr('Well known places come first. "Ratings and comments" opens Google Maps.')}</T>
            {type.id === 'hotel' && <T muted>{tr('Stars are the official hotel class, not guest ratings. Not every hotel lists them.')}</T>}
            {places.length === 0 && <Empty icon="search-outline" title={tr('Nothing found here')} text={tr('Try another kind of place.')} />}
            {places.map((p) => (
              <Card key={p.id}>
                <View style={[ui.row, { alignItems: 'flex-start' }]}>
                  <View style={[ui.badge, { backgroundColor: c.soft }]}><Icon name={type.icon} size={19} color={c.accent} /></View>
                  <View style={ui.grow}>
                    <T variant="strong">{p.name}</T>
                    {!!p.localName && <T muted>{p.localName}</T>}
                    {p.stars > 0 && <T color={c.accent}>{'★'.repeat(p.stars)} {tr('{n}-star hotel', { n: digits(p.stars) })}</T>}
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
                  <Press accessibilityLabel={tr('Ratings and comments for {name}', { name: p.name })} onPress={() => Linking.openURL(reviewsUrl(p, spot.town))} style={[ui.chip, { backgroundColor: c.soft }]}>
                    <Icon name="star-half-outline" size={15} color={c.accent} />
                    <T variant="label">{tr('Ratings and comments')}</T>
                  </Press>
                  {type.id === 'hotel' && spot.source === 'trip' && (
                    <Press accessibilityLabel={tr('I am staying at {name}', { name: p.name })} onPress={() => { stayAt(p); setNote(tr('Distances now start at {name}.', { name: p.name })); }} style={[ui.chip, { backgroundColor: c.soft }]}>
                      <Icon name="bed-outline" size={15} color={c.accent} />
                      <T variant="label">{tr('I am staying here')}</T>
                    </Press>
                  )}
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
