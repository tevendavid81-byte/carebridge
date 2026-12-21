import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { AnimBar, CheckPop, FadeIn, Press, Pulse, useProgress } from './anim';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, LOG_META, SYMPTOMS, DOCTORS } from './store';
import { C, Icon, Screen, Card, CardHead, Chip, Header, LangBtn, Pills, Field, PrimaryButton, inputStyle } from './ui';

/* ---------- Onboarding ---------- */
export function Onboarding() {
  const { t, finishOnboarding } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.surface }}>
      <LinearGradient colors={['#0B3A6B', '#1672B8', '#1BC5BD']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[o.hero, { paddingTop: insets.top + 12 }]}>
        <View style={{ alignSelf: 'flex-end' }}><LangBtn overlay /></View>
        <FadeIn y={0} scale={0.85} style={o.center}>
          <View style={o.ring2}><View style={o.ring1}>
            <View style={[o.bar, { width: 24, height: 88 }]} /><View style={[o.bar, { width: 88, height: 24, position: 'absolute' }]} />
          </View></View>
          <Text style={o.brand}>CAREBRIDGE</Text>
        </FadeIn>
      </LinearGradient>
      <View style={[o.body, { paddingBottom: insets.bottom + 20 }]}>
        <FadeIn delay={350} style={{ gap: 12 }}>
          <View style={o.badge}><Icon name="shield" size={13} color={C.aquaDark} /><Text style={o.badgeText}>{t('onboard.badge')}</Text></View>
          <Text style={o.title}>{t('onboard.title1')}{'\n'}<Text style={{ color: C.aquaDark }}>{t('onboard.title2')}</Text></Text>
          <Text style={o.sub}>{t('onboard.sub')}</Text>
        </FadeIn>
        <FadeIn delay={600} style={{ gap: 10 }}>
          <Pulse><Press onPress={finishOnboarding} style={o.cta}>
            <Text style={o.ctaText}>{t('onboard.cta')}</Text>
            <View style={o.ctaCircle}><Icon name="arrow-right" size={18} color="#fff" /></View>
          </Press></Pulse>
          <Text style={o.foot}>{t('onboard.foot')}</Text>
        </FadeIn>
      </View>
    </View>
  );
}

/* ---------- Home ---------- */
const ACTIVITIES = [
  { key: 'vitals', icon: 'activity', titleKey: 'act.bp.title', metaKey: 'act.bp.meta', hour: 8, minute: 15, color: C.cobalt, bg: C.blueBg },
  { key: 'meds', icon: 'pill', titleKey: 'act.vitd.title', metaKey: 'act.vitd.meta', hour: 7, minute: 45, color: C.amber, bg: C.amberBg },
  { key: 'symptoms', icon: 'alert', titleKey: 'act.symptom.title', metaKey: 'act.symptom.meta', timeKey: 'time.yesterday', color: C.red, bg: C.redBg },
  { key: 'water', icon: 'droplet', titleKey: 'act.water.title', metaKey: 'act.water.meta', hour: 7, minute: 10, color: '#0E9A93', bg: C.aquaSoft },
];
const SEVERITIES = ['sev.mild', 'sev.moderate', 'sev.severe'];
const TAGS = ['tag.symptom', 'tag.vaccine', 'tag.nutrition', 'tag.other'];

function VaxItems({ limit, upcomingOnly }) {
  const { vaccines, t, vaxName, vaxDue, toggleVaccine } = useApp();
  let list = vaccines.map((v, i) => ({ v, i }));
  if (upcomingOnly) { const up = list.filter((e) => !e.v.done); list = up.length ? up : list.slice(-3); }
  if (limit) list = list.slice(0, limit);
  return list.map(({ v, i }) => (
    <Press key={i} onPress={() => toggleVaccine(i)} style={[h.vax, v.done && { backgroundColor: C.aquaSoft }]}>
      <CheckPop done={v.done} style={h.check} />
      <View style={{ flex: 1 }}>
        <Text style={h.vaxAge}>{t(v.ageKey)} • {vaxName(v)}</Text>
        <Text style={h.meta}>{v.done ? t('vax.done') : t('vax.notDone')}</Text>
      </View>
      <Text style={h.due}>{vaxDue(v)}</Text>
    </Press>
  ));
}

function ReportForm({ inputRef }) {
  const { t, sendReport } = useApp();
  const [note, setNote] = useState('');
  const [sev, setSev] = useState(SEVERITIES[0]);
  const [tag, setTag] = useState(TAGS[0]);
  return (
    <View style={h.report}>
      <Text style={s2.bold}>{t('report.title')}</Text>
      <Text style={h.meta}>{t('report.sub')}</Text>
      <TextInput ref={inputRef} value={note} onChangeText={setNote} multiline placeholder={t('report.placeholder')} placeholderTextColor={C.light} style={[inputStyle, { minHeight: 64, textAlignVertical: 'top' }]} />
      <Field label={t('report.severityLabel')}><Pills items={SEVERITIES.map((k) => ({ id: k, label: t(k) }))} value={sev} onChange={setSev} /></Field>
      <Field label={t('report.tagLabel')}><Pills items={TAGS.map((k) => ({ id: k, label: t(k) }))} value={tag} onChange={setTag} /></Field>
      <PrimaryButton icon="send" title={t('report.send')} onPress={() => sendReport({ note, severityKey: sev, tagKey: tag }) && setNote('')} />
    </View>
  );
}

export function Home({ navigation }) {
  const A = useApp();
  const { t, num, L, fmt, vaxName, vaxDue, vaxPercent, pending, bookings, logs, vaccines, homeFilter } = A;
  const reportRef = useRef(null);
  const next = vaccines.find((v) => !v.done);
  const pct = vaxPercent();
  const tiles = [
    { key: 'symptoms', label: t('log.symptoms'), icon: 'alert', color: C.red, bg: C.redBg, value: logs.symptoms },
    { key: 'vitals', label: t('log.vitals'), icon: 'activity', color: C.cobalt, bg: C.blueBg, value: logs.vitals },
    { key: 'meds', label: t('log.meds'), icon: 'pill', color: C.amber, bg: C.amberBg, value: logs.meds },
    { key: 'water', label: t('log.water'), icon: 'droplet', color: '#0E9A93', bg: C.aquaSoft, value: logs.water },
    { key: 'visits', label: t('quick.visits'), icon: 'calendar', color: C.violet, bg: C.violetBg, value: pending, jump: true },
  ];
  const acts = homeFilter === 'all' ? ACTIVITIES : ACTIVITIES.filter((a) => a.key === homeFilter);
  return (
    <Screen>
      <View style={h.top}>
        <View style={h.avatar}><Text style={{ color: '#fff', fontWeight: '800' }}>{L(A.patientInitials)}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={h.greet}>{t('home.greeting', { name: L(A.patientName) })}</Text>
          <Text style={h.meta}>{t('home.healthGood')}{pending ? ` • ${t(pending === 1 ? 'home.pendingOne' : 'home.pendingMany', { count: num(pending) })}` : ''}</Text>
        </View>
        <LangBtn />
        <Press style={h.round} onPress={() => navigation.navigate('Tracker')}><Icon name="shield" size={17} color={C.aquaDark} /></Press>
        <Press style={h.round} onPress={A.notify}><Icon name="bell" size={17} color={C.aquaDark} /></Press>
      </View>

      <LinearGradient colors={[C.navy, C.navyMid]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.banner}>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={h.bannerPill}>{t('home.statusPill')}</Text>
          <Text style={h.bannerTitle}>{t('home.statusTitle')}</Text>
          <Text style={h.bannerMeta}>{t('home.statusMeta', { count: num(bookings.length) })}</Text>
          <Press style={h.bannerCta} onPress={() => navigation.navigate('Tracker')}><Text style={{ color: C.navy, fontWeight: '700', fontSize: 13 }}>{t('home.viewReports')}</Text></Press>
          {next && <Text style={h.bannerVax}>{t('home.nextVaccine', { name: vaxName(next), due: vaxDue(next) })}</Text>}
        </View>
        <Icon name="heart" size={44} color="rgba(255,255,255,0.35)" />
      </LinearGradient>

      <Card>
        <CardHead title={t('vax.trackingTitle')} chip={t('baby.age4m')} />
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={h.baby}><Text style={{ fontSize: 38 }}>👶</Text></View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s2.bold}>{L(A.babyName)}</Text>
            <Text style={h.meta}>{t('baby.sub', { weight: num('5.8') })}</Text>
            <View style={h.track}><AnimBar pct={pct} style={h.fill} /></View>
            <Text style={h.meta}>{t('vax.progress', { percent: num(pct) })}</Text>
          </View>
        </View>
        <View style={h.reminder}>
          <Icon name="alert" size={14} color={C.amber} />
          <Text style={[h.meta, { flex: 1, color: C.amber }]}>{next ? t('vax.reminder', { name: vaxName(next), due: vaxDue(next) }) : t('vax.allDone')}</Text>
        </View>
        <VaxItems limit={3} upcomingOnly />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Press style={h.link} onPress={() => navigation.navigate('Tracker')}><Icon name="calendar" size={13} color={C.aquaDark} /><Text style={h.linkText}>{t('vax.schedule')}</Text></Press>
          <Press style={[h.link, { backgroundColor: C.aqua }]} onPress={() => reportRef.current && reportRef.current.focus()}><Icon name="send" size={13} color="#fff" /><Text style={[h.linkText, { color: '#fff' }]}>{t('vax.report')}</Text></Press>
        </View>
        <ReportForm inputRef={reportRef} />
      </Card>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {tiles.map((x) => (
          <Press key={x.key} style={h.tile} onPress={() => (x.jump ? navigation.navigate('Register') : A.log(x.key))}>
            <View style={[h.tileIcon, { backgroundColor: x.bg }]}><Icon name={x.icon} size={18} color={x.color} /></View>
            <Text style={h.tileLabel} numberOfLines={1}>{x.label}</Text>
            {x.value > 0 && <View style={h.badge}><Text style={h.badgeText}>{num(x.value)}</Text></View>}
          </Press>
        ))}
      </View>

      <Pills value={homeFilter} onChange={A.setHomeFilter} items={[['all', 'filter.all'], ['vitals', 'filter.vitals'], ['meds', 'filter.meds'], ['symptoms', 'filter.symptoms']].map(([id, k]) => ({ id, label: t(k) }))} />
      <Card>
        <CardHead title={t('activity.title')} chip={t('activity.records', { count: num(acts.length) })} />
        {acts.length ? acts.map((a) => (
          <View key={a.key} style={h.actRow}>
            <View style={[h.tileIcon, { backgroundColor: a.bg, width: 36, height: 36 }]}><Icon name={a.icon} size={16} color={a.color} /></View>
            <View style={{ flex: 1 }}><Text style={h.vaxAge}>{t(a.titleKey)}</Text><Text style={h.meta}>{t(a.metaKey)}</Text></View>
            <Text style={h.meta}>{a.timeKey ? t(a.timeKey) : fmt.clock(a.hour, a.minute)}</Text>
          </View>
        )) : <Text style={h.empty}>{t('activity.empty')}</Text>}
      </Card>

      <Press onPress={() => navigation.navigate('Tracker')}>
        <LinearGradient colors={['#08294B', '#0E4D8F', '#137FB8']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={h.featured}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={h.timeChip}><Icon name="clock" size={12} color="#fff" /><Text style={h.timeText}>{fmt.clock(9, 30)}</Text></View>
            <View style={h.timeChip}><Icon name="shield" size={12} color="#fff" /><Text style={h.timeText}>{t('featured.dailyCare')}</Text></View>
          </View>
          <View style={h.featuredCta}><Text style={{ color: C.navy, fontWeight: '700' }}>{t('featured.continue')}</Text><Icon name="arrow-right" size={15} color={C.navy} /></View>
        </LinearGradient>
      </Press>
    </Screen>
  );
}

/* ---------- Tracker ---------- */
function Donut() {
  const { logs } = useApp();
  const keys = Object.keys(LOG_META);
  const total = keys.reduce((n, k) => n + (logs[k] || 0), 0) || 1;
  const R = 42, circ = 2 * Math.PI * R;
  const p = useProgress();
  let offset = 0;
  return (
    <Svg width={150} height={150} viewBox="0 0 100 100">
      <Circle cx="50" cy="50" r={R} fill="none" stroke="rgba(130,145,155,0.22)" strokeWidth={13} />
      {keys.map((k) => {
        const len = ((logs[k] || 0) / total) * circ * p;
        const el = <Circle key={k} cx="50" cy="50" r={R} fill="none" stroke={LOG_META[k].color} strokeWidth={13} strokeDasharray={`${len} ${circ - len}`} strokeDashoffset={-offset} rotation={-90} origin="50, 50" />;
        offset += len;
        return el;
      })}
    </Svg>
  );
}

export function Tracker() {
  const A = useApp();
  const { t, num, logs, reports, totalLogs, timeframe, vaxPercent, L, fmt } = A;
  const sevText = (r) => t(r.severityKey || 'sev.mild');
  return (
    <Screen>
      <Header title={t('tracker.title')} chip={t('tracker.records', { count: num(totalLogs) })} />
      <Pills value={timeframe} onChange={A.setTimeframe} items={['day', 'week', 'month', 'year'].map((id) => ({ id, label: t('tf.' + id) }))} />
      <Card>
        <CardHead title={t('tracker.careActivity')} chip={t('range.' + timeframe)} />
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Donut />
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: C.ink }}>{num(totalLogs)}</Text>
            <Text style={h.meta}>{t('tracker.recordCount')}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Object.keys(LOG_META).map((k) => (
            <View key={k} style={t2.legend}><View style={[t2.dot, { backgroundColor: LOG_META[k].color }]} /><Text style={h.meta}>{t(LOG_META[k].labelKey)} {num(logs[k] || 0)}</Text></View>
          ))}
        </View>
      </Card>
      <Card>
        <CardHead title={t('tracker.dailyProgress')} chip={t('tracker.dailyGoals')} />
        {Object.keys(LOG_META).map((k) => {
          const m = LOG_META[k], v = logs[k] || 0, p = Math.min(100, Math.round((v / m.goal) * 100));
          return (
            <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Text style={[h.meta, { width: 70 }]}>{t(m.labelKey)}</Text>
              <View style={t2.track}>
                {p > 0 ? <AnimBar pct={Math.max(p, 24)} style={[t2.bar, { backgroundColor: m.color }]}><Text style={t2.barText}>{num(v)}/{num(m.goal)}</Text></AnimBar> : <Text style={[h.meta, { paddingLeft: 8 }]}>{num(v)}/{num(m.goal)}</Text>}
              </View>
            </View>
          );
        })}
      </Card>
      <Card>
        <CardHead title={t('vax.scheduleTitle')} chip={`${num(vaxPercent())}%`} />
        <View style={h.track}><AnimBar pct={vaxPercent()} style={h.fill} /></View>
        <VaxItems />
        <Text style={h.meta}>{t('vax.hint')}</Text>
      </Card>
      <Card>
        <CardHead title={t('tracker.reportTitle')} chip={reports.length ? num(reports.length) : t('report.new')} />
        {reports.length ? reports.slice(0, 3).map((r) => (
          <View key={r.id || r.createdAt} style={h.reportItem}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={[h.vaxAge, { flex: 1 }]}>{L(r.babyName || A.babyName)} • {sevText(r)}</Text>
              <Text style={h.meta}>{fmt.dateTime(r.createdAt)}</Text>
            </View>
            <Text style={{ color: C.ink, fontSize: 14 }}>{r.note}</Text>
          </View>
        )) : <Text style={h.empty}>{t('tracker.reportsEmpty')}</Text>}
      </Card>
    </Screen>
  );
}

/* ---------- Doctor ---------- */
export function Doctor() {
  const A = useApp();
  const { t, num, L, fmt, bookings, bookingFilter } = A;
  const list = bookings.filter((b) => (bookingFilter === 'pending' ? b.statusKey === 'pending' : bookingFilter === 'confirmed' ? b.statusKey !== 'pending' : true));
  return (
    <Screen>
      <Header title={t('doctor.title')} chip={t('doctor.today')} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 4 }}><Text style={h.meta}>{t('doctor.totalPatients')}</Text><Text style={d.kpi}>{num(bookings.length)}</Text></Card>
        <Card style={{ flex: 1, gap: 4 }}><Text style={h.meta}>{t('doctor.meanSeverity')}</Text><Text style={d.kpi}>{num(A.meanSeverity.toFixed(1))} / {num(10)}</Text></Card>
      </View>
      <Pills value={bookingFilter} onChange={A.setBookingFilter} items={[['all', 'doctor.filterAll'], ['pending', 'doctor.filterPending'], ['confirmed', 'doctor.filterConfirmed']].map(([id, k]) => ({ id, label: t(k) }))} />
      {list.length ? list.map((b) => {
        const sev = b.severity >= 7 ? [C.redBg, C.red] : b.severity >= 5 ? [C.amberBg, C.amber] : [C.aquaSoft, C.aquaDark];
        const pending = b.statusKey === 'pending';
        return (
          <Card key={b.ref} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={s2.bold}>{L(b.patientName)} <Text style={h.meta}>({t('doctor.age', { age: num(b.age) })})</Text></Text>
                <Text style={h.meta}>{b.ref} • {fmt.slot(b.slot)}</Text>
              </View>
              <View style={[d.sev, { backgroundColor: sev[0] }]}><Text style={{ color: sev[1], fontWeight: '800', fontSize: 12 }}>{num(b.severity)}/{num(10)}</Text></View>
            </View>
            <Text style={h.meta}>{t(b.symptomKey)}{'\n'}{t(b.doctorKey)}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', color: pending ? C.amber : C.aquaDark }}>{t('status.' + b.statusKey)}</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {pending && <Press style={[h.link, { backgroundColor: C.aqua }]} onPress={() => A.call(b)}><Text style={[h.linkText, { color: '#fff' }]}>{t('doctor.call')}</Text></Press>}
                {b.statusKey !== 'completed' && <Press style={h.link} onPress={() => A.complete(b)}><Text style={h.linkText}>{t('doctor.complete')}</Text></Press>}
              </View>
            </View>
          </Card>
        );
      }) : <Text style={h.empty}>{t('doctor.empty')}</Text>}
    </Screen>
  );
}

/* ---------- Register ---------- */
export function Register({ navigation }) {
  const A = useApp();
  const { t, num } = A;
  const [f, setF] = useState({ name: '', age: '30', severity: 5, symptomKey: SYMPTOMS[0], doctorKey: DOCTORS[0], notes: '' });
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const submit = () => {
    if (A.register(f)) { setF((x) => ({ ...x, name: '', notes: '' })); navigation.navigate(A.role === 'staff' ? 'Doctor' : 'Home'); }
  };
  return (
    <Screen>
      <Header title={t('register.title')} chip={t('register.new')} />
      <Card>
        <Field label={t('register.nameLabel')}><TextInput value={f.name} onChangeText={set('name')} placeholder={t('register.namePlaceholder')} placeholderTextColor={C.light} style={inputStyle} /></Field>
        <Field label={t('register.ageLabel')}><TextInput value={f.age} onChangeText={set('age')} keyboardType="number-pad" maxLength={3} style={inputStyle} /></Field>
        <Field label={`${t('register.severityLabel')}: ${num(f.severity)} / ${num(10)}`}>
          <View style={{ flexDirection: 'row', gap: 5 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <Press key={n} onPress={() => set('severity')(n)} style={[d.step, n <= f.severity && { backgroundColor: n >= 7 ? C.red : C.aqua, borderColor: 'transparent' }]}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: n <= f.severity ? '#fff' : C.mid }}>{num(n)}</Text>
              </Press>
            ))}
          </View>
        </Field>
        <Field label={t('register.symptomLabel')}><Pills value={f.symptomKey} onChange={set('symptomKey')} items={SYMPTOMS.map((k) => ({ id: k, label: t(k) }))} /></Field>
        <Field label={t('register.doctorLabel')}><Pills value={f.doctorKey} onChange={set('doctorKey')} items={DOCTORS.map((k) => ({ id: k, label: t(k) }))} /></Field>
        <Field label={t('register.notesLabel')}><TextInput value={f.notes} onChangeText={set('notes')} multiline placeholder={t('register.notesPlaceholder')} placeholderTextColor={C.light} style={[inputStyle, { minHeight: 64, textAlignVertical: 'top' }]} /></Field>
        <PrimaryButton icon="user-plus" title={t('register.submit')} onPress={submit} />
      </Card>
      <Card>
        <CardHead title={t('register.nextTitle')} />
        {[1, 2, 3].map((n) => (
          <View key={n} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <View style={d.num}><Text style={{ color: C.aquaDark, fontWeight: '800' }}>{num(n)}</Text></View>
            <Text style={{ flex: 1, color: C.ink, fontSize: 14 }}>{t('register.next' + n)}</Text>
          </View>
        ))}
      </Card>
    </Screen>
  );
}

/* ---------- Styles ---------- */
const s2 = StyleSheet.create({ bold: { fontSize: 16, fontWeight: '700', color: C.ink } });
const o = StyleSheet.create({
  hero: { flex: 1, paddingHorizontal: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 },
  ring2: { width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  ring1: { width: 144, height: 144, borderRadius: 72, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  bar: { backgroundColor: '#fff', borderRadius: 12 },
  brand: { color: 'rgba(255,255,255,0.75)', letterSpacing: 5, fontWeight: '700' },
  body: { padding: 24, gap: 28 },
  badge: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6, backgroundColor: C.aquaSoft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  badgeText: { color: C.aquaDark, fontWeight: '700', fontSize: 12 },
  title: { fontSize: 32, fontWeight: '800', color: C.ink, lineHeight: 44 },
  sub: { fontSize: 15, color: C.mid, lineHeight: 24 },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.aqua, borderRadius: 40, paddingVertical: 10, paddingLeft: 24, paddingRight: 10 },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  ctaCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  foot: { textAlign: 'center', color: C.light, fontSize: 12 },
});
const h = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.aqua, alignItems: 'center', justifyContent: 'center' },
  greet: { fontSize: 17, fontWeight: '800', color: C.ink },
  meta: { fontSize: 12, color: C.mid, lineHeight: 18 },
  round: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.aquaSoft, alignItems: 'center', justifyContent: 'center' },
  banner: { borderRadius: 22, padding: 18, flexDirection: 'row', alignItems: 'center' },
  bannerPill: { alignSelf: 'flex-start', color: '#fff', backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, fontSize: 12, fontWeight: '700', overflow: 'hidden' },
  bannerTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  bannerMeta: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  bannerCta: { alignSelf: 'flex-start', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, marginTop: 4 },
  bannerVax: { color: '#fff', fontSize: 12, marginTop: 4 },
  baby: { width: 76, height: 76, borderRadius: 22, backgroundColor: C.aquaSoft, alignItems: 'center', justifyContent: 'center' },
  track: { height: 8, borderRadius: 4, backgroundColor: C.track, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: C.aqua },
  reminder: { flexDirection: 'row', gap: 8, backgroundColor: C.amberBg, borderRadius: 12, padding: 10, alignItems: 'flex-start' },
  vax: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.bg, borderRadius: 14, padding: 10 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  vaxAge: { fontSize: 14, fontWeight: '600', color: C.ink },
  due: { fontSize: 12, color: C.mid, fontWeight: '600' },
  link: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: C.aquaSoft, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 14 },
  linkText: { color: C.aquaDark, fontWeight: '700', fontSize: 13 },
  report: { gap: 10, borderTopWidth: 1, borderColor: C.line, paddingTop: 14 },
  tile: { flex: 1, backgroundColor: C.surface, borderRadius: 16, paddingVertical: 12, alignItems: 'center', gap: 6 },
  tileIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 11, fontWeight: '600', color: C.mid },
  badge: { position: 'absolute', top: 6, right: 6, backgroundColor: C.aqua, minWidth: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  actRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  empty: { textAlign: 'center', color: C.mid, paddingVertical: 12 },
  featured: { borderRadius: 22, padding: 16, height: 150, justifyContent: 'space-between' },
  timeChip: { flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  timeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  featuredCta: { flexDirection: 'row', alignSelf: 'flex-start', gap: 8, alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 16 },
  reportItem: { backgroundColor: C.bg, borderRadius: 14, padding: 12, gap: 6 },
});
const t2 = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.bg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  track: { flex: 1, height: 24, borderRadius: 12, backgroundColor: C.track, overflow: 'hidden', justifyContent: 'center' },
  bar: { height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'flex-end', paddingRight: 8 },
  barText: { color: '#fff', fontSize: 11, fontWeight: '800' },
});
const d = StyleSheet.create({
  kpi: { fontSize: 24, fontWeight: '800', color: C.ink },
  sev: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, alignSelf: 'flex-start' },
  step: { flex: 1, height: 34, borderRadius: 10, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.aquaSoft, alignItems: 'center', justifyContent: 'center' },
});
