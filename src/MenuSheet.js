import { Image, Linking } from 'react-native';
import { tr } from './i18n';
import { photoUri, photosSupported } from './photos';
import { useTheme } from './theme';
import { webLink } from './trips';
import { Button, Sheet, T } from './ui';

export default function MenuSheet({ activity, onClose }) {
  const c = useTheme();
  const link = webLink(activity.menuLink);
  const photos = activity.menuPhotos || [];
  return (
    <Sheet title={`${tr('Menu')} · ${activity.name}`} onClose={onClose}>
      {link && <Button icon="open-outline" title={tr("Open menu link")} onPress={() => Linking.openURL(link)} />}
      {!!activity.menuLink && !link && <T muted selectable>{activity.menuLink}</T>}
      {!!activity.menu && <T selectable>{activity.menu}</T>}
      {photosSupported && photos.map((name) => (
        <Image key={name} source={{ uri: photoUri(name) }} resizeMode="contain" style={{ width: '100%', height: 460, borderRadius: 12, backgroundColor: c.soft }} />
      ))}
      {!photosSupported && photos.length > 0 && <T muted>{tr("Menu photos can only be seen in the Android app.")}</T>}
    </Sheet>
  );
}
