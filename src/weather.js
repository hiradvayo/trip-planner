// Daily forecast from Open-Meteo (free, no key), asked for only when the user taps.
const URL = 'https://api.open-meteo.com/v1/forecast';
export const FORECAST_DAYS = 16;
export const WEATHER_ITEMS = ['Umbrella', 'Rain jacket', 'Warm coat', 'Gloves', 'Boots', 'Hat', 'Sunscreen'];

export const weatherUrl = ({ lat, lon }) =>
  `${URL}?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}` +
  `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=${FORECAST_DAYS}&timezone=auto`;

export function readWeather(data) {
  const daily = data?.daily;
  const days = {};
  (daily?.time || []).forEach((day, i) => {
    const max = daily.temperature_2m_max?.[i];
    const min = daily.temperature_2m_min?.[i];
    if (!Number.isFinite(max) || !Number.isFinite(min)) return;
    days[day] = { code: daily.weather_code?.[i] ?? 0, max: Math.round(max), min: Math.round(min), rain: daily.precipitation_probability_max?.[i] ?? 0 };
  });
  return days;
}

export async function fetchWeather(spot) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(weatherUrl(spot), { signal: controller.signal });
    if (!response.ok) throw new Error(`The weather service answered ${response.status}`);
    return readWeather(await response.json());
  } finally {
    clearTimeout(timer);
  }
}

// WMO weather codes, grouped into what a traveller cares about.
export function weatherKind(code) {
  if (code >= 95) return { icon: 'thunderstorm', label: 'Thunderstorms' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { icon: 'snow', label: 'Snow' };
  if (code >= 51) return { icon: 'rainy', label: 'Rain' };
  if (code === 45 || code === 48) return { icon: 'cloud', label: 'Fog' };
  if (code === 3) return { icon: 'cloudy', label: 'Cloudy' };
  if (code >= 1) return { icon: 'partly-sunny', label: 'Partly sunny' };
  return { icon: 'sunny', label: 'Sunny' };
}

export const weatherOf = (trip, day) => (trip.weather?.for === trip.destination ? trip.weather.days[day] || null : null);

// Things worth packing for the forecast over the trip's days.
export function weatherTips(trip) {
  if (trip.weather?.for !== trip.destination) return [];
  const days = Object.entries(trip.weather.days).filter(([day]) => day >= trip.start && day <= trip.end).map(([, value]) => value);
  const wet = days.some((d) => d.rain >= 50);
  const cold = days.some((d) => d.min <= 5);
  const hot = days.some((d) => d.max >= 26);
  const snow = days.some((d) => weatherKind(d.code).label === 'Snow');
  const wanted = { Umbrella: wet, 'Rain jacket': wet, 'Warm coat': cold, Gloves: cold, Boots: snow, Hat: hot, Sunscreen: hot };
  return WEATHER_ITEMS.filter((item) => wanted[item]);
}
