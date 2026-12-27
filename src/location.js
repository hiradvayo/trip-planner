import * as Location from 'expo-location';

const WAIT_MS = 20000;
const failure = (reason) => new Error(reason);

export async function currentPosition() {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) throw failure('denied');
  const read = async () =>
    (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 }))
    || Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  let timer;
  const position = await Promise.race([
    read(),
    new Promise((_, reject) => { timer = setTimeout(() => reject(failure('unavailable')), WAIT_MS); }),
  ]).finally(() => clearTimeout(timer));
  return { lat: position.coords.latitude, lon: position.coords.longitude };
}
