import Ionicons from '@expo/vector-icons/Ionicons';
import { isRTL, tr } from './i18n';
import { useEffect, useRef, useState } from 'react';
import { Animated, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './theme';

export const Icon = Ionicons;

export function T({ variant = 'body', muted, color, style, children, ...props }) {
  const c = useTheme();
  // The browser has to be told about Persian: a sentence starting with an English name would run left to right.
  // Android works this out from the layout, and setting textAlign there would flip Persian to the wrong side.
  const web = Platform.OS === 'web' && isRTL();
  const persian = web && /[\u0600-\u06FF]/.test([children].flat().filter((part) => typeof part === 'string').join(''));
  return (
    <Text {...props} dir={persian ? 'rtl' : undefined}
      style={[ui[variant], web && { textAlign: 'right' }, { color: color || (muted ? c.muted : c.text) }, style, isRTL() && ui.joined]}>
      {children}
    </Text>
  );
}

export function Card({ style, ...props }) {
  const c = useTheme();
  return <View {...props} style={[ui.card, { backgroundColor: c.card, borderColor: c.line }, style]} />;
}

export function Press({ style, ...props }) {
  return <Pressable accessibilityRole="button" {...props} style={({ pressed }) => [style, pressed && { opacity: 0.7 }]} />;
}

export function IconButton({ name, label, onPress, color, background, size = 22 }) {
  const c = useTheme();
  return (
    <Press accessibilityLabel={label} onPress={onPress} hitSlop={8} style={[ui.iconButton, background && { backgroundColor: background }]}>
      <Icon name={name} size={size} color={color || c.text} />
    </Press>
  );
}

export function Button({ title, icon, onPress, danger, soft }) {
  const c = useTheme();
  const background = soft || danger ? c.soft : c.accent;
  const color = danger ? c.danger : soft ? c.text : c.onAccent;
  return (
    <Press onPress={onPress} style={[ui.button, { backgroundColor: background }]}>
      {icon && <Icon name={icon} size={19} color={color} />}
      <T variant="strong" color={color}>{title}</T>
    </Press>
  );
}

export function Fab({ label, onPress }) {
  const c = useTheme();
  return (
    <Press accessibilityLabel={label} onPress={onPress} style={[ui.fab, isRTL() ? { left: 20 } : { right: 20 }, { backgroundColor: c.accent }]}>
      <Icon name="add" size={22} color={c.onAccent} />
      <T variant="strong" color={c.onAccent}>{label}</T>
    </Press>
  );
}

export function Input({ label, style, ...props }) {
  const c = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      {label && <T variant="label" muted>{label}</T>}
      <TextInput
        accessibilityLabel={label || props.placeholder}
        placeholderTextColor={c.muted}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        {...props}
        style={[ui.input, props.multiline && { height: 110, paddingTop: 12, textAlignVertical: 'top' }, { color: c.text, backgroundColor: c.soft, borderColor: focus ? c.accent : c.soft }]}
      />
    </View>
  );
}

export function Chips({ options, value, onChange }) {
  const c = useTheme();
  return (
    <View style={ui.wrap}>
      {options.map((option) => {
        const on = option.id === value;
        return (
          <Press key={option.id} aria-selected={on} onPress={() => onChange(option.id)} style={[ui.chip, { backgroundColor: on ? c.accent : c.soft }]}>
            {option.icon && <Icon name={option.icon} size={15} color={on ? c.onAccent : c.muted} />}
            <T variant="label" color={on ? c.onAccent : c.text}>{option.label}</T>
          </Press>
        );
      })}
    </View>
  );
}

export function Progress({ value, color, track }) {
  const c = useTheme();
  return (
    <View style={[ui.track, { backgroundColor: track || c.soft }]}>
      <View style={{ height: '100%', borderRadius: 4, width: `${Math.min(1, Math.max(0, value)) * 100}%`, backgroundColor: color || c.accent }} />
    </View>
  );
}

export function Empty({ icon, title, text, children }) {
  const c = useTheme();
  return (
    <View style={ui.empty}>
      <View style={[ui.emptyIcon, { backgroundColor: c.soft }]}>
        <Icon name={icon} size={34} color={c.accent} />
      </View>
      <T variant="heading">{title}</T>
      <T muted style={{ textAlign: 'center' }}>{text}</T>
      {children}
    </View>
  );
}

// Bottom sheet used by every form.
export function Sheet({ title, onClose, children }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(420));
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 24, stiffness: 260, mass: 0.85 }),
    ]).start();
  }, [backdropOpacity, translateY]);

  const closing = useRef(false);
  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 0, duration: 130, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 700, duration: 130, useNativeDriver: true }),
    ]).start(() => onCloseRef.current());
  };
  const dismissRef = useRef(dismiss);
  dismissRef.current = dismiss;

  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 72 || g.vy > 0.6) dismissRef.current();
        else Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 260 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 260 }).start();
      },
    }),
  );

  return (
    <Modal transparent animationType="none" onRequestClose={dismiss}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[ui.sheetRoot, { paddingTop: insets.top + 12, direction: isRTL() ? 'rtl' : 'ltr' }]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.backdrop, opacity: backdropOpacity }]} />
        <Pressable accessibilityLabel={tr("Dismiss")} style={{ flex: 1 }} onPress={dismiss} />
        <Animated.View style={[ui.sheet, { backgroundColor: c.card, transform: [{ translateY }] }]}>
          <View {...responder.panHandlers} style={ui.sheetDragArea}>
            <View style={[ui.sheetHandle, { backgroundColor: c.border }]} />
            <View style={ui.sheetHead}>
              <T variant="heading">{title}</T>
              <IconButton name="close" label={tr("Close")} onPress={dismiss} background={c.soft} size={18} />
            </View>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingBottom: insets.bottom + 20 }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export const ui = StyleSheet.create({
  joined: { letterSpacing: 0 }, // spacing would pull Persian letters apart
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -0.6 },
  heading: { fontSize: 19, fontWeight: '700', letterSpacing: -0.2 },
  strong: { fontSize: 16, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: '600' },
  page: { padding: 20, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center', paddingBottom: 110 },
  card: { borderRadius: 18, padding: 16, gap: 10, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  input: { borderRadius: 12, borderWidth: 1.5, paddingHorizontal: 14, height: 48, fontSize: 16 },
  button: { flexDirection: 'row', gap: 8, borderRadius: 14, height: 50, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  badge: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 40, paddingHorizontal: 24 },
  emptyIcon: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  fab: {
    position: 'absolute', bottom: 18, height: 52, borderRadius: 26, paddingHorizontal: 20,
    flexDirection: 'row', alignItems: 'center', gap: 6, elevation: 6, boxShadow: '0px 6px 16px rgba(0,0,0,0.25)',
  },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 20, paddingTop: 10, maxHeight: '90%', width: '100%', maxWidth: 640, alignSelf: 'center' },
  sheetDragArea: { gap: 10 },
  sheetHandle: { width: 38, height: 4, borderRadius: 2, alignSelf: 'center' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
});
