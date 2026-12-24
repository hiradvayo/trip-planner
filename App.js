import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Home from './src/screens/Home';
import Trip from './src/screens/Trip';
import { useTheme } from './src/theme';
import { newTrip, normalize } from './src/trips';
import { Press, T, ui } from './src/ui';
import TripSheet from './src/TripSheet';

const KEY = 'trips-v1';

function Planner() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [trips, setTrips] = useState(null); // null until loaded, so we never save over stored trips
  const [openId, setOpenId] = useState(null);
  const [sheet, setSheet] = useState(null); // 'new' or 'edit'
  const [undo, setUndo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => setTrips(saved ? JSON.parse(saved).map(normalize) : []))
      .catch(() => setError('Could not read your saved trips. Nothing has been overwritten.'));
  }, []);

  useEffect(() => {
    if (trips === null) return;
    AsyncStorage.setItem(KEY, JSON.stringify(trips)).catch(() => setError('Could not save your last change.'));
  }, [trips]);

  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), 5000);
    return () => clearTimeout(timer);
  }, [undo]);

  const back = useCallback(() => setOpenId(null), []);
  const trip = trips?.find((t) => t.id === openId);

  // Any later change drops the undo offer, so undoing can never lose newer work.
  const change = (next) => {
    setUndo(null);
    setTrips(next);
  };
  const update = (fn) => change((all) => all.map((t) => (t.id === openId ? fn(t) : t)));
  const offerUndo = (label, next) => {
    setUndo({ label, previous: trips });
    setTrips(next);
  };
  const remove = (label, fn) => offerUndo(label, trips.map((t) => (t.id === openId ? fn(t) : t)));

  function save(fields) {
    if (sheet === 'edit') update((t) => ({ ...t, ...fields }));
    else {
      const created = newTrip(fields);
      change((all) => [...all, created]);
      setOpenId(created.id);
    }
    setSheet(null);
  }

  return (
    <View style={[ui.grow, { backgroundColor: c.bg }]}>
      <StatusBar style={trip || c.dark ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={ui.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {error && <T color={c.danger} style={{ padding: 20, paddingTop: insets.top + 8 }}>{error}</T>}
        {trip ? (
          <Trip key={trip.id} trip={trip} update={update} remove={remove} onBack={back} onEdit={() => setSheet('edit')} />
        ) : (
          <View style={[ui.grow, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            {trips && <Home trips={trips} onOpen={setOpenId} onNew={() => setSheet('new')} />}
          </View>
        )}
      </KeyboardAvoidingView>
      {undo && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 140, maxWidth: 480, alignSelf: 'center' }}>
          <View style={[ui.row, { backgroundColor: c.text, borderRadius: 14, padding: 14 }]}>
            <T color={c.bg} style={ui.grow}>{undo.label}</T>
            <Press hitSlop={12} onPress={() => { setTrips(undo.previous); setUndo(null); }}>
              <T variant="strong" color={c.bg}>UNDO</T>
            </Press>
          </View>
        </View>
      )}
      {sheet && (
        <TripSheet
          trip={sheet === 'edit' ? trip : null}
          onClose={() => setSheet(null)}
          onSave={save}
          onDelete={sheet === 'edit' ? () => {
            offerUndo('Trip deleted', trips.filter((t) => t.id !== openId));
            setOpenId(null);
            setSheet(null);
          } : null}
        />
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Planner />
    </SafeAreaProvider>
  );
}
