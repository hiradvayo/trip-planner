import { useEffect, useState } from 'react';
import { Animated, Image, ScrollView, View } from 'react-native';
import { digits, isRTL, tr } from '../i18n';
import { useTheme } from '../theme';
import { budgetSummary, dateRange, formatMoney, tripStatus } from '../trips';
import { Button, Card, Chips, Empty, Fab, Icon, IconButton, Press, Sheet, T, ui } from '../ui';

function Hero({ trip, onPress }) {
  const packed = trip.packing.filter((i) => i.done).length;
  const stats = [
    ['calendar-outline', tr('{count} planned', { count: digits(trip.activities.length) })],
    ['wallet-outline', tr('{amount} spent', { amount: formatMoney(budgetSummary(trip).spent, trip.currency) })],
    ['briefcase-outline', tr('{packed}/{total} packed', { packed: digits(packed), total: digits(trip.packing.length) })],
  ];
  return (
    <Press accessibilityLabel={tr('Open {name}', { name: trip.destination })} onPress={onPress} style={{ backgroundColor: trip.cover, borderRadius: 24, padding: 22, gap: 6, overflow: 'hidden' }}>
      <Icon name="airplane" size={150} color="rgba(255,255,255,0.12)" style={{ position: 'absolute', [isRTL() ? 'left' : 'right']: -20, top: -10 }} />
      <T variant="label" color="rgba(255,255,255,0.85)">{tripStatus(trip).label.toUpperCase()}</T>
      <T variant="title" color="#fff" numberOfLines={2}>{trip.destination}</T>
      <T color="rgba(255,255,255,0.9)">{dateRange(trip.start, trip.end)}</T>
      <View style={[ui.wrap, { marginTop: 14, gap: 16 }]}>
        {stats.map(([icon, text]) => (
          <View key={icon} style={[ui.row, { gap: 6 }]}>
            <Icon name={icon} size={16} color="#fff" />
            <T variant="label" color="#fff">{text}</T>
            {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
        ))}
        {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
    </Press>
  );
}

function Row({ trip, onPress }) {
  const c = useTheme();
  return (
    <Press accessibilityLabel={tr('Open {name}', { name: trip.destination })} onPress={onPress}>
      <Card style={ui.row}>
        <View style={[ui.badge, { backgroundColor: trip.cover, width: 52, height: 52, borderRadius: 14 }]}>
          <T variant="heading" color="#fff">{trip.destination[0].toUpperCase()}</T>
          {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
        <View style={ui.grow}>
          <T variant="strong" numberOfLines={1}>{trip.destination}</T>
          <T muted>{dateRange(trip.start, trip.end)}</T>
          <T variant="label" color={c.accent}>{tripStatus(trip).label}</T>
          {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
        <Icon name={isRTL() ? 'chevron-back' : 'chevron-forward'} size={18} color={c.muted} />
      </Card>
    </Press>
  );
}

export default function Home({ trips, onOpen, onNew, onBackup, onLanguage, theme, onTheme }) {
  const c = useTheme();
  const [appearance, setAppearance] = useState(false);
  const [confirmLanguage, setConfirmLanguage] = useState(false);
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      useNativeDriver: true,
      damping: 18,
      stiffness: 200,
      mass: 0.8,
    }).start();
  }, [enter]);

  const translateY = enter.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const upcoming = trips.filter((t) => !tripStatus(t).past).sort((a, b) => a.start.localeCompare(b.start));
  const past = trips.filter((t) => tripStatus(t).past).sort((a, b) => b.start.localeCompare(a.start));
  const [next, ...later] = upcoming;
  const section = (title, list) =>
    list.length > 0 && (
      <>
        <T variant="heading" style={{ marginTop: 10 }}>{title}</T>
        {list.map((t) => <Row key={t.id} trip={t} onPress={() => onOpen(t.id)} />)}
      </>
    );

  return (
    <View style={ui.grow}>
      <ScrollView contentContainerStyle={[ui.page, { paddingTop: 8 }]}>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <Image
            source={require('../../assets/icon.png')}
            style={{ width: 34, height: 34, borderRadius: 10 }}
            accessibilityLabel={tr('Your trips')}
          />
          <View style={[ui.row, { gap: 8 }]}>
            <Press accessibilityLabel={tr('Change language')} onPress={() => setConfirmLanguage(true)} style={[ui.chip, { backgroundColor: c.soft }]}>
              <T variant="label">{isRTL() ? 'English' : 'فارسی'}</T>
            </Press>
            <IconButton name="contrast-outline" label={tr('Appearance')} onPress={() => setAppearance(true)} />
            <IconButton name="cloud-download-outline" label={tr('Backup and restore')} onPress={onBackup} />
            {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
          {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
        <View>
          <T variant="title">{tr('Your trips')}</T>
          <T muted>{tr('Plan the days, watch the budget, pack it all.')}</T>
          {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
        <Animated.View style={{ gap: 14, opacity: enter, transform: [{ translateY }] }}>
          {next && <Hero trip={next} onPress={() => onOpen(next.id)} />}
          {section(tr('Later'), later)}
          {section(tr('Past trips'), past)}
          {trips.length === 0 && (
            <Card>
              <Empty icon="map-outline" title={tr("Where are you going next?")} text={tr("Create a trip to build your itinerary, budget and packing list.")}>
                <View style={{ marginTop: 12 }}><Button icon="add" title={tr("Plan a trip")} onPress={onNew} /></View>
              </Empty>
            </Card>
          )}
        </Animated.View>
      </ScrollView>
      {trips.length > 0 && <Fab label={tr("New trip")} onPress={onNew} />}
      {appearance && (
        <Sheet title={tr('Appearance')} onClose={() => setAppearance(false)}>
          <Chips value={theme} onChange={onTheme} options={[
            { id: 'auto', label: tr('Automatic'), icon: 'phone-portrait-outline' },
            { id: 'light', label: tr('Light'), icon: 'sunny-outline' },
            { id: 'dark', label: tr('Dark'), icon: 'moon-outline' },
          ]} />
          <T muted>{tr('Automatic follows the setting on your phone or computer.')}</T>
        </Sheet>
      )}
      {confirmLanguage && (
        <Sheet title={tr('Change language')} onClose={() => setConfirmLanguage(false)}>
          <Chips
            value={isRTL() ? 'fa' : 'en'}
            onChange={(lang) => {
              if (lang === (isRTL() ? 'fa' : 'en')) return;
              setConfirmLanguage(false);
              onLanguage();
            }}
            options={[
              { id: 'en', label: 'English' },
              { id: 'fa', label: 'فارسی' },
            ]}
          />
          <T muted>{isRTL() ? tr('Switch to English and restart the layout?') : tr('Switch to Persian and restart the layout?')}</T>
        </Sheet>
      )}
    </View>
  );
}
