import { useState } from 'react';
import { tr } from './i18n';
import { saveBackup } from './files';
import { useTheme } from './theme';
import { makeBackup, sharedCopy, tripFileName } from './trips';
import { Button, Icon, Input, Press, Sheet, T, ui } from './ui';

// Send the itinerary as words, or the whole trip as a file a friend can open in the app.
export default function ShareSheet({ trip, update, onText, onClose }) {
  const c = useTheme();
  const [name, setName] = useState(trip.myName || '');
  const [codes, setCodes] = useState(false);
  const [error, setError] = useState(null);
  const splitting = trip.people.includes('Me');

  async function send() {
    const mine = name.trim();
    if (splitting && !mine) return setError(tr('Write your name, so your friend can tell who is who.'));
    if (splitting && trip.people.some((p) => p !== 'Me' && p.toLowerCase() === mine.toLowerCase())) return setError(tr('That name is already there.'));
    setError(null);
    try {
      if (mine) update((t) => ({ ...t, myName: mine }));
      await saveBackup(tripFileName(trip), makeBackup([sharedCopy(trip, mine, { codes })]), tr('Send the trip'));
    } catch {
      setError(tr('Could not share. Try again.'));
    }
  }

  return (
    <Sheet title={tr('Share')} onClose={onClose}>
      <Button soft icon="text-outline" title={tr('Itinerary as a message')} onPress={onText} />
      <T variant="heading">{tr('Whole trip for a friend')}</T>
      <T muted>{tr('Sends a file with the plan, bookings, packing list and cost splitting. Your journal, photos and passport date stay with you.')}</T>
      <Input label={tr('Your name')} value={name} onChangeText={setName} maxLength={24} />
      <Press accessibilityRole="checkbox" aria-checked={codes} onPress={() => setCodes(!codes)} style={ui.row}>
        <Icon name={codes ? 'checkbox' : 'square-outline'} size={22} color={codes ? c.accent : c.muted} />
        <T style={ui.grow}>{tr('Include booking codes (they can give access to your booking)')}</T>
      </Press>
      {error && <T color={c.danger}>{error}</T>}
      <Button icon="paper-plane-outline" title={tr('Send trip file')} onPress={send} />
      <T muted>{tr('Your friend opens the app, taps the cloud button on the first screen, then "Restore from a file".')}</T>
    </Sheet>
  );
}
