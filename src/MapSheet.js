import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, PanResponder, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { digits, getLanguage, isRTL, tr } from './i18n';
import { locate } from './locate';
import { useTheme } from './theme';
import { fit, project, tilesFor, zoomBy } from './tiles';
import { dayStops, directionsTo, geoOf, hotelOf, hotelSpot, routeUrl, shortDate, weekday, withGeo } from './trips';
import { Button, Card, Icon, IconButton, Press, T, ui } from './ui';

// OpenStreetMap asks apps to say who they are. A browser already does.
const HEADERS = { 'User-Agent': 'TripPlanner/1.0 (+https://github.com/hiradvayo/trip-planner)' };
const source = (uri) => (Platform.OS === 'web' ? { uri } : { uri, headers: HEADERS });

// The day's places as numbered pins, in the order planned.
export default function MapSheet({ trip, day, update, onClose }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const stops = dayStops(trip, day);
  const [status, setStatus] = useState('finding');
  const [size, setSize] = useState(null);
  const [view, setView] = useState(null);
  const [selected, setSelected] = useState(null);

  async function find() {
    setStatus('finding');
    try {
      const result = await locate(trip, stops, getLanguage());
      update((t) => withGeo(t, result));
      setStatus('ready');
    } catch {
      setStatus('failed');
    }
  }
  useEffect(() => {
    find();
  }, []);

  const hotel = hotelOf(trip);
  const spot = hotelSpot(trip);
  const pins = stops.flatMap((a, i) => {
    const geo = geoOf(a, trip.destination);
    return geo ? [{ id: a.id, number: i + 1, name: a.name, place: a.place, time: a.time, lat: geo.lat, lon: geo.lon }] : [];
  });
  const points = [...(spot ? [{ id: 'hotel', name: hotel.name, ...spot }] : []), ...pins];
  const home = useMemo(() => (size && points.length ? fit(points, size.width, size.height) : null), [size, JSON.stringify(points.map((p) => [p.lat, p.lon]))]);
  const shown = view || home;

  // Dragging moves the map. The ref keeps the gesture reading the newest view.
  const latest = useRef(null);
  latest.current = shown;
  const from = useRef(null);
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
    onPanResponderGrant: () => { from.current = latest.current; },
    onPanResponderMove: (_, g) => from.current && setView({ ...from.current, x: from.current.x - g.dx, y: from.current.y - g.dy }),
    onPanResponderTerminationRequest: () => false,
  })).current;

  const place = (p) => {
    const at = project(p, shown.zoom);
    return { x: at.x - shown.x + size.width / 2, y: at.y - shown.y + size.height / 2 };
  };
  const picked = points.find((p) => p.id === selected);

  return (
    <Modal animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom, direction: isRTL() ? 'rtl' : 'ltr' }}>
        <View style={[ui.row, { paddingHorizontal: 20, paddingVertical: 10 }]}>
          <T variant="heading" style={ui.grow}>{tr('Map')} · {weekday(day)} {shortDate(day)}</T>
          <IconButton name="close" label={tr('Close')} onPress={onClose} background={c.soft} />
        </View>
        <View {...pan.panHandlers} onLayout={(e) => setSize(e.nativeEvent.layout)}
          style={{ flex: 1, overflow: 'hidden', backgroundColor: c.soft, direction: 'ltr' }}>
          {status === 'ready' && shown && (
            <>
              {tilesFor(shown, size.width, size.height).map((tile) => (
                <Image key={tile.key} source={source(tile.url)} draggable={false} style={{ position: 'absolute', left: tile.left, top: tile.top, width: tile.size + 0.5, height: tile.size + 0.5 }} />
              ))}
              {points.slice(1).map((p, i) => {
                const a = place(points[i]);
                const b = place(p);
                const length = Math.hypot(b.x - a.x, b.y - a.y);
                return (
                  <View key={`line${p.id}`} pointerEvents="none" style={{
                    position: 'absolute', left: (a.x + b.x) / 2 - length / 2, top: (a.y + b.y) / 2 - 2, width: length, height: 4, borderRadius: 2,
                    backgroundColor: trip.cover, opacity: 0.75, transform: [{ rotate: `${Math.atan2(b.y - a.y, b.x - a.x)}rad` }],
                  }} />
                );
              })}
              {points.map((p) => {
                const at = place(p);
                return (
                  <Press key={p.id} accessibilityLabel={p.number ? `${p.number} ${p.name}` : p.name} onPress={() => setSelected(p.id)}
                    style={{ position: 'absolute', left: at.x - 16, top: at.y - 16, width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: p.number ? trip.cover : '#101828', borderWidth: 3, borderColor: p.id === selected ? '#FBBF24' : '#fff' }}>
                    {p.number ? <T variant="label" color="#fff">{digits(p.number)}</T> : <Icon name="bed" size={15} color="#fff" />}
                  </Press>
                );
              })}
              <View style={{ position: 'absolute', right: 12, top: 12, gap: 8 }}>
                <IconButton name="add" label={tr('Zoom in')} onPress={() => setView(zoomBy(shown, 1))} background={c.card} />
                <IconButton name="remove" label={tr('Zoom out')} onPress={() => setView(zoomBy(shown, -1))} background={c.card} />
                <IconButton name="scan-outline" label={tr('Show all places')} onPress={() => setView(null)} background={c.card} />
              </View>
              <Press onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
                style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.85)', paddingHorizontal: 6, paddingVertical: 2 }}>
                <T variant="label" color="#101828">© OpenStreetMap</T>
              </Press>
            </>
          )}
          {status === 'finding' && <ActivityIndicator size="large" color={c.accent} style={{ marginTop: 40 }} />}
          {status === 'failed' && (
            <View style={{ padding: 20, gap: 10, direction: isRTL() ? 'rtl' : 'ltr' }}>
              <T muted>{tr('Could not reach the map service. Check your connection.')}</T>
              <Button soft title={tr('Try again')} onPress={find} />
            </View>
          )}
          {status === 'ready' && !points.length && <T muted style={{ padding: 20 }}>{tr('None of these places were found on the map.')}</T>}
        </View>
        {picked && (
          <Card style={{ margin: 12 }}>
            <T variant="strong">{picked.number ? `${digits(picked.number)}. ` : ''}{picked.name}</T>
            {!!picked.place && <T muted>{picked.time ? `${digits(picked.time)} · ` : ''}{picked.place}</T>}
            <Button soft icon="navigate-outline" title={tr('Directions')}
              onPress={() => Linking.openURL(picked.number
                ? (hotel ? routeUrl(hotel.point, [picked.place], trip.destination) : directionsTo(`${picked.place}, ${trip.destination}`))
                : directionsTo(hotel.point))} />
          </Card>
        )}
      </View>
    </Modal>
  );
}
