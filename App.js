import AsyncStorage from '@react-native-async-storage/async-storage';
import { digits, isRTL, setLanguage, tr } from './src/i18n';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { I18nManager, KeyboardAvoidingView, Platform, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import BackupSheet from './src/BackupSheet';
import ShareSheet from './src/ShareSheet';
import { shareMessage } from './src/files';
import { removeUnusedPhotos } from './src/photos';
import { askPermission, remindersSupported, syncReminders } from './src/reminders';
import Home from './src/screens/Home';
import Trip from './src/screens/Trip';
import { setThemeChoice, useTheme } from './src/theme';
import { mergeTrips, newTrip, normalize, shareText, usedPhotos } from './src/trips';
import { Press, Sheet, T, ui } from './src/ui';
import TripSheet from './src/TripSheet';

const KEY = 'trips-v1';
const LANGUAGE_KEY = 'language';
const THEME_KEY = 'theme';
// The app mirrors itself for Persian, so the phone's own setting must not mirror it too.
I18nManager.allowRTL(false);

function Planner() {
  const [theme, setTheme] = useState('auto');
  setThemeChoice(theme); // before any colours are read
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [trips, setTrips] = useState(null); // null until loaded, so we never save over stored trips
  const [openId, setOpenId] = useState(null);
  const [sheet, setSheet] = useState(null); // 'new', 'edit' or 'backup'
  const [undo, setUndo] = useState(null);
  const [error, setError] = useState(null);
  const [note, setNote] = useState(null);
  const [shared, setShared] = useState(null); // text to copy by hand
  const [sharing, setSharing] = useState(false);
  const [language, setChosen] = useState('en');
  setLanguage(language); // before anything below is drawn
  const direction = isRTL() ? 'rtl' : 'ltr';

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.dir = direction;
    document.documentElement.lang = language;
  }, [language, direction]);

  // The browser page behind the app must match, or its edges show the other colour.
  useEffect(() => {
    if (Platform.OS === 'web') document.body.style.backgroundColor = c.bg;
  }, [c.bg]);

  const switchTheme = (next) => {
    setTheme(next);
    AsyncStorage.setItem(THEME_KEY, next).catch(() => {});
  };

  const switchLanguage = () => {
    const next = language === 'en' ? 'fa' : 'en';
    setChosen(next);
    AsyncStorage.setItem(LANGUAGE_KEY, next).catch(() => {});
  };

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY).then((saved) => saved && setChosen(saved)).catch(() => {});
    AsyncStorage.getItem(THEME_KEY).then((saved) => saved && setTheme(saved)).catch(() => {});
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const loaded = saved ? JSON.parse(saved).map(normalize) : [];
        setTrips(loaded);
        try {
          if (saved) removeUnusedPhotos(usedPhotos(loaded));
        } catch {
          // Tidying up is optional; the trips have loaded.
        }
      })
      .catch(() => setError(tr('Could not read your saved trips. Nothing has been overwritten.')));
  }, []);

  useEffect(() => {
    if (trips === null) return;
    AsyncStorage.setItem(KEY, JSON.stringify(trips)).catch(() => setError(tr('Could not save your last change.')));
  }, [trips]);

  useEffect(() => {
    if (trips === null) return;
    const timer = setTimeout(() => syncReminders(trips).catch(() => setNote(tr('Could not schedule reminders.'))), 1000);
    return () => clearTimeout(timer);
  }, [trips, language]);

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => setNote(null), 4000);
    return () => clearTimeout(timer);
  }, [note]);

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

  async function share() {
    try {
      const message = await shareMessage(shareText(trip));
      if (message) setNote(message);
    } catch {
      setShared(shareText(trip));
    }
  }

  async function toggleReminders() {
    if (!remindersSupported) return setNote(tr('Reminders only work in the Android app (APK), not in the web version.'));
    const on = !trip.remind;
    if (on && !(await askPermission().catch(() => false))) return setNote(tr('Allow notifications for this app in your phone settings.'));
    update((t) => ({ ...t, remind: on }));
    setNote(on ? tr('Reminders on: the evening before, and 1 hour before timed activities.') : tr('Reminders off.'));
  }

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
    <View style={[ui.grow, { backgroundColor: c.bg, direction }]}>
      <StatusBar style={trip || c.dark ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={ui.grow} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {error && <T color={c.danger} style={{ padding: 20, paddingTop: insets.top + 8 }}>{error}</T>}
        {trip ? (
          <Trip key={trip.id} trip={trip} update={update} remove={remove} onBack={back} onEdit={() => setSheet('edit')}
            onShare={() => setSharing(true)} onRemind={toggleReminders} />
        ) : (
          <View style={[ui.grow, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
            {trips && <Home trips={trips} onOpen={setOpenId} onNew={() => setSheet('new')} onBackup={() => setSheet('backup')} onLanguage={switchLanguage}
              theme={theme} onTheme={switchTheme} />}
          </View>
        )}
      </KeyboardAvoidingView>
      {undo && (
        <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 140, maxWidth: 480, alignSelf: 'center' }}>
          <View style={[ui.row, { backgroundColor: c.text, borderRadius: 14, padding: 14 }]}>
            <T color={c.bg} style={ui.grow}>{undo.label}</T>
            <Press hitSlop={12} onPress={() => { setTrips(undo.previous); setUndo(null); }}>
              <T variant="strong" color={c.bg}>{tr("UNDO")}</T>
            </Press>
          </View>
        </View>
      )}
      {note && (
        <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 140, maxWidth: 480, alignSelf: 'center' }}>
          <View style={{ backgroundColor: c.text, borderRadius: 14, padding: 14 }}>
            <T color={c.bg}>{note}</T>
          </View>
        </View>
      )}
      {sharing && trip && (
        <ShareSheet trip={trip} update={update} onClose={() => setSharing(false)} onText={() => { setSharing(false); share(); }} />
      )}
      {shared && (
        <Sheet title={tr("Copy your itinerary")} onClose={() => setShared(null)}>
          <T muted>{tr("This browser would not share it. Press and hold the text to copy it.")}</T>
          <T selectable>{shared}</T>
        </Sheet>
      )}
      {sheet === 'backup' && (
        <BackupSheet
          trips={trips || []}
          onClose={() => setSheet(null)}
          onRestore={(restored) => {
            offerUndo(restored.length === 1 ? tr('Restored 1 trip') : tr('Restored {count} trips', { count: digits(restored.length) }), mergeTrips(trips, restored));
            setSheet(null);
          }}
        />
      )}
      {(sheet === 'new' || sheet === 'edit') && (
        <TripSheet
          trip={sheet === 'edit' ? trip : null}
          onClose={() => setSheet(null)}
          onSave={save}
          onDelete={sheet === 'edit' ? () => {
            offerUndo(tr('Trip deleted'), trips.filter((t) => t.id !== openId));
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
