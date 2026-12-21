import React, { useState } from 'react';
import { View, useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/store';
import { FadeIn } from './src/anim';
import { FloatingTabBar } from './src/tabbar';
import { Splash } from './src/splash';
import { Auth } from './src/auth';
import { C, Icon, Toast } from './src/ui';
import { Onboarding, Home, Tracker, Doctor, Register } from './src/screens';
import { Growth, More, Account } from './src/extra';

const Tab = createBottomTabNavigator();
const light = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: '#F3FBFA', primary: '#1BC5BD' } };
const dark = { ...DarkTheme, colors: { ...DarkTheme.colors, background: '#0A1620', primary: '#1BC5BD' } };

function Tabs() {
  const { t, role, account } = useApp();
  const scheme = useColorScheme();
  const tab = (name, key, icon) => (
    <Tab.Screen name={name} component={{ Home, Tracker, Growth, Doctor, Register, More, Account }[name]}
      options={{ tabBarLabel: t(key), tabBarIcon: ({ color }) => <Icon name={icon} size={21} color={color} /> }} />
  );
  return (
    <NavigationContainer key={role} theme={scheme === 'dark' ? dark : light}>
      <Tab.Navigator tabBar={(p) => <FloatingTabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift', tabBarActiveTintColor: C.aqua, tabBarInactiveTintColor: C.light }}>
        {role !== 'staff' && tab('Home', 'nav.home', 'home')}
        {role !== 'staff' && tab('Tracker', 'nav.tracker', 'activity')}
        {role !== 'staff' && tab('Growth', 'nav.growth', 'trending')}
        {role === 'staff' && tab('Doctor', 'nav.doctor', 'chart')}
        {tab('Register', 'nav.register', 'user-plus')}
        {tab('More', 'nav.more', 'more')}
        {account && tab('Account', 'nav.account', 'account')}
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function Root() {
  const { ready, hasOnboarded, account, guest, role } = useApp();
  const [phase, setPhase] = useState(0); // 0 splash, 1 app mounted while splash fades, 2 splash gone
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style={hasOnboarded && (account || guest) && phase > 0 ? 'auto' : 'light'} />
      {ready && phase > 0 && (
        <FadeIn key={!hasOnboarded ? 'cover' : account || guest ? 'app-' + role : 'auth'} y={0} style={{ flex: 1 }}>{!hasOnboarded ? <Onboarding /> : account || guest ? <Tabs /> : <Auth />}</FadeIn>
      )}
      <Toast />
      {phase < 2 && <Splash onReveal={() => setPhase(1)} onDone={() => setPhase(2)} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}
