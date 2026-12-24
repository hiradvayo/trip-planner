import { useEffect, useState } from 'react';
import { BackHandler, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { dateRange, tripStatus } from '../trips';
import { Icon, IconButton, Press, T, ui } from '../ui';
import Bookings from './Bookings';
import Budget from './Budget';
import Itinerary from './Itinerary';
import Packing from './Packing';

const TABS = [
  { name: 'Itinerary', icon: 'calendar', Screen: Itinerary },
  { name: 'Budget', icon: 'wallet', Screen: Budget },
  { name: 'Packing', icon: 'briefcase', Screen: Packing },
  { name: 'Bookings', icon: 'document-text', Screen: Bookings },
];

export default function Trip({ trip, update, remove, onBack, onEdit, onShare, onRemind }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('Itinerary');
  const { Screen } = TABS.find((t) => t.name === tab);
  const white = 'rgba(255,255,255,0.18)';

  // Android back button returns to the list instead of closing the app.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (onBack(), true));
    return () => sub.remove();
  }, [onBack]);

  return (
    <View style={ui.grow}>
      <View style={{ backgroundColor: trip.cover, paddingTop: insets.top + 8, paddingHorizontal: 20, paddingBottom: 18, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 }}>
        <View style={{ width: '100%', maxWidth: 600, alignSelf: 'center', gap: 4 }}>
          <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
            <IconButton name="chevron-back" label="All trips" onPress={onBack} color="#fff" background={white} />
            <View style={[ui.row, { gap: 8 }]}>
              {onRemind && (
                <IconButton name={trip.remind ? 'notifications' : 'notifications-outline'} label={trip.remind ? 'Turn reminders off' : 'Turn reminders on'}
                  onPress={onRemind} color="#fff" background={white} />
              )}
              <IconButton name="share-outline" label="Share itinerary" onPress={onShare} color="#fff" background={white} />
              <IconButton name="create-outline" label="Edit trip" onPress={onEdit} color="#fff" background={white} />
            </View>
          </View>
          <T variant="title" color="#fff" numberOfLines={1}>{trip.destination}</T>
          <T color="rgba(255,255,255,0.9)">{dateRange(trip.start, trip.end)} · {tripStatus(trip).label}</T>
        </View>
      </View>
      <View style={ui.grow}>
        <Screen trip={trip} update={update} remove={remove} />
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingBottom: insets.bottom, paddingTop: 8 }}>
        {TABS.map((t) => {
          const on = t.name === tab;
          return (
            <Press key={t.name} accessibilityRole="tab" aria-selected={on} onPress={() => setTab(t.name)} style={{ flex: 1, alignItems: 'center', gap: 2, paddingBottom: 8 }}>
              <Icon name={on ? t.icon : `${t.icon}-outline`} size={22} color={on ? c.accent : c.muted} />
              <T variant="label" color={on ? c.accent : c.muted}>{t.name}</T>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
