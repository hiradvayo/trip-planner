import * as DocumentPicker from 'expo-document-picker';
import { tr } from './i18n';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

export async function saveBackup(name, text, title = tr('Save your backup')) {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: title });
}

// Resolves to null if the user cancels.
export async function pickBackup() {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  return result.canceled ? null : new File(result.assets[0].uri).text();
}

export async function shareMessage(message) {
  await Share.share({ message });
  return null;
}
