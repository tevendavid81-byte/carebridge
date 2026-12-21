import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useApp } from './store';

function Ring({ v }) {
  return (
    <Animated.View style={[sp.ring, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 2.6] }) }] }]} />
  );
}

// Animated launch screen. onReveal: the app can mount behind it. onDone: remove the splash.
export function Splash({ onReveal, onDone }) {
  const { t } = useApp();
  const logo = useRef(new Animated.Value(0)).current;
  const bars = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const rA = useRef(new Animated.Value(0)).current;
  const rB = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const ripple = (v) => Animated.loop(Animated.timing(v, { toValue: 1, duration: 2000, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    const a = ripple(rA);
    const b = Animated.sequence([Animated.delay(1000), ripple(rB)]);
    a.start();
    b.start();
    const seq = Animated.sequence([
      Animated.spring(logo, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true }),
      Animated.timing(bars, { toValue: 1, duration: 450, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.delay(900),
    ]);
    let fade;
    seq.start(({ finished }) => {
      if (!finished) return;
      onReveal();
      fade = Animated.timing(out, { toValue: 0, duration: 450, useNativeDriver: true });
      fade.start(({ finished: f }) => f && onDone());
    });
    return () => { a.stop(); b.stop(); seq.stop(); fade && fade.stop(); };
  }, []);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: out }]}>
      <LinearGradient colors={['#0B3A6B', '#1672B8', '#1BC5BD']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={sp.fill}>
        <View style={sp.center}>
          <Ring v={rA} />
          <Ring v={rB} />
          <Animated.View style={[sp.logo, { opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] }]}>
            <Animated.View style={[sp.bar, { width: 22, height: 74, transform: [{ scaleY: bars }] }]} />
            <Animated.View style={[sp.bar, { width: 74, height: 22, position: 'absolute', transform: [{ scaleX: bars }] }]} />
          </Animated.View>
        </View>
        <Animated.View style={{ alignItems: 'center', gap: 8, opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
          <Text style={sp.brand}>CAREBRIDGE</Text>
          <Text style={sp.tag}>{t('onboard.badge')}</Text>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const sp = StyleSheet.create({
  fill: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 56 },
  center: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 140, height: 140, borderRadius: 70, borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)' },
  logo: { width: 140, height: 140, borderRadius: 70, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center' },
  bar: { backgroundColor: '#fff', borderRadius: 12 },
  brand: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: 8 },
  tag: { color: 'rgba(255,255,255,0.85)', fontSize: 14 },
});
