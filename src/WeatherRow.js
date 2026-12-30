import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { digits, getLanguage, tr } from './i18n';
import { findTown } from './places.js';
import { useTheme } from './theme';
import { cityOf, daysBetween, shortDate, today } from './trips';
import { Button, Icon, Press, T, ui } from './ui';
import { FORECAST_DAYS, fetchWeather, weatherKind, weatherOf } from './weather';

// The forecast for one day of the trip. Saved with the trip so it can be read offline.
export default function WeatherRow({ trip, day, update }) {
  const c = useTheme();
  const [status, setStatus] = useState('idle'); // idle, loading, failed, none, wide
  const weather = weatherOf(trip, day);
  const ahead = daysBetween(today(), day);
  if (ahead < 0) return null;

  async function load() {
    setStatus('loading');
    try {
      const city = cityOf(trip);
      let center = trip.center?.for === trip.destination && trip.center.wide === false ? trip.center : null;
      if (!city && !center) {
        const town = await findTown(trip.destination, getLanguage());
        if (!town) throw new Error('unknown destination');
        if (town.wide) return setStatus('wide'); // one forecast for a whole country would mislead
        center = { for: trip.destination, lat: town.lat, lon: town.lon, wide: false };
      }
      const days = await fetchWeather(city || center);
      update((t) => ({ ...t, ...(!city && { center }), weather: { for: trip.destination, at: today(), days } }));
      setStatus(days[day] ? 'idle' : 'none');
    } catch {
      setStatus('failed');
    }
  }

  if (status === 'loading') return <ActivityIndicator color={c.accent} />;
  const failed = status === 'failed' && <T color={c.danger}>{tr('Could not get the weather. Check your connection.')}</T>;

  if (weather) {
    const kind = weatherKind(weather.code);
    return (
      <View style={{ gap: 4 }}>
        <Press accessibilityLabel={tr('Update the weather')} onPress={load} style={[ui.row, { backgroundColor: c.card, borderRadius: 14, padding: 12 }]}>
          <Icon name={kind.icon} size={28} color={c.accent} />
          <View style={ui.grow}>
            <T variant="strong">{tr(kind.label)} · {digits(weather.max)}° / {digits(weather.min)}°</T>
            <T variant="label" muted>{tr('Chance of rain {n}%', { n: digits(weather.rain) })} · {tr('Updated {day}', { day: shortDate(trip.weather.at) })} · Open-Meteo.com</T>
          </View>
          <Icon name="refresh" size={17} color={c.muted} />
        </Press>
        {failed}
      </View>
    );
  }
  if (ahead >= FORECAST_DAYS) return <T variant="label" muted>{tr('The weather forecast appears about two weeks before.')}</T>;
  return (
    <View style={{ gap: 4 }}>
      <Button soft icon="partly-sunny-outline" title={tr('Show the weather')} onPress={load} />
      {failed}
      {status === 'wide' && <T variant="label" muted>{tr('Choose a city in Explore to see its weather.')}</T>}
      {status === 'none' && <T variant="label" muted>{tr('There is no forecast for this day yet.')}</T>}
    </View>
  );
}
