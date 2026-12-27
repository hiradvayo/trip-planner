import { useEffect, useState } from 'react';
import { getLanguage, tr } from './i18n';
import { ActivityIndicator, Linking, View } from 'react-native';
import { useTheme } from './theme';
import { Button, Card, Press, Sheet, T } from './ui';
import { articleUrl, findPlaceInfo } from './wiki';

// Shows the saved description, or looks one up and saves it so it works offline later.
export default function InfoSheet({ activity, destination, onSave, onClose }) {
  const c = useTheme();
  const [info, setInfo] = useState(activity.info || null);
  const [others, setOthers] = useState([]);
  const [status, setStatus] = useState(activity.info ? 'ready' : 'loading');
  const place = activity.place || activity.name;

  async function load(save) {
    setStatus('loading');
    try {
      const found = await findPlaceInfo(place, destination, getLanguage());
      if (!found.length) return setStatus('none');
      if (save) choose(found[0]);
      setOthers(found);
      setStatus('ready');
    } catch (e) {
      setStatus(e.message.includes('429') ? 'busy' : 'offline');
    }
  }
  const choose = (next) => {
    setInfo(next);
    onSave(next);
  };

  useEffect(() => {
    if (!activity.info) load(true);
  }, []);

  const rest = others.filter((o) => o.title !== info?.title);
  return (
    <Sheet title={tr("About this place")} onClose={onClose}>
      {status === 'loading' && <ActivityIndicator color={c.accent} />}
      {status === 'none' && <T muted>{tr("Nothing was found. Try writing the name of the place more exactly.")}</T>}
      {(status === 'offline' || status === 'busy') && (
        <>
          <T muted>{status === 'busy' ? tr('Wikipedia is busy. Try again in a minute.') : tr('Could not reach Wikipedia. Check your connection.')}</T>
          <Button soft title={tr("Try again")} onPress={() => load(!info)} />
        </>
      )}
      {info && (
        <View style={{ gap: 8 }}>
          <T variant="heading">{info.title}</T>
          <T selectable>{info.text}</T>
          <Press onPress={() => Linking.openURL(articleUrl(info))}>
            <T variant="strong" color={c.accent}>{tr("Read more on Wikipedia")}</T>
          </Press>
          <T variant="label" muted>{tr("Text from Wikipedia, CC BY-SA")}</T>
        </View>
      )}
      {info && status === 'ready' && others.length === 0 && <Button soft title={tr("Not the right place?")} onPress={() => load(false)} />}
      {rest.map((o) => (
        <Press key={o.title} accessibilityLabel={tr('Use {title}', { title: o.title })} onPress={() => choose(o)}>
          <Card>
            <T variant="strong">{o.title}</T>
            <T muted numberOfLines={2}>{o.text}</T>
          </Card>
        </Press>
      ))}
    </Sheet>
  );
}
