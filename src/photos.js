import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { newId } from './trips';

export const photosSupported = true;
const folder = () => new Directory(Paths.document, 'photos');
// Only the file name is saved: the folder's full path can change when the app is updated.
export const photoUri = (name) => new File(folder(), name).uri;

export async function pickPhotos() {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.6 });
  if (result.canceled) return [];
  folder().create({ idempotent: true, intermediates: true });
  const names = [];
  for (const asset of result.assets) {
    const ending = /\.(jpe?g|png|heic|webp|gif)$/i.exec(asset.uri)?.[0].toLowerCase() || '.jpg';
    const name = `${newId()}${ending}`;
    await new File(asset.uri).copy(new File(folder(), name));
    names.push(name);
  }
  return names;
}

// Run once at start-up, when there is nothing left to undo.
export function removeUnusedPhotos(used) {
  if (!folder().exists) return;
  for (const file of folder().list()) if (!used.has(file.name)) file.delete();
}
