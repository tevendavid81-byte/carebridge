import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, LayoutAnimation, Platform, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from './store';
import { FadeIn, Press, Pulse } from './anim';
import { C, Icon, LangBtn, Field, PrimaryButton, inputStyle } from './ui';

const ORBS = [
  { size: 220, x: -60, y: 70, c: 'rgba(27,197,189,0.35)', d: 7000 },
  { size: 160, x: 230, y: 190, c: 'rgba(76,132,240,0.35)', d: 9000 },
  { size: 120, x: 20, y: 430, c: 'rgba(255,255,255,0.12)', d: 6000 },
  { size: 260, x: 120, y: 540, c: 'rgba(27,197,189,0.25)', d: 8000 },
  { size: 180, x: 250, y: 680, c: 'rgba(76,132,240,0.28)', d: 10000 },
];

function Orb({ o }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const step = (to) => Animated.timing(v, { toValue: to, duration: o.d, easing: Easing.inOut(Easing.sin), useNativeDriver: true });
    const l = Animated.loop(Animated.sequence([step(1), step(0)]));
    l.start();
    return () => l.stop();
  }, []);
  const m = (a, b) => v.interpolate({ inputRange: [0, 1], outputRange: [a, b] });
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: o.x, top: o.y, width: o.size, height: o.size, borderRadius: o.size / 2, backgroundColor: o.c, transform: [{ translateX: m(0, 40) }, { translateY: m(0, -50) }, { scale: m(1, 1.2) }] }} />;
}

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Heartbeat line with a bright pulse travelling along it
function Ecg() {
  const { width } = useWindowDimensions();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: 3200, easing: Easing.linear, useNativeDriver: false }));
    l.start();
    return () => l.stop();
  }, []);
  const p = width * 0.4;
  const d = `M0 40 H${p} l8 -6 l8 6 H${p + 30} l8 -34 l12 68 l8 -34 H${p + 80} l8 -8 l8 8 H${width}`;
  return (
    <Svg width={width} height={80}>
      <Path d={d} stroke="rgba(255,255,255,0.14)" strokeWidth={2} fill="none" />
      <AnimatedPath d={d} stroke="#7CF3EC" strokeWidth={3} fill="none" strokeLinecap="round" strokeDasharray="150 3000" strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [150, -(width + 200)] })} />
    </Svg>
  );
}

function Seg({ items, value, onChange }) {
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const i = items.findIndex((it) => it.id === value);
  const tw = (w - 8) / items.length;
  useEffect(() => {
    if (w) Animated.spring(x, { toValue: i * tw, useNativeDriver: true, friction: 7, tension: 120 }).start();
  }, [i, w]);
  return (
    <View style={a.seg} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 && <Animated.View style={[a.segOn, { width: tw, transform: [{ translateX: x }] }]} />}
      {items.map((it) => (
        <Press key={it.id} onPress={() => onChange(it.id)} style={[a.segItem, { width: tw }]}>
          <Text numberOfLines={1} style={[a.segText, it.id === value && { color: '#fff' }]}>{it.label}</Text>
        </Press>
      ))}
    </View>
  );
}

export function Auth() {
  const A = useApp();
  const { t } = A;
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('parent');
  const [f, setF] = useState({ name: '', email: '', password: '', staffId: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const shake = useRef(new Animated.Value(0)).current;
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const smooth = (fn) => (v) => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); setError(''); fn(v); };
  const signup = mode === 'signup';

  const submit = () => {
    const err = signup ? A.signUp({ ...f, role }) : A.login(f);
    setError(err || '');
    if (err) Animated.sequence([-10, 10, -6, 6, 0].map((to) => Animated.timing(shake, { toValue: to, duration: 60, useNativeDriver: true }))).start();
  };

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={['#06223F', '#0B4A78', '#0E8C8A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {ORBS.map((o, i) => <Orb key={i} o={o} />)}
      <View style={a.ecg} pointerEvents="none"><Ecg /></View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[a.scroll, { paddingTop: insets.top + 14, paddingBottom: insets.bottom + 24 }]}>
          <View style={{ alignSelf: 'flex-end' }}><LangBtn overlay /></View>
          <FadeIn delay={100} style={a.head}>
            <Pulse><View style={a.logo}><Icon name="heart" size={30} color="#fff" /></View></Pulse>
            <Text style={a.title}>{t('auth.welcome')}</Text>
            <Text style={a.sub}>{t('auth.sub')}</Text>
          </FadeIn>
          <FadeIn delay={300} y={40}>
            <Animated.View style={[a.card, { transform: [{ translateX: shake }] }]}>
              <Seg value={mode} onChange={smooth(setMode)} items={[{ id: 'login', label: t('auth.login') }, { id: 'signup', label: t('auth.signup') }]} />
              {signup && <Seg value={role} onChange={smooth(setRole)} items={[{ id: 'parent', label: t('auth.parent') }, { id: 'staff', label: t('auth.staff') }]} />}
              {signup && <Field label={t('auth.name')}><TextInput value={f.name} onChangeText={set('name')} autoCapitalize="words" style={inputStyle} /></Field>}
              {signup && role === 'staff' && <Field label={t('auth.staffId')}><TextInput value={f.staffId} onChangeText={set('staffId')} autoCapitalize="characters" style={inputStyle} /></Field>}
              <Field label={t('auth.email')}><TextInput value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle} /></Field>
              <Field label={t('auth.password')}>
                <View style={a.pw}>
                  <TextInput value={f.password} onChangeText={set('password')} secureTextEntry={!show} autoCapitalize="none" style={[inputStyle, { flex: 1 }]} />
                  <Press onPress={() => setShow(!show)}><Text style={a.show}>{t(show ? 'auth.hide' : 'auth.show')}</Text></Press>
                </View>
              </Field>
              {error ? <Text style={a.error}>{error}</Text> : null}
              <PrimaryButton icon="arrow-right" title={t(signup ? 'auth.signup' : 'auth.login')} onPress={submit} />
              <Press onPress={() => smooth(setMode)(signup ? 'login' : 'signup')}><Text style={a.switch}>{t(signup ? 'auth.toLogin' : 'auth.toSignup')}</Text></Press>
            </Animated.View>
          </FadeIn>
          <FadeIn delay={500} y={10}>
            <Press onPress={A.skipAuth} style={a.skip}><Text style={a.skipText}>{t('auth.skip')}</Text><Icon name="arrow-right" size={15} color="#fff" /></Press>
          </FadeIn>
          <FadeIn delay={600} y={10}><Text style={a.demo}>{t('auth.demo')}</Text></FadeIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const a = StyleSheet.create({
  ecg: { position: 'absolute', left: 0, right: 0, bottom: 90 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, gap: 18 },
  head: { alignItems: 'center', gap: 8 },
  logo: { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 30, fontWeight: '800' },
  sub: { color: 'rgba(255,255,255,0.85)', fontSize: 15 },
  card: { backgroundColor: C.glass, borderRadius: 28, padding: 18, gap: 12 },
  seg: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: C.segTrack },
  segOn: { position: 'absolute', left: 4, top: 4, bottom: 4, borderRadius: 12, backgroundColor: C.aqua },
  segItem: { height: 40, alignItems: 'center', justifyContent: 'center' },
  segText: { fontWeight: '700', fontSize: 13, color: C.mid },
  pw: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  show: { color: C.aquaDark, fontWeight: '700' },
  error: { color: C.red, fontWeight: '600', fontSize: 13 },
  switch: { textAlign: 'center', color: C.aquaDark, fontWeight: '700', paddingVertical: 4 },
  skip: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.16)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', paddingHorizontal: 18, paddingVertical: 11, borderRadius: 22 },
  skipText: { color: '#fff', fontWeight: '700' },
  demo: { textAlign: 'center', color: 'rgba(255,255,255,0.7)', fontSize: 12 },
});
