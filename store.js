import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Appearance, LayoutAnimation } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18N, KHMER_DIGITS, MONTHS } from './i18n';
import { syncReminders } from './notify';

const KEY = 'carebridge.state.v2';

export const LOG_META = {
  symptoms: { labelKey: 'log.symptoms', color: '#1BC5BD', goal: 8 },
  vitals: { labelKey: 'log.vitals', color: '#4C84F0', goal: 6 },
  meds: { labelKey: 'log.meds', color: '#D9A03A', goal: 4 },
  water: { labelKey: 'log.water', color: '#2D5BD6', goal: 8 },
};
export const SYMPTOMS = ['symptom.fever', 'symptom.heart', 'symptom.anxiety', 'symptom.fatigue', 'symptom.headache'];
export const DOCTORS = ['doctor.elina', 'doctor.marcos', 'doctor.priya'];

export function translate(lang, key, vars) {
  let s = (I18N[lang] && I18N[lang][key]) ?? I18N.km[key] ?? key;
  if (vars) Object.keys(vars).forEach((k) => { s = s.split('{' + k + '}').join(String(vars[k])); });
  return s;
}

const defaults = () => ({
  lang: 'km',
  hasOnboarded: false,
  accounts: [],
  session: null,
  guest: false,
  theme: 'auto',
  card: { dob: '2026-08-19', dose: '', administered: '', batch: '', provider: '', emergency: '', notes: '' },
  milestones: {},
  notes: [{ id: 'n1', patient: 'Lina Mai', text: 'Check weight gain and cough. Come back sooner if fever returns.', followUp: '2027-01-05', by: 'Dr. Elena Vance', createdAt: 1797000000000 }],
  patientName: { km: 'ចន សុភា', en: 'Sophea Chan' },
  patientInitials: { km: 'CS', en: 'SC' },
  babyName: { km: 'ម៉ាយ លីន', en: 'Lina Mai' },
  logs: { symptoms: 4, vitals: 3, meds: 3, water: 2 },
  timeframe: 'week',
  homeFilter: 'all',
  bookingFilter: 'all',
  vaccines: [
    { ageKey: 'vax.age.birth', nameKey: 'vax.bcg', dueType: 'done', done: true },
    { ageKey: 'vax.age.1m', nameKey: 'vax.opv1', dueType: 'done', done: true },
    { ageKey: 'vax.age.2m', nameKey: 'vax.penta1', dueType: 'done', done: true },
    { ageKey: 'vax.age.2m', nameKey: 'vax.opv2', dueType: 'done', done: true },
    { ageKey: 'vax.age.3m', nameKey: 'vax.penta2', dueType: 'date', dueDate: '2027-01-20', done: false },
    { ageKey: 'vax.age.4m', nameKey: 'vax.penta3', dueType: 'date', dueDate: '2027-02-18', done: false },
  ],
  reports: [],
  reminders: { vax: false, daily: false },
  growth: [
    { date: '2026-08-19', weight: 3.2, height: 50 },
    { date: '2026-09-19', weight: 4.2, height: 54 },
    { date: '2026-10-19', weight: 5.0, height: 57 },
    { date: '2026-11-19', weight: 5.5, height: 60 },
    { date: '2026-12-15', weight: 5.8, height: 62 },
  ],
  bookings: [
    { ref: 'CBR-84102', patientName: { km: 'ម៉ាយា ប៉ាតេល', en: 'Maya Patel' }, age: 34, doctorKey: 'doctor.elina', slot: { day: 'today', hour: 14, minute: 15 }, symptomKey: 'symptom.fever', severity: 7, statusKey: 'pending' },
    { ref: 'CBR-84109', patientName: { km: 'ដានីយ៉ែល ប្រូកស៍', en: 'Danielle Brooks' }, age: 54, doctorKey: 'doctor.marcos', slot: { day: 'today', hour: 16, minute: 0 }, symptomKey: 'symptom.heart', severity: 8, statusKey: 'confirmed' },
    { ref: 'CBR-84081', patientName: { km: 'ឆ្លូអេ ង្វៀន', en: 'Chloe Nguyen' }, age: 29, doctorKey: 'doctor.priya', slot: { day: 'tomorrow', hour: 9, minute: 0 }, symptomKey: 'symptom.anxiety', severity: 5, statusKey: 'confirmed' },
  ],
});

// Demo-only hash: keeps passwords out of plain text but is NOT secure. Use a real backend for production.
const hash = (s) => { let h = 5381; for (const ch of 'cb$' + s) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0; return String(h); };
const profile = (a) => {
  if (a.role !== 'parent') return {};
  const ini = a.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  return { patientName: { km: a.name, en: a.name }, patientInitials: { km: ini, en: ini } };
};

const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Demo mode: any input is accepted
const demoEmail = (v) => String(v || '').trim().toLowerCase() || 'demo@carebridge.app';
const nameOf = (e) => { const n = e.split('@')[0] || 'Demo'; return n.charAt(0).toUpperCase() + n.slice(1); };

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [state, setState] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => { if (raw) setState((s) => ({ ...s, ...JSON.parse(raw), hasOnboarded: false, guest: false })); })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) {
      const { hasOnboarded, guest, ...rest } = state;
      AsyncStorage.setItem(KEY, JSON.stringify(rest)).catch(() => {});
    }
  }, [state, ready]);

  useEffect(() => {
    try { Appearance.setColorScheme(state.theme === 'auto' ? null : state.theme); } catch (e) {}
  }, [state.theme]);

  const lang = state.lang;
  const t = (k, v) => translate(lang, k, v);
  const tr = (km, en) => (lang === 'km' ? km : en);
  const num = (v) => (lang === 'km' ? String(v).replace(/\d/g, (d) => KHMER_DIGITS[+d]) : String(v));
  const L = (v) => (v && typeof v === 'object' ? v[lang] ?? v.km ?? v.en ?? '' : v ?? '');
  const set = (patch) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
  };
  const toast = (msg) => {
    setToastMsg(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToastMsg(null), 2200);
  };

  const hour12 = (h, m = 0) => `${num(h % 12 || 12)}:${num(String(m).padStart(2, '0'))}`;
  const period = (h) => t(h < 12 ? 'time.morning' : h < 17 ? 'time.afternoon' : 'time.evening');
  const fmt = {
    clock: (h, m = 0) => `${num(String(h).padStart(2, '0'))}:${num(String(m).padStart(2, '0'))}`,
    date: (iso) => {
      const [y, m, d] = String(iso).split('-').map(Number);
      return `${num(d)} ${MONTHS[lang][m - 1]} ${num(y)}`;
    },
    slot: (slot) => {
      if (slot.type === 'created') {
        const d = new Date(slot.at);
        return `${t('time.today')} ${hour12(d.getHours(), d.getMinutes())} ${period(d.getHours())}`;
      }
      return `${t(slot.day === 'tomorrow' ? 'time.tomorrow' : 'time.today')} ${hour12(slot.hour, slot.minute)} ${period(slot.hour)}`;
    },
    dateTime: (ts) => {
      const d = new Date(ts);
      return `${t('time.today')} ${hour12(d.getHours(), d.getMinutes())} ${period(d.getHours())}`;
    },
  };

  const vaxName = (v) => t(v.nameKey);
  const vaxDue = (v) => (v.dueType === 'done' ? t('vax.dueDone') : v.dueType === 'date' ? fmt.date(v.dueDate) : t('vax.unset'));
  const vaxPercent = () => Math.round((state.vaccines.filter((v) => v.done).length / state.vaccines.length) * 100);
  const totalLogs = Object.keys(LOG_META).reduce((n, k) => n + (state.logs[k] || 0), 0);
  const meanSeverity = state.bookings.length ? state.bookings.reduce((n, b) => n + b.severity, 0) / state.bookings.length : 0;
  const pending = state.bookings.filter((b) => b.statusKey === 'pending').length;
  const nextRef = () => {
    let ref;
    do ref = 'CBR-' + Math.floor(10000 + Math.random() * 90000); while (state.bookings.some((b) => b.ref === ref));
    return ref;
  };
  const setStatus = (ref, statusKey) => set((s) => ({ bookings: s.bookings.map((b) => (b.ref === ref ? { ...b, statusKey } : b)) }));
  const bump = (s) => ({ logs: { ...s.logs, symptoms: (s.logs.symptoms || 0) + 1 } });

  const account = state.accounts.find((a) => a.email === state.session);

  const actions = {
    finishOnboarding: () => { set({ hasOnboarded: true }); toast(t('toast.welcome')); },
    setLang: (l) => {
      if (l === lang) return;
      set({ lang: l });
      toast(translate(l, 'toast.langChanged', { lang: translate(l, l === 'km' ? 'lang.khmer' : 'lang.english') }));
    },
    log: (key) => {
      set((s) => ({ logs: { ...s.logs, [key]: (s.logs[key] || 0) + 1 } }));
      toast(t('toast.logged', { label: t(LOG_META[key].labelKey), count: num(1) }));
    },
    toggleVaccine: (i) => {
      const v = state.vaccines[i];
      set((s) => ({ vaccines: s.vaccines.map((x, j) => (j !== i ? x : { ...x, done: !x.done, dueType: x.done ? (x.dueDate ? 'date' : 'unset') : 'done' })) }));
      toast(t(v.done ? 'toast.vaxUndone' : 'toast.vaxDone', { name: vaxName(v) }));
    },
    notify: () => toast(pending ? t('toast.pending', { count: num(pending) }) : t('toast.noNotifications')),
    setHomeFilter: (homeFilter) => set({ homeFilter }),
    setBookingFilter: (bookingFilter) => set({ bookingFilter }),
    setTimeframe: (timeframe) => set({ timeframe }),
    call: (b) => { setStatus(b.ref, 'confirmed'); toast(t('toast.called', { name: L(b.patientName) })); },
    complete: (b) => { setStatus(b.ref, 'completed'); toast(t('toast.completed', { name: L(b.patientName) })); },
    register: ({ name, age, severity, symptomKey, doctorKey }) => {
      const n = name.trim();
      if (!n) { toast(t('toast.needName')); return false; }
      const a = parseInt(age, 10);
      const booking = { ref: nextRef(), patientName: n, age: Number.isFinite(a) ? Math.min(120, Math.max(0, a)) : 30, doctorKey, slot: { type: 'created', at: Date.now() }, symptomKey, severity, statusKey: 'pending' };
      set((s) => ({ bookings: [booking, ...s.bookings], bookingFilter: 'all', ...bump(s) }));
      toast(t('toast.registered', { name: n }));
      return true;
    },
    setTheme: (theme) => set({ theme }),
    setCard: (patch) => set((s) => ({ card: { ...s.card, ...patch } })),
    setMilestone: (id, patch) => set((s) => ({ milestones: { ...s.milestones, [id]: { ...(s.milestones[id] || {}), ...patch } } })),
    addNote: ({ patient, text, days }) => {
      if (!text.trim()) { toast(tr('សូមសរសេរកំណត់ចំណាំ', 'Write a note first')); return false; }
      let followUp = null;
      if (days) { const d = new Date(); d.setDate(d.getDate() + days); followUp = isoOf(d); }
      const note = { id: Date.now().toString(36), patient: patient.trim() || L(state.babyName), text: text.trim(), followUp, by: account ? account.name : '', createdAt: Date.now() };
      const notes = [note, ...state.notes];
      set({ notes });
      syncReminders(state.reminders, state.vaccines, t, notes.filter((n) => n.followUp)).catch(() => {});
      toast(tr('បានរក្សាទុកកំណត់ចំណាំ', 'Note saved'));
      return true;
    },
    signUp: ({ name, email, role, staffId }) => {
      const e = demoEmail(email);
      const acct = { email: e, name: String(name || '').trim() || nameOf(e), role, staffId: String(staffId || '').trim(), pass: '' };
      set((s) => ({ accounts: [...s.accounts.filter((x) => x.email !== e), acct], session: e, ...profile(acct) }));
      toast(t('toast.signedUp'));
      return null;
    },
    login: ({ email }) => {
      const e = demoEmail(email);
      const found = state.accounts.find((x) => x.email === e);
      const acct = found || { email: e, name: nameOf(e), role: 'parent', staffId: '', pass: '' };
      set((s) => ({ accounts: found ? s.accounts : [...s.accounts, acct], session: e, ...profile(acct) }));
      toast(t('toast.loggedIn'));
      return null;
    },
    logout: () => { set({ session: null, guest: false }); toast(t('toast.loggedOut')); },
    skipAuth: () => { set({ guest: true }); toast(t('toast.guest')); },
    exitGuest: () => set({ guest: false }),
    updateName: (name) => {
      const n = name.trim();
      if (!n) { toast(t('err.name')); return; }
      const acct = { ...account, name: n };
      set((s) => ({ accounts: s.accounts.map((x) => (x.email === s.session ? acct : x)), ...profile(acct) }));
      toast(t('toast.nameSaved'));
    },
    addGrowth: ({ weight, height }) => {
      const w = parseFloat(String(weight).replace(',', '.')), h = parseFloat(String(height).replace(',', '.'));
      if (!(w > 0) || !(h > 0)) { toast(t('toast.needValues')); return false; }
      const n = new Date(), p = (x) => String(x).padStart(2, '0');
      const date = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
      set((s) => ({ growth: [...s.growth.filter((e) => e.date !== date), { date, weight: w, height: h }] }));
      toast(t('toast.growthAdded'));
      return true;
    },
    setReminder: async (key, on) => {
      const next = { ...state.reminders, [key]: on };
      set({ reminders: next });
      const ok = await syncReminders(next, state.vaccines, t, state.notes.filter((n) => n.followUp));
      if (!ok) { set({ reminders: { vax: false, daily: false } }); toast(t('toast.noPermission')); }
      else toast(t(on ? 'toast.remindersOn' : 'toast.remindersOff'));
    },
    sendReport: ({ note, severityKey, tagKey }) => {
      if (!note.trim()) { toast(t('toast.needReport')); return false; }
      const report = { id: 'RPT-' + Date.now().toString(36).toUpperCase(), note: note.trim(), severityKey, tagKey, createdAt: Date.now(), babyName: state.babyName };
      set((s) => ({ reports: [report, ...s.reports], ...bump(s) }));
      toast(t('toast.reportSent'));
      return true;
    },
  };

  return (
    <Ctx.Provider value={{ ...state, account, role: account ? account.role : null, ready, toastMsg, toast, tr, t, num, L, fmt, vaxName, vaxDue, vaxPercent, totalLogs, meanSeverity, pending, ...actions }}>
      {children}
    </Ctx.Provider>
  );
}
