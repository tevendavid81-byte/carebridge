import React, { useMemo, useRef, useState } from 'react';
import { Image, Linking, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Calendar from 'expo-calendar';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, translate } from './store';
import { MONTHS } from './i18n';
import { C, Icon, Screen, Card, CardHead, Pills, PrimaryButton, inputStyle } from './ui';
import { Press, Pulse, CheckPop } from './anim';

const BLUE = '#2F63C9';
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function Top({ title, onBack }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Press onPress={onBack} style={k.back}><Icon name="back" size={20} color={C.aquaDark} /></Press>
      <Text style={k.title}>{title}</Text>
    </View>
  );
}

/* ---------- Vaccine card with QR ---------- */
export function VaccineCard({ onBack }) {
  const A = useApp();
  const { tr, card, vaccines, L } = A;
  const done = vaccines.filter((v) => v.done);
  const last = done[done.length - 1];
  const next = vaccines.find((v) => !v.done);
  const payload = JSON.stringify({
    app: 'CareBridge', name: A.babyName.en, dob: card.dob, dose: card.dose, date: card.administered, batch: card.batch,
    vaccines: done.map((v) => translate('en', v.nameKey)), next: next ? `${translate('en', next.nameKey)} ${next.dueDate || ''}`.trim() : '',
    provider: card.provider, emergency: card.emergency, notes: card.notes,
  });
  // [key, icon, km, en, value, editable]
  const fields = [
    ['name', 'person', 'ឈ្មោះពេញ', 'Full Name', L(A.babyName)],
    ['dob', 'calendar', 'ថ្ងៃខែឆ្នាំកំណើត', 'Date of Birth', card.dob, 1],
    ['vac', 'pill', 'វ៉ាក់សាំង / ម៉ាក', 'Vaccine / Brand', last ? A.vaxName(last) : ''],
    ['dose', 'one', 'ដូសទី', 'Dose Number', card.dose, 1],
    ['administered', 'calendar', 'ថ្ងៃចាក់', 'Date Administered', card.administered, 1],
    ['batch', 'box', 'លេខឡូ', 'Batch / Lot Number', card.batch, 1],
    ['provider', 'clinic', 'គ្លីនិក', 'Healthcare Provider', card.provider, 1],
    ['next', 'clock', 'ដូសបន្ទាប់', 'Next Dose Due', next ? A.vaxDue(next) : ''],
    ['emergency', 'phone', 'ទំនាក់ទំនងបន្ទាន់', 'Emergency Contact', card.emergency, 1],
    ['notes', 'heart', 'ចំណាំ / អាឡែស៊ី', 'Notes / Allergies', card.notes, 1],
  ];
  return (
    <Screen>
      <Top title={tr('កាតវ៉ាក់សាំង', 'Vaccine card')} onBack={onBack} />
      <View style={k.cardWrap}>
        <View style={k.head}>
          <View style={k.headRow}>
            <Icon name="shield" size={36} color="#fff" />
            <Text style={k.headTitle}>{tr('កំណត់ត្រាវ៉ាក់សាំង', 'VACCINATION RECORD')}</Text>
          </View>
          <View style={k.sample}><Text style={k.sampleText}>{tr('គំរូ / មិនមែនជាឯកសារពេទ្យផ្លូវការ', 'SAMPLE / NOT AN OFFICIAL MEDICAL RECORD')}</Text></View>
        </View>
        <View style={k.tiles}>
          {fields.map(([key, icon, km, en, value, ed]) => (
            <View key={key} style={k.tile}>
              <View style={k.tileIcon}><Icon name={icon} size={17} color="#fff" /></View>
              <View style={{ flex: 1, paddingHorizontal: 8, paddingVertical: 5 }}>
                <Text style={k.tileLabel} numberOfLines={1}>{tr(km, en)}</Text>
                <TextInput value={value} editable={!!ed} onChangeText={(v) => A.setCard({ [key]: v })} placeholder="[Enter details]" placeholderTextColor={C.light} style={k.tileInput} />
              </View>
            </View>
          ))}
        </View>
        <View style={k.qrBox}><QRCode value={payload} size={150} /></View>
        <Text style={[k.note, { textAlign: 'center', paddingBottom: 14 }]}>{tr('ស្កេនដើម្បីមើលកំណត់ត្រានេះ', 'Scan to view this record')}</Text>
      </View>
    </Screen>
  );
}

/* ---------- QR scanner ---------- */
const ROWS = [['name', 'ឈ្មោះ', 'Name'], ['dob', 'ថ្ងៃកំណើត', 'Date of birth'], ['vaccines', 'វ៉ាក់សាំង', 'Vaccines'], ['next', 'ដូសបន្ទាប់', 'Next dose'], ['dose', 'ដូសទី', 'Dose'], ['date', 'ថ្ងៃចាក់', 'Date given'], ['batch', 'លេខឡូ', 'Batch'], ['provider', 'គ្លីនិក', 'Clinic'], ['emergency', 'បន្ទាន់', 'Emergency'], ['notes', 'ចំណាំ', 'Notes']];

export function Scan({ onBack }) {
  const { tr } = useApp();
  const insets = useSafeAreaInsets();
  const [perm, ask] = useCameraPermissions();
  const [res, setRes] = useState(null);
  const lock = useRef(false);
  const onScan = ({ data }) => {
    if (lock.current) return;
    lock.current = true;
    let obj = null;
    try { const o = JSON.parse(data); if (o && o.app === 'CareBridge') obj = o; } catch (e) {}
    setRes({ obj, raw: String(data) });
  };
  const again = () => { lock.current = false; setRes(null); };
  if (!perm) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (!perm.granted) {
    return (
      <Screen>
        <Top title={tr('ស្កេន QR', 'Scan QR')} onBack={onBack} />
        <Card>
          <Text style={k.note}>{tr('ត្រូវការកាមេរ៉ាដើម្បីស្កេនកូដ QR។', 'Camera access is needed to scan QR codes.')}</Text>
          <PrimaryButton icon="camera" title={tr('អនុញ្ញាតកាមេរ៉ា', 'Allow camera')} onPress={() => ask()} />
        </Card>
      </Screen>
    );
  }
  const rows = res && res.obj ? ROWS.map(([key, km, en]) => [tr(km, en), Array.isArray(res.obj[key]) ? res.obj[key].join(', ') : res.obj[key]]).filter((r) => r[1]) : [];
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={res ? undefined : onScan} />
      <View style={[k.scanTop, { paddingTop: insets.top + 8 }]}>
        <Press onPress={onBack} style={k.back}><Icon name="back" size={20} color={C.aquaDark} /></Press>
        <Text style={k.scanTitle}>{tr('ស្កេនកាត QR', 'Scan QR card')}</Text>
      </View>
      {!res && <View style={k.frameWrap} pointerEvents="none"><Pulse><View style={k.frame} /></Pulse></View>}
      {res && (
        <View style={[k.panel, { paddingBottom: insets.bottom + 12 }]}>
          <Text style={k.panelTitle}>{res.obj ? tr('កំណត់ត្រាវ៉ាក់សាំង', 'Vaccination record') : tr('មិនមែនកាត CareBridge', 'Not a CareBridge card')}</Text>
          {res.obj ? rows.map(([l, v]) => <Text key={l} style={k.row}><Text style={{ color: C.mid }}>{l}: </Text>{String(v)}</Text>) : <Text style={k.note}>{res.raw.slice(0, 120)}</Text>}
          <PrimaryButton icon="qr" title={tr('ស្កេនម្តងទៀត', 'Scan again')} onPress={again} />
        </View>
      )}
    </View>
  );
}

/* ---------- Calendar ---------- */
async function addToPhone(ev, A) {
  try {
    const p = await Calendar.requestCalendarPermissionsAsync();
    if (p.status !== 'granted') { A.toast(A.tr('សូមអនុញ្ញាតប្រតិទិន', 'Allow calendar access')); return; }
    const cal = Platform.OS === 'ios' ? await Calendar.getDefaultCalendarAsync() : (await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT)).find((c) => c.allowsModifications);
    const start = new Date(ev.date + 'T09:00:00');
    await Calendar.createEventAsync(cal.id, { title: ev.title, startDate: start, endDate: new Date(start.getTime() + 3600000), alarms: [{ relativeOffset: -60 }] });
    A.toast(A.tr('បានបន្ថែមទៅប្រតិទិនទូរស័ព្ទ', 'Added to your phone calendar'));
  } catch (e) {
    A.toast(A.tr('មិនអាចបន្ថែមបាន', 'Could not add event'));
  }
}

export function CalendarScreen({ onBack }) {
  const A = useApp();
  const { tr, num, lang, L, t, fmt } = A;
  const now = new Date();
  const [cur, setCur] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [sel, setSel] = useState(iso(now));
  const events = useMemo(() => {
    const ev = [];
    A.vaccines.forEach((v) => { if (!v.done && v.dueDate) ev.push({ date: v.dueDate, title: A.vaxName(v), kind: 'vax' }); });
    A.notes.forEach((n) => { if (n.followUp) ev.push({ date: n.followUp, title: `${tr('តាមដាន', 'Follow-up')}: ${n.text}`, kind: 'follow' }); });
    A.bookings.forEach((b) => {
      const d = new Date(b.slot.type === 'created' ? b.slot.at : Date.now());
      if (b.slot.day === 'tomorrow') d.setDate(d.getDate() + 1);
      ev.push({ date: iso(d), title: `${L(b.patientName)} • ${t(b.symptomKey)}`, kind: 'visit' });
    });
    return ev;
  }, [A.vaccines, A.notes, A.bookings, lang]);
  const y = cur.getFullYear(), m = cur.getMonth();
  const cells = [...Array(cur.getDay()).fill(null), ...Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => i + 1)];
  const dows = lang === 'km' ? ['អា', 'ច', 'អ', 'ពុ', 'ព្រ', 'សុ', 'ស'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const dot = { vax: C.red, follow: C.violet, visit: C.aqua };
  const selEv = events.filter((e) => e.date === sel);
  return (
    <Screen>
      <Top title={tr('ប្រតិទិន', 'Calendar')} onBack={onBack} />
      <Card>
        <View style={k.mrow}>
          <Press onPress={() => setCur(new Date(y, m - 1, 1))} style={k.back}><Icon name="back" size={18} color={C.aquaDark} /></Press>
          <Text style={k.month}>{MONTHS[lang][m]} {num(y)}</Text>
          <Press onPress={() => setCur(new Date(y, m + 1, 1))} style={k.back}><Icon name="arrow-right" size={18} color={C.aquaDark} /></Press>
        </View>
        <View style={k.grid}>
          {dows.map((d, i) => <Text key={'d' + i} style={[k.cell, k.dow]}>{d}</Text>)}
          {cells.map((d, i) => {
            const id = d ? iso(new Date(y, m, d)) : null;
            const kinds = d ? [...new Set(events.filter((e) => e.date === id).map((e) => e.kind))] : [];
            const on = id === sel;
            return (
              <Press key={i} disabled={!d} onPress={() => setSel(id)} style={k.cell}>
                <View style={[k.day, on && { backgroundColor: C.aqua }, !on && id === iso(now) && { borderWidth: 1.5, borderColor: C.aqua }]}>
                  <Text style={{ color: on ? '#fff' : C.ink, fontWeight: '600' }}>{d ? num(d) : ''}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 2, height: 6 }}>{kinds.map((kd) => <View key={kd} style={[k.pip, { backgroundColor: dot[kd] }]} />)}</View>
              </Press>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', gap: 14, flexWrap: 'wrap' }}>
          {[['vax', 'វ៉ាក់សាំង', 'Vaccine'], ['follow', 'តាមដាន', 'Follow-up'], ['visit', 'ណាត់ជួប', 'Visit']].map(([kd, km, en]) => (
            <View key={kd} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={[k.pip, { backgroundColor: dot[kd] }]} /><Text style={k.note}>{tr(km, en)}</Text></View>
          ))}
        </View>
      </Card>
      <Card>
        <CardHead title={fmt.date(sel)} chip={num(selEv.length)} />
        {selEv.length ? selEv.map((e, i) => (
          <View key={i} style={k.ev}>
            <View style={[k.pip, { width: 10, height: 10, backgroundColor: dot[e.kind] }]} />
            <Text style={{ flex: 1, color: C.ink }}>{e.title}</Text>
            <Press onPress={() => addToPhone(e, A)} style={k.mini}><Icon name="calendar" size={13} color={C.aquaDark} /><Text style={k.miniText}>{tr('បន្ថែម', 'Add')}</Text></Press>
          </View>
        )) : <Text style={k.note}>{tr('គ្មានព្រឹត្តិការណ៍', 'No events on this day')}</Text>}
      </Card>
    </Screen>
  );
}

/* ---------- Milestones ---------- */
const MS = [
  ['smile', 'ញញឹមលើកដំបូង', 'First smile', '២ ខែ', '2 months'], ['eyes', 'ភ្នែកមើលតាមវត្ថុ', 'Follows objects with eyes', '២ ខែ', '2 months'],
  ['head', 'លើកក្បាលបាន', 'Holds head up', '៣ ខែ', '3 months'], ['roll', 'ក្រឡាប់ខ្លួន', 'Rolls over', '៤–៦ ខែ', '4–6 months'],
  ['sit', 'អង្គុយដោយខ្លួនឯង', 'Sits without support', '៦ ខែ', '6 months'], ['tooth', 'ធ្មេញដំបូង', 'First tooth', '៦ ខែ', '6 months'],
  ['crawl', 'វារ', 'Crawls', '៩ ខែ', '9 months'], ['word', 'និយាយពាក្យដំបូង', 'First word', '១២ ខែ', '12 months'],
  ['step', 'ដើរជំហានដំបូង', 'First steps', '១២ ខែ', '12 months'],
];

export function Milestones({ onBack }) {
  const A = useApp();
  const { tr, num, milestones } = A;
  const count = MS.filter(([id]) => milestones[id] && milestones[id].done).length;
  const pick = async (id, cam) => {
    const r = cam
      ? (await ImagePicker.requestCameraPermissionsAsync()).granted && (await ImagePicker.launchCameraAsync({ quality: 0.5 }))
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 });
    if (r && !r.canceled) A.setMilestone(id, { photo: r.assets[0].uri });
  };
  return (
    <Screen>
      <Top title={tr('ដំណាក់កាលកូន', 'Milestones')} onBack={onBack} />
      <Card><CardHead title={tr('ដំណាក់កាលដែលសម្រេចបាន', 'Milestones reached')} chip={`${num(count)}/${num(MS.length)}`} /></Card>
      {MS.map(([id, km, en, akm, aen]) => {
        const m = milestones[id] || {};
        return (
          <Card key={id}>
            <Press onPress={() => A.setMilestone(id, { done: !m.done, date: !m.done ? iso(new Date()) : null })} style={k.msRow}>
              <CheckPop done={!!m.done} style={k.check} />
              <View style={{ flex: 1 }}>
                <Text style={k.msTitle}>{tr(km, en)}</Text>
                <Text style={k.note}>{tr(akm, aen)}{m.done && m.date ? ` • ${A.fmt.date(m.date)}` : ''}</Text>
              </View>
            </Press>
            {m.done && (
              <View style={{ gap: 10 }}>
                {m.photo ? <Image source={{ uri: m.photo }} style={k.photo} /> : null}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Press onPress={() => pick(id, true)} style={k.mini}><Icon name="camera" size={14} color={C.aquaDark} /><Text style={k.miniText}>{tr('ថតរូប', 'Camera')}</Text></Press>
                  <Press onPress={() => pick(id, false)} style={k.mini}><Icon name="image" size={14} color={C.aquaDark} /><Text style={k.miniText}>{tr('ជ្រើសរូប', 'Library')}</Text></Press>
                </View>
                <TextInput value={m.note || ''} onChangeText={(v) => A.setMilestone(id, { note: v })} multiline placeholder={tr('សរសេរកំណត់ចំណាំ...', 'Add a note...')} placeholderTextColor={C.light} style={inputStyle} />
              </View>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

/* ---------- Nearby clinics ---------- */
export function Clinics({ onBack }) {
  const { tr } = useApp();
  const open = (q) => Linking.openURL(Platform.OS === 'ios' ? `http://maps.apple.com/?q=${encodeURIComponent(q)}` : `geo:0,0?q=${encodeURIComponent(q)}`);
  return (
    <Screen>
      <Top title={tr('សេវាថែទាំជិតខ្ញុំ', 'Nearby care')} onBack={onBack} />
      <Card>
        <Text style={k.note}>{tr('បើកផែនទីរបស់ទូរស័ព្ទ ដើម្បីរកទីតាំងជិតអ្នក។ ក្នុងផែនទី ចុចទីតាំង ដើម្បីមើលទិសដៅ និងហៅទូរស័ព្ទ។', 'Opens your phone’s Maps to search near you. In Maps, tap a place for Directions and Call.')}</Text>
        <PrimaryButton icon="map" title={tr('គ្លីនិកជិតខ្ញុំ', 'Clinics near me')} onPress={() => open('clinic')} />
        <PrimaryButton icon="map" title={tr('ឱសថស្ថានជិតខ្ញុំ', 'Pharmacies near me')} onPress={() => open('pharmacy')} />
        <PrimaryButton icon="map" title={tr('មន្ទីរពេទ្យជិតខ្ញុំ', 'Hospitals near me')} onPress={() => open('hospital')} />
      </Card>
    </Screen>
  );
}

/* ---------- Notes & follow-ups ---------- */
export function Notes({ onBack }) {
  const A = useApp();
  const { tr, notes, account } = A;
  const staff = account && account.role === 'staff';
  const [patient, setPatient] = useState('');
  const [text, setText] = useState('');
  const [days, setDays] = useState(0);
  const opts = [[0, 'គ្មាន', 'None'], [7, '១ សប្តាហ៍', '1 week'], [14, '២ សប្តាហ៍', '2 weeks'], [30, '១ ខែ', '1 month']];
  const save = () => { if (A.addNote({ patient, text, days })) { setPatient(''); setText(''); setDays(0); } };
  return (
    <Screen>
      <Top title={tr('កំណត់ចំណាំ និងការតាមដាន', 'Notes & follow-ups')} onBack={onBack} />
      {staff && (
        <Card>
          <CardHead title={tr('កំណត់ចំណាំថ្មី', 'New note')} />
          <TextInput value={patient} onChangeText={setPatient} placeholder={tr('ឈ្មោះអ្នកជំងឺ', 'Patient name')} placeholderTextColor={C.light} style={inputStyle} />
          <TextInput value={text} onChangeText={setText} multiline placeholder={tr('កំណត់ចំណាំក្រោយពិនិត្យ...', 'Note after the visit...')} placeholderTextColor={C.light} style={[inputStyle, { minHeight: 70, textAlignVertical: 'top' }]} />
          <Text style={k.note}>{tr('ថ្ងៃតាមដាន (មានការរំលឹក)', 'Follow-up (with reminder)')}</Text>
          <Pills value={days} onChange={setDays} items={opts.map(([id, km, en]) => ({ id, label: tr(km, en) }))} />
          <PrimaryButton icon="check" title={tr('រក្សាទុក', 'Save note')} onPress={save} />
        </Card>
      )}
      {notes.length ? notes.map((n) => (
        <Card key={n.id}>
          <CardHead title={n.patient} chip={n.followUp ? A.fmt.date(n.followUp) : ''} />
          <Text style={{ color: C.ink, fontSize: 15, lineHeight: 22 }}>{n.text}</Text>
          <Text style={k.note}>{n.by ? `${n.by} • ` : ''}{A.fmt.date(iso(new Date(n.createdAt)))}</Text>
        </Card>
      )) : <Text style={k.note}>{tr('មិនទាន់មានកំណត់ចំណាំ', 'No notes yet')}</Text>}
    </Screen>
  );
}

const k = StyleSheet.create({
  back: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.aquaSoft, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: C.ink, flexShrink: 1 },
  note: { fontSize: 12, color: C.mid, lineHeight: 18 },
  cardWrap: { borderRadius: 20, overflow: 'hidden', backgroundColor: C.surface },
  head: { backgroundColor: BLUE, padding: 16, gap: 10 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headTitle: { color: '#fff', fontSize: 21, fontWeight: '800', flex: 1 },
  sample: { backgroundColor: '#fff', borderColor: '#E53935', borderWidth: 2, borderRadius: 10, paddingVertical: 5, alignItems: 'center' },
  sampleText: { color: '#E53935', fontWeight: '800', fontSize: 11 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, padding: 12 },
  tile: { flexBasis: '48.5%', flexDirection: 'row', borderWidth: 1.5, borderColor: BLUE, borderRadius: 10, overflow: 'hidden' },
  tileIcon: { width: 34, backgroundColor: BLUE, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { color: BLUE, fontWeight: '800', fontSize: 10.5 },
  tileInput: { color: C.ink, fontSize: 12.5, padding: 0, marginTop: 2, minHeight: 18 },
  qrBox: { alignSelf: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 14, margin: 12 },
  scanTop: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  scanTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  frameWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250, borderRadius: 28, borderWidth: 3, borderColor: C.aqua },
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, gap: 8, maxHeight: '65%' },
  panelTitle: { fontSize: 18, fontWeight: '800', color: C.ink },
  row: { color: C.ink, fontSize: 14, lineHeight: 20 },
  mrow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  month: { fontSize: 17, fontWeight: '800', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', alignItems: 'center', paddingVertical: 3 },
  dow: { color: C.mid, fontWeight: '700', fontSize: 12, textAlign: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  pip: { width: 6, height: 6, borderRadius: 3 },
  ev: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mini: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.aquaSoft, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  miniText: { color: C.aquaDark, fontWeight: '700', fontSize: 12 },
  msRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  msTitle: { fontSize: 15, fontWeight: '700', color: C.ink },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  photo: { width: '100%', height: 180, borderRadius: 14 },
});
