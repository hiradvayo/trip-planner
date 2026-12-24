import { useState } from 'react';
import { useTheme } from '../theme';
import { checkTrip } from '../trips';
import { Card, Icon, Press, T, ui } from '../ui';

export default function Checks({ trip }) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const found = checkTrip(trip);
  if (!found.length) return null;
  return (
    <Card>
      <Press accessibilityLabel="Trip check" aria-expanded={open} onPress={() => setOpen(!open)} style={ui.row}>
        <Icon name="alert-circle" size={20} color="#F59E0B" />
        <T variant="strong" style={ui.grow}>{found.length} {found.length === 1 ? 'thing' : 'things'} to check</T>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
      </Press>
      {open && found.map((text) => <T key={text} muted>• {text}</T>)}
    </Card>
  );
}
