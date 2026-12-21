import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const AP = Animated.createAnimatedComponent(Pressable);

// Fade + slide (+ optional scale) in on mount
export function FadeIn({ delay = 0, y = 14, scale = 1, style, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 450, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }, { scale: v.interpolate({ inputRange: [0, 1], outputRange: [scale, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}

// Pressable that springs down slightly while pressed
export function Press({ style, ...rest }) {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x) => Animated.spring(v, { toValue: x, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  return <AP {...rest} onPressIn={() => to(0.95)} onPressOut={() => to(1)} style={[style, { transform: [{ scale: v }] }]} />;
}

// Gentle looping pulse (call-to-action)
export function Pulse({ children }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(v, { toValue: 1.035, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(v, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, []);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}

// Bar whose width animates to pct (0-100)
export function AnimBar({ pct, style, children }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: pct, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [pct]);
  return <Animated.View style={[style, { width: v.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }) }]}>{children}</Animated.View>;
}

// 0 -> 1 on mount, used for the donut sweep
export function useProgress(duration = 900) {
  const [p, setP] = useState(0);
  useEffect(() => {
    const v = new Animated.Value(0);
    const id = v.addListener(({ value }) => setP(value));
    Animated.timing(v, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, []);
  return p;
}

// Checkbox whose tick bounces in
export function CheckPop({ done, style }) {
  const v = useRef(new Animated.Value(done ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: done ? 1 : 0, useNativeDriver: true, friction: 4, tension: 160 }).start();
  }, [done]);
  return (
    <View style={[style, done && { backgroundColor: '#1BC5BD', borderColor: '#1BC5BD' }]}>
      <Animated.View style={{ transform: [{ scale: v }] }}><Ionicons name="checkmark" size={12} color="#fff" /></Animated.View>
    </View>
  );
}
