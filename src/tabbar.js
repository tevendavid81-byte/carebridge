import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from './anim';
import { C } from './ui';

// Floating pill tab bar with a highlight that slides to the active tab
export function FloatingTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const tw = (w - 14) / state.routes.length;

  useEffect(() => {
    if (w) Animated.spring(x, { toValue: state.index * tw, useNativeDriver: true, friction: 7, tension: 120 }).start();
  }, [state.index, w]);

  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10), backgroundColor: C.bg }}>
      <View style={tb.pill} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && <Animated.View style={[tb.active, { width: tw, transform: [{ translateX: x }] }]} />}
        {state.routes.map((route, i) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const color = focused ? C.aquaDark : C.light;
          const press = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Press key={route.key} onPress={press} style={[tb.item, { width: tw }]}>
              {options.tabBarIcon && options.tabBarIcon({ color, focused, size: 21 })}
              <Text numberOfLines={1} style={[tb.label, { color }]}>{options.tabBarLabel}</Text>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

const tb = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', padding: 6, height: 68, borderRadius: 34, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, shadowColor: C.aqua, shadowOpacity: 0.25, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  active: { position: 'absolute', left: 6, top: 6, bottom: 6, borderRadius: 28, backgroundColor: C.aquaSoft, borderWidth: 1, borderColor: 'rgba(27,197,189,0.55)' },
  item: { height: 54, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 10, fontWeight: '700' },
});
