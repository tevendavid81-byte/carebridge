import React, { useEffect, useRef } from 'react';
import { Animated, DynamicColorIOS, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FadeIn, Press } from './anim';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from './store';

const dyn = (light, dark) => (Platform.OS === 'ios' ? DynamicColorIOS({ light, dark }) : light);
export const C = {
  aqua: '#1BC5BD', aquaDark: '#10A69F', navy: '#092E5C', navyMid: '#115394', blue: '#4C84F0', cobalt: '#2D5BD6', red: '#D13426', violet: '#6B4BD6',
  ink: dyn('#131820', '#E8F1F5'), mid: dyn('#5E6877', '#9DB0BD'), light: dyn('#8F99A8', '#6F8594'),
  surface: dyn('#FFFFFF', '#12232F'), bg: dyn('#F3FBFA', '#0A1620'), line: dyn('#E3EEEE', '#223644'),
  aquaSoft: dyn('#E0FAF8', '#123B3F'), redBg: dyn('#FFEBE8', '#3A1D1B'), amber: dyn('#A26B00', '#F0B955'),
  amberBg: dyn('#FFF4DC', '#3A2E12'), blueBg: dyn('#E3F0FF', '#13284A'), violetBg: dyn('#EDE9FF', '#241E45'),
  track: dyn('#EEF6F6', '#1F3340'), glass: dyn('rgba(255,255,255,0.95)', 'rgba(15,28,38,0.93)'), segTrack: dyn('rgba(16,24,32,0.07)', 'rgba(255,255,255,0.1)'),
};

const ICONS = {
  home: 'home-outline', activity: 'pulse', chart: 'bar-chart-outline', 'user-plus': 'person-add-outline',
  bell: 'notifications-outline', shield: 'shield-checkmark-outline', 'arrow-right': 'arrow-forward',
  clock: 'time-outline', heart: 'heart', alert: 'warning-outline', pill: 'medical-outline',
  droplet: 'water-outline', calendar: 'calendar-outline', check: 'checkmark', send: 'send', globe: 'globe-outline', trending: 'trending-up', account: 'person-circle-outline', back: 'chevron-back', camera: 'camera-outline', map: 'map-outline', note: 'document-text-outline', baby: 'happy-outline', person: 'person-outline', box: 'cube-outline', clinic: 'business-outline', one: 'radio-button-on-outline', qr: 'qr-code-outline', image: 'image-outline', more: 'ellipsis-horizontal', phone: 'call',
};
export const Icon = ({ name, size = 18, color = C.ink }) => <Ionicons name={ICONS[name]} size={size} color={color} />;

export function Screen({ children }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 28, gap: 14 }}>
      {React.Children.toArray(children).map((c, i) => <FadeIn key={c.key} delay={Math.min(i, 8) * 70}>{c}</FadeIn>)}
    </ScrollView>
  );
}

export const Card = ({ children, style }) => <View style={[s.card, style]}>{children}</View>;
export const Chip = ({ text }) => <View style={s.chip}><Text style={s.chipText}>{text}</Text></View>;

export function CardHead({ title, chip }) {
  return (
    <View style={s.cardHead}>
      <Text style={s.cardTitle}>{title}</Text>
      {chip ? <Chip text={chip} /> : null}
    </View>
  );
}

export function LangBtn({ overlay }) {
  const { lang, setLang } = useApp();
  return (
    <Press onPress={() => setLang(lang === 'km' ? 'en' : 'km')} style={[s.lang, overlay && { backgroundColor: 'rgba(255,255,255,0.22)' }]}>
      <Icon name="globe" size={14} color={overlay ? '#fff' : C.aquaDark} />
      <Text style={[s.langText, overlay && { color: '#fff' }]}>{lang === 'km' ? 'EN' : 'KM'}</Text>
    </Press>
  );
}

export function Header({ title, chip }) {
  return (
    <View style={s.header}>
      <Text style={s.headerTitle}>{title}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LangBtn />
        {chip ? <Chip text={chip} /> : null}
      </View>
    </View>
  );
}

export function Pills({ items, value, onChange }) {
  return (
    <View style={s.pills}>
      {items.map((i) => (
        <Press key={i.id} onPress={() => onChange(i.id)} style={[s.pill, value === i.id && s.pillOn]}>
          <Text style={[s.pillText, value === i.id && { color: '#fff' }]}>{i.label}</Text>
        </Press>
      ))}
    </View>
  );
}

export const Field = ({ label, children }) => (
  <View style={{ gap: 6 }}>
    <Text style={s.label}>{label}</Text>
    {children}
  </View>
);

export function PrimaryButton({ icon, title, onPress }) {
  return (
    <Press onPress={onPress} style={s.primary}>
      {icon ? <Icon name={icon} size={15} color="#fff" /> : null}
      <Text style={s.primaryText}>{title}</Text>
    </Press>
  );
}

export function Toast() {
  const { toastMsg } = useApp();
  const v = useRef(new Animated.Value(0)).current;
  const last = useRef('');
  if (toastMsg) last.current = toastMsg;
  useEffect(() => {
    Animated.timing(v, { toValue: toastMsg ? 1 : 0, duration: 260, useNativeDriver: true }).start();
  }, [toastMsg]);
  return (
    <Animated.View pointerEvents="none" style={[s.toastWrap, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
      <View style={s.toast}><Text style={s.toastText}>{last.current}</Text></View>
    </Animated.View>
  );
}

export const inputStyle = { backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: C.ink };

export const s = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 20, padding: 16, gap: 12 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.ink, flexShrink: 1 },
  chip: { backgroundColor: C.aquaSoft, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  chipText: { color: C.aquaDark, fontWeight: '700', fontSize: 12 },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.aquaSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 },
  langText: { color: C.aquaDark, fontWeight: '800', fontSize: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: C.ink, flexShrink: 1 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: { backgroundColor: C.surface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 18, borderWidth: 1, borderColor: C.line },
  pillOn: { backgroundColor: C.aqua, borderColor: C.aqua },
  pillText: { fontWeight: '600', color: C.mid, fontSize: 13 },
  label: { fontSize: 13, fontWeight: '600', color: C.mid },
  primary: { flexDirection: 'row', gap: 8, backgroundColor: C.aqua, borderRadius: 14, paddingVertical: 13, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  toastWrap: { position: 'absolute', left: 0, right: 0, bottom: 100, alignItems: 'center' },
  toast: { backgroundColor: '#131820', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, maxWidth: '86%' },
  toastText: { color: '#fff', fontSize: 14, textAlign: 'center' },
});
