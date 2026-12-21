import React, { useState } from 'react';
import { Linking, StyleSheet, Switch, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useApp } from './store';
import { Press } from './anim';
import { VaccineCard, Scan, CalendarScreen, Milestones, Clinics, Notes } from './tools';
import { C, Icon, Screen, Card, CardHead, Chip, Header, Pills, Field, PrimaryButton, inputStyle } from './ui';

export const EMERGENCY_NUMBER = '119'; // change to your local ambulance or clinic number

function LineChart({ values, color }) {
  const { width } = useWindowDimensions();
  const W = width - 64, H = 150, P = 14;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const x = (i) => P + (values.length === 1 ? (W - 2 * P) / 2 : (i * (W - 2 * P)) / (values.length - 1));
  const y = (v) => H - P - ((v - min) / span) * (H - 2 * P);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i)} ${y(v)}`).join(' ');
  return (
    <Svg width={W} height={H}>
      <Path d={d} stroke={color} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {values.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={4.5} fill="#fff" stroke={color} strokeWidth={2.5} />)}
    </Svg>
  );
}

export function Growth() {
  const A = useApp();
  const { t, num, fmt, growth } = A;
  const [metric, setMetric] = useState('weight');
  const [w, setW] = useState('');
  const [h, setH] = useState('');
  const last = growth[growth.length - 1], prev = growth[growth.length - 2];
  const unit = t(metric === 'weight' ? 'growth.kg' : 'growth.cm');
  const delta = last && prev ? last[metric] - prev[metric] : 0;
  const color = metric === 'weight' ? C.aqua : C.cobalt;
  const add = () => { if (A.addGrowth({ weight: w, height: h })) { setW(''); setH(''); } };
  return (
    <Screen>
      <Header title={t('growth.title')} />
      <Pills value={metric} onChange={setMetric} items={['weight', 'height'].map((id) => ({ id, label: t('growth.' + id) }))} />
      <Card>
        <CardHead title={t('growth.latest')} chip={last ? fmt.date(last.date) : ''} />
        {last && (
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <Text style={g.big}>{num(last[metric].toFixed(1))} <Text style={g.unit}>{unit}</Text></Text>
            {prev && <Text style={{ color: delta >= 0 ? C.aquaDark : C.red, fontWeight: '700' }}>{delta >= 0 ? '+' : ''}{num(delta.toFixed(1))} {unit} {t('growth.change')}</Text>}
          </View>
        )}
        {growth.length > 0 && <LineChart values={growth.map((x) => x[metric])} color={color} />}
        <Text style={g.note}>{t('growth.disclaimer')}</Text>
      </Card>
      <Card>
        <CardHead title={t('growth.add')} />
        <Field label={t('growth.weightLabel')}><TextInput value={w} onChangeText={setW} keyboardType="decimal-pad" placeholder="5.8" placeholderTextColor={C.light} style={inputStyle} /></Field>
        <Field label={t('growth.heightLabel')}><TextInput value={h} onChangeText={setH} keyboardType="decimal-pad" placeholder="62" placeholderTextColor={C.light} style={inputStyle} /></Field>
        <PrimaryButton icon="check" title={t('growth.add')} onPress={add} />
      </Card>
      <Card>
        <CardHead title={t('growth.history')} />
        {[...growth].reverse().slice(0, 6).map((e) => (
          <View key={e.date} style={g.row}>
            <Text style={g.note}>{fmt.date(e.date)}</Text>
            <Text style={{ color: C.ink, fontWeight: '600' }}>{num(e.weight.toFixed(1))} {t('growth.kg')} • {num(e.height.toFixed(1))} {t('growth.cm')}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

const TOOLS = [
  ['card', 'shield', 'កាតវ៉ាក់សាំង', 'Vaccine card'], ['scan', 'camera', 'ស្កេន QR', 'Scan QR'], ['calendar', 'calendar', 'ប្រតិទិន', 'Calendar'],
  ['milestones', 'baby', 'ដំណាក់កាលកូន', 'Milestones'], ['clinics', 'map', 'សេវាជិតខ្ញុំ', 'Nearby care'], ['notes', 'note', 'កំណត់ចំណាំ', 'Notes'],
];

function MoreHome({ open }) {
  const A = useApp();
  const { t, num, reminders } = A;
  const tip = 1 + (Math.floor(Date.now() / 86400000) % 4);
  const row = (key, label) => (
    <View style={g.row}>
      <Text style={{ flex: 1, color: C.ink, fontSize: 14 }}>{label}</Text>
      <Switch value={reminders[key]} onValueChange={(on) => A.setReminder(key, on)} trackColor={{ true: C.aqua }} />
    </View>
  );
  return (
    <Screen>
      <Header title={t('more.title')} />
      <Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {TOOLS.map(([id, icon, km, en]) => (
            <Press key={id} onPress={() => open(id)} style={g.tool}>
              <Icon name={icon} size={22} color={C.aquaDark} />
              <Text style={g.toolText}>{A.tr(km, en)}</Text>
            </Press>
          ))}
        </View>
      </Card>
      <Card>
        <CardHead title={A.tr('រូបរាង', 'Appearance')} />
        <Pills value={A.theme} onChange={A.setTheme} items={[['auto', 'ស្វ័យប្រវត្តិ', 'Auto'], ['light', 'ភ្លឺ', 'Light'], ['dark', 'ងងឹត', 'Dark']].map(([id, km, en]) => ({ id, label: A.tr(km, en) }))} />
      </Card>
      {!A.account && (
        <Card>
          <CardHead title={t('more.guestTitle')} />
          <Text style={g.note}>{t('more.guestNote')}</Text>
          <PrimaryButton icon="arrow-right" title={t('more.loginSignup')} onPress={A.exitGuest} />
        </Card>
      )}
      <Card style={{ backgroundColor: C.redBg }}>
        <CardHead title={t('more.emergency')} />
        <Text style={g.note}>{t('more.callHint')}</Text>
        <PrimaryButton icon="phone" title={`${t('more.call')} • ${num(EMERGENCY_NUMBER)}`} onPress={() => Linking.openURL(`tel:${EMERGENCY_NUMBER}`)} />
      </Card>
      <Card>
        <CardHead title={t('more.reminders')} />
        {row('vax', t('more.vaxReminder'))}
        {row('daily', t('more.dailyReminder'))}
      </Card>
      <Card>
        <CardHead title={t('more.tip')} />
        <Text style={{ color: C.ink, fontSize: 15, lineHeight: 23 }}>{t('tip.' + tip)}</Text>
      </Card>
      <Card>
        <CardHead title={t('more.summary')} />
        <Text style={{ color: C.ink, fontSize: 15 }}>{t('more.summaryLine', { count: num(A.totalLogs), percent: num(A.vaxPercent()) })}</Text>
      </Card>
    </Screen>
  );
}

export function Account() {
  const A = useApp();
  const { t, num, account: acct } = A;
  const [name, setName] = useState(acct ? acct.name : '');
  if (!acct) return null;
  const ini = acct.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const staff = acct.role === 'staff';
  return (
    <Screen>
      <Header title={t('account.title')} />
      <Card style={{ alignItems: 'center' }}>
        <View style={g.avatar}><Text style={g.avatarText}>{ini}</Text></View>
        <Text style={g.name}>{acct.name}</Text>
        <Chip text={t('role.' + acct.role)} />
        <Text style={g.note}>{acct.email}{staff && acct.staffId ? ` • ${acct.staffId}` : ''}</Text>
      </Card>
      <Card>
        <CardHead title={t('account.editName')} />
        <TextInput value={name} onChangeText={setName} autoCapitalize="words" style={inputStyle} />
        <PrimaryButton icon="check" title={t('account.save')} onPress={() => A.updateName(name)} />
      </Card>
      <Card>
        <CardHead title={t('account.language')} />
        <Pills value={A.lang} onChange={A.setLang} items={[{ id: 'km', label: t('lang.khmer') }, { id: 'en', label: t('lang.english') }]} />
      </Card>
      <Card>
        <CardHead title={t('more.summary')} />
        <Text style={{ color: C.ink, fontSize: 15 }}>{staff ? `${t('doctor.totalPatients')}: ${num(A.bookings.length)}` : t('more.summaryLine', { count: num(A.totalLogs), percent: num(A.vaxPercent()) })}</Text>
      </Card>
      <PrimaryButton icon="arrow-right" title={t('more.logout')} onPress={A.logout} />
    </Screen>
  );
}

const g = StyleSheet.create({
  tool: { width: '31%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 14, borderRadius: 16, backgroundColor: C.aquaSoft },
  toolText: { fontSize: 11, fontWeight: '700', color: C.ink, textAlign: 'center' },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: C.aqua, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '800' },
  name: { fontSize: 20, fontWeight: '800', color: C.ink },
  big: { fontSize: 34, fontWeight: '800', color: C.ink },
  unit: { fontSize: 16, color: C.mid, fontWeight: '600' },
  note: { fontSize: 12, color: C.mid, lineHeight: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
});

export function More() {
  const [view, setView] = useState(null);
  const back = () => setView(null);
  if (view === 'card') return <VaccineCard onBack={back} />;
  if (view === 'scan') return <Scan onBack={back} />;
  if (view === 'calendar') return <CalendarScreen onBack={back} />;
  if (view === 'milestones') return <Milestones onBack={back} />;
  if (view === 'clinics') return <Clinics onBack={back} />;
  if (view === 'notes') return <Notes onBack={back} />;
  return <MoreHome open={setView} />;
}
