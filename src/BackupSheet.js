import { useState } from 'react';
import { tr } from './i18n';
import { saveBackup, pickBackup } from './files';
import { useTheme } from './theme';
import { makeBackup, readBackup, today } from './trips';
import { Button, Sheet, T } from './ui';

export default function BackupSheet({ trips, onRestore, onClose }) {
  const c = useTheme();
  const [error, setError] = useState(null);

  async function save() {
    setError(null);
    try {
      await saveBackup(`trips-${today()}.json`, makeBackup(trips));
    } catch {
      setError(tr('Could not save the backup.'));
    }
  }

  async function restore() {
    setError(null);
    try {
      const text = await pickBackup();
      if (text !== null) onRestore(readBackup(text));
    } catch {
      setError(tr('That file is not a Trip Planner backup. Nothing was changed.'));
    }
  }

  return (
    <Sheet title={tr("Backup")} onClose={onClose}>
      <T muted>{tr("Save all your trips to a file, then keep it somewhere safe such as your cloud drive or email. The file includes booking codes, so do not share it.")}</T>
      <Button icon="download-outline" title={tr("Save a backup")} onPress={save} />
      <Button soft icon="folder-open-outline" title={tr("Restore from a file")} onPress={restore} />
      <T muted>{tr('Got a trip from a friend? Choose "Restore from a file".')}</T>
      <T muted>{tr("Photos are not included in the file. Restoring adds the trips in the file. A trip you already have is replaced by the saved copy.")}</T>
      {error && <T color={c.danger}>{error}</T>}
    </Sheet>
  );
}
