import { useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { shareMessage } from '../files';
import { photoUri, photosSupported, pickPhotos } from '../photos';
import { useTheme } from '../theme';
import { journalDays, recapText, shortDate, upsert, weekday } from '../trips';
import { Button, Card, IconButton, Input, Press, T, ui } from '../ui';

export default function Journal({ trip, update, remove }) {
  const c = useTheme();
  const [message, setMessage] = useState(null);
  const entryFor = (day) => trip.journal.find((j) => j.id === day) || { id: day, note: '', photos: [] };
  // Builds on the latest trip, because choosing photos takes a while.
  const change = (day, fn) => update((t) => {
    const entry = t.journal.find((j) => j.id === day) || { id: day, note: '', photos: [] };
    return { ...t, journal: upsert(t.journal, fn(entry)) };
  });

  async function addPhotos(day) {
    try {
      const names = await pickPhotos();
      if (names.length) change(day, (e) => ({ ...e, photos: [...e.photos, ...names] }));
    } catch {
      setMessage('Could not add those photos.');
    }
  }

  async function shareRecap() {
    try {
      setMessage(await shareMessage(recapText(trip)));
    } catch {
      setMessage('Could not share. Try again from the Android app.');
    }
  }

  return (
    <ScrollView contentContainerStyle={ui.page} keyboardShouldPersistTaps="handled">
      <Button soft icon="share-outline" title="Share trip recap" onPress={shareRecap} />
      {message && <T muted>{message}</T>}
      {!photosSupported && <T muted>Photos can be added in the Android app.</T>}
      {journalDays(trip).map((day) => {
        const entry = entryFor(day);
        return (
          <Card key={day}>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <T variant="strong">{weekday(day)} {shortDate(day)}</T>
              {photosSupported && <IconButton name="image-outline" label={`Add photos for ${shortDate(day)}`} color={c.accent} onPress={() => addPhotos(day)} />}
            </View>
            <Input accessibilityLabel={`Notes for ${shortDate(day)}`} placeholder="What do you want to remember?" multiline value={entry.note}
              onChangeText={(note) => change(day, (e) => ({ ...e, note }))} />
            {entry.photos.length > 0 && (
              <View style={ui.wrap}>
                {entry.photos.map((name) => (
                  <Press key={name} accessibilityLabel="Remove photo" onLongPress={() => remove('Photo removed', (t) => ({
                    ...t, journal: t.journal.map((j) => (j.id === day ? { ...j, photos: j.photos.filter((p) => p !== name) } : j)),
                  }))}>
                    <Image source={{ uri: photoUri(name) }} style={{ width: 96, height: 96, borderRadius: 12, backgroundColor: c.soft }} />
                  </Press>
                ))}
              </View>
            )}
            {entry.photos.length > 0 && <T variant="label" muted>Press and hold a photo to remove it.</T>}
          </Card>
        );
      })}
    </ScrollView>
  );
}
