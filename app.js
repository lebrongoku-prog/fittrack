// ═══════════════════════════════════════════════
// ANZEIGE 115 % (v585; v581 110 %, v582 120 %)
// ═══════════════════════════════════════════════
// Die ganze App wird ueber die Viewport-Angabe in index.html um 15 % vergroessert
// (`initial-scale=1.15`, BEWUSST ohne `width=device-width`: nur so rechnet der Browser die
// Seitenbreite als Geraetebreite / 1.15, auf dem iPhone 375 → ~326 CSS-Pixel, und alles passt
// ohne seitliches Schieben). SICHERUNG: Uebernimmt ein Browser die Vergroesserung, aber NICHT
// die schmalere Breite, waere der sichtbare Ausschnitt schmaler als die Seite und man muesste
// seitlich schieben. Dann zurueck auf 100 % — lieber normal gross als abgeschnitten.
(function anzeigeGroesseSichern() {
  const pruefen = () => {
    const vv = window.visualViewport;
    const meta = document.querySelector('meta[name="viewport"]');
    if (!vv || !meta || meta.dataset.zurueck) return;
    if (vv.width < document.documentElement.clientWidth - 2) {
      meta.dataset.zurueck = '1';
      meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pruefen);
  else pruefen();
})();

// ═══════════════════════════════════════════════
// ZEITKONSTANTEN
// ═══════════════════════════════════════════════

// Fuer Rechnungen mit Kalendertagen ueber einen Sommerzeitwechsel hinweg NICHT blind teilen,
// sondern runden (`Math.round(diff / TAG_MS)`) — ein solcher Tag hat 23 bzw. 25 Stunden.
const TAG_MS = 24 * 3600 * 1000;
const WOCHE_MS = 7 * TAG_MS;
// Letzte Millisekunde der Woche ab Montag `mo` (lokale Mitternacht). In Kalendertagen, nicht `+ WOCHE_MS`:
// Die Woche der Sommerzeit-Umstellung hat 167 Stunden — der Lauf vom Montag danach zaehlte sonst doppelt.
function _wochenEndeMs(mo) { const d = new Date(mo); d.setDate(d.getDate() + 7); return d.getTime() - 1; }

// ═══════════════════════════════════════════════
// DATA LAYER
// ═══════════════════════════════════════════════

const DEFAULT_EXERCISES = [
  // Push
  { id:'bench_press',     name:'Bankdrücken',           muscle:'chest',     category:'push', isCustom:false },
  { id:'incline_bench',   name:'Schrägbankdrücken',     muscle:'chest',     category:'push', isCustom:false },
  { id:'chest_fly',       name:'Butterfly / Chest Fly', muscle:'chest',     category:'push', isCustom:false },
  { id:'cable_fly',       name:'Kabelzug Butterfly',    muscle:'chest',     category:'push', isCustom:false },
  { id:'shoulder_press',  name:'Schulterdrücken',       muscle:'shoulders', category:'push', isCustom:false },
  { id:'lateral_raise',   name:'Seitheben',             muscle:'shoulders', category:'push', isCustom:false },
  { id:'front_raise',     name:'Frontheben',            muscle:'shoulders', category:'push', isCustom:false },
  { id:'tricep_pushdown', name:'Trizeps Pushdown',      muscle:'triceps',   category:'push', isCustom:false },
  { id:'tricep_overhead', name:'Trizeps Overhead',      muscle:'triceps',   category:'push', isCustom:false },
  { id:'dips',            name:'Dips',                  muscle:'triceps',   category:'push', isCustom:false },
  // Pull
  { id:'deadlift',        name:'Kreuzheben',            muscle:'back',      category:'pull', isCustom:false },
  { id:'pullup',          name:'Klimmzüge',             muscle:'back',      category:'pull', isCustom:false },
  { id:'lat_pulldown',    name:'Latzug',                muscle:'back',      category:'pull', isCustom:false },
  { id:'cable_row',       name:'Kabelzug Rudern',       muscle:'back',      category:'pull', isCustom:false },
  { id:'barbell_row',     name:'Langhantel Rudern',     muscle:'back',      category:'pull', isCustom:false },
  { id:'face_pull',       name:'Face Pull',             muscle:'back',      category:'pull', isCustom:false },
  { id:'shrug',           name:'Schulterziehen',        muscle:'shoulders', category:'pull', isCustom:false },
  { id:'bicep_curl',      name:'Bizeps Curls',          muscle:'biceps',    category:'pull', isCustom:false },
  { id:'hammer_curl',     name:'Hammer Curls',          muscle:'biceps',    category:'pull', isCustom:false },
  { id:'chin_up',         name:'Chin-ups',              muscle:'biceps',    category:'pull', isCustom:false },
  // Legs
  { id:'squat',           name:'Kniebeuge',             muscle:'legs',      category:'legs', isCustom:false },
  { id:'leg_press',       name:'Beinpresse',            muscle:'legs',      category:'legs', isCustom:false },
  { id:'rdl',             name:'Romanian Deadlift',     muscle:'legs',      category:'legs', isCustom:false },
  { id:'leg_curl',        name:'Beinbeuger',            muscle:'legs',      category:'legs', isCustom:false },
  { id:'leg_extension',   name:'Beinstrecker',          muscle:'legs',      category:'legs', isCustom:false },
  { id:'calf_raise',      name:'Wadenheben',            muscle:'legs',      category:'legs', isCustom:false },
  { id:'lunges',          name:'Ausfallschritte',       muscle:'legs',      category:'legs', isCustom:false },
  { id:'hip_thrust',      name:'Hip Thrust',            muscle:'legs',      category:'legs', isCustom:false },
  { id:'goblet_squat',    name:'Goblet Squat',          muscle:'legs',      category:'legs', isCustom:false },
];

const DEFAULT_PLAN = [
  { id:'push', name:'Push', color:'#ff8c00', exercises:[
    { exId:'bench_press',     targetSets:3, targetReps:8 },
    { exId:'shoulder_press',  targetSets:3, targetReps:8 },
    { exId:'lateral_raise',   targetSets:3, targetReps:12 },
    { exId:'tricep_pushdown', targetSets:3, targetReps:12 },
  ]},
  { id:'pull', name:'Pull', color:'#28a745', exercises:[
    { exId:'lat_pulldown',    targetSets:3, targetReps:8 },
    { exId:'cable_row',       targetSets:3, targetReps:8 },
    { exId:'face_pull',       targetSets:3, targetReps:15 },
    { exId:'bicep_curl',      targetSets:3, targetReps:12 },
  ]},
  { id:'legs', name:'Legs', color:'#7b2fff', exercises:[
    { exId:'squat',           targetSets:3, targetReps:8 },
    { exId:'leg_press',       targetSets:3, targetReps:10 },
    { exId:'rdl',             targetSets:3, targetReps:10 },
    { exId:'leg_curl',        targetSets:3, targetReps:12 },
  ]},
];

const DEFAULT_PROGRAM = {
  name: 'Mein Gymplan',
  weeksTotal: 12,
  startDate: null,   // ms timestamp; set on first save
  endDate: null,     // ms timestamp; recomputed from start + weeksTotal if missing
};

function _dateToMs(str) { return str ? new Date(str).getTime() : null; }
// Letzter Tag eines Plans ueber `wochen` Wochen: erster und letzter Tag zaehlen mit, zwoelf Wochen
// ab Montag enden also am Sonntag (vorher am Montag danach — der Kalender zeigte dann 13 Wochen).
function _planEnde(startMs, wochen) {
  const d = new Date(startMs); d.setDate(d.getDate() + wochen * 7 - 1);
  return d.getTime();
}
function _weeksBetween(startMs, endMs) {
  if (!startMs || !endMs) return 0;
  return Math.max(1, Math.round((endMs - startMs) / WOCHE_MS));
}

// Mo, Di, Mi, Do, Fr, Sa, So
const DEFAULT_WEEKPLAN = [
  { dayKey:'mon', label:'Mo', planDayId:'push' },
  { dayKey:'tue', label:'Di', planDayId:'pull' },
  { dayKey:'wed', label:'Mi', planDayId:'legs' },
  { dayKey:'thu', label:'Do', planDayId:null   },
  { dayKey:'fri', label:'Fr', planDayId:'push' },
  { dayKey:'sat', label:'Sa', planDayId:'pull' },
  { dayKey:'sun', label:'So', planDayId:null   },
];

// Muscle metadata (icons + colors for Verlauf and PR cards)
const MUSCLE_META = {
  chest:     { name:'Brust',     color:'#0066ff', bg:'#e8f0ff', icon:'chest' },
  back:      { name:'Rücken',    color:'#4F46E5', bg:'#E0E7FF', icon:'back' },
  biceps:    { name:'Bizeps',    color:'#ef4444', bg:'#fee2e2', icon:'biceps' },
  triceps:   { name:'Trizeps',   color:'#ff8c00', bg:'#fff3e0', icon:'triceps' },
  shoulders: { name:'Schultern', color:'#06b6d4', bg:'#cffafe', icon:'shoulders' },
  legs:      { name:'Beine',     color:'#8b6b3d', bg:'#f3e8d8', icon:'leg' },
  core:      { name:'Bauch',     color:'#7b2fff', bg:'#f3ecff', icon:'core' },
};
const MUSCLE_ORDER = ['chest','back','shoulders','biceps','triceps','core','legs'];

// Map old 'arms' / unknown exercises to specific muscle (by id keyword fallback)
function inferMuscleFromName(name) {
  const n = (name||'').toLowerCase();
  if (/tricep|triz|pushdown|dip|skullcrusher/i.test(n)) return 'triceps';
  if (/bicep|curl|chin|biz/i.test(n)) return 'biceps';
  return 'triceps';
}

// Color for a workout exercise card – based on its muscle group
function colorForExercise(workoutEx) {
  const ex = getEx(workoutEx.exId || workoutEx.id);
  const muscleKey = ex ? ex.muscle : 'chest';
  return { c: muscleColor(muscleKey), bg: muscleBg(muscleKey) };
}

// Migration helpers
const ARMS_TO_NEW = {
  'tricep_pushdown':'triceps','tricep_overhead':'triceps','dips':'triceps',
  'bicep_curl':'biceps','hammer_curl':'biceps','chin_up':'biceps',
};
function migrateExerciseMuscle(ex) {
  if (ex.muscle === 'arms') {
    ex.muscle = ARMS_TO_NEW[ex.id] || inferMuscleFromName(ex.name);
  }
  return ex;
}

// ═══════════════════════════════════════════════
// MULTI-PLAN DATA MODEL
// ═══════════════════════════════════════════════
// ft_plans = Liste aller Gympläne (jeder mit eigenen trainingDays + weekPlan).
// editingPlanId = ID des Plans der gerade bearbeitet wird (Plan-Detail-View).
//                 null = bearbeite den aktuell aktiven Plan (per Datum).
// Migration: Beim ersten App-Start mit Multi-Plan-Code wird ft_program + ft_plan2 +
// ft_weekplan automatisch in einen einzigen ersten Plan überführt.

let editingPlanId = null;

function _resolveEditPlan() {
  const plans = DB.getPlans();
  if (editingPlanId) return plans.find(p => p.id === editingPlanId);
  return _findActivePlanIn(plans);
}
// ZEITRAUM EINES PLANS IN KALENDERTAGEN (18.09.2026). Vorher wurde in Millisekunden gegen
// `Date.now()` verglichen — und die beiden Plan-Arten speichern ihre Daten verschieden: Der
// Gymplan UTC-Mitternacht (`_dateToMs`, in Mitteleuropa 02:00 des Tags), der Laufplan lokale
// Mitternacht. Folge: Am LETZTEN Plantag galt ein Gymplan ab 02:00 und ein Laufplan ab 00:00
// schon als beendet (Chip „Beendet", kein laufender Plan in Uebersicht und Training), und der
// Kalender zaehlte den ERSTEN Tag eines Gymplans nicht mit (00:00 lag vor 02:00).
// `_calLokalTag` bildet beide Speicherformen auf denselben lokalen Tag ab; erster und letzter
// Tag gehoeren jetzt zum Plan. Die SPEICHERFORMATE sind unveraendert (Drive-Sicherung, Altdaten).
function _planHatBegonnen(p, heute) { return !!p.startDate && _calLokalTag(p.startDate) <= heute; }
function _planIstVorbei(p, heute)   { return !!p.endDate && _calLokalTag(p.endDate) < heute; }
function _planEndetAm(p, heute)     { return !!p.endDate && _calLokalTag(p.endDate).getTime() === heute.getTime(); }
// Laufende Plaene einer Liste. Beginnt am letzten Tag eines Plans schon der naechste, gehoert der
// Tag dem NEUEN — so war es auch vor der Umstellung, als der alte um 02:00 bzw. 00:00 endete.
function _laufenderPlanIn(liste, mitEnde) {
  const heute = _calLokalTag(Date.now());
  const laufend = liste.filter(p => !p.archived && (!mitEnde || p.endDate)
                                  && _planHatBegonnen(p, heute) && !_planIstVorbei(p, heute));
  return laufend.find(p => !_planEndetAm(p, heute)) || laufend[0] || null;
}
// Ein Gymplan braucht ein Ende (wie vorher: `now <= undefined` war nie wahr).
function _findActivePlanIn(plans) {
  return _laufenderPlanIn(plans, true);
}
// Aktiver Plan inkl. aufgelöster Tage. trainingDays wird live aus dem globalen
// Tag-Store (ft_trainingdays) über plan.dayIds resolved — Referenz-Modell.
// Rückgabe ist eine flache Kopie (read-only Nutzung; Schreiben läuft über editingPlanId/DB.savePlan).
function getActivePlan() {
  const p = _findActivePlanIn(DB.getPlans());
  if (!p) return null;
  return Object.assign({}, p, { trainingDays: resolvePlanDays(p) });
}

// ── Tag-Modell v2: Tage sind geteilte Einheiten (wie Übungen). Ein Plan REFERENZIERT
// Tage über plan.dayIds; der Tag selbst liegt im globalen Store ft_trainingdays.
// Archivierte Pläne sind EINGEFROREN: ihre Tage liegen als Snapshot in plan.archivedDays
// und sind von späteren Bibliotheks-Änderungen unberührt.
// resolvePlanDays liefert für jeden Plan das passende Tag-Array (read).
function resolvePlanDays(plan) {
  if (!plan) return [];
  if (plan.archived && Array.isArray(plan.archivedDays)) return plan.archivedDays;
  if (Array.isArray(plan.dayIds)) {
    const lib = DB.getTrainingDays();
    const byId = {};
    lib.forEach(d => { byId[d.id] = d; });
    return plan.dayIds.map(id => byId[id]).filter(Boolean);
  }
  // Back-Compat: alte Plan-Form mit eingebetteten trainingDays (vor Tag-Modell-v2 /
  // frisch aus der Cloud gezogen, bevor migrateDayModelV2 lief).
  if (Array.isArray(plan.trainingDays)) return plan.trainingDays;
  return [];
}

// Einmalige Bereinigung nach dem Entfernen des Cardio-Konzepts: Cardio-Übungen lagen
// unsichtbar in den Daten (die App legte beim ersten Start vier Lauf-Einträge an). Ohne
// diese Migration tauchten sie nach dem Umbau als gewöhnliche Übungen im Katalog auf —
// ohne Muskelgruppe und ohne Sätze. Entfernt werden: die Übungen selbst, ihre Verweise in
// Trainingstagen und ihre Einträge in gespeicherten Einheiten. Eine Kopie der entfernten
// Daten bleibt unter ft_cardio_removed liegen, falls doch etwas gebraucht wird.
function migrateRemoveCardio() {
  if (localStorage.getItem('ft_cardio_purged') === '1') return;
  const istCardio = (e) => e && e.type === 'cardio';

  const exs = DB.getExercises();
  const cardioIds = new Set(exs.filter(istCardio).map(e => e.id));
  const gesichert = { exercises: exs.filter(istCardio), workoutEntries: [] };

  if (cardioIds.size) {
    DB.saveExercises(exs.filter(e => !istCardio(e)));

    const days = DB.getTrainingDays();
    let tageGeaendert = false;
    days.forEach(d => {
      const vorher = (d.exercises || []).length;
      d.exercises = (d.exercises || []).filter(pe => !cardioIds.has(pe.exId));
      if (d.exercises.length !== vorher) tageGeaendert = true;
    });
    if (tageGeaendert) DB.saveTrainingDays(days);

    const ws = DB.getWorkouts();
    let einheitenGeaendert = false;
    ws.forEach(w => {
      const behalten = (w.exercises || []).filter(we => {
        const raus = we.type === 'cardio' || cardioIds.has(we.exId || we.id);
        if (raus) gesichert.workoutEntries.push({ workoutId: w.id, eintrag: we });
        return !raus;
      });
      if (behalten.length !== (w.exercises || []).length) { w.exercises = behalten; einheitenGeaendert = true; }
    });
    // Einheiten, die nur aus Cardio bestanden, verschwinden mit
    const wsBehalten = ws.filter(w => (w.exercises || []).length > 0);
    if (einheitenGeaendert || wsBehalten.length !== ws.length) DB.saveWorkouts(wsBehalten);

    try { localStorage.setItem('ft_cardio_removed', JSON.stringify(gesichert)); } catch {}
  }

  // Nicht mehr benötigte Schlüssel des alten Konzepts
  ['ft_cardio_seeded', 'ft_ex_mode', 'ft_stats_vol_mode', 'ft_stats_muscle_mode', 'ft_stats_pr_mode']
    .forEach(k => localStorage.removeItem(k));
  localStorage.setItem('ft_cardio_purged', '1');
}

function migrateToMultiPlan() {
  if (localStorage.getItem('ft_plans')) return; // schon migriert
  const oldProgramRaw = localStorage.getItem('ft_program');
  const oldPlanRaw = localStorage.getItem('ft_plan2');
  const oldWeekplanRaw = localStorage.getItem('ft_weekplan');
  // Frische Installation → leere Liste
  if (!oldProgramRaw && !oldPlanRaw && !oldWeekplanRaw) {
    localStorage.setItem('ft_plans', JSON.stringify([]));
    return;
  }
  let prog = { ...DEFAULT_PROGRAM };
  try { if (oldProgramRaw) prog = JSON.parse(oldProgramRaw); } catch {}
  let trainingDays = [];
  try { if (oldPlanRaw) trainingDays = JSON.parse(oldPlanRaw); } catch {}
  let weekPlan = JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
  try { if (oldWeekplanRaw) weekPlan = JSON.parse(oldWeekplanRaw); } catch {}
  const startDate = prog.startDate || Date.now();
  const weeksTotal = prog.weeksTotal || 12;
  const endDate = prog.endDate || (startDate + weeksTotal * WOCHE_MS);
  const plan = {
    id: 'plan_' + Date.now(),
    name: prog.name || 'Mein Gymplan',
    weeksTotal, startDate, endDate,
    trainingDays, weekPlan,
    archived: false,
    createdAt: Date.now(),
  };
  localStorage.setItem('ft_plans', JSON.stringify([plan]));
  // ft_program/ft_plan2/ft_weekplan bleiben als Notfall-Backup erhalten
}

// Liest einen JSON-Wert aus dem localStorage; fehlt der Schluessel, gilt `leer`.
function _speicherLesen(key, leer) {
  const s = localStorage.getItem(key);
  return s ? JSON.parse(s) : leer;
}
// Schreibt einen Wert und stoesst die Drive-Sicherung an.
function _speicherSchreiben(key, wert) {
  localStorage.setItem(key, JSON.stringify(wert));
  markLocalChange();
  _entwurfPruefen();   // Leiste „Speichern / Änderungen verwerfen" (v463)
}

const DB = {
  getExercises() {
    let list = _speicherLesen('ft_exercises', null) || DEFAULT_EXERCISES.map(e => ({...e}));
    let migrated = false;
    list = list.map(ex => {
      if (ex.muscle === 'arms') { migrated = true; return migrateExerciseMuscle({...ex}); }
      return ex;
    });
    // Migrate notes: if any exercise lacks a notes field, populate from the most recent workout note.
    if (list.some(ex => ex.notes === undefined)) {
      const ws = JSON.parse(localStorage.getItem('ft_workouts') || '[]');
      const latestNote = {};
      [...ws].sort((a,b) => b.startTs - a.startTs).forEach(w => {
        (w.exercises || []).forEach(we => {
          const id = we.exId || we.id;
          if (we.notes && !latestNote[id]) latestNote[id] = we.notes;
        });
      });
      list = list.map(ex => ex.notes === undefined ? { ...ex, notes: latestNote[ex.id] || '' } : ex);
      migrated = true;
    }
    if (migrated) localStorage.setItem('ft_exercises', JSON.stringify(list));
    return list;
  },
  saveExercises(v) { _speicherSchreiben('ft_exercises', v); },

  // Multi-Plan: Raw-Zugriff
  getPlans() { return _speicherLesen('ft_plans', []); },
  savePlans(plans) { _speicherSchreiben('ft_plans', plans); },

  // Gemeinsamer Rahmen der Schreibmethoden `savePlan`/`saveProgram`: sucht den
  // bearbeiteten (sonst den aktiven) Plan, laesst `aendern` ihn anpassen und speichert die Liste.
  _bearbeitetenPlanAendern(aendern) {
    const targetId = editingPlanId || (getActivePlan()?.id);
    if (!targetId) return;
    const plans = this.getPlans();
    const p = plans.find(pl => pl.id === targetId);
    if (!p) return;
    aendern(p);
    this.savePlans(plans);
  },

  // Backwards-Compat: getPlan/savePlan/getProgram/saveProgram
  // operieren auf dem aktuell bearbeiteten Plan (editingPlanId) bzw. fallback aktiver Plan.
  // Damit funktionieren alle existierenden Mutator-Funktionen ohne Signatur-Änderung.
  getPlan() {
    const p = _resolveEditPlan();
    return p ? resolvePlanDays(p) : JSON.parse(JSON.stringify(DEFAULT_PLAN));
  },
  // savePlan bekommt das (resolvte) Tag-Array des aktuell bearbeiteten Plans und schreibt es zurück.
  // Referenz-Modell: jeder Tag wird in den globalen Store ft_trainingdays geschrieben (upsert) —
  // dadurch wirkt eine Änderung an einem Tag in ALLEN Plänen, die ihn referenzieren. Der Plan
  // selbst hält nur die Reihenfolge/Zuordnung als dayIds. Archivierte Pläne sind eingefroren →
  // Bearbeitung bleibt plan-lokal in archivedDays (propagiert NICHT in die Bibliothek).
  savePlan(trainingDays) {
    this._bearbeitetenPlanAendern(p => {
      delete p.trainingDays;
      if (p.archived) { p.archivedDays = trainingDays; return; }
      // Upsert in die Bibliothek: vorhandene Tage ersetzen, neue anhaengen.
      const lib = this.getTrainingDays();
      const idx = {};
      lib.forEach((d, i) => { idx[d.id] = i; });
      trainingDays.forEach(day => {
        if (!day.planId) day.planId = p.id;   // v460: Tage eines Plans sind seine Kopien
        if (idx[day.id] !== undefined) lib[idx[day.id]] = day;
        else { idx[day.id] = lib.length; lib.push(day); }
      });
      this.saveTrainingDays(lib);
      p.dayIds = trainingDays.map(d => d.id);
    });
  },
  getProgram() {
    const p = _resolveEditPlan();
    if (!p) return { name: 'Mein Gymplan', weeksTotal: 12, startDate: Date.now(), endDate: Date.now() + 12 * WOCHE_MS };
    return { name: p.name, weeksTotal: p.weeksTotal, startDate: p.startDate, endDate: p.endDate };
  },
  saveProgram(prog) {
    this._bearbeitetenPlanAendern(p => {
      p.name = prog.name;
      p.weeksTotal = prog.weeksTotal;
      p.startDate = prog.startDate;
      p.endDate = prog.endDate;
    });
  },

  // Trainingstage-Bibliothek: planunabhaengiger Speicher fuer eigenstaendige Trainingstage.
  // Ein Lib-Tag: { id, name, color?, exercises:[{exId,targetSets,targetReps}], notes, archived, createdAt }
  getTrainingDays() { return _speicherLesen('ft_trainingdays', []); },
  saveTrainingDays(v) { _speicherSchreiben('ft_trainingdays', v); },

  // Nachgetragene Trainingstage OHNE Einheit: nur ein Datum ('YYYY-MM-DD'), keine Uebungen,
  // keine Saetze, kein Volumen. Sie faerben das Kaestchen im Trainingskalender und zaehlen
  // in dessen Kennzahlen mit — mehr steht ueber sie nicht zur Verfuegung.
  getManualDays() { return _speicherLesen('ft_manual_days', []); },

  // EIGENSTAENDIGE Wettkaempfe: `{ date: 'YYYY-MM-DD', name }`, ohne zugehoerigen Laufplan.
  // Das Gegenstueck zu `plan.raceDate` — noetig fuer Wettkaempfe aus Jahren, in denen es noch
  // gar keine Laufplaene gab (Leonard-Liste 06.09.2026, 2024 bis 2026).
  // Die WERTE des Wettkampfs (Strecke, Zeit, Puls …) stehen NICHT hier: Sie kommen aus dem
  // Lauf, der an dem Tag in der Tabelle steht. Hier liegt nur, WELCHER Tag ein Wettkampf war
  // und wie er hiess.
  // Der Getter hebt Altbestand aus der ersten Fassung (reine Datumsstrings) auf Objekte und
  // sortiert AUFSTEIGEND — aeltester Wettkampf zuerst (Leonard-Wunsch 06.09.2026). Damit
  // liest sich die Seite wie eine Laufbahn und die anstehenden Termine stehen am Ende.
  // Andere Listen der App sind neueste-zuerst; hier ist es bewusst umgekehrt.
  getRaces() {
    return _speicherLesen('ft_races', []).map(r => (typeof r === 'string' ? { date: r, name: '' } : r))
              .filter(r => r && r.date)
              .sort((a, b) => a.date.localeCompare(b.date));
  },
  saveRaces(v) { _speicherSchreiben('ft_races', v); },
  // v535: favorisierte Laeufe als Liste von Tagen 'YYYY-MM-DD' (die Werte stehen in der Tabelle).
  getRunFavs() { return _speicherLesen('ft_run_favs', []); },
  saveRunFavs(v) { _speicherSchreiben('ft_run_favs', v); },

  // ── Laufen ──────────────────────────────────────────────────────
  // Laufplaene liegen LOKAL wie alle FitTrack-Daten (Drive-Sicherung inklusive). Aus der
  // Google-Tabelle kommen ausschliesslich die tatsaechlich gelaufenen Einheiten — FitTrack
  // liest sie nur und schreibt nichts hinein.
  getRunPlans() { return _speicherLesen('ft_runplans', []); },
  saveRunPlans(v) { _speicherSchreiben('ft_runplans', v); },
  // Zwischenspeicher der gelesenen Laeufe: FitTrack ist offline-faehig, der Lauf-Tab soll
  // also auch ohne Netz etwas zeigen. BEWUSST nicht in der Drive-Sicherung — die Daten
  // gehoeren der Tabelle, nicht FitTrack.
  getRuns() { return _speicherLesen('ft_runs_cache', {}).runs || []; },
  getRunsStand() { return _speicherLesen('ft_runs_cache', {}).fetchedAt || 0; },
  saveRuns(runs, gelesen = Date.now()) {
    localStorage.setItem('ft_runs_cache', JSON.stringify({ fetchedAt: gelesen, runs }));
  },

  getWorkouts() { return _speicherLesen('ft_workouts', []); },
  saveWorkouts(v) { _speicherSchreiben('ft_workouts', v); },
  addWorkout(w) { const ws = this.getWorkouts(); ws.unshift(w); this.saveWorkouts(ws); },
  getActive() { return _speicherLesen('ft_active', null); },
  saveActive(v) { localStorage.setItem('ft_active', JSON.stringify(v)); },
  clearActive() { localStorage.removeItem('ft_active'); },

  // Papierkorb: gelöschte Einheiten, Pläne, Trainingstage und Übungen liegen hier
  // TRASH_KEEP_DAYS lang, bevor sie endgültig verschwinden.
  getTrash() { return _speicherLesen('ft_trash', []); },
  saveTrash(v) { _speicherSchreiben('ft_trash', v); },
};

// ═══════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════

// Einzelne Uebung nach Id. Zwischengespeichert gegen den Rohtext von `ft_exercises` (v558):
// Ein Bildschirm fragte vorher bis zu 7000-mal ab und las jedes Mal den ganzen Katalog neu ein.
// Jede Aenderung am Katalog aendert den Rohtext und macht den Zwischenspeicher ungueltig.
// Das gelieferte Objekt NICHT veraendern — es ist fuer alle Aufrufer dasselbe.
let _exNachId = { roh: undefined, map: null };
function getEx(id) {
  const roh = localStorage.getItem('ft_exercises');
  if (!_exNachId.map || roh !== _exNachId.roh) {
    const map = new Map();
    DB.getExercises().forEach(e => { if (!map.has(e.id)) map.set(e.id, e); });
    _exNachId = { roh: localStorage.getItem('ft_exercises'), map };
  }
  return _exNachId.map.get(id);
}
// Anzeigename einer Uebung aus einer gespeicherten Einheit (27.09.2026, Leonard-Wunsch): der
// AKTUELLE Name im Katalog — eine Einheit speichert beim Start den damaligen Namen mit, und nach
// einem Umbenennen standen Bestleistungen sonst weiter unter dem alten. Der gespeicherte Name
// greift nur noch, wenn die Uebung aus dem Katalog geloescht ist.
function uebungsName(exId, gespeichert) {
  const ex = getEx(exId);
  return (ex && ex.name) || gespeichert || 'Unbekannte Übung';
}
// Anzeigename einer Einheit: der aktuelle Name ihres Trainingstags aus `tage`, sonst der beim
// Start gespeicherte Name, sonst „Freies Training".
function _einheitName(w, tage) {
  const day = tage.find(d => d.id === w.planDayId);
  return day ? day.name : (w.planDayName || 'Freies Training');
}
function muscleName(m) { return (MUSCLE_META[m] && MUSCLE_META[m].name) || m; }
function muscleColor(m) { return (MUSCLE_META[m] && MUSCLE_META[m].color) || '#0066ff'; }
function muscleBg(m) { return (MUSCLE_META[m] && MUSCLE_META[m].bg) || '#e8f0ff'; }

function fmtTimer(s) { const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),ss=s%60; return h>0?`${h}:${pad(m)}:${pad(ss)}`:`${pad(m)}:${pad(ss)}`; }
function fmtDur(s) { if(!s)return'0 min'; const h=Math.floor(s/3600),m=Math.floor((s%3600)/60); return h>0?`${h}h ${m}min`:`${m} min`; }
function pad(n) { return String(n).padStart(2,'0'); }
function fmtDate(ts) { return new Date(ts).toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); }
function fmtDateShort(ts) { return new Date(ts).toLocaleDateString('de-DE',{day:'numeric',month:'short'}); }
// Volumenangaben ab einer Tonne in „t" — fünfstellige Kilogramm-Zahlen liest niemand.
// Liefert den Wert MIT Einheit, weil die Einheit von der Größe abhängt.
function fmtVol(kg) {
  return _volText(kg, Math.abs(kg) >= 1000);
}

// Beschriftung der Volumen-Achse. Die Einheit gilt für die GANZE Achse (entschieden am
// größten Wert) — gemischt stünde „500 kg" neben „1.5 t" und die Skala wäre unlesbar.
function volAchsenWert(v, inTonnen) {
  return v ? _volText(v, inTonnen) : '0';
}

// Gemeinsame Formatierung: Tonnen mit einer Nachkommastelle (ohne „.0"), sonst ganze kg.
function _volText(kg, inTonnen) {
  return inTonnen
    ? (kg / 1000).toFixed(1).replace('.0', '') + ' t'
    : Math.round(kg) + ' kg';
}
// Programm-Woche für EINEN bestimmten Plan (für die Plan-Karten-Vorschau im Gymplan-Tab).
function _planProgramWeek(p) {
  const week = p.startDate ? _planWocheNr(p, new Date()) : 1;
  // Dieselbe Quelle wie die Detailansicht: aus Start und Ende gerechnet, mit `weeksTotal`
  // nur als Rueckfallebene. Sonst stand in der Karte „Woche 5 / 12", waehrend die
  // Detailansicht „9 Wochen" nannte (04.09.2026).
  const total = _weeksBetween(p.startDate, p.endDate) || p.weeksTotal || 12;
  return { num: Math.min(Math.max(week,1), total), total };
}

// ── REST WEEK (v559, 11.11.2026, Leonard-Wahl „Variante D") ────────────────────────────────
// Ein Gymplan kann einzelne PLANWOCHEN als Rest Week markieren (`plan.restWeeks = [4, 8]`,
// 1-basiert ab dem Montag der Startwoche — dieselbe Zaehlung wie „Woche N / M"). In einer Rest
// Week ist KEIN Gymtag geplant: kein offener Umriss, nichts verpasst, keine rote Woche, sie zaehlt
// weder in die Quote noch in das Ø-Wochenvolumen und unterbricht die Wochenserie nicht. Der
// Wochenplan selbst bleibt unveraendert und gilt danach wieder. Die Wochenzaehlung laeuft normal
// weiter, das Planende verschiebt sich nicht (Leonard-Entscheidung). Nur Gym, nicht Laufen.
function _planWocheNr(plan, date) {
  const mo = _laufWochenMontag(_calLokalTag(plan.startDate));
  const d = new Date(date); d.setHours(0, 0, 0, 0);
  return Math.floor(Math.round((d - mo) / TAG_MS) / 7) + 1;
}
function _istRestWoche(plan, date) {
  return !!(plan && plan.startDate && Array.isArray(plan.restWeeks) && plan.restWeeks.length
    && plan.restWeeks.includes(_planWocheNr(plan, date)));
}

// Build the 7-day list starting Monday for the current week — uses ACTIVE plan, not edit context
function getCurrentWeekDays() {
  const today = new Date(); today.setHours(0,0,0,0);
  const todayIdx = (today.getDay()+6) % 7;   // 0=Mon
  const mon = new Date(today); mon.setDate(mon.getDate() - todayIdx);
  const active = getActivePlan();
  const wp = active ? active.weekPlan : JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
  const plan = active ? active.trainingDays : [];
  const ws = DB.getWorkouts();
  const restWeek = _istRestWoche(active, mon);   // v559: in einer Rest Week ist nichts geplant
  const out = [];
  for (let i=0; i<7; i++) {
    const d = new Date(mon); d.setDate(mon.getDate() + i);
    const dEnd = new Date(d); dEnd.setHours(23,59,59,999);
    const roh = wp[i] || { planDayId:null, label:'?', dayKey:'' };
    const wpEntry = restWeek ? { ...roh, planDayId: null } : roh;
    const planDay = wpEntry.planDayId ? plan.find(p => p.id === wpEntry.planDayId) : null;
    // Did we already do this planDay today/this week (any workout that day)?
    const dayDone = ws.some(w => w.startTs >= d.getTime() && w.startTs <= dEnd.getTime());
    const isToday = i === todayIdx;
    const isPast  = i < todayIdx;
    const isFuture= i > todayIdx;
    const isTomorrow = i === todayIdx + 1;
    out.push({
      idx: i, date: d, label: wpEntry.label, dayKey: wpEntry.dayKey,
      planDay, planDayId: wpEntry.planDayId,
      isToday, isPast, isFuture, isTomorrow, dayDone,
      // Wurde die hier geplante Einheit an einem ANDEREN Tag dieser Woche gemacht?
      // Wird gleich unten nachgetragen — dafuer braucht es erst alle sieben Tage.
      verschoben: false,
      // Ruhetag wenn: kein planDayId zugewiesen ODER die zugewiesene ID existiert nicht
      // mehr (verwaiste Referenz nach Plan-Import mit "Ersetzen")
      isRest: !planDay,
      restWeek,
    });
  }
  _verschobeneZuordnen(out, ws, mon);
  return out;
}

// VERSCHOBENE EINHEITEN (08.09.2026, Leonard-Wunsch): Wer die Einheit vom Dienstag am Montag
// vorzieht, soll das in den Wochenplan-Karten sehen — der Montag bekommt seinen Haken (das
// macht `dayDone`), und der Dienstag darf nicht laenger offen aussehen.
//
// Zugeordnet wird ueber `wo.planDayId` — die Einheit weiss, zu welchem Trainingstag sie
// gehoert. NICHT ueber den Wochentag: Derselbe Trainingstag kann zweimal in der Woche stehen.
//
// Zwei Schritte, damit nichts doppelt zaehlt:
//   1. Jede Einheit, die AM RICHTIGEN Tag lief, verbraucht ihren eigenen Platz.
//   2. Was uebrig bleibt, fuellt die noch offenen Plaetze DESSELBEN Trainingstags — der
//      frueheste zuerst. Ein freies Training (`planDayId === null`) passt zu keinem Platz
//      und bleibt einfach der Haken an seinem eigenen Tag.
function _verschobeneZuordnen(tage, ws, mon) {
  const so = new Date(mon); so.setDate(so.getDate() + 6); so.setHours(23, 59, 59, 999);
  const uebrig = [];
  ws.forEach(w => {
    if (w.startTs < mon.getTime() || w.startTs > so.getTime()) return;
    if (!w.planDayId) return;                       // freies Training — keinem Platz zuzuordnen
    const idx = woDayIdx(w);
    // Lief sie an dem Tag, an dem genau dieser Trainingstag geplant war? Dann ist ihr Platz
    // besetzt und sie steht fuer eine Verschiebung nicht mehr zur Verfuegung.
    if (idx >= 0 && tage[idx] && tage[idx].planDayId === w.planDayId) return;
    uebrig.push(w.planDayId);
  });
  if (!uebrig.length) return;
  tage.forEach(t => {
    if (!t.planDayId || t.dayDone) return;          // kein Platz bzw. an dem Tag lief etwas
    const i = uebrig.indexOf(t.planDayId);
    if (i === -1) return;
    uebrig.splice(i, 1);                            // Einheit ist vergeben, zaehlt nur einmal
    t.verschoben = true;
  });
}

// Wochenserie fuer die LAUFPLAENE — dasselbe Prinzip wie `getWeekStreak` beim Gymplan, nur
// zaehlt es Laeufe gegen die Zahl der geplanten Lauftage (06.09.2026). Eigene Funktion, weil
// die beiden Datenmodelle ausser der Woche nichts gemeinsam haben.
function getRunWeekStreak() {
  const plan = runPlanAktiv();
  if (!plan) return 0;
  const geplant = (plan.runDays || []).length;
  if (!geplant) return 0;
  const laeufe = DB.getRuns();
  if (!laeufe.length) return 0;

  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const mon = new Date(heute); mon.setDate(mon.getDate() - ((heute.getDay() + 6) % 7));
  const zaehleAb = (start) => {
    const ende = new Date(start); ende.setDate(start.getDate() + 6);
    return laeufe.filter(l => {
      const [y, m, d] = l.date.split('-').map(Number);
      const t = new Date(y, m - 1, d).getTime();
      return t >= start.getTime() && t <= ende.getTime();
    }).length;
  };

  let serie = 0;
  if (zaehleAb(mon) >= geplant) serie++;         // laufende Woche nur, wenn schon voll
  for (let i = 1; i <= 52; i++) {
    const start = new Date(mon); start.setDate(mon.getDate() - 7 * i);
    if (start < _calLokalTag(plan.startDate || 0)) break;   // Kalendertage, siehe `_planHatBegonnen`
    if (zaehleAb(start) >= geplant) serie++;
    else break;
  }
  return serie;
}

// Wie viele Wochen in Folge wurde das Wochenpensum erreicht? Die laufende Woche zählt nur
// mit, wenn sie schon voll ist — sonst würde die Serie mitten in der Woche „abreißen".
// Gezählt wird ab der letzten abgeschlossenen Woche rückwärts.
function getWeekStreak() {
  const active = getActivePlan();
  if (!active) return 0;
  const planned = (active.weekPlan || []).filter(d => d.planDayId).length;
  if (!planned) return 0;
  const ws = DB.getWorkouts();
  if (!ws.length) return 0;

  const today = new Date(); today.setHours(0,0,0,0);
  const mon = new Date(today); mon.setDate(mon.getDate() - ((today.getDay()+6) % 7));

  const countIn = (start) => {
    const end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23,59,59,999);
    return ws.filter(w => w.startTs >= start.getTime() && w.startTs <= end.getTime()).length;
  };

  let streak = 0;
  // Laufende Woche nur zählen, wenn das Pensum bereits erreicht ist
  if (!_istRestWoche(active, mon) && countIn(mon) >= planned) streak++;
  for (let i = 1; i <= 52; i++) {
    const start = new Date(mon); start.setDate(mon.getDate() - 7 * i);
    if (start < _calLokalTag(active.startDate || 0)) break;   // Kalendertage, siehe `_planHatBegonnen`
    if (_istRestWoche(active, start)) continue;   // v559: Rest Week zaehlt nicht und unterbricht nicht
    if (countIn(start) >= planned) streak++;
    else break;
  }
  return streak;
}

// ── UNTERSTUETZTE UEBUNGEN (v537, 08.11.2026, Leonard-Wahl „A") ──
// Bei Uebungen mit Unterstuetzung (z. B. Klimmzuege an der Maschine, `ex.assisted`) traegt man
// das UNTERSTUETZUNGSGEWICHT ein — weniger heisst Fortschritt. Gerechnet wird mit der tatsaechlich
// bewegten Last: Koerpergewicht minus Unterstuetzung. Das Koerpergewicht steht in den
// Einstellungen (`ft_koerpergewicht`) und wird beim Start jeder Gym Session mitgespeichert
// (`wo.bw`), damit alte Gym Sessions mit ihrem damaligen Wert gerechnet werden. Gym Sessions
// ohne `bw` (vor v537) rechnen mit dem aktuellen Wert.
// ANGEZEIGT wird weiter, was an der Maschine steht; in alle VERGLEICHE und SUMMEN (Volumen,
// Bestleistung, Stillstand, Verlauf, Veraenderung) geht die bewegte Last ein.
function koerpergewicht() {
  let roh = localStorage.getItem('ft_koerpergewicht') || '';
  try { roh = JSON.parse(roh); } catch (e) { /* aelterer Klartext */ }
  const v = parseFloat(String(roh == null ? '' : roh).replace(',', '.'));
  return v > 0 ? v : 0;
}
function _bwVon(w) { return (w && w.bw > 0) ? w.bw : koerpergewicht(); }
function _istUnterstuetzt(exId) { const e = getEx(exId); return !!(e && e.assisted); }
// Bewegte Last eines Satzes. `exId` entscheidet ueber die Umrechnung, `bw` ist das
// Koerpergewicht der Gym Session. Ohne Koerpergewicht zaehlt ein unterstuetzter Satz 0.
function satzKg(exId, weight, bw) {
  const g = parseFloat(String(weight == null ? '' : weight).replace(',', '.')) || 0;
  if (!_istUnterstuetzt(exId)) return g;
  return bw > 0 ? Math.max(0, bw - g) : 0;
}
// Schwerster Satz einer Uebung in einer Gym Session — in bewegter Last.
function _uebungMaxKg(ex, w) {
  const id = ex.exId || ex.id, bw = _bwVon(w);
  return Math.max(0, ...(ex.sets || []).map(s => satzKg(id, s.weight, bw)));
}
// „ eff." hinter Bestleistungen unterstuetzter Uebungen — dort steht die bewegte Last, nicht das
// Gewicht an der Maschine.
function kgZusatz(exId) { return _istUnterstuetzt(exId) ? ' kg eff.' : ' kg'; }

function calcVolume(workout) {
  const bw = _bwVon(workout);
  return workout.exercises.reduce((acc, ex) => {
    if (!Array.isArray(ex.sets)) return acc;
    const id = ex.exId || ex.id;
    return acc + ex.sets.reduce((a, s) => a + satzKg(id, s.weight, bw) * (parseInt(s.reps)||0), 0);
  }, 0);
}

function calcMuscleVolume(workouts) {
  const vol = {};
  workouts.forEach(w => {
    w.exercises.forEach(ex => {
      if (!Array.isArray(ex.sets)) return;
      const exData = getEx(ex.exId || ex.id);
      const muscle = exData ? exData.muscle : 'other';
      const id = ex.exId || ex.id, bw = _bwVon(w);
      const exVol = ex.sets.reduce((a,s) => a + satzKg(id, s.weight, bw)*(parseInt(s.reps)||0), 0);
      vol[muscle] = (vol[muscle] || 0) + exVol;
    });
  });
  return vol;
}

function detectPRs(workout, allPrevWorkouts) {
  const prs = [];
  workout.exercises.forEach(ex => {
    const maxW = _uebungMaxKg(ex, workout);
    if (!maxW) return;
    let prevMax = 0;
    allPrevWorkouts.forEach(w => {
      const match = (w.exercises || []).find(e => (e.exId||e.id) === (ex.exId||ex.id));
      if (match && Array.isArray(match.sets)) {
        const m = _uebungMaxKg(match, w);
        if (m > prevMax) prevMax = m;
      }
    });
    if (maxW > prevMax) {
      prs.push({ exId: ex.exId||ex.id, name: uebungsName(ex.exId||ex.id, ex.name), kind: 'strength', weight: maxW, prev: prevMax });
    }
  });
  return prs;
}

function getLastExData(exId) {
  const ws = DB.getWorkouts();
  for (const w of ws) {
    const ex = w.exercises.find(e => (e.exId||e.id) === exId);
    if (ex && Array.isArray(ex.sets) && ex.sets.length) {
      // maxWeight = Gewicht AN DER MASCHINE des staerksten Satzes (bei Unterstuetzung also der
      // Satz mit der geringsten Unterstuetzung); maxEff = dessen bewegte Last (v537).
      const bw = _bwVon(w);
      let bestSatz = ex.sets[0], bestEff = -1;
      ex.sets.forEach(s => { const e = satzKg(exId, s.weight, bw); if (e > bestEff) { bestEff = e; bestSatz = s; } });
      const maxW = _istUnterstuetzt(exId) ? (parseFloat(bestSatz.weight) || 0)
                                          : Math.max(...ex.sets.map(s => parseFloat(s.weight)||0));
      const repsStr = ex.sets.map(s => s.reps||'?').join('/');
      return { maxWeight: maxW, maxEff: Math.max(0, bestEff), sets: ex.sets, repsStr, date: w.startTs };
    }
  }
  return null;
}

// Compact format for the last-execution row.
// Uniform sets → "3×12 @ 10 kg". Varying → "12@10, 10@8, 8@6 kg".
function formatLastSets(sets) {
  if (!sets || !sets.length) return null;
  const n = sets.length;
  const w0 = String(sets[0].weight || '');
  const r0 = String(sets[0].reps || '');
  const uniform = sets.every(s => String(s.weight || '') === w0 && String(s.reps || '') === r0);
  if (uniform) {
    return `${n}×${r0 || '–'} @ ${w0 || '–'} kg`;
  }
  return sets.map(s => `${s.reps || '–'}@${s.weight || '–'}`).join(', ') + ' kg';
}

// Highest weight ever lifted for an exercise across all workouts.
function getExercisePR(exId) {
  const ws = DB.getWorkouts();
  let maxW = 0;
  ws.forEach(w => {
    const bw = _bwVon(w);
    w.exercises.forEach(we => {
      if ((we.exId || we.id) !== exId) return;
      we.sets.forEach(s => {
        const v = satzKg(exId, s.weight, bw);   // bewegte Last (v537)
        if (v > maxW) maxW = v;
      });
    });
  });
  return maxW > 0 ? maxW : null;
}

// ═══════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════

let currentScreen = 'overview';

// Drei Haupt-Tabs. „Mehr" (Sicherung, Import/Export, Diagnose) ist kein Tab mehr, sondern
// ein Overlay hinter dem Zahnrad in der Übersicht — es wird selten und nie im Training gebraucht.
// Seit v512 (04.11.2026, Leonard-Wunsch) ist auch „Übungen" kein Tab mehr: Der Katalog ist
// eine Vollbildseite hinter einem Knopf auf der Seite „Gymplan" (`OVERLAY_SCREENS`), Stats steht seit v650 in Health.
// Seit v645 folgen auf die Übersicht je nach Bereichsschalter andere Tabs (`weltWechseln`): im Bereich
// Health Herz, Schlaf und Stats. Sie liegen zu dritt in EINEM Rahmen (`#screen-health`, drei Seiten breit),
// gewischt wird aber nur hier im Tab-Scroller (v646).
const TABS_FIT = ['overview', 'workouts', 'plans'], TABS_HEALTH = ['overview', 'herz', 'schlaf', 'training'];
let TAB_ORDER = TABS_HEALTH;   // Startbereich ist Health (v647), wie `_welt` und `html.welt-health` in index.html

// Wenn JS gerade einen Scroll programmatisch ausloest, soll der Scroll-Listener
// nicht zusaetzlich currentScreen/Theme/Renderer triggern (vermeidet Doppel-Render).
let _suppressScrollSync = false;

// Programmatic scroll des Tab-Containers zum Tab `name`.
// Verwendet behavior:'auto' (instant) entsprechend der Nutzer-Praeferenz "direkt springen".
function _scrollTabContainerTo(name) {
  const container = document.getElementById('tab-container');
  if (!container) return;
  const idx = TAB_ORDER.indexOf(name);
  if (idx < 0) return;
  const target = idx * container.clientWidth;
  _suppressScrollSync = true;
  container.scrollTo({ left: target, behavior: 'auto' });
  // Sync-Flag nach Frame wieder freigeben (scrollend-Event kommt nicht zuverlaessig auf allen Browsern).
  requestAnimationFrame(() => {
    requestAnimationFrame(() => { _suppressScrollSync = false; });
  });
}

// Setzt body-Theme-Klasse + Bottom-Nav-Highlight + ruft den Renderer fuer den Tab auf.
// Two-Layer Background-Crossfade fuer den Tab-Theme-Wechsel.
// CSS-`transition: background-image` greift in iOS-Safari nicht zuverlaessig
// zwischen zwei linear-gradient-Strings. Stattdessen liegen zwei fixed Layer
// hinter dem App-Container und werden per Opacity-Animation getauscht.
const THEME_GRADIENTS = {
  overview:  'linear-gradient(135deg, #0C4A6E, #0891B2)',
  workouts:  'linear-gradient(135deg, #064E3B, #10B981)',
  // Bis v630 wurde der Training-Tab grau, wenn heute nichts anstand — seit v631 auf
  // Leonard-Wunsch immer gruen (`workouts-grau`, `trainingHeuteGeplant`, `themeBgKey` entfernt).
  plans:     'linear-gradient(135deg, #172554, #2563EB)',   // v630 Kobaltblau (vorher Amber)
  herz:      'linear-gradient(135deg, #7F1D1D, #EF4444)',   // die drei Tabs des Bereichs Health
  schlaf:    'linear-gradient(135deg, #1E3A8A, #7C3AED)',
  training:  'linear-gradient(135deg, #7C2D12, #F97316)',
  mehr:      'linear-gradient(135deg, #DBEAFE, #DBEAFE)',   // solid hellblau, kein sichtbarer Verlauf
};

// Swipe-gebundener Background-Uebergang.
// Layer A traegt den FROM-Theme-Gradient, Layer B den TO-Theme-Gradient.
// Die Opacities interpolieren kontinuierlich mit der Scroll-Position des Tab-Containers
// (`progress` = scrollLeft / clientWidth, also der Tab-Index als Float).
// Beim Tableisten-Klick wird `setThemeBackground(name)` statt der Swipe-Logik
// aufgerufen — instant Wechsel ohne Crossfade.
function updateBackgroundForSwipe(progress) {
  const fromIdx = Math.max(0, Math.min(TAB_ORDER.length - 1, Math.floor(progress)));
  const toIdx   = Math.max(0, Math.min(TAB_ORDER.length - 1, Math.ceil(progress)));
  const t = progress - fromIdx;
  const fromName = TAB_ORDER[fromIdx];
  const toName   = TAB_ORDER[toIdx];
  const fromBg = THEME_GRADIENTS[fromName] || '';
  const toBg   = THEME_GRADIENTS[toName]   || '';
  const layerA = document.getElementById('bg-fade-a');
  const layerB = document.getElementById('bg-fade-b');
  if (!layerA || !layerB) return;
  // Pro Frame: keine CSS-Animation, Layer folgen 1:1 dem Finger
  layerA.classList.add('no-anim');
  layerB.classList.add('no-anim');
  if (layerA.dataset.theme !== fromName) {
    layerA.style.backgroundImage = fromBg;
    layerA.dataset.theme = fromName;
  }
  if (layerB.dataset.theme !== toName) {
    layerB.style.backgroundImage = toBg;
    layerB.dataset.theme = toName;
  }
  layerA.style.opacity = String(1 - t);
  layerB.style.opacity = String(t);
}

// Instant Set fuer Tableisten-Klick und App-Start.
// Setzt Layer A auf das neue Theme mit opacity 1, Layer B opacity 0 — ohne Animation.
function setThemeBackground(themeName) {
  const newBg = THEME_GRADIENTS[themeName] !== undefined ? THEME_GRADIENTS[themeName] : '';
  const layerA = document.getElementById('bg-fade-a');
  const layerB = document.getElementById('bg-fade-b');
  if (!layerA || !layerB) return;
  layerA.classList.add('no-anim');
  layerB.classList.add('no-anim');
  layerA.style.backgroundImage = newBg;
  layerA.dataset.theme = themeName;
  layerA.style.opacity = newBg ? '1' : '0';
  layerB.style.backgroundImage = '';
  layerB.style.opacity = '0';
  layerB.dataset.theme = '';
  void layerA.offsetWidth;  // force reflow, damit der instant Wechsel sicher greift
}

// Synchronisiert <meta name="theme-color"> mit der aktuellen Tab-Akzentfarbe.
// Wirkt sich in Safari (Browser-Modus) auf die Browser-Chrome-Farbe aus und
// gibt iOS einen Hinweis fuer den Status-Bar-Bereich im PWA-Modus.
function updateThemeColorMeta() {
  const metaEl = document.querySelector('meta[name="theme-color"]');
  if (!metaEl) return;
  const cs = getComputedStyle(document.body);
  // Auf themed Tabs: --accent-dark (deckt die Gradient-Oberkante besser),
  // auf mehr-tab: --accent (deckt den Pseudo-Element-Strip).
  const dark = cs.getPropertyValue('--accent-dark').trim();
  const accent = cs.getPropertyValue('--accent').trim();
  metaEl.setAttribute('content', dark || accent || '#0a2a6b');
}

// Screens, die als Vollbild-Overlay UEBER dem Tab-Container liegen (Name → Element-ID).
const OVERLAY_SCREENS = {
  'plan-detail':    'screen-plan-detail',
  'day-detail':     'screen-day-detail',
  'runplan-detail': 'screen-runplan-detail',
  'mehr':           'screen-mehr',
  // v480: Gymtage und Wettkaempfe sind keine Seiten des Plan-Tabs mehr, sondern Vollbildseiten
  // hinter den Knoepfen oben rechts (Gymtage auf „Gymplan", Pokal auf „Laufplan").
  'gymtage':        'screen-gymtage',
  'wettkaempfe':    'screen-wettkaempfe',
  'lauf-favoriten': 'screen-lauf-favoriten',   // v535: Stern-Knopf auf „Laufplan"
  // v512: der fruehere Tab „Übungen" — Katalog (Name bleibt 'exercises', viele Stellen fragen
  // `currentScreen === 'exercises'`) und Stats, beide hinter Knoepfen auf „Gymplan".
  'exercises':      'screen-exercises',
};
function openUebungenSeite()   { showScreen('exercises'); }
function closeUebungenSeite()  { showScreen('plans'); }
function openGymtageSeite()    { showScreen('gymtage'); }
function closeGymtageSeite()   { showScreen('plans'); }
function openWettkampfSeite()  { showScreen('wettkaempfe'); }
function closeWettkampfSeite() { showScreen('plans'); }
function openLaufFavoriten()   { showScreen('lauf-favoriten'); }
function closeLaufFavoriten()  { showScreen('plans'); }

// Den Inhalt einer Seite neu zeichnen, ohne sie zu wechseln.
function _seiteZeichnen(name) {
  if (name === 'overview') renderOverview();
  else if (name === 'workouts') renderWorkoutsScreen();
  else if (name === 'exercises') renderExercisesScreen();
  else if (name === 'plans') renderPlansScreen();
  else if (name === 'plan-detail') renderPlanDetail();
  else if (name === 'day-detail') renderLibDayDetail();
  else if (name === 'runplan-detail') renderRunPlanDetail();
  else if (name === 'mehr') renderMehr();
  else if (name === 'gymtage') renderLibDays();
  else if (name === 'wettkaempfe') { syncWkAnsichtBtn(); renderWettkaempfe(); }
  else if (name === 'lauf-favoriten') renderLaufFavoriten();
}

function _applyTabState(name) {
  _entwurfPruefen();   // Leiste „Speichern" nur in den beiden Plan-Detailansichten (v463)
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  const navEl = document.getElementById('nav-'+name);
  if (navEl) navEl.classList.add('active');

  // Body-Theme: plan-detail UND day-detail teilen sich Theme + Akzentfarbe mit der Plans-Liste (Amber).
  const themeName = ['plan-detail', 'day-detail', 'runplan-detail', 'gymtage', 'wettkaempfe', 'lauf-favoriten', 'exercises'].includes(name) ? 'plans' : name;
  document.body.className = 'theme-' + themeName;
  // _applyTabState wird bei Tableisten-Klick + initialem App-Start aufgerufen —
  // dort ist KEIN Crossfade gewuenscht (sofortiger Wechsel). Beim Swipe-Snap
  // ruft der scroll-Handler in initTabScrollSync setThemeBackground mit Animation.
  setThemeBackground(themeName);
  updateThemeColorMeta();

  // Edit-Kontext (editingPlanId) ist NUR auf dem Plan-Detail-Screen gültig. Beim Wechsel zu
  // JEDEM anderen Screen zurücksetzen — sonst lesen edit-bewusste Funktionen (DB.getPlan/
  // getWeekPlan, Übungen-nach-Plan) weiter den editierten Plan statt des aktiven (z.B. nach
  // „Plan bearbeiten → Bottom-Nav Workouts" würde sonst der editierte Zukunftsplan erscheinen).
  if (name !== 'plan-detail') editingPlanId = null;
  if (name !== 'runplan-detail') editingRunPlanId = null;

  if (name !== 'workouts') { _laufWochenNr = null; _gymWochenNr = null; }   // gewischte Woche, siehe `_setWorkoutsView`

  // Seitenleiste unten: zeigt die Seiten des NEUEN Tabs (oder verschwindet, wenn er
  // keine hat). Seit dem 21.09.2026 VOR dem Renderer (Leonard-Wunsch „schneller"): Vorher
  // wartete ihr Auftauchen bzw. Ueberblenden zusaetzlich auf das Neuzeichnen des ganzen Tabs.
  // Sie braucht nichts davon — nur die Seiten-Tabelle und die gewaehlte Seite, und die setzt
  // kein Renderer.
  if (name !== 'overview') document.documentElement.classList.remove('zl-an');   // Übersicht startet wieder ohne Zeitleiste
  seitenleisteAktualisieren();
  _healthSeiteMelden(name);

  _seiteZeichnen(name);

  ensureTimerActive();

  // Bottom-Nav-Zustand wird beim Tab-Wechsel BEWUSST NICHT zurückgesetzt (Leonard-Wunsch):
  // ist die Leiste ausgeblendet, bleibt sie es auch beim Tabwechsel. Wieder einblenden nur
  // über Hintergrund-Tipp (Toggle) oder Hochscrollen (beides in initScrollHideNav).
}

// Die Bottom-Nav ausblenden, von ausserhalb von `initScrollHideNav` aus. Dort ist
// `setNavHidden` eine lokale Funktion; hier steht der Zeiger darauf, damit der Tabwechsel
// sie erreicht (12.09.2026, Leonard-Wunsch: „beim Swipen und Wechseln zwischen den Tabs soll
// die Tableiste verschwinden"). Vor dem Einrichten tut sie nichts.
let _navVerstecken = () => {};

function showScreen(name) {
  if (name !== 'mehr') _knopfErgebnisseLeeren();
  // Vollbild-Overlays UEBER dem Tab-Container. Als Tabelle statt als Kette von Zweigen —
  // mit dem Laufplan-Detail waere es der vierte gleichlautende Block gewesen (04.09.2026).
  const tabContainer = document.getElementById('tab-container');
  const overlayEls = Object.values(OVERLAY_SCREENS).map(id => document.getElementById(id)).filter(Boolean);
  // v536 (Leonard-Wunsch): Die Gymtag-Detailansicht liegt UEBER der Vollbildseite, von der sie
  // geoeffnet wurde (Gymtage oder Gymplan-Detail). Diese bleibt als `.darunter` stehen — beim
  // Zurueckwischen sieht man sie statt des Plan-Tabs, und beim Zurueckgehen faehrt sie nicht
  // noch einmal herein. Jeder andere Wechsel raeumt `.darunter` ab.
  const vorherEl = OVERLAY_SCREENS[currentScreen] ? document.getElementById(OVERLAY_SCREENS[currentScreen]) : null;
  const stapeln = name === 'day-detail' && vorherEl && currentScreen !== name;
  const zielEl = OVERLAY_SCREENS[name] ? document.getElementById(OVERLAY_SCREENS[name]) : null;
  const warDarunter = !!(zielEl && zielEl.classList.contains('darunter'));
  overlayEls.forEach(el => { el.classList.remove('active'); if (!(stapeln && el === vorherEl)) el.classList.remove('darunter'); });
  if (stapeln) vorherEl.classList.add('darunter');
  if (OVERLAY_SCREENS[name]) {
    currentScreen = name;
    const el = zielEl;
    // oben starten, nicht die alte Position zeigen — AUSSER bei der Rueckkehr auf die Seite darunter
    if (el) { el.classList.add('active'); if (!warDarunter) el.scrollTop = 0; }
    _applyTabState(name);
    return;
  }

  _weltFuer(name);
  // Wenn der Ziel-Tab nicht in der TAB_ORDER ist, ignorieren
  if (!TAB_ORDER.includes(name)) return;

  // Tabwechsel blendet die Tableiste aus (Leonard-Wunsch 12.09.2026). NUR zwischen zwei
  // Tabs — die Rueckkehr aus einem Vollbild-Overlay (Einstellungen, Plan-Detail) ist kein
  // Tabwechsel und soll die Leiste stehen lassen. Der Wisch hat seinen eigenen Ausloeser in
  // `initTabScrollSync`; beide enden im selben Zustand.
  if (currentScreen !== name && TAB_ORDER.includes(currentScreen)) _navVerstecken(true);

  currentScreen = name;
  // Programmatisch zum Tab scrollen (instant, kein smooth — Nutzer-Praeferenz)
  if (tabContainer) _scrollTabContainerTo(name);

  _applyTabState(name);
}

// Einstellungen (früher der Tab „Mehr") schließen → zurück zur Übersicht.
function closeMehr() {
  showScreen('overview');
}

// Tableisten-Klick. Tippt man den bereits sichtbaren Tab erneut an, scrollt dessen
// Inhalt smooth nach oben. Sonst normaler Tab-Wechsel via showScreen.
// (Eigener Handler, damit NUR die Bottom-Nav dieses Verhalten hat — andere
//  showScreen-Aufrufer wie "Plan bearbeiten"-Links bleiben unveraendert.)
function onNavTap(name) {
  const planDetailEl = document.getElementById('screen-plan-detail');
  const planDetailOpen = planDetailEl && planDetailEl.classList.contains('active');
  if (!planDetailOpen && name === currentScreen) {
    const screenEl = document.getElementById('screen-' + name) || _hcc()?.seite(name);
    if (screenEl) screenEl.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  showScreen(name);
}

// ═══════════════════════════════════════════════
// SCREEN: ÜBERSICHT
// ═══════════════════════════════════════════════

function renderOverview() {
  // Die Herocard „Heute" der Uebersicht ist am 04.10.2026 entfallen (Leonard-Wunsch, v428).
  ensureTimerActive();

  // ─ Rueckblick auf die Vorwoche ─ (siehe `renderRueckblick`)
  renderRueckblick();

  // ─ Karte „Ziele" mit der Trainingswoche ─ (siehe `renderZiele`)
  renderZiele();
  // ─ Karte „Diese Woche" ─ (siehe `renderOvWoche`)
  renderOvWoche();
  // ─ „Heute" samt Tageszeilen ─ (siehe `renderUebersichtWoche`)
  renderUebersichtWoche();

  // ─ Trainingskalender (ganzes Kalenderjahr) ─
  renderTrainingCalendar();

}

// ─── Karte „Ziele" der Übersicht von Health (v645, Leonard-Wahl „Variante C") ───────
// Vier Zeilen: Puls, HRV, Schlaf (Werte aus dem Rahmen `health/`, `hccUebersicht.ziele()`) und
// Sport (laufende Woche aus Plan und Sessions, `_kombiTage`). Zeitraum = Zeitleiste unten.
// „Sport" (seit v650 Worte statt Emojis) ist der Filter Trainings-/Gym-/Laufwoche, der bis v644 im Titel der Karte „Trainingswoche" lag;
// er gilt nur für diese Karte. BEWUSST nicht gespeichert.
let _wochenFilter = 'beide';
const _WOCHEN_FILTER_TITEL = { beide: 'Trainingswoche', gym: 'Gymwoche', lauf: 'Laufwoche' };
// Beim Wechsel blendet nur die Trainingszeile neu ein.
function toggleWochenFilter() {
  _wochenFilter = _wochenFilter === 'beide' ? 'gym' : _wochenFilter === 'gym' ? 'lauf' : 'beide';
  _ovTag = null;
  const huelle = document.getElementById('ov-ziele');
  _neuZeichnenEinblenden('woche', huelle, () => huelle ? [...huelle.querySelectorAll('.zi-training')] : [], renderZiele);
}

// ─── Tagesauswahl in der Karte „Ziele" ─────
// Ein Tipp auf einen Tag klappt seine Werte auf, ein zweiter Tipp oder der Filterwechsel wieder zu.
// Künftige Tage haben keine Werte und reagieren nicht. „Heute" steht seit v649 auf der Übersicht von
// FitTrack und folgt der Auswahl nicht mehr. BEWUSST nicht gespeichert.
let _ovTag = null;

// ═══════════════════════════════════════════════
// WOCHENRUECKBLICK (27.09.2026, Leonard-Wunsch)
// ═══════════════════════════════════════════════
// Ab Montag steht ueber der Wochenkarte der Uebersicht eine Karte mit der Bilanz der VORWOCHE:
// Gym-Einheiten gegen den Plan, Volumen gegen die Woche davor, Laeufe und Kilometer gegen den
// Laufplan, neue Bestleistungen. Ein ✕ blendet sie aus, bis die naechste Woche vorbei ist.
// Gemerkt wird nur, WELCHE Woche ausgeblendet wurde (`ft_rueckblick_zu`, Montag als
// 'YYYY-MM-DD'). Eine reine Anzeige-Einstellung dieses Geraets — NICHT in der Drive-Sicherung.
// Ohne irgendetwas Geplantes oder Absolviertes in der Vorwoche erscheint keine Karte.
const RUECKBLICK_KEY = 'ft_rueckblick_zu';

function _rueckblickMontag() {
  const mo = _laufWochenMontag(new Date());
  mo.setDate(mo.getDate() - 7);
  return mo;
}

// Zahlen der Woche ab Montag `mo`. „Geplant" rechnet wie der Kalender: Gymtage aus dem Plan,
// der den Tag abdeckte (auch archivierte), Lauftage aus allen Laufplaenen. Nachgetragene Tage
// ohne Aufzeichnung zaehlen als Einheit, bringen aber kein Volumen.
function wochenRueckblick(mo) {
  const tage = Array.from({ length: 7 }, (_, i) => { const d = new Date(mo); d.setDate(mo.getDate() + i); return d; });
  const keys = new Set(tage.map(d => _dayKeyOf(d.getTime())));
  const vorMo = new Date(mo); vorMo.setDate(mo.getDate() - 7);
  const ws = DB.getWorkouts();
  const woche = ws.filter(w => keys.has(_dayKeyOf(w.startTs)));
  const vorwoche = ws.filter(w => w.startTs >= vorMo.getTime() && w.startTs < mo.getTime());
  const mitEinheit = new Set(woche.map(w => _dayKeyOf(w.startTs)));
  const nachgetragen = DB.getManualDays().filter(k => keys.has(k) && !mitEinheit.has(k)).length;
  const planIndex = _calPlanIndex();
  const laufPlan = runGeplanteTage();
  const laufGeplant = [...keys].map(k => laufPlan[k]).filter(Boolean);
  const laeufe = DB.getRuns().filter(l => keys.has(l.date));
  // Je Uebung nur die hoechste neue Bestleistung der Woche (zwei Einheiten, zwei Rekorde).
  const bestleistungen = {};
  woche.forEach(w => (w.prs || []).forEach(p => {
    const alt = bestleistungen[p.exId];
    if (!alt || p.weight > alt.weight) bestleistungen[p.exId] = { name: uebungsName(p.exId, p.name), weight: p.weight };
  }));
  const volumen = (liste) => liste.reduce((sum, w) => sum + calcVolume(w), 0);
  return {
    gym: { absolviert: woche.length + nachgetragen, geplant: tage.filter(d => _calPlanInfo(d, planIndex).planned).length },
    volumen: volumen(woche),
    volumenVorwoche: volumen(vorwoche),
    lauf: {
      absolviert: laeufe.length,
      geplant: laufGeplant.length,
      km: laeufe.reduce((sum, l) => sum + (l.km || 0), 0),
      kmGeplant: laufGeplant.reduce((sum, g) => sum + ((g.einheit && g.einheit.km) || 0), 0),
    },
    bestleistungen: Object.values(bestleistungen).sort((a, b) => b.weight - a.weight),
  };
}

// ABSCHNITT STATT KARTENKOPF (v570, Leonard-Wunsch, ganze App): Der Kopf einer gerade
// gezeichneten Karte wandert als Abschnittskopf UEBER die Karte — dieselbe Bauform wie in den
// Gym-/Laufplan-Detailansichten (`.mehr-section` > `.mehr-section-kopf` + Karte). Die Knoten
// werden VERSCHOBEN, nicht neu gebaut: Ids und Klick-Handler (Filter, Aufklappen, zurueck zur
// Woche) bleiben erhalten. Ist `kopf` ein Kopf-Behaelter (`.chart-card-v2-head`, `.ppv-head`),
// wandern seine Kinder, sonst das Element selbst. Wird die Karte neu gezeichnet, entsteht der
// Abschnitt neu — die Aufrufer zeichnen immer den ganzen Behaelter.
function _alsAbschnitt(karte, kopf) {
  if (!karte || !karte.parentNode || karte.parentNode.classList.contains('mehr-section')) return;
  const sek = document.createElement('div');
  sek.className = 'mehr-section';
  const k = document.createElement('div');
  k.className = 'mehr-section-kopf abschnitt-kopf';
  if (kopf) {
    if (kopf.matches('.chart-card-v2-head, .ppv-head')) { while (kopf.firstChild) k.appendChild(kopf.firstChild); kopf.remove(); }
    else k.appendChild(kopf);
  }
  karte.parentNode.insertBefore(sek, karte);
  sek.appendChild(k);
  sek.appendChild(karte);
  karte.classList.add('abschnitt-karte');
}

function renderRueckblick() {
  const el = document.getElementById('ov-rueckblick');
  if (!el) return;
  const mo = _rueckblickMontag();
  let ausgeblendet = null;
  try { ausgeblendet = localStorage.getItem(RUECKBLICK_KEY); } catch {}
  if (ausgeblendet === _dayKeyOf(mo.getTime())) { el.innerHTML = ''; return; }
  const r = wochenRueckblick(mo);
  const gymDa = r.gym.geplant > 0 || r.gym.absolviert > 0;
  const laufDa = r.lauf.geplant > 0 || r.lauf.absolviert > 0;
  if (!gymDa && !laufDa) { el.innerHTML = ''; return; }

  const kachel = (wert, label, zusatz) =>
    `<div class="hd-stat"><b>${wert}</b><span>${label}</span>${zusatz ? `<i class="rb-zusatz">${zusatz}</i>` : ''}</div>`;
  const anteil = (a, g) => g ? `${a}/${g}` : `${a}`;
  const kacheln = [];
  if (gymDa) {
    let trend = '';
    if (r.volumenVorwoche > 0 && r.volumen > 0) {
      const pct = Math.round((r.volumen - r.volumenVorwoche) / r.volumenVorwoche * 100);
      trend = `${pct > 0 ? '+' : pct < 0 ? '−' : '±'}${Math.abs(pct)}\u00A0% zur Vorwoche`;
    }
    kacheln.push(kachel(anteil(r.gym.absolviert, r.gym.geplant), 'Gym'));
    kacheln.push(kachel(fmtVol(r.volumen), 'Volumen', trend));
  }
  if (laufDa) {
    kacheln.push(kachel(anteil(r.lauf.absolviert, r.lauf.geplant), 'Läufe'));
    kacheln.push(kachel(fmtKm(r.lauf.km), 'Gelaufen', r.lauf.kmGeplant ? `von ${fmtKm(r.lauf.kmGeplant)}` : ''));
  }
  const prs = r.bestleistungen.length
    ? `<div class="rb-pr">🏆 ${r.bestleistungen.map(p => `${escapeHtml(p.name)} <strong>${fmtKg(p.weight)}\u00A0kg</strong>`).join(' · ')}</div>`
    : '';
  el.innerHTML = `<div class="chart-card-v2 rb-karte">
      <div class="chart-card-v2-head">
        <div class="chart-card-v2-title">Letzte Woche <span class="rb-datum">${_laufWochenSpanne(mo)}</span></div>
        <button type="button" class="rb-zu" onclick="rueckblickAusblenden()" aria-label="Rückblick ausblenden">✕</button>
      </div>
      <div class="hd-stats rb-kacheln">${kacheln.join('')}</div>
      ${prs}
    </div>`;
  const rb = el.querySelector('.rb-karte');
  _alsAbschnitt(rb, rb.querySelector(':scope > .chart-card-v2-head'));   // v570
}

function rueckblickAusblenden() {
  try { localStorage.setItem(RUECKBLICK_KEY, _dayKeyOf(_rueckblickMontag().getTime())); } catch {}
  _zeileWegKlappen(document.querySelector('#ov-rueckblick .mehr-section')).then(renderRueckblick);
}

// Laufende Woche, je Tag der Zustand von Gym (`g`) und Lauf (`l`): 'erledigt' | 'verschoben' | 'offen' | ''.
function _kombiTage() {
  // ── Gym ──
  const gp = getActivePlan();
  const gymTage = [];
  const weekDone = getCurrentWeekDays();
  const rest = gp && _istRestWoche(gp, new Date());   // v559
  const byId = {}; if (gp) resolvePlanDays(gp).forEach(d => { byId[d.id] = d; });
  const wp = !gp ? [] : (gp.weekPlan && gp.weekPlan.length) ? gp.weekPlan : DEFAULT_WEEKPLAN;
  for (let i = 0; i < 7; i++) {
    const d = (!rest && wp[i] && wp[i].planDayId) ? byId[wp[i].planDayId] : null;
    // „Erledigt" haengt am TAG, nicht am Plan — auch ohne Plan zaehlt eine Session. `verschoben` heisst:
    // Die hier geplante Einheit lief an einem anderen Tag dieser Woche.
    gymTage[i] = { geplant: !!d, erledigt: !!(weekDone[i] && weekDone[i].dayDone),
                   verschoben: !!(gp && weekDone[i] && weekDone[i].verschoben) };
  }
  // ── Lauf ──
  const rp = runPlanAktiv();
  const gelaufen = {};
  (runWochenStatus().gelaufen || []).forEach(l => {
    const [y, m, d] = l.date.split('-').map(Number);
    gelaufen[(new Date(y, m - 1, d).getDay() + 6) % 7] = true;
  });
  const laufVerschoben = rp ? runVerschobeneTage() : {};
  const zustand = t => t.erledigt ? 'erledigt' : t.verschoben ? 'verschoben' : t.geplant ? 'offen' : '';
  return gymTage.map((g, i) => ({ g: zustand(g),
    l: zustand({ geplant: !!(rp && (rp.runDays || []).includes(i)), erledigt: !!gelaufen[i],
                 verschoben: !!(laufVerschoben[i] && !gelaufen[i]) }) }));
}
// Ein Tag als Zeichen: eine Sportart fuellt das Quadrat, beide teilen es DIAGONAL (oben links Gym, unten
// rechts Lauf); gefuellt = absolviert, Umriss = geplant, verschoben = hellgraues Quadrat, nichts = rund.
function _kombiZeichen(g, l) {
  const teil = (sport, z) => (z && z !== 'verschoben') ? `<i class="kt ${sport} ${z}"></i>` : '';
  return `<span class="ppv-k-dot${g || l ? ' hat' : ''}${g && l ? ' geteilt' : ''}">${teil('gym', g)}${teil('lauf', l)}</span>`;
}

// ─── Karte „Diese Woche" der Übersicht von FitTrack (v650, Leonard-Wunsch; bis v644 „Trainingswoche") ───
// Je Wochentag ein Zeichen: beide Sportarten zusammen, nur der Gymplan oder nur der Laufplan (dann mit
// „Woche N / M"). Ein Tipp auf den Titel schaltet weiter. Eigener Filter, unabhängig von der Karte „Ziele";
// BEWUSST nicht gespeichert.
let _ovWochenFilter = 'beide';
const _OV_WOCHEN_TITEL = { beide: 'Diese Woche', gym: 'Diese Woche · Gym', lauf: 'Diese Woche · Laufen' };
function toggleOvWochenFilter() {
  _ovWochenFilter = _ovWochenFilter === 'beide' ? 'gym' : _ovWochenFilter === 'gym' ? 'lauf' : 'beide';
  const huelle = document.getElementById('ov-woche');
  _neuZeichnenEinblenden('ov-woche', huelle, () => huelle ? [...huelle.querySelectorAll('.plan-card-v2 > *')] : [], renderOvWoche);
}
function renderOvWoche() {
  const el = document.getElementById('ov-woche');
  if (!el) return;
  const heute = (new Date().getDay() + 6) % 7;
  if (_ovWochenFilter === 'gym') {
    const p = getActivePlan();
    el.innerHTML = p ? buildPlanCard(p, false, false, true, true)
      : `<div class="plan-card-v2" onclick="setPlansView('plans');wischeZuTab('plans')" style="cursor:pointer">
          <div class="ppv-name leer">Kein aktiver Gymplan</div>
          <div class="ppv-meta">Tippe, um einen Plan anzulegen oder zu aktivieren.</div>
        </div>`;
  } else if (_ovWochenFilter === 'lauf') {
    el.innerHTML = buildRunPlanCard(runPlanAktiv() ? false : null);
  } else {
    el.innerHTML = `<div class="plan-card-v2 ppv-kombi karte-inert">
      <div class="ppv-k-reihe ppv-k-labels">${WOCHENTAGE_KURZ.map(l => `<span>${l}</span>`).join('')}</div>
      <div class="ppv-k-reihe">${_kombiTage().map((t, i) =>
        `<div class="ppv-k-col${i === heute ? ' today' : ''}">${_kombiZeichen(t.g, t.l)}</div>`).join('')}</div>
    </div>`;
  }
  const karte = el.querySelector('.plan-card-v2');
  karte.querySelector(':scope > .ppv-head')?.remove();   // Planname: Der Titel steht über der Karte
  const titel = document.createElement('button');
  titel.type = 'button';
  titel.className = 'cal-filter-btn';
  titel.textContent = _OV_WOCHEN_TITEL[_ovWochenFilter];
  titel.setAttribute('aria-label', titel.textContent + ' – zwischen Gym, Laufen und beidem umschalten');
  titel.onclick = toggleOvWochenFilter;
  karte.prepend(titel);
  _alsAbschnitt(karte, titel);
}

const ZIELE_CACHE_KEY = 'ft_ziele_cache';   // reine Anzeige, nicht in der Sicherung
const ZIELE_ZEILEN = [['restHR', 'Puls'], ['hrv', 'HRV'], ['sleepTotal', 'Schlaf']];
let _zieleSpalte = null;      // aufgeklappte Spalte ausserhalb der laufenden Woche
function _hcc() { try { return _healthRahmen()?.contentWindow?.hccUebersicht || null; } catch { return null; } }
function _zieleModell() {
  const mo = _laufWochenMontag(new Date());
  const tage = WOCHENTAGE_KURZ.map((_, i) => { const d = new Date(mo); d.setDate(mo.getDate() + i); return _dayKeyOf(d.getTime()); });
  let m = null;
  try { m = _hcc()?.ziele() || null; } catch (e) { console.warn('[Ziele]', e); }
  if (m && m.art === 'zeitraum') return m;
  if (m && m.tage[0] !== tage[0]) return m;
  if (m) {
    try { localStorage.setItem(ZIELE_CACHE_KEY, JSON.stringify({ mo: tage[0], restHR: m.restHR, hrv: m.hrv, sleepTotal: m.sleepTotal })); } catch {}
  } else {
    // Rahmen noch nicht geladen oder nie angemeldet: letzter bekannter Stand dieser Woche, sonst leere Kreise.
    let c = null; try { c = JSON.parse(localStorage.getItem(ZIELE_CACHE_KEY)); } catch {}
    m = c && c.mo === tage[0] ? c : {};
  }
  return { ...m, art: 'woche', tage, kopf: m.kopf || '', laufend: true };
}
function renderZiele(bewegen) {
  const el = document.getElementById('ov-ziele');
  if (!el) return;
  const m = _zieleModell();
  const woche = m.art === 'woche';
  const heute = _dayKeyOf(Date.now());
  const spalten = woche ? m.tage.map((t, i) => ({ key: t, label: WOCHENTAGE_KURZ[i], titel: WOCHENTAGE_LANG[i], leer: t > heute })) : m.spalten;
  let wahl;
  if (m.laufend) wahl = _ovTag == null || spalten[_ovTag].leer ? -1 : _ovTag;
  else { wahl = spalten.findIndex(s => s.key === _zieleSpalte); if (wahl < 0) _zieleSpalte = null; }
  const n = spalten.length;
  const kreis = v => v == null || v === 'leer' ? 'leer' : v === 'an' || v >= 100 ? 'an' : v === 'aus' || v <= 0 ? 'aus' : 'teil';
  const platz = (zeile, i) => `grid-area:${zeile}/${i + 2}`;   // fester Platz, sonst verdrängen die Felder die Zellen
  const punkte = (zeile, werte, cls) => spalten.map((s, i) => { const v = werte ? werte[i] : null, k = kreis(v);
    return `<span class="zi-zelle ${cls}" style="${platz(zeile, i)}"><i class="zi-kreis ${k}"${k === 'teil' ? ` style="--anteil:${v}"` : ''}></i></span>`; }).join('');
  const kombi = m.laufend ? _kombiTage() : null;
  // Nur mit der Uhr aufgezeichnet: zählt für das Ziel und in vergangenen Wochen, also auch hier.
  if (kombi && m.training) kombi.forEach((t, i) => { if (m.training[i].gym) t.g = 'erledigt'; if (m.training[i].lauf) t.l = 'erledigt'; });
  const training = !woche ? punkte(5, m.training, 'zi-training zi-train')
    : spalten.map((s, i) => { const t = kombi ? kombi[i] : { g: m.training[i].gym ? 'erledigt' : '', l: m.training[i].lauf ? 'erledigt' : '' };
        return `<span class="zi-zelle zi-training" style="${platz(5, i)}">${_kombiZeichen(_wochenFilter === 'lauf' ? '' : t.g, _wochenFilter === 'gym' ? '' : t.l)}</span>`; }).join('');
  const felder = spalten.map((s, i) => {
    const an = i === wahl, h = woche && s.key === heute;
    return an || h ? `<span class="zi-feld" style="grid-column:${i + 2}"></span>` : '';
  }).join('');
  const tipps = spalten.map((s, i) => s.leer ? '' :
    `<button type="button" class="zi-tipp" style="grid-column:${i + 2}" onclick="tippeZielSpalte(${i})" aria-pressed="${i === wahl}" aria-label="${escapeHtml(s.titel)}"></button>`).join('');
  const detailKey = wahl >= 0 ? spalten[wahl].key : null;
  let detail = '';
  if (detailKey) { try { detail = _hcc()?.detail(detailKey) || ''; } catch (e) { console.warn('[Ziele]', e); } }
  const filter = _WOCHEN_FILTER_TITEL[_wochenFilter];
  const kopf = [woche && _wochenFilter !== 'beide' ? filter : '', m.kopf].filter(Boolean).join(' · ');
  const alt = el.querySelector('.zi-detail');
  const altHoehe = alt ? alt.getBoundingClientRect().height : 0;
  el._zieleSpalten = spalten; el._zieleLaufend = !!m.laufend;
  const zeichnen = d => { el.innerHTML = `<div class="mehr-section">
    <div class="mehr-section-kopf abschnitt-kopf"><h3 class="chart-card-v2-title">Ziele</h3><span class="rb-datum">${escapeHtml(kopf)}</span></div>
    <div class="chart-card-v2 abschnitt-karte zi-karte">
      <div class="zi-raster" style="--zi-n:${n}">
        ${felder}${spalten.map((s, i) => `<span class="zi-tag${n > 7 ? ' eng' : ''}" style="${platz(1, i)}">${escapeHtml(s.label)}</span>`).join('')}
        ${ZIELE_ZEILEN.map(([k, name], z) => `<span class="zi-name zi-${k}" style="grid-area:${z + 2}/1">${name}</span>${punkte(z + 2, m[k], 'zi-' + k)}`).join('')}
        <button type="button" class="zi-name zi-filter zi-train" style="grid-area:5/1" onclick="toggleWochenFilter()" aria-label="Sport, ${filter} – zwischen Gym, Läufen und beidem umschalten">Sport</button>${training}
        ${tipps}
      </div>
      ${d ? `<div class="zi-detail">${d}</div>` : ''}
    </div>
  </div>`; };
  const nr = ++_zieleNr;
  if (bewegen && !detail && alt && el.clientWidth) {
    // Zuklappen: Werte bleiben stehen, bis die Bewegung durch ist.
    zeichnen(alt.innerHTML);
    const d = el.querySelector('.zi-detail'); d.style.overflow = 'hidden';
    _boxFahren(d, altHoehe, 0, () => { if (nr === _zieleNr) zeichnen(''); });
  } else {
    zeichnen(detail);
    const d = el.querySelector('.zi-detail');
    if (bewegen && d && !alt && el.clientWidth) { d.style.overflow = 'hidden'; _boxFahren(d, 0, d.getBoundingClientRect().height, () => { d.style.overflow = ''; }); }
  }
}
let _zieleNr = 0;
function tippeZielSpalte(i) {
  const el = document.getElementById('ov-ziele');
  const s = el && el._zieleSpalten && el._zieleSpalten[i];
  if (!s) return;
  if (el._zieleLaufend) _ovTag = _ovTag === i ? null : i;
  else _zieleSpalte = _zieleSpalte === s.key ? null : s.key;
  renderZiele(true);
}

// Die Ausrichtung der Ruhetag-Karte an der Wochenplan-Karte (`_ruhetagHeroAusrichten` /
// `_ruhetagHeroEinrichten`) ist am 06.09.2026 mit der Ruhetag-Karte selbst entfallen: Die
// Herocard „Heute" hat kein Symbol mehr, das auf einen Knopf auszurichten waere.

// Der Hinweis „Dein Plan endet in N Tagen" samt `extendActivePlan` ist am 06.09.2026
// ersatzlos entfallen (Leonard-Wunsch) — mit ihm die Karte `#ov-plan-end-notice`.

// Der Sicherungs-Chip im Kopf der Uebersicht (`renderBackupLine`, `#ov-backup-line`) ist am
// 09.11.2026 entfallen (v549, Leonard-Wunsch). Der Stand steht in den Einstellungen (Cloud-Sync).

// Einmaliger Hinweis, wenn nach zehn Einheiten immer noch keine Sicherung eingerichtet ist.
function maybePromptBackup() {
  if (driveIsEnabled()) return;
  if (localStorage.getItem('ft_backup_prompted') === '1') return;
  if (DB.getWorkouts().length < 10) return;
  localStorage.setItem('ft_backup_prompted', '1');
  setTimeout(() => {
    confirmAction('Deine Gym Sessions sichern?',
      'Du hast inzwischen zehn Gym Sessions aufgezeichnet. Sie liegen bisher nur auf diesem Gerät — beim Zurücksetzen des Browsers oder einem Gerätewechsel wären sie weg. Sicherung über Google Drive jetzt einrichten?',
      () => showScreen('mehr'),
      { confirmLabel: 'Einrichten' });
  }, 900);
}

// ─── Gym-Karten im Tab „Stats" von Health (v650, Leonard-Wunsch; vorher eigene Seite im Plan-Tab) ───
// FitTrack liefert die Inhalte, `health/app.js` setzt sie in seine Karten (`ftGymKarten`). KEIN `onclick`: Die
// Schutzregel (CSP) des Rahmens verbietet es. Tipp-Ziele tragen `data-ft`, der Rahmen ruft damit `statsTipp`.
// `imZeitraum(tag)` = Zeitleiste; gilt nur für die Muskelgruppen, Bestleistungen und letzte Sessions zeigen alles.
let _statsSeite = 'gym';
function statsSeiteLesen() { return _statsSeite; }
function setStatsSeite(k) {
  if (k === _statsSeite) return;
  _statsSeite = k;
  seitenleisteAktualisieren();
  try { _healthRahmen()?.contentWindow?.hccStats?.seite(k); } catch (e) { console.warn('[Stats]', e); }
}
function statsGymTeile(imZeitraum) {
  const ws = DB.getWorkouts();
  const leer = t => `<p class="ft-leer">${t}</p>`;
  const auswahl = imZeitraum ? ws.filter(w => imZeitraum(_dayKeyOf(w.startTs))) : ws;
  const prs = getAllPRs().slice(0, 10);
  // Tagname aus dem GLOBALEN Tag-Store — der Tag kann in irgendeinem Plan oder nur in der Bibliothek liegen.
  const tage = DB.getTrainingDays();
  return {
    muskeln: muskelKarteHTML(calcMuscleVolume(auswahl)) || leer(ws.length ? 'Keine Gym Sessions im Zeitraum' : 'Noch keine Gym Sessions'),
    prs: prs.map((pr, i) => prHTML(pr, i + 1)).join('') || leer('Noch keine Bestleistungen'),
    sessions: ws.slice(0, 3).map((w, i) => `<div class="sess-v2-row" data-ft="session" data-nr="${i}" role="button">
      <div class="sess-v2-info">
        <div class="sess-v2-name">${pd(escapeHtml(_einheitName(w, tage)))}</div>
        <div class="sess-v2-meta">${fmtDateShort(w.startTs)} • ${fmtDur(w.duration)}</div>
      </div>
      <div class="sess-v2-arrow">›</div>
    </div>`).join('') || leer('Noch keine Gym Sessions'),
  };
}
function statsTipp(d) {
  if (d.ft === 'session') showHistDetail(+d.nr);
  else if (d.ft === 'pr') showHistDetailForEx(d.id, +d.ts || 0);
  else if (d.ft === 'figur') oeffneFigur(d.ex);
  else if (d.ft === 'info') openModal('modal-muscle-info');
}

// Keep the active-session timer running across tabs (but not while paused).
function ensureTimerActive() {
  syncWorkoutActiveUI();
  const wo = DB.getActive();
  const shouldRun = !!wo && !wo.paused;
  if (shouldRun && !timerInterval) startTimer();
  if (!shouldRun && timerInterval) stopTimer();
}

// ═══════════════════════════════════════════════
// STARTING A WORKOUT
// ═══════════════════════════════════════════════

// Build sets for a fresh workout exercise: copy from last workout per-set, fall back to targetReps
// ─── Pro-Satz-Ziele (Plan) ──────────────────────────────────────────────
// Ein Plan-/Bibliotheks-Tag-Übungseintrag speichert seine Ziele pro Satz in pe.sets =
// [{reps, weight}, …] (weight als String, '' = leer). Für Abwärtskompatibilität bleiben die
// Skalare targetSets/targetReps/targetWeight in Sync (= sets.length / sets[0]). peSets()
// leitet bei alten Einträgen ohne pe.sets lazy aus den Skalaren ab (ohne zu persistieren).
function peSets(pe) {
  if (Array.isArray(pe.sets) && pe.sets.length) return pe.sets;
  const n = Math.max(1, pe.targetSets || 1);
  const reps = String(pe.targetReps != null ? pe.targetReps : 8);
  const w = (pe.targetWeight != null && pe.targetWeight !== '') ? String(pe.targetWeight) : '';
  return Array.from({ length: n }, () => ({ reps, weight: w }));
}
function _syncPeScalars(pe) {
  if (!Array.isArray(pe.sets) || !pe.sets.length) return;
  pe.targetSets = pe.sets.length;
  pe.targetReps = parseInt(pe.sets[0].reps) || 1;
  const w0 = pe.sets[0].weight;
  if (w0 !== '' && w0 != null && !isNaN(parseFloat(w0))) pe.targetWeight = parseFloat(w0);
}

// Baut die Workout-Sätze für eine Übung. Priorität pro Satz: letztes Workout → Plan-Ziel (pro Satz)
// → letztes Max → leer. `planSets` = peSets(pe) (Pro-Satz-Plan-Ziele).
function buildSetsForExercise(exId, planSets) {
  const last = getLastExData(exId);
  const sets = (Array.isArray(planSets) && planSets.length) ? planSets : [{ reps: '8', weight: '' }];
  return sets.map((pt, idx) => {
    const lastSet = last && last.sets && last.sets[idx];
    let weight = '';
    if (lastSet && lastSet.weight) weight = String(lastSet.weight);
    else if (pt.weight) weight = String(pt.weight);
    else if (last) weight = String(last.maxWeight);
    return {
      weight,
      reps: (lastSet && lastSet.reps) ? String(lastSet.reps) : String(pt.reps),
      done: false,
    };
  });
}

// Passt die Satzanzahl eines Plan-Übungseintrags an die tatsächlich trainierten Sätze an.
// Zusätzliche Sätze übernehmen die trainierten Werte, überzählige fallen weg.
// Gibt true zurück, wenn sich etwas geändert hat.
function _setzeSatzanzahl(pe, trainierteSaetze) {
  const base = peSets(pe).map(s => ({ ...s }));
  const before = base.length;
  const after = trainierteSaetze.length;
  if (before === after) return false;
  if (after > before) {
    for (let i = before; i < after; i++) {
      const s = trainierteSaetze[i] || {};
      base.push({
        reps: String(s.reps || (base[base.length - 1] || {}).reps || '8'),
        weight: String(s.weight != null ? s.weight : ''),
      });
    }
    pe.sets = base;
  } else {
    pe.sets = base.slice(0, after);
  }
  _syncPeScalars(pe);
  return true;
}

// Einmalige Nachführung: Trainingstage, deren Satzanzahl noch von vor der automatischen
// Übernahme stammt, an die letzte tatsächlich absolvierte Einheit angleichen. Ohne das
// zeigte die Vorschau weiter die alte Planzahl (z. B. 2), obwohl zuletzt 3 Sätze
// trainiert wurden — die Übernahme greift sonst erst ab der nächsten Einheit.
function migrateSetCountsFromHistory() {
  if (localStorage.getItem('ft_setcounts_synced') === '1') return;
  const days = DB.getTrainingDays();
  let geaendert = false;
  days.forEach(day => {
    (day.exercises || []).forEach(pe => {
      const last = getLastExData(pe.exId);
      if (!last || !Array.isArray(last.sets) || !last.sets.length) return;
      if (_setzeSatzanzahl(pe, last.sets)) geaendert = true;
    });
  });
  if (geaendert) DB.saveTrainingDays(days);
  localStorage.setItem('ft_setcounts_synced', '1');
}

// Übernimmt die TATSÄCHLICHE Satzanzahl einer abgeschlossenen Einheit in den Trainingstag.
// Ohne das startet die nächste Einheit wieder mit der ursprünglich geplanten Anzahl — wer
// dauerhaft einen Satz mehr macht, müsste ihn jedes Mal neu hinzufügen.
// Achtung: Trainingstage sind GETEILT — die Änderung wirkt in allen Plänen, die den Tag
// referenzieren. Das ist dieselbe Regel, nach der auch im Training hinzugefügte Übungen
// im Trainingstag landen (addExToWorkout).
// Rückgabe: Liste der Änderungen für die Abschlussansicht.
function syncSetCountsToPlanDay(planDayId, exercises) {
  if (!planDayId) return [];
  const days = DB.getTrainingDays();
  const day = days.find(d => d.id === planDayId);
  if (!day || !Array.isArray(day.exercises)) return [];

  const changes = [];
  exercises.forEach(we => {
    if (we.skipped || !Array.isArray(we.sets) || !we.sets.length) return;
    const pe = day.exercises.find(p => p.exId === (we.exId || we.id));
    if (!pe) return;
    const before = peSets(pe).length;
    const after = we.sets.length;
    if (!_setzeSatzanzahl(pe, we.sets)) return;
    changes.push({ name: uebungsName(we.exId || we.id, we.name), before, after });
  });

  if (changes.length) DB.saveTrainingDays(days);
  return changes;
}

// ─── Plan ↔ Active-Workout Sync ───────────────────────
// Wenn der Plan eines Trainingstags mutiert wird (Übung hinzufügen/entfernen,
// targetSets/targetReps ändern, etc.) UND gerade ein aktives Workout läuft, das
// auf genau diesen Trainingstag verweist, werden die Plan-Änderungen auf das
// aktive Workout angewendet.
//
// Regeln (per User-Entscheidung):
// • Neue Plan-Übung → ans Ende des aktiven Workouts anhängen
// • Plan-Übung entfernt → aus aktivem Workout auch entfernen (Confirm bei Daten via
//   confirmActiveWorkoutDataLoss vor dem Entfernen)
// • targetSets erhöht → fehlende Sätze anhängen. Verringert → nichts ändern (Schutz)
// • targetReps → wird übernommen (cosmetic, beeinflusst nur künftige Sätze)
// • Reihenfolge im Plan ändert sich → aktive Reihenfolge bleibt unberührt
function syncActiveWorkoutWithPlanDay(planDayId) {
  const wo = DB.getActive();
  if (!wo || wo.planDayId !== planDayId) return;
  const plan = DB.getPlan();
  const planDay = plan.find(d => d.id === planDayId);
  if (!planDay) return;

  const planExIds = new Set(planDay.exercises.map(pe => pe.exId));
  // 1) Übungen aus aktivem Workout entfernen, die nicht mehr im Plan sind
  // (`zusatz` = nur in dieser Session hinzugefuegt, siehe `addExToWorkout` — die bleibt stehen)
  wo.exercises = wo.exercises.filter(ae => ae.zusatz || planExIds.has(ae.exId));

  // 2) Existierende Übungen updaten (targetReps + Sätze auffüllen, nie kürzen)
  const activeMap = {};
  wo.exercises.forEach(ae => { activeMap[ae.exId] = ae; });
  for (const pe of planDay.exercises) {
    const ae = activeMap[pe.exId];
    if (!ae) continue;
    ae.targetReps = pe.targetReps;
    if (pe.targetSets > ae.targetSets) {
      const diff = pe.targetSets - ae.targetSets;
      const newSets = Array.from({length: diff}, () => ({
        weight: pe.targetWeight ? String(pe.targetWeight) : '',
        reps: String(pe.targetReps),
        done: false,
      }));
      ae.sets = ae.sets.concat(newSets);
      ae.targetSets = pe.targetSets;
    }
  }

  // 3) Neue Übungen aus dem Plan anhängen
  const activeIds = new Set(wo.exercises.map(ae => ae.exId));
  for (const pe of planDay.exercises) {
    if (activeIds.has(pe.exId)) continue;
    const ex = getEx(pe.exId);
    if (!ex) continue;
    wo.exercises.push({
      exId: pe.exId, id: pe.exId, name: ex.name,
      targetSets: pe.targetSets, targetReps: pe.targetReps,
      sets: buildSetsForExercise(pe.exId, peSets(pe)),
      notes: '', done: false,
    });
  }

  DB.saveActive(wo);
  if (currentScreen === 'workouts') renderWorkoutsScreen();
}

// Vor dem Entfernen einer/mehrerer Übungen aus dem Plan checken, ob im aktiven
// Workout (falls vorhanden + gleicher Trainingstag) bereits Daten zu diesen
// Übungen eingetragen wurden. Falls ja → Bestätigungs-Dialog vor dem Löschen.
function confirmActiveWorkoutDataLoss(planDayId, exIdsToRemove, onConfirm) {
  const wo = DB.getActive();
  if (!wo || wo.planDayId !== planDayId) { onConfirm(); return; }
  const ids = new Set(exIdsToRemove);
  const affected = wo.exercises.filter(ae => {
    if (!ids.has(ae.exId)) return false;
    return (ae.sets || []).some(s => s.weight || s.reps);
  });
  if (!affected.length) { onConfirm(); return; }
  const names = affected.map(ae => `„${ae.name}"`).join(', ');
  confirmAction(
    'Übung mit eingetragenen Daten entfernen?',
    `${names} hat in der laufenden Gym Session schon eingetragene Sätze. Beim Entfernen aus dem Plan wird die Übung auch aus der laufenden Gym Session gestrichen — die Daten gehen verloren. Trotzdem entfernen?`,
    onConfirm,
    { danger: true, confirmLabel: 'Entfernen' }
  );
}

function startWorkout(dayId) {
  if (DB.getActive()) {
    confirmAction('Es läuft bereits eine Gym Session',
      'Es läuft noch eine Gym Session. Neu starten? Die aktuelle wird verworfen.',
      () => { stopTimer(); stopRestTimer(); DB.clearActive(); _doStartWorkout(dayId); },
      { danger: true, confirmLabel: 'Neu starten' }
    );
    return;
  }
  _doStartWorkout(dayId);
}

function _doStartWorkout(dayId) {
  // Workout-Start: Card-Collapse-State zuruecksetzen, damit keine Reste vom letzten Workout uebrig sind
  if (typeof expandedAexIds !== 'undefined') expandedAexIds.clear();
  // Workout-Start läuft immer auf den aktiven Plan (nicht den Edit-Kontext)
  const active = getActivePlan();
  if (!active) { showToast('Kein aktiver Gymplan'); return; }
  const plan = active.trainingDays;
  const day = plan.find(d => d.id === dayId);
  // Start AUSSERHALB des Trainings-Tabs (Uebersicht): Der Tab wird zuerst noch im NORMALEN
  // Zustand des heutigen Tags gezeichnet — so wischt er mit „Einheit starten" herein, und beim
  // Ankommen laeuft der Uebergang in den aktiven Modus (Leonard-Entscheidung 15.09.2026).
  // MUSS vor `DB.saveActive` stehen, sonst zeichnete er schon die laufende Einheit.
  const vonAussen = _woStartVorbereiten();

  const exercises = (day ? day.exercises : []).map(pe => {
    const ex = getEx(pe.exId);
    if (!ex) return null;
    return {
      exId: pe.exId,
      id: pe.exId,
      name: ex.name,
      targetSets: pe.targetSets,
      targetReps: pe.targetReps,
      sets: buildSetsForExercise(pe.exId, peSets(pe)),
      notes: '',
      done: false
    };
  }).filter(Boolean);

  // dayIdx = Wochentag, an dem TATSÄCHLICH trainiert wird (0=Mo … 6=So). Ohne dieses Feld
  // wurde der Wochentag über die Trainingstag-Kennung gesucht und traf bei einem Tag, der
  // zweimal pro Woche im Plan steht (z. B. Push an Mo und Sa), immer den ersten Treffer.
  const wo = {
    id:'wo_'+Date.now(), planDayId: dayId, planDayName: day ? day.name : 'Freies Training',
    startTs: Date.now(), dayIdx: (new Date().getDay()+6) % 7, exercises,
    bw: koerpergewicht() || undefined,   // v537: Koerpergewicht dieser Gym Session
  };
  DB.saveActive(wo);
  // Erste Übung offen starten — im Training will man sofort eintragen können,
  // nicht erst zwei Mal tippen. Alle weiteren bleiben zu.
  expandedAexIds.clear();
  _aexUserClosedAll = false;
  const firstEx = exercises[0];
  if (firstEx) expandedAexIds.add(firstEx.exId || firstEx.id);
  selectedWorkoutDayIdx = wo.dayIdx;
  _woStartZeigen(vonAussen);
}

// Gemeinsamer Rahmen fuer „Einheit starten" und „Freies Training" (15.09.2026):
// `_woStartVorbereiten` VOR dem Speichern der Einheit, `_woStartZeigen` danach.
function _woStartVorbereiten() {
  const vonAussen = currentScreen !== 'workouts';
  if (vonAussen) {
    selectedWorkoutDayIdx = (new Date().getDay() + 6) % 7;
    workoutsViewMode = 'gym';
    renderWorkoutsScreen();
  }
  return vonAussen;
}
function _woStartZeigen(vonAussen) {
  workoutsViewMode = 'gym';
  _woUebergangVormerken('start');
  // Von aussen WISCHEN (der Settle zeichnet und spielt den Uebergang), auf der Seite selbst
  // genuegt das Neuzeichnen ueber `showScreen`.
  if (vonAussen) wischeZuTab('workouts'); else showScreen('workouts');
}

// ═══════════════════════════════════════════════
// ACTIVE WORKOUT
// ═══════════════════════════════════════════════

let timerInterval = null;
// ── Laufwochenplan ─────────────────────────────────────────────────
// Baugleich mit `buildPlanCard` (gleiche Klassen, gleiche Masse, gleiche Bedienung) — nur
// die Quelle ist eine andere: Lauftage statt Trainingstage, gelaufene Einheiten statt
// Krafteinheiten. Bewusst eine eigene Funktion statt eines Schalters in buildPlanCard:
// Die beiden Datenmodelle haben nichts gemeinsam ausser der Woche.
function runWochenStatus() {
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const mo = new Date(heute); mo.setDate(mo.getDate() - ((heute.getDay() + 6) % 7));
  const so = new Date(mo); so.setDate(so.getDate() + 6); so.setHours(23, 59, 59, 999);
  const gelaufen = DB.getRuns().filter(l => {
    const [y, m, d] = l.date.split('-').map(Number);
    const t = new Date(y, m - 1, d).getTime();
    return t >= mo.getTime() && t <= so.getTime();
  });
  const p = runPlanAktiv();
  return { done: gelaufen.length, planned: p ? (p.runDays || []).length : 0, mo, gelaufen };
}

// Gegenstueck zu `_verschobeneZuordnen` fuer die LAEUFE — mit einem wichtigen Unterschied:
// Ein Lauf kommt aus der Google-Tabelle und weiss NICHT, zu welchem geplanten Lauftag er
// gehoert (das Datenmodell kennt nur `runDays: [0..6]` und die gelaufenen Daten). Eine echte
// Zuordnung wie beim Gym ist damit unmoeglich; gezaehlt wird stattdessen:
// Laeufe an nicht geplanten Tagen decken offene Lauftage ab, der frueheste zuerst.
// BEWUSST nur VERGANGENE Lauftage: Beim Gym ist die Verschiebung sicher (die Einheit nennt
// ihren Trainingstag), hier ist sie geraten. Einen kuenftigen Lauftag deshalb abzuhaken,
// weil man vorher einmal zusaetzlich gelaufen ist, waere eine Behauptung — der Tag kann
// noch kommen.
// `mo` = Montag der gefragten Woche; ohne Angabe die LAUFENDE (23.09. → 26.09.2026 verallgemeinert,
// damit die Wochenliste auch beim Zurueckwischen weiss, welcher Lauftag verschoben und welcher
// wirklich verpasst ist). In einer KUENFTIGEN Woche gibt es nichts zu verschieben.
function runVerschobeneTage(mo) {
  const out = {};
  Object.keys(runVerschiebungen(mo).planNachLauf).forEach(i => { out[i] = true; });
  // Uebersprungene Lauftage stehen seit dem 15.10.2026 (v438, Leonard-Wunsch) NICHT mehr grau
  // da, sondern wie ein nicht eingehaltener Lauf: Sie zaehlen hier also nicht als verschoben.
  return out;
}

// DIE ZUORDNUNG SELBST (30.09.2026, Leonard-Meldung: Dienstagslauf am Montag vorgezogen und
// 1 km laenger gelaufen — die Liste zeigte „Mo: Nicht geplant · 10 km gelaufen" und „Di:
// verschoben", also scheinbar einen Zusatzlauf). Welcher Lauf welchen Plantag abdeckt:
//   planNachLauf[i] = j  → der geplante Tag i wurde am Tag j gelaufen
//   laufNachPlan[j] = i  → der Lauf am Tag j war der geplante Lauf vom Tag i
// Gepaart wird der Reihe nach: der frueheste freie Lauf deckt den fruehesten offenen Plantag.
// Freie Laeufe sind Laeufe an ungeplanten Tagen und jeder weitere Lauf an einem Plantag.
function runVerschiebungen(mo, geplantMap) {
  const leer = { planNachLauf: {}, laufNachPlan: {} };
  const heuteMo = _laufWochenMontag(new Date());
  const woMo = mo ? _laufWochenMontag(mo) : heuteMo;
  if (woMo.getTime() > heuteMo.getTime()) return leer;
  // Geplant ist, was an dem DATUM in einem Laufplan steht (`runGeplanteTage`) — seit dem
  // 01.10.2026 statt der Lauftage des laufenden Plans, damit auch der Kalender in vergangenen
  // Plaenen richtig zuordnet. Fuer die laufende Woche ist das dasselbe.
  geplantMap = geplantMap || runGeplanteTage();
  const geplant = [0, 1, 2, 3, 4, 5, 6].filter(i => {
    const d = new Date(woMo); d.setDate(woMo.getDate() + i);
    // Ein UEBERSPRUNGENER Lauftag ist erledigt — ein Lauf an einem anderen Tag deckt ihn nicht ab.
    const g = geplantMap[_dayKeyOf(d.getTime())];
    return !!g && !g.uebersprungen;
  });
  if (!geplant.length) return leer;
  const von = woMo.getTime(), bis = _wochenEndeMs(woMo);
  const proTag = {};
  DB.getRuns().forEach(l => {
    const [y, m, d] = l.date.split('-').map(Number);
    const t = new Date(y, m - 1, d).getTime();
    if (t < von || t > bis) return;
    const i = (new Date(t).getDay() + 6) % 7;
    proTag[i] = (proTag[i] || 0) + 1;
  });
  // Jeder geplante Tag mit eigenem Lauf verbraucht einen davon; der Rest ist frei.
  const frei = [];
  for (let j = 0; j < 7; j++) {
    const n = (proTag[j] || 0) - (geplant.includes(j) && proTag[j] ? 1 : 0);
    for (let k = 0; k < n; k++) frei.push(j);
  }
  if (!frei.length) return leer;
  // In der laufenden Woche zaehlen nur die Tage VOR heute, in einer vergangenen alle sieben.
  const grenze = woMo.getTime() === heuteMo.getTime() ? (new Date().getDay() + 6) % 7 : 7;
  const out = { planNachLauf: {}, laufNachPlan: {} };
  for (let i = 0; i < grenze && frei.length; i++) {
    if (!geplant.includes(i) || proTag[i]) continue;   // nicht geplant bzw. selbst gelaufen
    const j = frei.shift();
    out.planNachLauf[i] = j;
    if (!(j in out.laufNachPlan)) out.laufNachPlan[j] = i;
  }
  return out;
}

// Die geplante Einheit, die ein Lauf am Tag `key` erfuellt: die eigene des Tags oder — wenn der
// Lauf einen anderen Plantag abdeckt (`runVerschiebungen`) — die dieses Tags. `vonIdx` ist dann
// der Wochentag, zu dem sie eigentlich gehoerte.
function runGeplantFuerLauf(key, geplant) {
  geplant = geplant || runGeplanteTage();
  if (geplant[key]) return geplant[key];
  const [y, m, d] = key.split('-').map(Number);
  const tag = new Date(y, m - 1, d);
  const mo = _laufWochenMontag(tag);
  const i = runVerschiebungen(mo).laufNachPlan[(tag.getDay() + 6) % 7];
  if (i == null) return null;
  const plTag = new Date(mo); plTag.setDate(mo.getDate() + i);
  const g = geplant[_dayKeyOf(plTag.getTime())];
  return g ? { ...g, vonIdx: i, vonMs: plTag.getTime(), amMs: tag.getTime() } : null;
}

// Dieselbe Regel wie beim Gymplan, in Kalendertagen (siehe `_planHatBegonnen`).
function runPlanStatus(p) {
  return planStatus(p);
}

// Gegenstueck zu `buildPlanCard`. Ohne `plan` zeichnet sie den LAUFENDEN Plan (Uebersicht und
// Trainings-Tab), mit `plan` einen bestimmten — so entsteht die Liste im Plaene-Tab, in der
// nur der laufende Plan Fortschritt und Wochentagsstreifen mit Haken zeigt und alle anderen
// Statuschip und Laufzeit tragen (04.09.2026, eins zu eins wie beim Gymplan).
function buildRunPlanCard(onTap, plan, opts) {
  opts = opts || {};
  const p = plan || runPlanAktiv();
  if (!p) {
    // Die LEERE Karte bleibt immer antippbar — auch bei `onTap === false` (`false || …` faellt
    // auf das Standardziel zurueck). Sie ist eine Aufforderung („Tippe, um …"); stumm gestellt
    // stuende der Nutzer ohne Weg zum Anlegen da.
    return `<div class="plan-card-v2 run-plan" onclick="${onTap || "setPlansView('runplans');wischeZuTab('plans')"}" style="cursor:pointer">
      <div class="ppv-name leer">Kein aktiver Laufplan</div>
      <div class="ppv-meta">Tippe, um einen Laufplan anzulegen.</div>
    </div>`;
  }
  const status = runPlanStatus(p);
  const laeuft = status === 'active';
  const todayIdx = (new Date().getDay() + 6) % 7;
  // Die Zustaende gelten der LAUFENDEN Woche — bei einem beendeten oder kuenftigen Plan waeren
  // sie sinnlos, und im Plan-Tab zeigt die Karte den Plan selbst (`opts.nurPlan`, dieselbe
  // Regel wie bei `buildPlanCard`).
  const zeigtWoche = laeuft && !opts.nurPlan;
  const st = zeigtWoche ? runWochenStatus() : null;
  const gelaufenAmTag = {};
  if (st) st.gelaufen.forEach(l => {
    const [y, m, d] = l.date.split('-').map(Number);
    gelaufenAmTag[(new Date(y, m - 1, d).getDay() + 6) % 7] = true;
  });
  const verschobenTage = zeigtWoche ? runVerschobeneTage() : {};
  const strip = WOCHENTAGE_KURZ.map((label, i) => {
    const cls = ['ppv-col'];
    const geplant = (p.runDays || []).includes(i);
    if (geplant) cls.push('training');
    if (gelaufenAmTag[i]) cls.push('done');
    // Lauftag, der durch einen Lauf an einem anderen Tag abgedeckt ist (`runVerschobeneTage`).
    if (verschobenTage[i] && !gelaufenAmTag[i]) cls.push('verschoben');
    // `opts.hideToday` ist das Gegenstueck zum gleichnamigen Parameter von `buildPlanCard`
    // — die Seite „Laufplan" im Plan-Tab schaltet das Heute-Feld damit ab.
    if (laeuft && i === todayIdx && !opts.hideToday) cls.push('today');
    // Gefuellt heisst „gelaufen", geplant und noch nicht gelaufen ist umrandet — siehe
    // `buildPlanCard` (13.09.2026).
    if (zeigtWoche && geplant && !gelaufenAmTag[i] && !verschobenTage[i]) cls.push('offen');
    return `<div class="${cls.join(' ')}"><span class="ppv-wd">${label}</span></div>`;
  }).join('');
  // Woche N von M — gerechnet wie beim Gymplan, ab dem Montag der Startwoche.
  const wochen = runPlanWochen(p);
  let progress = '';
  if (laeuft) {
    const num = Math.min(Math.max(_planWocheNr(p, new Date()), 1), wochen || 1);
    const pct = Math.round(num / (wochen || 1) * 100);
    progress = `<div class="ppv-progress">
      <span class="ppv-wk">Woche ${num} / ${wochen}</span>
      <div class="ppv-bar"><div class="ppv-bar-fill" style="width:${Math.min(100, pct)}%"></div></div>
    </div>`;
  }
  // `onTap === false` = stumme Karte, siehe `buildPlanCard`.
  const inert = onTap === false;
  const kartenTipp = inert ? ''
    : ` onclick="${onTap || "setPlansView('runplans');wischeZuTab('plans')"}"`;
  return `<div class="plan-card-v2 run-plan plan-status-${status}${laeuft ? ' active' : ''}${inert ? ' karte-inert' : ''}"${kartenTipp}>
    <div class="ppv-head">
      <div class="ppv-name">${escapeHtml(p.name || 'Laufplan')}</div>
      ${laeuft ? '' : `<span class="plan-status-chip plan-status-chip-${status}">${PLAN_STATUS_LABEL[status]}</span>`}
    </div>
    ${laeuft ? '' : planMetaZeile('lauf', p, `${fmtDateRange(p.startDate, p.endDate)}${wochen ? ` · ${wochen} Wochen` : ''}`)}
    ${progress}
    <div class="ppv-strip">${strip}</div>
  </div>`;
}

// Karte der LAUFENDEN Einheit. Seit dem 06.09.2026 gibt es hier keinen Vorschau-Modus mehr —
// Vorschau und Ruhetag laufen ueber `buildHeuteHero`. Bewusst OHNE Laufteil: Waehrend eines
// Trainings ist die Karte der Bedienstand dieser Einheit, nicht die Tagesuebersicht.
function buildSessionCard(active, planDay, selDay, opts) {
  opts = opts || {};
  const processedEx = active ? active.exercises.filter(e=>e.done || e.skipped).length : 0;
  // Ohne Trainingstag (freies Training) den Namen der Einheit anhängen statt nur den Wochentag.
  // Der uebergebene `planDay` ist der Trainingstag des GEWAEHLTEN Wochentags — er gehoert nicht
  // zwangslaeufig zu dieser Einheit. Ein freies Training an einem Tag, dessen geplante Einheit
  // schon absolviert ist, trug deshalb faelschlich deren Namen im Titel („Push" statt „Freies
  // Training", Leonard-Meldung 13.09.2026). Der Name des Tags gilt nur, wenn die Einheit
  // wirklich zu ihm gehoert.
  const gehoertZumTag = !!(planDay && active && active.planDayId === planDay.id);
  const titleSuffix = gehoertZumTag ? escapeHtml(planDay.name)
    : (active && active.planDayName ? escapeHtml(active.planDayName)
    : (planDay ? escapeHtml(planDay.name) : ''));
  // Titel ist der TRAININGSTAG (Leonard-Wunsch 06.09.2026) — nicht mehr „Wochentag: Tag" mit
  // dem Etikett „LAUFENDE EINHEIT" darueber. Dass die Einheit laeuft, sagt die Uhr daneben.
  const titel = titleSuffix || dayFullName(selDay.dayKey);
  const pct = active && active.exercises.length
    ? (processedEx / active.exercises.length * 100) : 0;

  const paused = !!(active && active.paused);
  const pauseLabel = paused ? 'Fortsetzen' : 'Pausieren';
  const pauseIcon = paused ? HERO_ICON_PLAY : HERO_ICON_PAUSE;
  // Pause-Knopf hat nur Sinn, wenn ueberhaupt eine Kraft-Uebung im Workout steckt.
  const hatUebungen = !!(active && active.exercises.length);

  // Gleicher Aufbau wie die Karte „Heute": Titel links, darunter die Knoepfe ueber die volle
  // Breite mit 14px zum Rand und 14px dazwischen. Wo dort die Beschriftungen stehen, steht
  // hier der Fortschrittsbalken — Text ueber den Knoepfen gibt es keinen mehr
  // (Leonard-Wunsch 06.09.2026). Hantel-Grafik und Etikett sind mit dem Umbau entfallen.
  return `<div class="hero-v2 hero-heute hero-aktiv">
    <div class="hero-heute-titel hero-aktiv-titel">
      <span class="hero-aktiv-name">${titel}</span>
      <span class="hero-v2-timer">${fmtTimer(Math.floor(getElapsedMs(active)/1000))}</span>
    </div>
    <div class="hero-v2-progress-bar-thin"><div class="hero-v2-progress-fill-thin" style="width:${pct}%"></div></div>
    <div class="hero-heute-spalten${hatUebungen ? '' : ' einzeln'}">
      ${hatUebungen ? `<div class="hero-heute-spalte">
        <button class="hero-v2-btn hero-v2-btn-pause" onclick="togglePauseWorkout()">${pauseIcon}${pauseLabel}</button>
      </div>` : ''}
      <div class="hero-heute-spalte">
        <button class="hero-v2-btn hero-v2-btn-danger" onclick="confirmFinish()">${HERO_ICON_STOP}Beenden</button>
      </div>
    </div>
  </div>`;
}

// Herocard „Heute" (06.09.2026, Leonard-Vorgabe). Sie loest die frueheren Vorschau- und
// Ruhetag-Karten ab und behandelt Gym und Laufen als zwei gleichwertige Spalten:
// Titel „Heute" an derselben Stelle wie jeder andere Kartentitel, darunter je Sportart eine
// mittige Beschriftung mit der Einheit und darunter ein Knopf. Kein Ober- oder Untertitel und
// kein Symbol mehr — die Karte sagt in zwei Zeilen, was heute ansteht und was man tun kann.
// Die LAUFENDE Einheit hat weiter ihre eigene Karte (`buildSessionCard` im aktiven Modus):
// Dort gehoeren Uhr, Fortschritt und „Pausieren/Beenden" hin, nicht „Heute".
//
// `sport`: 'beide' (Uebersicht) · 'gym' (Trainings-Tab, Seite Gym) · 'lauf' (Seite Laufen).
// `erledigtGrau`: ein schon gelaufener Tag bekommt den grauen Laufknopf (Uebersicht ohne
// gewaehlten Tag, Seite „Laufen").
// Umfang eines Trainingstags fuer die zweite Zeile der Gym-Herocard: Uebungen, Saetze und —
// sobald mindestens eine Einheit dieses Tags abgeschlossen ist — deren mittlere Dauer.
// Die Dauer stand frueher schon einmal in der Vorschau-Herocard (`avgDauerFuerTag`) und ist
// mit deren Umbau am 06.09.2026 entfallen; hier kommt sie zurueck.
// Einheiten OHNE `duration` zaehlen nicht mit — sonst zoege eine abgebrochene Aufzeichnung
// den Schnitt nach unten.
function gymTagUmfang(planDay) {
  const ex = planDay.exercises || [];
  if (!ex.length) return '';
  const saetze = ex.reduce((a, e) => a + peSets(e).length, 0);
  const dauern = DB.getWorkouts()
    .filter(w => w.planDayId === planDay.id && w.duration)
    .map(w => w.duration);
  const teile = [`${ex.length} ${ex.length === 1 ? 'Übung' : 'Übungen'}`, `${saetze} Sätze`];
  if (dauern.length) teile.push('Ø ' + fmtDur(Math.round(dauern.reduce((a, b) => a + b, 0) / dauern.length)));
  return teile.join(' · ');
}

function buildHeuteHero(planDay, selDay, opts) {
  opts = opts || {};
  const sport = opts.sport || 'beide';
  const spalten = [];
  // v471 (Leonard-Wunsch): Auf den Seiten „Gym" und „Laufen" faellt die graue Beschriftung
  // „Kein Gym"/„Kein Lauf" weg, wenn nichts geplant ist — der Knopf rueckt unter den Titel und
  // die Karte wird um genau diesen Platz flacher (`hero-ohne-kopf`, siehe CSS).
  let ohneKopf = false;

  if (sport !== 'lauf') {
    // Laeuft anderswo bereits eine Einheit, fuehrt der Knopf dorthin statt eine zweite zu starten.
    const anderswo = DB.getActive();
    // v482 (Leonard-Meldung): In der UEBERSICHT fuehrt der Knopf waehrend einer Einheit IMMER
    // dorthin — auch am Tag der Einheit (vorher stand dort der Gymtag mit Start).
    const blockiert = !!anderswo && (sport === 'beide' || !(planDay && anderswo.planDayId === planDay.id
      && (selDay ? woDayIdx(anderswo) === selDay.idx : true)));
    const laufIdx = anderswo ? woDayIdx(anderswo) : -1;
    let knopf;
    if (blockiert) {
      knopf = laufIdx >= 0
        ? `<button class="hero-v2-btn" data-sport="gym" onclick="jumpToWorkoutDay(${laufIdx})">
             Zur laufenden Gym Session</button>`
        : `<button class="hero-v2-btn" data-sport="gym" disabled>Gym Session läuft</button>`;
    } else if (planDay && opts.inhaltKnopf) {
      // UEBERSICHT, „Variante B" (v466, 23.10.2026, Leonard-Wahl aus vier gezeichneten
      // Vorschlaegen): Der Knopf nennt den Gymtag — seit v467 nur „Push", ohne „starten" — und wird nach dem Training
      // grau („Push erledigt", Tipp oeffnet die Einheit). Auch eine an einem anderen Tag dieser
      // Woche absolvierte Einheit dieses Gymtags (verschoben) zaehlt.
      const einheit = _heuteGymEinheit(planDay, selDay);
      knopf = einheit
        ? `<button class="hero-v2-btn hero-v2-btn-grau" data-sport="gym" onclick="showHistDetail(${einheit.wi})">${HERO_ICON_CHECK}<span class="hb-txt">${escapeHtml(planDay.name)}</span></button>`
        : `<button class="hero-v2-btn" data-sport="gym" onclick="startWorkout('${planDay.id}')"><span class="hb-txt">${escapeHtml(planDay.name)}</span></button>`;
    } else if (planDay) {
      const start = opts.previewOnClick || `startWorkout('${planDay.id}')`;
      knopf = `<button class="hero-v2-btn" data-sport="gym" onclick="${start}">Gym Session starten</button>`;
    } else {
      // KEIN Gym geplant: grauer Knopf ohne Verlauf (Leonard-Wunsch 07.09.2026). Die
      // Sportfarbe ist ein Versprechen — sie gehoert dem Tag, an dem etwas ansteht.
      // Bedienbar bleibt er trotzdem, freies Training geht immer.
      // „Freies Training" statt „Freies Training starten" (13.09.2026, Leonard-Entscheidung):
      // Mit der um 10 % groesseren Knopfschrift brach die lange Fassung in der Uebersicht auf
      // drei Zeilen um und wurde von der Karte abgeschnitten. Gilt in allen Tabs.
      // Seit v471 (Leonard-Wunsch) heisst er „Kein Gym" und fragt vor dem Start nach
      // (`freiesTrainingFragen`) — der Knopf benennt den Tag, nicht die Aktion.
      knopf = `<button class="hero-v2-btn hero-v2-btn-grau" data-sport="gym" onclick="freiesTrainingFragen()">${selDay && selDay.restWeek ? 'Rest Week' : 'Kein Gym'}</button>`;
    }
    // Zweite Zeile unter dem Namen: Umfang des Tages (Leonard-Wunsch 07.09.2026). Sie steht
    // NUR auf der Seite „Gym" im Trainings-Tab (`opts.sport === 'gym'`) — in der Uebersicht
    // teilen sich zwei Sportarten die Breite, dort ist dafuer kein Platz.
    const meta = (opts.sport === 'gym' && planDay) ? gymTagUmfang(planDay) : '';
    const kopfWeg = sport === 'gym';   // v474: auf der Seite „Gym“ nie (Knopf nennt den Gymtag)
    if (kopfWeg) ohneKopf = true;
    spalten.push(`<div class="hero-heute-spalte">
      ${kopfWeg ? '' : `<div class="hero-heute-kopf">
        <div class="hero-heute-einheit">${planDay ? escapeHtml(planDay.name) : (selDay && selDay.restWeek ? 'Rest Week' : 'Kein Gym')}</div>
        ${meta ? `<div class="hero-heute-meta">${meta}</div>` : ''}
      </div>`}
      ${knopf}
    </div>`);
  }

  if (sport !== 'gym') {
    // Ueber dem Laufknopf steht das ZIEL des Tages — km und Zeit, ohne Zone
    // (Leonard-Vorgabe 06.09.2026). Welcher Tag gemeint ist, sagt `opts.runIdx`: Auf der Seite
    // „Laufen" folgt die Karte dem im Wochenplan gewaehlten Tag, genau wie die Gymkarte auf der
    // Nachbarseite (Leonard-Wunsch 06.09.2026). Ohne Angabe gilt heute.
    const tagD = new Date(); tagD.setHours(0, 0, 0, 0);
    if (opts.runIdx != null) tagD.setDate(tagD.getDate() - ((tagD.getDay() + 6) % 7) + opts.runIdx);
    const gepl = runGeplanteTage()[_dayKeyOf(tagD.getTime())];
    const u = gepl && gepl.einheit;
    const ziel = u ? [u.km ? fmtKm(u.km) : null, u.minutes ? fmtMin(u.minutes) : null].filter(Boolean).join(' · ') : '';
    // Kein Lauf geplant → grauer Knopf ohne Verlauf, dieselbe Regel wie beim Gym.
    // Schon GELAUFEN → ebenfalls grau (27.09.2026, Leonard-Wunsch), wo `opts.erledigtGrau`
    // gesetzt ist: Uebersicht ohne gewaehlten Tag und Seite „Laufen" (fuer den gewaehlten Tag).
    // Die Beschriftung bleibt stehen: „Kein Lauf" waere an diesem Tag falsch.
    const gelaufen = !!opts.erledigtGrau && !!runNachTag()[_dayKeyOf(tagD.getTime())];
    if (opts.inhaltKnopf) {
      const kopfWeg = sport === 'lauf';   // v474: auf der Seite „Laufen“ nie (Knopf nennt das Ziel)
      if (kopfWeg) ohneKopf = true;
      spalten.push(`<div class="hero-heute-spalte">
      ${kopfWeg ? '' : `<div class="hero-heute-einheit">${ziel || (gepl ? 'Lauftag' : 'Kein Lauf')}</div>`}
      ${_heuteLaufKnopf(tagD, gepl)}
    </div>`);
    } else {
    const kopfWeg = sport === 'lauf';
    if (kopfWeg) ohneKopf = true;
    spalten.push(`<div class="hero-heute-spalte">
      ${kopfWeg ? '' : `<div class="hero-heute-einheit">${ziel || (gepl ? 'Lauftag' : 'Kein Lauf')}</div>`}
      <button class="hero-v2-btn hero-v2-btn-lauf${gepl && !gelaufen ? '' : ' hero-v2-btn-grau'}" data-sport="lauf"
              onclick="runLaeufeLaden({interactive:true})"
              ${runLaden ? 'disabled' : ''}>
        ${runLaden ? 'Lese …' : 'Lauf erledigt'}
      </button>
    </div>`);
    }
  }

  // `hero-mit-meta` schaltet die enger gesetzte Fassung frei — sie holt genau den Platz
  // wieder herein, den die Zusatzzeile kostet (siehe CSS). Nur wo die Zeile wirklich steht.
  const hatMeta = spalten.some(sp => sp.includes('hero-heute-meta'));
  return `<div class="hero-v2 hero-heute${hatMeta ? ' hero-mit-meta' : ''}${ohneKopf ? ' hero-ohne-kopf' : ''}">
    <div class="hero-heute-titel">${escapeHtml(opts.titel || 'Heute')}</div>
    <div class="hero-heute-spalten${spalten.length === 1 ? ' einzeln' : ''}">${spalten.join('')}</div>
  </div>`;
}

// Die Einheit, mit der ein Gymtag an diesem Tag erledigt ist: zuerst eine am Tag selbst, sonst —
// ist der Plantag verschoben — eine an einem anderen Tag derselben Woche. `wi` ist der Index in
// `DB.getWorkouts()` (fuer `showHistDetail`).
function _heuteGymEinheit(planDay, selDay) {
  if (!selDay || !selDay.date) return null;
  const von = new Date(selDay.date); von.setHours(0, 0, 0, 0);
  const mo = _laufWochenMontag(von);
  const ws = DB.getWorkouts().map((w, wi) => ({ w, wi })).filter(x => x.w.planDayId === planDay.id);
  const amTag = ws.find(x => x.w.startTs >= von.getTime() && x.w.startTs < von.getTime() + TAG_MS);
  if (amTag) return amTag;
  if (!selDay.verschoben) return null;
  return ws.find(x => x.w.startTs >= mo.getTime() && x.w.startTs <= _wochenEndeMs(mo)) || null;
}
// Laufknopf der Uebersicht in „Variante B" (v466): Er nennt das Ziel („8 km laufen") und nach dem
// Lauf das Ergebnis („8.2 km gelaufen", Tipp → Detailansicht). Uebersprungen und ungeplant grau.
// Fuer HEUTE prueft ein Tipp die Laufdaten (wie bisher „Lauf erledigt"); an einem anderen Tag
// oeffnet er das Fenster mit Vorgabe und Notiz — Daten holen ergaebe dort nichts.
function _heuteLaufKnopf(tagD, gepl) {
  const key = _dayKeyOf(tagD.getTime());
  const lauf = runNachTag()[key];
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const istHeute = tagD.getTime() === heute.getTime();
  const holen = `runLaeufeLaden({interactive:true})`;
  const knopf = (grau, onclick, icon, text) => `<button class="hero-v2-btn hero-v2-btn-lauf${grau ? ' hero-v2-btn-grau' : ''}" data-sport="lauf"
      onclick="${onclick}" ${runLaden && onclick === holen ? 'disabled' : ''}>${icon}<span class="hb-txt">${runLaden && onclick === holen ? 'Lese …' : text}</span></button>`;
  if (lauf) return knopf(true, `showRunDetail('${key}')`, HERO_ICON_CHECK,
    lauf.art === 'hiit' ? `HIIT ${fmtMin(lauf.minutes)}` : fmtKm(lauf.km));   // v482: ohne "gelaufen" 
  if (!gepl) return knopf(true, holen, '', 'Kein Lauf');
  const u = gepl.einheit;
  const tipp = istHeute ? holen : `openRunSkip('${key}')`;
  if (gepl.uebersprungen) return knopf(true, `openRunSkip('${key}')`, '', 'Lauf übersprungen');
  const ziel = u && u.km ? fmtKm(u.km) : u && u.minutes ? fmtMin(u.minutes) : '';
  return knopf(false, tipp, '', ziel || 'Lauf');   // v467: ohne „laufen" (Leonard-Wunsch)
}

// NOTIZ-MARKE (15.10.2026, v440, Leonard-Entscheidung „A + D"): ein kleines Sprechblasen-Symbol
// hinter einem Lauf, dessen geplante Einheit eine Notiz traegt — in der Liste „Diese Woche"
// (Seite „Laufen" und Uebersicht) und in der Kalender-Fusszeile. Die Notiz selbst steht in der
// Detailansicht bzw. im Fenster zum Ueberspringen.
const NOTIZ_ICON = '<span class="notiz-ic" title="Mit Notiz" aria-label="Mit Notiz"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/></svg></span>';

// Symbole im Knopf, in Textgroesse. Als Konstanten, damit alle Knoepfe dasselbe nutzen.
// Hantel und Laeufer (Gym- und Laufknoepfe, Titel der Wochenplan-Karten) sind am 09.11.2026
// UEBERALL entfallen (v554, Leonard-Wunsch) — samt `HANTEL_SVG`, `heroRunnerSvg` und der
// Klasse `.ppv-name-ic`. Pause/Stop/Haken bleiben.
const HERO_ICON_PLAY  = '<span class="hero-btn-ic"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="5,3 19,12 5,21"/></svg></span>';
const HERO_ICON_PAUSE = '<span class="hero-btn-ic"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></span>';
const HERO_ICON_CHECK = '<span class="hero-btn-ic strich"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="5 12.5 10 17.5 19 7"/></svg></span>';
const HERO_ICON_STOP  = '<span class="hero-btn-ic"><svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><rect x="5" y="5" width="14" height="14" rx="2"/></svg></span>';


// `buildRestHero` und `buildLaufHero` sind am 06.09.2026 entfallen — die Herocard „Heute"
// (`buildHeuteHero`) deckt Vorschau, Ruhetag und die Seite „Laufen" gemeinsam ab.

// Knopf „Kein Gym" (v471): erst nachfragen, dann wie bisher ein freies Training starten.
function freiesTrainingFragen() {
  if (DB.getActive()) { showToast('Es läuft bereits eine Gym Session'); return; }
  confirmAction('Freies Training starten?', 'Heute ist kein Gym geplant. Möchtest du trotzdem ein freies Training starten?',
    startFreeWorkout, { confirmLabel: 'Freies Training starten' });
}

// Freies Training: Einheit ohne Trainingstag, Übungen werden unterwegs hinzugefügt.
function startFreeWorkout() {
  if (DB.getActive()) { showToast('Es läuft bereits eine Gym Session'); return; }
  const vonAussen = _woStartVorbereiten();
  const wo = {
    id: 'wo_' + Date.now(), planDayId: null, planDayName: 'Freies Training',
    startTs: Date.now(), dayIdx: (new Date().getDay()+6) % 7, exercises: [],
    bw: koerpergewicht() || undefined,   // v537
  };
  DB.saveActive(wo);
  expandedAexIds.clear();
  _aexUserClosedAll = false;
  selectedWorkoutDayIdx = wo.dayIdx;
  _woStartZeigen(vonAussen);
  showToast('Freies Training gestartet — füge Übungen hinzu');
}

function dayFullName(key) {
  return ({mon:'Montag',tue:'Dienstag',wed:'Mittwoch',thu:'Donnerstag',fri:'Freitag',sat:'Samstag',sun:'Sonntag'})[key] || key;
}

let selectedWorkoutDayIdx = null;

function ensureSelectedDayIdx() {
  if (selectedWorkoutDayIdx !== null) return;
  const today = new Date(); const todayIdx = (today.getDay()+6)%7;
  const wo = DB.getActive();
  if (wo) {
    // Wochentag der laufenden Einheit: bevorzugt das beim Start gespeicherte dayIdx,
    // sonst aus dem Startdatum abgeleitet (Einheiten von vor dieser Änderung).
    const idx = woDayIdx(wo);
    if (idx >= 0) { selectedWorkoutDayIdx = idx; return; }
  }
  selectedWorkoutDayIdx = todayIdx;
}

// Wochentag (0=Mo … 6=So), an dem eine Einheit stattfindet bzw. stattgefunden hat.
function woDayIdx(wo) {
  if (!wo) return -1;
  if (typeof wo.dayIdx === 'number' && wo.dayIdx >= 0 && wo.dayIdx <= 6) return wo.dayIdx;
  if (wo.startTs) return (new Date(wo.startTs).getDay()+6) % 7;
  return -1;
}


// Aus der Plan-Karte (Übersicht) in den Trainings-Tab auf einen bestimmten Wochentag springen.
// Tabwechsel MIT der Wischbewegung statt hartem Sprung (Leonard-Wunsch 01.09.2026).
// Bewusst OHNE `_suppressScrollSync`: Genau dadurch laeuft der Scroll-Handler aus
// `initTabScrollSync` mit und fuehrt Hintergrund-Crossfade, Theme und Nav waehrend der
// Bewegung nach; im Settle ruft er `_applyTabState` — dasselbe wie bei einer echten
// Wischgeste. `showScreen` dagegen scrollt hart (`behavior:'auto'`) und unterdrueckt den
// Handler, weil es fuer Sprunge aus Overlays und beim Start gedacht ist.
function wischeZuTab(name) {
  _weltFuer(name);
  const container = document.getElementById('tab-container');
  const idx = TAB_ORDER.indexOf(name);
  // Aus einem Vollbild-Overlay heraus gibt es nichts zu wischen (der Tab-Container liegt
  // darunter) — dort bleibt es beim harten Wechsel.
  const imOverlay = !!OVERLAY_SCREENS[currentScreen];
  if (!container || idx < 0 || imOverlay || container.clientWidth <= 0) { showScreen(name); return; }
  if (currentScreen === name) return;
  // Wer Bewegung reduziert haben moechte, bekommt den Sprung.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showScreen(name); return;
  }
  _tabFahrt(container, idx * container.clientWidth);
}

// Die Fahrt von Tab zu Tab bei einem PROGRAMMATISCHEN Wechsel (Tipp auf eine Karte, auf die
// Laufanzeige-Pille, auf „Zur laufenden Einheit"). NICHT die Wischgeste — die macht
// weiterhin allein der Browser, hier fasst nichts sie an.
//
// WARUM VON HAND (12.09.2026, Leonard-Meldung „der Wechsel geschieht nicht ueber die
// Wischanimation"): Vorher stand hier `scrollTo({ behavior: 'smooth' })`. Seit dem
// 08.09.2026 traegt `#tab-container` aber `-webkit-overflow-scrolling: auto` (die
// Schwungphase sollte weg) — und damit faellt WebKits eigene weiche Fahrt auf einen harten
// Sprung zurueck. Beides zugleich gibt es nicht: entweder der Browser fuehrt den Scroller
// (dann mit Schwung) oder wir.
// ABGRENZUNG zu den zwei gescheiterten Versuchen vom 08.09.2026 (siehe CLAUDE.md): Die
// wollten das LOSLASSEN einer Wischgeste uebernehmen und kaempften dabei gegen den noch
// laufenden Momentum-Scroll des Geraets. Hier liegt kein Finger auf dem Glas und es gibt
// kein Momentum abzuwuergen — es ist eine reine Ansteuerung.
// ZUM ZURUECKNEHMEN genuegt es, den Aufruf oben wieder durch
// `container.scrollTo({ left: …, behavior: 'smooth' })` zu ersetzen.
const WISCH_MS = 320;
let _wischRaf = null;
function _tabFahrt(container, ziel) {
  if (_wischRaf) { cancelAnimationFrame(_wischRaf); _wischRaf = null; }
  const start = container.scrollLeft;
  const weg = ziel - start;
  if (!weg) return;
  // Das Einrasten muss waehrend der Fahrt aus sein: Bei `mandatory` zieht WebKit nach JEDEM
  // Schreiben von `scrollLeft` sofort auf den naechsten Rastpunkt und die Fahrt springt.
  // Am Ende landen wir exakt auf einem Rastpunkt, das Wiedereinschalten ruckelt also nicht.
  const snapVorher = container.style.scrollSnapType;
  container.style.scrollSnapType = 'none';
  // NOTBREMSE: `requestAnimationFrame` ruht, solange die Seite nicht sichtbar ist (App im
  // Hintergrund, versteckte Browser-Ansicht). Ohne sie bliebe die Fahrt auf halbem Weg
  // stehen UND `scroll-snap-type` auf `none` — der Tab-Container haette danach gar kein
  // Einrasten mehr. Der Wecker holt beides nach.
  let notbremse = null;
  const beenden = () => {
    if (_wischRaf) { cancelAnimationFrame(_wischRaf); _wischRaf = null; }
    if (notbremse) { clearTimeout(notbremse); notbremse = null; }
    container.style.scrollSnapType = snapVorher;
    container.removeEventListener('pointerdown', abbrechen);
  };
  // Wer waehrend der Fahrt selbst wischt, bekommt seinen Wisch: Die Fahrt bricht ab und der
  // Browser uebernimmt wieder. Ohne das schriebe die Animation gegen den Finger.
  const abbrechen = () => beenden();
  container.addEventListener('pointerdown', abbrechen, { once: true });
  notbremse = setTimeout(() => { container.scrollLeft = ziel; beenden(); }, WISCH_MS + 400);
  const t0 = performance.now();
  const schritt = (jetzt) => {
    const p = Math.min(1, (jetzt - t0) / WISCH_MS);
    container.scrollLeft = start + weg * (1 - Math.pow(1 - p, 3));   // ease-out
    if (p < 1) { _wischRaf = requestAnimationFrame(schritt); return; }
    container.scrollLeft = ziel;
    beenden();
  };
  _wischRaf = requestAnimationFrame(schritt);
}

// Von ueberall her zurueck zur laufenden Einheit: Tab, Seite UND Wochentag stellen sich
// gemeinsam auf sie ein. `showScreen('workouts')` allein genuegt NICHT — es liesse einen zuvor
// gewaehlten fremden Tag stehen und die Einheit bliebe unsichtbar (Leonard-Meldung 05.09.2026).
function oeffneLaufendeEinheit() {
  const wo = DB.getActive();
  if (!wo) return showScreen('workouts');
  const idx = woDayIdx(wo);
  if (idx >= 0) selectedWorkoutDayIdx = idx;
  workoutsViewMode = 'gym';
  // Erst zeichnen, dann wischen — dieselbe Reihenfolge wie in `jumpToWorkoutDay`: Der Tab
  // liegt schon (ausserhalb des Bildes) im DOM und zeigt die laufende Einheit bereits
  // richtig, waehrend er hereinwandert (Leonard-Wunsch 12.09.2026: die Pille soll wischen,
  // nicht springen). `wischeZuTab` faellt aus einem Vollbild-Overlay heraus von selbst auf
  // den harten Wechsel zurueck.
  renderWorkoutsScreen();
  wischeZuTab('workouts');
}

function jumpToWorkoutDay(idx) {
  selectedWorkoutDayIdx = idx;
  // Erst zeichnen, dann wischen: Der Trainings-Tab liegt bereits (ausserhalb des Bildes)
  // im DOM, der gewaehlte Tag ist also schon richtig, waehrend er hereinwandert.
  renderWorkoutsScreen();
  wischeZuTab('workouts');
}


// Trainings-Tab: „Gym" (Krafttraining) und „Laufen" (gelaufene Einheiten).
let workoutsViewMode = 'gym';
function setWorkoutsView(mode) {
  const neu = (mode === 'laufen') ? 'laufen' : 'gym';
  if (neu !== workoutsViewMode) { _seitenWechsel('screen-workouts', 'workouts', () => _setWorkoutsView(neu)); return; }
  _setWorkoutsView(neu);
}
function _setWorkoutsView(mode) {
  // Die gewischte Woche der Laufseite gilt nur, solange man dort steht (Leonard-Entscheidung):
  // Beim Verlassen steht die Karte wieder auf dieser Woche.
  if (mode !== 'laufen') _laufWochenNr = null;
  if (mode !== 'gym') _gymWochenNr = null;   // v475: dasselbe fuer die Wochenkarte der Seite „Gym"
  workoutsViewMode = mode;
  renderWorkoutsScreen();
  // `wo-running` haengt an der gewaehlten Seite — ohne diesen Aufruf zoege die Klasse erst
  // beim naechsten Sekundentakt nach, und der Wochenplan blitzte kurz falsch auf.
  syncWorkoutActiveUI();
  seitenleisteAktualisieren();
}

function renderWorkoutsScreen() {
  // Welche Seite gewaehlt ist, zeigt die Seitenleiste unten — der fruehere
  // `.seg-toggle` im Kopf ist entfallen (08.09.2026).
  const vG = document.getElementById('wo-view-gym');
  const vL = document.getElementById('wo-view-laufen');
  if (vG) vG.style.display = workoutsViewMode === 'gym' ? '' : 'none';
  if (vL) vL.style.display = workoutsViewMode === 'laufen' ? '' : 'none';
  // v547 (Leonard-Wunsch): Der Tabtitel nennt die gezeigte Seite — „Gym" bzw. „Laufen", wie im
  // Plan-Tab „Gymplan"/„Laufplan". Das Nav-Label unten bleibt „Training".
  // Seit v572 zeigt der Kopf das Tab-Symbol; der Seitenname steht nur noch fuer Screenreader.
  const woH1 = document.getElementById('wo-h1-text');
  if (woH1) woH1.textContent = workoutsViewMode === 'laufen' ? 'Laufen' : 'Gym';
  if (workoutsViewMode === 'laufen') { renderLaufKalenderSeite(); return; }
  _renderGymSeite();
}

// v497 (Leonard-Wunsch): Die Karte „Heute" der Seite „Gym" klappt ueber ihren Titel die
// Uebungskarten des Gymtags auf (`#active-ex-list`, direkt unter der Karte). Start EINGEKLAPPT,
// nicht gespeichert. Gefahren wird die Hoehe der Liste wie bei „Diese Woche" der Uebersicht.
var _gymHeuteOffen = false;
function toggleGymHeute() {
  _gymHeuteOffen = !_gymHeuteOffen;
  const btn = document.querySelector('#wo-session-card-wrap .wz-titel-btn');
  if (btn) btn.setAttribute('aria-expanded', String(_gymHeuteOffen));
  const liste = document.getElementById('active-ex-list');
  const planDay = (getCurrentWeekDays()[selectedWorkoutDayIdx] || {}).planDay;
  if (!liste || !planDay) return;
  const nr = (liste._klappNr || 0) + 1;
  liste._klappNr = nr;
  const von = liste.getBoundingClientRect().height;
  liste.getAnimations().forEach(a => a.cancel());
  if (_gymHeuteOffen) renderPreviewWorkout(planDay);
  const bis = _gymHeuteOffen ? liste.getBoundingClientRect().height : 0;
  const fertig = () => {
    if (liste._klappNr !== nr) return;
    liste.style.overflow = '';
    if (!_gymHeuteOffen) liste.innerHTML = '';
  };
  if (_bewegungReduziert() || !liste.animate) { fertig(); return; }
  liste.style.overflow = 'hidden';
  _boxFahren(liste, von, bis, fertig);
}
function _renderGymSeite() {
  // Wechsel normal ↔ aktiv: Den ALTEN Stand festhalten, BEVOR er ueberschrieben wird
  // (siehe „Uebergang" direkt darunter). Jede Zeichnung beendet ausserdem eine noch laufende
  // Bewegung sauber.
  const uebergang = _woUebergangVorher();
  ensureSelectedDayIdx();
  // WICHTIG: Der Workouts-Tab zeigt IMMER den AKTIVEN Plan (per Datum) — niemals den Edit-Kontext
  // (editingPlanId) und niemals den DEFAULT_PLAN-Fallback von DB.getPlan.
  // getCurrentWeekDays() ist getActivePlan-basiert (identische Quelle wie der Wochenplan-Strip), damit
  // Hero/Vorschau und Strip nie widersprechen. Ohne aktiven Plan ist jeder Tag ein Ruhetag.
  const weekDays = getCurrentWeekDays();
  const selDay = weekDays[selectedWorkoutDayIdx];
  const planDay = selDay ? (selDay.planDay || null) : null;
  const active = DB.getActive();
  // Die laufende Einheit gehört zu GENAU EINEM Wochentag — der Vergleich mit woDayIdx genügt,
  // damit sie nicht an jedem Tag auftaucht, an dem derselbe Trainingstag im Plan steht.
  // Bewusst NICHT zusätzlich gegen planDay geprüft: Wer sein Training auf einen Ruhetag
  // verschiebt (oder frei trainiert), soll die laufende Einheit trotzdem hier sehen.
  const activeOnSelected = !!(active && woDayIdx(active) === selectedWorkoutDayIdx);

  // Session card
  const wrap = document.getElementById('wo-session-card-wrap');
  if (activeOnSelected) {
    wrap.innerHTML = buildSessionCard(active, planDay, selDay);
  } else if (planDay) {
    // v473 (Leonard-Wunsch): Knopf beschriftet wie in der Uebersicht („Push" / „Push erledigt").
    // v497: Der Titel „Heute" klappt die Uebungskarten des Gymtags auf und zu (`toggleGymHeute`).
    wrap.innerHTML = buildHeuteHero(planDay, selDay, { sport: 'gym', inhaltKnopf: true })
      .replace(/<div class="hero-heute-titel">([\s\S]*?)<\/div>/, (m, t) =>
        `<button type="button" class="hero-heute-titel wz-titel-btn" aria-expanded="${_gymHeuteOffen}" onclick="toggleGymHeute()">${t}</button>`);
  } else {
    // Seite „Gym" — die Laufhaelfte steht drueben auf der Seite „Laufen".
    wrap.innerHTML = buildHeuteHero(null, selDay, { sport: 'gym' });
  }
  // v570: Titel als Abschnittskopf ueber der Karte. v587 (Leonard-Wunsch): AUSNAHME laufende
  // Gym Session — Name des Gymtags und Uhr bleiben IN der Karte (Kartentitel wie vor v570);
  // die Karte steht trotzdem in einem Abschnitt (gleiche Abstaende), nur ohne Kopf.
  { const hero = wrap.querySelector('.hero-v2');
    if (hero && hero.classList.contains('hero-aktiv')) {
      _alsAbschnitt(hero, null);
      const leer = hero.parentNode && hero.parentNode.querySelector(':scope > .mehr-section-kopf');
      if (leer && !leer.children.length) leer.remove();
    } else if (hero) _alsAbschnitt(hero, hero.querySelector('.hero-heute-titel')); }
  _knopfSchriftAnpassen(wrap);

  // Tabs + cards
  const addWrap = document.getElementById('wo-add-ex-wrap');
  if (activeOnSelected) {
    renderActiveWorkout();
    // Active-Mode: Button schreibt in Workout + Plan-Tag (wie bisher)
    addWrap.style.display = '';
    addWrap.innerHTML = `<button class="btn btn-ghost btn-full" onclick="openAddExModal()">+ Übung hinzufügen</button>`;
    if (!timerInterval) startTimer();
  } else if (planDay) {
    // v481: keine Vorschau der Uebungskarten mehr — seit v497 (Leonard-Wunsch) wieder, aber nur
    // AUFGEKLAPPT ueber den Titel „Heute" (Start eingeklappt, nicht gespeichert).
    if (_gymHeuteOffen) renderPreviewWorkout(planDay);
    else document.getElementById('active-ex-list').innerHTML = '';
    // KEIN Knopf „Uebung zum Trainingstag hinzufuegen“ mehr auf der Seite „Gym“
    // (Leonard-Wunsch 08.09.2026). Uebungen kommen ueber die Seite „Gymtage“ im Plan-Tab
    // dazu; der Knopf der LAUFENDEN Einheit („+ Uebung hinzufuegen“) bleibt, der schreibt
    // in die Einheit selbst.
    addWrap.style.display = 'none';
    addWrap.innerHTML = '';
    stopTimer();
  } else {
    document.getElementById('active-ex-list').innerHTML = '';
    addWrap.style.display = 'none';
    stopTimer();
  }

  // Wochenkarte unter der Herocard (v475) — nicht waehrend der laufenden Einheit.
  renderGymWoche(activeOnSelected);

  syncWorkoutActiveUI();
  if (uebergang) _woUebergangSpielen(uebergang);
}

// ── Uebergang normal ↔ aktiv auf der Seite „Gym" (15.09.2026, Leonard-Wunsch, Variante D) ──
// Beim START einer Einheit und beim BEENDEN (auch „Verwerfen") laufen zwei Bewegungen zugleich
// (das fruehere Wegklappen der Wochenplan-Karte ist mit der Karte entfallen, v448/v558):
//   2. Aus dem Knopf, der den Wechsel ausloest, breitet sich eine Welle in seiner Farbe ueber
//      die Herocard aus; darunter steht dann der neue Inhalt, und die Welle verblasst
//      (`_woHeroWelle`). Start: aus „Einheit starten"/„Freies Training", Ende: aus „Beenden".
//   3. Die alten Uebungskarten gleiten nacheinander hinaus, die neuen nacheinander herein
//      (`_woUebungenStaffel`).
// ABLAUF: Wer den Wechsel ausloest, merkt ihn vor (`_woUebergangVormerken`) und laesst die Seite
// neu zeichnen. `_renderGymSeite` haelt VOR dem Zeichnen den alten Stand fest (Herocard als
// HTML, Knopfposition, die alten Kartenknoten) und spielt NACH dem Zeichnen die Bewegung ab —
// die neue Seite steht also sofort richtig im DOM, die Bewegung ist nur die Bruecke dorthin.
// Verbraucht wird die Vormerkung nur, wenn der Trainings-Tab mit der Seite „Gym" gerade der
// sichtbare Bildschirm ist: So kann der Start aus der Uebersicht erst in den Tab WISCHEN und die
// Bewegung beim ANKOMMEN abspielen (der Settle ruft `_applyTabState` → `renderWorkoutsScreen`).
// Eine Vormerkung, die nach `WO_UEB_FRIST_MS` noch niemand abgeholt hat, verfaellt — sonst
// schluege sie bei irgendeiner spaeteren Zeichnung zu.
// KEINE Bewegung bei `prefers-reduced-motion` und im Querformat ab 1024px: Dort stehen
// Wochenplan und Herocard nebeneinander, und die Herocard wechselt beim Start die Breite.
// TOKEN: Jede Zeichnung der Seite zaehlt `_woUebergangNr` hoch und raeumt eine laufende Bewegung
// ab (`_woUebergangAufraeumen`). Die Fortsetzungen pruefen die Nummer — sonst fuegte eine
// verspaetete Staffel ihre Karten in eine inzwischen neu gezeichnete Liste ein.
// NOTBREMSE wie ueberall: Jede Teilbewegung endet spaetestens ueber einen Wecker, auch wenn die
// Zeitleiste des Dokuments steht (App im Hintergrund, versteckte Browser-Ansicht).
const WO_UEB_FRIST_MS = 3000;
const WO_UEB_KURVE = 'cubic-bezier(.2,.8,.2,1)';
let _woUebergang = null;          // vorgemerkt: { art: 'start' | 'ende', zeit }
let _woUebergangNr = 0;
let _woUebergangAufraeumen = [];
// Beim BEENDEN liegen erst „Einheit beenden?" und dann die Abschlussansicht ueber dem Tab — eine
// Bewegung dahinter saehe man nicht. Solange die Abschlussansicht offen ist, bleibt die Seite
// deshalb im aktiven Zustand stehen (`wo-running` bleibt gesetzt, es wird nicht neu gezeichnet);
// erst ihr Schliessen spielt die Bewegung (`closeModal`, Leonard-Entscheidung 15.09.2026).
let _woEndeHalten = false;

function _woUebergangVormerken(art) { _woUebergang = { art, zeit: Date.now() }; }

// Kann auf der Seite ueberhaupt eine Bewegung laufen? Fuer das Ende zusaetzlich: Die laufende
// Einheit steht gerade auf dem Bildschirm (`wo-running`).
function _woUebergangMoeglich() {
  if (_bewegungReduziert()) return false;
  if (window.matchMedia && window.matchMedia('(min-width: 890.43px)').matches) return false;
  return currentScreen === 'workouts' && workoutsViewMode === 'gym';
}

function _woUebergangVorher() {
  _woUebergangNr++;
  _woUebergangAufraeumen.splice(0).forEach(f => f());
  const v = _woUebergang;
  if (!v || currentScreen !== 'workouts' || workoutsViewMode !== 'gym') return null;
  _woUebergang = null;
  if (Date.now() - v.zeit > WO_UEB_FRIST_MS || !_woUebergangMoeglich()) return null;
  const karte = document.querySelector('#wo-session-card-wrap > .hero-v2');
  // Nur vom passenden Ausgangszustand aus — steht schon der Zielzustand da (etwa weil
  // zwischendurch jemand neu gezeichnet hat), gibt es nichts zu ueberbruecken.
  if (!karte || karte.classList.contains('hero-aktiv') !== (v.art === 'ende')) return null;
  const knopfEl = karte.querySelector(v.art === 'start' ? '.hero-v2-btn[data-sport="gym"]' : '.hero-v2-btn-danger');
  let knopf = null;
  if (knopfEl) {
    const kr = karte.getBoundingClientRect(), br = knopfEl.getBoundingClientRect();
    const cs = getComputedStyle(knopfEl);
    knopf = { x: br.left + br.width / 2 - kr.left, y: br.top + br.height / 2 - kr.top,
              farbe: cs.backgroundImage && cs.backgroundImage !== 'none' ? cs.backgroundImage : cs.backgroundColor };
  }
  const liste = document.getElementById('active-ex-list');
  return { art: v.art, nr: _woUebergangNr, knopf,
           karteKlassen: karte.className, karteInhalt: karte.innerHTML,
           uebungen: liste ? [...liste.children] : [] };
}

function _woUebergangSpielen(v) {
  Promise.all([_woHeroWelle(v), _woUebungenStaffel(v)])
    .then(() => { if (v.nr === _woUebergangNr) _woUebergangAufraeumen = []; });
}

// Web-Animation als Promise, die GARANTIERT endet (Notbremse). Gemeinsamer Baustein des
// Modus-Uebergangs und des Seitenwechsels (`_seitenWechsel`).
function _animFahren(el, keyframes, opts) {
  return new Promise(res => {
    let anim;
    try { anim = el.animate(keyframes, opts); } catch (e) { res(); return; }
    let erledigt = false;
    const ende = () => { if (erledigt) return; erledigt = true; clearTimeout(wecker); res(); };
    const wecker = setTimeout(ende, (opts.duration || 0) + (opts.delay || 0) + 300);
    anim.onfinish = ende;
    anim.oncancel = ende;
  });
}


// 2. Herocard. Die NEUE Karte steht schon im DOM; ihr Inhalt wird unsichtbar geschaltet
// (`.hero-ueb-verdeckt`), und darueber liegt eine Kopie des ALTEN Inhalts (`.hero-ueb-alt`,
// dieselben Klassen, aber ohne eigene Flaeche). Unsichtbar statt ueberdeckt: Im Transparenz-Modus
// ist die Kartenflaeche durchscheinend, der neue Inhalt schiene sonst durch den alten hindurch.
// Die Welle waechst aus der Mitte des alten Knopfs, bis sie die ganze Karte deckt (Radius = Weg
// zur fernsten Ecke); dann wechselt der Inhalt darunter und die Welle verblasst. Die Karte hat
// `overflow: hidden` und ihre Rundung schon — sie schneidet die Welle von selbst zu.
function _woHeroWelle(v) {
  const karte = document.querySelector('#wo-session-card-wrap > .hero-v2');
  if (!karte) return Promise.resolve();
  const alt = document.createElement('div');
  alt.className = v.karteKlassen + ' hero-ueb-alt';
  // Eigene Flaeche, Schatten, Aussenabstand und Hoehe weg — inline, damit auch die Glas-Regel
  // (hoehere Spezifitaet) sie nicht zurueckholt.
  alt.style.cssText = 'background:none;box-shadow:none;margin:0;height:auto';
  alt.innerHTML = v.karteInhalt;
  const w = karte.offsetWidth, hh = karte.offsetHeight;
  const k = v.knopf || { x: w / 2, y: hh / 2, farbe: 'var(--accent)' };
  const r = Math.hypot(Math.max(k.x, w - k.x), Math.max(k.y, hh - k.y));
  const welle = document.createElement('div');
  welle.className = 'hero-ueb-welle';
  Object.assign(welle.style, { left: (k.x - r) + 'px', top: (k.y - r) + 'px',
                               width: 2 * r + 'px', height: 2 * r + 'px', background: k.farbe });
  karte.classList.add('hero-ueb-verdeckt');
  // HINTER den neuen Inhalt anhaengen: `updateTimerDisplay` schreibt in ALLE `.hero-v2-timer`,
  // und wer nur den ersten sucht, findet so die echte Uhr.
  karte.append(alt, welle);
  const aufraeumen = () => { alt.remove(); welle.remove(); karte.classList.remove('hero-ueb-verdeckt'); };
  _woUebergangAufraeumen.push(aufraeumen);
  return _animFahren(welle, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }],
                 { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
    .then(() => {
      if (v.nr !== _woUebergangNr) return;
      alt.remove();
      karte.classList.remove('hero-ueb-verdeckt');
      return _animFahren(welle, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    })
    .then(() => { if (v.nr === _woUebergangNr) aufraeumen(); });
}

// 3. Uebungskarten. Die NEUEN Karten hat die Zeichnung schon gebaut (samt Diagrammen); sie werden
// kurz aus der Liste genommen und die ALTEN Knoten wieder eingesetzt. Die alten gleiten von unten
// nach oben der Reihe nach hinaus, dann die neuen von oben nach unten herein. Karten unterhalb des
// Bildschirms bewegen sich nicht — bei acht Uebungen dauerte die Staffel sonst weit ueber eine
// Sekunde, ohne dass man etwas davon saehe. Die Verzoegerung ist deshalb auch nach der fuenften
// Karte gedeckelt.
function _woUebungenStaffel(v) {
  const liste = document.getElementById('active-ex-list');
  if (!liste) return Promise.resolve();
  const neu = [...liste.children];
  const alt = v.uebungen;
  const knopf = document.getElementById('wo-add-ex-wrap');
  if (!neu.length && !alt.length) return Promise.resolve();
  const imBild = el => el.getBoundingClientRect().top < window.innerHeight;
  neu.forEach(n => n.remove());
  alt.forEach(n => { n.style.pointerEvents = 'none'; liste.appendChild(n); });
  if (knopf) knopf.style.visibility = 'hidden';
  const aufraeumen = () => {
    [...alt, ...neu].forEach(n => n.getAnimations().forEach(a => a.cancel()));
    if (knopf) { knopf.getAnimations().forEach(a => a.cancel()); knopf.style.visibility = ''; }
  };
  _woUebergangAufraeumen.push(aufraeumen);
  const raus = alt.filter(imBild).reverse();
  alt.filter(n => !raus.includes(n)).forEach(n => { n.style.opacity = '0'; });
  return Promise.all(raus.map((n, i) => _animFahren(n,
      [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }],
      { duration: 150, delay: i * 40, fill: 'forwards' })))
    .then(() => {
      // Hat inzwischen jemand neu gezeichnet, gehoert die Liste nicht mehr uns.
      if (v.nr !== _woUebergangNr || alt.some(n => n.parentNode !== liste)) return;
      alt.forEach(n => n.remove());
      neu.forEach(n => liste.appendChild(n));
      const rein = neu.filter(imBild);
      const verz = i => Math.min(i, 5) * 80;
      const bewegungen = rein.map((n, i) => _animFahren(n,
        [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, delay: verz(i), easing: WO_UEB_KURVE, fill: 'backwards' }));
      if (knopf) {
        knopf.style.visibility = '';
        bewegungen.push(_animFahren(knopf, [{ opacity: 0 }, { opacity: 1 }],
          { duration: 280, delay: verz(rein.length), fill: 'backwards' }));
      }
      return Promise.all(bewegungen);
    })
    .then(() => { if (v.nr === _woUebergangNr) aufraeumen(); });
}

// Zeilenzahl fuer die zweispaltige Uebungsliste im Querformat. Das Grid fuellt
// spaltenweise; ohne diesen Wert wuesste es nicht, wo die erste Spalte endet.
// Im Hochformat ohne Wirkung, dort ist die Liste kein Grid.
function _setzeUebungsSpalten(container, anzahl) {
  if (container) container.style.setProperty('--ex-rows', Math.max(1, Math.ceil(anzahl / 2)));
}

function renderPreviewWorkout(planDay, mode = 'preview', containerId = 'active-ex-list') {

  // Cards (read-only target view). mode='libday' rendert dieselben Cards für einen
  // Bibliotheks-Trainingstag in den Container `containerId` (Drag&Drop/Add routen zum Lib-Tag).
  _setzeUebungsSpalten(document.getElementById(containerId), planDay.exercises.length);
  document.getElementById(containerId).innerHTML = planDay.exercises.map((pe, ei) => {
    const ex = getEx(pe.exId);
    if (!ex) return '';
    const col = colorForExercise({ exId: pe.exId });
    const last = getLastExData(pe.exId);
    const lastStr = last ? `Zuletzt: ${last.sets.length}×${last.sets[0]?.reps||'?'} @ ${last.maxWeight} kg` : '';
    const exIdKey = pe.exId;
    const collapsedCls = isAexExpanded(exIdKey) ? '' : 'collapsed';
    // Pro-Satz-Tabelle als ZEILEN (je Satz eine Zeile: Wdh | kg). Werte: „letzte Einheit gewinnt"
    // (displaySetsForPe); Übernahme auf nachfolgende Sätze ist feld-spezifisch (Wdh→Wdh, kg→kg).
    const ptSets = displaySetsForPe(pe, last);
    // BEARBEITBAR ist die Tabelle nur im Trainingstag-Detail (`mode === 'libday'`).
    // Auf der Seite „Gym" im Trainings-Tab steht dieselbe Karte NUR ZUM LESEN da
    // (13.09.2026, Leonard-Entscheidung: Gymtage werden ausschliesslich in ihrer
    // Detailansicht angepasst). Vorher oeffnete ein Tipp dort den Zahlenblock und schrieb
    // die Werte direkt in den Trainingstag — also in jeden Plan, der ihn verwendet.
    const editierbar = mode === 'libday';
    const zelle = (si, feld, wert) => editierbar
      ? `<div class="aex-v2-inp" style="--c:${col.c}" role="button" tabindex="0"
             data-np-ctx="preview" data-np-day="${planDay.id}" data-np-mode="${mode}" data-np-ei="${ei}" data-np-si="${si}" data-np-field="${feld}" data-np-label="${escapeHtml(ex.name)}"
             aria-label="${feld === 'reps' ? 'Wiederholungen' : 'Gewicht'} Satz ${si+1}"
             onclick="openNumpadFromInput(this)">${wert === '' ? '–' : wert}</div>`
      : `<div class="aex-v2-inp aex-v2-inp-lesen" style="--c:${col.c}">${wert === '' ? '–' : wert}</div>`;
    const ptRows = ptSets.map((s, si) => `<div class="aex-v2-srow">
            <span class="aex-v2-snum">${si+1}</span>
            ${zelle(si, 'reps', s.reps)}
            ${zelle(si, 'weight', s.weight)}
          </div>`).join('');
    return `<div class="aex-v2 ${collapsedCls}" id="aex-${ei}" data-ex="${exIdKey}" style="--c:${col.c}"
                 ${editierbar ? _aexZiehAttribute(ei, `'${mode}','${planDay.id}'`) : ''}>
      ${_aexKopfOeffnen(exIdKey, editierbar)}
        <div class="aex-fig-huelle">${figKleinHTML(ex.id, 'aex-fig')}<div class="aex-v2-num">${ei+1}</div></div>
        <div class="aex-v2-info">
          <div class="aex-v2-name">${escapeHtml(ex.name)}</div>
          ${lastStr ? `<div class="aex-v2-last">${lastStr}</div>` : ''}
        </div>
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </div>
      <div class="aex-v2-body">
        <div class="aex-v2-table">
          <div class="aex-v2-srow head"><span>Satz</span><span>Wdh.</span><span>kg</span></div>
          ${ptRows}
        </div>
        <div class="aex-v2-notes-col">
          <div class="aex-v2-notes">
            <textarea class="aex-v2-notes-area" data-ex-id="${ex.id}" placeholder="Notizen"
                      onchange="saveExerciseNote('${ex.id}', this.value)">${escapeHtml(ex.notes || '')}</textarea>
          </div>
        </div>
      </div>
      <div class="aex-v2-actions">
        ${editierbar ? `<button class="btn btn-ghost btn-sm" onclick="addPreviewSet('${planDay.id}',${ei},'${mode}')">+ Satz</button>
        ${ptSets.length > 1 ? `<button class="btn btn-ghost btn-sm" onclick="removePreviewSet('${planDay.id}',${ei},'${mode}')">− Satz</button>` : ''}
        <button class="btn btn-ghost btn-sm aex-skip-btn" onclick="removeLibDayExercise(${ei})">Übung entfernen</button>` : ''}
        <button class="btn btn-ghost btn-sm aex-v2-details" onclick="toggleAexChart('${exIdKey}')">Details</button>
      </div>
      ${aexChartOffen.has(exIdKey) ? `<div class="aex-v2-chart">${exChartHTML(ex.id, 'aex-chart-' + exIdKey)}</div>` : ''}
    </div>`;
  }).join('');
  _renderAexCharts();
}

// Pro-Satz-Ziel editieren (Wdh/kg) in den Vorschau-Karten (Workouts-Vorschau + Trainingstag-Detail).
// Vorbefüllen: der geänderte Wert wird auf alle NACHFOLGENDEN Sätze übernommen (bleiben einzeln
// editierbar). Beide Modi editieren denselben globalen Bibliothek-Tag (planDay.id = globale Tag-ID).
// Anzeige-Werte der Pro-Satz-Tabelle in Vorschau/Bibliothek: „letzte Einheit gewinnt", solange die
// letzte ABGESCHLOSSENE Einheit neuer ist als die letzte manuelle Bearbeitung (pe.setsUpdatedAt) —
// sonst die gespeicherten Tag-Werte. Satz-Anzahl = die des Tags; je Satz aus der letzten Einheit
// vorbefüllt (sonst gespeicherter Wert). last = getLastExData(pe.exId).
function displaySetsForPe(pe, last) {
  const base = peSets(pe);
  const useLast = last && Array.isArray(last.sets) && (last.date || 0) > (pe.setsUpdatedAt || 0);
  if (!useLast) return base.map(s => ({ reps: s.reps, weight: s.weight }));
  return base.map((s, i) => {
    const ls = last.sets[i];
    return {
      reps:   (ls && ls.reps   != null && String(ls.reps)   !== '') ? String(ls.reps)   : s.reps,
      weight: (ls && ls.weight != null && String(ls.weight) !== '') ? String(ls.weight) : s.weight,
    };
  });
}
function _withPreviewDayEx(dayId, ei, fn, mode) {
  const days = DB.getTrainingDays();
  const day = days.find(d => d.id === dayId);
  if (!day || !Array.isArray(day.exercises) || !day.exercises[ei]) return;
  fn(day.exercises[ei]);
  DB.saveTrainingDays(days);
  syncActiveWorkoutWithPlanDay(dayId);
  if (mode === 'libday') renderLibDayDetail();
  else if (currentScreen === 'workouts') renderWorkoutsScreen();
}
function updatePreviewSetTarget(dayId, ei, si, field, value, mode) {
  const v = (field === 'reps')
    ? String(value).replace(/[^\d]/g, '')
    : String(value).replace(',', '.').replace(/[^\d.]/g, '');
  _withPreviewDayEx(dayId, ei, (pe) => {
    // aktuelle Anzeige (letzte Einheit bzw. gespeichert) als Basis fixieren, dann Änderung anwenden →
    // ab jetzt „gewinnen" die eigenen Werte (setsUpdatedAt = jetzt), bis es eine neuere Einheit gibt.
    pe.sets = displaySetsForPe(pe, getLastExData(pe.exId)).map(s => ({ reps: s.reps, weight: s.weight }));
    if (!pe.sets[si]) return;
    pe.sets[si][field] = v;
    for (let k = si + 1; k < pe.sets.length; k++) pe.sets[k][field] = v; // NUR dasselbe Feld (Wdh→Wdh, kg→kg)
    pe.setsUpdatedAt = Date.now();
    _syncPeScalars(pe);
  }, mode);
}
function addPreviewSet(dayId, ei, mode) {
  _withPreviewDayEx(dayId, ei, (pe) => {
    pe.sets = displaySetsForPe(pe, getLastExData(pe.exId)).map(s => ({ reps: s.reps, weight: s.weight }));
    if (pe.sets.length >= 12) return;
    const lastS = pe.sets[pe.sets.length - 1] || { reps: '8', weight: '' };
    pe.sets.push({ reps: lastS.reps, weight: lastS.weight });
    pe.setsUpdatedAt = Date.now();
    _syncPeScalars(pe);
  }, mode);
}
function removePreviewSet(dayId, ei, mode) {
  _withPreviewDayEx(dayId, ei, (pe) => {
    pe.sets = displaySetsForPe(pe, getLastExData(pe.exId)).map(s => ({ reps: s.reps, weight: s.weight }));
    if (pe.sets.length <= 1) return;
    pe.sets.pop();
    pe.setsUpdatedAt = Date.now();
    _syncPeScalars(pe);
  }, mode);
}

function renderActiveWorkout() {
  const wo = DB.getActive();
  if (!wo) return;


  // Ist keine Karte offen (frisch gestartet oder App zwischendurch neu geladen), die nächste
  // unerledigte Übung aufklappen. Der Klappzustand lebt nur im Speicher — ohne das stünde man
  // nach einem Neustart mitten im Training wieder vor lauter zugeklappten Karten.
  ensureActiveExpanded(wo);

  // Exercise cards
  // DIE AKTUELLE UEBUNG (11.10.2026, Leonard-Wunsch „C ohne Scheibe + A"): die erste weder
  // erledigte noch uebersprungene — dieselbe, die nach dem letzten Satz von selbst aufklappt.
  // Sie traegt einen Rahmen im Gym-Gruen. Das Etikett „Jetzt" ueber dem Namen ist am 11.10.2026
  // wieder entfallen (Leonard-Wunsch, v431).
  const aktuellIdx = wo.exercises.findIndex(e => !e.done && !e.skipped);
  _setzeUebungsSpalten(document.getElementById('active-ex-list'), wo.exercises.length);
  document.getElementById('active-ex-list').innerHTML = wo.exercises.map((ex, ei) => {
    const col = colorForExercise(ex);
    const last = getLastExData(ex.exId || ex.id);
    const lastRoh = last ? `Zuletzt: ${last.sets.length}×${last.sets[0]?.reps||'?'} @ ${last.maxWeight} kg` : '';
    // Einordnung der heutigen Eingaben: Bestleistung der Übung und — sobald das heutige
    // Höchstgewicht über der letzten Einheit liegt — die Differenz dazu. Progressive
    // Steigerung ist der Zweck des Tagebuchs; das Rechnen dafür gehört nicht in den Kopf.
    const prW = getExercisePR(ex.exId || ex.id);
    const todayMax = _uebungMaxKg(ex, wo);   // bewegte Last (v537)
    const diffToLast = (last && todayMax > 0) ? +(todayMax - last.maxEff).toFixed(1) : 0;
    // Die Differenz gehoert zur ZULETZT-Zeile — sie vergleicht ja mit genau dieser Einheit
    // (Leonard-Wunsch 05.09.2026). „Best" steht allein auf der Zeile darunter.
    const diffStr = diffToLast > 0
      ? `<span class="aex-cmp-up">+${diffToLast} kg</span>`
      : (diffToLast < 0 ? `<span class="aex-cmp-down">${diffToLast} kg</span>` : '');
    const cmpStr = prW ? `<div class="aex-v2-cmp"><span class="aex-cmp-pr">Best ${fmtKg(prW)}${kgZusatz(ex.exId || ex.id)}</span></div>` : '';
    // Pro-Satz-Tabelle als ZEILEN: je Satz eine Zeile (Wdh | kg | Haken); erledigte Sätze sind
    // gesperrt/markiert. Der Haken ist im Training die wichtigste Interaktion — er beantwortet
    // „welcher Satz kommt jetzt?" und startet die Satzpause.
    const setRows = ex.sets.map((s, si) => `<div class="aex-v2-srow${s.done ? ' set-done' : ''}">
            <span class="aex-v2-snum">${si+1}</span>
            <div class="aex-v2-inp ${s.done?'done-inp is-disabled':''}" style="--c:${col.c}" role="button" tabindex="${s.done?-1:0}"
                 data-np-ctx="active" data-np-ei="${ei}" data-np-si="${si}" data-np-field="reps" data-np-label="${escapeHtml(ex.name)}"
                 aria-label="Wiederholungen Satz ${si+1}" onclick="openNumpadFromInput(this)">${s.reps === '' ? '–' : s.reps}</div>
            <div class="aex-v2-inp ${s.done?'done-inp is-disabled':''}" style="--c:${col.c}" role="button" tabindex="${s.done?-1:0}"
                 data-np-ctx="active" data-np-ei="${ei}" data-np-si="${si}" data-np-field="weight" data-np-label="${escapeHtml(ex.name)}"
                 aria-label="Gewicht Satz ${si+1}" onclick="openNumpadFromInput(this)">${s.weight === '' ? '–' : s.weight}</div>
            <button class="aex-v2-setcheck${s.done ? ' on' : ''}" onclick="event.stopPropagation();toggleSetDone(${ei},${si})"
                    aria-label="Satz ${si+1} ${s.done ? 'wieder öffnen' : 'als erledigt markieren'}" aria-pressed="${s.done ? 'true' : 'false'}">
              <svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
          </div>`).join('');

    const stateCls = ex.done ? 'done' : (ex.skipped ? 'skipped' : '');
    const exIdKey = ex.exId || ex.id;
    const collapsedCls = isAexExpanded(exIdKey) ? '' : 'collapsed';
    const aktuell = ei === aktuellIdx;
    return `<div class="aex-v2 ${stateCls} ${collapsedCls}${aktuell ? ' aktuell' : ''}" id="aex-${ei}" data-ex="${exIdKey}" style="--c:${col.c}"
                 ${_aexZiehAttribute(ei, `'active'`)}>
      ${_aexKopfOeffnen(exIdKey)}
        <div class="aex-fig-huelle">${figKleinHTML(ex.exId || ex.id, 'aex-fig')}<div class="aex-v2-num${stateCls ? '' : ' offen'}">${ei+1}</div></div>
        <div class="aex-v2-info">
          <div class="aex-v2-name">${escapeHtml(ex.name)}</div>
          ${lastRoh ? `<div class="aex-v2-last">${lastRoh}${diffStr ? ` ${diffStr}` : ''}</div>` : ''}
          ${cmpStr}
        </div>
        <label class="aex-v2-done ${ex.done?'checked':''}" title="Ganze Übung als erledigt markieren">
          <input type="checkbox" aria-label="Ganze Übung als erledigt markieren" ${ex.done?'checked':''} onchange="toggleExDone(${ei},this.checked)">
          <div class="aex-v2-done-box"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></div>
        </label>
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </div>
      <div class="aex-v2-body">
        <div class="aex-v2-table">
          <div class="aex-v2-srow head"><span>Satz</span><span>Wdh.</span><span>kg</span><span></span></div>
          ${setRows}
        </div>
        <div class="aex-v2-notes-col">
          <div class="aex-v2-notes">
            <textarea class="aex-v2-notes-area" data-ex-id="${ex.exId || ex.id}" placeholder="Notizen"
                      onchange="updateNotes(${ei},this.value)">${escapeHtml(getEx(ex.exId || ex.id)?.notes || '')}</textarea>
          </div>
        </div>
      </div>
      ${ex.done
        ? `<div class="aex-v2-actions">
             <button class="btn btn-ghost btn-sm aex-v2-details" onclick="toggleAexChart('${exIdKey}')">Details</button>
           </div>`
        : (ex.skipped
        ? `<div class="aex-v2-actions">
             <button class="btn btn-ghost btn-sm" onclick="unskipExercise(${ei})">↻ Wieder aktiv setzen</button>
           </div>`
        : `<div class="aex-v2-actions">
             <button class="btn btn-ghost btn-sm" onclick="addSet(${ei})">+ Satz</button>
             ${ex.sets.length > 1 ? `<button class="btn btn-ghost btn-sm" onclick="removeSet(${ei})">− Satz</button>` : ''}
             <button class="btn btn-ghost btn-sm aex-skip-btn" onclick="skipExercise(${ei})">» Überspringen</button>
             <button class="btn btn-ghost btn-sm aex-v2-details" onclick="toggleAexChart('${exIdKey}')">Details</button>
           </div>`)}
      ${aexChartOffen.has(exIdKey) ? `<div class="aex-v2-chart">${exChartHTML(ex.exId || ex.id, 'aex-chart-' + exIdKey)}</div>` : ''}
    </div>`;
  }).join('');
  _renderAexCharts();
}

// ─── Ein/Aus-Klapp-State der Workout-Tab-Cards ─────────────────────
// Default: alle Cards eingeklappt. Klick auf den Card-Header togglet
// fuer die jeweilige Uebung (per exId). State ist in-memory pro Session.
const expandedAexIds = new Set();
function isAexExpanded(exId) { return expandedAexIds.has(exId); }

// Aufgeklappte Verlaufsdiagramme INNERHALB der Uebungskarten (Schluessel = Kartenschluessel).
// Standard ist zu; beim Zuklappen der Karte wird der Eintrag entfernt, damit das Diagramm
// beim naechsten Aufklappen wieder geschlossen ist (Leonard-Wunsch 28.08.2026).
const aexChartOffen = new Set();
function toggleAexChart(key) {
  const auf = !aexChartOffen.has(key);
  if (auf) aexChartOffen.add(key);
  else aexChartOffen.delete(key);
  _aexDiagrammKlappen(_aexKarte(key), key, auf, () => {
    if (currentScreen === 'workouts') renderWorkoutsScreen();
    else if (currentScreen === 'day-detail') renderLibDayDetail();
  });
}
// Das Diagramm klappt MIT BEWEGUNG auf und zu (30.09.2026, Leonard-Wunsch) — gefahren wird wie
// beim Auf-/Zuklappen der Karte deren HOEHE, der Neuaufbau kommt danach.
// Beim AUFklappen steht der Diagrammblock noch nicht im DOM: Er wird VOR dem Messen leer
// eingesetzt (`.ex-chart-wrap` hat eine feste Hoehe, gezeichnet wird erst mit dem Neuaufbau) —
// dieselbe Loesung wie beim Aufklappen einer Uebung im Katalog (`_exItemKlappen`).
// Beim ZUklappen wird der Block nur zum MESSEN herausgenommen und bleibt bis zum Ende stehen.
function _aexDiagrammKlappen(karte, key, auf, danach) {
  if (!karte || karte.classList.contains('collapsed') || _bewegungReduziert() || !karte.animate) { danach(); return; }
  const von = karte.getBoundingClientRect().height;
  let block = karte.querySelector(':scope > .aex-v2-chart');
  if (auf && !block) {
    block = document.createElement('div');
    block.className = 'aex-v2-chart';
    block.innerHTML = exChartHTML(key, 'aex-chart-mess-' + key);
    karte.appendChild(block);
  }
  if (!block) { danach(); return; }
  const platz = block.nextSibling;
  if (!auf) block.remove();
  const bis = karte.getBoundingClientRect().height;
  if (!auf) karte.insertBefore(block, platz);
  if (Math.abs(bis - von) < 1) { danach(); return; }
  karte.style.overflow = 'hidden';
  _klappBewegung(karte, [{ height: von + 'px' }, { height: bis + 'px' }],
                 () => { karte.style.overflow = ''; danach(); });
}

// Diagramme in den Uebungskarten neu zeichnen. Eigene Liste, damit sie unabhaengig von
// Katalog und Einheiten-Detailansicht verwaltet werden.
let _aexCharts = [];
function _renderAexCharts() {
  _aexCharts.forEach(c => c.destroy());
  _aexCharts = [];
  document.querySelectorAll('.aex-v2-chart canvas').forEach(cv => {
    const chart = _zeichneExDiagramm(cv, cv.dataset.ex);
    if (chart) _aexCharts.push(chart);
  });
}
// Hat der Nutzer die letzte offene Karte selbst zugeklappt, bleibt alles zu — sonst würde
// sich die Karte sofort wieder öffnen und ließe sich nicht schließen.
let _aexUserClosedAll = false;
// Sorgt dafür, dass im laufenden Training die nächste unerledigte Übung offen ist.
function ensureActiveExpanded(wo) {
  if (!wo || !Array.isArray(wo.exercises) || _aexUserClosedAll) return;
  const open = wo.exercises.some(e => expandedAexIds.has(e.exId || e.id));
  if (open) return;
  const next = wo.exercises.find(e => !e.done && !e.skipped);
  if (next) expandedAexIds.add(next.exId || next.id);
}
// ─── Auf- und Zuklappen mit Bewegung (12.09.2026, Leonard-Wunsch) ────────────────────
// Das Umschalten baut die ganze Kartenliste neu auf — eine CSS-Transition auf `.collapsed`
// liefe deshalb NIE: Das Element ist beim ersten Zeichnen schon im Endzustand.
// Darum wird die HOEHE DER KARTE von Hand gefahren (Web Animations API) und der Neuaufbau
// erst danach ausgeloest. Das erfasst alles auf einmal — Koerper, Aktionsleiste, Diagramm,
// die Zeile „Zuletzt" und das Polster des Kopfes —, ohne dass das Markup umgebaut werden
// muesste. Der Inhalt selbst springt sofort in seine Endlage und wird von `overflow: hidden`
// beschnitten; genau so sieht ein Akkordeon aus.
// BEIM ZUKLAPPEN wird die Klasse nur zum MESSEN gesetzt und sofort wieder entfernt (dazwischen
// zeichnet der Browser nicht, es ist also unsichtbar) — sonst waere der Inhalt schon weg,
// bevor sich die Karte bewegt, und es schrumpfte eine leere Flaeche.
const KLAPP_MS = 200;
// Faehrt `keyframes` auf `el` und ruft `fertig` GENAU EINMAL — am Ende der Bewegung, bei einem
// Abbruch oder spaetestens ueber die Notbremse. Gemeinsamer Baustein der Uebungskarten und der
// Muskelgruppen im Katalog (13.09.2026).
// `fertig` zeichnet in beiden Faellen die Liste neu und setzt damit den Endzustand; das
// geschieht im selben Arbeitsschritt wie das Ende der Bewegung, es blitzt also nichts dazwischen
// auf (die Animation haelt ihren Endwert nicht — `fill` ist bewusst nicht gesetzt).
// NOTBREMSE: Die Zeitleiste des Dokuments steht still, solange die Seite nicht sichtbar ist
// (App im Hintergrund, versteckte Browser-Ansicht) — `onfinish` kaeme dann NIE, das Element
// bliebe mit fester Hoehe stehen und die Liste wuerde nie neu gezeichnet. Der Wecker holt beides
// nach. Dieselbe Vorsichtsmassnahme wie in `_tabFahrt`.
function _klappBewegung(el, keyframes, fertig) {
  const anim = el.animate(keyframes, { duration: KLAPP_MS, easing: 'ease' });
  let erledigt = false;
  const ende = () => {
    if (erledigt) return;
    erledigt = true;
    clearTimeout(wecker);
    if (anim.playState === 'running') anim.cancel();
    fertig();
  };
  const wecker = setTimeout(ende, KLAPP_MS + 300);
  anim.onfinish = ende;
  anim.oncancel = ende;
}
// Faehrt die Hoehe von `el` von `von` nach `bis` (sichtbare Rahmenhoehen wie
// `getBoundingClientRect`) — fuer Kaesten, die aus dem NICHTS erscheinen oder GANZ
// verschwinden (Kalender-Fusszeile, Wettkampfkarte im Zeitstrahl; 13.09.2026).
// Das senkrechte Polster faehrt MIT: Bei `box-sizing: border-box` (global gesetzt) kann ein
// Kasten nicht flacher werden als sein Polster — ohne das bliebe bei Hoehe 0 ein 12px-Streifen
// stehen, und es spraenge am Anfang bzw. Ende genau darum.
// `overflow: hidden` und den Endzustand setzt der AUFRUFER (er weiss, ob inzwischen eine neuere
// Bewegung laeuft).
function _boxFahren(el, von, bis, fertig) {
  const cs = getComputedStyle(el);
  const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
  const pad = pt + pb;
  const bild = (h) => (h < pad && pad > 0)
    ? { height: h + 'px', paddingTop: (h * pt / pad) + 'px', paddingBottom: (h * pb / pad) + 'px' }
    : { height: h + 'px', paddingTop: pt + 'px', paddingBottom: pb + 'px' };
  _klappBewegung(el, [bild(von), bild(bis)], fertig);
}
function _bewegungReduziert() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function _aexKarte(exId) {
  return document.querySelector(`.aex-v2[data-ex="${CSS.escape(String(exId))}"]`);
}
function _aexKlappAnimieren(el, auf, danach) {
  if (!el || _bewegungReduziert() || !el.animate) { danach(); return; }
  const von = el.getBoundingClientRect().height;
  el.classList.toggle('collapsed', !auf);
  const bis = el.getBoundingClientRect().height;
  if (!auf) el.classList.remove('collapsed');   // Inhalt bis zum Ende stehen lassen
  if (Math.abs(bis - von) < 1) { if (!auf) el.classList.add('collapsed'); danach(); return; }
  el.style.overflow = 'hidden';
  _klappBewegung(el, [{ height: von + 'px' }, { height: bis + 'px' }],
                 () => { el.style.overflow = ''; danach(); });
}

// ─── Muskelgruppen im Katalog klappen ebenso (13.09.2026, Leonard-Wunsch) ────────────
// Gleiche Dauer, gleiche Kurve, gleiche Notbremse wie die Uebungskarten — gefahren wird hier
// aber die LISTE (`.ex-list`), nicht die Gruppe: Die Gruppe mit `overflow: hidden` zu
// beschneiden, schnitte waehrend der Bewegung den weichen Schatten des Knopfes und der Liste ab.
// Die Liste hat `overflow: hidden` ohnehin, und ihr eigener Schatten liegt ausserhalb davon.
// FALLE Abstand: Zwischen Knopf und Liste liegen 11.2px (`margin-bottom` des Knopfes). Im
// EINGEKLAPPTEN Zustand verschmilzt dieser Abstand mit dem 14px-Abstand unter der Gruppe — die
// Gruppe ist dann nur so hoch wie ihr Knopf. Eine Liste mit Hoehe 0, die noch im Fluss steht,
// haelt die 11.2px dagegen fest: Es sprang am Anfang des Aufklappens und am Ende des Zuklappens
// um genau diesen Betrag. Deshalb faehrt die Liste ihren `margin-top` mit, von −11.2px (hebt den
// Knopfabstand auf) bis 0. Gelesen wird der Wert am Knopf, nicht fest verdrahtet.
// Der KOPF springt sofort in den neuen Zustand (`aria-expanded` dreht den Pfeil) — so dreht
// sich der Pfeil mit der Bewegung statt danach. (Die Anzahl „(4)", die bis zum 21.09.2026 dabei
// erschien bzw. verschwand, ist entfallen.)
function _exGruppe(key) {
  return document.querySelector(`#ex-view-list .ex-group[data-gruppe="${CSS.escape(key)}"]`);
}
function _gruppeKlappAnimieren(gruppe, auf, danach) {
  const liste = gruppe && gruppe.querySelector(':scope > .ex-list');
  const knopf = gruppe && gruppe.querySelector(':scope > .ex-group-btn');
  if (!liste || !knopf || _bewegungReduziert() || !liste.animate) { danach(); return; }
  knopf.setAttribute('aria-expanded', auf ? 'true' : 'false');
  const luecke = parseFloat(getComputedStyle(knopf).marginBottom) || 0;
  gruppe.classList.remove('collapsed');   // Liste in BEIDE Richtungen sichtbar halten
  const hoehe = liste.getBoundingClientRect().height;
  if (hoehe < 1) { danach(); return; }
  const zu    = { height: '0px', marginTop: -luecke + 'px' };
  const offen = { height: hoehe + 'px', marginTop: '0px' };
  _klappBewegung(liste, auf ? [zu, offen] : [offen, zu], danach);
}

// ─── Die drei Archive im Plan-Tab klappen ebenso (18.09.2026, Leonard-Wunsch) ────────
// „Archivierte Gympläne", „Archivierte Gymtage" und „Archivierte Laufpläne": gleiche 200ms,
// gleiche Kurve, gleiche Notbremse wie Muskelgruppen und Uebungskarten. Die archivierten
// Eintraege stehen dafuer in EINER Huelle hinter dem Knopf (`.archiv-inhalt`), gefahren wird
// deren Hoehe.
// BESCHNITTEN WIRD PER `overflow: hidden` an der Huelle, und gefahren wird ueber `_boxFahren`
// (Hoehe UND senkrechtes Polster — das Gymtage-Raster traegt unten 8px fuer die Schatten der
// letzten Kachelreihe, und ein Kasten kann bei `box-sizing: border-box` nicht flacher werden
// als sein Polster).
// Bis zum 26.09.2026 lief stattdessen ein `clip-path` mit: Auf dem iPhone blieb danach ein
// Streifen der archivierten Karten am rechten Rand stehen (Leonard-Meldung mit Screenshot) —
// die Clip-Bewegung legt das Element auf eine eigene Compositor-Ebene, deren rechter Rand beim
// Entfernen nicht neu gezeichnet wurde. Die Schatten, wegen derer der `clip-path` gewaehlt
// worden war, bleiben trotzdem heil, siehe `.archiv-inhalt` im CSS.
// Das Archiv steht immer ZULETZT in seiner Liste, darunter liegt nichts, was mitwandern
// muesste. Die Hoehe faehrt trotzdem mit: Beim Zuklappen weit unten zieht die Seite so
// gleichmaessig nach, statt am Ende um die ganze Archivhoehe zu springen.
// Der KNOPF steht seit dem 26.09.2026 oben rechts im Kopf und springt sofort in den neuen
// Zustand (gefuellt = offen, `syncPlansArchivBtn`) — die Bewegung laeuft darunter weiter. Bis
// dahin stand er ueber den Eintraegen in der Liste und drehte dabei seinen Pfeil.
// TOKEN (`_archivNr` an der Liste): Ein zweiter Tipp waehrend des Zuklappens entwertet dessen
// Neuzeichnen am Ende — sonst raeumte es das inzwischen wieder geoeffnete Archiv ab.
function _archivKlappen(listeId, auf, zeichnen) {
  const liste = document.getElementById(listeId);
  const nr = liste ? (liste._archivNr = (liste._archivNr || 0) + 1) : 0;
  syncPlansArchivBtn();
  if (!liste || _bewegungReduziert() || !liste.animate || !liste.clientWidth) { zeichnen(); return; }
  if (auf) {
    zeichnen();
    const inhalt = liste.querySelector(':scope > .archiv-inhalt');
    const h = inhalt ? inhalt.getBoundingClientRect().height : 0;
    if (h < 1) return;
    _boxFahren(inhalt, 0, h, () => {});
    return;
  }
  const inhalt = liste.querySelector(':scope > .archiv-inhalt');
  const h = inhalt ? inhalt.getBoundingClientRect().height : 0;
  if (h < 1) { zeichnen(); return; }
  _boxFahren(inhalt, h, 0, () => { if (liste._archivNr === nr) zeichnen(); });
}

function toggleAexCollapse(exId, ev) {
  if (ev) {
    // Klick auf die Erledigt-Box soll NICHT togglen. (Der frueher hier mitgeprüfte
    // Drag-Griff `.aex-drag-handle` ist entfallen — das Sortieren haengt am ganzen Kopf.)
    const t = ev.target;
    if (t.closest && t.closest('.aex-v2-done')) return;
  }
  const auf = !expandedAexIds.has(exId);
  if (auf) {
    expandedAexIds.add(exId);
  } else {
    expandedAexIds.delete(exId);
    aexChartOffen.delete(exId);      // Diagramm schliesst mit und bleibt zu
  }
  // Merken, ob der Nutzer bewusst alles zugeklappt hat (siehe ensureActiveExpanded)
  _aexUserClosedAll = expandedAexIds.size === 0;
  const neuZeichnen = () => {
    if (currentScreen === 'workouts') renderWorkoutsScreen();
    else if (currentScreen === 'day-detail') renderLibDayDetail();
  };
  _aexKlappAnimieren(_aexKarte(exId), auf, neuZeichnen);
}
// SVG-Chevron-Snippet fuer die Card-Header (gemeinsame Konstante)
const AEX_CHEV_SVG = '<svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>';

// ─── Zahlenblock ───────────────────────────────────────────────────
// Eigener Eingabeblock statt der iOS-Tastatur: große Tasten, Schnellschritte und
// keine Systemtastatur, die den halben Bildschirm verdeckt. Die Felder selbst sind
// readonly — ein Tipp öffnet dieses Sheet, der Wert wird beim Schließen übernommen.
let npState = null;   // { field, value, fresh, commit }

function openNumpadFromInput(el) {
  // Die Felder sind bewusst <div> und kein <input>: iOS zoomt beim Fokussieren eines
  // Eingabefelds automatisch hinein. Ohne Eingabefeld gibt es nichts zu fokussieren.
  if (!el || el.classList.contains('is-disabled')) return;
  const d = el.dataset;
  const field = d.npField;                       // 'reps' | 'weight'
  const isWeight = field === 'weight';
  const ctx = d.npCtx;                           // 'active' | 'preview'
  const ei = parseInt(d.npEi), si = parseInt(d.npSi);

  const commit = (val) => {
    if (ctx === 'active') {
      updateSet(ei, si, field, val);
      renderWorkoutsScreen();
    } else {
      updatePreviewSetTarget(d.npDay, ei, si, field, val, d.npMode);
    }
  };

  const shown = (el.textContent || '').trim();
  npState = { field, value: (shown === '–' ? '' : shown), fresh: true, commit };
  document.getElementById('np-title').textContent = d.npLabel || '';
  document.getElementById('np-sub').textContent =
    `Satz ${si + 1} · ${isWeight ? 'Gewicht' : 'Wiederholungen'}`;
  document.getElementById('np-unit').textContent = isWeight ? 'kg' : '×';
  document.getElementById('np-key-dot').style.visibility = isWeight ? '' : 'hidden';

  const steps = isWeight ? [-5, -2.5, 2.5, 5] : [-2, -1, 1, 2];
  document.getElementById('np-quick').innerHTML = steps.map(s =>
    `<button class="np-quick-btn" onclick="npStep(${s})">${s > 0 ? '+' : '−'}${Math.abs(s)}</button>`
  ).join('');

  npRenderValue();
  openModal('modal-numpad');
}

function npRenderValue() {
  const el = document.getElementById('np-value');
  if (el && npState) el.textContent = (npState.value === '' ? '–' : npState.value);
}

function npTap(key) {
  if (!npState) return;
  if (key === 'del') {
    npState.value = npState.value.slice(0, -1);
    npState.fresh = false;
  } else if (key === '.') {
    if (npState.fresh) { npState.value = '0'; npState.fresh = false; }
    if (!npState.value.includes('.')) npState.value += '.';
  } else {
    // Erste Ziffer ersetzt den alten Wert — beim Ändern von 60 auf 65 will niemand erst löschen.
    if (npState.fresh) { npState.value = ''; npState.fresh = false; }
    const dot = npState.value.indexOf('.');
    const decimals = dot >= 0 ? npState.value.length - dot - 1 : 0;
    if (decimals >= 2) return;                                  // höchstens zwei Nachkommastellen
    if (npState.value.replace('.', '').length < 5) npState.value += key;
  }
  npRenderValue();
}

function npStep(delta) {
  if (!npState) return;
  const cur = parseFloat(npState.value.replace(',', '.')) || 0;
  const next = Math.max(0, Math.round((cur + delta) * 100) / 100);
  npState.value = String(next);
  // Der Schritt schließt die Eingabe ab: Eine danach getippte Ziffer beginnt neu,
  // sonst entstünde aus „+2.5" und einer 6 der Unsinnswert 82.56.
  npState.fresh = true;
  npRenderValue();
}

function closeNumpad() {
  const st = npState;
  npState = null;
  closeModal('modal-numpad');
  if (!st) return;
  // Trailing-Punkt abschneiden ("62." → "62")
  let v = st.value.replace(',', '.');
  if (v.endsWith('.')) v = v.slice(0, -1);
  st.commit(v);
}

function updateSet(ei, si, field, value) {
  const wo = DB.getActive();
  if (!wo) return;
  const ex = wo.exercises[ei];
  ex.sets[si][field] = value;
  // Auto-propagate to subsequent (non-done) sets only
  for (let k = si + 1; k < ex.sets.length; k++) {
    if (!ex.sets[k].done) ex.sets[k][field] = value;
  }
  DB.saveActive(wo);
  // Nachfolgende (nicht erledigte) Felder ohne Full-Re-Render aktualisieren (Fokus bleibt erhalten).
  // Neues Zeilen-Layout: je Satz zwei Inputs in DOM-Reihenfolge [Wdh, kg] → idx/2 = Satz, idx%2: 0=Wdh, 1=kg.
  document.querySelectorAll(`.aex-v2[id="aex-${ei}"] .aex-v2-inp`).forEach((inp, idx) => {
    const setIdx = Math.floor(idx / 2);
    const isReps = (idx % 2 === 0);
    if (setIdx <= si) return;                               // frühere/aktuellen Satz nicht anfassen
    if (!ex.sets[setIdx] || ex.sets[setIdx].done) return;   // erledigte Sätze nicht anfassen
    const shown = (value === '' ? '–' : value);
    if (isReps && field === 'reps')    inp.textContent = shown;
    if (!isReps && field === 'weight') inp.textContent = shown;
  });
}

function updateNotes(ei, value) {
  const wo = DB.getActive();
  if (!wo) return;
  const workoutEx = wo.exercises[ei];
  const id = workoutEx.exId || workoutEx.id;
  // Persist to the GLOBAL exercise note (single source of truth)
  const exs = DB.getExercises();
  const ex = exs.find(e => e.id === id);
  if (ex) { ex.notes = value; DB.saveExercises(exs); }
  // Mirror onto the workout entry so the saved session history keeps a snapshot
  workoutEx.notes = value;
  DB.saveActive(wo);
}

// Feiert die Bestleistung einer komplett abgehakten Uebung, einmal je Session. Aus
// `toggleSetDone` (letzter Satz) und `toggleExDone` (ganze Uebung auf einmal).
function _bestleistungFeiern(ex, wo) {
  if (ex.prCelebrated) return;
  const best = _uebungMaxKg(ex, wo);   // bewegte Last (v537)
  const prevBest = getExercisePR(ex.exId || ex.id) || 0;   // aus GESPEICHERTEN Einheiten
  if (!(best > 0 && best > prevBest)) return;
  ex.prCelebrated = true;
  celebratePR(ex.name, best, prevBest);
}

function toggleExDone(ei, checked) {
  const wo = DB.getActive();
  if (!wo) return;
  wo.exercises[ei].done = checked;
  if (checked) wo.exercises[ei].skipped = false; // mutually exclusive
  // Alle Sätze mit abhaken bzw. wieder öffnen
  if (Array.isArray(wo.exercises[ei].sets)) {
    wo.exercises[ei].sets.forEach(s => s.done = checked);
  }
  // Card-Collapse-Flow: erledigte Card einklappen (User-Wunsch),
  // bei checked=false (Erledigt-Haekchen rausnehmen) keine Aenderung am Set.
  if (checked) {
    const exId = wo.exercises[ei].exId || wo.exercises[ei].id;
    expandedAexIds.delete(exId);
    _bestleistungFeiern(wo.exercises[ei], wo);
    stopRestTimer();   // kein Satz mehr offen — wie beim Abhaken des letzten Satzes
  }
  DB.saveActive(wo);
  renderWorkoutsScreen();

  // Auto-Expand der naechsten unerledigten Card — KEIN Scroll mehr (User-Wunsch).
  if (checked) {
    setTimeout(() => { expandNextExercise(); }, 50);
  }
}

// Einzelnen Satz abhaken. Kern-Interaktion im Training: markiert den Satz als erledigt,
// startet die Satzpause und hakt die Übung automatisch ab, sobald alle Sätze stehen.
function toggleSetDone(ei, si) {
  const wo = DB.getActive();
  if (!wo) return;
  const ex = wo.exercises[ei];
  if (!ex || !Array.isArray(ex.sets) || !ex.sets[si]) return;
  const nowDone = !ex.sets[si].done;
  ex.sets[si].done = nowDone;

  // Wer einen Satz abhakt, trainiert wieder — eine laufende Pause endet damit von selbst
  // (Leonard-Wunsch 05.09.2026). Nur beim Abhaken, nicht beim Zuruecknehmen: Ein irrtuemlich
  // gesetzter Haken soll die Uhr nicht ungewollt starten.
  const pauseBeendet = nowDone && wo.paused;
  if (pauseBeendet) {
    wo.pausedTotal = (wo.pausedTotal || 0) + (Date.now() - (wo.pausedAt || Date.now()));
    wo.pausedAt = null;
    wo.paused = false;
  }

  const allDone = ex.sets.length > 0 && ex.sets.every(s => s.done);
  ex.done = allDone;
  if (allDone) ex.skipped = false;
  const exId = ex.exId || ex.id;
  if (allDone) expandedAexIds.delete(exId);

  // Bestleistung feiern, sobald die ÜBUNG komplett steht — nicht nach jedem einzelnen
  // Satz. Zwischen den Sätzen wäre die Animation eine Unterbrechung; am Ende der Übung
  // ist sie der Abschluss. Gewertet wird der schwerste Satz der Übung.
  if (allDone) _bestleistungFeiern(ex, wo);

  DB.saveActive(wo);
  // ACHTUNG Reihenfolge: `ensureTimerActive` liest den Zustand aus dem Speicher — erst nach
  // `saveActive` aufrufen, sonst sieht es die Einheit noch als pausiert.
  if (pauseBeendet) { ensureTimerActive(); updateTimerDisplay(); showToast('Gym Session fortgesetzt'); }
  renderWorkoutsScreen();
  // Kurze Rueckmeldung auf den Tipp (16.09.2026, Leonard-Wunsch) — nur beim SETZEN des Hakens.
  // Beim Zuruecknehmen waere ein Puls eine Belohnung fuer das Gegenteil.
  if (nowDone) _satzHakenPuls(exId, si);

  // Satzpause läuft nur ZWISCHEN Sätzen einer Übung. Nach dem letzten Satz gibt es nichts
  // mehr abzuwarten — dort folgt der Wechsel zur nächsten Übung, nicht die nächste Wdh.
  const stillOpen = ex.sets.some(s => !s.done);
  if (nowDone && stillOpen) startRestTimer(exId, ex.name);
  else if (allDone) stopRestTimer();   // letzten Satz früher abgehakt → laufende Pause beenden
  // Übung fertig → nächste offene Card aufklappen (gleiche Mechanik wie beim Erledigt-Haken)
  if (allDone) setTimeout(() => { expandNextExercise(); }, 50);
}

// Das Kaestchen des gerade abgehakten Satzes pulst einmal. Die Karte wird beim Abhaken neu
// gebaut, deshalb wird das Kaestchen NACH dem Zeichnen gesucht: ueber `data-ex` die Karte, darin
// das `si`-te Kaestchen. Ist die Uebung damit komplett, klappt die Karte zu — dann gibt es
// nichts mehr zu pulsen, und der Abschluss hat ohnehin seinen eigenen Moment.
function _satzHakenPuls(exId, si) {
  if (_bewegungReduziert()) return;
  const karte = _aexKarte(exId);
  const box = karte && karte.querySelectorAll('.aex-v2-setcheck')[si];
  if (!box || !box.offsetHeight) return;
  _animFahren(box, [{ transform: 'scale(1)' }, { transform: 'scale(1.18)', offset: .35 }, { transform: 'scale(1)' }],
              { duration: 260, easing: 'ease-out' })
    .then(() => box.getAnimations().forEach(a => a.cancel()));
}

// ─── Bestleistungs-Moment ──────────────────────────────────────────
// Kurze Feier direkt beim Abhaken des Satzes. Der Rekord passiert im Training,
// nicht in der Auswertung — also gehört die Rückmeldung auch dorthin.
function celebratePR(name, weight, prev) {
  if (navigator.vibrate) navigator.vibrate([40, 60, 120]);
  const diff = prev > 0 ? weight - prev : 0;
  showToast(`Bestleistung: ${fmtKg(weight)} kg${diff > 0 ? ` (+${fmtKg(diff)})` : ''} — ${name}`);

  // Wer Bewegung reduziert haben möchte, bekommt nur die Meldung.
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const burst = document.createElement('div');
  burst.className = 'pr-burst';
  const colors = ['#F59E0B', '#10B981', '#0EA5E9', '#F43F5E', '#FACC15'];
  let html = '';
  for (let i = 0; i < 22; i++) {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.35;
    const dur = 1.1 + Math.random() * 0.7;
    const rot = Math.floor(Math.random() * 360);
    const c = colors[i % colors.length];
    const size = 6 + Math.floor(Math.random() * 6);
    html += `<i style="left:${left}%;background:${c};width:${size}px;height:${size * 1.6}px;
             animation-delay:${delay}s;animation-duration:${dur}s;transform:rotate(${rot}deg)"></i>`;
  }
  burst.innerHTML = html;
  document.body.appendChild(burst);
  setTimeout(() => burst.remove(), 2200);
}

// Gewichtsangabe mit Punkt als Dezimaltrenner (Leonard-Wunsch, 20.08.2026) — deshalb
// bewusst KEIN toLocaleString('de-DE'), das würde ein Komma setzen.
function fmtKg(v) {
  return String(Math.round(v * 100) / 100);
}

// Bestleistung als Bild sichern/teilen. Auf dem iPhone öffnet das das Teilen-Menü,
// sonst wird die Datei heruntergeladen.
function sharePRCard(name, weight, prev, dateTs) {
  const W = 1080, H = 1350;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');

  c.fillStyle = '#0F172A'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#10B981';
  c.fillRect(0, 0, W, 10);

  c.textAlign = 'center';
  c.fillStyle = '#5DBBA8';
  c.font = '600 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  c.fillText('N E U E   B E S T L E I S T U N G', W/2, 300);

  c.fillStyle = '#FFFFFF';
  c.font = '800 190px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  c.fillText(`${fmtKg(weight)} kg`, W/2, 500);

  c.fillStyle = '#CBD5E1';
  c.font = '500 46px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  // Lange Übungsnamen umbrechen statt abschneiden
  const words = String(name).split(' ');
  let line = '', y = 590;
  words.forEach(word => {
    const test = line ? line + ' ' + word : word;
    if (c.measureText(test).width > W - 160 && line) { c.fillText(line, W/2, y); y += 60; line = word; }
    else line = test;
  });
  if (line) c.fillText(line, W/2, y);

  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(120, y + 90); c.lineTo(W - 120, y + 90); c.stroke();

  const diff = prev > 0 ? weight - prev : 0;
  c.fillStyle = '#94A3B8';
  c.font = '500 40px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  c.fillText(diff > 0 ? `+${fmtKg(diff)} kg zum bisherigen Rekord` : 'Erster Eintrag für diese Übung', W/2, y + 170);
  c.fillText(new Date(dateTs || Date.now()).toLocaleDateString('de-DE', { day:'numeric', month:'long', year:'numeric' }), W/2, y + 240);

  c.fillStyle = '#475569';
  c.font = '700 36px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  c.fillText('FitTrack', W/2, H - 90);

  cv.toBlob(async (blob) => {
    if (!blob) { showToast('Bild konnte nicht erstellt werden'); return; }
    const file = new File([blob], 'bestleistung.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
    } catch (e) { /* Teilen abgebrochen → auf Download zurückfallen */ }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'bestleistung.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}

// ─── Satzpause ─────────────────────────────────────────────────────
// Läuft nach jedem abgehakten Satz und startet IMMER bei 1:30. −30/+30 und „Reset"
// wirken nur auf die gerade laufende Pause; der nächste Satz beginnt wieder bei 1:30.
const REST_DEFAULT_SEC = 90;
let restState = null;     // { exId, name, endTs, total, interval }

function startRestTimer(exId, name) {
  hideRestDone();
  const total = REST_DEFAULT_SEC;
  stopRestTimer();
  restState = { exId, name: name || '', endTs: Date.now() + total * 1000, total, interval: null };
  renderRestBar();
  restState.interval = setInterval(tickRestTimer, 250);
}

// ── Signal am Ende der Satzpause ──────────────────────────────────────────────
// ACHTUNG: `navigator.vibrate` gibt es auf dem iPhone NICHT — Safari unterstuetzt die
// Vibration-API auf keiner Plattform. Dort traegt allein der Ton, und der schweigt, wenn
// der Klingelschalter auf lautlos steht. Deshalb zusaetzlich eine sichtbare Meldung:
// Eines der drei Signale erreicht praktisch jede Situation.
let _audioCtx = null;
function _audioContext() {
  if (_audioCtx) return _audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { _audioCtx = new AC(); } catch { return null; }
  return _audioCtx;
}

// ── Glas-Modus ─────────────────────────────────────────────────────────────────
// Schaltet ALLE Karten der App auf den durchsichtigen Stil der `.weitere-btn`-Knoepfe um.
// Der Zustand liegt in einem EIGENEN localStorage-Key, nicht in den Trainingsdaten: Eine
// reine Anzeige-Einstellung hat in der Drive-Sicherung nichts verloren (wie ft_ex_chart_modes).
// v596 (Leonard-Wunsch, 1:1 aus dem Health Command Center): DREI Stufen, ein Tipp schaltet
// weiter: 0 = Karten deckend, 1 = halb transparent (12-%-Weiss mit Schatten, Klasse `glas`,
// so sah der Modus bis v576 aus), 2 = ganz transparent ohne Kartenflaeche (zusaetzlich
// `glas-voll`, der Modus seit v577). `glasAktiv()` heisst „Stufe 1 oder 2" — weisse Schrift,
// helle Sportfarben und Diagrammfarben gelten in beiden.
// UEBERGANG: Bis v595 bedeutete der gespeicherte Wert '1' den heutigen „ganz transparent".
// Einmalig (Merker `ft_glas_v3`) wird er deshalb zu '2', damit nach dem Update nichts umspringt.
const GLAS_KEY = 'ft_glas';
const GLAS_TITEL = ['Karten: deckend', 'Karten: halb transparent', 'Karten: ganz transparent'];
(function glasStufenUebernehmen() {
  try {
    if (localStorage.getItem('ft_glas_v3')) return;
    if (localStorage.getItem(GLAS_KEY) === '1') localStorage.setItem(GLAS_KEY, '2');
    localStorage.setItem('ft_glas_v3', '1');
  } catch {}
})();
function glasStufe() {
  try { const v = +localStorage.getItem(GLAS_KEY); return v === 1 || v === 2 ? v : 0; } catch { return 0; }
}
function glasAktiv() { return glasStufe() > 0; }

function applyGlasModus() {
  const stufe = glasStufe();
  document.documentElement.classList.toggle('glas', stufe > 0);
  document.documentElement.classList.toggle('glas-voll', stufe === 2);
  const btn = document.getElementById('glas-btn');
  if (btn) {
    btn.setAttribute('aria-pressed', stufe === 2 ? 'true' : stufe === 1 ? 'mixed' : 'false');
    btn.title = GLAS_TITEL[stufe];
    btn.setAttribute('aria-label', GLAS_TITEL[stufe] + ' – Tippen schaltet weiter');
  }
}

// DER WECHSEL BLENDET UEBER (21.09.2026, Leonard-Wunsch): Der ganze Bildschirm blendet in 0.3s
// vom alten in den neuen Modus — die Variante „Ueberblendung", die am 18.09.2026 neben dem
// wachsenden Kreis aus dem Glas-Knopf zur Wahl stand. Der Kreis (`glas-kreis`, clip-path) ist
// damit entfallen.
// Gebaut mit der View Transitions API: Der Browser fotografiert den alten Zustand, `umschalten`
// baut den neuen, und die STANDARD-Kreuzblende des Browsers blendet vom einen ins andere. Die
// Klasse `glas-blende` setzt nur deren Dauer (CSS, `html.glas-blende::view-transition-*`) und
// haengt nur fuer diesen einen Wechsel am Dokument.
// Waehrenddessen nimmt die Seite keine Tipps an (die Browser-Ebene liegt darueber) — bei 0.3s
// unerheblich.
// OHNE die API (iOS vor 18) und bei `prefers-reduced-motion` springt es wie frueher.
const GLAS_BLENDE_MS = 300;   // muss zur `animation-duration` in style.css passen
function toggleGlasModus() {
  const umschalten = () => {
    try { localStorage.setItem(GLAS_KEY, String((glasStufe() + 1) % 3)); } catch {}   // v596: drei Stufen
    applyGlasModus();
    // v627: Die Health-Welt folgt (gemeinsamer Speicher, Nachricht für die offene Seite).
    if (typeof _healthNachricht === 'function') _healthNachricht({ fittrack: 'glas', stufe: glasStufe() });
    // Diagramme neu zeichnen: Achsen- und Rasterfarben kommen aus JS, nicht aus dem CSS.
    _zeichneAlleDiagrammeNeu();
  };
  if (!document.startViewTransition || _bewegungReduziert()) { umschalten(); return; }
  const html = document.documentElement;
  html.classList.add('glas-blende');
  let vt;
  try { vt = document.startViewTransition(umschalten); }
  catch (e) { html.classList.remove('glas-blende'); umschalten(); return; }
  // NOTBREMSE: Die Zeitleiste steht, solange die Seite nicht sichtbar ist — `finished` kaeme
  // dann erst spaet. Die Klasse wirkt nur auf die Blende und ist harmlos, wird aber in jedem
  // Fall abgeraeumt.
  const weg = () => html.classList.remove('glas-blende');
  // `ready` scheitert, wenn der Browser den Uebergang ueberspringt (z. B. bei verdeckter Seite) —
  // unbehandelt stuende das als Fehler in der Konsole. Umgeschaltet wird trotzdem.
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).then(weg);
  setTimeout(weg, GLAS_BLENDE_MS + 400);
}

// Chart.js liest Textfarben aus seiner eigenen Vorgabe — die muss dem Modus folgen,
// sonst stehen dunkle Achsenbeschriftungen auf dem dunklen Schleier.
function _setzeChartFarben() {
  if (typeof Chart === 'undefined') return;
  const an = glasAktiv();
  Chart.defaults.color = an ? 'rgba(255,255,255,0.8)' : '#64748B';
  Chart.defaults.borderColor = an ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.06)';
}

function _zeichneAlleDiagrammeNeu() {
  _setzeChartFarben();
  if (currentScreen === 'exercises') renderExercisesScreen();
  else if (currentScreen === 'workouts') renderWorkoutsScreen();
  else if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'plans') renderPlansScreen();
}

// iOS gibt Ton erst frei, wenn der Audio-Kontext aus einer echten Nutzergeste heraus
// entsperrt wurde. Darum bei jeder Beruehrung nachfassen, solange er schlaeft — der
// erste Satz-Haken einer Einheit erledigt das lange vor der ersten Pause.
function initAudioUnlock() {
  document.addEventListener('pointerdown', () => {
    const ctx = _audioContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }, { passive: true });
}

// Kurzer Zweiklang statt eines einzelnen Piepsers: zwischen Musik und Geraetelaerm geht
// ein einzelner Ton unter.
function playRestDoneSound() {
  const ctx = _audioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime;
  [[880, 0], [1320, 0.17]].forEach(([hz, versatz]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t0 + versatz);
    gain.gain.exponentialRampToValueAtTime(0.3, t0 + versatz + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + versatz + 0.15);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0 + versatz);
    osc.stop(t0 + versatz + 0.16);
  });
}

// „Pause vorbei" bleibt kurz stehen — ohne das verschwindet die Leiste kommentarlos und
// man weiss nicht, ob die Pause abgelaufen oder versehentlich abgebrochen wurde.
let _restDoneTimeout = null;
const REST_DONE_MS = 5000;
function showRestDone() {
  const bar = document.getElementById('rest-bar');
  if (!bar) return;
  bar.innerHTML = `
    <div class="rest-bar-inner rest-bar-done-row">
      <span class="rest-bar-time">Pause vorbei</span>
      <button class="rest-bar-btn rest-bar-close" onclick="hideRestDone()" aria-label="Ausblenden">✕</button>
    </div>`;
  bar.classList.add('show', 'done');
  clearTimeout(_restLeerTimer);
  clearTimeout(_restDoneTimeout);
  _restDoneTimeout = setTimeout(hideRestDone, REST_DONE_MS);
}
function hideRestDone() {
  clearTimeout(_restDoneTimeout);
  _restDoneTimeout = null;
  _restLeisteAus();
}

function tickRestTimer() {
  if (!restState) return;
  const left = Math.round((restState.endTs - Date.now()) / 1000);
  if (left <= 0) {
    if (navigator.vibrate) navigator.vibrate([180, 90, 180]);
    playRestDoneSound();
    stopRestTimer();
    showRestDone();
    return;
  }
  renderRestBar();
}

function stopRestTimer() {
  if (restState && restState.interval) clearInterval(restState.interval);
  restState = null;
  renderRestBar();
}

// Laufende Pause verlängern/verkürzen — gilt nur für diese eine Pause.
function adjustRest(deltaSec) {
  if (!restState) return;
  const left = Math.max(0, Math.round((restState.endTs - Date.now()) / 1000));
  const newLeft = Math.max(5, left + deltaSec);
  restState.endTs = Date.now() + newLeft * 1000;
  restState.total = Math.max(restState.total, newLeft);
  renderRestBar();
}

// Laufende Pause auf die Vorgabe (1:30) zurücksetzen.
function resetRest() {
  if (!restState) return;
  restState.endTs = Date.now() + REST_DEFAULT_SEC * 1000;
  restState.total = REST_DEFAULT_SEC;
  renderRestBar();
}

// Die Satzpause faehrt seit dem 16.09.2026 von unten ein und wieder hinaus (Leonard-Wunsch) —
// vorher erschien und verschwand sie schlagartig. Die Fahrt macht das CSS (`transform` +
// `visibility`); hier wird nur der INHALT erst nach der Fahrt geleert, sonst faehrt ein leerer
// gruener Streifen ab. Die Dauer MUSS zur `transition` von `#rest-bar` passen.
const REST_FAHRT_MS = 260;
let _restLeerTimer = null;
function _restLeisteAus() {
  const bar = document.getElementById('rest-bar');
  if (!bar) return;
  bar.classList.remove('show');
  clearTimeout(_restLeerTimer);
  _restLeerTimer = setTimeout(() => {
    if (!bar.classList.contains('show')) { bar.innerHTML = ''; bar.classList.remove('done'); }
  }, REST_FAHRT_MS);
}

function renderRestBar() {
  const bar = document.getElementById('rest-bar');
  if (!bar) return;
  if (!restState) { _restLeisteAus(); return; }
  clearTimeout(_restLeerTimer);                     // sie kommt zurueck, bevor sie unten war
  const left = Math.max(0, Math.round((restState.endTs - Date.now()) / 1000));
  const pct = restState.total > 0 ? Math.max(0, Math.min(100, left / restState.total * 100)) : 0;
  bar.classList.remove('done');
  bar.innerHTML = `
    <div class="rest-bar-fill" style="width:${pct}%"></div>
    <div class="rest-bar-inner">
      <span class="rest-bar-time">${fmtTimer(left)}</span>
      <button class="rest-bar-btn" onclick="adjustRest(-30)" aria-label="30 Sekunden kürzer">−30</button>
      <button class="rest-bar-btn" onclick="adjustRest(30)" aria-label="30 Sekunden länger">+30</button>
      <button class="rest-bar-btn" onclick="resetRest()" aria-label="Pause auf 1:30 zurücksetzen">Reset</button>
      <button class="rest-bar-btn rest-bar-close" onclick="stopRestTimer()" aria-label="Pause beenden">✕</button>
    </div>`;
  bar.classList.add('show');
}

function skipExercise(ei) {
  const wo = DB.getActive();
  if (!wo) return;
  wo.exercises[ei].skipped = true;
  wo.exercises[ei].done = false;     // mutually exclusive
  // Card-Collapse: uebersprungene Card analog zu Erledigt zuklappen
  const exId = wo.exercises[ei].exId || wo.exercises[ei].id;
  expandedAexIds.delete(exId);
  DB.saveActive(wo);
  renderWorkoutsScreen();
  // Auto-Expand der naechsten unerledigten Card — KEIN Scroll (analog zu Erledigt).
  setTimeout(() => { expandNextExercise(); }, 50);
}

function unskipExercise(ei) {
  const wo = DB.getActive();
  if (!wo) return;
  wo.exercises[ei].skipped = false;
  DB.saveActive(wo);
  renderWorkoutsScreen();
}

// Drag-and-Drop für Detail-Cards im Workouts-Tab (Active + Vorschau)
let aexDragState = null; // { mode: 'active'|'libday', dayId?: string, fromIdx: number }
// Sortieren der Uebungskarten per Ziehen (nur mit der Maus — HTML5-Drag gibt es auf iOS
// nicht). `startArgs` wird hinter dem Index an `aexDragStart` gereicht (Modus, ggf. Tag-Id).
function _aexZiehAttribute(ei, startArgs) {
  return `ondragstart="aexDragStart(event,${ei},${startArgs})"
                 ondragend="aexDragEnd(event)"
                 ondragover="aexDragOver(event,${ei})"
                 ondragleave="aexDragLeave(event)"
                 ondrop="aexDrop(event,${ei})"`;
}
// Oeffnendes Tag des Kartenkopfs: Tipp klappt auf/zu; gezogen wird nur, solange der Finger bzw.
// die Maus auf dem Kopf liegt (einen sichtbaren Griff gibt es seit dem 01.09.2026 nicht mehr).
function _aexKopfOeffnen(exIdKey, ziehbar = true) {
  if (!ziehbar) return `<div class="aex-v2-header" onclick="toggleAexCollapse('${exIdKey}', event)">`;
  return `<div class="aex-v2-header" onclick="toggleAexCollapse('${exIdKey}', event)"
           onpointerdown="event.currentTarget.closest('.aex-v2').draggable=true"
           onpointerup="event.currentTarget.closest('.aex-v2').draggable=false">`;
}

function aexDragStart(e, idx, mode, dayId) {
  aexDragState = { mode, dayId: dayId || null, fromIdx: idx };
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', String(idx)); } catch(_){}
  }
  e.currentTarget.classList.add('dragging');
}
function aexDragOver(e, idx) {
  e.preventDefault();
  if (!aexDragState || aexDragState.fromIdx === idx) return;
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  const card = e.currentTarget;
  const r = card.getBoundingClientRect();
  const isAbove = (e.clientY - r.top) < r.height / 2;
  card.classList.toggle('drop-target-above', isAbove);
  card.classList.toggle('drop-target-below', !isAbove);
}
function aexDragLeave(e) {
  e.currentTarget.classList.remove('drop-target-above','drop-target-below');
}
function aexDrop(e, targetIdx) {
  e.preventDefault();
  e.currentTarget.classList.remove('drop-target-above','drop-target-below');
  if (!aexDragState || aexDragState.fromIdx === targetIdx) {
    aexDragState = null;
    return;
  }
  const fromIdx = aexDragState.fromIdx;
  const r = e.currentTarget.getBoundingClientRect();
  const dropAfter = (e.clientY - r.top) >= r.height / 2;
  let insertIdx = dropAfter ? targetIdx + 1 : targetIdx;
  if (fromIdx < targetIdx) insertIdx -= 1;
  if (insertIdx < 0) insertIdx = 0;

  if (aexDragState.mode === 'active') {
    const wo = DB.getActive();
    if (wo) {
      const [moved] = wo.exercises.splice(fromIdx, 1);
      if (insertIdx > wo.exercises.length) insertIdx = wo.exercises.length;
      wo.exercises.splice(insertIdx, 0, moved);
      DB.saveActive(wo);
    }
  } else if (aexDragState.mode === 'libday' && aexDragState.dayId) {
    const days = DB.getTrainingDays();
    const day = days.find(d => d.id === aexDragState.dayId);
    if (day) {
      const [moved] = day.exercises.splice(fromIdx, 1);
      if (insertIdx > day.exercises.length) insertIdx = day.exercises.length;
      day.exercises.splice(insertIdx, 0, moved);
      DB.saveTrainingDays(days);
    }
  }
  const wasLibday = aexDragState.mode === 'libday';
  aexDragState = null;
  if (wasLibday) renderLibDayDetail();
  else renderWorkoutsScreen();
}
function aexDragEnd(e) {
  e.currentTarget.classList.remove('dragging','drop-target-above','drop-target-below');
  document.querySelectorAll('.aex-v2').forEach(c =>
    c.classList.remove('drop-target-above','drop-target-below')
  );
  e.currentTarget.draggable = false;
  aexDragState = null;
}

function addSet(ei) {
  const wo = DB.getActive();
  const lastSet = wo.exercises[ei].sets.slice(-1)[0] || {};
  wo.exercises[ei].sets.push({ weight: lastSet.weight||'', reps: lastSet.reps||'', done: false });
  DB.saveActive(wo);
  renderWorkoutsScreen();
}

function removeSet(ei) {
  const wo = DB.getActive();
  if (wo.exercises[ei].sets.length > 1) {
    wo.exercises[ei].sets.pop();
    DB.saveActive(wo);
    renderWorkoutsScreen();
  }
}

// Klappt die naechste unerledigte/nicht-uebersprungene Card auf (falls noch zu).
// Re-rendert nur wenn sich der Collapse-State tatsaechlich aendert. Kein Scroll.
function expandNextExercise() {
  const wo = DB.getActive();
  if (!wo) return -1;
  const nextIdx = wo.exercises.findIndex(e => !e.done && !e.skipped);
  if (nextIdx < 0) return -1;
  const nextEx = wo.exercises[nextIdx];
  const nextExId = nextEx.exId || nextEx.id;
  if (!isAexExpanded(nextExId)) {
    expandedAexIds.add(nextExId);
    // Dieselbe Bewegung wie beim Antippen (Leonard-Wunsch 12.09.2026). Die Karte steht hier
    // noch eingeklappt im DOM — `renderWorkoutsScreen` lief, bevor die Id im Satz war.
    _aexKlappAnimieren(_aexKarte(nextExId), true, () => renderWorkoutsScreen());
  }
  return nextIdx;
}

function startTimer() {
  if (timerInterval) clearInterval(timerInterval);
  updateTimerDisplay();
  timerInterval = setInterval(updateTimerDisplay, 1000);
}
function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}
// (Legacy pauseTimer removed — pause is now controlled via togglePauseWorkout in the hero.)
// Effective elapsed time for a workout, taking pause periods into account.
function getElapsedMs(wo) {
  if (!wo) return 0;
  const paused = !!wo.paused;
  const pausedTotal = wo.pausedTotal || 0;
  const now = paused ? (wo.pausedAt || Date.now()) : Date.now();
  return Math.max(0, now - wo.startTs - pausedTotal);
}

function updateTimerDisplay() {
  syncWorkoutActiveUI();
  const wo = DB.getActive();
  if (!wo) { stopTimer(); return; }
  const elapsed = Math.floor(getElapsedMs(wo) / 1000);
  const t = '• ' + fmtTimer(elapsed);
  document.querySelectorAll('.hero-v2-timer').forEach(el => el.textContent = t);
}

// App-weite "Workout läuft"-Signale (Mini-Leiste + Akzent-Glow) mit dem Aktiv-Status
// synchron halten. Status-Klasse auf <html>, da body.className bei jedem Tab-Wechsel neu
// gesetzt wird (eine body-Klasse ginge verloren).
function _woTimerText() {
  const wo = DB.getActive();
  return wo ? fmtTimer(Math.floor(getElapsedMs(wo) / 1000)) : '';
}

// Zeit in der Laufanzeige: Der Doppelpunkt steckt in einem eigenen Element und blinkt
// im Sekundentakt — er ersetzt den früher dauerhaft pulsierenden Punkt.
// ACHTUNG: Die Anzeige wird JEDE SEKUNDE aufgefrischt. Würde dabei das innerHTML neu
// geschrieben, entstünde jedes Mal ein neues Element und die Blink-Animation begänne von
// vorn — sichtbar als Stottern. Darum wird die Struktur nur bei einem Formatwechsel
// (m:ss ↔ h:mm:ss) neu gebaut, sonst nur der Text der Ziffernfelder gesetzt.
function _woTimerRender(el) {
  const teile = _woTimerText().split(':');
  if (el.children.length !== teile.length * 2 - 1) {
    el.innerHTML = teile.map(() => '<span></span>').join('<span class="wab-colon">:</span>');
  }
  let i = 0;
  for (const kind of el.children) {
    if (!kind.classList.contains('wab-colon')) kind.textContent = teile[i++];
  }
}

// Abgehakte Sätze der laufenden Einheit gegen die Gesamtzahl — die Pille zeigt damit
// den Stand, ohne dass man in den Trainings-Tab wechseln muss.
function _woSatzStand(wo) {
  let gesamt = 0, fertig = 0;
  (wo.exercises || []).forEach(ex => {
    const sets = Array.isArray(ex.sets) ? ex.sets : [];
    gesamt += sets.length;
    fertig += sets.filter(s => s.done).length;
  });
  return gesamt ? `${fertig}/${gesamt}` : '';
}
function syncWorkoutActiveUI() {
  const wo = DB.getActive();
  const active = !!wo;
  document.documentElement.classList.toggle('workout-active', active);
  // `wo-running` heisst seit dem 05.09.2026: Die laufende Einheit ist GERADE ZU SEHEN.
  // Vorher genuegte „eine Einheit laeuft und wir sind im Trainings-Tab" — dadurch blieb der
  // Wochenplan auch dann ausgeblendet, wenn ein FREMDER Tag gewaehlt war, und die schwebende
  // Pille war ebenfalls weg. Die Einheit war damit aus dem Tab heraus nicht mehr erreichbar
  // (Leonard-Meldung 05.09.2026). An der Klasse haengen: das Ausblenden des Wochenplans, das
  // Querformat-Grid und — neu — das Ausblenden der Pille.
  const einheitSichtbar = (active && currentScreen === 'workouts'
    && workoutsViewMode === 'gym' && woDayIdx(wo) === selectedWorkoutDayIdx)
    // Nach „Beenden" bleibt die Seite bis zum Schliessen der Abschlussansicht im aktiven
    // Zustand stehen — erst dann laeuft der Uebergang (`_woEndeHalten`).
    || (_woEndeHalten && currentScreen === 'workouts');
  document.documentElement.classList.toggle('wo-running', !!einheitSichtbar);
  const barTimer = document.getElementById('wab-timer');
  if (active && barTimer) _woTimerRender(barTimer);
  const barSets = document.getElementById('wab-sets');
  if (active && barSets) barSets.textContent = _woSatzStand(wo);
}
// Die Kopfleiste der laufenden Einheit (`#wo-sticky-bar`, beim Herunterscrollen oben fest mit
// Titel, Uhr und „Beenden") ist am 10.10.2026 entfallen (Leonard-Wunsch, v429).

// Pause / resume the active workout (real freeze).
function togglePauseWorkout() {
  const wo = DB.getActive();
  if (!wo) return;
  if (wo.paused) {
    // Resume: account for the pause duration
    const pauseLen = Date.now() - (wo.pausedAt || Date.now());
    wo.pausedTotal = (wo.pausedTotal || 0) + pauseLen;
    wo.pausedAt = null;
    wo.paused = false;
  } else {
    wo.paused = true;
    wo.pausedAt = Date.now();
  }
  DB.saveActive(wo);
  ensureTimerActive();
  updateTimerDisplay();
  // Re-render so the button label updates everywhere
  if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'workouts') renderWorkoutsScreen();
}

// Uebung zur LAUFENDEN Session hinzufuegen (Gymtage: `openAddToPlanModal`).
function openAddExModal() {
  document.getElementById('add-ex-search').value = '';
  renderAddExList('');
  openModal('modal-add-ex');
}
function filterAddEx() { renderAddExList(document.getElementById('add-ex-search').value); }

// Eigener Collapse-State fürs Add-Ex-Modal (unabhängig vom Übungen-Tab).
// Default: alle Muskelgruppen aufgeklappt (Set bleibt leer).
const collapsedAddExGroups = new Set();
function toggleAddExGroup(muscleKey) {
  if (collapsedAddExGroups.has(muscleKey)) collapsedAddExGroups.delete(muscleKey);
  else collapsedAddExGroups.add(muscleKey);
  renderAddExList(document.getElementById('add-ex-search').value);
}

function renderAddExList(q) {
  const exs = DB.getExercises();
  const inSession = new Set((DB.getActive()?.exercises || []).map(e => e.exId || e.id));   // v635
  const query = (q || '').trim().toLowerCase();
  // Dann optional nach Suchtext filtern
  const filtered = query
    ? exs.filter(e => e.name.toLowerCase().includes(query))
    : exs;

  // Gruppieren nach Muskelgruppe (in MUSCLE_ORDER-Reihenfolge), innerhalb alphabetisch
  const byMuscle = {};
  MUSCLE_ORDER.forEach(m => byMuscle[m] = []);
  filtered.forEach(e => { if (byMuscle[e.muscle]) byMuscle[e.muscle].push(e); });
  MUSCLE_ORDER.forEach(m => byMuscle[m].sort((a,b) => a.name.localeCompare(b.name, 'de')));

  const hasResults = MUSCLE_ORDER.some(m => byMuscle[m].length);
  if (!hasResults) {
    document.getElementById('add-ex-list').innerHTML =
      '<p style="color:var(--text3);text-align:center;padding:20px">Keine Übung gefunden</p>';
    return;
  }

  // Bei aktiver Suche: alle Gruppen mit Treffern automatisch aufgeklappt anzeigen
  // (damit Treffer sichtbar sind, ohne dass der User erst expandieren muss).
  // Ohne Suche: Standard-Collapse-State pro Gruppe respektieren.
  const groupsHTML = MUSCLE_ORDER.map(m => {
    const items = byMuscle[m];
    if (!items.length) return '';
    const meta = MUSCLE_META[m];
    const isCollapsed = !query && collapsedAddExGroups.has(m);
    const itemsHTML = items.map(e => {
      const col = muscleColor(e.muscle);
      const drin = inSession.has(e.id);
      return `<div class="sheet-item mit-fig${drin ? ' schon-drin' : ''}" style="--c:${col}" onclick="addExToWorkout('${e.id}')">
        ${figKleinHTML(e.id, 'liste-fig')}
        <div style="flex:1;min-width:0"><div class="sheet-item-name">${escapeHtml(e.name)}</div><div class="sheet-item-sub">${muscleName(e.muscle)}${drin ? ' · Schon in der Gym Session' : ''}</div></div>
        <span style="color:var(--accent);font-size:calc(23px / var(--skala))">${drin ? '✓' : '+'}</span>
      </div>`;
    }).join('');
    return `<div class="sheet-ex-group${isCollapsed ? ' collapsed' : ''}" style="--mc:${meta.color}">
      <div class="ex-group-title" onclick="toggleAddExGroup('${m}')">
        <span class="dot"></span>
        ${meta.name}
        <span class="count">(${items.length})</span>
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </div>
      <div class="sheet-ex-group-list">${itemsHTML}</div>
    </div>`;
  }).filter(Boolean).join('');

  document.getElementById('add-ex-list').innerHTML = groupsHTML;
}
function addExToWorkout(exId) {
  const ex = getEx(exId); if (!ex) return;

  // Active-Kontext (Default): Uebung NUR der laufenden Einheit hinzufuegen.
  const wo = DB.getActive();
  if (!wo) {
    // Defensive: openAddExModal() ohne laufendes Workout — abbrechen
    closeModal('modal-add-ex');
    showToast('Keine laufende Gym Session');
    return;
  }
  // Jede Uebung nur einmal (v635, Leonard-Wunsch): Zwei Karten derselben Uebung teilten sich
  // Auf-/Zuklappen und Diagramm. Fuer mehr Saetze gibt es „+ Satz" in der Karte.
  if (wo.exercises.some(e => (e.exId || e.id) === exId)) {
    showToast(`${ex.name} ist schon in dieser Gym Session`);
    return;
  }
  // 1) Übung dem aktiven Workout hinzufügen
  wo.exercises.push({
    exId, id:exId, name:ex.name, targetSets:3, targetReps:8,
    sets: buildSetsForExercise(exId, [{reps:'8',weight:''},{reps:'8',weight:''},{reps:'8',weight:''}]),
    notes:'', done:false, zusatz: true
  });
  DB.saveActive(wo);
  // Die Uebung bleibt in DIESER Einheit. Sie wandert seit dem 13.09.2026 NICHT mehr in den
  // Trainingstag (Leonard-Entscheidung: Gymtage werden ausschliesslich in ihrer
  // Detailansicht angepasst) — vorher trug sie sich dort automatisch ein und tauchte damit
  // in jedem kuenftigen Training dieses Tags auf, ohne dass man es angeordnet hatte.
  // Wer sie dauerhaft will, traegt sie unter Plan → Gymtage → Tag ein.
  closeModal('modal-add-ex');
  renderWorkoutsScreen();
  showToast(`${ex.name} hinzugefügt`);
}

// Gespeichert werden seit v633 NUR abgehakte Saetze (Leonard-Entscheidung 23.12.2026): Vorher zaehlten
// auch uebersprungene Uebungen und offene Saetze mit den vorausgefuellten Werten der letzten Session.
function _satzEingetragen(s) { return !!(s.weight || s.reps); }
function _abgehakteUebungen(wo) {
  return wo.exercises
    .map(ex => ({ ...ex, sets: (ex.sets || []).filter(s => s.done && _satzEingetragen(s)) }))
    .filter(ex => ex.sets.length > 0);
}
// ── ALTE SESSIONS BEREINIGEN (v634, Leonard-Wunsch 23.12.2026) ─────────────────────────────
// Bis v632 wurden uebersprungene Uebungen mit den Vorwerten mitgespeichert, ihr Merker `skipped` und
// die Haken je Satz aber auch. Entfernt werden NUR die offenen Saetze ausdruecklich uebersprungener
// Uebungen; offene Saetze anderer Uebungen koennen auch vergessene Haken sein und bleiben stehen.
// Die Originale liegen danach unter `w.uebersprungen` in der Session, damit nichts verloren ist.
const _istAltlast = e => !!e.skipped && (e.sets || []).some(s => !s.done);
function _uebersprungeneAltlasten() {
  const treffer = [];
  let nurUebersprungen = 0;
  DB.getWorkouts().forEach(w => {
    const weg = (w.exercises || []).filter(_istAltlast);
    if (!weg.length) return;
    // Bliebe von der Session gar nichts uebrig, wird sie nicht angefasst.
    if (w.exercises.every(e => _istAltlast(e) && !e.sets.some(s => s.done))) { nurUebersprungen++; return; }
    treffer.push({ w, weg });
  });
  return { treffer, nurUebersprungen };
}
function _altlastenZeileZeigen() {
  const n = _uebersprungeneAltlasten().treffer.length;
  document.getElementById('altlasten-zeile').style.display = n ? '' : 'none';
  document.getElementById('altlasten-sub').textContent =
    `Zählen noch in ${n} ${n === 1 ? 'alten Gym Session' : 'alten Gym Sessions'} mit`;
}
function uebersprungeneBereinigen() {
  const { treffer, nurUebersprungen } = _uebersprungeneAltlasten();
  if (!treffer.length) return;
  const tage = DB.getTrainingDays();
  const liste = treffer.map(({ w, weg }) => `${fmtDate(w.startTs)} · ${_einheitName(w, tage)}: `
    + weg.map(e => uebungsName(e.exId || e.id, e.name)).join(', ')).join('\n');
  confirmAction('Übersprungene Übungen entfernen?',
    `Die nicht abgehakten Sätze dieser Übungen zählen dann nicht mehr für Volumen und Bestleistungen:\n\n${liste}`
    + (nurUebersprungen ? `\n\nUnverändert bleiben ${nurUebersprungen} Gym Session(s), in denen alles übersprungen wurde.` : ''),
    () => {
      const vorher = DB.getWorkouts();
      const alt = new Set(treffer.map(t => t.w.startTs)), exIds = new Set();
      const neu = vorher.map(w => {
        if (!alt.has(w.startTs)) return w;
        const weg = w.exercises.filter(_istAltlast);
        weg.forEach(e => exIds.add(e.exId || e.id));
        const exercises = w.exercises
          .map(e => _istAltlast(e) ? { ...e, sets: e.sets.filter(s => s.done) } : e)
          .filter(e => !e.skipped || (e.sets || []).length);
        return { ...w, exercises, uebersprungen: weg };
      });
      // Bestleistungen der betroffenen Uebungen neu bestimmen (Liste: neueste Session zuerst).
      const betrifft = p => exIds.has(p.exId);
      const fertig = neu.map((w, i) => ({ ...w,
        prs: (w.prs || []).filter(p => !betrifft(p)).concat(detectPRs(w, neu.slice(i + 1)).filter(betrifft)) }));
      withUndo(`${alt.size} ${alt.size === 1 ? 'Gym Session' : 'Gym Sessions'} bereinigt`,
        () => DB.saveWorkouts(fertig), () => _seiteZeichnen(currentScreen));
      _seiteZeichnen(currentScreen);
    }, { confirmLabel: 'Entfernen' });
}

function confirmFinish() {
  const wo = DB.getActive();
  if (!wo) return;
  if (!_abgehakteUebungen(wo).length) {
    document.getElementById('finish-text').textContent =
      'Du hast noch keinen Satz abgehakt. Gespeichert werden nur abgehakte Sätze — hake sie ab oder verwirf die Gym Session.';
    document.getElementById('finish-speichern').style.display = 'none';
  } else {
    const offen = wo.exercises.reduce((n, ex) => n + (ex.sets || []).filter(s => !s.done).length, 0);
    document.getElementById('finish-text').textContent = offen
      ? `${offen} ${offen === 1 ? 'Satz ist nicht abgehakt und wird' : 'Sätze sind nicht abgehakt und werden'} nicht gespeichert.`
      : 'Deine Gym Session wird gespeichert. Neue Bestleistungen werden erkannt und angezeigt.';
    document.getElementById('finish-speichern').style.display = '';
  }
  openModal('modal-finish');
}

function finishWorkout() {
  const wo = DB.getActive();
  if (!wo) return;
  const cleanEx = _abgehakteUebungen(wo);
  if (!cleanEx.length) return;   // nichts abgehakt — `confirmFinish` bietet das Speichern dann nicht an
  stopTimer();
  // Card-Collapse-State leeren — die erste Übung der nächsten Einheit wird beim Start geöffnet
  expandedAexIds.clear();
  stopRestTimer();
  const duration = Math.floor(getElapsedMs(wo) / 1000);

  const prevWorkouts = DB.getWorkouts();
  const prs = detectPRs({ ...wo, exercises: cleanEx }, prevWorkouts);
  // Satzanzahl in den Trainingstag übernehmen, damit die nächste Einheit damit startet
  // Hier zaehlen auch die offenen Saetze: Ein vergessener Haken soll den Gymtag nicht kuerzen, nur ein
  // in der Session geloeschter oder hinzugefuegter Satz aendert ihn.
  const setChanges = syncSetCountsToPlanDay(wo.planDayId,
    wo.exercises.map(ex => ({ ...ex, sets: (ex.sets || []).filter(_satzEingetragen) })));

  const finalWo = { ...wo, exercises: cleanEx, duration, endTs: Date.now(), prs };
  if (!(finalWo.bw > 0) && koerpergewicht()) finalWo.bw = koerpergewicht();   // v537
  // Steht die laufende Einheit gerade auf dem Bildschirm, bleibt die Seite bis zum Schliessen
  // der Abschlussansicht so stehen und wechselt DANN mit Bewegung (15.09.2026, Leonard-Wunsch).
  // MUSS vor `DB.clearActive` stehen — danach ist `wo-running` schon weg.
  _woEndeHalten = _woUebergangMoeglich() && document.documentElement.classList.contains('wo-running');
  DB.addWorkout(finalWo);
  DB.clearActive();
  stopTimer();
  syncWorkoutActiveUI();

  closeModal('modal-finish');

  // Aktuellen Tab neu rendern — egal ob Workouts oder Übersicht, der Active-Mode endet sofort
  // (ausser die Seite wartet auf das Schliessen der Abschlussansicht, siehe oben).
  if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'workouts' && !_woEndeHalten) renderWorkoutsScreen();

  // Abschluss zeigen statt nur einer kurzen Einblendung: Dauer, Volumen, Sätze, Rekorde
  // und der Vergleich zur letzten Einheit desselben Trainingstags.
  renderWorkoutSummary(finalWo, prevWorkouts, setChanges);
  // Nach zehn Einheiten einmalig an die Sicherung erinnern, falls keine eingerichtet ist.
  maybePromptBackup();

  // Drive-Sync: einziger automatischer Auslöser ist das Workout-Ende.
  // Bei dieser Gelegenheit landen ALLE aufgelaufenen lokalen Änderungen
  // (auch reine Plan-/Übungs-/Wochenplan-Änderungen seit dem letzten Sync) in der Cloud.
  if (driveIsEnabled()) driveTriggerSync('Gym Session beendet');
}

// Abschlussansicht einer gespeicherten Einheit.
// prevWorkouts = Verlauf OHNE diese Einheit (für den Vergleich mit der letzten gleichen).
// setChanges = im Trainingstag angepasste Satzanzahlen (syncSetCountsToPlanDay).
function renderWorkoutSummary(wo, prevWorkouts, setChanges) {
  const body = document.getElementById('summary-body');
  const titleEl = document.getElementById('summary-title');
  if (!body) return;

  const vol = calcVolume(wo);
  const setCount = (wo.exercises || []).reduce((a, e) => a + ((e.sets || []).length), 0);
  const exCount = (wo.exercises || []).length;
  const prs = wo.prs || [];

  // Letzte Einheit desselben Trainingstags für den Volumenvergleich
  const prevSame = (prevWorkouts || []).find(w => w.planDayId === wo.planDayId);
  let deltaHTML = '';
  if (prevSame) {
    const prevVol = calcVolume(prevSame);
    const diff = vol - prevVol;
    if (prevVol > 0 && Math.abs(diff) >= 1) {
      const up = diff > 0;
      deltaHTML = `<div class="sum-delta ${up ? 'up' : 'down'}">
        ${up ? '▲' : '▼'} ${fmtVol(Math.abs(diff))} Volumen gegenüber der letzten Gym Session</div>`;
    } else if (prevVol > 0) {
      deltaHTML = `<div class="sum-delta flat">Gleiches Volumen wie bei der letzten Gym Session</div>`;
    }
  }

  // Stärkster Kraft-PR bekommt eine eigene Karte zum Sichern/Teilen.
  const topPR = prs.slice().sort((a, b) => (b.weight || 0) - (a.weight || 0))[0];
  const prCardHTML = topPR
    ? `<div class="pr-card">
         <div class="pr-card-lbl">Neue Bestleistung</div>
         <div class="pr-card-val">${fmtKg(topPR.weight)}${kgZusatz(topPR.exId)}</div>
         <div class="pr-card-name">${escapeHtml(topPR.name)}</div>
         <div class="pr-card-foot">${topPR.prev > 0 ? `+${fmtKg(topPR.weight - topPR.prev)} kg zum bisherigen Rekord` : 'Erster Eintrag für diese Übung'}</div>
         <button class="pr-card-btn" onclick="sharePRCard(${escapeHtml(JSON.stringify(String(topPR.name)))},${topPR.weight},${topPR.prev || 0},${wo.startTs})">Als Bild sichern</button>
       </div>`
    : '';

  // Der auf der Karte gezeigte Rekord taucht in der Liste nicht noch einmal auf.
  const restPRs = prs.filter(p => p !== topPR);
  const prHTMLBlock = prs.length
    ? `${prCardHTML}
       ${restPRs.length ? `<div class="sum-pr-head">Außerdem</div>` : ''}
       <div class="sum-pr-list">${restPRs.map(p => {
         const prev = p.prev > 0 ? ` <span class="sum-pr-prev">statt ${fmtKg(p.prev)} kg</span>` : '';
         return `<div class="sum-pr-row">${figKleinHTML(p.exId, 'liste-fig')}<span class="sum-pr-name">${escapeHtml(p.name)}</span>
                 <span class="sum-pr-val">${fmtKg(p.weight)}${kgZusatz(p.exId)}${prev}</span></div>`;
       }).join('')}</div>`
    : '';

  // Sichtbar machen, wenn sich der Trainingstag durch diese Einheit geändert hat —
  // eine stille Planänderung wäre eine unangenehme Überraschung beim nächsten Mal.
  const setChangeHTML = (setChanges && setChanges.length)
    ? `<div class="sum-planupd">
         <div class="sum-planupd-head">Gymtag angepasst</div>
         ${setChanges.map(c => `<div class="sum-planupd-row">${escapeHtml(c.name)}: <strong>${c.after} ${c.after === 1 ? 'Satz' : 'Sätze'}</strong> statt ${c.before} — gilt ab der nächsten Gym Session</div>`).join('')}
       </div>`
    : '';

  if (titleEl) titleEl.textContent = prs.length ? 'Stark — neue Bestleistung' : 'Gym Session abgeschlossen';

  body.innerHTML = `
    <div class="sum-day">${pd(escapeHtml(wo.planDayName || 'Freies Training'))}</div>
    <div class="sum-stats">
      <div class="sum-stat"><span class="sum-stat-val" data-zaehl="dauer" data-ziel="${wo.duration || 0}">${fmtDur(wo.duration)}</span><span class="sum-stat-lbl">Dauer</span></div>
      <div class="sum-stat"><span class="sum-stat-val" data-zaehl="vol" data-ziel="${vol}">${fmtVol(vol)}</span><span class="sum-stat-lbl">Volumen</span></div>
      <div class="sum-stat"><span class="sum-stat-val" data-zaehl="zahl" data-ziel="${setCount}">${setCount}</span><span class="sum-stat-lbl">${setCount === 1 ? 'Satz' : 'Sätze'}</span></div>
      <div class="sum-stat"><span class="sum-stat-val" data-zaehl="zahl" data-ziel="${exCount}">${exCount}</span><span class="sum-stat-lbl">${exCount === 1 ? 'Übung' : 'Übungen'}</span></div>
    </div>
    ${deltaHTML}
    ${prHTMLBlock}
    ${setChangeHTML}`;
  _sumBelebung(body);
  openModal('modal-summary');
}

// ── Die Abschlussansicht kommt in Bewegung (16.09.2026, Leonard-Wunsch) ────────────────
// Die vier Kacheln zaehlen von null auf ihren Wert hoch, danach kommen Vergleichszeile,
// Bestleistungs-Karte, „Ausserdem"-Liste und der Hinweis auf den angepassten Trainingstag
// nacheinander von unten herein — dieselbe Staffel wie ueberall sonst.
// ALLES BEGINNT ERST, wenn das Blatt oben ist (`SUM_START_MS` ≈ die 250ms von `slideUp`);
// vorher liefe die Bewegung hinter dem hereinfahrenden Blatt.
// Die Zahlen stehen fertig im Markup und werden hier auf null zurueckgesetzt — so steht bei
// `prefers-reduced-motion` und wenn etwas schiefgeht immer der richtige Wert da.
const SUM_START_MS = 260, SUM_ZAEHL_MS = 900;
function _sumBelebung(body) {
  if (!body || _bewegungReduziert()) return;
  const zahlen = [...body.querySelectorAll('[data-zaehl]')];
  const formate = {
    dauer: v => fmtDur(Math.round(v)),
    vol:   v => fmtVol(v),
    zahl:  v => String(Math.round(v)),
  };
  zahlen.forEach(el => { el.textContent = formate[el.dataset.zaehl](0); });
  // Kacheln und Trainingstag stehen sofort — sie sind der Rahmen, in dem gezaehlt wird.
  const bloecke = [...body.children]
    .filter(el => !el.classList.contains('sum-day') && !el.classList.contains('sum-stats'));
  // Derselbe Baustein wie beim Seiten- und Tagwechsel, nur mit Vorlauf — und mit Aufraeumen am
  // Ende: Ohne das bliebe eine Karte bei `fill: 'backwards'` auf Deckkraft 0 stehen, falls die
  // Bewegung nie laeuft (App im Hintergrund).
  _kartenStaffelFahren(bloecke, SUM_START_MS)
    .then(() => bloecke.forEach(el => el.getAnimations().forEach(a => a.cancel())));
  setTimeout(() => zahlen.forEach(el =>
    _zahlHoch(el, Number(el.dataset.ziel) || 0, formate[el.dataset.zaehl], SUM_ZAEHL_MS)), SUM_START_MS);
}
// Zaehlt `el` von null auf `ziel` (ease-out) und schreibt den Endwert GARANTIERT — auch wenn
// `requestAnimationFrame` ruht, weil die Seite nicht sichtbar ist (Notbremse wie ueberall).
function _zahlHoch(el, ziel, format, dauer) {
  const t0 = performance.now();
  let raf = null;
  const fertig = () => {
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(wecker);
    el.textContent = format(ziel);
  };
  const wecker = setTimeout(fertig, dauer + 300);
  const schritt = (jetzt) => {
    const p = Math.min(1, (jetzt - t0) / dauer);
    if (p >= 1) { fertig(); return; }
    el.textContent = format(ziel * (1 - Math.pow(1 - p, 3)));
    raf = requestAnimationFrame(schritt);
  };
  raf = requestAnimationFrame(schritt);
}

function discardWorkout() {
  // Erst das aktuell offene Finish-Modal schließen, sonst überdeckt es das Confirm-Modal
  closeModal('modal-finish');
  setTimeout(() => {
    confirmAction('Gym Session verwerfen?',
      'Die laufende Gym Session wirklich verwerfen? Alle Eingaben gehen verloren.',
      () => {
        // Dieselbe Rueckwaerts-Bewegung wie beim Beenden (Leonard-Entscheidung 15.09.2026) —
        // vormerken, solange `wo-running` noch steht.
        if (_woUebergangMoeglich() && document.documentElement.classList.contains('wo-running')) {
          _woUebergangVormerken('ende');
        }
        stopTimer();
        stopRestTimer();
        DB.clearActive();
        syncWorkoutActiveUI();
        expandedAexIds.clear();   // Card-Collapse-State leeren — naechstes Workout startet sauber
        showToast('Gym Session verworfen');
        if (currentScreen === 'overview') renderOverview();
        else if (currentScreen === 'workouts') renderWorkoutsScreen();
      },
      { danger: true, confirmLabel: 'Verwerfen' }
    );
  }, 80);
}

// ═══════════════════════════════════════════════
// SCREEN: VERLAUF
// ═══════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
//  LAUFEN
//  Zwei Quellen, klar getrennt:
//   • Die GELAUFENEN Einheiten kommen aus Leonards Google-Tabelle „Workout Data"
//     (Ordner „health auto export"). FitTrack liest sie nur — geschrieben wird dort nie.
//     Bewusst NUR diese eine Datei: HCC zieht die Pace zusaetzlich aus einem zweiten
//     Health-Blatt, hier reicht die Geschwindigkeit aus derselben Zeile.
//   • Die LAUFPLAENE liegen lokal wie alle FitTrack-Daten (ft_runplans) und wandern in
//     die Drive-Sicherung mit.
// ═══════════════════════════════════════════════════════════════════
const RUN_SHEET_ID = '1YJ3ke8Z2jS1KdJlKOnukUStMgvqqppnktAb8UVHDdgk';
// Leserecht für die Tabellen; angemeldet wird über das gemeinsame Google-Konto (`googleHolen`).
const RUN_SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';

const WOCHENTAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
// Ausgeschriebene Namen nach demselben Index (0=Mo). `dayFullName` geht ueber den `dayKey`
// eines Wochenplan-Eintrags — der kann bei einem selbst gebauten Plan leer sein, hier ist
// der Index die sichere Quelle.
const WOCHENTAGE_LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

let runLaden = false, runFehler = '';

// Erkennt eine Laufeinheit an der Typ-Spalte — dieselbe Regel wie in HCC.
function istLauf(typ) { return /lauf|ausf(ü|ue)hren|run|jog/i.test(String(typ || '')); }
// „Hochintensives Intervalltraining" gehoert ebenfalls in den Laufbereich, hat aber keine
// sinnvolle Strecke: Dort zaehlen Dauer und Maximalpuls (Leonard-Wunsch 01.09.2026).
function istHiit(typ) { return /intervalltraining|hochintensiv|hiit/i.test(String(typ || '')); }

// Eine Zeile der Tabelle → Laufeinheit. Die Spalten werden ueber die KOPFZEILE gesucht,
// nicht ueber feste Positionen: Health Auto Export haengt neue Spalten hinten an, feste
// Indizes waeren beim naechsten Export falsch.
function runZeileLesen(kopf, zeile) {
  const idx = (name) => kopf.findIndex(h => String(h).trim().toLowerCase() === name.toLowerCase());
  const val = (name) => { const i = idx(name); return i >= 0 ? zeile[i] : undefined; };
  const zahl = (name) => { const v = parseFloat(String(val(name) ?? '').replace(',', '.')); return isFinite(v) ? v : null; };
  const datumRoh = String(val('Date') ?? '').trim();
  if (!datumRoh) return null;
  const d = new Date(datumRoh);
  if (isNaN(d)) return null;
  const typ = String(val('Type') ?? '').trim();
  const hiit = istHiit(typ);
  if (!istLauf(typ) && !hiit) return null;
  const p = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    typ, art: hiit ? 'hiit' : 'lauf',
    minutes: zahl('Duration (min)'), km: zahl('Distance (km)'),
    avgHR: zahl('Avg HR'), maxHR: zahl('Max HR'),
    kmh: zahl('Speed (km/h)'), elevM: zahl('Elevation (m)'),
  };
}

// Gelesene Tabelle (Kopfzeile + Zeilen) → Laeufe speichern. Kommt aus dem eigenen Abruf ODER von der
// Health-Welt, die dieselbe Tabelle liest (v641). Ein aelterer Stand ersetzt nie einen neueren.
function runTabelleUebernehmen(werte, gelesen = Date.now()) {
  if (!Array.isArray(werte) || werte.length < 2) throw new Error('Die Tabelle enthält keine Zeilen');
  if (gelesen < DB.getRunsStand()) return;
  DB.saveRuns(werte.slice(1).map(z => runZeileLesen(werte[0], z)).filter(Boolean), gelesen);
}
// Alles neu zeichnen, was von den Laeufen lebt und gerade zu sehen ist.
function _laufAnsichtenZeichnen() {
  renderLaufVerwaltung(); renderRunSourceCard();
  // Die Knoepfe „Lauf erledigt" stehen in den Herocards beider Tabs — beide muessen
  // den neuen Stand zeigen, nicht nur die Einstellungen (06.09.2026).
  if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'workouts') renderWorkoutsScreen();
  // Die Wettkampfseite lebt von genau diesen Daten: Erst mit dem Abruf wird aus einem
  // eingetragenen Termin eine Karte mit Werten (06.09.2026).
  else if (currentScreen === 'wettkaempfe') renderWettkaempfe();
  else if (currentScreen === 'lauf-favoriten') renderLaufFavoriten();
}

// Laeufe aus der Tabelle holen und zwischenspeichern.
async function runLaeufeLaden({ interactive = false } = {}) {
  if (runLaden) return;
  runLaden = true; runFehler = ''; _laufGeklappt = false;
  _fortSchritt('run', 0);
  renderLaufVerwaltung(); renderRunSourceCard();
  if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'workouts') renderWorkoutsScreen();
  try {
    const runToken = await googleHolen(RUN_SCOPE, { interactive });
    _fortSchritt('run', 1);
    const kopfR = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${RUN_SHEET_ID}?fields=sheets.properties.title`,
      { headers: { Authorization: 'Bearer ' + runToken } });
    if (kopfR.status === 401) googleVergessen();   // sonst bliebe der ungültige Zugang bis zu einer Stunde stehen
    if (!kopfR.ok) throw new Error(
      kopfR.status === 403 ? 'Google verweigert den Zugriff. Zwei mögliche Gründe: die „Google Sheets API" ist im Projekt nicht eingeschaltet, oder dein Konto darf diese Tabelle nicht lesen.'
      : kopfR.status === 401 ? 'Die Anmeldung ist abgelaufen — bitte noch einmal antippen.'
      : kopfR.status === 404 ? 'Diese Tabelle gibt es nicht (oder die hinterlegte Kennung stimmt nicht).'
      : `Tabelle nicht lesbar (${kopfR.status})`);
    const meta = await kopfR.json();
    const blatt = ((meta.sheets || [])[0] || {}).properties?.title;
    if (!blatt) throw new Error('Die Tabelle enthält kein Blatt');
    _fortSchritt('run', 2);
    const r = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${RUN_SHEET_ID}/values/${encodeURIComponent(`'${blatt.replace(/'/g, "''")}'!A1:ZZ`)}`,
      { headers: { Authorization: 'Bearer ' + runToken } });
    if (!r.ok) throw new Error(`Tabelle nicht lesbar (${r.status})`);
    const werte = (await r.json()).values || [];
    runTabelleUebernehmen(werte);
    _laufGeklappt = true;
    _healthNachricht({ fittrack: 'trainingstabelle', werte });   // die Health-Welt braucht sie nicht noch einmal zu lesen
  } catch (e) {
    // Ein fehlgeschlagenes fetch() meldet nur „Load failed" / „Failed to fetch" — das sagt
    // niemandem etwas. Ursache ist praktisch immer, dass die Anfrage gar nicht rausging.
    const roh = e.message || String(e);
    runFehler = /load failed|failed to fetch|networkerror/i.test(roh)
      ? 'Die Anfrage kam nicht bis zu Google — kein Netz, oder die App darf die Tabellen-Adresse nicht aufrufen.'
      : roh;
  } finally {
    runLaden = false;
    _fortEnde('run', !runFehler);
    _laufAnsichtenZeichnen();
  }
}

// Notiz zu EINER geplanten Laufeinheit. In der Zeile steht seit v469 nur ein Knopf mit dem
// Notiz-Symbol (gefuellt, wenn eine Notiz da ist); geschrieben wird in einem eigenen Fenster mit
// Platz fuer mehrere Zeilen (Leonard-Wunsch 04.09.2026).
let _runNoteZiel = null;

function openRunNote(id, woche, dayIdx) {
  const p = DB.getRunPlans().find(x => x.id === id);
  if (!p) return;
  _runNoteZiel = { id, woche, dayIdx };
  const u = runEinheit(p, woche, dayIdx) || {};
  const d = runEinheitDatum(p, woche, dayIdx);
  document.getElementById('run-note-title').textContent =
    `Notiz — ${WOCHENTAGE_KURZ[dayIdx]}, ${d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
  document.getElementById('run-note-text').value = u.note || '';
  openModal('modal-run-note');
}

function saveRunNote() {
  if (!_runNoteZiel) return closeModal('modal-run-note');
  const { id, woche, dayIdx } = _runNoteZiel;
  const text = document.getElementById('run-note-text').value.trim();
  setRunUnit(id, woche, dayIdx, 'note', text);
  // Die Vorschau von Hand nachziehen — ein Neuaufbau der Seite naehme den Feldern daneben
  // die noch nicht gespeicherten Eingaben (dieselbe Ueberlegung wie bei `setRunZone`).
  const knopf = document.querySelector(`.lp-notiz[data-woche="${woche}"][data-tag="${dayIdx}"]`);
  if (knopf) { knopf.title = text || 'Notiz'; knopf.classList.toggle('hat', !!text); }
  _runNoteZiel = null;
  closeModal('modal-run-note');
}

// ── LAUF UEBERSPRINGEN (04.10.2026, Leonard-Wunsch) ──
// Ein noch nicht gelaufener Plantag laesst sich aus der Wochenliste der Seite „Laufen" heraus
// ueberspringen; das Fenster zeigt die NOTIZ der Einheit (dieselbe wie im Laufplan), damit der
// Grund dabeisteht. Gespeichert wird `skipped` an der Planeinheit. Ein uebersprungener Tag ist
// nicht mehr offen oder verpasst, wird von keinem anderen Lauf abgedeckt und zeigt im Kalender
// keinen Umriss. In der Kennzahl „geplant" zaehlt er weiter mit.
let _runSkipZiel = null;
function openRunSkip(key) {
  const g = runGeplanteTage()[key];
  if (!g) return;
  _runSkipZiel = { id: g.plan.id, woche: g.woche, dayIdx: g.dayIdx };
  const u = g.einheit || {};
  const [y, m, d] = key.split('-').map(Number);
  document.getElementById('run-skip-title').textContent = `Lauf — ${fmtDate(new Date(y, m - 1, d).getTime())}`;
  const vorgabe = [u.km ? fmtKm(u.km) : '', u.minutes ? fmtMin(u.minutes) : ''].filter(Boolean).join(' · ');   // ohne Zone seit v470
  document.getElementById('run-skip-info').textContent = g.uebersprungen
    ? `Übersprungen${vorgabe ? ' · geplant: ' + vorgabe : ''}`
    : `Geplant: ${vorgabe || 'ohne Vorgabe'}`;
  document.getElementById('run-skip-text').value = u.note || '';
  document.getElementById('run-skip-btn').textContent = g.uebersprungen ? 'Nicht mehr überspringen' : 'Überspringen';
  _runSkipZiel.war = g.uebersprungen;
  openModal('modal-run-skip');
}

// `umschalten`: true = Zustand wechseln (ueberspringen bzw. zuruecknehmen), false = nur Notiz.
function saveRunSkip(umschalten) {
  if (!_runSkipZiel) return closeModal('modal-run-skip');
  const { id, woche, dayIdx, war } = _runSkipZiel;
  const text = document.getElementById('run-skip-text').value.trim();
  _runPlanAendern(id, p => {
    p.units = p.units || [];
    let u = p.units.find(x => x.week === woche && x.dayIdx === dayIdx);
    if (!u) { u = { week: woche, dayIdx }; p.units.push(u); }
    u.note = text;
    const neu = umschalten ? !war : war;
    if (neu) u.skipped = true; else delete u.skipped;
  });
  _runSkipZiel = null;
  closeModal('modal-run-skip');
  if (currentScreen === 'workouts') renderWorkoutsScreen();
  else if (currentScreen === 'overview') renderOverview();
  else if (currentScreen === 'plans') renderPlansScreen();
}

// Detailansicht eines gelaufenen Tages — Gegenstueck zu `showHistDetail` fuer die
// Krafteinheiten (Leonard-Wunsch 04.09.2026). Seit dem 28.09.2026 „Variante B" (Leonard-Wahl aus
// drei Entwuerfen): Oben ein Kopf im Gruen des Lauf-Knopfs der Herocard mit der Strecke gross,
// darunter Puls und Hoehenmeter als Kacheln und der Plan-Vergleich als farbige Chips.
// Werte, die in der Tabelle fehlen, bleiben WEG statt als „–" dazustehen.
// Ein Intervalltraining hat weder Strecke noch Pace — dort steht die DAUER im Kopf.
function showRunDetail(key) {
  const l = runNachTag()[key];
  if (!l) return;
  const [y, m, d] = key.split('-').map(Number);
  const hiit = l.art === 'hiit';
  // Dasselbe Datumsformat wie die Detailansicht einer Gym-Einheit („Sa., 19. Sept. 2026").
  document.getElementById('run-detail-title').textContent =
    `${hiit ? 'Intervalltraining' : 'Lauf'} — ${fmtDate(new Date(y, m - 1, d).getTime())}`;

  document.getElementById('run-detail-body').innerHTML = laufDetailInhalt(key, l, { stern: true });
  openModal('modal-run-detail');
}

// Der INHALT der Laufdetailansicht ohne Titel — gemeinsam mit den Wettkampfkarten im Plan-Tab
// (28.09.2026, Leonard-Wunsch „die neue Detailansicht auch dort"). Eine Quelle, damit ein
// Wettkampf genauso aussieht wie jeder andere Lauf und die beiden nicht auseinanderlaufen.
function laufDetailInhalt(key, l, opts) {
  const hiit = l.art === 'hiit';
  // Auch ein vorgezogener bzw. nachgeholter Lauf wird gegen SEINE geplante Einheit verglichen.
  const geplant = runGeplantFuerLauf(key);
  const u = geplant && geplant.einheit;
  // v545 (Leonard-Wahl „Variante A", angelehnt an die Apple-Trainingsansicht): Werte in EINER
  // Karte als Raster aus zwei Spalten — kleine Beschriftung, grosser Wert, je Messgroesse eine
  // eigene Farbe (`.rd-w-zeit/-pace/-puls/-hoehe`), Einheit klein dahinter.
  const lKmh = l.kmh || (l.km && l.minutes ? l.km / (l.minutes / 60) : 0);
  const pace = !hiit && lKmh ? fmtPace(lKmh).replace(' /km', '') : null;
  const werte = [
    l.minutes != null        ? { wert: _laufHms(l.minutes), einheit: '', label: 'Trainingszeit', art: 'zeit' } : null,
    pace                     ? { wert: pace, einheit: '/km', label: 'Ø-Pace', art: 'pace' } : null,
    !hiit && l.elevM != null ? { wert: Math.round(l.elevM), einheit: 'm', label: 'Höhenmeter', art: 'hoehe' } : null,
    l.avgHR != null          ? { wert: Math.round(l.avgHR), einheit: 'bpm', label: 'Ø-Puls', art: 'puls' } : null,
    l.maxHR != null          ? { wert: Math.round(l.maxHR), einheit: 'bpm', label: 'Max. Puls', art: 'puls' } : null,
  ].filter(Boolean);
  return _laufDetailKopf(l, hiit, opts && opts.stern ? key : null)
    + (werte.length ? `<div class="rd-werte">`
        + werte.map(k => `<div class="rd-w"><span>${k.label}</span><b class="rd-w-${k.art}">${k.wert}${k.einheit ? `<small>${k.einheit}</small>` : ''}</b></div>`).join('')
        + `</div>` : '')
    // Der Abschnitt „Geplant" (`_laufPlanBlock`) ist am 15.10.2026 entfallen (v439, Leonard-Wunsch).
    // Die Kategorie nur noch beim Intervalltraining: Bei einem Lauf sagte sie nichts, was der
    // Titel nicht schon sagt (Leonard-Wunsch 28.09.2026).
    + (hiit && l.typ ? `<div class="run-detail-zeile"><span>Kategorie</span><strong>${escapeHtml(l.typ)}</strong></div>` : '')
    + (u && u.note ? `<div class="run-detail-notiz"><span>Notiz</span><p>${escapeHtml(u.note)}</p></div>` : '');
}

// Gruener Kopf: der Hauptwert gross, darunter die uebrigen Eckdaten in einer Zeile. Das Tempo in
// km/h ist entfallen — es sagte dasselbe wie die Pace (Leonard-Wunsch 28.09.2026).
// Dauer in Minuten (mit Nachkommastellen) als „3:19:55" bzw. „45:12".
function _laufHms(min) {
  const sek = Math.round(min * 60), h = Math.floor(sek / 3600), m = Math.floor(sek % 3600 / 60), r = sek % 60;
  const zz = n => String(n).padStart(2, '0');
  return h ? `${h}:${zz(m)}:${zz(r)}` : `${m}:${zz(r)}`;
}
function _laufDetailKopf(l, hiit, sternKey) {
  // v545 (Leonard-Wunsch): KEIN Etikett („Strecke"/„Dauer") und KEINE Pace mehr im Kopf — die
  // Pace steht in der Wertekarte darunter. Neben der Strecke nur noch die Dauer.
  const [wert, zeile] = hiit
    ? [fmtMin(l.minutes), 'Intervalltraining']
    : [l.km != null ? fmtKm(l.km) : fmtMin(l.minutes), l.km != null && l.minutes != null ? fmtMin(l.minutes) : ''];
  // Dauer und Pace stehen seit dem 28.09.2026 in DERSELBEN Zeile wie der Hauptwert (Leonard-Wunsch);
  // auf der Grundlinie ausgerichtet, bei zu wenig Platz bricht der Zusatz als Ganzes um.
  // v535 (Leonard-Wahl „1B"): Stern oben rechts im Kopf — nur im Detailfenster (`sternKey`),
  // nicht in den Wettkampfkarten und Favoriten-Kacheln, die denselben Kopf nutzen.
  const stern = sternKey ? _laufSternKnopf(sternKey) : '';
  return `<div class="rd-kopf${stern ? ' mit-stern' : ''}">${stern}
      <div class="rd-kopf-reihe">
        <span class="rd-kopf-wert">${wert}</span>
        ${zeile ? `<span class="rd-kopf-zeile">${zeile}</span>` : ''}
      </div>
    </div>`;
}

// ── FAVORISIERTE LAEUFE (v535, 08.11.2026, Leonard-Wahl „1B + 2B") ──
// Stern oben rechts im gruenen Kopf der Laufdetailansicht merkt einen Lauf vor; die Seite
// „Favoriten" (Stern-Knopf auf „Laufplan") zeigt sie als Kacheln mit demselben gruenen Kopf.
const LAUF_STERN_SVG = '<svg viewBox="0 0 24 24"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7"/></svg>';
function laufIstFavorit(key) { return DB.getRunFavs().includes(key); }
function _laufSternKnopf(key) {
  const an = laufIstFavorit(key);
  return `<button type="button" class="rd-stern${an ? ' an' : ''}" aria-pressed="${an}"
    aria-label="${an ? 'Aus Favoriten entfernen' : 'Zu Favoriten'}"
    onclick="event.stopPropagation();toggleLaufFavorit('${key}', this)">${LAUF_STERN_SVG}</button>`;
}
function toggleLaufFavorit(key, btn) {
  const favs = DB.getRunFavs();
  const an = !favs.includes(key);
  DB.saveRunFavs(an ? [...favs, key] : favs.filter(k => k !== key));
  if (btn) {
    btn.classList.toggle('an', an);
    btn.setAttribute('aria-pressed', String(an));
    btn.setAttribute('aria-label', an ? 'Aus Favoriten entfernen' : 'Zu Favoriten');
  }
  showToast(an ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt');
  if (currentScreen === 'lauf-favoriten') renderLaufFavoriten();
}
function renderLaufFavoriten() {
  const el = document.getElementById('lauf-favoriten-list');
  if (!el) return;
  const favs = [...DB.getRunFavs()].sort().reverse();   // neueste zuerst
  if (!favs.length) {
    el.innerHTML = `<div class="plan-day-empty" style="margin:24px 14px">Noch keine Favoriten — tippe in einem gelaufenen Lauf auf den Stern.</div>`;
    return;
  }
  const laeufe = runNachTag();
  el.innerHTML = favs.map(key => {
    const l = laeufe[key];
    const [y, m, d] = key.split('-').map(Number);
    const datum = fmtDate(new Date(y, m - 1, d).getTime());
    if (!l) return `<div class="chart-card-v2 fav-card fav-leer"><div class="fav-unter">${datum}</div>
      <div class="wk-leer">Laufdaten fehlen — in den Einstellungen unter „Laufdaten" aktualisieren.</div></div>`;
    const teile = [datum, l.avgHR != null ? `Ø ${Math.round(l.avgHR)} bpm` : '',
                   l.elevM != null && l.art !== 'hiit' ? `${Math.round(l.elevM)} m` : ''].filter(Boolean);
    return `<div class="chart-card-v2 fav-card" role="button" onclick="showRunDetail('${key}')">
      ${_laufDetailKopf(l, l.art === 'hiit')}
      <div class="fav-unter"><span>${teile.join(' · ')}</span><span class="cal-detail-chev">▾</span></div>
    </div>`;
  }).join('');
}

// ── Laufplaene ─────────────────────────────────────────────────────
// Ein Plan ist ein DATIERTER Ablauf (Woche 1..N ab dem Startdatum), kein Wochenmuster wie
// die Trainingsplaene. Die Einheiten sind deshalb EINGEBETTET und nicht — wie die
// Trainingstage — geteilte Bausteine: „Woche 2, Dienstag, 8 km" gehoert zu genau einem Plan.
function runPlanWochen(plan) {
  if (!plan || !plan.startDate || !plan.endDate) return 0;
  const a = new Date(plan.startDate); a.setHours(0, 0, 0, 0);
  a.setDate(a.getDate() - ((a.getDay() + 6) % 7));          // Montag der Startwoche
  const b = new Date(plan.endDate); b.setHours(0, 0, 0, 0);
  return Math.max(1, Math.ceil((Math.round((b - a) / TAG_MS) + 1) / 7));
}

// Datum einer Planeinheit. Wird GERECHNET, nicht gespeichert — verschiebt man den Plan,
// wandern alle Einheiten von selbst mit.
function runEinheitDatum(plan, woche, dayIdx) {
  const a = new Date(plan.startDate); a.setHours(0, 0, 0, 0);
  a.setDate(a.getDate() - ((a.getDay() + 6) % 7));
  a.setDate(a.getDate() + (woche - 1) * 7 + dayIdx);
  return a;
}

// Ein Laufplan darf offen enden (ohne `endDate` laeuft er weiter). Kalendertage, siehe
// `_planHatBegonnen`.
function runPlanAktiv() {
  return _laufenderPlanIn(DB.getRunPlans(), false);
}

function runEinheit(plan, woche, dayIdx) {
  return (plan.units || []).find(u => u.week === woche && u.dayIdx === dayIdx) || null;
}

// Alle geplanten Lauftage als Datumsschluessel → Einheit (fuer den Kalender).
function runGeplanteTage() {
  const map = {};
  DB.getRunPlans().forEach(p => {
    if (!p.startDate) return;
    const wochen = runPlanWochen(p);
    // Nur Tage INNERHALB der Laufzeit (01.10.2026, Leonard-Meldung): Die erste und die letzte
    // Planwoche sind ganze Wochen Mo–So — endet ein Plan am Freitag, standen Sa/So danach als
    // geplant im Kalender (ebenso Tage vor einem Start mitten in der Woche).
    const von = _calLokalTag(p.startDate).getTime();
    const bis = p.endDate ? _calLokalTag(p.endDate).getTime() : Infinity;
    for (let w = 1; w <= wochen; w++) {
      (p.runDays || []).forEach(di => {
        const d = runEinheitDatum(p, w, di);
        if (d.getTime() < von || d.getTime() > bis) return;
        const einheit = runEinheit(p, w, di);
        // `uebersprungen` (04.10.2026): bewusst ausgelassen, siehe `openRunSkip`.
        map[_dayKeyOf(d.getTime())] = { plan: p, einheit, woche: w, dayIdx: di, uebersprungen: !!(einheit && einheit.skipped) };
      });
    }
  });
  return map;
}

// Gelaufene Einheiten als Datumsschluessel → Lauf.
function runNachTag() {
  const map = {};
  DB.getRuns().forEach(l => { map[l.date] = l; });
  return map;
}

// Pace im Laeufer-Format „5'54'' /km" (28.09.2026, Leonard-Wunsch, gilt fuer die ganze App).
// Erst auf ganze Sekunden runden, dann teilen — sonst konnte „5'60''" statt „6'00''" entstehen.
function fmtPace(kmh) {
  if (!kmh || kmh <= 0) return '–';
  const sek = Math.round(3600 / kmh);
  return `${Math.floor(sek / 60)}'${String(sek % 60).padStart(2, '0')}'' /km`;
}
function fmtKm(v) { return v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '') + ' km'; }
function fmtMin(v) {
  if (v == null) return '–';
  const m = Math.round(v);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`;
}

// ── Oberflaeche ────────────────────────────────────────────────────
// Die Laufinhalte sind seit 01.09.2026 auf zwei bestehende Tabs verteilt (Leonard-Wunsch,
// der eigene Tab „Laufen" ist entfallen):
//   • Trainings-Tab, Seite „Laufen"  → Ueberblick ueber die gelaufenen Einheiten
//   • Plaene-Tab, Seite „Laufplan"   → Laufplanverwaltung

// Die LAEUFE DIESER WOCHE als Liste unter den Summen der Karte „Diese Woche"
// (21.09.2026, Leonard-Wunsch „Variante A"): auf einen Blick, was die Woche bringt —
// UNABHAENGIG vom gewaehlten Tag im Laufwochenplan. Ersetzt die fruehere Tageskarte des
// gewaehlten Tags (`buildLaufTagKarte`), ihre Angaben stehen jetzt hier: Vorgabe, Zone,
// Notiz und — bei einem gelaufenen Tag — das Ist samt Weg in die Detailansicht.
// Eine Zeile je Tag mit geplantem ODER gelaufenem Lauf; auch schon gelaufene und Laeufe an
// ungeplanten Tagen stehen drin (Leonard-Entscheidung), sonst behauptete die Liste weniger,
// als die Summe darueber zaehlt.
// Die Scheibe traegt DIESELBEN Zustaende wie der Wochentagskreis der Karte darueber
// (`buildRunPlanCard`): gefuellt = gelaufen, Ring = geplant und offen, grau = verschoben
// (`runVerschobeneTage`). Die Vorgabe kommt aus derselben Quelle wie die Kennzahl „geplant"
// (`runGeplanteTage`).
// BEZUGSGROESSE DER LAENGENBALKEN: der laengste Lauf des GANZEN Plans (Leonard-Entscheidung
// 22.09.2026) — so sind die Wochen beim Wischen untereinander vergleichbar; in einer lockeren
// Woche sind dann eben alle Balken kurz. Die tatsaechlich gelaufenen Strecken zaehlen mit, sonst
// stiesse ein Lauf, der laenger war als jede Vorgabe, an den Rand des Balkens.
function _laufBezugKm() {
  const p = runPlanAktiv();
  let max = 0;
  const merke = km => { const k = Number(km) || 0; if (k > max) max = k; };
  if (p) {
    (p.units || []).forEach(u => { if ((p.runDays || []).includes(u.dayIdx)) merke(u.km); });
    const wochen = runPlanWochen(p);
    const von = runEinheitDatum(p, 1, 0).getTime();
    const bis = runEinheitDatum(p, wochen, 6).getTime() + TAG_MS - 1;
    DB.getRuns().forEach(l => {
      const [y, m, d] = l.date.split('-').map(Number);
      const t = new Date(y, m - 1, d).getTime();
      if (t >= von && t <= bis) merke(l.km);
    });
  } else {
    DB.getRuns().forEach(l => merke(l.km));
  }
  return max;
}
// Laengenbalken einer Zeile: heller Teil = Vorgabe, kraeftiger = tatsaechlich gelaufen
// (Leonard-Entscheidung). Ohne Kilometer (Intervalltraining, Tag ohne Vorgabe) gibt es keinen.
function _laufWzBalken(sollKm, istKm, maxKm) {
  const soll = Number(sollKm) || 0, ist = Number(istKm) || 0;
  if (!maxKm || (!soll && !ist)) return '';
  const breit = km => Math.max(3, Math.min(100, km / maxKm * 100));
  return `<div class="lauf-wz-balken" aria-hidden="true">
    ${soll ? `<i class="soll" style="width:${breit(soll).toFixed(1)}%"></i>` : ''}
    ${ist ? `<i class="ist" style="width:${breit(ist).toFixed(1)}%"></i>` : ''}
  </div>`;
}

function laufWochenListe(mo, istAktuell, maxKm) {
  const zeilen = laufWochenZeilen(mo, istAktuell, maxKm).map(z => z.html);
  return zeilen.length ? `<div class="lauf-wochenliste">${zeilen.join('')}</div>` : '';
}
// Die Zeilen einzeln samt Wochentag (`i`) — die Karte „Diese Woche" der UEBERSICHT mischt sie
// mit den Gymzeilen (04.10.2026, siehe `renderUebersichtWoche`).
function laufWochenZeilen(mo, istAktuell, maxKm) {
  const geplant = runGeplanteTage();
  const gelaufen = runNachTag();
  // „verschoben" rechnet seit dem 26.09.2026 fuer JEDE Woche (siehe `runVerschobeneTage`) —
  // sonst saehe ein verschobener Lauf beim Zurueckwischen wie ein verpasster aus.
  // „heute" gibt es weiterhin nur in der laufenden Woche.
  const verschiebung = runVerschiebungen(mo);
  const verschoben = verschiebung.planNachLauf;
  const todayIdx = istAktuell ? (new Date().getDay() + 6) % 7 : -1;
  const heuteMs = (() => { const h = new Date(); h.setHours(0, 0, 0, 0); return h.getTime(); })();
  const zeilen = WOCHENTAGE_KURZ.map((label, i) => {
    const d = new Date(mo); d.setDate(mo.getDate() + i);
    const key = _dayKeyOf(d.getTime());
    const eigenerPlan = geplant[key], lauf = gelaufen[key];
    if (!eigenerPlan && !lauf) return '';
    // Ein Plantag, dessen Lauf an einem anderen Tag stattfand, steht NICHT in der Liste
    // (30.09.2026, Leonard-Wunsch): Es zaehlt, wann gelaufen wurde, nicht wann es geplant war.
    if (!lauf && verschoben[i] != null) return '';
    // Ein Lauf, der einen anderen Plantag abdeckt, zeigt DESSEN Vorgabe samt Balken — er IST der
    // geplante Lauf, nur an einem anderen Tag (30.09.2026, Leonard-Wunsch). Der Hinweis sagt nur
    // „vorgezogen"/„nachgeholt", nicht von welchem Tag.
    const vonIdx = lauf && !eigenerPlan ? verschiebung.laufNachPlan[i] : undefined;
    const gepl = vonIdx != null ? runGeplantFuerLauf(key, geplant) : eigenerPlan;
    const u = gepl ? gepl.einheit : null;
    // VERPASST (26.09.2026, Leonard-Wunsch „hervorheben, wenn ein Lauf nicht absolviert wird"):
    // ein geplanter Tag, der VORBEI ist, an dem nichts gelaufen wurde und der auch nicht durch
    // einen Lauf an einem anderen Tag abgedeckt ist. HEUTE zaehlt NICHT dazu — der Tag laeuft
    // noch; kuenftige Tage bleiben „offen".
    // UEBERSPRUNGEN (04.10.2026): bewusst ausgelassen, mit Begruendung in der Notiz der Einheit.
    // Seit dem 15.10.2026 (v438, Leonard-Wunsch) sieht ein uebersprungener Lauf aus wie ein nicht
    // eingehaltener — rot, mit Balken der Vorgabe —, auch an einem kuenftigen Tag. Rechts steht
    // weiter „übersprungen" statt „nicht gelaufen".
    const uebersprungen = !lauf && !!(eigenerPlan && eigenerPlan.uebersprungen);
    const verpasst = !lauf && (uebersprungen || (verschoben[i] == null && gepl && d.getTime() < heuteMs));
    const zustand = lauf ? 'gelaufen' : verpasst ? 'verpasst' : verschoben[i] != null ? 'verschoben' : 'offen';
    const vorgabe = u ? [u.km ? fmtKm(u.km) : '', u.minutes ? fmtMin(u.minutes) : ''].filter(Boolean).join(' · ') : '';
    // Bei einem GELAUFENEN Lauf mit Strecke stehen ueber dem Balken die tatsaechlich gelaufenen
    // Kilometer, nicht die Vorgabe (30.09.2026, Leonard-Wunsch); rechts steht seit v420 nichts mehr —
    // nur der Pfeil zur Detailansicht (03.10.2026, Leonard-Wunsch). Die gefuellte Scheibe sagt „gelaufen".
    const istKm = lauf && lauf.art !== 'hiit' && lauf.km != null;
    const soll = istKm ? fmtKm(lauf.km)
      : !gepl ? '<span class="lauf-wz-leer">Nicht geplant</span>'
      : (vorgabe || '<span class="lauf-wz-leer">Ohne Vorgabe</span>');
    // HEUTE steht seit dem 22.09.2026 nicht mehr als Wort rechts, sondern als dasselbe gruene
    // Feld hinter der Scheibe, das die Wochenplan-Karte fuer den heutigen Tag nutzt
    // (`.ppv-col.today`, Leonard-Wunsch).
    const ist = lauf ? (lauf.art === 'hiit' ? `HIIT ${fmtMin(lauf.minutes)}` : (istKm ? '' : `${fmtKm(lauf.km)} gelaufen`))
      : uebersprungen ? 'übersprungen' : verpasst ? 'nicht gelaufen' : '';
    // Die Zeile ist eine WAAGERECHTE Reihe: links die Scheibe, rechts ein Block aus Angaben und
    // Laengenbalken (23.09.2026, Leonard-Wunsch). Dadurch steht die Scheibe mittig zu BEIDEM;
    // bis dahin lag sie in derselben Ebene wie die Angaben und sass damit ueber dem Balken.
    // Die NOTIZ der Einheit stand bis zum 23.09.2026 unter der Vorgabe und ist entfallen
    // (Leonard-Wunsch) — sie steht weiter in der Detailansicht des Laufs und im Laufplan.
    const feldHTML = `<span class="lauf-wz-feld${i === todayIdx ? ' heute' : ''}"><span class="lauf-wz-tag ${zustand}">${label}</span></span>`;
    const inhalt = `${feldHTML}
      <div class="lauf-wz-rechts">
        <div class="lauf-wz-oben">
          <div class="lauf-wz-mitte"><div class="lauf-wz-soll">${soll}${u && u.note ? NOTIZ_ICON : ''}</div></div>
          ${ist ? `<span class="lauf-wz-ist${verpasst ? ' verpasst' : ''}">${ist}</span>` : ''}
          {{CHEV}}
        </div>
        ${_laufWzBalken(u && u.km, lauf && lauf.km, maxKm)}
      </div>`;
    // Ein gelaufener Tag ist ein KNOPF in die Detailansicht des Laufs — derselbe kleine
    // Pfeil-Knopf wie in der Kalender-Fusszeile. Ein `<button>`, damit `initScrollHideNav`
    // ihn als Bedienelement erkennt.
    // Ein NOCH NICHT gelaufener Plantag hat seit dem 04.10.2026 denselben Pfeil und oeffnet das
    // Fenster zum Ueberspringen samt Notiz (`openRunSkip`, Leonard-Wunsch).
    const chev = '<span class="cal-detail-chev">▾</span>';
    const tipp = lauf ? `showRunDetail('${key}')` : eigenerPlan ? `openRunSkip('${key}')` : '';
    // `kurz` ist die knappe Fassung fuer die flache Tageszeile der Uebersicht
    // (`renderUebersichtWoche`): nur Zustand, ein kurzer Text und das Tipp-Ziel.
    const kurzText = lauf ? (lauf.art === 'hiit' ? `HIIT ${fmtMin(lauf.minutes)}` : fmtKm(lauf.km))
      : u && u.km ? fmtKm(u.km) : u && u.minutes ? fmtMin(u.minutes) : 'Lauf';
    return {
      html: _wzKnopf('lauf-wz', tipp, inhalt.replace('{{CHEV}}', tipp ? chev : '')),
      kurz: { sport: 'lauf', zustand, text: kurzText, tipp },
    };
  }).map((z, i) => z ? { i, ...z } : null).filter(Boolean);
  return zeilen;
}

// Zeile als Knopf (mit Tipp-Ziel) oder als blosser Kasten.
function _wzKnopf(klasse, tipp, inhalt) {
  return tipp ? `<button type="button" class="${klasse}" onclick="${tipp}">${inhalt}</button>`
              : `<div class="${klasse}">${inhalt}</div>`;
}

// ── GYMZEILEN DER WOCHE (04.10.2026, Leonard-Entscheidung „G3") ──
// Gegenstueck zu `laufWochenZeilen`, NUR fuer die laufende Woche des aktiven Gymplans
// (`getCurrentWeekDays`). Gleiche Bauform wie die Laufzeile: Scheibe mit dem Wochentag in
// denselben Zustaenden (gefuellt = trainiert, Ring = offen, rot = verpasst), daneben der Name des
// Gymtags mit den Punkten seiner Muskelgruppen (`day.muscles`, wie in den Gymtage-Kacheln),
// rechts die Zahl der neuen Bestleistungen. Eine Einheit oeffnet ihre Detailansicht.
// Ein Plantag, dessen Einheit an einem anderen Tag lief, steht NICHT in der Liste — wie beim
// Lauf; die Einheit traegt dafuer „vorgezogen"/„nachgeholt".
function gymWochenZeilen() {
  const tage = getCurrentWeekDays();
  const alleTage = DB.getTrainingDays();
  const ws = DB.getWorkouts();
  const todayIdx = tage.findIndex(t => t.isToday);
  const zeilen = [];
  // Die Muskelgruppen-Punkte unter dem Namen und der Hinweis „vorgezogen"/„nachgeholt" sind am
  // 04.10.2026 entfallen (Leonard-Wunsch, v427). Der verschobene Plantag faellt weiter weg.
  const feld = (i, zustand) => `<span class="lauf-wz-feld${i === todayIdx ? ' heute' : ''}"><span class="lauf-wz-tag gym ${zustand}">${WOCHENTAGE_KURZ[i]}</span></span>`;
  tage.forEach(t => {
    const i = t.idx;
    const von = t.date.getTime(), bis = von + TAG_MS - 1;
    const einheiten = ws.map((w, wi) => ({ w, wi })).filter(x => x.w.startTs >= von && x.w.startTs <= bis)
      .sort((a, b) => a.w.startTs - b.w.startTs);
    einheiten.forEach(({ w, wi }) => {
      const prs = (w.prs || []).length;
      const rechts = `<div class="lauf-wz-rechts"><div class="lauf-wz-oben">
          <div class="lauf-wz-mitte"><div class="lauf-wz-soll">${escapeHtml(_einheitName(w, alleTage))}</div></div>
          ${prs ? `<span class="lauf-wz-ist">${prs} PR</span>` : ''}
          <span class="cal-detail-chev">▾</span>
        </div></div>`;
      zeilen.push({ i, html: _wzKnopf('lauf-wz', `showHistDetail(${wi})`, feld(i, 'gelaufen') + rechts),
        kurz: { sport: 'gym', zustand: 'gelaufen', text: _einheitName(w, alleTage), tipp: `showHistDetail(${wi})` } });
    });
    if (einheiten.length || !t.planDay || t.verschoben) return;
    const verpasst = t.isPast;
    const rechts = `<div class="lauf-wz-rechts"><div class="lauf-wz-oben">
        <div class="lauf-wz-mitte"><div class="lauf-wz-soll">${escapeHtml(t.planDay.name)}</div></div>
        ${verpasst ? '<span class="lauf-wz-ist verpasst">nicht trainiert</span>' : ''}
      </div></div>`;
    const zustand = verpasst ? 'verpasst' : 'offen';
    // v556 (Leonard-Wunsch): Ein OFFENER Plantag oeffnet wie auf der Seite „Gym" die Vorschau
    // seiner Uebungen (`showGymtagVorschau`); verpasste Tage bleiben ohne Tipp.
    const tipp = verpasst ? '' : `showGymtagVorschau('${t.planDay.id}', ${von})`;
    zeilen.push({ i, html: _wzKnopf('lauf-wz', tipp, feld(i, zustand) + rechts),
      kurz: { sport: 'gym', zustand, text: t.planDay.name, tipp } });
  });
  return zeilen;
}

// ── KARTE „DIESE WOCHE" IN DER UEBERSICHT (04.10.2026, Leonard-Entscheidung „Variante A") ──
// Beide Sportarten gemischt nach Wochentag (Gym vor Lauf am selben Tag; bis v648 nach dem Filter der
// Wochenkarte). NUR die laufende Woche, NICHT wischbar (Leonard-Entscheidung): Ueber einem wischbaren Scroller liesse sich der
// Tab nicht mehr wechseln. Die Seite „Laufen" behaelt ihre wischbare Liste unveraendert.
// Ohne eine einzige Zeile entfaellt die Karte.
// EIN- UND AUSKLAPPBAR (v445, 17.10.2026, Leonard-Wunsch): Eingeklappt stehen nur Titel und die
// beiden Knoepfe, ausgeklappt zusaetzlich die Tageszeilen. Umgeschaltet per Tipp auf den Titel.
// Ausgangszustand eingeklappt; BEWUSST nicht gespeichert, wie jeder Ansichtszustand der App.
// Die Liste steht immer im DOM (`.zu` = display:none); gefahren wird ihre Hoehe samt Polster
// (`_boxFahren`), ein Token entwertet den Abschluss einer abgebrochenen Bewegung.
let _ovWocheOffen = false;
function toggleOvWoche() {
  _ovWocheOffen = !_ovWocheOffen;
  const karte = document.querySelector('#ov-diese-woche .ov-woche-liste');
  const btn = karte && karte.querySelector('.wz-titel-btn');
  if (btn) btn.setAttribute('aria-expanded', String(_ovWocheOffen));
  const liste = karte && karte.querySelector('.wz-flach-liste');
  if (!liste) return;
  const nr = (liste._klappNr || 0) + 1;
  liste._klappNr = nr;
  const von = liste.classList.contains('zu') ? 0 : liste.getBoundingClientRect().height;
  liste.getAnimations().forEach(a => a.cancel());
  liste.classList.remove('zu');
  const voll = liste.getBoundingClientRect().height;
  const bis = _ovWocheOffen ? voll : 0;
  const fertig = () => {
    if (liste._klappNr !== nr) return;
    liste.style.overflow = '';
    liste.classList.toggle('zu', !_ovWocheOffen);
  };
  if (_bewegungReduziert() || !liste.animate) { fertig(); return; }
  liste.style.overflow = 'hidden';
  _boxFahren(liste, von, bis, fertig);
}
function renderUebersichtWoche() {
  const el = document.getElementById('ov-diese-woche');
  if (!el) return;
  const mo = _laufWochenMontag(new Date());
  const gym = gymWochenZeilen();
  const lauf = laufWochenZeilen(mo, true, _laufBezugKm());
  const zeilen = [...gym.map(z => ({ ...z, s: 0 })), ...lauf.map(z => ({ ...z, s: 1 }))]
    .sort((a, b) => a.i - b.i || a.s - b.s);
  // EINE FLACHE ZEILE JE TAG (11.10.2026, Leonard-Entscheidung Variante B aus drei gezeichneten
  // Vorschlaegen — A = wie bisher ohne Balken, C = nach Zustand gruppiert). Links der Wochentag als
  // Text, daneben die Einheiten des Tags NEBENEINANDER, je ein kleines Zeichen (Quadrat = Gym,
  // Kreis = Lauf) im Zustand plus ein kurzer Text. Keine Balken, keine Zonen, kein Pfeil; jede
  // Einheit ist selbst das Tipp-Ziel. Duenne Linien trennen die Tage.
  // VORGESCHICHTE: v424–v431 eine Scheibe je Tag mit den Einheiten untereinander (Sportzeichen mit
  // Piktogramm, Balken und Pfeil) — ersatzlos entfallen.
  const todayIdx = (new Date().getDay() + 6) % 7;
  const gruppen = [];
  zeilen.forEach(z => {
    const g = gruppen[gruppen.length - 1];
    if (g && g.i === z.i) g.teile.push(z.kurz); else gruppen.push({ i: z.i, teile: [z.kurz] });
  });
  const einheit = k => {
    const innen = `<span class="wz-zeichen ${k.sport} ${k.zustand}" aria-hidden="true"></span><span class="wz-text">${escapeHtml(k.text)}</span>`;
    return k.tipp ? `<button type="button" class="wz-einheit" onclick="${k.tipp}">${innen}</button>`
                  : `<span class="wz-einheit">${innen}</span>`;
  };
  // HEUTE STEHT OBEN ALS STARTBLOCK (11.10.2026, Leonard-Entscheidung Variante B aus drei
  // gezeichneten Vorschlaegen — A = Tag antippen klappt Knoepfe auf, C = kleine Knoepfe in der
  // Zeile). Er ersetzt die Herocard, die mit v428 aus der Uebersicht entfallen ist, und nutzt
  // deren Bausteine (`buildHeuteHero`): gleiche Knoepfe, gleiche Regeln — Gym grau, wenn heute
  // nichts ansteht oder schon trainiert wurde (dann „Freies Training"), Lauf grau, wenn kein Lauf
  // geplant oder schon gelaufen; laeuft eine Einheit, fuehrt der Gymknopf dorthin.
  // Seit v649 steht hier IMMER heute (vorher der in der Wochenkarte getippte Tag); die Zeile von heute
  // ist in der Liste hervorgehoben.
  const tagEintrag = getCurrentWeekDays()[todayIdx];
  // Seit v466 (Variante B) bleibt der Gymtag auch nach dem Training stehen — der Knopf zeigt dann
  // „Push erledigt" statt auf „Freies Training" zu wechseln.
  const gymTag = tagEintrag ? tagEintrag.planDay || null : null;
  const heuteBlock = buildHeuteHero(gymTag, tagEintrag, { sport: 'beide', erledigtGrau: true,
      runIdx: todayIdx, titel: 'Heute', inhaltKnopf: true })
    .replace('class="hero-v2 hero-heute', 'class="hero-heute wz-heute')
    // Der TITEL klappt die Tageszeilen auf und zu (v445, Leonard-Wunsch) — seit v446 ohne Pfeil.
    .replace(/<div class="hero-heute-titel">([\s\S]*?)<\/div>/, (m, t) =>
      `<button type="button" class="hero-heute-titel wz-titel-btn" aria-expanded="${_ovWocheOffen}" onclick="toggleOvWoche()">${t}</button>`);
  const tageHTML = gruppen.map(g => `<div class="wz-flach${g.i === todayIdx ? ' gewaehlt' : ''}">
      <span class="wz-flach-tag">${WOCHENTAGE_KURZ[g.i]}</span>
      <div class="wz-flach-teile">${g.teile.map(einheit).join('')}</div>
    </div>`).join('');
  el.innerHTML = `<div class="chart-card-v2 ov-woche-liste">
    ${heuteBlock}
    ${tageHTML ? `<div class="wz-flach-liste${_ovWocheOffen ? '' : ' zu'}">${tageHTML}</div>` : ''}
  </div>`;
  const liste = el.querySelector('.ov-woche-liste');
  _alsAbschnitt(liste, liste.querySelector('.hero-heute-titel'));   // v570
  _knopfSchriftAnpassen(el);
}
// v495 (Leonard-Entscheidung): Die Knoepfe des Startblocks bleiben 63.6px hoch (seit v496 auch die
// Herocards der Seiten „Gym" und „Laufen", gleiche Hoehe). Passt ein langer
// Name nicht hinein, wird die Schrift DIESES Knopfs stufenweise kleiner (18 → 15 → 13px, Stufen der
// Schriftskala). Gemessen wird der TEXT, nicht der Knopf — der Nachbarknopf wird in der Zeile auf
// dieselbe Hoehe gestreckt und darf davon nicht mitschrumpfen. Ohne Breite (verdeckt) nichts tun.
function _knopfSchriftAnpassen(el) {
  if (!el) return;
  const knoepfe = [...el.querySelectorAll('.hero-heute:not(.hero-aktiv) .hero-v2-btn')];
  knoepfe.forEach(b => b.classList.remove('hb-klein', 'hb-kleiner'));
  // Hoehe des TEXTES selbst (Range), nicht seines Kastens — der kann gestreckt sein.
  const textHoehe = t => { const r = document.createRange(); r.selectNodeContents(t); return r.getBoundingClientRect().height; };
  knoepfe.forEach(b => {
    const t = b.querySelector('.hb-txt');
    if (!t || !b.clientWidth) return;
    const cs = getComputedStyle(b);
    const platz = 63.6 - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) + 1;
    if (textHoehe(t) <= platz) return;
    b.classList.add('hb-klein');
    if (textHoehe(t) > platz) b.classList.add('hb-kleiner');
  });
}

// ── DIE WOCHENKARTE IST WAAGERECHT WISCHBAR (22.09.2026, Leonard-Wunsch „Variante A") ──
// Alle Wochen des laufenden Laufplans liegen nebeneinander in EINEM Scroller mit CSS-Scroll-Snap
// — dieselbe Machart wie der Trainingskalender, die auf dem iPhone erprobt ist. Die Geste fuehrt
// allein der Browser; jede selbst gefahrene Wischbewegung ist in dieser App zweimal gescheitert
// (siehe „AM WISCHEN NICHTS AENDERN").
// PREIS, bekannt vom Kalender: `overscroll-behavior-x: contain` verhindert, dass die Geste an den
// Tab-Scroller durchschlaegt — ueber dieser Karte laesst sich der Tab also nicht per Wisch
// wechseln. Ohne das wandert der Tab mit und die Kartenbewegung bricht ab.
// DIE HOEHE FOLGT DER GEZEIGTEN WOCHE (Leonard-Entscheidung „darf springen"): Der Scroller
// braucht eine feste Hoehe, weil `overflow-x: auto` die Y-Achse mit beschneidet. Waehrend der
// Geste gilt die GROESSERE der beiden sichtbaren Wochen (sonst wird die naechste angeschnitten),
// nach dem Einrasten die der gezeigten.
// Ein Tipp auf den Titel fuehrt zurueck zur laufenden Woche.
let _laufWochenNr = null;        // angezeigte Planwoche (1..N); null = die laufende
// Die zuletzt angezeigte Seite steht seit v475 am Scroller selbst (`sc._idx`): Dieselbe Mechanik
// treibt auch die Wochenkarte der Seite „Gym" (`renderGymWoche`).
const MONATE_KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

function _laufWochenMontag(d) {
  const m = new Date(d); m.setHours(0, 0, 0, 0);
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}
// „21.–27. Sep" bzw. ueber den Monatswechsel „28. Sep – 4. Okt".
function _laufWochenSpanne(mo) {
  const so = new Date(mo); so.setDate(so.getDate() + 6);
  return mo.getMonth() === so.getMonth()
    ? `${mo.getDate()}.–${so.getDate()}. ${MONATE_KURZ[so.getMonth()]}`
    : `${mo.getDate()}. ${MONATE_KURZ[mo.getMonth()]} – ${so.getDate()}. ${MONATE_KURZ[so.getMonth()]}`;
}
function _laufWochenTitel(abstand, nr) {
  if (abstand === 0) return 'Diese Woche';
  if (abstand === 1) return 'Nächste Woche';
  if (abstand === -1) return 'Letzte Woche';
  return 'Woche ' + nr;
}
// Eine Seite des Scrollers ist NUR die Liste der Laeufe dieser Woche. Die drei Summen darueber
// (gelaufene Kilometer, gelaufene Zeit, geplante Wochenkilometer) sind am 23.09.2026 entfallen
// (Leonard-Wunsch) — mit ihnen `_laufWochenWerte`, das danach keinen Aufrufer mehr hatte, und die
// Regeln `.lauf-woche` / `.lauf-kennz*`. Die Wochensumme steht weiter im Diagramm darunter.
function laufWochenSeite(mo, istAktuell, maxKm) {
  // v622 (Leonard-Wunsch): leere Woche ohne laufenden Laufplan → Hinweis wie beim Gym
  const liste = laufWochenListe(mo, istAktuell, maxKm);
  return `<div class="lauf-wochen-seite">
    ${liste || `<div class="lauf-wochenliste"><div class="lauf-wz-leer gym-woche-leer">${
      runPlanAktiv() ? 'Kein Lauf geplant' : 'Aktuell kein laufender Laufplan'}</div></div>`}
  </div>`;
}
// Kopf und Seitenanzeige auf die Seite `idx` setzen.
function _laufWochenAnzeige(sc, idx) {
  const ids = sc._ids || { titel: 'lauf-wochen-titel', datum: 'lauf-wochen-datum', zurueck: 'lauf-wochen-zurueck' };
  const titelEl = document.getElementById(ids.titel);
  const datumEl = document.getElementById(ids.datum);
  const mo = sc._montage[idx];
  if (!mo) return;
  const abstand = idx - sc._aktIdx;
  if (titelEl) titelEl.textContent = _laufWochenTitel(abstand, idx + 1);
  if (datumEl) datumEl.textContent = _laufWochenSpanne(mo);
  // Der Zurueck-Knopf steht nur da, wenn eine andere Woche im Bild ist.
  const zurueckEl = document.getElementById(ids.zurueck);
  if (zurueckEl) {
    const zeigen = abstand !== 0;
    if (zeigen && zurueckEl.hidden) { zurueckEl.hidden = false; zurueckEl.classList.remove('kommt'); void zurueckEl.offsetWidth; zurueckEl.classList.add('kommt'); }
    else if (!zeigen) { zurueckEl.hidden = true; zurueckEl.classList.remove('kommt'); }
  }
  sc.parentElement.querySelectorAll('.lauf-wochen-punkte > i').forEach((p, i) =>
    p.classList.toggle('an', i === idx));
  const marke = sc.parentElement.querySelector('.lauf-wochen-leiste > i');
  if (marke) marke.style.left = (idx / Math.max(1, sc._montage.length - 1) * 100) + '%';
  (sc._hervor || _laufKmHervorheben)(mo);   // die Saeule der gezeigten Woche im Diagramm darunter
}
// Nach einer Breitenaenderung Hoehen und Position nachziehen (Drehen, Querformat-Grid).
function _laufWochenBreitePruefen() {
  ['lauf-wochen-scroll', 'gym-wochen-scroll', 'lcal-wochen-scroll'].forEach(id => {
    const sc = document.getElementById(id);
    if (!sc || !sc._neuMessen) return;
    const w = sc.clientWidth;
    if (!w || w === sc._breite) return;   // nur die BREITE zaehlt — die Hoehe setzen wir selbst
    sc._breite = w;
    sc._neuMessen();
  });
}

// v533 (Leonard-Wunsch): Ein Tipp auf eine Saeule der Diagramme „Wochenkilometer"/„Wochenvolumen"
// (Seiten „Laufen"/„Gym") wischt die Karte „Diese Woche" darueber zu DIESER Woche. Gesucht wird
// ueber den MONTAG — der Scroller kann eine Seite mehr haben als das Diagramm Saeulen.
function _wocheAnfahren(id, mo) {
  const sc = document.getElementById(id);
  if (!sc || !sc.clientWidth || !sc._montage || !mo) return;
  const i = sc._montage.findIndex(m => m.getTime() === mo.getTime());
  if (i < 0) return;
  // v534 (Leonard-Wunsch): Titel, Datum und Saeule springen SOFORT auf die Zielwoche; die Wochen,
  // ueber die die Karte dabei wischt, werden nicht mehr angezeigt (lenkte ab). `_zielIdx` haelt
  // den Scroll-Handler davon ab, bis die Karte eingerastet ist oder der Finger uebernimmt.
  sc._zielIdx = i;
  sc._idx = i;
  _laufWochenAnzeige(sc, i);
  sc.scrollTo({ left: i * sc.clientWidth, behavior: _bewegungReduziert() ? 'auto' : 'smooth' });
}
// onClick-Handler fuer Chart.js: Index der getippten Saeule → Montag → Scroller.
function _saeuleWischt(scrollerId) {
  return (evt, els, chart) => {
    const ziel = chart.getElementsAtEventForMode(evt, 'index', { intersect: false }, false);
    if (!ziel.length || !chart._daten || !chart._daten[ziel[0].index]) return;
    _wocheAnfahren(scrollerId, chart._daten[ziel[0].index].mo);
  };
}

// Zurueck zur laufenden Woche — der Kartentitel ist dafuer ein Knopf.
function laufWocheZurueck(id) {
  const sc = document.getElementById(id || 'lauf-wochen-scroll');
  if (!sc || !sc.clientWidth) return;
  sc.scrollTo({ left: sc._aktIdx * sc.clientWidth, behavior: _bewegungReduziert() ? 'auto' : 'smooth' });
}
// Scroller einrichten: Hoehen messen, Startseite anfahren, Kopf mitfuehren.
// `kfg` (v475, fuer die Seite „Gym"): eigene Ids im Kopf (`ids`), eigene Hervorhebung im
// Diagramm (`hervor`) und eigener Merker fuer die eingerastete Woche (`nrSetzen`). Ohne Angabe
// gilt die Laufseite.
function _laufWochenWischEinrichten(sc, montage, aktIdx, startIdx, kfg) {
  kfg = kfg || {};
  sc._montage = montage;
  sc._aktIdx = aktIdx;
  sc._ids = kfg.ids || null;
  sc._hervor = kfg.hervor || null;
  const nrSetzen = kfg.nrSetzen || (n => { _laufWochenNr = n; });
  const seiten = [...sc.querySelectorAll(':scope > .lauf-wochen-seite')];
  let hoehen = seiten.map(s => s.offsetHeight);            // gemessen, solange die Hoehe noch `auto` ist
  const setzeHoehe = (a, b) => { sc.style.height = Math.max(hoehen[a] || 0, hoehen[b] || 0) + 'px'; };
  // Nach einer Breitenaenderung (Drehen) stimmen weder die Hoehen noch die Position: Der Browser
  // fuehrt `scrollLeft` in PIXELN, eine Seite ist danach aber anders breit — ohne das steht auf
  // einmal eine andere Woche da. Beides wird deshalb neu gesetzt; die SEITE bleibt dieselbe.
  const neuMessen = () => {
    sc.style.height = 'auto';
    hoehen = seiten.map(s => s.offsetHeight);
    const i = Math.max(0, Math.min(seiten.length - 1, sc._idx));
    setzeHoehe(i, i);
    if (sc.clientWidth) sc.scrollLeft = i * sc.clientWidth;
  };
  sc._neuMessen = neuMessen;
  sc._breite = sc.clientWidth;
  // ZWEI Ausloeser, weil keiner allein reicht: Der ResizeObserver merkt auch eine Aenderung, die
  // nicht am Fenster haengt (Seitenwechsel, Querformat-Grid); das `resize`-Ereignis greift, wo
  // der Observer nicht liefert. Beide gehen durch dieselbe Pruefung auf die BREITE.
  if (window.ResizeObserver) new ResizeObserver(() => _laufWochenBreitePruefen()).observe(sc);
  setzeHoehe(startIdx, startIdx);
  sc._idx = startIdx;
  _laufWochenAnzeige(sc, startIdx);
  if (sc.clientWidth) sc.scrollLeft = startIdx * sc.clientWidth;
  if (seiten.length < 2) return;
  let ticking = false, settle = null;
  sc.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const w = sc.clientWidth;
      if (!w) return;
      const x = sc.scrollLeft / w;
      const grenze = seiten.length - 1;
      const i0 = Math.max(0, Math.min(grenze, Math.floor(x)));
      const i1 = Math.max(0, Math.min(grenze, Math.ceil(x)));
      setzeHoehe(i0, i1);
      const idx = Math.max(0, Math.min(grenze, Math.round(x)));
      if (sc._zielIdx == null && idx !== sc._idx) { sc._idx = idx; _laufWochenAnzeige(sc, idx); }
      // Einrasten: ~90ms nach dem letzten Scroll-Tick, wie beim Tabwechsel.
      clearTimeout(settle);
      settle = setTimeout(() => {
        const j = Math.max(0, Math.min(grenze, Math.round(sc.scrollLeft / Math.max(1, sc.clientWidth))));
        // Fahrt zur Zielwoche (v534) beendet: ab jetzt folgt die Anzeige wieder dem Scrollen.
        if (sc._zielIdx != null) { sc._zielIdx = null; if (j !== sc._idx) { sc._idx = j; _laufWochenAnzeige(sc, j); } }
        nrSetzen(j + 1);
        setzeHoehe(j, j);
      }, 90);
    });
  }, { passive: true });
  // Wer waehrend der Fahrt selbst wischt, bekommt die gewohnte mitlaufende Anzeige zurueck.
  sc.addEventListener('pointerdown', () => { sc._zielIdx = null; }, { passive: true });
}

// ── AUSKLAPPBARES DIAGRAMM DER GEPLANTEN WOCHENKILOMETER (22.09.2026, Leonard-Wunsch) ──
// Steht als eigene Karte UNTER der Wochenkarte und ist im Aufbau dem Diagramm „Entwicklung"
// der Uebungen nachempfunden (`exChartHTML`): dieselbe Ueberschrift in Grossbuchstaben mit
// Ausklapp-Pfeil (`.ex-chart-block` / `.ex-chart-collapse` / `.ex-chart-wrap`), dieselbe Hoehe.
// SAEULEN statt einer Linie: Der Wert gehoert zu je einer Woche, nicht zu einem Zeitpunkt.
// Die laufende Woche steht kraeftig, die uebrigen gedaempft.
// Gezeigt wird die SUMME DER GEPLANTEN Kilometer je Planwoche — Einheiten ohne Kilometer
// (Intervalltraining) zaehlen mit 0.
// Zugeklappt ist der Ausgangszustand; der Zustand haelt, solange die App laeuft (wie der
// Gewicht/Wdh.-Umschalter der Uebungen, bewusst nicht gespeichert).
let _laufKmOffen = false;      // Karte „Diese Woche" — zugeklappt
let _laufKmChart = null;       // Instanz in der Wochenkarte
let _lpKmChart = null;         // Instanz in der Detailansicht (geplant)
let _lpIstChart = null;        // Instanz in der Detailansicht (gelaufen, v449)

// Je Planwoche: geplante Kilometer, tatsaechlich gelaufene und ob die Woche VORBEI ist.
// Eine abgeschlossene Woche zeigt im Diagramm das IST statt des Solls (Leonard-Wunsch
// 22.09.2026) — was einmal gelaufen ist, ist die interessantere Zahl; der Plan steht weiter
// im Tooltip.
// `nurPlan` (Laufplan-Detailansicht): Dort stehen IMMER die geplanten Kilometer, nie das Ist
// (Leonard-Wunsch) — die Ansicht dient dem Planen, nicht dem Nachschauen.
// Mittel der GELAUFENEN km ueber die abgeschlossenen Wochen (null ohne abgeschlossene Woche).
function _laufKmSchnitt(daten) {
  const vorbei = daten.filter(d => d.vorbei);
  return vorbei.length ? vorbei.reduce((s, d) => s + d.gelaufen, 0) / vorbei.length : null;
}
// Laufplan-Detailansicht (v448, Leonard-Wunsch): Dort zeigen die Saeulen nur den PLAN — der
// Durchschnitt ist deshalb das Mittel der GEPLANTEN km ueber die Wochen, die ueberhaupt km nennen.
function _kmSchnitt(daten, nurPlan) {
  if (!nurPlan) return _laufKmSchnitt(daten);
  const mit = daten.filter(d => d.geplant > 0);
  return mit.length ? mit.reduce((s, d) => s + d.geplant, 0) / mit.length : null;
}
function _kmSchnittText(schnitt) { return schnitt != null ? `Ø ${fmtKm(Math.round(schnitt * 10) / 10)}` : ''; }
function _laufKmDaten(plan, nurPlan) {
  const wochen = runPlanWochen(plan);
  const heuteMo = _laufWochenMontag(new Date()).getTime();
  const runs = DB.getRuns();
  const geplantTage = nurPlan ? {} : runGeplanteTage();
  return Array.from({ length: wochen }, (_, i) => {
    const mo = runEinheitDatum(plan, i + 1, 0);
    const von = mo.getTime(), bis = _wochenEndeMs(mo);
    let geplant = 0, gelaufen = 0, laeufe = 0;
    (plan.units || []).forEach(u => { if (Number(u.week) === i + 1 && (plan.runDays || []).includes(u.dayIdx)) geplant += Number(u.km) || 0; });
    runs.forEach(l => {
      const [y, m, d] = l.date.split('-').map(Number);
      const t = new Date(y, m - 1, d).getTime();
      if (t >= von && t <= bis) { gelaufen += Number(l.km) || 0; laeufe++; }
    });
    // v491 (Leonard-Wunsch): Die LAUFENDE Woche gilt schon als abgeschlossen (Saeule zeigt das
    // Ist), sobald ihr letzter Lauf erledigt ist — nicht erst am Montag danach. Erledigt heisst:
    // so viele Laeufe wie (nicht uebersprungene) Plantage, oder der letzte Plantag ist vorbei.
    let vorbei = von < heuteMo;
    if (!vorbei && von === heuteMo) {
      const heute = new Date(); heute.setHours(0, 0, 0, 0);
      const tage = Object.entries(geplantTage)
        .map(([k, g]) => { const [y, m, d] = k.split('-').map(Number); return { t: new Date(y, m - 1, d).getTime(), g }; })
        .filter(x => x.t >= von && x.t <= bis && !x.g.uebersprungen).map(x => x.t);
      if (tage.length) vorbei = laeufe >= tage.length || Math.max(...tage) < heute.getTime();
    }
    return { mo, geplant, gelaufen, vorbei: !nurPlan && vorbei };
  });
}

// DASSELBE DIAGRAMM AN ZWEI STELLEN (22.09.2026): in der Karte „Diese Woche" (zugeklappt, mit
// Ist-Werten und wandernder Hervorhebung) und in der LAUFPLAN-DETAILANSICHT unter dem Abschnitt
// „Einheiten" (aufgeklappt, immer nur die geplanten Kilometer). `welches` = 'lauf' | 'lp'.
// `klappbar: false` in der Detailansicht (22.09.2026, Leonard-Wunsch): Dort steht das Diagramm
// immer offen.
// `titelAussen: true` (23.09.2026, Leonard-Wunsch): In der Detailansicht steht „Wochenkilometer"
// als ABSCHNITTSTITEL ueber der Karte — genau wie „Laufplan-Daten", „Einheiten" und „Aktionen"
// daneben. Die Karte selbst bekommt deshalb GAR KEINE Ueberschrift, sonst stuende sie zweimal
// untereinander. In der Karte „Diese Woche" bleibt sie drin, dort ist sie der Ausklapp-Knopf.
const KM_DIAGRAMM = {
  lauf: { block: 'lauf-km-block', canvas: 'lauf-km-chart', nurPlan: false, klappbar: true,  titelAussen: false },
  lp:   { block: 'lp-km-block',   canvas: 'lp-km-chart',   nurPlan: true,  klappbar: false, titelAussen: true,  schnittId: 'lp-km-schnitt' },
  // v449 (17.10.2026, Leonard-Wunsch): ZWEITES Diagramm in der Detailansicht, darunter — die
  // GELAUFENEN km je Planwoche (kuenftige Wochen 0). Linie = Mittel der abgeschlossenen Wochen.
  lpIst: { block: 'lp-ist-block', canvas: 'lp-ist-chart',  nurPlan: false, nurIst: true, klappbar: false, titelAussen: true, schnittId: 'lp-ist-schnitt' },
};
// Die Detailansicht des Laufplans ist nicht einklappbar (`klappbar: false`) und immer offen.
function _kmOffen(welches) { return KM_DIAGRAMM[welches].klappbar ? _laufKmOffen : true; }

function laufKmDiagrammHTML(plan, welches) {
  welches = welches || 'lauf';
  const cfg = KM_DIAGRAMM[welches];
  if (!plan) return '';
  const daten = _laufKmDaten(plan, cfg.nurPlan);
  if (!daten.some(d => d.geplant > 0 || d.gelaufen > 0)) return '';   // nichts zu zeigen
  const offen = _kmOffen(welches);
  // Der DURCHSCHNITT steht seit v440 oben rechts im Kopf — nur aufgeklappt sichtbar (CSS).
  const schnitt = _kmSchnitt(daten, cfg.nurPlan);
  // v514 (Leonard-Wunsch): In der Karte „Diese Woche" KEINE Ueberschrift mehr — die ganze Karte
  // klappt das Diagramm (`wochenKarteTipp`). Es bleibt nur der Ø-Wert rechts darueber.
  const kopf = (cfg.titelAussen || schnitt == null) ? '' : `<div class="ex-item-body-label ex-chart-head">
        <span class="km-schnitt" onclick="toggleSchnittLinie(event)" role="button" title="Durchschnittslinie ein-/ausblenden">Ø ${fmtKm(Math.round(schnitt * 10) / 10)}</span>
      </div>`;
  return `<div class="ex-chart-block${offen ? '' : ' collapsed'}" id="${cfg.block}">
      ${kopf}
      <div class="ex-chart-body">
        <div class="ex-chart-wrap"><canvas id="${cfg.canvas}"></canvas></div>
      </div>
    </div>`;
}

function toggleKmDiagramm(welches) {
  welches = welches || 'lauf';
  const cfg = KM_DIAGRAMM[welches];
  if (!cfg.klappbar) return;
  const offen = !_kmOffen(welches);
  _laufKmOffen = offen;
  const block = document.getElementById(cfg.block);
  if (!block) return;
  // Erst beim Aufklappen zeichnen: Ein verstecktes Canvas hat keine Breite, Chart.js behielte
  // sonst die alten Masse (dieselbe Regel wie bei `toggleChartBlock`).
  _wochenDiagrammKlappen(block, offen, () => {
    const sc = document.getElementById('lauf-wochen-scroll');
    _zeichneLaufKmDiagramm(sc && sc._montage ? sc._montage[Math.max(0, sc._idx)] : null);
  });
}

// Farben der Saeulen. ZWEI Unterscheidungen zugleich:
//   TON  — abgeschlossene Wochen (sie zeigen das Ist) in einem dunkleren Gruen als die
//          geplanten (Leonard-Wunsch 22.09.2026).
//   KRAFT— die GEZEIGTE Woche voll, die uebrigen gedaempft. Die volle Farbe ist dieselbe, die
//          ein angetippter Balken traegt (`hoverBackgroundColor`).
function _laufKmPalette(aufGlas) {
  return aufGlas
    ? { vorbei: 'rgba(255,255,255,0.95)', vorbeiMatt: 'rgba(255,255,255,0.55)',
        plan:   'rgba(255,255,255,0.75)', planMatt:   'rgba(255,255,255,0.35)' }
    : { vorbei: '#22A05B', vorbeiMatt: 'rgba(34,160,91,0.55)',
        plan:   '#4ADE80', planMatt:   'rgba(74,222,128,0.55)' };
}
function _laufKmVoll(daten, p) { return daten.map(d => d.vorbei ? p.vorbei : p.plan); }
function _laufKmFarben(daten, hervorIdx, p) {
  // OHNE hervorgehobene Woche (Laufplan-Detailansicht) stehen ALLE Saeulen in voller Farbe —
  // durchgehend gedaempft saehe das Diagramm dort nur blass aus.
  if (hervorIdx < 0) return _laufKmVoll(daten, p);
  return daten.map((d, i) => i === hervorIdx ? (d.vorbei ? p.vorbei : p.plan)
                                             : (d.vorbei ? p.vorbeiMatt : p.planMatt));
}
// Beim Wischen wandert die Hervorhebung mit — gerechnet ueber den MONTAG der gezeigten Seite,
// nicht ueber den Seitenindex: Liegt heute ausserhalb des Plans, hat der Scroller eine Seite
// mehr als das Diagramm Saeulen.
function _laufKmHervorheben(mo) {
  const c = _laufKmChart;
  if (!c || !mo || !c._daten) return;
  const idx = c._daten.findIndex(d => d.mo.getTime() === mo.getTime());
  c.data.datasets[0].backgroundColor = _laufKmFarben(c._daten, idx, c._pal);
  c.update('none');
}

// Die Wochenkarte („Diese Woche") und die Detailansicht teilen sich den Kern.
function _zeichneLaufKmDiagramm(mo) {
  _laufKmChart = _zeichneKmDiagramm('lauf', runPlanAktiv(), mo, _laufKmChart);
}
function _zeichneLpKmDiagramm() {
  const p = DB.getRunPlans().find(x => x.id === editingRunPlanId);
  _lpKmChart = _zeichneKmDiagramm('lp', p, null, _lpKmChart);
  _lpIstChart = _zeichneKmDiagramm('lpIst', p, null, _lpIstChart);
}

// WERTE UEBER DEN SAEULEN (v484, Leonard-Wunsch) — Wochenkilometer und Wochenvolumen. Ohne
// Einheit, die steht an der Achse. Eine Saeule ohne Wert bekommt keine Zahl; ist eine Saeule
// schmaler als ihre Zahl (langer Plan), entfallen ALLE, sonst liefen sie ineinander.
// `layout.padding.top` im Diagramm laesst Platz fuer die Zahl ueber der hoechsten Saeule.
function _balkenWertePlugin(text, farbe) {
  return {
    id: 'balkenWerte',
    afterDatasetsDraw(chart) {
      const meta = chart.getDatasetMeta(0);
      const werte = chart.data.datasets[0].data;
      if (!meta || !meta.data.length) return;
      const ctx = chart.ctx;
      ctx.save();
      ctx.font = '11px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif');
      const breite = Math.min(...meta.data.map(b => b.width || 0));
      const texte = werte.map(v => (v > 0 ? text(v) : ''));
      if (texte.some(t => t && ctx.measureText(t).width > breite + 10)) { ctx.restore(); return; }
      ctx.fillStyle = farbe;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      meta.data.forEach((b, i) => { if (texte[i]) ctx.fillText(texte[i], b.x, b.y - 3); });
      ctx.restore();
    },
  };
}
// TOOLTIP PER ZWEITEM TIPP WEG (v486, Leonard-Wunsch) — Wochenkilometer und Wochenvolumen.
// Die Diagramme hoeren NUR auf `click` (`events: ['click']`): Auf dem iPhone kaeme sonst schon mit
// `touchstart` ein Tooltip, und der Klick danach naehme ihn gleich wieder weg. Steht ein Tooltip,
// verwirft `beforeEvent` einen Klick auf DIESELBE Saeule und blendet ihn aus; ein Tipp irgendwo
// ausserhalb des Diagramms tut dasselbe (ein Zuhoerer am Dokument fuer alle diese Diagramme).
const _tipDiagramme = new Set();
function _tipAus(chart) {
  chart.tooltip.setActiveElements([], { x: 0, y: 0 });
  chart.setActiveElements([]);
  chart.update('none');
}
const _tooltipZweiterTipp = {
  id: 'tooltipZweiterTipp',
  afterInit(chart) { _tipDiagramme.add(chart); },
  afterDestroy(chart) { _tipDiagramme.delete(chart); },
  // v487 (Leonard-Wunsch): Nur ein Tipp auf DIESELBE Saeule blendet aus; eine andere Saeule
  // zeigt gleich ihren eigenen Tooltip (der Klick laeuft dann normal weiter).
  beforeEvent(chart, args) {
    const offen = chart.tooltip.getActiveElements();
    if (args.event.type !== 'click' || !offen.length) return;
    const ziel = chart.getElementsAtEventForMode(args.event, 'index', { intersect: false }, false);
    if (ziel.length && ziel[0].index !== offen[0].index) return;
    _tipAus(chart);
    return false;
  },
};
document.addEventListener('pointerdown', e => {
  const imFenster = _tippImFenster(e);
  _tipDiagramme.forEach(c => {
    // v539: Ein Tipp in ein Fenster laesst die Diagramme im HINTERGRUND in Ruhe.
    if (imFenster && !c.canvas.closest('.overlay')) return;
    if (c.canvas !== e.target && c.tooltip && c.tooltip.getActiveElements().length) _tipAus(c);
  });
}, true);
// DURCHSCHNITTSLINIE PER TIPP (v490, Leonard-Wunsch): Ein Tipp auf den Ø-Wert oben rechts blendet
// die gestrichelte Linie in ALLEN Wochendiagrammen (Wochenkilometer und Wochenvolumen, Seiten und
// Detailansichten) ein bzw. aus. Ausgangszustand AUS, nicht gespeichert. Die Linie ist Datensatz 1;
// `stopPropagation`, weil der Wert im Kopf neben dem Ausklapp-Knopf steht.
var _schnittAn = false;
function toggleSchnittLinie(ev) {
  if (ev) ev.stopPropagation();
  _schnittAn = !_schnittAn;
  [_laufKmChart, _lpKmChart, _lpIstChart, _gymVolChart, _planVolChart].forEach(c => {
    if (!c || c.data.datasets.length < 2) return;
    c.setDatasetVisibility(1, _schnittAn);
    c.update('none');
  });
}
const _kmZahl = v => (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, '');

function _zeichneKmDiagramm(welches, plan, mo, alt) {
  if (alt) alt.destroy();
  const cfg = KM_DIAGRAMM[welches];
  const canvas = document.getElementById(cfg.canvas);
  if (!canvas || !plan || typeof Chart === 'undefined' || !_kmOffen(welches)) return null;
  const daten = _laufKmDaten(plan, cfg.nurPlan);
  // Weiss NUR dort, wo die Karte im Transparenz-Modus wirklich durchscheint. Die Detailansicht
  // des Laufplans steht auf `.mehr-card` und bleibt IMMER weiss — dort waeren weisse Saeulen
  // unsichtbar (siehe „Die Detailseite nimmt den Transparenz-Modus NICHT an").
  const aufGlas = glasAktiv() && !!canvas.closest('.screen:not(#screen-mehr, #screen-plan-detail, #screen-runplan-detail)')
                  && !!canvas.closest('.chart-card-v2, .card, .aex-v2, .ex-list, .plan-section-card, .hero-v2');
  // In der Laufplan-Detailansicht tragen die Saeulen die TABFARBE des Plan-Tabs (Amber,
  // 22.09.2026, Leonard-Wunsch) — dort geht es um den Plan, nicht um die Sportart. Gelesen wird
  // `--accent` vom Body, damit die Farbe an einer Stelle steht.
  const tabFarbe = (getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#2563EB');
  const pal = (cfg.nurPlan || cfg.nurIst)
    ? { vorbei: tabFarbe, vorbeiMatt: _withAlpha(tabFarbe, 0.55), plan: tabFarbe, planMatt: _withAlpha(tabFarbe, 0.55) }
    : _laufKmPalette(aufGlas);
  const schrift = aufGlas ? 'rgba(255,255,255,0.8)' : '#64748B';
  const raster  = aufGlas ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.06)';
  // Hervorgehoben wird die gezeigte Woche; in der Detailansicht gibt es keine — dort steht
  // `hervorIdx` auf -1 und alle Saeulen sind gleich.
  const zeigt = mo || ((cfg.nurPlan || cfg.nurIst) ? null : _laufWochenMontag(new Date()));
  const hervorIdx = zeigt ? daten.findIndex(d => d.mo.getTime() === zeigt.getTime()) : -1;
  // DURCHSCHNITTSLINIE DER GELAUFENEN KM (15.10.2026, v439, Leonard-Wunsch): Mittel ueber die
  // ABGESCHLOSSENEN Wochen (dieselben, deren Saeule das Ist zeigt), gestrichelt ueber die ganze
  // Breite, rechts beschriftet („Ø 24 km"). Nur auf der Seite „Laufen" — die Detailansicht des
  // Laufplans zeigt nur den Plan. Ohne abgeschlossene Woche keine Linie.
  const schnitt = _kmSchnitt(daten, cfg.nurPlan);
  // In der Detailansicht steht der Wert rechts neben dem Abschnittstitel — nachziehen, weil
  // `setRunUnit` nur das Diagramm neu zeichnet, nicht die Seite.
  if (cfg.schnittId) { const w = document.getElementById(cfg.schnittId); if (w) w.textContent = _kmSchnittText(schnitt); }
  // Dezent (v440, Leonard-Wunsch): duenner, halbtransparent, ohne Beschriftung am Strich — der
  // Wert steht oben rechts im Kopf des Diagramms (`laufKmDiagrammHTML`).
  const linienFarbe = aufGlas ? 'rgba(255,255,255,0.55)' : 'rgba(51,65,85,0.4)';
  const datensaetze = [];
  if (schnitt != null) datensaetze.push({
    type: 'line', data: daten.map(() => schnitt), borderColor: linienFarbe, borderWidth: 1.5,
    borderDash: [4, 4], pointRadius: 0, pointHoverRadius: 0, fill: false, order: 0, hidden: !_schnittAn,
  });
  const chart = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: daten.map((_, i) => 'W' + (i + 1)),
      // ABGESCHLOSSENE Wochen zeigen das IST, laufende und kuenftige das SOLL.
      datasets: [{
        data: daten.map(d => (cfg.nurIst || d.vorbei) ? d.gelaufen : d.geplant),
        backgroundColor: _laufKmFarben(daten, hervorIdx, pal),
        hoverBackgroundColor: _laufKmVoll(daten, pal),
        borderRadius: 4, borderWidth: 0, maxBarThickness: 34, order: 1,
      }, ...datensaetze],
    },
    plugins: [_balkenWertePlugin(v => String(Math.round(v)), schrift), _tooltipZweiterTipp],   // v488: ganze km
    options: {
      responsive: true, maintainAspectRatio: false, events: ['click'],
      onClick: welches === 'lauf' ? _saeuleWischt('lauf-wochen-scroll') : undefined,   // v533
      layout: { padding: { top: 16 } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        // Nur die Saeule erklaert sich im Tooltip; die Linie traegt ihre Beschriftung selbst.
        tooltip: { filter: (it) => it.datasetIndex === 0, callbacks: {
          title: (c) => 'Woche ' + (c[0].dataIndex + 1),
          // Im Tooltip stehen BEIDE Zahlen (Leonard-Wunsch): was geplant war und was gelaufen
          // wurde. „Gelaufen" bleibt weg, solange die Woche laeuft und noch nichts drin steht.
          label: (c) => cfg.nurIst ? 'Gelaufen: ' + fmtKm(daten[c.dataIndex].gelaufen)
                             : 'Geplant: ' + fmtKm(daten[c.dataIndex].geplant),
          afterLabel: (c) => {
            // In der Detailansicht geht es nur um den PLAN — dort bleibt das Ist auch im
            // Tooltip weg (Leonard-Wunsch).
            if (cfg.nurPlan || cfg.nurIst) return '';
            const d = daten[c.dataIndex];
            return (d.vorbei || d.gelaufen) ? 'Gelaufen: ' + fmtKm(d.gelaufen) : '';
          },
        } },
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: schrift, font: { size: 11 }, maxRotation: 0, autoSkipPadding: 8 } },
        y: { beginAtZero: true, grid: { color: raster }, ticks: { color: schrift, font: { size: 11 }, precision: 0, callback: (v) => v + ' km' } },
      },
    },
  });
  // Fuer das Nachfuehren beim Wischen am Diagramm merken.
  chart._daten = daten;
  chart._pal = pal;
  return chart;
}

// ── WOCHENKARTE DER SEITE „GYM" (v475, 23.10.2026, Leonard-Wahl „Variante A + B") ──
// Gegenstueck zur Karte „Diese Woche" der Seite „Laufen", mit derselben Mechanik: alle Wochen des
// laufenden GYMPLANS waagerecht wischbar (`_laufWochenWischEinrichten` mit eigenen Ids), Kopf mit
// Titel, Datum und Zurueck-Knopf, Seitenanzeige und darunter ein ausklappbares Diagramm
// „Wochenvolumen". Eine Zeile je geplantem oder trainiertem Gymtag:
//   - Quadrat mit dem Wochentag in den Zustaenden der Laufliste (gefuellt = trainiert,
//     Ring = offen, rot = verpasst); ein an einem anderen Tag absolvierter Plantag faellt weg,
//     die Einheit traegt „vorgezogen"/„nachgeholt".
//   - Name des Gymtags (PRs als Pille), rechts die Dauer (seit v478 ohne Saetze, Leonard-Wunsch).
//     Das Volumen steht NICHT als Zahl da
//     (Leonard-Entscheidung), es ist der Balken:
//   - Balken: HELL = Volumen der letzten Einheit desselben Gymtags davor, KRAEFTIG = Volumen
//     dieser Einheit. Bezug ist die groesste Zahl im ganzen Plan, wie beim Lauf.
let _gymWochenNr = null;        // eingerastete Planwoche (1..N); null = die laufende
// v489: „Wochenvolumen" klappt GEMEINSAM mit „Wochenkilometer" der Seite „Laufen" (Leonard-Wunsch) —
// beide lesen `_laufKmOffen`; ein Seitenwechsel zeichnet die andere Seite mit diesem Zustand neu.
let _gymVolChart = null;
let _gymWochenDaten = null;     // Wochen samt Volumen, fuer das Diagramm

// Volumen der letzten Einheit dieses Gymtags VOR `vorTs` (0 ohne).
function _gymVorVolumen(ws, planDayId, vorTs) {
  if (!planDayId) return 0;
  let best = null;
  ws.forEach(w => { if (w.planDayId === planDayId && w.startTs < vorTs && (!best || w.startTs > best.startTs)) best = w; });
  return best ? calcVolume(best) : 0;
}

// Zeilen einer Woche als Daten (Volumen erst danach in Balken umgerechnet — der Bezug haengt am
// ganzen Plan).
function _gymWochenZeilenDaten(mo, planIndex, ws, tageById) {
  const heuteMs = (() => { const h = new Date(); h.setHours(0, 0, 0, 0); return h.getTime(); })();
  const byDay = {};
  ws.forEach(w => { byDay[_dayKeyOf(w.startTs)] = true; });
  const versch = _calGymVerschiebungen(mo, planIndex, byDay, ws);
  const alleTage = Object.values(tageById);
  const zeilen = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(mo); d.setDate(mo.getDate() + i);
    const von = d.getTime(), tagKey = _dayKeyOf(von);
    const info = _calPlanInfo(d, planIndex);
    const einheiten = ws.map((w, wi) => ({ w, wi })).filter(x => _dayKeyOf(x.w.startTs) === tagKey)
      .sort((a, b) => a.w.startTs - b.w.startTs);
    einheiten.forEach(({ w, wi }) => {
      zeilen.push({ i, zustand: 'gelaufen', name: _einheitName(w, alleTage),
        hinweis: '',   // v476: kein „vorgezogen"/„nachgeholt" mehr (Leonard-Wunsch)
        rechts: w.duration ? fmtDur(w.duration) : '',   // v478: ohne Satzangabe (Leonard-Wunsch)
        soll: _gymVorVolumen(ws, w.planDayId, w.startTs), ist: calcVolume(w), tipp: `showHistDetail(${wi})` });
    });
    if (einheiten.length || !info.planned || versch.planNachIst[i] != null) continue;
    const tag = tageById[info.planDayId];
    const verpasst = von < heuteMs;
    zeilen.push({ i, zustand: verpasst ? 'verpasst' : 'offen', name: tag ? tag.name : (info.name || 'Gymtag'),
      hinweis: '', rechts: verpasst ? 'nicht trainiert' : '',
      soll: _gymVorVolumen(ws, info.planDayId, Math.min(von, Date.now())), ist: 0,
      // v526 (Leonard-Wunsch): Ein OFFENER Plantag oeffnet die Vorschau seiner Uebungen.
      tipp: !verpasst && tag ? `showGymtagVorschau('${tag.id}', ${von})` : '' });
  }
  return zeilen;
}

function _gymWochenZeileHTML(z, todayIdx) {
  const feld = `<span class="lauf-wz-feld${z.i === todayIdx ? ' heute' : ''}"><span class="lauf-wz-tag gym ${z.zustand}">${WOCHENTAGE_KURZ[z.i]}</span></span>`;
  // v520 (Leonard-Wunsch): KEIN Volumenbalken mehr unter der Zeile.
  const inhalt = `${feld}<div class="lauf-wz-rechts">
      <div class="lauf-wz-oben">
        <div class="lauf-wz-mitte"><div class="lauf-wz-soll">${escapeHtml(z.name)}${z.hinweis ? `<span class="lauf-wz-von">${z.hinweis}</span>` : ''}</div></div>
        ${z.rechts ? `<span class="lauf-wz-ist${z.zustand === 'verpasst' ? ' verpasst' : ''}">${z.rechts}</span>` : ''}
        ${z.tipp ? '<span class="cal-detail-chev">▾</span>' : ''}
      </div>
    </div>`;
  return _wzKnopf('lauf-wz', z.tipp, inhalt);
}

// Die Karte zeichnen. Ohne laufenden Gymplan steht nur die laufende Woche da (nicht wischbar).
function renderGymWoche(aktivLaeuft) {
  const el = document.getElementById('wo-gym-woche');
  if (!el) return;
  if (aktivLaeuft) { el.innerHTML = ''; return; }
  const plan = getActivePlan();
  const heuteMo = _laufWochenMontag(new Date());
  let montage = [heuteMo];
  if (plan && plan.startDate) {
    const erst = _laufWochenMontag(_calLokalTag(plan.startDate));
    const letzt = _laufWochenMontag(_calLokalTag(plan.endDate || plan.startDate));
    montage = [];
    for (let m = new Date(erst); m <= letzt; m.setDate(m.getDate() + 7)) montage.push(new Date(m));
    if (!montage.some(m => m.getTime() === heuteMo.getTime())) { montage.push(heuteMo); montage.sort((a, b) => a - b); }
  }
  const aktIdx = montage.findIndex(m => m.getTime() === heuteMo.getTime());
  const startIdx = Math.max(0, Math.min(montage.length - 1, (_gymWochenNr || aktIdx + 1) - 1));
  const planIndex = _calPlanIndex();
  const ws = DB.getWorkouts();
  const tageById = {};
  DB.getTrainingDays().forEach(t => { tageById[t.id] = t; });
  planIndex.forEach(p => (p.days || []).forEach(t => { if (t && !tageById[t.id]) tageById[t.id] = t; }));
  const wochen = montage.map(mo => ({ mo, zeilen: _gymWochenZeilenDaten(mo, planIndex, ws, tageById) }));
  const todayIdx = (new Date().getDay() + 6) % 7;
  const seitenHTML = wochen.map(w => {
    const ist = w.mo.getTime() === heuteMo.getTime();
    const zeilen = w.zeilen.map(z => _gymWochenZeileHTML(z, ist ? todayIdx : -1));
    return `<div class="lauf-wochen-seite">${zeilen.length
      ? `<div class="lauf-wochenliste">${zeilen.join('')}</div>`
      : `<div class="lauf-wochenliste"><div class="lauf-wz-leer gym-woche-leer">${
          !plan ? 'Aktuell kein laufender Gymplan'   // v622 (Leonard-Wunsch)
          : _calPlanInfo(w.mo, planIndex).rest ? 'Rest Week' : 'Kein Gym geplant'}</div></div>`}</div>`;
  }).join('');
  // Diagramm: Volumen je Woche; der Durchschnitt nur ueber ABGESCHLOSSENE Wochen.
  // v492 (Leonard-Wunsch, wie v491 beim Lauf): Die LAUFENDE Woche zaehlt schon als abgeschlossen,
  // sobald kein Plantag mehr offen ist (alle trainiert, verschoben abgedeckt oder verpasst).
  _gymWochenDaten = wochen.map(w => {
    const von = w.mo.getTime(), bis = _wochenEndeMs(w.mo);
    const vol = ws.filter(x => x.startTs >= von && x.startTs <= bis).reduce((a, x) => a + calcVolume(x), 0);
    const fertig = von === heuteMo.getTime() && w.zeilen.length > 0 && !w.zeilen.some(z => z.zustand === 'offen');
    return { mo: w.mo, vol, vorbei: von < heuteMo.getTime() || fertig, rest: _istRestWoche(plan, w.mo) };
  });
  const vorbei = _gymWochenDaten.filter(d => d.vorbei && !d.rest);   // v559: Rest Weeks nicht im Ø
  const schnitt = vorbei.length ? vorbei.reduce((a, d) => a + d.vol, 0) / vorbei.length : null;
  const mitDiagramm = montage.length > 1 && _gymWochenDaten.some(d => d.vol > 0);
  const anzeige = montage.length < 2 ? ''
    : montage.length <= 14
      ? `<div class="lauf-wochen-punkte gym" aria-hidden="true">${montage.map(() => '<i></i>').join('')}</div>`
      : '<div class="lauf-wochen-leiste gym" aria-hidden="true"><i></i></div>';
  const titelHTML = montage.length > 1
    ? `<button type="button" class="chart-card-v2-title lauf-wochen-titel" id="gym-wochen-titel"
               onclick="wochenTitelTipp(event, 'gym')">Diese Woche</button>`
    : '<span class="chart-card-v2-title" id="gym-wochen-titel">Diese Woche</span>';
  el.innerHTML = `<div class="chart-card-v2 lauf-wochen-karte gym-wochen-karte${mitDiagramm ? ' klappt' : ''}"
       onclick="wochenKarteTipp(event, 'gym')">
    <div class="chart-card-v2-head">
      ${titelHTML}
      <span class="lauf-wochen-datum" id="gym-wochen-datum"></span>
      <button type="button" class="info-btn cal-reset-btn lauf-wochen-zurueck" id="gym-wochen-zurueck"
              onclick="laufWocheZurueck('gym-wochen-scroll')" hidden
              aria-label="Zur aktuellen Woche" title="Zur aktuellen Woche">${CAL_RESET_SVG}</button>
    </div>
    <div class="lauf-wochen-scroll" id="gym-wochen-scroll">
      <span class="cal-sticky-anchor" aria-hidden="true"></span>
      ${seitenHTML}
    </div>
    ${_wochenAnzeigeHuelle(anzeige, mitDiagramm)}
    ${mitDiagramm ? `<div class="ex-chart-block${_laufKmOffen ? '' : ' collapsed'}" id="gym-vol-block">
      ${schnitt != null ? `<div class="ex-item-body-label ex-chart-head">
        <span class="km-schnitt" onclick="toggleSchnittLinie(event)" role="button" title="Durchschnittslinie ein-/ausblenden">Ø ${fmtVol(schnitt)}</span>
      </div>` : ''}
      <div class="ex-chart-body"><div class="ex-chart-wrap"><canvas id="gym-vol-chart"></canvas></div></div>
    </div>` : ''}
  </div>`;
  { const wk = el.querySelector('.lauf-wochen-karte');   // v570: Abschnitt
    if (wk) _alsAbschnitt(wk, wk.querySelector(':scope > .chart-card-v2-head')); }
  const sc = document.getElementById('gym-wochen-scroll');
  _laufWochenWischEinrichten(sc, montage, aktIdx, startIdx, {
    ids: { titel: 'gym-wochen-titel', datum: 'gym-wochen-datum', zurueck: 'gym-wochen-zurueck' },
    hervor: _gymVolHervorheben,
    nrSetzen: n => { _gymWochenNr = n; },
  });
  _zeichneGymVolDiagramm(montage[startIdx], schnitt);
}

// v514 (04.11.2026, Leonard-Wunsch): Ein Tipp auf die Karte „Diese Woche" (Seiten „Gym" und
// „Laufen") klappt das Wochendiagramm auf bzw. zu — standardmaessig zu. Tipps auf Bedienelemente
// in der Karte (Zeilen mit Pfeil, Titel, Zurueck-Knopf, Ø-Wert, Diagramm) behalten ihre eigene
// Wirkung und klappen nicht.
// v516 (Leonard-Wunsch): Auf- und Zuklappen mit derselben Bewegung wie „Heute" in der Uebersicht
// (`toggleOvWoche`): Hoehe samt Polster des Diagrammkoerpers ueber `_boxFahren` (200ms), Token
// `_klappNr`. Beim Aufklappen wird ZUERST gezeichnet (`zeichnen`, ein verstecktes Canvas hat
// keine Breite), dann gefahren; beim Zuklappen faellt `.collapsed` erst am Ende. Der Ø-Wert
// blendet mit — er liegt ausserhalb des gefahrenen Koerpers.
// v578 (Leonard-Wunsch): Die Wochenpunkte bzw. die Leiste darunter stehen nur in der
// AUFGEKLAPPTEN Karte. Sie sitzen in einer eigenen Huelle (`.wochen-anzeige`, direkt vor dem
// Diagrammblock), die mit derselben Bewegung faehrt. Karten ohne Diagramm zeigen sie nie.
function _wochenAnzeigeHuelle(anzeige, mitDiagramm) {
  if (!anzeige || !mitDiagramm) return '';
  return `<div class="wochen-anzeige${_laufKmOffen ? '' : ' zu'}">${anzeige}</div>`;
}
function _wochenAnzeigeKlappen(huelle, offen) {
  const nr = (huelle._klappNr || 0) + 1;
  huelle._klappNr = nr;
  const von = huelle.classList.contains('zu') ? 0 : huelle.getBoundingClientRect().height;
  huelle.getAnimations().forEach(a => a.cancel());
  huelle.classList.remove('zu');
  const voll = huelle.getBoundingClientRect().height;
  const fertig = () => {
    if (huelle._klappNr !== nr) return;
    huelle.style.overflow = '';
    huelle.classList.toggle('zu', !offen);
  };
  if (_bewegungReduziert() || !huelle.animate) { fertig(); return; }
  huelle.style.overflow = 'hidden';
  _boxFahren(huelle, von, offen ? voll : 0, fertig);
}
function _wochenDiagrammKlappen(block, offen, zeichnen) {
  const huelle = block.previousElementSibling;
  if (huelle && huelle.classList.contains('wochen-anzeige')) _wochenAnzeigeKlappen(huelle, offen);
  const body = block.querySelector('.ex-chart-body');
  const schnitt = block.querySelector('.km-schnitt');
  const nr = (block._klappNr || 0) + 1;
  block._klappNr = nr;
  const von = block.classList.contains('collapsed') ? 0 : body.getBoundingClientRect().height;
  body.getAnimations().forEach(a => a.cancel());
  if (schnitt) schnitt.getAnimations().forEach(a => a.cancel());
  block.classList.remove('collapsed');
  if (offen) zeichnen();
  const voll = body.getBoundingClientRect().height;
  const fertig = () => {
    if (block._klappNr !== nr) return;
    body.style.overflow = '';
    block.classList.toggle('collapsed', !offen);
  };
  if (_bewegungReduziert() || !body.animate) { fertig(); return; }
  body.style.overflow = 'hidden';
  _boxFahren(body, von, offen ? voll : 0, fertig);
  if (schnitt) schnitt.animate([{ opacity: offen ? 0 : 1 }, { opacity: offen ? 1 : 0 }],
    { duration: KLAPP_MS, easing: 'ease', fill: 'forwards' }).onfinish = function () { this.cancel(); };
}

function wochenKarteTipp(e, sport) {
  if (e.target.closest('button, [role="button"], a, canvas')) return;
  if (!e.currentTarget.classList.contains('klappt')) return;   // Karte ohne Diagramm
  if (sport === 'gym') toggleGymVolDiagramm(); else toggleKmDiagramm('lauf');
}

// v515 (Leonard-Wunsch): Auch der TITEL „Diese Woche" klappt das Diagramm. Hat die Karte keines,
// fuehrt er wie bisher zur laufenden Woche zurueck (dafuer gibt es sonst den Kreispfeil-Knopf).
function wochenTitelTipp(e, sport) {
  e.stopPropagation();
  // v570: Der Titel steht im Abschnittskopf UEBER der Karte — die Karte ist seine Nachbarin.
  const sek = e.currentTarget.closest('.mehr-section');
  const karte = e.currentTarget.closest('.lauf-wochen-karte') || (sek && sek.querySelector('.lauf-wochen-karte'));
  if (karte && karte.classList.contains('klappt')) {
    if (sport === 'gym') toggleGymVolDiagramm(); else toggleKmDiagramm('lauf');
  } else laufWocheZurueck(sport === 'gym' ? 'gym-wochen-scroll' : 'lauf-wochen-scroll');
}

function toggleGymVolDiagramm() {
  _laufKmOffen = !_laufKmOffen;
  const block = document.getElementById('gym-vol-block');
  if (!block) return;
  _wochenDiagrammKlappen(block, _laufKmOffen, () => {
    const sc = document.getElementById('gym-wochen-scroll');
    const d = _gymWochenDaten || [];
    const vorbei = d.filter(x => x.vorbei && !x.rest);
    _zeichneGymVolDiagramm(sc && sc._montage ? sc._montage[Math.max(0, sc._idx)] : null,
      vorbei.length ? vorbei.reduce((a, x) => a + x.vol, 0) / vorbei.length : null);
  });
}
// Farben: gezeigte Woche voll, die uebrigen gedaempft — wie beim Lauf, im Gym-Gruen.
function _gymVolFarben(daten, hervorIdx, aufGlas) {
  const voll = aufGlas ? 'rgba(255,255,255,0.92)' : '#0F766E';
  const matt = aufGlas ? 'rgba(255,255,255,0.45)' : 'rgba(15,118,110,0.45)';
  return daten.map((_, i) => i === hervorIdx ? voll : matt);
}
function _gymVolHervorheben(mo) {
  const c = _gymVolChart;
  if (!c || !mo || !c._daten) return;
  const idx = c._daten.findIndex(d => d.mo.getTime() === mo.getTime());
  c.data.datasets[0].backgroundColor = _gymVolFarben(c._daten, idx, c._glas);
  c.update('none');
}
function _zeichneGymVolDiagramm(mo, schnitt) {
  if (_gymVolChart) { _gymVolChart.destroy(); _gymVolChart = null; }
  const canvas = document.getElementById('gym-vol-chart');
  const daten = _gymWochenDaten;
  if (!canvas || !daten || !_laufKmOffen) return;
  const aufGlas = glasAktiv() && !!canvas.closest('.screen:not(#screen-mehr, #screen-plan-detail, #screen-runplan-detail)');
  const hervorIdx = mo ? daten.findIndex(d => d.mo.getTime() === mo.getTime()) : -1;
  _gymVolChart = _gymVolChartBauen(canvas, daten, _gymVolFarben(daten, hervorIdx, aufGlas),
    aufGlas ? 'rgba(255,255,255,0.92)' : '#0F766E', schnitt, aufGlas, _saeuleWischt('gym-wochen-scroll'));
  if (_gymVolChart) { _gymVolChart._daten = daten; _gymVolChart._glas = aufGlas; }
}
// Gemeinsamer Kern (v476): Seite „Gym" und Detailansicht des Gymplans.
function _gymVolChartBauen(canvas, daten, farben, vollFarbe, schnitt, aufGlas, beimTipp) {
  if (typeof Chart === 'undefined') return null;
  const schrift = aufGlas ? 'rgba(255,255,255,0.8)' : '#64748B';
  const raster  = aufGlas ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.06)';
  const inTonnen = Math.max(...daten.map(d => d.vol)) >= 1000;
  const sets = [{
    data: daten.map(d => d.vol), backgroundColor: farben,
    hoverBackgroundColor: vollFarbe,
    borderRadius: 4, borderWidth: 0, maxBarThickness: 34, order: 1,
  }];
  if (schnitt != null) sets.push({
    type: 'line', data: daten.map(() => schnitt), borderColor: aufGlas ? 'rgba(255,255,255,0.55)' : 'rgba(51,65,85,0.4)',
    borderWidth: 1.5, borderDash: [4, 4], pointRadius: 0, pointHoverRadius: 0, fill: false, order: 0, hidden: !_schnittAn,
  });
  return new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: { labels: daten.map((_, i) => 'W' + (i + 1)), datasets: sets },
    plugins: [_balkenWertePlugin(v => inTonnen ? _kmZahl(v / 1000) : String(Math.round(v)), schrift), _tooltipZweiterTipp],
    options: {
      responsive: true, maintainAspectRatio: false, events: ['click'], onClick: beimTipp,
      layout: { padding: { top: 16 } },
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { filter: it => it.datasetIndex === 0, callbacks: {
        title: c => 'Woche ' + (c[0].dataIndex + 1),
        label: c => 'Volumen: ' + fmtVol(daten[c.dataIndex].vol),
      } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: schrift, font: { size: 11 }, maxRotation: 0, autoSkipPadding: 8 } },
        y: { beginAtZero: true, grid: { color: raster }, ticks: { color: schrift, font: { size: 11 }, callback: v => volAchsenWert(v, inTonnen) } },
      },
    },
  });
}

// ── WOCHENVOLUMEN IN DER DETAILANSICHT EINES GYMPLANS (v476, Leonard-Wunsch) ──
// Eigener Abschnitt zwischen „Gymplandaten" und „Wochenplan" — dieselbe Stelle wie
// „Wochenkilometer" im Laufplan-Detail. Saeulen = trainiertes Volumen je Planwoche (kuenftige 0),
// alle in der Tabfarbe, keine Hervorhebung; Ø ueber die ABGESCHLOSSENEN Wochen rechts neben dem
// Titel. Ohne trainiertes Volumen im Plan entfaellt der Abschnitt.
let _planVolChart = null;
function _gymVolDaten(plan) {
  if (!plan || !plan.startDate) return [];
  const heuteMo = _laufWochenMontag(new Date()).getTime();
  const erst = _laufWochenMontag(_calLokalTag(plan.startDate));
  const letzt = _laufWochenMontag(_calLokalTag(plan.endDate || plan.startDate));
  const ws = DB.getWorkouts();
  const out = [];
  for (let m = new Date(erst); m <= letzt; m.setDate(m.getDate() + 7)) {
    const von = m.getTime(), bis = _wochenEndeMs(m);
    const vol = ws.filter(x => x.startTs >= von && x.startTs <= bis).reduce((a, x) => a + calcVolume(x), 0);
    // v493 (Leonard-Wunsch): wie auf der Seite „Gym" (v492) — die laufende Woche zaehlt schon,
    // sobald in ihrer Wochenliste kein Plantag mehr offen ist.
    let vorbei = von < heuteMo;
    if (von === heuteMo) {
      const tageById = {};
      DB.getTrainingDays().forEach(t => { tageById[t.id] = t; });
      const zeilen = _gymWochenZeilenDaten(new Date(m), _calPlanIndex(), ws, tageById);
      vorbei = zeilen.length > 0 && !zeilen.some(z => z.zustand === 'offen');
    }
    out.push({ mo: new Date(m), vol, vorbei, rest: _istRestWoche(plan, m) });
  }
  return out;
}
function renderPlanVolumen(plan) {
  const sek = document.getElementById('plan-vol-section');
  if (!sek) return;
  if (_planVolChart) { _planVolChart.destroy(); _planVolChart = null; }
  const daten = _gymVolDaten(plan);
  sek.hidden = !daten.some(d => d.vol > 0);
  if (sek.hidden) return;
  const vorbei = daten.filter(d => d.vorbei && !d.rest);
  const schnitt = vorbei.length ? vorbei.reduce((a, d) => a + d.vol, 0) / vorbei.length : null;
  document.getElementById('plan-vol-schnitt').textContent = schnitt != null ? 'Ø ' + fmtVol(schnitt) : '';
  const farbe = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#2563EB';
  _planVolChart = _gymVolChartBauen(document.getElementById('plan-vol-chart'), daten,
    daten.map(() => farbe), farbe, schnitt, false);
}

// ── Seite 1: Überblick über die gelaufenen Einheiten ───────────────
function renderLaufKalenderSeite() {
  const el = document.getElementById('wo-view-laufen');
  if (!el) return;
  // Die Wochenplan-Karte ist entfallen (v448, Leonard-Wunsch) — die Herocard zeigt heute.
  // Herocard direkt unter dem Wochenplan — dieselbe Stelle wie im Gymteil
  // (Leonard-Wunsch 06.09.2026).
  // Schon gelaufen → grauer Knopf (27.09.2026, Leonard-Wunsch) — hier fuer den GEWAEHLTEN Tag.
  // Anders als der Gymknopf auf der Nachbarseite, der gruen bleibt (Regel vom 12.09.2026).
  const hero = `<div id="wo-lauf-hero">${buildHeuteHero(null, null,
    { sport: 'lauf', erledigtGrau: true, inhaltKnopf: true })}</div>`;   // v473: Knopf wie in der Uebersicht
  // Die Wochenkarte: eine Seite je Woche des laufenden Laufplans, waagerecht wischbar.
  const plan = runPlanAktiv();
  const heuteMo = _laufWochenMontag(new Date());
  let montage = [heuteMo], aktIdx = 0;
  if (plan) {
    const wochen = runPlanWochen(plan);
    montage = [];
    for (let w = 1; w <= wochen; w++) montage.push(runEinheitDatum(plan, w, 0));
    aktIdx = montage.findIndex(m => m.getTime() === heuteMo.getTime());
    // Liegt heute ausserhalb des Plans (kann bei einem offen endenden Plan vorkommen), kommt die
    // laufende Woche als eigene Seite ans Ende — sonst gaebe es keine Seite fuer „Diese Woche".
    if (aktIdx < 0) { montage.push(heuteMo); montage.sort((a, b) => a - b); aktIdx = montage.findIndex(m => m.getTime() === heuteMo.getTime()); }
  }
  const startIdx = Math.max(0, Math.min(montage.length - 1, (_laufWochenNr || aktIdx + 1) - 1));
  const bezugKm = _laufBezugKm();
  const seitenHTML = montage.map(m => laufWochenSeite(m, m.getTime() === heuteMo.getTime(), bezugKm)).join('');
  // Viele Wochen ergaeben zu viele Punkte (auf 375px passen rund 14) — dann zeigt ein schmaler
  // Strich mit Marke, wo man steht.
  const anzeige = montage.length < 2 ? ''
    : montage.length <= 14
      ? `<div class="lauf-wochen-punkte" aria-hidden="true">${montage.map(() => '<i></i>').join('')}</div>`
      : '<div class="lauf-wochen-leiste" aria-hidden="true"><i></i></div>';
  const titelHTML = montage.length > 1
    ? `<button type="button" class="chart-card-v2-title lauf-wochen-titel" id="lauf-wochen-titel"
               onclick="wochenTitelTipp(event, 'lauf')">Diese Woche</button>`
    : '<span class="chart-card-v2-title" id="lauf-wochen-titel">Diese Woche</span>';
  // Zurueck-Knopf LINKS NEBEN DEM DATUM (22.09.2026, Leonard-Wunsch): Er erscheint erst, sobald
  // eine andere als die laufende Woche im Bild ist. Dieselbe runde Form mit Kreispfeil wie im
  // Kopf des Uebersichts-Kalenders (`.cal-reset-btn`) — die App kennt damit nur EIN Zeichen fuer
  // „zurueck zur aktuellen Ansicht".
  const kmHTML = laufKmDiagrammHTML(plan);
  const woche = `<div class="chart-card-v2 lauf-wochen-karte${kmHTML ? ' klappt' : ''}"
       onclick="wochenKarteTipp(event, 'lauf')">
    <div class="chart-card-v2-head">
      ${titelHTML}
      <span class="lauf-wochen-datum" id="lauf-wochen-datum"></span>
      <button type="button" class="info-btn cal-reset-btn lauf-wochen-zurueck" id="lauf-wochen-zurueck"
              onclick="laufWocheZurueck()" hidden
              aria-label="Zur aktuellen Woche" title="Zur aktuellen Woche">${CAL_RESET_SVG}</button>
    </div>
    <div class="lauf-wochen-scroll" id="lauf-wochen-scroll">
      <span class="cal-sticky-anchor" aria-hidden="true"></span>
      ${seitenHTML}
    </div>
    ${_wochenAnzeigeHuelle(anzeige, !!kmHTML)}
    ${kmHTML}
  </div>`;

  // Die Tageskarte des gewaehlten Tags ist am 21.09.2026 entfallen (Leonard-Wunsch) — die
  // Laeufe der ganzen Woche stehen jetzt in „Diese Woche" (`laufWochenListe`).
  el.innerHTML = hero + woche;
  // v570: beide Karten als Abschnitte (Titel ueber der Karte)
  { const h = el.querySelector('#wo-lauf-hero .hero-v2');
    if (h) _alsAbschnitt(h, h.querySelector('.hero-heute-titel'));
    const wk = el.querySelector(':scope > .lauf-wochen-karte');
    if (wk) _alsAbschnitt(wk, wk.querySelector(':scope > .chart-card-v2-head')); }
  _knopfSchriftAnpassen(document.getElementById('wo-lauf-hero'));
  _laufWochenWischEinrichten(document.getElementById('lauf-wochen-scroll'), montage, aktIdx, startIdx);
  _zeichneLaufKmDiagramm(montage[startIdx]);
}

// Verbindung zur Tabelle „Workout Data". Steht seit dem 04.09.2026 in den EINSTELLUNGEN
// (oberhalb des Papierkorbs), nicht mehr im Trainings-Tab — es ist eine Einrichtungssache,
// keine Trainingsinformation (Leonard-Wunsch).
function renderRunSourceCard() {
  const el = document.getElementById('run-source-card');
  if (!el) return;
  const n = DB.getRuns().length, stand = DB.getRunsStand();
  el.innerHTML = _mehrDatenZeile('run-btn', 'Laufdaten',
    `${n} ${n === 1 ? 'Lauf' : 'Läufe'}`, stand ? `gelesen ${_standText(stand)}` : 'noch nie gelesen',
    runFehler ? { ok: false, text: runFehler } : _laufGeklappt ? { ok: true } : null, runLaden, 'runLaeufeLaden({interactive:true})');
  _fortZeichnen('run');
}

// ── Seite 2: Laufplanverwaltung ────────────────────────────────────
let runplansArchiveExpanded = false;  // Ausklappzustand der Archiv-Sektion
function toggleRunplansArchive() {
  runplansArchiveExpanded = !runplansArchiveExpanded;
  _archivKlappen('runplans-list', runplansArchiveExpanded, renderLaufVerwaltung);
}

// Aufbau eins zu eins wie `renderPlans()` fuer den Gymplan (04.09.2026, Leonard-Wunsch):
// Jeder Plan ist dieselbe Karte; nur der LAUFENDE zeigt Fortschritt und Haken, die uebrigen
// Statuschip und Laufzeit. Das Archiv haengt hinter demselben Ausklapp-Knopf.
function renderLaufVerwaltung() {
  const el = document.getElementById('runplans-list');
  if (!el) return;
  autoArchivBeendetePlaene();
  const plaene = DB.getRunPlans();
  const offen = plaene.filter(p => !p.archived).sort((a, b) => (a.startDate || 0) - (b.startDate || 0));
  const archiv = plaene.filter(p => p.archived).sort((a, b) => (b.startDate || 0) - (a.startDate || 0));
  syncPlansArchivBtn();

  if (!plaene.length) {
    el.innerHTML = _keinPlanTitel('Aktuell kein laufender Laufplan') + `<div class="plan-day-empty" style="margin:24px 14px">Noch kein Laufplan — tippe auf das + oben rechts, um deinen ersten Plan anzulegen.</div>`;
    return;
  }
  // Ohne Heute-Feld, genau wie die Gymplan-Liste nebenan (Leonard-Wunsch 12.09.2026).
  const zeile = (p) => buildRunPlanCard(`openRunPlanDetail('${p.id}')`, p, { hideToday: true, nurPlan: true });

  let html = _aktuellerPlanAbschnitt('Aktueller Laufplan', offen, zeile, 'Aktuell kein laufender Laufplan');
  if (archiv.length) {
    if (runplansArchiveExpanded) html += `<div class="archiv-inhalt">${
      _archivTitel('Archivierte Laufpläne')}${archiv.map(zeile).join('')}</div>`;
  }
  el.innerHTML = html;
}

// Datumsfeld: sichtbar ist ein gewoehnlicher Kasten, das native `<input type="date">` liegt
// unsichtbar darueber. Grund: Die Masse eines nativen Datumsfeldes legt der BROWSER fest —
// auf iOS anders als in Chrome. Dadurch sprengte „Ende" die Spalte und „Wettkampf" lief
// ueber den Kartenrand hinaus (Leonard-Meldung 04.09.2026). So bestimmt allein das CSS die
// Breite, das Antippen oeffnet unveraendert den nativen Datumswaehler. Dasselbe Muster wie
// beim Wochenplan im Plan-Detail (`.wpe-select`).
function lpDatumFeld(ts, onChange, id) {
  // ACHTUNG Zeitzone: `setRunPlan` speichert LOKALE Mitternacht (`… + 'T00:00:00'`).
  // Mit `toISOString()` gelesen ist das in Mitteleuropa 22:00 des VORTAGS — das Feld zeigte
  // dadurch einen Tag zu frueh an, und jedes erneute Speichern schob das Datum ein weiteres
  // Mal zurueck (gefunden 04.09.2026). Beide Darstellungen kommen deshalb aus den LOKALEN
  // Datumsteilen. Die Trainingsplaene sind nicht betroffen: `_dateToMs` rechnet
  // beide in UTC und bleiben damit unter sich stimmig.
  const p2 = (n) => String(n).padStart(2, '0');
  const d = ts ? new Date(ts) : null;
  const iso = d ? `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}` : '';
  const txt = d ? `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}` : '–';
  return `<div class="lp-datum${ts ? '' : ' leer'}"><span class="lp-datum-txt">${txt}</span>
    <input type="date" class="lp-datum-inp"${id ? ` id="${id}"` : ''} value="${iso}" onchange="${onChange}"></div>`;
}

// ── Laufplan-Detail: eigene Seite, kein Aufklappen mehr ────────────
// Aufbau und Bedienung sind dem Gymplan-Detail nachempfunden (04.09.2026,
// Leonard-Wunsch): Vollbild-Overlay, Zurueck-Knopf oben links, Abschnitte auf `.mehr-card`.
// Dass die Abschnitte auf `.mehr-card` stehen statt auf `.chart-card-v2` ist KEIN Zufall —
// `.mehr-card` fehlt in der Glas-Liste und bleibt deshalb auch im Transparenz-Modus weiss,
// genau wie das Gymplan-Detail.
let editingRunPlanId = null;

function openRunPlanDetail(id) { editingRunPlanId = id; _kalIst.lcal = false; _entwurfBeginnen('lauf', id); showScreen('runplan-detail'); }
function closeRunPlanDetail() {
  _entwurfVerlassen(() => { editingRunPlanId = null; showScreen('plans'); });
}

function renderRunPlanDetail() {
  const p = DB.getRunPlans().find(x => x.id === editingRunPlanId);
  if (!p) { showScreen('plans'); return; }
  const wochen = runPlanWochen(p);
  // v518 (Leonard-Wunsch): keine Zeile mit Zeitraum/Wochen mehr unter dem Titel.
  document.getElementById('runplan-detail-title').textContent = p.name || 'Laufplan';

  const tageWahl = WOCHENTAGE_KURZ.map((n, i) =>
    `<button type="button" class="lp-tagwahl${(p.runDays || []).includes(i) ? ' an' : ''}" onclick="toggleRunDay('${p.id}',${i})">${n}</button>`).join('');

  document.getElementById('runplan-detail-body').innerHTML = `
    <div class="mehr-section">
      <div class="mehr-section-title">Laufplandaten</div>
      <div class="mehr-card plan-form-card">
        <div class="program-form-row"><label>Name</label>
          <input type="text" value="${escapeHtml(p.name || '')}" onchange="setRunPlan('${p.id}','name',this.value)"></div>
        <div class="program-form-row lp-datenzeile sp4">
          <div><label>Start</label>
            ${lpDatumFeld(p.startDate, `setRunPlan('${p.id}','startDate',this.value)`)}</div>
          <div><label>Ende</label>
            ${lpDatumFeld(p.endDate, `setRunPlan('${p.id}','endDate',this.value)`)}</div>
          <div class="lp-wochen"><label>Wochen</label>
            <div class="lp-wochen-v">${p.startDate && p.endDate ? wochen : '–'}</div></div>
          <div><label>Wettkampf</label>
            ${lpDatumFeld(p.raceDate, `setRunPlan('${p.id}','raceDate',this.value)`)}</div>
        </div>
        <div class="program-form-row"><label>Notizen</label>
          <textarea class="program-form-textarea" rows="2" placeholder="z. B. Ziel, Streckenprofil"
                    onchange="setRunPlan('${p.id}','notes',this.value)">${escapeHtml(p.notes || '')}</textarea></div>
        <div class="program-form-row"><label>Lauftage</label><div class="lp-tagwahl-reihe">${tageWahl}</div></div>
        ${wochen && p.startDate && p.endDate ? `<div class="program-form-row" id="lp-restwochen">${_lpRestWochenHTML(p)}</div>` : ''}
      </div>
    </div>

    <div class="mehr-section">
      <div class="mehr-section-kopf">
        <div class="mehr-section-title" id="lcal-titel">Laufkalender</div>
        <span class="mehr-section-title lp-km-schnitt" id="lcal-stats"></span>
      </div>
      <div class="chart-card-v2 pd-kal-karte" id="lp-cal-card"></div>
    </div>

    ${laufKmDiagrammHTML(p, 'lp') ? `<div class="mehr-section">
      <div class="mehr-section-kopf">
        <div class="mehr-section-title">Geplante Wochenkilometer</div>
        <span class="mehr-section-title lp-km-schnitt" id="lp-km-schnitt" onclick="toggleSchnittLinie(event)" role="button" title="Durchschnittslinie ein-/ausblenden">${_kmSchnittText(_kmSchnitt(_laufKmDaten(p, true), true))}</span>
      </div>
      <div class="mehr-card lp-km-karte">${laufKmDiagrammHTML(p, 'lp')}</div>
    </div>
    <div class="mehr-section">
      <div class="mehr-section-kopf">
        <div class="mehr-section-title">Gelaufene Wochenkilometer</div>
        <span class="mehr-section-title lp-km-schnitt" id="lp-ist-schnitt" onclick="toggleSchnittLinie(event)" role="button" title="Durchschnittslinie ein-/ausblenden">${_kmSchnittText(_kmSchnitt(_laufKmDaten(p, false), false))}</span>
      </div>
      <div class="mehr-card lp-km-karte">${laufKmDiagrammHTML(p, 'lpIst')}</div>
    </div>` : ''}`;
  renderTrainingCalendar('lcal', 'lp-cal-card');   // v565: Laufkalender des Plans
  _archivKnopfSetzen('runplan-archiv-knopf', p.archived);   // v569
  _zeichneLpKmDiagramm();
}

// Nach einer Aenderung muss der SICHTBARE Bildschirm neu gezeichnet werden — seit dem
// Umbau auf eine eigene Detailseite ist das mal die Liste, mal die Detailseite.
function _laufNeuZeichnen() {
  if (currentScreen === 'runplan-detail') renderRunPlanDetail();
  else renderLaufVerwaltung();
  if (currentScreen === 'overview') renderOverview();
}

function _runPlanAendern(id, fn) {
  const ps = DB.getRunPlans();
  const p = ps.find(x => x.id === id);
  if (!p) return;
  fn(p);
  DB.saveRunPlans(ps);
}

function setRunPlan(id, feld, wert) {
  // Notizen sichern sich still: Ein Neuaufbau naehme dem Feld den Fokus mitten im Tippen.
  const stillSpeichern = feld === 'notes';
  _runPlanAendern(id, p => {
    if (feld === 'startDate' || feld === 'endDate' || feld === 'raceDate') p[feld] = wert ? new Date(wert + 'T00:00:00').getTime() : null;
    else if (feld === 'archived') p.archived = (wert === true || wert === 'true');
    else p[feld] = wert;
  });
  if (!stillSpeichern) _laufNeuZeichnen();
  else if (currentScreen === 'overview') renderOverview();
}

function toggleRunDay(id, di) {
  _runPlanAendern(id, p => {
    p.runDays = p.runDays || [];
    const i = p.runDays.indexOf(di);
    if (i >= 0) p.runDays.splice(i, 1); else { p.runDays.push(di); p.runDays.sort((a, b) => a - b); }
  });
  _laufNeuZeichnen();
}

// Einheiten sichern sich beim Verlassen des Feldes und OHNE Neuaufbau — sonst verliert man
// beim Weitertippen den Fokus und halb getippte Werte. Die Zone (`setRunZone`, `HERZZONEN`-Auswahl)
// ist mit v469 aus der Detailansicht entfallen.
// Laengster geplanter Lauf (km) dieses Plans — Bezug der Balken.
function _lpMaxKm(p) {
  return Math.max(0, ...(p.units || []).filter(u => (p.runDays || []).includes(u.dayIdx)).map(u => Number(u.km) || 0));
}
function _lpBalken(km, maxKm) {
  const k = Number(km) || 0;
  if (!k || !maxKm) return '';
  return `<div class="lp-balken"><i style="width:${Math.max(3, Math.min(100, k / maxKm * 100)).toFixed(1)}%"></i></div>`;
}
// „19.–25. Okt · 29 km" — Zeitraum der Planwoche und ihre geplanten Kilometer.
function _lpWochenInfo(p, w) {
  const km = (p.units || []).filter(u => u.week === w && (p.runDays || []).includes(u.dayIdx))
    .reduce((a, u) => a + (Number(u.km) || 0), 0);
  return _laufWochenSpanne(runEinheitDatum(p, w, 0)) + (km ? ` · ${fmtKm(km)}` : '');
}
// REST WEEKS IM LAUFPLAN (v568, Leonard-Wunsch): dieselbe Darstellung wie im Gymplan-Detail
// (Chips „W1 … Wn" unter „Lauftage", „Wn" in der Tabfarbe und „Rest" im Laufkalender). ANDERS
// als beim Gym ist eine Rest Week hier KEINE Woche ohne Lauf, sondern eine mit reduzierten
// Kilometern: Die Laeufe bleiben geplant, die Markierung ist ein Hinweis fuer die Planung.
// Gespeichert als `runPlan.restWeeks` (Planwochen, 1-basiert wie `runEinheitDatum`).
function _lpRestWochenHTML(p) {
  const rest = new Set(p.restWeeks || []);
  const chips = [];
  for (let nr = 1; nr <= runPlanWochen(p); nr++) {
    const r = rest.has(nr);
    const titel = `Woche ${nr} · ${_laufWochenSpanne(runEinheitDatum(p, nr, 0))}${r ? ' · Rest Week' : ''}`;
    chips.push(`<button type="button" class="lp-tagwahl${r ? ' an' : ''}" aria-pressed="${r}"
      title="${titel}" aria-label="${titel}" onclick="toggleRunRestWoche('${p.id}',${nr})">W${nr}</button>`);
  }
  return `<label>Rest Weeks</label><div class="rw-reihe">${chips.join('')}</div>`;
}
function toggleRunRestWoche(id, nr) {
  _runPlanAendern(id, p => {
    const r = new Set(p.restWeeks || []);
    if (r.has(nr)) r.delete(nr); else r.add(nr);
    if (r.size) p.restWeeks = [...r].sort((a, b) => a - b); else delete p.restWeeks;
  });
  const p = DB.getRunPlans().find(x => x.id === id);
  const zeile = document.getElementById('lp-restwochen');
  if (p && zeile) zeile.innerHTML = _lpRestWochenHTML(p);
  // Kalender neu zeichnen („Wn" in der Tabfarbe, „Rest" unter dem Balken). Eine offene
  // Fusszeile schliesst der Tipp auf den Chip ohnehin (Tipp neben den Kalender).
  renderTrainingCalendar('lcal', 'lp-cal-card');
}

// Eine Lauf-Zeile (v469 „Variante B"): Wochentag-Scheibe, km und min direkt in der Zeile, Notiz
// hinter dem Knopf rechts, darunter der Laengenbalken gegen den laengsten Lauf DIESES Plans
// (`_lpMaxKm`; nur Zeit → kein Balken, der Platz bleibt). Seit v566 steht sie in der Fusszeile
// des Laufkalenders; `gewaehlt` toent den im Kalender angetippten Tag.
function _lpEinheitHTML(p, w, di, maxKm, gewaehlt) {
  const u = runEinheit(p, w, di) || {};
  return `<div class="lp-einheit${gewaehlt ? ' gewaehlt' : ''}" data-woche="${w}" data-tag="${di}">
    <span class="lp-scheibe">${WOCHENTAGE_KURZ[di]}</span>
    <div class="lp-einheit-rechts">
      <div class="lp-einheit-oben">
        <input class="lp-feld" type="text" inputmode="decimal" value="${u.km ?? ''}" placeholder="–" aria-label="Kilometer"
               onchange="setRunUnit('${p.id}',${w},${di},'km',this.value)"><span class="lp-eh">km</span>
        <input class="lp-feld" type="text" inputmode="numeric" value="${u.minutes ?? ''}" placeholder="–" aria-label="Minuten"
               onchange="setRunUnit('${p.id}',${w},${di},'minutes',this.value)"><span class="lp-eh">min</span>
        <button type="button" class="lp-notiz${u.note ? ' hat' : ''}" aria-label="Notiz" title="${escapeHtml(u.note || 'Notiz')}"
                data-woche="${w}" data-tag="${di}"
                onclick="openRunNote('${p.id}',${w},${di})">${NOTIZ_ICON}</button>
      </div>
      <div class="lp-balken-platz">${_lpBalken(u.km, maxKm)}</div>
    </div>
  </div>`;
}

// LAEUFE IM LAUFKALENDER PLANEN (v566, Leonard-Wahl „Variante D mit Laengenbalken"): Der
// Abschnitt „Läufe" ist entfallen. Ein Tipp auf einen Tag im Laufkalender des Laufplan-Details
// oeffnet die Fusszeile mit den Laeufen SEINER Woche; die Woche ist im Kalender hervorgehoben
// (`.wk-hl` an Spalte und „Wn"). Pfeile im Kopf ODER Wischen springen von Woche zu Woche —
// gebaut wie die Karte „Diese Woche" der Seite „Laufen" (`_laufWochenWischEinrichten`, eine
// Seite je Planwoche, Scroll-Snap). Gespeichert wird wie vorher sofort und OHNE Neuaufbau
// (`setRunUnit`), damit Felder und Wischposition stehen bleiben.
const LCAL_PFEIL_L = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>';
const LCAL_PFEIL_R = '<svg viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg>';
function _lcalFussHTML(plan, woche, dayIdx) {
  const wochen = runPlanWochen(plan);
  const maxKm = _lpMaxKm(plan);
  const seiten = [];
  for (let w = 1; w <= wochen; w++) {
    const zeilen = (plan.runDays || []).map(di => _lpEinheitHTML(plan, w, di, maxKm, w === woche && di === dayIdx)).join('');
    seiten.push(`<div class="lauf-wochen-seite">${zeilen || '<p class="lauf-leer">Keine Lauftage gewählt.</p>'}</div>`);
  }
  return `<div class="lcal-fuss">
    <div class="lcal-fuss-kopf">
      <button type="button" class="lcal-pfeil" id="lcal-pfeil-zurueck" onclick="lcalWocheSchritt(-1)" aria-label="Vorige Woche">${LCAL_PFEIL_L}</button>
      <span class="lcal-fuss-titel"><b id="lcal-fuss-woche">Woche ${woche}</b> · <span class="lp-woche-info" id="lcal-fuss-info" data-woche="${woche}">${_lpWochenInfo(plan, woche)}</span></span>
      <button type="button" class="lcal-pfeil" id="lcal-pfeil-vor" onclick="lcalWocheSchritt(1)" aria-label="Nächste Woche">${LCAL_PFEIL_R}</button>
    </div>
    <div class="lauf-wochen-scroll" id="lcal-wochen-scroll">
      <span class="cal-sticky-anchor" aria-hidden="true"></span>
      ${seiten.join('')}
    </div>
  </div>`;
}
// Richtet das Wischen ein (nach dem Einsetzen der Fusszeile).
function _lcalWischEinrichten(plan, woche) {
  const sc = document.getElementById('lcal-wochen-scroll');
  if (!sc) return;
  const erstMo = _laufWochenMontag(_calLokalTag(plan.startDate));
  const montage = [];
  for (let i = 0; i < runPlanWochen(plan); i++) { const m = new Date(erstMo); m.setDate(m.getDate() + i * 7); montage.push(m); }
  sc._planId = plan.id;
  _laufWochenWischEinrichten(sc, montage, woche - 1, woche - 1, {
    ids: { titel: 'lcal-x', datum: 'lcal-x', zurueck: 'lcal-x' },   // Kopf setzt `_lcalWocheZeigen`
    hervor: (mo) => _lcalWocheZeigen(plan.id, mo),
    nrSetzen: () => {},
  });
}
// Die gezeigte Woche: Kopf der Fusszeile, Pfeile und Hervorhebung im Kalender.
function _lcalWocheZeigen(planId, mo) {
  const plan = DB.getRunPlans().find(p => p.id === planId);
  if (!plan) return;
  const erstMo = _laufWochenMontag(_calLokalTag(plan.startDate));
  const idx = Math.round((mo - erstMo) / WOCHE_MS);
  const wochen = runPlanWochen(plan);
  const wEl = document.getElementById('lcal-fuss-woche');
  const rest = (plan.restWeeks || []).includes(idx + 1);   // v568
  if (wEl) { wEl.textContent = `Woche ${idx + 1}${rest ? ' · Rest' : ''}`; wEl.classList.toggle('rest', rest); }
  const info = document.getElementById('lcal-fuss-info');
  if (info) { info.dataset.woche = idx + 1; info.textContent = _lpWochenInfo(plan, idx + 1); }
  const zur = document.getElementById('lcal-pfeil-zurueck'), vor = document.getElementById('lcal-pfeil-vor');
  if (zur) zur.disabled = idx <= 0;
  if (vor) vor.disabled = idx >= wochen - 1;
  // Kalender: Das Raster beginnt am Montag der Startwoche — Spalte = Wochenindex.
  const spalten = document.querySelectorAll('#lcal-grid .cal-week');
  spalten.forEach((c, i) => c.classList.toggle('wk-hl', i === idx));
  document.querySelectorAll('#lcal-plannames .cal-wnr').forEach(c => c.classList.toggle('wk-hl', +c.dataset.sp === idx));
  // Die Spalte bleibt im Bild: nur so weit schieben, dass sie gerade hineinpasst.
  const scroller = document.getElementById('lcal-scroll'), col = spalten[idx];
  if (scroller && col && scroller.clientWidth) {
    const r = col.getBoundingClientRect(), b = scroller.getBoundingClientRect();
    if (r.left < b.left) scroller.scrollLeft -= b.left - r.left + 4;
    else if (r.right > b.right) scroller.scrollLeft += r.right - b.right + 4;
  }
}
function lcalWocheSchritt(d) {
  const sc = document.getElementById('lcal-wochen-scroll');
  if (!sc || !sc._montage) return;
  const i = Math.max(0, Math.min(sc._montage.length - 1, (sc._idx || 0) + d));
  if (i !== sc._idx) _wocheAnfahren('lcal-wochen-scroll', sc._montage[i]);
}

function _lpEinheitenNachziehen(p) {
  const maxKm = _lpMaxKm(p);
  document.querySelectorAll('#runplan-detail-body .lp-einheit').forEach(z => {
    const u = runEinheit(p, +z.dataset.woche, +z.dataset.tag) || {};
    const platz = z.querySelector('.lp-balken-platz');
    if (platz) platz.innerHTML = _lpBalken(u.km, maxKm);
  });
  document.querySelectorAll('#runplan-detail-body .lp-woche-info').forEach(el => {
    el.textContent = _lpWochenInfo(p, +el.dataset.woche);
  });
}

function setRunUnit(id, woche, dayIdx, feld, wert) {
  _runPlanAendern(id, p => {
    p.units = p.units || [];
    let u = p.units.find(x => x.week === woche && x.dayIdx === dayIdx);
    if (!u) { u = { week: woche, dayIdx }; p.units.push(u); }
    // Die Notiz ist TEXT — nur km und Minuten werden als Zahl gelesen.
    if (feld === 'note') u[feld] = wert;
    else { const v = parseFloat(String(wert).replace(',', '.')); u[feld] = isFinite(v) ? v : null; }
  });
  if (currentScreen === 'overview') renderOverview();
  // Das Diagramm der Detailansicht zeigt genau diese Zahlen — es wird von Hand nachgezogen,
  // weil die Felder bewusst OHNE Neuaufbau speichern (sonst verlieren sie den Fokus).
  if (feld === 'km' && currentScreen === 'runplan-detail') {
    _zeichneLpKmDiagramm();
    const p = DB.getRunPlans().find(x => x.id === id);
    if (p) _lpEinheitenNachziehen(p);
  }
}

// Loeschen ist zweifach abgesichert wie bei den Trainingsplaenen: „Rueckgaengig" fuer 6
// Sekunden UND 30 Tage Papierkorb. Ein Laufplan steckt schnell in mehreren Wochen Arbeit.
// ARCHIVIEREN UND LOESCHEN IM KOPF der Gym- und Laufplan-Detailansicht (v569, Leonard-Wunsch):
// zwei quadratische Knoepfe rechts auf der Titelzeile statt des Abschnitts „Aktionen" unten.
// Archiviert = Knopf gefuellt (wie der Archiv-Knopf des Plan-Tabs), Tooltip nennt die Aktion.
function _archivKnopfSetzen(id, archiviert) {
  const k = document.getElementById(id);
  if (!k) return;
  k.classList.toggle('active', !!archiviert);
  const t = archiviert ? 'Aus dem Archiv holen' : 'Plan archivieren';
  k.title = t; k.setAttribute('aria-label', t);
  k.setAttribute('aria-pressed', String(!!archiviert));
}
function runPlanArchivUmschalten() {
  const p = DB.getRunPlans().find(x => x.id === editingRunPlanId);
  if (p) setRunPlan(p.id, 'archived', !p.archived);
}
function deleteRunPlan(id) {
  const p = DB.getRunPlans().find(x => x.id === id);
  confirmAction('Laufplan löschen?', `„${(p && p.name) || 'Laufplan'}" wird entfernt.`, () => {
    withUndo('Laufplan gelöscht', () => {
      DB.saveRunPlans(DB.getRunPlans().filter(x => x.id !== id));
      if (p) trashPut('runplan', p.name || 'Laufplan', p);
    }, () => { renderLaufVerwaltung(); if (currentScreen === 'overview') renderOverview(); });
    // Der geloeschte Plan hat keine Detailseite mehr — zurueck zur Liste.
    if (currentScreen === 'runplan-detail') { _entwurfVergessen(); closeRunPlanDetail(); }
    else renderLaufVerwaltung();
    if (currentScreen === 'overview') renderOverview();
  }, { danger: true, confirmLabel: 'Löschen' });
}

function neuerLaufplan() {
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const ende = new Date(heute); ende.setDate(ende.getDate() + 8 * 7 - 1);
  const p = { id: 'rp' + Date.now(), name: 'Neuer Laufplan', notes: '',
              startDate: heute.getTime(), endDate: ende.getTime(),
              runDays: [1, 5, 6], archived: false, raceDate: null, units: [] };
  const ps = DB.getRunPlans(); ps.push(p); DB.saveRunPlans(ps);
  plansViewMode = 'runplans';
  renderPlansScreen();
  _neuePlaene.add(p.id);
  openRunPlanDetail(p.id);
}

// ─── Trainingskalender ─────────────────────────────────────────────
// Ein Kästchen pro Tag der letzten 52 Wochen, eingefärbt nach Tagesvolumen.
// Zeigt Regelmäßigkeit und Lücken auf einen Blick — das sieht man in keinem Diagramm.

function _dayKeyOf(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
}

// Volumen + Einheiten pro Kalendertag über den gesamten Verlauf.
// Nachgetragene Trainingstage aus Leonards alter Liste (Screenshot, 01.09.2026). Zu diesen
// Tagen gibt es KEINE Aufzeichnung — bewusst keine Einheiten anlegen, sonst stuenden im
// Verlauf Einheiten ohne Uebungen und ohne Volumen. Laeuft genau einmal (Merker
// ft_manual_days_imported) und ergaenzt nur, was noch fehlt.
const MANUELLE_TAGE_IMPORT = [
  '2026-04-04', '2026-03-28', '2026-03-21', '2026-03-14', '2026-03-10', '2026-03-07',
  '2026-03-04', '2026-02-28', '2026-02-24', '2026-02-21', '2026-02-17', '2026-02-14',
  '2026-02-11', '2026-02-09', '2026-02-08', '2026-02-04', '2026-02-02', '2026-01-28',
  '2026-01-26', '2026-01-24', '2026-01-23', '2026-01-19', '2026-01-14', '2026-01-13',
];
function migrateImportManualDays() {
  if (localStorage.getItem('ft_manual_days_imported') === '1') return;
  const vorhanden = DB.getManualDays();
  const menge = new Set(vorhanden);
  MANUELLE_TAGE_IMPORT.forEach(d => menge.add(d));
  localStorage.setItem('ft_manual_days', JSON.stringify([...menge].sort().reverse()));
  localStorage.setItem('ft_manual_days_imported', '1');
}

// Leonards Wettkaempfe (Liste vom 06.09.2026). Sie liegen in Jahren, fuer die es keine
// Laufplaene gibt — an ein `plan.raceDate` waeren sie also gar nicht zu haengen. Deshalb
// eigenstaendig in `ft_races`. Laeuft genau einmal (Merker ft_races_imported) und ergaenzt
// nur, was noch fehlt; dieselbe Bauart wie MANUELLE_TAGE_IMPORT.
const WETTKAMPF_IMPORT = [
  { date: '2024-04-21', name: 'Zurich 10km' },
  { date: '2024-09-01', name: 'Sempacherseelauf 2024' },
  { date: '2025-04-13', name: 'Zurich Marathon 2025' },
  { date: '2025-10-26', name: 'Luzern Marathon 2025' },
  { date: '2026-05-02', name: 'Sempacherseelauf 2026' },
];
// ZWEITER Merker: Die erste Fassung (v288) hat nur die Daten ohne Namen eingetragen und
// `ft_races_imported` gesetzt. Wer die schon geladen hatte, braucht die Namen nachgereicht —
// deshalb laeuft der Import unter einem neuen Merker ein zweites Mal. Ein selbst vergebener
// Name bleibt dabei stehen, ueberschrieben wird nur ein leerer.
function migrateImportRaces() {
  if (localStorage.getItem('ft_races_imported_v2') === '1') return;
  const nachDatum = {};
  DB.getRaces().forEach(r => { nachDatum[r.date] = r; });
  WETTKAMPF_IMPORT.forEach(w => {
    const alt = nachDatum[w.date];
    nachDatum[w.date] = { date: w.date, name: (alt && alt.name) || w.name };
  });
  const liste = Object.values(nachDatum).sort((a, b) => b.date.localeCompare(a.date));
  localStorage.setItem('ft_races', JSON.stringify(liste));
  localStorage.setItem('ft_races_imported', '1');
  localStorage.setItem('ft_races_imported_v2', '1');
}

function buildCalendarData() {
  const byDay = {};
  DB.getWorkouts().forEach(w => {
    const key = _dayKeyOf(w.startTs);
    if (!byDay[key]) byDay[key] = { vol: 0, count: 0, names: [] };
    byDay[key].vol += calcVolume(w);
    byDay[key].count += 1;
    const nm = w.planDayName || 'Freies Training';
    if (!byDay[key].names.includes(nm)) byDay[key].names.push(nm);
  });
  // Nachgetragene Tage ergaenzen — aber nur, wo keine echte Einheit liegt. Eine
  // aufgezeichnete Einheit ist immer die bessere Auskunft.
  DB.getManualDays().forEach(key => {
    if (byDay[key]) return;
    byDay[key] = { vol: 0, count: 1, names: ['Training (ohne Aufzeichnung)'], manual: true };
  });
  return byDay;
}

// Plan-Zeitraeume fuer die Kalender-Rekonstruktion. Auch archivierte Plaene zaehlen:
// sie behalten ihren Wochenplan, also laesst sich fuer jeden vergangenen Tag sagen, ob
// damals ein Training vorgesehen war.
function _calPlanIndex() {
  return DB.getPlans()
    .filter(p => p && p.startDate)
    // In LOKALEN TAGEN (18.09.2026): Der Gymplan speichert UTC-Mitternacht, in Mitteleuropa also
    // 02:00 — der Tag, der hier geprueft wird, beginnt aber um 00:00. Der erste Plantag fiel
    // dadurch aus dem Plan heraus.
    .map(p => ({
      start: _calLokalTag(p.startDate).getTime(),
      end: p.endDate ? _calLokalTag(p.endDate).getTime() : Infinity,
      wp: (p.weekPlan && p.weekPlan.length) ? p.weekPlan : DEFAULT_WEEKPLAN,
      days: resolvePlanDays(p),
      plan: p,
    }))
    .sort((a, b) => a.start - b.start);
}

// War an diesem Datum ein Training geplant? known=false heisst: kein Plan deckt den Tag ab
// (vor dem ersten Plan oder in einer Luecke) — dann wird keine Flaeche gezeichnet.
function _calPlanInfo(date, index) {
  const ts = date.getTime();
  const p = index.find(x => ts >= x.start && ts <= x.end);
  if (!p) return { known: false, planned: false, name: null, plan: null };
  if (_istRestWoche(p.plan, date)) return { known: true, planned: false, rest: true, name: null, plan: p.plan };
  const entry = p.wp[(date.getDay() + 6) % 7];
  if (!entry || !entry.planDayId) return { known: true, planned: false, name: null, plan: p.plan };
  const d = p.days.find(x => x && x.id === entry.planDayId);
  return { known: true, planned: true, name: d ? d.name : null, plan: p.plan, planDayId: entry.planDayId };
}

// VERSCHOBENE GYM-EINHEITEN IM KALENDER (01.10.2026, Leonard-Wunsch): Welche geplante Einheit
// einer Woche wurde an einem ANDEREN Tag derselben Woche absolviert? Dieselbe Regel wie in den
// Wochenkarten (`_verschobeneZuordnen`), aber fuer jede Woche und gegen den damaligen Plan:
// Zugeordnet wird ueber den Trainingstag (`planDayId`), nicht ueber den Wochentag; ein freies
// Training oder ein anderer Trainingstag deckt nichts ab (Leonard-Entscheidung). Ein Plantag, an
// dem selbst etwas lief, ist nicht verschoben. Kein Zeitlimit — die Zuordnung ist sicher.
//   planNachIst[i] = j → der Plantag i wurde am Tag j absolviert; istNachPlan[j] = i umgekehrt.
function _calGymVerschiebungen(mo, planIndex, byDay, ws) {
  const out = { planNachIst: {}, istNachPlan: {} };
  const tage = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = new Date(mo); d.setDate(mo.getDate() + i);
    const info = _calPlanInfo(d, planIndex);
    return { planDayId: info.planned ? info.planDayId : null, done: !!byDay[_dayKeyOf(d.getTime())] };
  });
  const so = new Date(mo); so.setDate(so.getDate() + 6); so.setHours(23, 59, 59, 999);
  const uebrig = [];
  (ws || DB.getWorkouts()).forEach(w => {
    if (w.startTs < mo.getTime() || w.startTs > so.getTime() || !w.planDayId) return;
    const idx = woDayIdx(w);
    if (idx >= 0 && tage[idx].planDayId === w.planDayId) return;   // lief an seinem Plantag
    uebrig.push({ planDayId: w.planDayId, idx });
  });
  uebrig.sort((a, b) => a.idx - b.idx);
  tage.forEach((t, i) => {
    if (!t.planDayId || t.done) return;
    const k = uebrig.findIndex(u => u.planDayId === t.planDayId);
    if (k === -1) return;
    const j = uebrig.splice(k, 1)[0].idx;
    out.planNachIst[i] = j;
    if (!(j in out.istNachPlan)) out.istNachPlan[j] = i;
  });
  return out;
}

// Kalender-Innenleben. Eine Quelle fuer beide Einbauorte (Uebersicht + Plaene-Tab);
// die IDs bekommen ein Praefix, damit zwei Instanzen nebeneinander bestehen koennen.
// Filter des Uebersichts-Kalenders. Bis zum 15.09.2026 startete er IMMER bei 'beide' und wurde
// bewusst nicht gespeichert. Seither behaelt der Kalender die ZULETZT angeschaute Ansicht ueber
// einen Neustart hinweg (Leonard-Wunsch): Filter der Uebersicht und Zeitraum BEIDER Kalender
// liegen in `ft_cal_ansicht`. Die SCROLLPOSITION wird NICHT gespeichert — nach einem Neustart
// beginnt das Raster an der Startposition der Ansicht (Leonard-Entscheidung), weil eine alte
// Position nach ein paar Tagen nicht mehr zu „heute" passt.
// Eine reine Anzeige-Einstellung dieses Geraets: NICHT in der Drive-Sicherung (wie
// `ft_ex_chart_modes`). Die Wochenkarte der Uebersicht behaelt ihren Filter NICHT.
function _calAnsichtSpeichern() {
  try { localStorage.removeItem('ft_cal_ansicht'); } catch (e) {}   // v513: nicht mehr gespeichert
}
// SEIT v513 (04.11.2026, Leonard-Wunsch) startet JEDER Kalender wieder bei „Aktuell" und der der
// Uebersicht beim gemeinsamen Trainingskalender — die gespeicherte Ansicht wird nicht mehr
// gelesen (und nicht mehr geschrieben, `_calAnsichtSpeichern` raeumt den alten Eintrag ab).
let _calFilter = 'beide';                          // 'beide' | 'kraft' | 'lauf'
const _CAL_FILTER_FOLGE = { beide: 'kraft', kraft: 'lauf', lauf: 'beide' };
// Der Titel BENENNT den Filter, statt ihn als Zusatz anzuhaengen (Leonard-Wunsch 01.09.2026).
const _CAL_FILTER_TITEL = { beide: 'Trainingskalender', kraft: 'Gymkalender', lauf: 'Laufkalender' };
// v624: Kurzname des Filters, steht ohne Kennzahl oben rechts im Uebersichts-Kalender.
const _CAL_FILTER_NAME = { beide: 'Gym + Lauf', kraft: 'Gym', lauf: 'Lauf' };
// ── TRAININGSKALENDER DER UEBERSICHT EIN- UND AUSKLAPPBAR (v479, 24.10.2026, Leonard-Wunsch) ──
// Eingeklappt stehen nur Titel und Kennzahl (Absolvierungsquote); Zeitraum-Wechsler, Kreispfeil,
// Raster und Fusszeile erscheinen erst ausgeklappt (Leonard-Entscheidungen: beide ausblenden,
// kein Pfeil, Start immer eingeklappt — nicht gespeichert). Der TITEL klappt, die KENNZAHL
// schaltet den Filter. Gefahren wird die Hoehe der Karte (200ms, `_klappBewegung`); der Kopf
// springt sofort (`kal-zu`), Raster und Fusszeile verschwinden beim Zuklappen erst am Ende
// (`kal-inhalt-zu`). Beim Aufklappen wird neu gezeichnet: Eingeklappt hat das Raster keine
// Breite, die Startposition (Planbeginn bzw. heute) laesst sich erst jetzt setzen.
let _ovKalOffen = false;
// SEIT v570 steht der Kopf AUSSERHALB der Karte: Eingeklappt ist die Karte ganz weg, ueber ihr
// bleibt der Abschnittskopf mit Titel und Kennzahl stehen. Zeitraum und Kreispfeil blendet
// `.kal-zu` am Abschnitt (`#ov-cal-abschnitt`) aus.
function toggleOvKalender() {
  _ovKalOffen = !_ovKalOffen;
  const abschnitt = document.getElementById('ov-cal-abschnitt');
  if (abschnitt) abschnitt.classList.toggle('kal-zu', !_ovKalOffen);
  const btn = document.getElementById('cal-filter-btn');
  if (btn) btn.setAttribute('aria-expanded', String(_ovKalOffen));
  const karte = document.getElementById('ov-cal-card');
  if (!karte) return;
  const nr = (karte._klappNr || 0) + 1;
  karte._klappNr = nr;
  const von = karte.style.display === 'none' ? 0 : karte.getBoundingClientRect().height;
  karte.getAnimations().forEach(a => a.cancel());
  karte.style.display = '';
  if (_ovKalOffen) renderTrainingCalendar('cal', 'ov-cal-card');
  const bis = _ovKalOffen ? karte.getBoundingClientRect().height : 0;
  const fertig = () => {
    if (karte._klappNr !== nr) return;
    karte.style.overflow = '';
    if (!_ovKalOffen) karte.style.display = 'none';
  };
  if (_bewegungReduziert() || !karte.animate || !karte.clientWidth) { fertig(); return; }
  karte.style.overflow = 'hidden';
  _boxFahren(karte, von, bis, fertig);
}
// GYMKALENDER IN DER GYMPLAN-DETAILANSICHT (v561, Leonard-Wunsch): zeigt den Zeitraum des
// BEARBEITETEN Plans, damit man sieht, in welche Wochen eine Rest Week faellt. Kalender-Id
// `dcal`, Karte `#pd-cal-card`. Seit v564 NICHT mehr einklappbar (Leonard-Wunsch), Titel und
// Kennzahl im Abschnittskopf ueber der Karte (v563).
function toggleCalFilter() {
  _calFilter = _CAL_FILTER_FOLGE[_calFilter] || 'beide';
  _calAnsichtSpeichern();
  _calRasterBlende('cal', () => renderTrainingCalendar('cal', 'ov-cal-card'));
}
// Welche Sportart zeigt WELCHER Kalender? Die Uebersicht folgt dem Filter im Titel, der
// Plaene-Tab der gewaehlten Seite: Gymplan → Krafttraining, Laufplan → Laeufe.
function _calModus(id) {
  if (id === 'dcal') return { kraft: true, lauf: false, titel: 'Gymkalender' };   // v561
  if (id === 'lcal') return { kraft: false, lauf: true, titel: 'Laufkalender' };   // v565
  if (id === 'pcal') {
    // Nur zwei der vier Seiten zeigen ueberhaupt einen Kalender (Gymtage und Wettkaempfe
    // nicht) — fuer die uebrigen ist der Wert gleichgueltig.
    return plansViewMode === 'runplans'
      ? { kraft: false, lauf: true,  titel: 'Laufkalender' }
      : { kraft: true,  lauf: false, titel: 'Gymkalender' };
  }
  return { kraft: _calFilter !== 'lauf', lauf: _calFilter !== 'kraft',
           titel: _CAL_FILTER_TITEL[_calFilter] || 'Trainingskalender' };
}

// Kreispfeil „zurueck" fuer den Knopf zur aktuellen Ansicht — Strich wie die uebrigen Symbole.
const CAL_RESET_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><polyline points="4.5 3.5 4.5 7.5 8.5 7.5"/></svg>';

// Der Knopf rechts im Kopf des Uebersichts-Kalenders (14.09.2026, Leonard-Wunsch): zurueck zur
// ERSTANSICHT — Filter „Trainingskalender" (beide Sportarten), Zeitraum „Aktuell" und die
// Startposition des Rasters. Auch wenn beides schon eingestellt ist, stellt ein Tipp die
// Startposition wieder her (man hat vielleicht weggescrollt).
// Ohne laufenden Plan zeigt 'aktuell' das laufende Jahr (siehe `_calAktuellePlaene`).
function calZurAktuellenAnsicht() {
  _calFilter = 'beide';
  _calJahre.cal = 'aktuell';
  _calAnsichtSpeichern();
  _calPositioniert.cal = false;
  _calScrollPos.cal = 0;
  _calRasterBlende('cal', () => renderTrainingCalendar('cal', 'ov-cal-card'));
}

// ── Einblenden beim Wechsel der Kalenderansicht (16.09.2026, Leonard-Wunsch) ────────────
// Ein Tipp auf den Titel (Filter) oder den Zeitraum stellte das Raster frueher hart um. Seit dem
// 18.09.2026 (Leonard-Entscheidung „Nur einblenden") steht der NEUE Kalender sofort an der Stelle
// des alten und blendet aus dem Durchsichtigen ein — ohne vorheriges Ausblenden, es gibt also
// keinen leeren Moment mehr. VORGESCHICHTE: vom 16. bis 18.09.2026 blendete der alte erst aus
// (zuletzt 80ms), dann der neue ein (140ms) — das las sich wie ein Blinzeln.
// Eingeblendet wird alles UNTER der Kopfzeile; Titel, Zeitraum und Kennzahl bleiben stehen, sie
// sind der Schalter, den man antippt.
// Bewegt wird NUR die Deckkraft: Ein Schub waere im Raster unruhig, und ein `transform` auf dem
// Vorfahren kann auf iOS die Wischgeste im Scrollbereich abbrechen (siehe „Kalenderkarten sind
// von der Tipp-Animation ausgenommen").
// Die Kurve laeuft SCHNELL an (ease-out), damit das Raster sofort zu ahnen ist.
// Seit dem 18.09.2026 nutzt auch die Wochenplankarte der Uebersicht dieselbe Blende
// (`toggleWochenFilter`) — der gemeinsame Kern ist `_neuZeichnenEinblenden`.
const CAL_EIN_MS = 300;
const CAL_EIN_KURVE = 'cubic-bezier(.2,.6,.3,1)';
function _calRasterBlende(id, zeichnen) {
  const karte = document.getElementById(id === 'cal' ? 'ov-cal-card' : 'plans-cal-card');
  _neuZeichnenEinblenden('kal-' + id, karte,
    () => karte ? [...karte.children].filter(el => !el.classList.contains('chart-card-v2-head')) : [],
    zeichnen);
}

// Gemeinsamer Kern von Kalender- und Wochenplankarte: SOFORT zeichnen, dann die Teile, die
// `teile()` NACH dem Zeichnen liefert, aus dem Durchsichtigen einblenden. `teile` ist eine
// Funktion, weil das Zeichnen sie neu erzeugen kann (die Wochenplankarte wird ganz neu gebaut).
// Vor dem Zeichnen werden die Blenden der noch stehenden Teile abgebrochen — ein weiterer Tipp
// beginnt die Blende neu. Die Nummer je `schluessel` entwertet das Aufraeumen einer alten Blende.
// Ohne Breite (Karte nicht sichtbar) und bei `prefers-reduced-motion` wird nur gezeichnet.
const _einblendNr = {};
function _neuZeichnenEinblenden(schluessel, huelle, teile, zeichnen) {
  const nr = _einblendNr[schluessel] = (_einblendNr[schluessel] || 0) + 1;
  const bewegen = !!huelle && !!huelle.clientWidth && !_bewegungReduziert();
  teile().forEach(el => el.getAnimations().forEach(a => a.cancel()));
  zeichnen();
  if (!bewegen) return;
  const neu = teile();
  Promise.all(neu.map(el => _animFahren(el, [{ opacity: 0 }, { opacity: 1 }],
                                        { duration: CAL_EIN_MS, easing: CAL_EIN_KURVE })))
    .then(() => {
      if (nr === _einblendNr[schluessel]) neu.forEach(el => el.getAnimations().forEach(a => a.cancel()));
    });
}

// MONATE ABHEBEN (v510, 04.11.2026, Leonard-Wahl „Variante A" aus vier gezeichneten Vorschlaegen —
// B Treppenlinie, C ein Monat im Fokus, D Erster umrandet): Ein Tipp auf einen Monatsnamen toent
// jeden zweiten Monat dunkler, ein weiterer Tipp nimmt es zurueck. Je Kalender ein eigener Zustand
// (wie `_calJahre`), NICHT gespeichert. Die Klasse sitzt am Scroller, der beim Neuzeichnen des
// Rasters stehen bleibt; `_calMonateSetzen` setzt sie nach jedem Zeichnen trotzdem neu.
const _calMonateAn = {};
function _calMonateSetzen(id) {
  const sc = document.getElementById(id + '-scroll');
  if (sc) sc.classList.toggle('monate-an', !!_calMonateAn[id]);
}
function toggleCalMonate(id) {
  _calMonateAn[id] = !_calMonateAn[id];
  _calMonateSetzen(id);
}

function calendarInnerHTML(id) {
  // Nur der Kalender der Uebersicht zeigt beide Sportarten — nur dort ist der Titel ein Filter.
  const titel = id === 'cal'
    ? `<button class="chart-card-v2-title cal-filter-btn" id="cal-filter-btn" onclick="toggleOvKalender()"
               aria-expanded="${_ovKalOffen}">Trainingskalender</button>`
    : `<span class="chart-card-v2-title" id="${id}-titel">Trainingskalender</span>`;
  // Der Zeitraum steht direkt hinter dem Titel und ist seit dem 14.09.2026 ein WECHSLER wie der
  // Titel selbst (Leonard-Wunsch; vorher ein Auswahlfeld mit unsichtbarem <select>): Jeder Tipp
  // schaltet eine Stufe weiter — Aktuell → neuestes Jahr → … → aeltestes Jahr → Aktuell.
  // Ein echter <button>, damit `initScrollHideNav` ihn als Bedienelement erkennt.
  // Im Gymplan-Detail (`dcal`) gibt es keinen Wechsler — der Zeitraum ist immer der Plan.
  const jahrFeld = id === 'dcal' ? '' : `<button type="button" class="cal-jahr" id="${id}-jahr" onclick="wechselCalJahr('${id}')"
                            aria-label="Zeitraum wechseln"></button>`;
  // Rechts neben der Kennzahl: im Plan-Tab die Lesehilfe (ⓘ), in der UEBERSICHT seit dem
  // 14.09.2026 stattdessen ein Knopf zurueck zur Erstansicht (Trainingskalender, „Aktuell",
  // Startposition — `calZurAktuellenAnsicht`, Leonard-Wunsch). Dieselbe runde 19px-Form wie das ⓘ,
  // damit der Kopf in beiden Tabs gleich aussieht.
  const rechtsKnopf = id === 'cal'
    ? `<button class="info-btn cal-reset-btn" onclick="calZurAktuellenAnsicht()"
               aria-label="Zur aktuellen Ansicht" title="Zur aktuellen Ansicht">${CAL_RESET_SVG}</button>`
    : '';   // v521 (Leonard-Wunsch): im Plan-Tab keine Lesehilfe mehr (samt `#modal-cal-info`)
  // v570 (Leonard-Wunsch, ganze App): Titel und Kennzahl stehen in ALLEN Kalendern im
  // Abschnittskopf UEBER der Karte (`#cal-kopf`, `#pcal-kopf`; im Gym-/Laufplan-Detail schon seit
  // v563 fest im Markup). Die Karte selbst enthaelt nur noch Raster und Fusszeile.
  const kopfInhalt = `<span class="cal-head-left">${titel}${jahrFeld}</span>
      <span class="cal-head-right">
        ${id === 'cal'
          // v479: In der Uebersicht ist die KENNZAHL der Filter (Gym+Lauf → Gym → Lauf), der
          // Titel klappt die Karte auf und zu (Leonard-Wunsch).
          ? `<button type="button" class="cal-stats cal-stats-btn" id="cal-stats" onclick="toggleCalFilter()"
                     aria-label="Zwischen Training, Läufen und beidem umschalten"></button>`
          : `<span class="cal-stats" id="${id}-stats"></span>`}
        ${rechtsKnopf}
      </span>`;
  const kopfEl = document.getElementById(id + '-kopf');
  if (kopfEl && !kopfEl.innerHTML.trim()) kopfEl.innerHTML = kopfInhalt;
  return `
    <div class="cal-body">
      <div class="cal-daylabels"><span>Mo</span><span></span><span>Mi</span><span></span><span>Fr</span><span></span><span>So</span></div>
      <div class="cal-scroll" id="${id}-scroll">
        <span class="cal-sticky-anchor" aria-hidden="true"></span>
        <div class="cal-inner">
          <div class="cal-months" id="${id}-months"></div>
          <div class="cal-plannames" id="${id}-plannames"></div>
          <div class="cal-planlanes cal-planlanes-oben" id="${id}-planlanes-oben"></div>
          <div class="cal-gridwrap">
            <div class="cal-grid" id="${id}-grid"></div>
          </div>
          <div class="cal-planlanes" id="${id}-planlanes"></div>
        </div>
      </div>
    </div>
    <div class="cal-foot">
      <div class="cal-detail" id="${id}-detail"></div>
    </div>`;
}


// Je Kalender (cal | pcal): Wurde er schon einmal auf die laufende Woche gesetzt, und wo
// steht er gerade? `_calScrollPos` fuehrt ein Scroll-Listener nach — BEWUSST nicht als
// Momentaufnahme zu Beginn des Renderns: Beim App-Start laeuft der Renderer zweimal kurz
// hintereinander, und die zweite Runde haette dann den Stand VOR dem ersten Positionieren
// festgehalten und das Raster wieder auf Null gezogen (Leonard-Meldung 01.09.2026).
const _calPositioniert = {};
const _calScrollPos = {};

// Angezeigtes Kalenderjahr, JE KALENDER (Leonard-Wunsch 06.09.2026 — vorher nur in der
// Uebersicht waehlbar). Beide Kalender fuehren ihr eigenes Jahr, genau wie ihre Scrollposition:
// Ein Sprung nach 2024 im Plan-Tab soll die Uebersicht nicht mitziehen. Innerhalb EINES
// Kalenders gilt das Jahr fuer alle Zustaende — in der Uebersicht fuer alle drei Filter, im
// Plan-Tab fuer Gymplan und Laufplan gemeinsam.
// Seit dem 15.09.2026 GESPEICHERT (`ft_cal_ansicht`, siehe `_calAnsichtLaden`) — vorher bewusst
// nicht. Ein gewaehltes Jahr bleibt damit auch nach dem Jahreswechsel stehen; „Aktuell" passt
// sich wie gehabt selbst an.
// Seit dem 14.09.2026 gibt es neben den Jahren die Ansicht 'aktuell' — und sie ist der STANDARD
// (Leonard-Wunsch). Liefert deshalb eine Jahreszahl ODER den Text 'aktuell'.
// Beim Laden nur gueltige Werte uebernehmen: 'aktuell' oder eine Jahreszahl.
const _calJahre = {};   // v513: Start immer 'aktuell' (siehe `_calFilter`)
function calJahr(id) { return _calJahre[id] || 'aktuell'; }
// Zuletzt gezeichneter Zeitraum je Kalender — aendert er sich (anderer Filter, andere Plan-Seite,
// neuer Plan), gehoert die gemerkte Scrollposition nicht mehr dazu.
const _calBereich = {};

// ── Ansicht „Aktuell" (14.09.2026, Leonard-Wunsch) ───────────────────────────────────
// Das Raster zeigt NUR die Wochen des laufenden Plans. Welcher Plan zaehlt, folgt dem Modus:
// Gymkalender → laufender Gymplan, Laufkalender → laufender Laufplan, gemeinsamer
// Trainingskalender → beide zusammen (vom frueheren Beginn bis zum spaeteren Ende; beide laufen
// heute, eine Luecke dazwischen kann es also nicht geben).
// Gibt es fuer die Sportart KEINEN laufenden Plan, ist `bereich` null — der Kalender zeigt dann
// das laufende Jahr und bietet „Aktuell" gar nicht erst an (Leonard-Entscheidung). Kommt wieder
// ein Plan dazu, ist „Aktuell" von selbst zurueck, weil der gespeicherte Zustand weiter 'aktuell'
// lautet, solange niemand ein Jahr gewaehlt hat.
// Datumswerte auf LOKALE Mitternacht: Der Gymplan speichert UTC-Mitternacht, der Laufplan lokale —
// in Mitteleuropa ergeben beide so denselben Kalendertag.
function _calLokalTag(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d; }
function _calAktuellePlaene(modus) {
  const gym = modus.kraft ? getActivePlan() : null;
  const lauf = modus.lauf ? runPlanAktiv() : null;
  const jahresende = new Date(new Date().getFullYear(), 11, 31);
  const spannen = [gym, lauf].filter(p => p && p.startDate).map(p => ({
    von: _calLokalTag(p.startDate),
    bis: p.endDate ? _calLokalTag(p.endDate) : jahresende,
  }));
  const bereich = spannen.length ? {
    von: new Date(Math.min(...spannen.map(x => x.von.getTime()))),
    bis: new Date(Math.max(...spannen.map(x => x.bis.getTime()))),
  } : null;
  return { gym, lauf, bereich };
}

// Welche Jahre stehen zur Auswahl? Alles, wozu es Daten gibt, plus das laufende Jahr — sonst
// koennte man in ein leeres Jahr springen und faende dort nichts.
function calJahre() {
  const jahre = new Set([new Date().getFullYear()]);
  DB.getWorkouts().forEach(w => jahre.add(new Date(w.startTs).getFullYear()));
  DB.getManualDays().forEach(k => jahre.add(Number(k.slice(0, 4))));
  DB.getRuns().forEach(l => jahre.add(Number(l.date.slice(0, 4))));
  DB.getRaces().forEach(r => jahre.add(Number(r.date.slice(0, 4))));
  return [...jahre].filter(j => j > 2000).sort((a, b) => b - a);
}

// „20/24 Einheiten" bzw. „15/18 Läufe" fuer die Ansicht „Aktuell": absolvierte gegen geplante
// Einheiten VOM BEGINN DES LAUFENDEN PLANS BIS EINSCHLIESSLICH HEUTE (Leonard-Wunsch 14.09.2026).
// „Absolviert" zaehlt wie die Jahressumme: jede Krafteinheit plus nachgetragene Tage bzw. jeder
// Lauf (auch Intervalltraining) — Einheiten an ungeplanten Tagen zaehlen mit, ein nachgeholtes
// Training soll die Quote nicht druecken.
// „Geplant" zaehlt die Wochentage mit Trainingstag (Gym, `weekPlan`) bzw. die Lauftage
// (`runDays`) bis heute; ein Tag nach dem Planende zaehlt nicht mehr.
// Laeuft fuer eine der beiden Sportarten im gemeinsamen Kalender KEIN Plan, steht fuer sie nur
// die Anzahl im gezeigten Zeitraum, ohne Verhaeltnis — es gibt dann nichts, wogegen man zaehlt.
// Seit dem 18.09.2026 auch fuer BEENDETE Plaene (Quote in der Plankarte, `planMetaZeile`): Dort
// endet die Zaehlung an seinem letzten Tag — Einheiten danach gehoeren nicht mehr dazu. Fuer den
// laufenden Plan aendert das nichts, sein Ende liegt nach heute.
function _calPlanStand(sport, plan, bereichVon, today) {
  const wort = sport === 'gym' ? (n => n === 1 ? 'Gym Session' : 'Gym Sessions') : (n => n === 1 ? 'Lauf' : 'Läufe');
  const vonDatum = plan ? _calLokalTag(plan.startDate) : bereichVon;
  const ende = (plan && plan.endDate) ? _calLokalTag(plan.endDate) : null;
  const letzter = (ende && ende < today) ? ende : today;
  const bisLetzter = new Date(letzter); bisLetzter.setHours(23, 59, 59, 999);
  const vonKey = _dayKeyOf(vonDatum.getTime()), bisKey = _dayKeyOf(letzter.getTime());
  const absolviert = sport === 'gym'
    ? DB.getWorkouts().filter(w => w.startTs >= vonDatum.getTime() && w.startTs <= bisLetzter.getTime()).length
      + DB.getManualDays().filter(k => k >= vonKey && k <= bisKey).length
    : DB.getRuns().filter(l => l.date >= vonKey && l.date <= bisKey).length;
  if (!plan) return { absolviert, geplant: null, wort };
  let geplant = 0;
  for (const d = new Date(vonDatum); d <= letzter; d.setDate(d.getDate() + 1)) {
    const wi = (d.getDay() + 6) % 7;
    if (sport === 'gym') {
      const wp = (plan.weekPlan && plan.weekPlan.length) ? plan.weekPlan : DEFAULT_WEEKPLAN;
      if (wp[wi] && wp[wi].planDayId && !_istRestWoche(plan, d)) geplant++;
    } else if ((plan.runDays || []).includes(wi)) {
      geplant++;
    }
  }
  return { absolviert, geplant, wort };
}

// Formatiert den Planstand fuer die Kennzahl (14.09.2026, Leonard-Wunsch):
//   Trainingskalender (beide Sportarten): nur Prozent — „Gym 87 % · Lauf 80 %"
//   Gym-/Laufkalender: absolut plus Prozent in Klammern — „20/23 Einheiten (87 %)"
// Ohne laufenden Plan steht nur die Anzahl („15 Läufe"). Ist noch nichts geplant (Plan beginnt
// heute an einem Tag ohne Training), gibt es keinen Prozentwert: im gemeinsamen Kalender „–", im
// Einzelkalender entfaellt die Klammer. Mehr als 100 % sind moeglich (zusaetzliche Einheiten) und
// werden bewusst so angezeigt.
// Zwischen Zahl und Prozentzeichen steht ein geschuetztes Leerzeichen — sonst koennte die Zeile
// genau dazwischen umbrechen.
function _calPlanStandText(sport, st, kombi) {
  const prozent = st.geplant ? Math.round(st.absolviert / st.geplant * 100) + '\u00A0%' : null;
  if (st.geplant == null) return `${st.absolviert} ${st.wort(st.absolviert)}`;
  if (kombi) return `${sport === 'gym' ? 'Gym' : 'Lauf'} ${prozent || '–'}`;
  return `${st.absolviert}/${st.geplant} ${st.wort(st.geplant)}` + (prozent ? ` (${prozent})` : '');
}

// Ein Tipp auf den Zeitraum schaltet eine Stufe weiter (14.09.2026, Leonard-Wunsch):
// Aktuell → neuestes Jahr → … → aeltestes Jahr → Aktuell. Die Jahre sind dieselben wie bisher
// in der Auswahl (`calJahre`, neueste zuerst).
// „Aktuell" gehoert nur in die Folge, wenn fuer den Modus ein Plan laeuft. Ohne Plan zeigt der
// Zustand 'aktuell' das laufende Jahr — die Folge beginnt dann dort. Der Rueckweg an den Anfang
// setzt in diesem Fall wieder 'aktuell' statt der Jahreszahl: So kehrt die Ansicht „Aktuell"
// von selbst zurueck, sobald wieder ein Plan laeuft (Leonard-Entscheidung vom selben Tag).
function wechselCalJahr(id) {
  id = id || 'cal';
  const hatAktuell = !!_calAktuellePlaene(_calModus(id)).bereich;
  const folge = [...(hatAktuell ? ['aktuell'] : []), ...calJahre()];
  if (folge.length < 2) return;
  const wahl = calJahr(id);
  const angezeigt = (wahl === 'aktuell' && !hatAktuell) ? new Date().getFullYear() : wahl;
  const i = folge.indexOf(angezeigt);
  let naechste = folge[(i + 1) % folge.length];
  if (!hatAktuell && naechste === folge[0]) naechste = 'aktuell';
  setCalJahr(naechste, id);
}

function setCalJahr(jahr, id) {
  id = id || 'cal';
  const neu = jahr === 'aktuell' ? 'aktuell' : Number(jahr);
  if (!neu || neu === calJahr(id)) return;
  _calJahre[id] = neu;
  _calAnsichtSpeichern();
  // Beim Jahreswechsel neu positionieren: Die gemerkte Spalte gehoert zum alten Jahr.
  _calPositioniert[id] = false;
  _calScrollPos[id] = 0;
  _calRasterBlende(id, () => renderTrainingCalendar(id, id === 'cal' ? 'ov-cal-card' : 'plans-cal-card'));
}

// Spalte (Woche) eines Zeitpunkts im Raster, das am Montag `start` beginnt.
// NICHT über Millisekunden-Division: Zwischen Winter- und Sommerzeit fehlt eine Stunde,
// wodurch ein Datum genau auf einer Wochengrenze in die Vorwoche rutschte. Über ganze Tage
// gerundet stimmt es.
function _calSpalte(ts, start) {
  const d = new Date(ts); d.setHours(0, 0, 0, 0);
  return Math.floor(Math.round((d - start) / TAG_MS) / 7);
}

// Zeichnet einen der beiden Trainingskalender (Uebersicht `cal`, Plan-Tab `pcal`).
// Die Arbeit steckt in fuenf Teilen: Zeitraum bestimmen, Raster bauen, Kopfzeile fuellen,
// Plan-Laufzeiten darueber/darunter zeichnen und die Scrollposition setzen.
function renderTrainingCalendar(id, cardId) {
  id = id || 'cal';
  cardId = cardId || 'ov-cal-card';
  const card = document.getElementById(cardId);
  if (card && !document.getElementById(id + '-grid')) card.innerHTML = calendarInnerHTML(id);
  const grid = document.getElementById(id + '-grid');
  if (!grid) return;

  const z = _calZeitraum(id);
  _calBereichMerken(id, z);

  const raster = _calRasterHTML(id, z);
  grid.innerHTML = raster.zellen;
  // Mit den Zellen verschwindet die Markierung — die Tagesbeschreibung darf nicht
  // stehenbleiben, sonst gehoert sie sichtbar zu keinem Tag mehr.
  const detailEl = document.getElementById(id + '-detail');
  if (detailEl) detailEl.innerHTML = '';
  const monthsEl = document.getElementById(id + '-months');
  if (monthsEl) monthsEl.innerHTML = raster.monate;
  _calMonateSetzen(id);

  _calKopfSetzen(id, z);

  // Kaestchengroesse und Abstand kommen BEIDE aus dem CSS (--cal-cell, --cal-gap), damit
  // jedes Mass nur an einer Stelle steht: Hier ergeben sie die Spaltenbreite fuer
  // Plan-Laufzeiten und Scrollposition, im CSS die tatsaechlichen Kaestchen und Luecken.
  // Liefen die beiden Seiten auseinander, verschoeben sich die Balken gegenueber den
  // Spalten — je weiter rechts, desto staerker.
  // FESTE Groesse, keine Anpassung an die Bildschirmbreite (Leonard-Wunsch 01.09.2026):
  // Das Raster ist im Querformat genauso gross wie im Hochformat und scrollt auch dort.
  const wurzelStil = getComputedStyle(document.documentElement);
  const luecke = parseFloat(wurzelStil.getPropertyValue('--cal-gap')) || 3;
  const zelle = parseFloat(wurzelStil.getPropertyValue('--cal-cell')) || 19;
  const masse = { zelle, luecke, spalte: zelle + luecke };

  _calPlanLaufzeitenZeichnen(id, card, z, masse);
  _calScrollPositionieren(id, z, masse);
}

// ZEITRAUM des Rasters: entweder ein ganzes Kalenderjahr oder — Standard seit dem 14.09.2026 —
// nur der laufende Plan („Aktuell", siehe `_calAktuellePlaene`). Das Raster beginnt immer am
// Montag der Woche, in der der Zeitraum beginnt, damit die Wochentagszeilen durchgehend stimmen.
// Beide Kalender folgen ihrer eigenen Auswahl (Leonard-Wunsch 06.09.2026).
function _calZeitraum(id) {
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  // Gemeinsamer Kalender: Die Laeufe kommen NUR in der Uebersicht dazu (Leonard-Entscheidung
  // 01.09.2026 — der Kalender im Plaene-Tab zeigt je Seite eine Sportart).
  const modus = _calModus(id);
  const wahl = calJahr(id);
  let aktPlaene = _calAktuellePlaene(modus);
  // v561: Der Kalender im Gymplan-Detail zeigt immer den BEARBEITETEN Plan.
  if (id === 'dcal') {
    const plan = DB.getPlans().find(p => p.id === editingPlanId);
    if (plan && plan.startDate) {
      const vonP = _calLokalTag(plan.startDate);
      const bisP = plan.endDate ? _calLokalTag(plan.endDate) : new Date(vonP.getTime() + 12 * WOCHE_MS - TAG_MS);
      aktPlaene = { gym: plan, lauf: null, bereich: { von: vonP, bis: bisP } };
    }
  }
  // v565: ebenso der Laufkalender im Laufplan-Detail — immer der BEARBEITETE Laufplan.
  if (id === 'lcal') {
    const plan = DB.getRunPlans().find(p => p.id === editingRunPlanId);
    if (plan && plan.startDate) {
      const vonP = _calLokalTag(plan.startDate);
      const bisP = plan.endDate ? _calLokalTag(plan.endDate) : new Date(vonP.getTime() + 8 * WOCHE_MS - TAG_MS);
      aktPlaene = { gym: null, lauf: plan, bereich: { von: vonP, bis: bisP } };
    }
  }
  const aktuell = (wahl === 'aktuell' || id === 'dcal' || id === 'lcal') && !!aktPlaene.bereich;
  const jahr = (typeof wahl === 'number') ? wahl : heute.getFullYear();
  const von = aktuell ? aktPlaene.bereich.von : new Date(jahr, 0, 1);
  const bis = aktuell ? aktPlaene.bereich.bis : new Date(jahr, 11, 31);
  const start = new Date(von);
  start.setDate(von.getDate() - ((von.getDay() + 6) % 7));
  return {
    heute, modus, aktPlaene, aktuell, jahr, von, bis, start,
    // „Aktuell" beschreibt immer den Stand von heute — wie das laufende Jahr.
    istLaufendesJahr: aktuell || jahr === heute.getFullYear(),
    wochen: Math.ceil((Math.round((bis - start) / TAG_MS) + 1) / 7),
    // Ausserhalb des Zeitraums (Rand-Tage der ersten/letzten Woche) = ausgegraut und nicht
    // antippbar — im Jahr die Tage des Vor- und Folgejahres, in „Aktuell" die Tage vor
    // Planbeginn und nach Planende (Leonard-Entscheidung 14.09.2026).
    imBereich: (tag) => tag.getTime() >= von.getTime() && tag.getTime() <= bis.getTime(),
  };
}

// Hat sich der Zeitraum geaendert (anderer Filter, andere Plan-Seite, ein neuer Plan), passt die
// gemerkte Scrollposition nicht mehr — dann wie beim ersten Zeichnen neu positionieren. Beim
// Jahreswechsel setzt `setCalJahr` das ohnehin selbst zurueck.
function _calBereichMerken(id, z) {
  const bereichKey = z.von.getTime() + '-' + z.bis.getTime();
  if (_calBereich[id] !== undefined && _calBereich[id] !== bereichKey) {
    _calPositioniert[id] = false;
    _calScrollPos[id] = 0;
  }
  _calBereich[id] = bereichKey;
}

// Wettkampftage — das ganze Kaestchen wird hellgruen (Leonard-Wunsch 04.09.2026). ZWEI Quellen:
// die eigenstaendige Liste `ft_races` und das `raceDate` eines Laufplans. Die Plaene kommen
// ZULETZT, damit ihr Name den Vorrang hat, wenn ein Datum in beiden steht.
function _calWettkampfTage() {
  const tage = {};
  DB.getRaces().forEach(r => { tage[r.date] = r; });
  DB.getRunPlans().forEach(p => { if (p.raceDate) tage[_dayKeyOf(p.raceDate)] = p; });
  return tage;
}

// Baut die Kaestchen (`zellen`) und die Monatszeile darueber (`monate`).
function _calRasterHTML(id, z) {
  const { heute, modus, imBereich, start } = z;
  const byDay = buildCalendarData();
  const planIndex = _calPlanIndex();
  const laeufeTag = modus.lauf ? runNachTag() : {};
  const laufGeplant = modus.lauf ? runGeplanteTage() : {};
  const wettkampfTage = modus.lauf ? _calWettkampfTage() : {};
  // Verschiebungen je Woche, einmal gerechnet (Schluessel = Montag).
  const wsAlle = modus.kraft ? DB.getWorkouts() : [];
  const verschCache = {};
  const verschiebung = (day) => {
    const mo = _laufWochenMontag(day);
    const k = mo.getTime();
    if (!verschCache[k]) verschCache[k] = {
      gym: modus.kraft ? _calGymVerschiebungen(mo, planIndex, byDay, wsAlle) : { planNachIst: {} },
      lauf: modus.lauf ? runVerschiebungen(mo, laufGeplant) : { planNachLauf: {} },
    };
    return verschCache[k];
  };

  // Eine Woche OHNE Training bekommt hellrote Kaestchen (Leonard-Wunsch 05.09.2026).
  // Es zaehlt allein, ob in der Woche etwas stattgefunden hat — auf einen laufenden Plan kommt
  // es NICHT an. Einzige Bedingung: Die Woche ist VORBEI (in einer laufenden oder kommenden
  // Woche ist noch nichts versaeumt). Was als „Training" zaehlt, folgt dem Modus des Kalenders.
  // Im gemeinsamen „Trainingskalender" gibt es die roten Wochen NICHT (Leonard-Wunsch
  // 09.09.2026) — dort uebertoente das Rot die Marken beider Sportarten.
  const wocheOhneTraining = (weekStart) => {
    if (modus.kraft && modus.lauf) return false;
    if (modus.kraft && _calPlanInfo(weekStart, planIndex).rest) return false;   // v559: Rest Week
    const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
    if (weekEnd.getTime() >= heute.getTime()) return false;
    for (let d = 0; d < 7; d++) {
      const tag = new Date(weekStart); tag.setDate(weekStart.getDate() + d);
      if (!imBereich(tag)) continue;
      const k = _dayKeyOf(tag.getTime());
      if (modus.kraft && byDay[k]) return false;
      if (modus.lauf && laeufeTag[k]) return false;
    }
    return true;
  };

  // NUR DER PLAN im Gymplan-Detail (`dcal`, v562, Leonard-Wunsch): Jeder gewaehlte Wochentag
  // (`plan.wochentage`) im Zeitraum des Plans ist „geplant" (Umriss) — ausser in Rest Weeks.
  // Absolviertes, Verschobenes, Verpasstes und rote Wochen zeigt dieser Kalender bewusst NICHT;
  // er dient nur dem Planen. Ein Tipp nennt in der Fusszeile, was der PLAN vorsieht (v563).
  // v565: Dasselbe fuer den Laufkalender im Laufplan-Detail (`lcal`): Lauftage (`runDays`) als
  // offener Lauf-Umriss, der Wettkampftag des Plans golden.
  // v580: Mit eingeblendeten absolvierten Einheiten (`_kalIstAn`) zeichnet der Detailkalender
  // seine Tage wie die uebrigen Kalender.
  const nurPlan = _kalIstAn(id) ? null
                : id === 'dcal' ? DB.getPlans().find(p => p.id === editingPlanId)
                : id === 'lcal' ? DB.getRunPlans().find(p => p.id === editingRunPlanId) : null;
  const nurLauf = id === 'lcal';
  const nurPlanTage = !nurPlan ? [] : nurLauf ? (nurPlan.runDays || []) : _gymWochentage(nurPlan);
  const nurPlanRennen = nurLauf && nurPlan && nurPlan.raceDate ? _dayKeyOf(_calLokalTag(nurPlan.raceDate).getTime()) : null;
  const planZelle = (day) => {
    const ausserhalb = !imBereich(day);
    const wi = (day.getDay() + 6) % 7;
    const geplant = !ausserhalb && nurPlanTage.includes(wi) && (nurLauf || !_istRestWoche(nurPlan, day));
    const rennen = !ausserhalb && nurPlanRennen === _dayKeyOf(day.getTime());
    const cls = ['cal-day'];
    if (day.getMonth() % 2) cls.push('m-zwei');
    if (ausserhalb) cls.push('outside');
    if (geplant) cls.push(nurLauf ? 'run-planned' : 'planned');
    if (rennen) cls.push('wettkampf');
    if (day.getTime() === heute.getTime()) cls.push('today');
    const sport = nurLauf ? 'Lauf' : 'Gym';
    const label = `${day.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}, ${geplant ? sport + ' geplant' : 'kein ' + sport + ' geplant'}${rennen ? ', Wettkampf' : ''}`;
    if (ausserhalb) return `<span class="${cls.join(' ')}" aria-label="${label}"></span>`;
    const key = _dayKeyOf(day.getTime());
    return `<span class="${cls.join(' ')}" data-key="${key}" onclick="showCalDay('${key}','${id}')"
                  role="button" tabindex="0" aria-label="${label}"></span>`;
  };

  const tagZelle = (day, leereWoche) => {
    if (nurPlan) return planZelle(day);
    const key = _dayKeyOf(day.getTime());
    const entry = byDay[key];
    const future = day.getTime() > heute.getTime();
    const ausserhalb = !imBereich(day);
    // Flaeche = war laut damaligem Plan ein Trainingstag, Kern = tatsaechlich trainiert.
    const plan = _calPlanInfo(day, planIndex);
    const lauf = !ausserhalb && laeufeTag[key];
    // Eine geplante Einheit, die an einem ANDEREN Tag derselben Woche absolviert wurde, zeigt
    // KEINEN offenen Umriss mehr (01.10.2026, Leonard-Wunsch) — nur der Tag, an dem trainiert
    // wurde, traegt sein gefuelltes Zeichen. Offen bleibt, was wirklich nicht absolviert ist.
    const wi = (day.getDay() + 6) % 7;
    const ver = ausserhalb ? null : verschiebung(day);
    const gymVerschoben = !!(ver && !entry && ver.gym.planNachIst[wi] != null);
    // Ein UEBERSPRUNGENER Lauf behaelt seit v438 seinen Umriss — wie ein nicht eingehaltener.
    const laufGepl = !ausserhalb && laufGeplant[key]
      && !(ver && !lauf && ver.lauf.planNachLauf[wi] != null);
    const wettkampf = !ausserhalb && wettkampfTage[key];
    const cls = ['cal-day'];
    // Jeder zweite Monat traegt `m-zwei` — getoent wird er erst, wenn die Monatstrennung an ist
    // (`toggleCalMonate`, v510). Der Monatsindex wechselt auch ueber den Jahreswechsel (Dez 11 → Jan 0).
    if (day.getMonth() % 2) cls.push('m-zwei');
    if (ausserhalb) cls.push('outside');
    else if (leereWoche) cls.push('leer-woche');
    if (modus.kraft && plan.planned && !ausserhalb && !gymVerschoben) cls.push('planned');
    if (modus.kraft && entry && !ausserhalb) cls.push('done');
    if (lauf) cls.push('run');
    else if (laufGepl) cls.push('run-planned');
    if (wettkampf) cls.push('wettkampf');
    if (future) cls.push('future');
    if (day.getTime() === heute.getTime()) cls.push('today');
    const kraftZustand = entry
      ? (plan.planned ? 'geplant und trainiert' : 'zusaetzlich trainiert')
      : gymVerschoben ? 'an anderem Tag trainiert'
      : (plan.planned ? (day.getTime() >= heute.getTime() ? 'geplant' : 'geplant, nicht trainiert') : 'kein Gym geplant');
    const zustand = kraftZustand + (lauf ? ', gelaufen' : (laufGepl ? ', Lauf geplant' : ''))
      + (wettkampf ? ', Wettkampftag' : '') + (leereWoche && !ausserhalb ? ', Woche ohne Training' : '');
    return `<span class="${cls.join(' ')}"
                    data-key="${key}" onclick="showCalDay('${key}','${id}')"
                    role="button" tabindex="0"
                    aria-label="${day.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}, ${zustand}"></span>`;
  };

  let zellen = '';
  let monate = '';
  let letzterMonat = -1;
  for (let w = 0; w < z.wochen; w++) {
    const weekStart = new Date(start); weekStart.setDate(start.getDate() + w * 7);
    const monatsErster = _calMonatsErster(z, weekStart, w);
    const zeigeMonat = !!monatsErster && monatsErster.getMonth() !== letzterMonat;
    monate += zeigeMonat
      ? `<span class="cal-month an" role="button" tabindex="0" onclick="toggleCalMonate('${id}')"
               aria-label="Monate abheben">${monatsErster.toLocaleDateString('de-DE',{month:'short'})}</span>`
      : '<span class="cal-month"></span>';
    if (zeigeMonat) letzterMonat = monatsErster.getMonth();

    const leereWoche = nurPlan ? false : wocheOhneTraining(weekStart);
    zellen += '<div class="cal-week">';
    for (let d = 0; d < 7; d++) {
      const day = new Date(weekStart); day.setDate(weekStart.getDate() + d);
      zellen += tagZelle(day, leereWoche);
    }
    zellen += '</div>';
  }
  return { zellen, monate };
}

// Welcher Monat steht ueber der Spalte `w`? Die Beschriftung steht ueber der Spalte, in der der
// ERSTE des Monats liegt (Leonard-Wunsch 13.09.2026). Nur der Erste INNERHALB des Zeitraums
// zaehlt: Die erste Rasterwoche reicht in den Dezember davor, die letzte in den Januar danach —
// sonst stuende „Jan" zweimal da. Liefert das Datum des Monatsersten oder `null`.
function _calMonatsErster(z, weekStart, w) {
  for (let d = 0; d < 7; d++) {
    const tag = new Date(weekStart); tag.setDate(weekStart.getDate() + d);
    if (tag.getDate() === 1 && z.imBereich(tag)) return tag;
  }
  // In „Aktuell" beginnt der Zeitraum meist mitten im Monat — die ersten Spalten stuenden dann
  // ohne Beschriftung da. Die erste Spalte traegt deshalb den Monat des Planbeginns, sofern der
  // naechste Monatserste mindestens zwei Spalten weiter liegt (sonst ueberlappten die Namen).
  if (z.aktuell && w === 0) {
    const naechster = new Date(z.von.getFullYear(), z.von.getMonth() + 1, 1);
    if (_calSpalte(naechster, z.start) >= 2) return z.von;
  }
  return null;
}

// Kopfzeile: Titel (in der Farbe der Sportart), Zeitraum und Kennzahl.
function _calKopfSetzen(id, z) {
  const { modus, aktuell, jahr } = z;
  const kombi = modus.kraft && modus.lauf;
  const titelEl = document.getElementById(id === 'cal' ? 'cal-filter-btn' : id + '-titel');
  if (titelEl) {
    titelEl.textContent = modus.titel;
    // Als KLASSE, nicht als Inline-Farbe — sonst schlaege sie die Glas-Regel, die den Titel
    // im Transparenz-Modus weiss setzt. Im Gymplan-Detail (`dcal`) ist der Titel ein
    // Abschnittstitel und behaelt dessen Farbe.
    titelEl.classList.toggle('cal-titel-gym', id !== 'dcal' && modus.kraft && !modus.lauf);
    titelEl.classList.toggle('cal-titel-lauf', id !== 'dcal' && modus.lauf && !modus.kraft);
    // v580: In Gym-/Laufplan-Detail schaltet der Titel die absolvierten Einheiten ein und aus —
    // nur bei Plaenen, die schon begonnen haben (laufend oder abgeschlossen).
    if (id === 'dcal' || id === 'lcal') {
      const geht = _kalIstMoeglich(id);
      titelEl.classList.toggle('kal-ist-schalter', geht);
      titelEl.onclick = geht ? () => toggleKalIst(id) : null;
      if (geht) { titelEl.setAttribute('role', 'button'); titelEl.tabIndex = 0;
        titelEl.setAttribute('aria-pressed', _kalIstAn(id) ? 'true' : 'false');
        titelEl.title = _kalIstAn(id) ? 'Absolvierte Einheiten ausblenden' : 'Absolvierte Einheiten einblenden'; }
      else { titelEl.removeAttribute('role'); titelEl.removeAttribute('tabindex');
        titelEl.removeAttribute('aria-pressed'); titelEl.removeAttribute('title'); }
    }
  }
  // Der Wechsler zeigt nur den Zeitraum als Text — die Reihenfolge der Stufen steht in
  // `wechselCalJahr`.
  const jahrEl = document.getElementById(id + '-jahr');
  if (jahrEl) jahrEl.textContent = aktuell ? 'Aktuell' : String(jahr);

  const statsEl = document.getElementById(id + '-stats');
  if (!statsEl) return;
  // Jeder Teil traegt die Klasse SEINER Sportart (19.09.2026): Gefaerbt wird im CSS und nur in
  // `#ov-cal-card`; Trennpunkt und Serie bleiben in der Grundfarbe.
  const teil = (sport, text) => `<span class="cal-stat-${sport}">${escapeHtml(text)}</span>`;
  let kennzahl;
  if (aktuell) {
    // In „Aktuell" steht das VERHAELTNIS absolviert / geplant bis heute, je Sportart gegen ihren
    // eigenen laufenden Plan (`_calPlanStand`, Leonard-Wunsch 14.09.2026).
    const stand = (sport, plan) => teil(sport,
      _calPlanStandText(sport, _calPlanStand(sport, plan, z.von, z.heute), kombi));
    // v595 (Leonard-Wunsch): In der UEBERSICHT nur die Quote der Sportart(en), fuer die
    // tatsaechlich ein Plan laeuft — ohne Plan keine nackte Anzahl.
    const nurMitPlan = id === 'cal';
    kennzahl = [modus.kraft && (!nurMitPlan || z.aktPlaene.gym) ? stand('gym', z.aktPlaene.gym) : null,
                modus.lauf && (!nurMitPlan || z.aktPlaene.lauf) ? stand('lauf', z.aktPlaene.lauf) : null].filter(Boolean).join(' · ');
  } else if (id === 'cal') {
    // v595 (Leonard-Wunsch): Ohne laufenden Plan (bzw. in einer Jahresansicht) steht in der
    // Uebersicht oben rechts NICHTS.
    kennzahl = '';
  } else {
    // Im Jahr die Anzahl: Der Laufkalender zaehlt Laeufe, der Gymkalender Krafteinheiten samt
    // nachgetragener Tage; zeigt der Kalender BEIDE Sportarten, stehen beide Zahlen da.
    const imJahr = (datum) => Number(datum.slice(0, 4)) === jahr;
    const laeufe = DB.getRuns().filter(l => imJahr(l.date)).length;
    const laufText = `${laeufe} ${laeufe === 1 ? 'Lauf' : 'Läufe'}`;
    if (modus.kraft) {
      const einheiten = DB.getWorkouts().filter(w => new Date(w.startTs).getFullYear() === jahr).length
        + DB.getManualDays().filter(imJahr).length;
      kennzahl = teil('gym', `${einheiten} ${einheiten === 1 ? 'Gym Session' : 'Gym Sessions'}`)
        + (modus.lauf ? ' · ' + teil('lauf', laufText) : '');
    } else {
      kennzahl = teil('lauf', laufText);
    }
  }
  // v624 (Leonard-Wahl „Variante A"): Bleibt die Kennzahl der Uebersicht leer (kein Plan fuer die
  // gezeigte Sportart, Jahresansicht), war der Filter-Schalter unsichtbar und der Kalender liess
  // sich nicht mehr wechseln. Dann steht dort der Name des Filters als kleine Pille.
  if (id === 'cal' && !kennzahl) {
    kennzahl = `<span class="cal-filter-name">${_CAL_FILTER_NAME[_calFilter] || 'Gym + Lauf'}</span>`;
  }
  // Die Serie gehoert zu GENAU EINER Sportart und beschreibt den STAND VON HEUTE: nur im
  // Einzelkalender des Plan-Tabs und nur im laufenden Jahr (Leonard-Wuensche 06. und 14.09.2026).
  // v562: Im Gymplan-Detail (`dcal`) steht nur, wie viele Gym Sessions der Plan vorsieht.
  // v580: Absolvierte Einheiten eingeblendet → Verhaeltnis absolviert/geplant wie in „Aktuell".
  if ((id === 'dcal' || id === 'lcal') && _kalIstAn(id)) {
    const sport = id === 'dcal' ? 'gym' : 'lauf';
    statsEl.innerHTML = teil(sport, _calPlanStandText(sport,
      _calPlanStand(sport, sport === 'gym' ? z.aktPlaene.gym : z.aktPlaene.lauf, z.von, z.heute), false));
    return;
  }
  if (id === 'dcal') {
    const plan = z.aktPlaene.gym;
    let n = 0;
    if (plan) {
      const tage = _gymWochentage(plan);
      for (const d = new Date(z.von); d <= z.bis; d.setDate(d.getDate() + 1)) {
        if (tage.includes((d.getDay() + 6) % 7) && !_istRestWoche(plan, d)) n++;
      }
    }
    statsEl.innerHTML = teil('gym', `${n} ${n === 1 ? 'Gym Session' : 'Gym Sessions'} geplant`);
    return;
  }
  // v565: Im Laufplan-Detail (`lcal`) die Zahl der geplanten Laeufe.
  if (id === 'lcal') {
    const plan = z.aktPlaene.lauf;
    let n = 0;
    if (plan) for (const d = new Date(z.von); d <= z.bis; d.setDate(d.getDate() + 1)) {
      if ((plan.runDays || []).includes((d.getDay() + 6) % 7)) n++;
    }
    statsEl.innerHTML = teil('lauf', `${n} ${n === 1 ? 'Lauf' : 'Läufe'} geplant`);
    return;
  }
  const serie = (id === 'cal' || !z.istLaufendesJahr || kombi) ? 0
    : (modus.kraft ? getWeekStreak() : getRunWeekStreak());
  statsEl.innerHTML = kennzahl
    // v584 (Leonard-Wunsch): kurz „Serie 7W" statt „Serie 7 Wochen".
    + (serie > 0 ? ` · Serie ${serie}W` : '');
}

// ── Plan-Laufzeiten (Variante A + D, Leonard-Entscheidung 04.09.2026) ────────────
// Der Planname in einer Zeile UEBER dem Raster und ein farbiger Balken direkt darunter UND
// unter dem Raster. Zusammen klammern sie den Zeitraum ein, ohne die Kaestchen zu beruehren.
function _calPlanLaufzeitenZeichnen(id, card, z, masse) {
  const namenEl = document.getElementById(id + '-plannames');
  const spurenEl = document.getElementById(id + '-planlanes');
  const spurenObenEl = document.getElementById(id + '-planlanes-oben');
  if (!namenEl || !spurenEl || !spurenObenEl) return;
  const { modus } = z;

  const stuecke = _calPlanStuecke(z);
  const anzahl = stuecke.reduce((n, st) => Math.max(n, st.spur + 1), 0);
  const NAME_H = 15, NAME_GAP = 3, SPUR_H = 5, SPUR_GAP = 3;
  const stil = (st) => `left:${st.von * masse.spalte}px;width:${(st.bis - st.von + 1) * masse.spalte - masse.luecke}px`;
  const klasse = (st) => (st.typ === 'lauf' ? ' lauf' : '') + (st.p.archived ? ' archiviert' : '');

  // Zeigt der Kalender BEIDE Sportarten, bleiben die Namen weg (Leonard-Wunsch 04.09.2026):
  // Mit Gym- und Laufplaenen gleichzeitig standen bis zu vier Zeilen Text ueber dem Raster.
  const zeigtNamen = !(modus.kraft && modus.lauf);
  namenEl.innerHTML = zeigtNamen ? stuecke.map(st =>
    `<span class="cal-planname${klasse(st)}" style="${stil(st)};top:${st.spur * (NAME_H + NAME_GAP)}px"
           title="${escapeHtml(st.p.name || '')}">${escapeHtml(st.p.name || 'Plan')}</span>`).join('') : '';
  // v561: Im Gymplan-Detail (`dcal`) stehen statt des Plannamens die WOCHENNUMMERN des Plans
  // ueber den Spalten — dieselben „W1 … Wn" wie in der Chip-Reihe „Rest Weeks".
  if (id === 'dcal' || id === 'lcal') {
    const st = id === 'dcal' ? stuecke.find(x => x.typ === 'gym' && x.p.id === editingPlanId)
                             : stuecke.find(x => x.typ === 'lauf' && x.p.id === editingRunPlanId);
    if (st) {
      const erstMo = _laufWochenMontag(_calLokalTag(st.p.startDate));
      const rest = new Set(st.p.restWeeks || []);
      const labels = [];
      for (let sp = st.von; sp <= st.bis; sp++) {
        const mo = new Date(z.start); mo.setDate(mo.getDate() + sp * 7);
        const nr = Math.round((mo - erstMo) / WOCHE_MS) + 1;
        labels.push(`<span class="cal-planname cal-wnr${klasse(st)}${rest.has(nr) ? ' rest' : ''}" data-sp="${sp}" style="left:${sp * masse.spalte}px;width:${masse.spalte - masse.luecke}px;top:${st.spur * (NAME_H + NAME_GAP)}px">W${nr}</span>`);
      }
      namenEl.innerHTML = labels.join('');
    }
  }
  const balken = stuecke.map(st =>
    `<span class="cal-planspur${klasse(st)}" style="${stil(st)};top:${st.spur * (SPUR_H + SPUR_GAP)}px"></span>`).join('');
  spurenObenEl.innerHTML = balken;

  // REST WEEKS (v559, Leonard-Wunsch „Schriftzug Rest"): unter dem Gym-Balken steht in der
  // Spalte jeder Rest Week „Rest". Die Zeile kommt nur dazu, wenn eine im Bild ist.
  // v568: ebenso unter dem Lauf-Balken fuer die Rest Weeks eines Laufplans.
  const restHTML = [];
  stuecke.filter(st => (st.typ === 'gym' && modus.kraft) || (st.typ === 'lauf' && modus.lauf)).forEach(st => {
    (st.p.restWeeks || []).forEach(nr => {
      const mo = _laufWochenMontag(_calLokalTag(st.p.startDate)); mo.setDate(mo.getDate() + (nr - 1) * 7);
      const sp = _calSpalte(mo.getTime(), z.start);
      if (sp < st.von || sp > st.bis) return;
      restHTML.push(`<span class="cal-rest${st.typ === 'lauf' ? ' lauf' : ''}" style="left:${sp * masse.spalte}px;width:${masse.spalte - masse.luecke}px">Rest</span>`);
    });
  });
  spurenEl.innerHTML = balken + restHTML.join('');

  // Alle drei Zeilen sind absolut gefuellt und haetten sonst die Hoehe null. Die Wochentagsspalte
  // liegt ABSOLUT ueber dem Kalender und muss alles ueber dem Raster mitrechnen, sonst steht „Mo"
  // nicht mehr auf einer Linie mit der ersten Rasterzeile — daher `--cal-names-h`.
  const hNamen = (anzahl && zeigtNamen) ? anzahl * NAME_H + (anzahl - 1) * NAME_GAP : 0;
  const hBalken = anzahl ? anzahl * SPUR_H + (anzahl - 1) * SPUR_GAP : 0;
  namenEl.style.height = hNamen + 'px';
  namenEl.style.marginBottom = hNamen ? '3px' : '0';
  spurenObenEl.style.height = hBalken + 'px';
  spurenObenEl.style.marginBottom = anzahl ? '6px' : '0';
  // Die Beschriftung steht 3px unter den Balken (`.cal-rest { bottom: 0 }`, 13px hoch).
  spurenEl.style.height = (hBalken + (restHTML.length ? 16 : 0)) + 'px';
  spurenEl.style.marginTop = anzahl ? '7px' : '0';
  if (card) card.style.setProperty('--cal-names-h',
    (anzahl ? (hNamen ? hNamen + 3 : 0) + hBalken + 6 : 0) + 'px');
}

// Welche Plaene im Bild liegen, in welchen Spalten und in welcher Spur. Jede Sportart bekommt
// ihre eigene Spur, damit Gym und Lauf sich nie ueberlagern; ueberschneiden sich ZWEI Plaene
// derselben Sportart, oeffnet der zweite eine weitere Spur (einfaches Intervall-Packing).
function _calPlanStuecke(z) {
  const { modus, start, wochen } = z;
  const rasterEnde = new Date(start.getTime());
  rasterEnde.setDate(rasterEnde.getDate() + wochen * 7);
  rasterEnde.setMilliseconds(-1);
  const imBild = (p) => p && p.startDate
    && p.startDate <= rasterEnde.getTime() && (p.endDate || Infinity) >= start.getTime();
  const zeitraeume = [];
  if (modus.kraft) DB.getPlans().filter(imBild).forEach(p => zeitraeume.push({ p, typ: 'gym' }));
  if (modus.lauf)  DB.getRunPlans().filter(imBild).forEach(p => zeitraeume.push({ p, typ: 'lauf' }));
  zeitraeume.sort((a, b) => (a.typ === b.typ ? a.p.startDate - b.p.startDate : (a.typ === 'gym' ? -1 : 1)));

  const spuren = [];   // je Eintrag: { typ, bis }
  const stuecke = [];  // je Eintrag: { p, typ, von, bis, spur }
  zeitraeume.forEach(({ p, typ }) => {
    const von = Math.max(0, _calSpalte(p.startDate, start));
    const bis = Math.min(wochen - 1, _calSpalte(p.endDate || rasterEnde.getTime(), start));
    if (bis < von) return;
    let nr = spuren.findIndex(sp => sp.typ === typ && sp.bis < von);
    if (nr < 0) { nr = spuren.length; spuren.push({ typ, bis }); }
    else spuren[nr].bis = bis;
    stuecke.push({ p, typ, von, bis, spur: nr });
  });
  return stuecke;
}

// Beim ERSTEN Aufbau zum Beginn des laufenden Plans scrollen (13.09.2026, Leonard-Wunsch).
// Danach die Position des Nutzers HALTEN: `renderTrainingCalendar` laeuft bei jedem Tabwechsel
// erneut (ueber `_applyTabState`), und ein erneutes Setzen liess das Raster jedes Mal
// zurueckspringen (gemeldet 01.09.2026).
function _calScrollPositionieren(id, z, masse) {
  const scroller = document.getElementById(id + '-scroll');
  if (!scroller) return;
  if (!scroller.dataset.posMerker) {
    scroller.dataset.posMerker = '1';
    scroller.addEventListener('scroll', () => {
      if (_calPositioniert[id]) _calScrollPos[id] = scroller.scrollLeft;
    }, { passive: true });
  }
  requestAnimationFrame(() => {
    if (_calPositioniert[id]) { scroller.scrollLeft = _calScrollPos[id] || 0; return; }
    if (!scroller.clientWidth) return;   // im unsichtbaren Tab nicht messbar — spaeter erneut
    let ziel = Math.max(0, _calStartSpalte(z) * masse.spalte);
    // HEUTE muss sichtbar bleiben (Leonard-Entscheidung 13.09.2026): Ein 18-Wochen-Plan ist
    // breiter als die rund 10 sichtbaren Spalten. Liegt heute rechts ausserhalb, wird nur so
    // weit nachgeschoben, dass sein Kaestchen gerade hineinpasst.
    if (z.istLaufendesJahr) {
      const mindestens = _calSpalte(z.heute.getTime(), z.start) * masse.spalte + masse.zelle - scroller.clientWidth;
      if (ziel < mindestens) ziel = mindestens;
    }
    ziel = Math.max(0, Math.min(ziel, scroller.scrollWidth - scroller.clientWidth));
    scroller.scrollLeft = ziel;
    _calScrollPos[id] = ziel;
    _calPositioniert[id] = true;
    // KEIN `touch-action` hier. Der Versuch (01.09.2026) mit `pan-x` hat das Stocken nicht
    // behoben und nimmt in senkrecht scrollenden Tabs der Geste den Ausweg.
  });
}

// Wo faengt die Ansicht an? (13.09.2026, Leonard-Entscheidung)
// 1. Beim Beginn des laufenden Plans — JEDER Kalender folgt seiner Sportart: Gymkalender dem
//    Gymplan, Laufkalender dem Laufplan, der gemeinsame dem frueheren von beiden.
// 2. Liegt dieser Beginn nicht im angezeigten Jahr: Spalte des aktuellen Monats — aber nur im
//    laufenden Jahr, sonst gibt es keinen „aktuellen Monat".
// 3. Sonst der Jahresanfang. In „Aktuell" beginnt das Raster ohnehin beim Planbeginn.
function _calStartSpalte(z) {
  if (z.aktuell) return 0;
  const starts = [];
  if (z.modus.kraft) { const gp = getActivePlan(); if (gp && gp.startDate) starts.push(gp.startDate); }
  if (z.modus.lauf)  { const rp = runPlanAktiv(); if (rp && rp.startDate) starts.push(rp.startDate); }
  const planStart = starts.length ? Math.min(...starts) : null;
  if (planStart != null && new Date(planStart).getFullYear() === z.jahr) return _calSpalte(planStart, z.start);
  if (z.istLaufendesJahr) return _calSpalte(new Date(z.jahr, z.heute.getMonth(), 1).getTime(), z.start);
  return 0;
}

// Tippen auf ein Kästchen: Tag in der Fußzeile beschreiben.
// Setzt den Inhalt der Kalender-Fusszeile und faehrt ihre Hoehe weich nach (13.09.2026,
// Leonard-Wunsch): Aufklappen beim ersten Tipp, Zuklappen beim zweiten Tipp oder beim Tipp
// daneben, und beim Wechsel auf einen anderen Tag gleitet sie auf die neue Hoehe.
// Leerer Inhalt = zuklappen: Der ALTE Inhalt bleibt waehrend der Bewegung stehen und
// verschwindet erst am Ende (sonst schrumpfte eine leere Flaeche, und `:empty` blendete die
// Zeile sofort aus).
// TOKEN: Tippt man waehrend einer laufenden Bewegung erneut, bricht die alte ab und die neue
// beginnt an der AKTUELLEN Hoehe. Der Abschluss der alten Bewegung darf dann nichts mehr
// anfassen — sonst leerte ihr „am Ende leeren" den gerade neu gesetzten Inhalt.
function _calFussSetzen(el, html) {
  const token = (el._fussToken || 0) + 1;
  el._fussToken = token;
  const von = el.getBoundingClientRect().height;
  el.getAnimations().forEach(a => a.cancel());
  el.style.overflow = '';
  if (_bewegungReduziert() || !el.animate) { el.innerHTML = html; return; }
  const aufraeumen = (leeren) => () => {
    if (el._fussToken !== token) return;
    el.style.overflow = '';
    if (leeren) el.innerHTML = '';
  };
  if (!html) {
    // v566: die hervorgehobene Woche des Laufkalenders gehoert zur Fusszeile
    const karte = el.closest('.chart-card-v2');
    if (karte) karte.querySelectorAll('.wk-hl').forEach(x => x.classList.remove('wk-hl'));
    if (von < 1) { el.innerHTML = ''; return; }
    el.style.overflow = 'hidden';
    _boxFahren(el, von, 0, aufraeumen(true));
    return;
  }
  el.innerHTML = html;
  const bis = el.getBoundingClientRect().height;
  if (Math.abs(bis - von) < 1) return;
  el.style.overflow = 'hidden';
  _boxFahren(el, von, bis, aufraeumen(false));
}

// ── Absolvierte Einheiten im Detailkalender (v580, Leonard-Wunsch) ───────────────
// Gym- und Laufkalender in der Plan-Detailansicht zeigen sonst nur den PLAN. Bei Plaenen, die
// schon begonnen haben (laufend oder abgeschlossen), blendet ein Tipp auf den Abschnittstitel die
// tatsaechlich absolvierten Einheiten ein — Darstellung wie in den uebrigen Kalendern (gefuellt,
// verpasst rot, verschoben grau, rote Wochen), Kennzahl „absolviert/geplant", Fusszeile mit der
// Session bzw. dem Lauf. Startet beim Oeffnen des Plans ausgeblendet; nicht gespeichert.
const _kalIst = { dcal: false, lcal: false };
function _kalIstPlan(id) {
  return id === 'dcal' ? DB.getPlans().find(p => p.id === editingPlanId)
       : id === 'lcal' ? DB.getRunPlans().find(p => p.id === editingRunPlanId) : null;
}
function _kalIstMoeglich(id) {
  const p = _kalIstPlan(id);
  return !!(p && p.startDate && _planHatBegonnen(p, _calLokalTag(Date.now())));
}
function _kalIstAn(id) { return !!_kalIst[id] && _kalIstMoeglich(id); }
function toggleKalIst(id) {
  if (!_kalIstMoeglich(id)) return;
  _kalIst[id] = !_kalIst[id];
  const fuss = document.getElementById(id + '-detail');
  if (fuss) _calFussSetzen(fuss, '');
  renderTrainingCalendar(id, id === 'dcal' ? 'pd-cal-card' : 'lp-cal-card');
}

function showCalDay(key, id) {
  id = id || 'cal';
  const el = document.getElementById(id + '-detail');
  if (!el) return;
  const entry = buildCalendarData()[key];
  const [y, m, d] = key.split('-').map(Number);
  const dateStr = new Date(y, m-1, d).toLocaleDateString('de-DE', { weekday:'long', day:'numeric', month:'long' });
  const scope = document.getElementById(id + '-grid');
  if (scope) {
    const cell = scope.querySelector(`.cal-day[data-key="${key}"]`);
    // Ein ZWEITER Tipp auf denselben Tag raeumt die Beschreibung wieder weg
    // (Leonard-Wunsch 09.09.2026) — derselbe Weg hinein und hinaus. Gilt fuer alle
    // Kalender, weil beide dieselbe Funktion nutzen.
    if (cell && cell.classList.contains('sel')) {
      cell.classList.remove('sel');
      _calFussSetzen(el, '');
      return;
    }
    scope.querySelectorAll('.cal-day.sel').forEach(c => c.classList.remove('sel'));
    if (cell) cell.classList.add('sel');
  }
  // v563: Im Gymplan-Detail nennt die Fusszeile nur den PLAN — Gymtag (Tipp → Vorschau),
  // Rest Week oder „Kein Gym geplant". Absolviertes zeigt dieser Kalender bewusst nicht.
  // v566: Laufplan-Detail — die Fusszeile plant die Laeufe der WOCHE des angetippten Tags
  // (`_lcalFussHTML`). Ist sie schon offen, bleibt sie stehen: nur Markierung und Woche wechseln.
  if (id === 'lcal' && !_kalIstAn(id)) {
    const plan = DB.getRunPlans().find(p => p.id === editingRunPlanId);
    if (!plan || !plan.startDate) return;
    const tag = new Date(y, m-1, d);
    const wi = (tag.getDay() + 6) % 7;
    const woche = Math.round((_laufWochenMontag(tag) - _laufWochenMontag(_calLokalTag(plan.startDate))) / WOCHE_MS) + 1;
    const sc = document.getElementById('lcal-wochen-scroll');
    if (sc && sc._planId === plan.id && sc._montage && el.innerHTML) {
      el.querySelectorAll('.lp-einheit.gewaehlt').forEach(z => z.classList.remove('gewaehlt'));
      const zeile = el.querySelector(`.lp-einheit[data-woche="${woche}"][data-tag="${wi}"]`);
      if (zeile) zeile.classList.add('gewaehlt');
      if (woche - 1 !== sc._idx) _wocheAnfahren('lcal-wochen-scroll', sc._montage[woche - 1]);
      return;
    }
    _calFussSetzen(el, _lcalFussHTML(plan, woche, wi));
    _lcalWischEinrichten(plan, woche);
    return;
  }
  if (id === 'dcal' && !_kalIstAn(id)) {
    const plan = DB.getPlans().find(p => p.id === editingPlanId);
    const tag = new Date(y, m-1, d);
    const wi = (tag.getDay() + 6) % 7;
    let k = { zustand: 'leer', titel: 'Kein Gym geplant', sub: '' };
    if (plan && _gymWochentage(plan).includes(wi)) {
      if (_istRestWoche(plan, tag)) k = { zustand: 'leer', titel: 'Rest Week', sub: '' };
      else {
        const eintrag = (plan.weekPlan || [])[wi];
        const gt = eintrag && eintrag.planDayId ? resolvePlanDays(plan).find(t => t && t.id === eintrag.planDayId) : null;
        const n = gt ? (gt.exercises || []).length : 0;
        const saetze = gt ? (gt.exercises || []).reduce((a, e) => a + (e.targetSets || 0), 0) : 0;
        k = gt ? { zustand: 'offen', titel: escapeHtml(gt.name), sub: `geplant · ${n} ${n === 1 ? 'Übung' : 'Übungen'} · ${saetze} Sätze`,
                   tipp: `showGymtagVorschau('${gt.id}', ${tag.getTime()})` }
               : { zustand: 'offen', titel: 'Kein Gymtag gewählt', sub: 'geplant' };
      }
    }
    _calFussSetzen(el, `<div class="cal-detail-datum"><strong>${dateStr}</strong></div><div class="cal-kacheln">${_calKachel('gym', k)}</div>`);
    return;
  }
  // Neben dem Ergebnis auch nennen, was fuer den Tag vorgesehen war — sonst bliebe
  // unklar, ob ein leerer Tag ein Ruhetag oder eine ausgefallene Einheit ist.
  const planIndex = _calPlanIndex();
  const plan = _calPlanInfo(new Date(y, m-1, d), planIndex);
  // Im Lauf-Modus bleibt vom Trainingsteil nur das Datum stehen.
  const modus = _calModus(id);
  // Verschobene Einheiten derselben Woche (01.10.2026, Leonard-Wunsch): Der Plantag nennt den
  // Tag, an dem trainiert wurde, der Ist-Tag sagt „vorgezogen"/„nachgeholt" statt „zusätzlich".
  const wiTag = (new Date(y, m-1, d).getDay() + 6) % 7;
  const moTag = _laufWochenMontag(new Date(y, m-1, d));
  const gymVer = modus.kraft ? _calGymVerschiebungen(moTag, planIndex, buildCalendarData()) : { planNachIst: {}, istNachPlan: {} };
  const laufVer = modus.lauf ? runVerschiebungen(moTag) : { planNachLauf: {}, laufNachPlan: {} };
  // Zeile 1: Wochentag und Datum. Darunter ZWEI SPALTEN — links Gym, rechts Laufen
  // (Leonard-Wunsch 06.09.2026; vorher standen sie untereinander). Jede Spalte nennt entweder
  // die absolvierte Einheit (als Knopf zur Detailansicht) oder was fuer den Tag geplant war.
  // Zeigt der Kalender nur eine Sportart, bleibt die andere Spalte weg.
  const heute0 = new Date(); heute0.setHours(0, 0, 0, 0);
  const kommt = new Date(y, m-1, d).getTime() >= heute0.getTime();   // heute gilt bis Mitternacht als geplant (v638)

  // v523 (04.11.2026, Leonard-Wahl „Variante A" aus vier gezeichneten Vorschlaegen — B Zeilen wie
  // „Diese Woche", C farbige Pillen, D Tag-Symbol links): je Sportart eine KACHEL
  // (`_calKachel`): Kopf mit Zeichen und Sportart, darunter Titel und eine Zusatzzeile. Eine
  // Kachel mit Ziel ist als Ganzes ein Knopf. Zustand am Zeichen: gefuellt = erledigt, Umriss =
  // geplant, rot = verpasst, grau = verschoben/uebersprungen; ohne Einheit „leer".
  // ── Gym ──────────────────────────────────────────────────────────
  let gym = null;
  if (modus.kraft) {
    if (entry) {
      // Je Gym Session eine eigene Kachel, frueheste zuerst (v637; vorher oeffnete eine gemeinsame
      // Kachel nur die neueste). Nachgetragene Tage haben keine Session, nur ihren Namen.
      // v524 (Leonard-Wunsch): kein „vorgezogen"/„nachgeholt" mehr in der Kachel; „zusätzlich"
      // bleibt nur fuer eine Einheit, die keinen Plantag abdeckt.
      const zusatz = gymVer.istNachPlan[wiTag] == null && plan.known && !plan.planned ? 'zusätzlich' : '';
      gym = DB.getWorkouts().map((w, i) => ({ w, i })).filter(x => _dayKeyOf(x.w.startTs) === key).reverse()
        .map(({ w, i }) => {
          const anz = (w.exercises || []).length;
          return { zustand: 'erledigt', titel: escapeHtml(w.planDayName || 'Freies Training'),
            sub: [`${anz} ${anz === 1 ? 'Übung' : 'Übungen'}`, w.duration ? fmtDur(w.duration) : '', zusatz].filter(Boolean).join(' · '),
            tipp: `showHistDetail(${i})` };   // bestehende Detailansicht (`#modal-hist-detail`)
        });
      if (!gym.length) gym = { zustand: 'erledigt', titel: escapeHtml(entry.names.join(', ')), sub: zusatz };
    } else if (plan.planned && gymVer.planNachIst[wiTag] != null) {
      gym = { zustand: 'verschoben', titel: plan.name ? escapeHtml(plan.name) : 'Training', sub: '' };
    } else if (plan.planned) {
      gym = { zustand: kommt ? 'offen' : 'verpasst', titel: plan.name ? escapeHtml(plan.name) : 'Training',
              sub: kommt ? 'geplant' : 'nicht trainiert' };
    } else if (plan.known) {
      // Nur INNERHALB eines Plans — ohne abdeckenden Plan bleibt die Kachel weg.
      gym = { zustand: 'leer', titel: plan.rest ? 'Rest Week' : 'Kein Gym geplant', sub: '' };
    }
  }

  // ── Laufen ───────────────────────────────────────────────────────
  let lauf = null;
  let wkHTML = '';
  if (modus.lauf) {
    // Ein Wettkampf AUS EINEM PLAN nennt dessen Namen; ein eigenstaendiger (`ft_races`) hat
    // keinen, dort steht nur „Wettkampf". Der Plan hat Vorrang, falls beides auf denselben Tag faellt.
    const wk = DB.getRunPlans().find(p => p.raceDate && _dayKeyOf(p.raceDate) === key);
    if (wk) wkHTML = `<div class="cal-detail-run wettkampf">🏁 Wettkampf · ${escapeHtml(wk.name || 'Laufplan')}</div>`;
    else {
      const eigen = DB.getRaces().find(r => r.date === key);
      if (eigen) wkHTML = `<div class="cal-detail-run wettkampf">🏁 Wettkampf${eigen.name ? ' · ' + escapeHtml(eigen.name) : ''}</div>`;
    }
    const l = runNachTag()[key];
    const gepl = runGeplanteTage()[key];
    // Notiz-Marke (v440): bei einem Lauf die Notiz SEINER geplanten Einheit (auch vorgezogen/nachgeholt).
    const notizU = l ? (runGeplantFuerLauf(key) || {}).einheit : gepl && gepl.einheit;
    const notiz = notizU && notizU.note ? NOTIZ_ICON : '';
    if (l) {
      // Intervalltraining hat keine sinnvolle Strecke — dort Dauer und Maximalpuls.
      const hiit = l.art === 'hiit';
      const kmh = l.kmh || (l.km && l.minutes ? l.km / (l.minutes / 60) : 0);
      lauf = { zustand: 'erledigt',
               titel: (hiit ? `HIIT ${fmtMin(l.minutes)}` : fmtKm(l.km)) + notiz,
               sub: [hiit ? (l.maxHR ? `max. ${Math.round(l.maxHR)} bpm` : '') : fmtMin(l.minutes),
                     !hiit && kmh ? fmtPace(kmh) : ''].filter(x => x && x !== '–').join(' · '),
               tipp: `showRunDetail('${key}')` };
    } else if (gepl) {
      const u = gepl.einheit;
      const soll = u ? [u.km ? fmtKm(u.km) : null, u.minutes ? fmtMin(u.minutes) : null].filter(Boolean).join(' · ') : '';
      if (laufVer.planNachLauf[wiTag] != null) {
        // Verschoben: nur die Vorgabe, grau — „Lauf" stuende sonst doppelt (Kopf und Titel).
        lauf = { zustand: 'verschoben', titel: soll || 'Lauf', sub: '' };
      } else {
        lauf = { zustand: gepl.uebersprungen ? 'verschoben' : (kommt ? 'offen' : 'verpasst'),
                 titel: (soll || 'Lauf') + notiz,
                 sub: gepl.uebersprungen ? 'übersprungen' : (kommt ? 'geplant' : 'nicht gelaufen'),
                 // MIT NOTIZ oeffnet die Kachel das Fenster der Einheit (Vorgabe + Notiz, v443).
                 tipp: notiz ? `openRunSkip('${key}')` : '' };
      }
    } else if (_laufplanDeckt(key)) {
      // Gegenstueck zu „Kein Gym geplant": nur INNERHALB eines Laufplans.
      lauf = { zustand: 'leer', titel: 'Kein Lauf geplant', sub: '' };
    }
  }

  // Eine LEERE Kachel wird gar nicht erst gezeichnet; bleibt nur eine, nimmt sie die volle Breite.
  const gymKacheln = gym ? [].concat(gym).map(k => _calKachel('gym', k)) : [];
  const kacheln = [gymKacheln.length > 1 ? `<div class="cal-kachel-spalte">${gymKacheln.join('')}</div>` : gymKacheln[0], lauf && _calKachel('lauf', lauf)].filter(Boolean);
  const kachelHTML = kacheln.length ? `<div class="cal-kacheln">${kacheln.join('')}</div>` : '';

  _calFussSetzen(el, `<div class="cal-detail-datum"><strong>${dateStr}</strong></div>${wkHTML}${kachelHTML}`);
}

// Eine Kachel der Kalender-Fusszeile (v523). Mit Ziel ein <button>; `stopPropagation` ist Pflicht,
// sonst raeumt initCalendarDeselect die Beschreibung im selben Klick weg.
function _calKachel(sport, k) {
  const inhalt = `<span class="cal-kachel-kopf"><span class="cal-kachel-ic ${k.zustand}"></span>${sport === 'gym' ? 'Gym' : 'Lauf'}${k.tipp ? '<span class="cal-detail-chev">▾</span>' : ''}</span>
      <span class="cal-kachel-titel">${k.titel}</span>${k.sub ? `<span class="cal-kachel-sub">${k.sub}</span>` : ''}`;
  const cls = `cal-kachel ${sport} ${k.zustand}`;
  return k.tipp
    ? `<button type="button" class="${cls}" onclick="event.stopPropagation();${k.tipp}">${inhalt}</button>`
    : `<div class="${cls}">${inhalt}</div>`;
}

// Liegt der Tag in der Laufzeit eines Laufplans? Gegenstueck zu `plan.known` beim Gymplan —
// nur dort steht „Kein Lauf geplant", sonst bliebe die Spalte das halbe Jahr ueber gefuellt.
function _laufplanDeckt(key) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d).getTime();
  return DB.getRunPlans().some(p => p.startDate && p.endDate
    && t >= _calLokalTag(p.startDate).getTime() && t <= _calLokalTag(p.endDate).getTime());
}

// Muskel-Landkarte: zwei Silhouetten (vorne/hinten), deren Regionen nach Volumenanteil
// eingefärbt sind. Ersetzt die frühere Balkenliste — Ungleichgewichte sieht man als Bild
// schneller als in einer Rangliste. Die Zahlen stehen darunter als Legende.
// Vorne: Schultern, Brust, Bizeps, Bauch, Oberschenkel. Hinten: Rücken, Trizeps, Waden.
function muscleMapSvg(vol, maxVol) {
  // Anteil → Deckkraft der Muskelfarbe (0 = unbenutzt, grau)
  const fillFor = (m) => {
    const v = vol[m] || 0;
    if (!v || !maxVol) return { fill: 'var(--border)', op: 1 };
    const r = v / maxVol;
    const op = r >= 0.75 ? 1 : r >= 0.5 ? 0.78 : r >= 0.25 ? 0.55 : 0.32;
    return { fill: muscleColor(m), op };
  };
  const p = (m) => { const f = fillFor(m); return `fill="${f.fill}" fill-opacity="${f.op}"`; };

  const front = `<svg viewBox="0 0 100 190" class="mmap-svg" role="img" aria-label="Vorderansicht: eingefärbte Muskelgruppen">
    <circle cx="50" cy="15" r="10.5" fill="var(--border)"/>
    <rect x="35" y="28" width="30" height="8" rx="4" ${p('shoulders')}/>
    <rect x="19" y="31" width="12" height="12" rx="6" ${p('shoulders')}/>
    <rect x="69" y="31" width="12" height="12" rx="6" ${p('shoulders')}/>
    <rect x="34" y="38" width="32" height="25" rx="7" ${p('chest')}/>
    <rect x="19" y="45" width="11" height="26" rx="5.5" ${p('biceps')}/>
    <rect x="70" y="45" width="11" height="26" rx="5.5" ${p('biceps')}/>
    <rect x="36" y="65" width="28" height="26" rx="6" ${p('core')}/>
    <rect x="20" y="73" width="10" height="24" rx="5" fill="var(--border)"/>
    <rect x="70" y="73" width="10" height="24" rx="5" fill="var(--border)"/>
    <rect x="35" y="94" width="13" height="46" rx="6" ${p('legs')}/>
    <rect x="52" y="94" width="13" height="46" rx="6" ${p('legs')}/>
    <rect x="36" y="143" width="11" height="33" rx="5" ${p('legs')}/>
    <rect x="53" y="143" width="11" height="33" rx="5" ${p('legs')}/>
  </svg>`;

  const back = `<svg viewBox="0 0 100 190" class="mmap-svg" role="img" aria-label="Rückansicht: eingefärbte Muskelgruppen">
    <circle cx="50" cy="15" r="10.5" fill="var(--border)"/>
    <rect x="35" y="28" width="30" height="8" rx="4" ${p('shoulders')}/>
    <rect x="19" y="31" width="12" height="12" rx="6" ${p('shoulders')}/>
    <rect x="69" y="31" width="12" height="12" rx="6" ${p('shoulders')}/>
    <rect x="34" y="38" width="32" height="32" rx="7" ${p('back')}/>
    <rect x="19" y="45" width="11" height="26" rx="5.5" ${p('triceps')}/>
    <rect x="70" y="45" width="11" height="26" rx="5.5" ${p('triceps')}/>
    <rect x="36" y="72" width="28" height="19" rx="6" ${p('back')}/>
    <rect x="20" y="73" width="10" height="24" rx="5" fill="var(--border)"/>
    <rect x="70" y="73" width="10" height="24" rx="5" fill="var(--border)"/>
    <rect x="35" y="94" width="13" height="46" rx="6" ${p('legs')}/>
    <rect x="52" y="94" width="13" height="46" rx="6" ${p('legs')}/>
    <rect x="36" y="143" width="11" height="33" rx="5" ${p('legs')}/>
    <rect x="53" y="143" width="11" height="33" rx="5" ${p('legs')}/>
  </svg>`;

  return `<div class="mmap-figures">
    <div class="mmap-fig">${front}<span class="mmap-cap">Vorne</span></div>
    <div class="mmap-fig">${back}<span class="mmap-cap">Hinten</span></div>
  </div>`;
}

function muskelKarteHTML(vol) {   // '' ohne Volumen
  const values = MUSCLE_ORDER.map(m => vol[m] || 0);
  const maxVol = Math.max(0, ...values);
  if (!maxVol) return '';
  const legend = MUSCLE_ORDER.map(m => {
    const v = vol[m] || 0;
    const dim = v ? '' : ' mmap-legend-off';
    return `<div class="mmap-legend-row${dim}">
      <span class="mmap-dot" style="background:${v ? muscleColor(m) : 'var(--border)'}"></span>
      <span class="mmap-legend-name">${muscleName(m)}</span>
      <span class="mmap-legend-val">${v ? fmtVol(v) : '–'}</span>
    </div>`;
  }).join('');
  // Figuren links, Legende rechts daneben (Leonard-Wunsch 01.09.2026) — vorher stand die
  // Legende UNTER den Figuren, wodurch die Karte deutlich hoeher war als die
  // Volumenentwicklung daneben.
  return `<div class="mmap-body">${muscleMapSvg(vol, maxVol)}<div class="mmap-legend">${legend}</div></div>`;
}

function getAllPRs() {
  const ws = DB.getWorkouts();
  // Pro Übung alle Höchstgewichte je Einheit sammeln
  const histMap = {};
  ws.forEach(w => {
    w.exercises.forEach(ex => {
      if (!Array.isArray(ex.sets)) return;
      const id = ex.exId || ex.id;
      const maxW = _uebungMaxKg(ex, w);   // bewegte Last (v537)
      if (!maxW) return;
      if (!histMap[id]) histMap[id] = [];
      histMap[id].push({ name: ex.name, weight: maxW, date: w.startTs, sets: ex.sets });
    });
  });
  return Object.entries(histMap).map(([id, hist]) => {
    hist.sort((a,b) => b.weight - a.weight);
    const best = hist[0];
    const prev = hist.find(h => h.weight < best.weight);
    return { exId:id, name:uebungsName(id, best.name), weight:best.weight, prev: prev ? prev.weight : 0, date: best.date, sets: best.sets };
  }).sort((a,b) => b.weight - a.weight);
}

function prHTML(pr, number) {
  const ex = getEx(pr.exId);
  const muscleKey = ex ? ex.muscle : 'chest';
  const num = number || 1;
  const valColor = muscleColor(muscleKey);
  // Unter dem Namen steht nichts mehr: Die Steigerung „(+5 kg)" fiel am 04.10.2026, der
  // Verlauf „45 → 50 kg" am 23.10.2026 (v459, beides Leonard-Wunsch).
  return `<div class="pr-v2-row mit-fig" style="--mc:${valColor}" data-ft="pr" data-id="${escapeHtml(pr.exId)}" data-ts="${pr.date || 0}" role="button">
    <div class="pr-v2-num">${num}</div>
    ${figKleinHTML(pr.exId, 'liste-fig', true)}
    <div>
      <div class="pr-v2-name">${escapeHtml(pr.name)}</div>
    </div>
    <div class="pr-v2-val" style="color:${valColor}">${fmtKg(pr.weight)}${kgZusatz(pr.exId)}</div>
    <span class="pr-v2-arrow">›</span>
  </div>`;
}

// Öffnet die Einheit, in der die Bestleistung aufgestellt wurde (nicht die neueste mit
// dieser Übung) — nur dann zeigt die hervorgehobene Übung auch wirklich den Bestwert.
function showHistDetailForEx(exId, bestTs) {
  const ws = DB.getWorkouts();
  const hatUebung = w => w.exercises.some(e => (e.exId || e.id) === exId);
  let idx = bestTs ? ws.findIndex(w => w.startTs === bestTs && hatUebung(w)) : -1;
  if (idx < 0) idx = ws.findIndex(hatUebung);
  if (idx >= 0) showHistDetail(idx, exId);
}

// Schwerster Satz einer Übung innerhalb einer Einheit (0 = kein Gewicht eingetragen).
function _maxGewicht(ex, w) { return _uebungMaxKg(ex, w); }   // bewegte Last (v537)

// Höchstgewicht derselben Übung in der letzten Einheit DAVOR. ws ist neueste-zuerst,
// ältere Einheiten stehen also HINTER abIndex. null = die Übung war vorher nie dabei.
function _maxDerVorherigenEinheit(ws, abIndex, exId) {
  for (let k = abIndex + 1; k < ws.length; k++) {
    const ex = (ws[k].exercises || []).find(e => (e.exId || e.id) === exId);
    if (!ex) continue;
    const m = _maxGewicht(ex, ws[k]);
    if (m > 0) return m;
  }
  return null;
}


function showHistDetail(i, highlightExId) {
  const ws = DB.getWorkouts();
  const w = ws[i];
  if (!w) return;
  document.getElementById('hist-detail-title').textContent =
    `${_einheitName(w, DB.getTrainingDays())} — ${fmtDate(w.startTs)}`;

  // PR-Marker pro Übung (gewichtsbasiert).
  const prByExId = {};
  (w.prs || []).forEach(p => { prByExId[p.exId] = p; });

  const uebungen = w.exercises || [];
  const saetze = uebungen.reduce((n, ex) => n + (Array.isArray(ex.sets) ? ex.sets.length : 0), 0);
  // v525 (04.11.2026, Leonard-Wahl „Variante A" aus vier gezeichneten Vorschlaegen — B Mini-
  // Tabellen, C Highlights zuerst, D heute gegen letztes Mal): KOPF wie in der Laufdetailansicht
  // (`.rd-kopf`, hier im Verlauf des Gym-Knopfs): Volumen gross samt Veraenderung zur letzten
  // Gym Session DESSELBEN Gymtags, darunter Dauer, Saetze und Uebungen.
  const vol = calcVolume(w);
  const vorige = w.planDayId ? ws.slice(i + 1).find(x => x.planDayId === w.planDayId) : null;
  const vorVol = vorige ? calcVolume(vorige) : 0;
  let trend = '';
  if (vorVol > 0) {
    const pct = Math.round((vol - vorVol) / vorVol * 100);
    trend = `${pct > 0 ? '+' : pct < 0 ? '−' : '±'}${Math.abs(pct)} %`;
  }
  const zeile = [w.duration ? fmtDur(w.duration) : '', `${saetze} ${saetze === 1 ? 'Satz' : 'Sätze'}`,
                 `${uebungen.length} ${uebungen.length === 1 ? 'Übung' : 'Übungen'}`].filter(Boolean).join(' · ');
  const kopf = `<div class="rd-kopf gym">
      <span class="rd-kopf-etikett">Volumen</span>
      <div class="rd-kopf-reihe">
        <span class="rd-kopf-wert">${fmtVol(vol)}</span>
        ${trend ? `<span class="rd-kopf-zeile">${trend}</span>` : ''}
      </div>
      <span class="rd-kopf-zeile">${zeile}</span>
    </div>`;

  // JE UEBUNG EINE KARTE (seit v552 hell in der Muskelgruppenfarbe getoent, Saetze als weisse
  // Chips): Name (+ PR), Saetze, rechts die
  // Veraenderung des schwersten Satzes zur letzten Gym Session mit dieser Uebung. Ein Tipp klappt
  // Notiz und Verlaufsdiagramm auf (`toggleHdZeile`).
  const zeilen = uebungen.map((ex, idx) => {
    const id = ex.exId || ex.id;
    const exData = getEx(id);
    const tint = muscleBg(exData ? exData.muscle : 'chest');
    const sets = Array.isArray(ex.sets) ? ex.sets : [];
    const jetzt = _maxGewicht(ex, w), vorher = _maxDerVorherigenEinheit(ws, i, id);
    let delta = '';
    if (jetzt && vorher === null) delta = '<span class="hd-zeile-delta neu">neu</span>';
    else if (jetzt) {
      const d = Math.round((jetzt - vorher) * 100) / 100;
      if (d > 0) delta = `<span class="hd-zeile-delta up">▲ +${fmtKg(d)} kg</span>`;
      else if (d < 0) delta = `<span class="hd-zeile-delta down">▼ ${fmtKg(d)} kg</span>`;
    }
    const offen = highlightExId && id === highlightExId;
    return `<div class="hd-zeile${offen ? ' offen hd-zeile-hl' : ''}" style="background:${tint}">
      <button type="button" class="hd-zeile-kopf" onclick="toggleHdZeile(this)" aria-expanded="${offen ? 'true' : 'false'}">
        ${figKleinHTML(id, 'liste-fig')}
        <span class="hd-zeile-text">
          <span class="hd-zeile-name">${escapeHtml((exData && exData.name) || ex.name || '')}${prByExId[id] ? '<span class="hd-pr">PR</span>' : ''}</span>
          ${_hdSatzChips(sets)}
        </span>
        ${delta}
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </button>
      <div class="hd-zeile-mehr">
        ${ex.notes ? `<div class="hd-note">${escapeHtml(ex.notes)}</div>` : ''}
        ${exChartHTML(id, `hd-chart-${idx}`)}
      </div>
    </div>`;
  }).join('');

  document.getElementById('hist-detail-body').innerHTML =
    kopf + `<div class="hd-liste">${zeilen}</div>` +
    `<button class="btn btn-danger btn-full" style="margin-top:18px" onclick="deleteSession(${i})">🗑 Gym Session löschen</button>`;
  openModal('modal-hist-detail');
  _renderHdCharts();
}

// v552 (Leonard-Wahl „Variante B ohne gefuellte Saetze"): Saetze einer Uebung als weisse Chips
// in Reihenfolge Wiederholungen × Gewicht — so wird der Satz gesprochen („8 × 92").
function _hdSatzChips(sets) {
  return `<span class="hd-zeile-saetze">${sets.map(s =>
    `<span class="hd-satz">${s.weight ? `${s.reps || '–'} × ${s.weight}` : `${s.reps || '–'} Wdh.`}</span>`).join('')}</span>`;
}

// v526 (07.11.2026, Leonard-Wunsch): Vorschau eines noch ANSTEHENDEN Gymtags im selben Fenster
// wie die Detailansicht einer Gym Session — gleicher Kopf, gleiche Zeilen, gleiches Aufklappen
// (Verlaufsdiagramm). Die Saetze zeigen, was die Gym Session beim Start vorschlaegt
// (`displaySetsForPe`: Anzahl aus dem Gymtag, Werte aus der letzten Gym Session). Kein Loeschen.
function showGymtagVorschau(dayId, ts) {
  let tag = DB.getTrainingDays().find(t => t.id === dayId);
  if (!tag) _calPlanIndex().some(p => (tag = (p.days || []).find(t => t && t.id === dayId)));
  if (!tag) return;
  document.getElementById('hist-detail-title').textContent = `${tag.name} — ${fmtDate(ts)}`;
  const uebungen = tag.exercises || [];
  const saetze = uebungen.reduce((n, pe) => n + peSets(pe).length, 0);
  const dauern = DB.getWorkouts().filter(w => w.planDayId === dayId && w.duration).map(w => w.duration);
  const zeile = [`${saetze} ${saetze === 1 ? 'Satz' : 'Sätze'}`,
                 dauern.length ? 'Ø ' + fmtDur(Math.round(dauern.reduce((a, b) => a + b, 0) / dauern.length)) : '']
                 .filter(Boolean).join(' · ');
  const kopf = `<div class="rd-kopf gym">
      <span class="rd-kopf-etikett">Geplant</span>
      <div class="rd-kopf-reihe">
        <span class="rd-kopf-wert">${uebungen.length} ${uebungen.length === 1 ? 'Übung' : 'Übungen'}</span>
      </div>
      <span class="rd-kopf-zeile">${zeile}</span>
    </div>`;
  const zeilen = uebungen.map((pe, idx) => {
    const id = pe.exId || pe.id;
    const exData = getEx(id);
    const tint = muscleBg(exData ? exData.muscle : 'chest');
    const sets = displaySetsForPe(pe, getLastExData(id));
    return `<div class="hd-zeile" style="background:${tint}">
      <button type="button" class="hd-zeile-kopf" onclick="toggleHdZeile(this)" aria-expanded="false">
        ${figKleinHTML(id, 'liste-fig')}
        <span class="hd-zeile-text">
          <span class="hd-zeile-name">${escapeHtml((exData && exData.name) || pe.name || '')}</span>
          ${_hdSatzChips(sets)}
        </span>
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </button>
      <div class="hd-zeile-mehr">
        ${pe.notes ? `<div class="hd-note">${escapeHtml(pe.notes)}</div>` : ''}
        ${exChartHTML(id, `hd-chart-${idx}`)}
      </div>
    </div>`;
  }).join('');
  document.getElementById('hist-detail-body').innerHTML = kopf + (zeilen
    ? `<div class="hd-liste">${zeilen}</div>`
    : '<div class="hd-note">Dieser Gymtag hat noch keine Übungen.</div>');
  openModal('modal-hist-detail');
  _renderHdCharts();
}

// ── Verlaufsdiagramme in der Einheiten-Detailansicht ────────────────────────────
// Eine Instanz je Uebung; alle zusammen verwaltet, weil sie beim Umschalten des Modus
// und beim Auf-/Zuklappen gemeinsam neu gezeichnet werden.
let _hdCharts = [];
function _renderHdCharts() {
  _hdCharts.forEach(c => c.destroy());
  _hdCharts = [];
  // Nur die Diagramme AUFGEKLAPPTER Uebungen (v525) — ein verstecktes Canvas hat keine Breite.
  document.querySelectorAll('#hist-detail-body .hd-zeile.offen .ex-chart-block canvas').forEach(cv => {
    const chart = _zeichneExDiagramm(cv, cv.dataset.ex);
    if (chart) _hdCharts.push(chart);
  });
}

// Eine Uebung der Detailansicht auf- bzw. zuklappen (v525): gleiche Bewegung wie „Heute" in der
// Uebersicht (`_boxFahren`, 200ms, Token `_klappNr`). Beim Aufklappen wird ZUERST gezeichnet
// (das Canvas braucht eine Breite), beim Zuklappen faellt `.offen` erst am Ende.
function toggleHdZeile(btn) {
  const zeile = btn.closest('.hd-zeile');
  const mehr = zeile && zeile.querySelector('.hd-zeile-mehr');
  if (!mehr) return;
  const auf = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', String(auf));
  const nr = (mehr._klappNr || 0) + 1;
  mehr._klappNr = nr;
  const von = zeile.classList.contains('offen') ? mehr.getBoundingClientRect().height : 0;
  mehr.getAnimations().forEach(a => a.cancel());
  zeile.classList.add('offen');
  if (auf) _renderHdCharts();
  const voll = mehr.getBoundingClientRect().height;
  const fertig = () => {
    if (mehr._klappNr !== nr) return;
    mehr.style.overflow = '';
    zeile.classList.toggle('offen', auf);
  };
  if (_bewegungReduziert() || !mehr.animate) { fertig(); return; }
  mehr.style.overflow = 'hidden';
  _boxFahren(mehr, von, auf ? voll : 0, fertig);
}

function deleteSession(i) {
  const ws = DB.getWorkouts();
  const w = ws[i];
  if (!w) return;
  const dayName = _einheitName(w, DB.getTrainingDays());
  const dateStr = fmtDate(w.startTs);
  // Erst hist-detail-Modal schließen, dann confirmAction öffnen (z-index/DOM-Order-Schutz)
  closeModal('modal-hist-detail');
  setTimeout(() => {
    confirmAction(
      'Gym Session löschen?',
      `${dayName} vom ${dateStr} wirklich löschen? Volumen und Bestleistungen werden neu berechnet.`,
      () => {
        withUndo('Gym Session gelöscht', () => {
          DB.saveWorkouts(DB.getWorkouts().filter((x, j) => j !== i)); // löst markLocalChange aus
          trashPut('workout', `${dayName} · ${dateStr}`, w);
        }, () => _seiteZeichnen(currentScreen));
        // Aktuellen Screen neu rendern, damit Stats/Charts/Listen aktualisiert werden
        _seiteZeichnen(currentScreen);
      },
      { danger: true, confirmLabel: 'Löschen' }
    );
  }, 80);
}

// ═══════════════════════════════════════════════
// SCREEN: MEHR
// ═══════════════════════════════════════════════

 // Toggle für die kollabierbare "Andere Trainingstage"-Sektion

// ── Koerpergewicht (v537) — siehe „Unterstuetzte Uebungen" bei `calcVolume`. ──
// Nach dem Neustart durch `updateJetzt` (v657): zurueck in die Einstellungen, der Knopf zeigt das Ergebnis.
async function _updateErgebnisZeigen() {
  let ziel = null;
  try { ziel = sessionStorage.getItem('ft_update_ziel'); sessionStorage.removeItem('ft_update_ziel'); } catch {}
  if (!ziel) return;
  showScreen('mehr');
  const knopf = document.getElementById('version-btn');
  knopf.classList.add('dreht');
  _fortSchritt('version', 1);
  // `ready` kommt nie, wenn die Installation scheitert — deshalb mit Frist.
  const fertig = await Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(r => setTimeout(() => r(false), 30000))]);
  const da = fertig && await caches.has(ziel).catch(() => false);
  knopf.classList.remove('dreht');
  renderAppVersion();
  _fortEnde('version', da);
  if (currentScreen === 'mehr') _knopfErgebnis('version-btn', da ? 'ok' : 'fehler');
}

function saveKoerpergewicht(wert) {
  const v = parseFloat(String(wert || '').replace(',', '.'));
  if (String(wert || '').trim() === '') { _speicherSchreiben('ft_koerpergewicht', ''); showToast('Körpergewicht entfernt'); }
  else if (!(v > 20 && v < 400)) { showToast('Bitte ein Gewicht in kg eingeben'); }
  else { _speicherSchreiben('ft_koerpergewicht', Math.round(v * 10) / 10); showToast(`Körpergewicht: ${fmtKg(v)} kg`); }
  _kgFeldZeichnen();
  _stillstandCache.roh = null;
}
function _kgFeldZeichnen() {
  const f = document.getElementById('koerpergewicht-feld');
  if (f && document.activeElement !== f) f.value = koerpergewicht() ? fmtKg(koerpergewicht()) : '';
}
// Nach dem Anlegen einer unterstuetzten Uebung: ohne Koerpergewicht laesst sich nichts rechnen.
function _kgNachfragen() {
  if (koerpergewicht() || !DB.getExercises().some(e => e.assisted)) return;
  setTimeout(() => promptForName('Dein Körpergewicht in kg', '', v => saveKoerpergewicht(v)), 260);
}

function renderMehr() {
  _altlastenZeileZeigen();
  renderAppVersion();
  _kgFeldZeichnen();
  // Einstellungen-Overlay: Cloud-Sync, Papierkorb, Daten & Sicherheit.
  // Gymplan-Daten/Wochenplan/Trainingstage sind in den Plan-Detail-Screen umgezogen.
  renderGoogleKonto();
  renderDriveStatus();
  renderRunSourceCard();
  healthRahmenLaden();            // falls noch nicht vorgeladen: die Karte braucht seinen Stand
  _healthNachricht({ fittrack: 'stand-anfrage' });
  renderHealthDaten();
  renderTrash();
  // „noch N min" beim Google-Konto laeuft mit, solange die Seite offen ist.
  clearInterval(_kontoTakt);
  _kontoTakt = setInterval(() => {
    if (currentScreen !== 'mehr') { clearInterval(_kontoTakt); return; }
    renderGoogleKonto();
  }, 30000);
}
let _kontoTakt = null;
const _NEU_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>';
// „heute, 09:14" · „gestern, 21:40" · „12.12.2026, 08:05"
function _standText(ms) {
  const d = new Date(ms), gestern = new Date(); gestern.setDate(gestern.getDate() - 1);
  const zeit = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  const tag = _dayKeyOf(ms) === _dayKeyOf(Date.now()) ? 'heute' : _dayKeyOf(ms) === _dayKeyOf(gestern.getTime()) ? 'gestern'
    : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${tag}, ${zeit}`;
}
// Zeile „Gesundheitsdaten" bzw. „Laufdaten": Stand, Meldung, Symbol zum Aktualisieren (dreht beim Lesen).
// Ergebnis der Aktualisieren-Knoepfe (v657): gruen/rot, sobald ein ANGETIPPTER Abruf fertig ist; gilt,
// bis die Einstellungen verlassen werden (`_knopfErgebnisseLeeren` in showScreen).
let _laufGeklappt = false, _driveTipp = false;
function _knopfErgebnis(id, stand) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.toggle('ok', stand === 'ok');
  el.classList.toggle('fehler', stand === 'fehler');
}
// Fortschritt (v658): Der angetippte Knopf fuellt sich von links nach rechts gruen. Die Schritte sind echt
// (`_fortSchritt` an jeder Stelle, die wirklich erreicht ist); WAEHREND eines Schritts meldet Google nichts,
// dort laeuft die Fuellung nach der Dauer, die er zuletzt gebraucht hat (`ft_abruf_dauer`), und bleibt vor
// seinem Ende stehen, wenn er laenger dauert. Je Schritt: Fuellstand am Ende, Dauer beim ersten Mal in ms.
const _FORT = {
  drive:   { id: 'drive-sync-btn', schritte: [[.1, 1500], [.4, 1000], [.97, 2000]] },     // Anmeldung, Suchen, Uebertragen
  health:  { id: 'health-btn',     schritte: [[.06, 1500], [.72, 12000], [.97, 2500]] },  // Anmeldung, Import, Lesen
  run:     { id: 'run-btn',        schritte: [[.1, 1500], [.4, 700], [.97, 1200]] },      // Anmeldung, Blattname, Werte
  version: { id: 'version-btn',    schritte: [[.3, 600], [.97, 4000]] },                  // Server fragen, Dateien laden
};
const _fort = {};      // laufende: { nr, seit, dauer, wert, ende }
let _fortTimer = null;
function _fortDauern() { try { return JSON.parse(localStorage.getItem('ft_abruf_dauer')) || {}; } catch { return {}; } }
function _fortMerken(key) {
  const f = _fort[key];
  if (!f || !f.nr) return;   // die Anmeldung haengt vom Nutzer ab
  const alle = _fortDauern(), k = key + f.nr, ms = Math.max(400, Date.now() - f.seit);
  alle[k] = Math.round(alle[k] ? (alle[k] + ms) / 2 : ms);
  try { localStorage.setItem('ft_abruf_dauer', JSON.stringify(alle)); } catch {}
}
function _fortSchritt(key, nr) {
  const s = _FORT[key].schritte, alt = _fort[key];
  if (alt && alt.nr < nr) _fortMerken(key);
  _fort[key] = { nr, seit: Date.now(), dauer: _fortDauern()[key + nr] || s[nr][1], wert: alt ? alt.wert : nr ? s[nr - 1][0] : 0, ende: false };
  if (!_fortTimer) _fortTimer = setInterval(_fortTakt, 100);
  _fortZeichnen(key);
}
// ok = true: rasch voll laufen lassen, dann bleibt der Knopf gruen; sonst Fuellung sofort weg.
function _fortEnde(key, ok) {
  if (!_fort[key]) return;
  if (ok) { _fortMerken(key); _fort[key].ende = true; return; }
  delete _fort[key];
  _fortZeichnen(key);
}
function _fortTakt() {
  for (const key of Object.keys(_fort)) {
    const f = _fort[key], s = _FORT[key].schritte;
    const ab = f.nr ? s[f.nr - 1][0] : 0, p = (Date.now() - f.seit) / f.dauer;
    const ziel = f.ende ? 1 : ab + (s[f.nr][0] - ab) * (p < 1 ? .9 * p : 1 - .1 * Math.exp(1 - p));
    f.wert = Math.max(f.wert, f.wert + (ziel - f.wert) * .45);
    if (f.ende && f.wert > .985) delete _fort[key];
    _fortZeichnen(key);
  }
  if (!Object.keys(_fort).length) { clearInterval(_fortTimer); _fortTimer = null; }
}
function _fortZeichnen(key) {
  const el = document.getElementById(_FORT[key].id), f = _fort[key];
  if (!el) return;
  el.classList.toggle('laeuft', !!f);
  el.classList.toggle('halb', !!f && f.wert > .5);
  if (f) el.style.setProperty('--fort', f.wert.toFixed(3)); else el.style.removeProperty('--fort');
}
function _knopfErgebnisseLeeren() {
  _laufGeklappt = false;
  if (!_fort.drive) _driveTipp = false;
  if (!_healthLaedt) _healthMeldung = null;
  _knopfErgebnis('drive-sync-btn'); _knopfErgebnis('version-btn');
}
function _mehrDatenZeile(id, name, wert, gelesen, meldung, laedt, aktion, trenner = ' · ') {
  const stand = laedt ? ' dreht' : !meldung ? '' : meldung.ok ? ' ok' : ' fehler';
  return `<span class="mehr-row-text">
      <span class="mehr-row-label">${name}</span>
      <span class="mehr-row-sub">${laedt ? 'Wird gelesen …' : [wert, gelesen].filter(Boolean).join(trenner)}</span>
      ${meldung && meldung.text && !laedt ? `<span class="mehr-row-sub ${meldung.ok ? 'ok' : 'fehler'}">${escapeHtml(meldung.text)}</span>` : ''}
    </span>
    <button class="mehr-knopf${stand}" id="${id}" onclick="${aktion}" aria-label="${name} aktualisieren" ${laedt ? 'disabled' : ''}>${_NEU_SVG}</button>`;
}
// Fach unter einer Zeile auf- und zuklappen (v655). Hoehen ueber `offsetHeight`: Die Seite steht unter
// `zoom`, `getBoundingClientRect` misst dort in anderen Pixeln, als `height` sie versteht.
function mehrFach(knopf) {
  const fach = document.getElementById(knopf.getAttribute('aria-controls'));
  const auf = knopf.getAttribute('aria-expanded') !== 'true';
  if (auf && fach.id === 'drive-debug') renderDriveDebug();
  const von = fach.offsetHeight, nr = fach._klappNr = (fach._klappNr || 0) + 1;
  knopf.setAttribute('aria-expanded', String(auf));
  if (fach.getAnimations) fach.getAnimations().forEach(a => a.cancel());
  fach.hidden = false;
  if (_bewegungReduziert() || !fach.animate) { fach.hidden = !auf; return; }
  fach.style.overflow = 'hidden';
  _boxFahren(fach, von, auf ? fach.offsetHeight : 0, () => {
    if (nr !== fach._klappNr) return;
    fach.style.overflow = ''; fach.hidden = !auf;
  });
}
function _mehrFachZu(knopf) {
  const fach = document.getElementById(knopf.getAttribute('aria-controls'));
  fach._klappNr = (fach._klappNr || 0) + 1;
  knopf.setAttribute('aria-expanded', 'false');
  fach.style.overflow = ''; fach.hidden = true;
}

// ═══════════════════════════════════════════════
// SCREEN: TRAININGSPLÄNE (Liste + Detail)
// ═══════════════════════════════════════════════

// Ist der Plan BEENDET, also sein letzter Tag vorbei? Gerechnet in KALENDERTAGEN, nicht in
// Millisekunden: Der Gymplan speichert sein Ende als UTC-Mitternacht (in Mitteleuropa 02:00 des
// letzten Tags), der Laufplan als lokale Mitternacht — `_calLokalTag` macht aus beidem denselben
// Kalendertag. Ein Vergleich mit `Date.now()` hielte den Gymplan schon am Morgen seines letzten
// Tags fuer beendet.
function _planBeendet(p) {
  return !!p && _planIstVorbei(p, _calLokalTag(Date.now()));
}

// BEENDETE PLAENE WANDERN VON SELBST INS ARCHIV — Gym- UND Laufplaene, sobald ihr letzter Tag
// vorbei ist (18.09.2026, Leonard-Wunsch). Vorher nur Gymplaene und erst 30 Tage nach dem Ende;
// Laufplaene gar nicht.
// Laeuft beim App-Start und vor dem Zeichnen beider Planlisten — auch eine App, die ueber
// Mitternacht offen bleibt, holt es beim naechsten Blick in die Liste nach.
// NUR EINMAL JE ENDDATUM (`autoArchivEnde`): Holt man einen beendeten Plan von Hand aus dem
// Archiv, darf er nicht beim naechsten Zeichnen sofort zurueckwandern — beim Gymplan legt das
// Zurueckholen sogar frische Kopien seiner Trainingstage an, jeder Rueckfall haette also neue
// Tage erzeugt. Verschiebt man das Ende und ist auch das neue vorbei, wird wieder archiviert.
// Der Gymplan friert beim Archivieren seine Tage ein (Snapshot, Tag-Modell v2) — genau wie beim
// Archivieren von Hand, damit der Rueckblick nicht von spaeteren Aenderungen der Tage abhaengt.
function autoArchivBeendetePlaene() {
  const ziehen = (liste, einfrieren) => {
    let geaendert = false;
    for (const p of liste) {
      if (p.archived || !_planBeendet(p) || p.autoArchivEnde === p.endDate) continue;
      if (einfrieren) p.archivedDays = JSON.parse(JSON.stringify(resolvePlanDays(p)));
      p.archived = true;
      p.autoArchivEnde = p.endDate;
      geaendert = true;
    }
    return geaendert;
  };
  const plaene = DB.getPlans();
  if (ziehen(plaene, true)) DB.savePlans(plaene);
  const laufplaene = DB.getRunPlans();
  if (ziehen(laufplaene, false)) DB.saveRunPlans(laufplaene);
}

// Quote eines BEENDETEN Plans fuer die Beschreibungszeile seiner Karte (18.09.2026,
// Leonard-Wunsch, Wortlaut „84 % der Einheiten" — auch beim Laufplan, dessen Einheiten im
// Datenmodell ebenfalls `units` heissen). Gezaehlt wird wie in der Kennzahl des Kalenders
// (`_calPlanStand`): absolvierte gegen geplante Einheiten vom ersten bis zum letzten Plantag;
// ueber 100 % ist moeglich. Ohne geplante Einheit gibt es keine Quote.
// Die Quote ist ein eigener Teil der Zeile (`.ppv-meta-teil`): Passt sie nicht mehr hinein
// (auf dem iPhone die Regel), rutscht sie als Ganzes in die zweite Zeile, und der Trennpunkt
// davor verschwindet — siehe `.ppv-meta.mit-quote` im CSS.
function planMetaZeile(sport, p, text) {
  if (!_planBeendet(p)) return `<div class="ppv-meta">${text}</div>`;
  const st = _calPlanStand(sport, p, null, new Date());
  if (!st.geplant) return `<div class="ppv-meta">${text}</div>`;
  const quote = Math.round(st.absolviert / st.geplant * 100) + '\u00A0% der ' + (sport === 'lauf' ? 'Läufe' : 'Gym Sessions');
  return `<div class="ppv-meta mit-quote"><div class="ppv-meta-in">` +
    `<span class="ppv-meta-teil">${text}</span><span class="ppv-meta-teil">${quote}</span></div></div>`;
}

// Status eines Plans relativ zu heute
// In KALENDERTAGEN (18.09.2026, siehe `_planHatBegonnen`): am ersten und letzten Tag 'active'.
function planStatus(p) {
  if (p.archived) return 'archived';
  const heute = _calLokalTag(Date.now());
  if (p.startDate && !_planHatBegonnen(p, heute)) return 'future';
  if (_planIstVorbei(p, heute)) return 'past';
  return 'active';
}
const PLAN_STATUS_LABEL = { active: 'Aktuell', future: 'Zukunft', past: 'Beendet', archived: 'Archiviert' };

// Laufzeit in Wochen. Faellt auf die Rechnung aus Start/Ende zurueck — aeltere Plaene
// haben kein weeksTotal, sonst stuende dort „undefined Wochen".
function planWochen(p) {
  if (!p) return null;
  if (p.weeksTotal) return p.weeksTotal;
  if (!p.startDate || !p.endDate) return null;
  return Math.max(1, Math.round((p.endDate - p.startDate) / WOCHE_MS));
}

function fmtDateRange(start, end) {
  const fmt = (ts) => new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

// Dashboard-Karte eines Plans (Gymplan-Liste UND Übersicht-Tab). Reine Vorschau —
// Tippen öffnet den Plan-Detail. Fortschritt/Adhärenz nur beim aktiven Plan (laufende Woche).
// opts.nurPlan       = die Karte zeigt den PLAN, nicht die laufende Woche (Plan-Tab,
//                      13.09.2026): geplante Tage gefuellt, keine Unterscheidung „geplant /
//                      absolviert / verschoben" und keine Kennzahl „x/y diese Woche".
// onTap === false    = die KARTE selbst tut nichts (`null`/weggelassen = Standardziel).
//                      Sie verliert dann auch Zeigefinger und Tipp-Animation, sonst
//                      antwortete sie sichtbar auf einen Tipp, der nichts bewirkt.
function buildPlanCard(p, onTap, hideToday, hideStatus, hideMeta, opts) {
  opts = opts || {};
  const todayIdx = (new Date().getDay()+6) % 7;
  const status = planStatus(p);
  const isCurrent = status === 'active';
  // Die Karte beschreibt die LAUFENDE WOCHE nur beim aktiven Plan — und nur dort, wo sie nicht
  // ausdruecklich den Plan selbst zeigen soll (`opts.nurPlan`, Plan-Tab).
  const zeigtWoche = isCurrent && !opts.nurPlan;
  const weekDone = zeigtWoche ? getCurrentWeekDays() : null;   // erledigte Trainings dieser Woche
  const days = resolvePlanDays(p);
  const byId = {}; days.forEach(d => { byId[d.id] = d; });
  const wp = (p.weekPlan && p.weekPlan.length) ? p.weekPlan : DEFAULT_WEEKPLAN;
  // Nur Wochentage, keine Trainingstag-Namen (Leonard-Wunsch): geplante Tage stehen in einem
  // eingefärbten Kreis (Akzentfarbe = geplant, grün = diese Woche erledigt, Ring = heute).
  // Die konkreten Tagnamen zeigt die Plan-Detailansicht.
  const restJetzt = zeigtWoche && _istRestWoche(p, new Date());   // v559: diese Woche ist Rest Week
  const strip = wp.map((w, i) => {
    const d = (!restJetzt && w.planDayId) ? byId[w.planDayId] : null;
    const today = isCurrent && i === todayIdx && !hideToday;
    // „Erledigt" haengt am TAG, nicht am Plan (Leonard-Wunsch 08.09.2026): Eine Einheit an
    // einem ungeplanten Tag bekommt ihren Haken genauso. Vorher stand hier `d && …` — ein
    // vorgezogenes Training war dadurch unsichtbar, obwohl der Zaehler im Kartenkopf es
    // laengst mitzaehlte (die Wochenquote filtert nicht nach Plan). Die Laufkarte verhielt
    // sich schon immer so.
    const done = weekDone && weekDone[i] && weekDone[i].dayDone;
    // Die hier geplante Einheit wurde an einem anderen Tag gemacht — der Tag ist damit
    // erledigt, aber nicht hier. Siehe `_verschobeneZuordnen`.
    const verschoben = !!(weekDone && weekDone[i] && weekDone[i].verschoben);
    const cls = ['ppv-col'];
    if (d) cls.push('training');
    if (done) cls.push('done');
    if (verschoben) cls.push('verschoben');
    if (today) cls.push('today');
    // GEFUELLT heisst „absolviert" — dieselbe Regel wie in der Kombi-Karte (13.09.2026,
    // Leonard-Wunsch). Geplant und noch nicht absolviert ist UMRANDET, egal ob heute, kuenftig
    // oder ausgefallen. Vorher hing die Kontur am Datum (`.zukunft`, `i > todayIdx`), und ein
    // geplanter Tag von heute oder gestern sah aus wie erledigt.
    // Ein verschobener Tag ist erledigt, nur nicht hier — er bekommt seinen grauen Zustand,
    // keine Kontur.
    if (zeigtWoche && d && !done && !verschoben) cls.push('offen');
    return `<div class="${cls.join(' ')}"><span class="ppv-wd">${w.label}</span></div>`;
  }).join('');
  let progress = '';
  if (isCurrent) {
    const pw = _planProgramWeek(p);
    const pct = Math.round(pw.num / (pw.total || 1) * 100);
    // Die Kennzahl „x/y diese Woche" rechts neben dem Balken ist seit v450 (18.10.2026,
    // Leonard-Wunsch) in ALLEN Wochenkarten entfallen — der Balken fuellt die Zeile.
    progress = `<div class="ppv-progress">
      <span class="ppv-wk">Woche ${pw.num} / ${pw.total}</span>
      <div class="ppv-bar"><div class="ppv-bar-fill" style="width:${Math.min(100,pct)}%"></div></div>
    </div>`;
  }
  // `onTap === false` = die Karte ist stumm (Trainings-Tab, Leonard-Wunsch 06.09.2026): Dort
  // steuert die Karte nur die Tagesauswahl, ein Tipp daneben soll NICHT in den Plan-Tab
  // wischen. `karte-inert` nimmt ihr dafuer Zeigefinger und Stauchung.
  const inert = onTap === false;
  const kartenTipp = inert ? '' : ` onclick="${onTap || `openPlanDetail('${p.id}')`}"`;
  return `<div class="plan-card-v2 plan-status-${status}${isCurrent ? ' active' : ''}${inert ? ' karte-inert' : ''}"${kartenTipp}>
    <div class="ppv-head">
      <div class="ppv-name">${escapeHtml(p.name)}</div>
      ${hideStatus ? '' : `<span class="plan-status-chip plan-status-chip-${status}">${PLAN_STATUS_LABEL[status]}</span>`}
    </div>
    ${hideMeta ? '' : planMetaZeile('gym', p, `${fmtDateRange(p.startDate, p.endDate)}${planWochen(p) ? ` · ${planWochen(p)} Wochen` : ''}`)}
    ${progress}
    <div class="ppv-strip">${strip}</div>
  </div>`;
}

let plansArchiveExpanded = false; // Toggle für die kollabierbare "Archivierte Pläne"-Sektion
function togglePlansArchive() {
  plansArchiveExpanded = !plansArchiveExpanded;
  _archivKlappen('plans-list', plansArchiveExpanded, renderPlans);
}

function renderPlans() {
  autoArchivBeendetePlaene();
  const plans = DB.getPlans();
  const active = plans.filter(p => !p.archived).sort((a,b) => a.startDate - b.startDate);
  const archived = plans.filter(p => p.archived).sort((a,b) => b.startDate - a.startDate);
  syncPlansArchivBtn();   // auch bei direkten Aufrufen (Loeschen, Papierkorb) auf Stand halten

  // Nicht direkt an map() geben: das reicht (element, index, array) durch, der Index
  // landete als onTap und erzeugte ab dem zweiten Plan ein totes onclick="1".
  // Der laufende Plan wird EXAKT wie in der Uebersicht gezeichnet (ohne Laufzeitzeile und
  // ohne Status-Chip). Alle anderen behalten beides — sonst waeren mehrere Karten
  // untereinander nicht mehr auseinanderzuhalten (Leonard-Entscheidung 20.08.2026).
  // Der Tipp bleibt unterschiedlich: hier fuehrt er in die Bearbeitung (Standard-onTap),
  // in der Uebersicht auf diesen Tab.
  // Die GANZE Karte ist EIN Ziel (06.09.2026, Leonard-Wunsch): Auch ein Tipp auf einen
  // Wochentag oeffnet die Detailansicht, statt in den Trainings-Tab zu wischen. Man ist hier
  // zum Bearbeiten des Plans, nicht zum Trainieren — und ein Wisch in einen fremden Tab war
  // aus einer Liste heraus, in der jede andere Stelle die Bearbeitung oeffnet, ueberraschend.
  // KEIN Heute-Feld auf dieser Seite (Leonard-Wunsch 12.09.2026): Hier verwaltet man Plaene,
  // das aktuelle Datum spielt dabei keine Rolle — dieselbe Ueberlegung wie bei `.wpe-row.today`
  // in der Plan-Detailansicht (01.09.2026). In Uebersicht und Trainings-Tab bleibt es stehen.
  // Die Karten zeigen hier den PLAN, nicht den Verlauf der laufenden Woche (`nurPlan`,
  // Leonard-Wunsch 13.09.2026): geplante Tage gefuellt, keine Unterscheidung geplant /
  // absolviert, keine Kennzahl „x/y diese Woche".
  const renderRow = (p) => planStatus(p) === 'active'
    ? buildPlanCard(p, null, /*hideToday*/ true, /*hideStatus*/ true, /*hideMeta*/ true, { nurPlan: true })
    : buildPlanCard(p, null, /*hideToday*/ true, false, false, { nurPlan: true });

  let html = '';
  if (!active.length && !archived.length) {
    html = _keinPlanTitel('Aktuell kein laufender Gymplan') + `<div class="plan-day-empty" style="margin:24px 14px">Noch keine Gympläne — tippe auf das + oben rechts, um deinen ersten Plan anzulegen.</div>`;
  } else {
    html += _aktuellerPlanAbschnitt('Aktueller Gymplan', active, renderRow, 'Aktuell kein laufender Gymplan');
    if (archived.length) {
      // Der Knopf steht seit dem 26.09.2026 oben rechts im Kopf (siehe `syncPlansArchivBtn`);
      // in der Liste bleibt nur die Ueberschrift, und die nur im aufgeklappten Zustand.
      if (plansArchiveExpanded) html += `<div class="archiv-inhalt">${
        _archivTitel('Archivierte Gympläne')}${archived.map(renderRow).join('')}</div>`;
    }
  }
  document.getElementById('plans-list').innerHTML = html;
}

function renderPlanDetail() {
  const plans = DB.getPlans();
  const plan = plans.find(p => p.id === editingPlanId);
  if (!plan) { showScreen('plans'); return; }

  // Header
  document.getElementById('plan-detail-title').textContent = plan.name;
  // v518 (Leonard-Wunsch): keine Zeile mit Zeitraum und Status mehr unter dem Titel.

  // Program form
  document.getElementById('prog-name').value = plan.name || '';
  const progNotesEl = document.getElementById('prog-notes');
  if (progNotesEl) progNotesEl.value = plan.notes || '';
  // Start | Ende | Wochen in EINER Zeile, gebaut wie im Laufplan-Detail (04.09.2026,
  // Leonard-Wunsch). Die Wochenzahl ist ABGELEITET und deshalb kein Eingabefeld mehr; das
  // fruehere `#prog-weeks` und `onWeeksChange` sind entfallen. Die unsichtbaren Datumsfelder
  // behalten ihre IDs, damit `onStartDateChange`/`onEndDateChange` unveraendert weiterlesen.
  const wochenZahl = _weeksBetween(plan.startDate, plan.endDate);
  document.getElementById('prog-datenzeile').innerHTML = `
    <div><label>Start</label>${lpDatumFeld(plan.startDate, 'onStartDateChange()', 'prog-start')}</div>
    <div><label>Ende</label>${lpDatumFeld(plan.endDate, 'onEndDateChange()', 'prog-end')}</div>
    <div class="lp-wochen"><label>Wochen</label>
      <div class="lp-wochen-v">${wochenZahl || '–'}</div></div>`;

  // Weekplan dropdowns
  const wp = plan.weekPlan || JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
  const trainingDays = resolvePlanDays(plan);
  const today = new Date(); const todayIdx = (today.getDay()+6)%7;
  // WOCHENTAGE WIE IM LAUFPLAN-DETAIL (v451, 18.10.2026, Leonard-Wunsch): eine Chip-Reihe Mo–So
  // in den Plandaten (`.lp-tagwahl`, dieselbe Bauform wie „Lauftage"). Darunter im Wochenplan
  // stehen NUR die gewaehlten Tage, je mit der Auswahl des Gymtags. Gewaehlt ist ein Tag, wenn
  // er in `plan.wochentage` steht; ohne das Feld (Altbestand) gelten die Tage mit Gymtag.
  const gewaehlt = _gymWochentage(plan);
  document.getElementById('prog-wochentage').innerHTML = `<label>Wochentage</label>
    <div class="lp-tagwahl-reihe">${WOCHENTAGE_KURZ.map((n, i) =>
      `<button type="button" class="lp-tagwahl${gewaehlt.includes(i) ? ' an' : ''}" onclick="toggleGymWochentag(${i})">${n}</button>`).join('')}</div>`;
  // Wochenplan als LISTE (eine Zeile pro gewaehltem Wochentag). Die Detailansicht zeigt die
  // VOLLEN Trainingstag-Namen — daher Zeilen statt 7 Spalten. Tippen auf eine Zeile oeffnet ein
  // natives Dropdown (overlaid <select>) zum Zuweisen eines Gymtags.
  // SEIT v460 (23.10.2026, Leonard-Wunsch) wird hier auch HINZUGEFUEGT — der Abschnitt
  // „Trainingstage" samt „+ Trainingstag hinzufügen" ist entfallen. Die Auswahl bietet die
  // Gymtage des Plans und „Aus den Gymtagen …" (v462). SEIT v463 gibt es KEINE Auswahlliste
  // mehr: Ein Tipp auf die Zeile oeffnet direkt das Kachel-Fenster (`openGymtagWahl`), das
  // beides zeigt. ✎ fuehrt auf die Detailseite des Gymtags.
  const zeilen = wp.map((d, i) => {
    if (!gewaehlt.includes(i)) return '';
    const assigned = d.planDayId ? trainingDays.find(td => td.id === d.planDayId) : null;
    const cls = 'wpe-row' + (i === todayIdx ? ' today' : '') + (assigned ? ' training' : '');
    const umfang = assigned ? (() => {
      const n = (assigned.exercises || []).length;
      const saetze = (assigned.exercises || []).reduce((a, e) => a + (e.targetSets || 0), 0);
      return `<span class="wpe-sub">${n} ${n === 1 ? 'Übung' : 'Übungen'} · ${saetze} Sätze</span>`;
    })() : '';
    return `<div class="${cls}" data-tag="${i}" role="button" tabindex="0" onclick="openGymtagWahl(${i})" aria-label="Gymtag für ${WOCHENTAGE_LANG[i]} wählen">
      <span class="lp-tagwahl an wpe-tag">${d.label}</span>
      ${assigned ? `<span class="wpe-text"><span class="pd-name wpe-name">${escapeHtml(assigned.name)}</span>${umfang}</span>` : `<span class="wpe-rest">Gymtag wählen</span>`}
      ${assigned && !plan.archived ? `<button type="button" class="wpe-edit" onclick="event.stopPropagation();openLibDayDetail('${assigned.id}','plan-detail')" title="Gymtag bearbeiten" aria-label="${escapeHtml(assigned.name)} bearbeiten">✎</button>` : ''}
      <span class="wpe-chev">›</span>
    </div>`;
  }).join('');
  document.getElementById('mehr-weekplan').innerHTML = zeilen
    ? `<div class="wpe-list">${zeilen}</div>`
    : `<div class="plan-day-empty">Wähle oben unter „Wochentage" die Gymtage der Woche.</div>`;

  // v569: Archiv-Knopf im Kopf zeigt den Zustand (gefuellt = archiviert)
  _archivKnopfSetzen('plan-archiv-knopf', plan.archived);
  _restWochenZeichnen(plan);   // v560: Chip-Reihe „Rest Weeks"
  _pdKalenderZeichnen();       // v561: Gymkalender des Plans
  renderPlanVolumen(plan);   // v476: Abschnitt „Wochenvolumen"
}

// ─── Plan CRUD ───────────────────────────────────────
function createNewPlan() {
  promptForName('Name des neuen Gymplans', 'Neuer Gymplan', (name) => {
    const plans = DB.getPlans();
    const startDate = Date.now();
    const weeksTotal = 12;
    const endDate = _planEnde(startDate, weeksTotal);
    const newPlan = {
      id: 'plan_' + Date.now() + '_' + Math.floor(Math.random()*10000),
      name, weeksTotal, startDate, endDate,
      notes: '',
      dayIds: [],
      weekPlan: JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN)),
      archived: false,
      createdAt: Date.now(),
    };
    plans.push(newPlan);
    DB.savePlans(plans);
    showToast(`Gymplan "${name}" erstellt`);
    _neuePlaene.add(newPlan.id);
    openPlanDetail(newPlan.id);
  });
}

function openPlanDetail(planId) {
  editingPlanId = planId;
  _kalIst.dcal = false;   // v580: startet ausgeblendet
  resetDelEdit();
  _entwurfBeginnen('gym', planId);
  showScreen('plan-detail');
}

function closePlanDetail() {
  _entwurfVerlassen(() => { editingPlanId = null; showScreen('plans'); });
}

// ═══════════════════════════════════════════════
// SPEICHERN / AENDERUNGEN VERWERFEN in den Detailansichten BESTEHENDER Gym- und Laufplaene
// (v463, 23.10.2026, Leonard-Wunsch und -Entscheidungen). Jede Aenderung schreibt weiter SOFORT
// in den Speicher — sonst muesste jede der vielen Bearbeitungsfunktionen einen Entwurf kennen.
// Stattdessen wird beim Oeffnen der STAND festgehalten (`_entwurf`): der Plan und, beim
// Gymplan, seine Gymtag-Kopien (auch Aenderungen ueber ✎ gehoeren dazu). „Änderungen
// verwerfen" schreibt diesen Stand zurueck, „Speichern" nimmt den jetzigen als neuen Stand.
// Die Leiste unten (`#entwurf-leiste`) erscheint nur, wenn sich etwas geaendert hat; geprueft
// wird nach jedem Schreiben (`_speicherSchreiben` → `_entwurfPruefen`).
// Wer mit Aenderungen zurueckgeht (Pfeil oder Wischen vom Rand), wird gefragt
// (`#modal-entwurf`: Speichern / Verwerfen / Abbrechen).
// NEU angelegte Plaene haben KEINEN Entwurf (`_neuePlaene`): Beim ersten Oeffnen nach dem
// Anlegen gilt alles sofort; erst beim naechsten Oeffnen ist der Plan „bestehend".
// Der Stand lebt nur im Arbeitsspeicher — schliesst sich die App mit offenen Aenderungen,
// bleiben sie gespeichert.
// ═══════════════════════════════════════════════
const _neuePlaene = new Set();
// `var` statt `let`: `_speicherSchreiben` ruft `_entwurfPruefen` schon beim Laden (Migrationen),
// bevor diese Zeile ausgewertet ist — ein `let` stuende dort noch in der temporalen Todeszone.
var _entwurf = null;   // { art: 'gym'|'lauf', id, stand, daten }
function _entwurfDaten(art, id) {
  if (art === 'lauf') return { plan: DB.getRunPlans().find(p => p.id === id) || null };
  return {
    plan: DB.getPlans().find(p => p.id === id) || null,
    tage: DB.getTrainingDays().filter(d => d.planId === id).sort((a, b) => a.id < b.id ? -1 : 1),
  };
}
function _entwurfBeginnen(art, id) {
  if (_neuePlaene.has(id)) { _neuePlaene.delete(id); _entwurf = null; }
  else {
    const daten = _entwurfDaten(art, id);
    _entwurf = daten.plan ? { art, id, stand: JSON.stringify(daten), daten: JSON.parse(JSON.stringify(daten)) } : null;
  }
  _entwurfAnzeigen();
}
function _entwurfGeaendert() {
  return !!_entwurf && JSON.stringify(_entwurfDaten(_entwurf.art, _entwurf.id)) !== _entwurf.stand;
}
var _entwurfPruefTimer = null;
function _entwurfPruefen() {
  if (!_entwurf || _entwurfPruefTimer) return;
  _entwurfPruefTimer = setTimeout(() => { _entwurfPruefTimer = null; _entwurfAnzeigen(); }, 0);
}
function _entwurfAnzeigen() {
  const leiste = document.getElementById('entwurf-leiste');
  if (!leiste) return;
  const an = !!_entwurf && (currentScreen === 'plan-detail' || currentScreen === 'runplan-detail') && _entwurfGeaendert();
  leiste.classList.toggle('an', an);
  leiste.setAttribute('aria-hidden', an ? 'false' : 'true');
}
function entwurfSpeichern() {
  if (!_entwurf) return;
  const daten = _entwurfDaten(_entwurf.art, _entwurf.id);
  _entwurf.stand = JSON.stringify(daten);
  _entwurf.daten = JSON.parse(_entwurf.stand);
  _entwurfAnzeigen();
  showToast('Gespeichert');
}
function _entwurfZuruecksetzen() {
  if (!_entwurf) return;
  const { art, id, daten } = _entwurf;
  if (art === 'lauf') {
    DB.saveRunPlans(DB.getRunPlans().map(p => p.id === id ? JSON.parse(JSON.stringify(daten.plan)) : p));
  } else {
    DB.savePlans(DB.getPlans().map(p => p.id === id ? JSON.parse(JSON.stringify(daten.plan)) : p));
    const lib = DB.getTrainingDays().filter(d => d.planId !== id);
    DB.saveTrainingDays(lib.concat(JSON.parse(JSON.stringify(daten.tage))));
  }
}
function entwurfVerwerfen() {
  if (!_entwurfGeaendert()) return;
  confirmAction('Änderungen verwerfen?', 'Der Plan wird auf den Stand beim Öffnen zurückgesetzt.', () => {
    _entwurfZuruecksetzen();
    _entwurfAnzeigen();
    if (currentScreen === 'plan-detail') renderPlanDetail();
    else if (currentScreen === 'runplan-detail') renderRunPlanDetail();
    showToast('Änderungen verworfen');
  }, { danger: true, confirmLabel: 'Verwerfen' });
}
// Beim Verlassen: ohne Aenderungen sofort weiter, sonst nachfragen.
let _entwurfWeiter = null;
function _entwurfVerlassen(weiter) {
  if (!_entwurfGeaendert()) { _entwurf = null; _entwurfAnzeigen(); weiter(); return; }
  _entwurfWeiter = weiter;
  openModal('modal-entwurf');
}
function entwurfFrage(wahl) {
  const weiter = _entwurfWeiter; _entwurfWeiter = null;
  closeModal('modal-entwurf');
  if (wahl === 'abbrechen' || !weiter) return;
  if (wahl === 'verwerfen') { _entwurfZuruecksetzen(); showToast('Änderungen verworfen'); }
  else showToast('Gespeichert');
  _entwurf = null;
  _entwurfAnzeigen();
  weiter();
}
// Ein Plan, der gerade geloescht wird, braucht keinen Entwurf mehr.
function _entwurfVergessen() { _entwurf = null; _entwurfAnzeigen(); }

function togglePlanArchive() {
  const plans = DB.getPlans();
  const plan = plans.find(p => p.id === editingPlanId);
  if (!plan) return;
  if (!plan.archived) {
    // → Archivieren: Tage EINFRIEREN (Snapshot). Ab jetzt unberührt von Bibliotheks-Änderungen,
    //   damit der Plan ein korrekter Rückblick bleibt.
    plan.archivedDays = JSON.parse(JSON.stringify(resolvePlanDays(plan)));
    plan.archived = true;
  } else {
    // → Aus Archiv holen: Snapshot „losgelöst" behalten — die eingefrorenen Tage werden als
    //   frische, plan-eigene Bibliothek-Tage übernommen, damit der Plan exakt seinen
    //   eingefrorenen Stand weiterführt (kein automatisches Re-Sharing alter geteilter Tage).
    const snap = Array.isArray(plan.archivedDays) ? plan.archivedDays : resolvePlanDays(plan);
    const lib = DB.getTrainingDays();
    const idMap = {};
    const fresh = snap.map((d, i) => {
      const newId = 'libday_' + Date.now() + '_' + Math.floor(Math.random()*100000) + '_' + i;
      idMap[d.id] = newId;
      const tag = {
        id: newId, name: d.name, color: d.color || null,
        exercises: JSON.parse(JSON.stringify(d.exercises || [])),
        muscles: Array.isArray(d.muscles) ? d.muscles.slice() : undefined,
        notes: d.notes || '', archived: false, createdAt: Date.now(),
        planId: plan.id, vorlageId: d.vorlageId || null,   // v460: wieder eine Kopie dieses Plans
      };
      lib.push(tag);
      return tag;
    });
    if (fresh.length) DB.saveTrainingDays(lib);
    plan.dayIds = fresh.map(d => d.id);
    (plan.weekPlan || []).forEach(w => {
      w.planDayId = (w.planDayId && idMap[w.planDayId]) ? idMap[w.planDayId] : null;
    });
    delete plan.archivedDays;
    plan.archived = false;
  }
  DB.savePlans(plans);
  showToast(plan.archived ? 'Plan archiviert' : 'Plan aus Archiv geholt');
  renderPlanDetail();
}

function deleteCurrentPlan() {
  const plans = DB.getPlans();
  const plan = plans.find(p => p.id === editingPlanId);
  if (!plan) return;
  confirmAction(
    'Gymplan löschen?',
    `"${plan.name}" wird gelöscht und liegt 30 Tage im Papierkorb (Einstellungen). Bereits absolvierte Gym Sessions bleiben im Verlauf erhalten.`,
    () => {
      const deletedId = editingPlanId;
      const removed = DB.getPlans().find(p => p.id === deletedId);
      withUndo('Plan gelöscht', () => {
        const ps = DB.getPlans().filter(p => p.id !== deletedId);
        DB.savePlans(ps);
        if (removed) trashPut('plan', removed.name || 'Plan', removed);
        _entwurfVergessen();
        editingPlanId = null;
        showScreen('plans');
      }, () => renderPlansScreen());
    },
    { danger: true, confirmLabel: 'Löschen' }
  );
}

// Hilfs-Helper: nach jeder Plan-Edit-Aktion den Plan-Detail-Screen neu rendern,
// damit Header / Status-Chip / Wochenplan-Strip / Trainingstage-Liste konsistent
// zu den frisch gespeicherten Daten stehen. Wirkt nur, wenn der User aktuell auf
// dem Plan-Detail-Screen ist — sonst no-op (nichts unnoetiges re-rendern).
// REST WEEKS im Gymplan-Detail (v560, Leonard-Wahl „Variante A", ersetzt die Wochenleiste
// „Variante D" aus v559): eine Chip-Reihe „W1 … Wn" in derselben Bauform wie „Wochentage"
// darueber (`.lp-tagwahl`, gewaehlt = Tabfarbe), sieben je Zeile, damit die Chips genau so breit
// sind wie die Wochentage. Das Datum der Woche steht im `title`. Ein Tipp schaltet um.
// Neu gezeichnet wird nur diese Zeile (und das Wochenvolumen) — ein Neuaufbau der ganzen Seite
// naehme dem Namensfeld darueber eine noch nicht gespeicherte Eingabe.
function _restWochenZeichnen(plan) {
  const el = document.getElementById('prog-restwochen');
  if (!el) return;
  const anzahl = plan ? _weeksBetween(plan.startDate, plan.endDate) : 0;
  if (!anzahl) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = '';
  const rest = new Set(plan.restWeeks || []);
  const chips = [];
  for (let nr = 1; nr <= anzahl; nr++) {
    const r = rest.has(nr);
    const mo = _laufWochenMontag(_calLokalTag(plan.startDate)); mo.setDate(mo.getDate() + (nr - 1) * 7);
    const titel = `Woche ${nr} · ${_laufWochenSpanne(mo)}${r ? ' · Rest Week' : ''}`;
    chips.push(`<button type="button" class="lp-tagwahl${r ? ' an' : ''}" aria-pressed="${r}"
      title="${titel}" aria-label="${titel}" onclick="toggleRestWoche(${nr})">W${nr}</button>`);
  }
  el.innerHTML = `<label>Rest Weeks</label><div class="rw-reihe">${chips.join('')}</div>`;
}
function toggleRestWoche(nr) {
  DB._bearbeitetenPlanAendern(p => {
    const r = new Set(p.restWeeks || []);
    if (r.has(nr)) r.delete(nr); else r.add(nr);
    if (r.size) p.restWeeks = [...r].sort((a, b) => a - b); else delete p.restWeeks;
  });
  const plan = _resolveEditPlan();
  _restWochenZeichnen(plan);
  _pdKalenderZeichnen();
  renderPlanVolumen(plan);
}
// Zeichnet den Gymkalender des Plan-Details. Auch eingeklappt — dann stehen Titel und Kennzahl.
function _pdKalenderZeichnen() {
  if (!document.getElementById('pd-cal-card')) return;
  renderTrainingCalendar('dcal', 'pd-cal-card');
}

function _renderAfterPlanEdit() {
  if (currentScreen === 'plan-detail') renderPlanDetail();
}

function saveProgramForm() {
  const p = DB.getProgram();
  p.name = document.getElementById('prog-name').value.trim() || 'Mein Gymplan';
  DB.saveProgram(p);
  _renderAfterPlanEdit();
}

// Notizen eines Gymplans speichern (plan.notes). Kein Re-Render noetig (Textarea behaelt Wert).
function savePlanNotes() {
  const el = document.getElementById('prog-notes');
  if (!el) return;
  const plans = DB.getPlans();
  const p = plans.find(pl => pl.id === editingPlanId);
  if (!p) return;
  p.notes = el.value;
  DB.savePlans(plans);
}

// ═══════════════════════════════════════════════
// TRAININGSTAGE-BIBLIOTHEK (planunabhaengige Tage)
// ═══════════════════════════════════════════════
let plansViewMode = 'plans';   // Schluessel aus PLANS_SEITEN — aktive Seite im Plan-Tab
let editingLibDayId = null;     // aktuell im Tag-Detail bearbeiteter Bibliotheks-Tag
let libDaysArchiveExpanded = false;

function setPlansView(mode) {
  if (!PLANS_SEITEN[mode]) return;
  if (mode !== plansViewMode) { _seitenWechsel('screen-plans', 'plans', () => _setPlansView(mode)); return; }
  _setPlansView(mode);
}
function _setPlansView(mode) {
  plansViewMode = mode;
  renderPlansScreen();
  seitenleisteAktualisieren();
}
function onPlansAdd() {
  if (plansViewMode === 'runplans') neuerLaufplan();
  else openPlanSourceModal();
}

// ─── Schnellstart: Plan-Quelle wählen (Leer / Vorlage / Bestehenden kopieren) ───
function openPlanSourceModal() { openModal('modal-plan-create-source'); }
function createEmptyPlanFromChooser() { closeModal('modal-plan-create-source'); createNewPlan(); }

// Fertige Plan-Vorlagen. Jede Vorlage: Trainingstage (mit Übungen + Ziel-Sätze/Wdh.) +
// Wochenzuordnung (week[i] = Index in days, 0=Mo … 6=So; null = Ruhetag).
const PLAN_TEMPLATES = {
  ppl: {
    name: 'Push / Pull / Legs', desc: '3er-Split: Drücken · Ziehen · Beine (Mo/Mi/Fr)', weeks: 12,
    days: [
      { name: 'Push', exercises: [
        { exId:'bench_press', targetSets:3, targetReps:8 },
        { exId:'incline_bench', targetSets:3, targetReps:10 },
        { exId:'shoulder_press', targetSets:3, targetReps:10 },
        { exId:'lateral_raise', targetSets:3, targetReps:12 },
        { exId:'tricep_pushdown', targetSets:3, targetReps:12 },
      ]},
      { name: 'Pull', exercises: [
        { exId:'deadlift', targetSets:3, targetReps:6 },
        { exId:'lat_pulldown', targetSets:3, targetReps:10 },
        { exId:'cable_row', targetSets:3, targetReps:10 },
        { exId:'face_pull', targetSets:3, targetReps:15 },
        { exId:'bicep_curl', targetSets:3, targetReps:12 },
      ]},
      { name: 'Legs', exercises: [
        { exId:'squat', targetSets:3, targetReps:8 },
        { exId:'leg_press', targetSets:3, targetReps:10 },
        { exId:'rdl', targetSets:3, targetReps:10 },
        { exId:'leg_curl', targetSets:3, targetReps:12 },
        { exId:'calf_raise', targetSets:4, targetReps:15 },
      ]},
    ],
    week: [0, null, 1, null, 2, null, null],
  },
  upperlower: {
    name: 'Oberkörper / Unterkörper', desc: 'Upper/Lower-Split, 4 Tage (Mo/Di/Do/Fr)', weeks: 12,
    days: [
      { name: 'Oberkörper', exercises: [
        { exId:'bench_press', targetSets:3, targetReps:8 },
        { exId:'barbell_row', targetSets:3, targetReps:8 },
        { exId:'shoulder_press', targetSets:3, targetReps:10 },
        { exId:'lat_pulldown', targetSets:3, targetReps:10 },
        { exId:'tricep_pushdown', targetSets:3, targetReps:12 },
        { exId:'bicep_curl', targetSets:3, targetReps:12 },
      ]},
      { name: 'Unterkörper', exercises: [
        { exId:'squat', targetSets:3, targetReps:8 },
        { exId:'rdl', targetSets:3, targetReps:10 },
        { exId:'leg_press', targetSets:3, targetReps:10 },
        { exId:'leg_curl', targetSets:3, targetReps:12 },
        { exId:'calf_raise', targetSets:4, targetReps:15 },
      ]},
    ],
    week: [0, 1, null, 0, 1, null, null],
  },
  fullbody: {
    name: 'Ganzkörper', desc: 'Full-Body, 3 Tage/Woche (Mo/Mi/Fr)', weeks: 12,
    days: [
      { name: 'Ganzkörper', exercises: [
        { exId:'squat', targetSets:3, targetReps:8 },
        { exId:'bench_press', targetSets:3, targetReps:8 },
        { exId:'barbell_row', targetSets:3, targetReps:8 },
        { exId:'shoulder_press', targetSets:3, targetReps:10 },
        { exId:'leg_curl', targetSets:3, targetReps:12 },
        { exId:'bicep_curl', targetSets:2, targetReps:12 },
      ]},
    ],
    week: [0, null, 0, null, 0, null, null],
  },
};
const PLAN_TEMPLATE_ORDER = ['ppl', 'upperlower', 'fullbody'];

function openPlanTemplateModal() {
  closeModal('modal-plan-create-source');
  const html = PLAN_TEMPLATE_ORDER.map(key => {
    const t = PLAN_TEMPLATES[key];
    const dayNames = t.days.map(d => d.name).join(' · ');
    const trainDays = t.week.filter(x => x !== null && x !== undefined).length;
    return `<div class="plan-list-row" onclick="applyPlanTemplate('${key}')" style="cursor:pointer">
      <div class="plan-list-info">
        <div class="plan-list-name">${escapeHtml(t.name)}</div>
        <div class="plan-list-meta">${escapeHtml(t.desc)}</div>
        <div class="plan-list-meta" style="margin-top:2px;opacity:0.85">${escapeHtml(dayNames)} • ${trainDays} Gymtage/Woche</div>
      </div>
      <div class="plan-list-action">›</div>
    </div>`;
  }).join('');
  document.getElementById('plan-template-list').innerHTML = html;
  openModal('modal-plan-template');
}

function applyPlanTemplate(key) {
  const t = PLAN_TEMPLATES[key];
  if (!t) return;
  closeModal('modal-plan-template');
  // 1) Trainingstage als Kopien des neuen Plans anlegen (v460: `planId`, keine Vorlagen)
  const lib = DB.getTrainingDays();
  const neuPlanId = 'plan_' + Date.now() + '_' + Math.floor(Math.random()*10000);
  const dayIds = [];
  t.days.forEach((d, i) => {
    const id = 'libday_' + Date.now() + '_' + Math.floor(Math.random()*100000) + '_' + i;
    lib.push({ id, name: d.name, color: null, exercises: d.exercises.map(e => ({ ...e })), notes: '', archived: false, createdAt: Date.now(), planId: neuPlanId });
    dayIds.push(id);
  });
  DB.saveTrainingDays(lib);
  // 2) Wochenplan aus der Vorlage bauen
  const weekPlan = JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
  weekPlan.forEach((slot, wi) => {
    const di = t.week[wi];
    slot.planDayId = (di === null || di === undefined) ? null : (dayIds[di] || null);
  });
  // 3) Plan anlegen + öffnen
  const plans = DB.getPlans();
  const startDate = Date.now();
  const weeksTotal = t.weeks || 12;
  const endDate = _planEnde(startDate, weeksTotal);
  const np = { id: neuPlanId, name: t.name, weeksTotal, startDate, endDate, notes: '', dayIds, weekPlan, archived: false, createdAt: Date.now() };
  plans.push(np);
  DB.savePlans(plans);
  showToast(`Vorlage „${t.name}" erstellt`);
  _neuePlaene.add(np.id);
  openPlanDetail(np.id);
}

// ─── Bestehenden Plan als Vorlage kopieren (UNABHÄNGIGE Kopie) ───
function openPlanCopyModal() {
  closeModal('modal-plan-create-source');
  renderPlanCopyList();
  openModal('modal-plan-copy');
}
function renderPlanCopyList() {
  const plans = DB.getPlans().slice().sort((a,b) => (a.archived?1:0)-(b.archived?1:0) || (b.startDate||0)-(a.startDate||0));
  const html = plans.map(p => {
    const n = resolvePlanDays(p).length;
    const tag = p.archived ? ' · archiviert' : '';
    return `<div class="plan-list-row" onclick="copyExistingPlan('${p.id}')" style="cursor:pointer">
      <div class="plan-list-info">
        <div class="plan-list-name">${escapeHtml(p.name)}</div>
        <div class="plan-list-meta">${n} Gymtag${n===1?'':'e'}${tag}</div>
      </div>
      <div class="plan-list-action">›</div>
    </div>`;
  }).join('');
  document.getElementById('plan-copy-list').innerHTML = html ||
    '<p style="color:var(--text3);text-align:center;padding:20px">Noch keine Pläne zum Kopieren vorhanden.</p>';
}
function copyExistingPlan(planId) {
  const src = DB.getPlans().find(p => p.id === planId);
  if (!src) return;
  closeModal('modal-plan-copy');
  // Unabhängige Kopie: frische Bibliothek-Tage (neue IDs), damit Bearbeiten das Original nicht ändert.
  // Seit v460 sind die Tage KOPIEN des neuen Plans (`planId`) und tragen deshalb den Namen
  // ihres Originals unveraendert — „Push (2)" braucht es nur unter den Vorlagen.
  const srcDays = resolvePlanDays(src); // archiviert → Snapshot, aktiv → resolvte Tage
  const lib = DB.getTrainingDays();
  const neuPlanId = 'plan_' + Date.now() + '_' + Math.floor(Math.random()*10000);
  const idMap = {};
  const newDayIds = [];
  srcDays.forEach((d, i) => {
    const kopie = _tagKopieren(d, neuPlanId);
    kopie.id += '_' + i;
    idMap[d.id] = kopie.id;
    lib.push(kopie);
    newDayIds.push(kopie.id);
  });
  DB.saveTrainingDays(lib);
  const weekPlan = JSON.parse(JSON.stringify(src.weekPlan || DEFAULT_WEEKPLAN));
  weekPlan.forEach(slot => { slot.planDayId = (slot.planDayId && idMap[slot.planDayId]) ? idMap[slot.planDayId] : null; });
  const plans = DB.getPlans();
  const startDate = Date.now();
  const weeksTotal = src.weeksTotal || 12;
  const endDate = _planEnde(startDate, weeksTotal);
  const np = { id: neuPlanId, name: src.name + ' (Kopie)', weeksTotal, startDate, endDate, notes: src.notes || '', dayIds: newDayIds, weekPlan, archived: false, createdAt: Date.now() };
  plans.push(np);
  DB.savePlans(plans);
  showToast(`„${src.name}" als neuer Plan kopiert`);
  _neuePlaene.add(np.id);
  openPlanDetail(np.id);
}
// Rendert die im Plans-Tab aktive Unteransicht (Pläne ODER Trainingstage-Bibliothek).
// Die vier Seiten des Plan-Tabs: Knopf-Id, Beschriftung und die Liste, die dazugehoert.
// Sportsymbole standen hier kurzzeitig (erst am Tab-Titel, dann im Seitenschalter) und sind
// am 06.09.2026 auf Leonards Wunsch wieder entfallen — der Schalter traegt nur Text.
// Das Feld `btn` (Id des Knopfes im `.seg-toggle`) ist am 08.09.2026 entfallen — den
// Schalter im Kopf gibt es nicht mehr, die Seiten stehen in der Seitenleiste unten
// (`SEITEN_LEISTE`). `schalter` ist die Beschriftung dort (v643: „Gym"/„Laufen" wie im Tab
// „Training"), `titel` der Name der Seite fuer Screenreader im Kopf.
const PLANS_SEITEN = {
  plans:    { titel: 'Gymplan',  schalter: 'Gym',    liste: 'plans-list'    },
  runplans: { titel: 'Laufplan', schalter: 'Laufen', liste: 'runplans-list' },
};   // v480: Gymtage und Wettkaempfe sind Vollbildseiten (OVERLAY_SCREENS), keine Seiten mehr

// ── DAS ARCHIV HAENGT AM KOPF DER SEITE (26.09.2026, Leonard-Wunsch) ─────────────────────
// Bis dahin stand unter jeder der drei Listen ein breiter Knopf „Archivierte …" als weisse
// Karte. Jetzt ist es ein quadratischer Knopf oben rechts, links neben dem „+" — dieselbe
// Bauform wie „+" und der Ansichtsknopf der Wettkaempfe (`.ex-add-btn`, 38px).
// DREI Seiten haben ein Archiv, „Wettkämpfe" nicht; welche Seite was zaehlt und umschaltet,
// steht in dieser EINEN Tabelle — wie schon `PLANS_SEITEN`, `OVERLAY_SCREENS` und
// `SEITEN_LEISTE`. Alle Eintraege sind FUNKTIONEN: Die Tabelle wird beim Laden ausgewertet,
// die Zaehler und Zustaende erst beim Aufruf (`plansArchiveExpanded` und Geschwister stehen
// weiter unten in der Datei, siehe die TDZ-Warnung bei `SEITEN_LEISTE`).
const ARCHIV_SEITEN = {
  plans:    { titel: 'Archivierte Gympläne',  anzahl: () => DB.getPlans().filter(p => p.archived).length,
              offen: () => plansArchiveExpanded,     um: () => togglePlansArchive() },
  days:     { titel: 'Archivierte Gymtage',   anzahl: () => DB.getTrainingDays().filter(d => d.archived && _istVorlage(d)).length,
              offen: () => libDaysArchiveExpanded,   um: () => toggleLibDaysArchive() },
  runplans: { titel: 'Archivierte Laufpläne', anzahl: () => DB.getRunPlans().filter(p => p.archived).length,
              offen: () => runplansArchiveExpanded,  um: () => toggleRunplansArchive() },
};
// Der Knopf ZEIGT SICH NUR, wenn die Seite ueberhaupt archivierte Eintraege hat — ein Knopf,
// der nichts aufklappt, waere eine Sackgasse. Offen = gefuellt, genau wie der Katalogfilter
// „nur aus dem aktiven Plan". Die Anzahl stand frueher als Pille im Knopf; im 38px-Quadrat ist
// dafuer kein Platz (und 9px Schrift waeren unter der Schriftskala), sie steht deshalb im
// `title`.
function syncPlansArchivBtn() {
  _archivBtnSetzen(document.getElementById('plans-archive-btn'), ARCHIV_SEITEN[plansViewMode]);
  _archivBtnSetzen(document.getElementById('days-archive-btn'), ARCHIV_SEITEN.days);   // Vollbildseite „Gymtage" (v480)
}
function _archivBtnSetzen(b, seite) {
  if (!b) return;
  const anzahl = seite ? seite.anzahl() : 0;
  b.style.display = anzahl ? '' : 'none';
  if (!anzahl) { b.classList.remove('active'); return; }
  const auf = seite.offen();
  b.classList.toggle('active', auf);
  b.setAttribute('aria-expanded', auf ? 'true' : 'false');
  b.title = `${seite.titel} (${anzahl})`;
}
function togglePlansArchivBtn() {
  const seite = ARCHIV_SEITEN[plansViewMode];
  if (seite) seite.um();
}
// Ueberschrift ueber den archivierten Eintraegen. Ohne sie waeren vor allem die archivierten
// GYMTAGE nicht von den aktiven zu unterscheiden — ihre Kacheln tragen kein Merkmal, und mit
// dem Knopf ist auch die Trennlinie zwischen beiden Gruppen verschwunden. Sie steht IN der
// Huelle, damit sie mit auf- und zuklappt.
// v579 (Leonard-Wunsch): Der laufende Plan steht auf „Gymplan"/„Laufplan" als eigener
// Abschnitt mit Titel ueber der Karte — wie der Kalender darueber. Kuenftige Plaene folgen
// darunter ohne Titel wie bisher.
// v614 (Leonard-Wunsch): Laeuft kein Plan, steht an derselben Stelle der Abschnittstitel
// `leerTitel` („Aktuell kein laufender Gymplan"), darunter folgen die kuenftigen Plaene.
function _aktuellerPlanAbschnitt(titel, plaene, karte, leerTitel) {
  const aktuell = plaene.filter(p => planStatus(p) === 'active');
  const rest = plaene.filter(p => planStatus(p) !== 'active');
  const abschnitt = aktuell.length ? `<div class="mehr-section aktueller-plan">
      <div class="mehr-section-kopf abschnitt-kopf"><span class="mehr-section-title">${escapeHtml(titel)}</span></div>
      ${aktuell.map(p => karte(p).replace('class="plan-card-v2', 'class="plan-card-v2 abschnitt-karte')).join('')}
    </div>` : (leerTitel ? _keinPlanTitel(leerTitel) : '');
  return abschnitt + rest.map(karte).join('');
}
function _keinPlanTitel(text) {
  return `<div class="mehr-section aktueller-plan kein-plan">
      <div class="mehr-section-kopf abschnitt-kopf"><span class="mehr-section-title">${escapeHtml(text)}</span></div>
    </div>`;
}

function _archivTitel(text) {
  return `<div class="archiv-titel">${escapeHtml(text)}</div>`;
}

function renderPlansScreen() {
  const zeige = (el, an) => { if (el) el.style.display = an ? '' : 'none'; };
  Object.keys(PLANS_SEITEN).forEach(k => {
    zeige(document.getElementById(PLANS_SEITEN[k].liste), plansViewMode === k);
  });
  // v480: Knopf „Gymtage" nur auf „Gymplan", Pokal „Wettkämpfe" nur auf „Laufplan".
  zeige(document.getElementById('plans-gymtage-btn'), plansViewMode === 'plans');
  zeige(document.getElementById('plans-uebungen-btn'), plansViewMode === 'plans');   // v512
  zeige(document.getElementById('plans-races-btn'), plansViewMode === 'runplans');
  zeige(document.getElementById('plans-favs-btn'), plansViewMode === 'runplans');   // v535
  const seite = PLANS_SEITEN[plansViewMode] || PLANS_SEITEN.plans;
  const h1 = document.getElementById('plans-h1-text');   // v572: Symbol im Kopf, Name fuer Screenreader
  if (h1) h1.textContent = seite.titel;
  // Der Kalender gehoert zu den beiden PLAN-Seiten: Gymplan zeigt ihn mit den
  // Trainingseinheiten, Laufplan mit den Laufeinheiten. Gymtage und Wettkaempfe haben keinen —
  // dort ist die Liste selbst der Inhalt.
  const calCard = document.getElementById('plans-cal-card');
  const mitKalender = plansViewMode === 'plans' || plansViewMode === 'runplans';
  zeige(document.getElementById('plans-cal-abschnitt') || calCard, mitKalender);   // v570: samt Kopf
  if (mitKalender && calCard) renderTrainingCalendar('pcal', 'plans-cal-card');
  if (plansViewMode === 'runplans') renderLaufVerwaltung();
  else renderPlans();
  // NACH dem Renderer: `autoArchivBeendetePlaene` laeuft darin und kann die Anzahl der
  // archivierten Plaene noch aendern — davor gezaehlt, fehlte der Knopf beim ersten Blick.
  syncPlansArchivBtn();
}

// ── Seite „Wettkaempfe" ────────────────────────────────────────────
// Je Wettkampf eine Karte. Die WERTE stammen aus dem Lauf, der an dem Tag in der Tabelle
// steht (`ft_races` haelt nur Datum und Name) — deshalb kann eine Karte auch ohne Werte
// dastehen, etwa wenn die Laufdaten noch nicht abgerufen wurden.
// Die Seite „Wettkämpfe" hat ZWEI Ansichten (09.09.2026, Leonard-Wunsch): die gewohnte
// Liste und einen senkrechten Zeitstrahl. Umgeschaltet wird ueber den Knopf links neben dem
// „+" oben rechts; er steht NUR auf dieser Seite (`renderPlansScreen`).
// BEWUSST nicht gespeichert — wie jeder Ansichtszustand der App (Kalenderfilter,
// Wochenfilter, Katalogfilter). Nach einem Neustart steht wieder die Liste da.
let _wkAnsicht = 'strahl';       // 'liste' | 'strahl' — Standard ist der Zeitstrahl
                                 // (Leonard-Wunsch 12.09.2026, vorher die Liste).
let _wkOffen   = null;           // Datum des hervorgehobenen Wettkampfs im Zeitstrahl

const WK_ICON_STRAHL = `<svg viewBox="0 0 24 24"><line x1="7" y1="3" x2="7" y2="21"/><circle cx="7" cy="7" r="2.4"/><circle cx="7" cy="17" r="2.4"/><line x1="12" y1="7" x2="20" y2="7"/><line x1="12" y1="17" x2="20" y2="17"/></svg>`;
const WK_ICON_LISTE  = `<svg viewBox="0 0 24 24"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>`;

function toggleWettkampfAnsicht() {
  _wkAnsicht = (_wkAnsicht === 'liste') ? 'strahl' : 'liste';
  _wkOffen = null;               // beim Wechsel nichts hervorgehoben stehen lassen
  // Das Symbol wechselt sofort, die Liste bzw. der Zeitstrahl kommt mit der Staffel herein
  // (18.09.2026, siehe `_ansichtWechsel`).
  syncWkAnsichtBtn();
  _ansichtWechsel(document.getElementById('races-list'), renderWettkaempfe);
}

// Knopf oben rechts: nur auf der Seite „Wettkämpfe" sichtbar, und sein Symbol zeigt, WOHIN
// er fuehrt (Zeitstrahl-Symbol in der Liste, Listen-Symbol im Zeitstrahl).
function syncWkAnsichtBtn() {
  const b = document.getElementById('races-view-btn');
  if (!b) return;
  const zurListe = _wkAnsicht === 'strahl';
  b.innerHTML = zurListe ? WK_ICON_LISTE : WK_ICON_STRAHL;
  b.title = zurListe ? 'Als Liste zeigen' : 'Als Zeitstrahl zeigen';
}

function renderWettkaempfe() {
  const el = document.getElementById('races-list');
  if (!el) return;
  const rennen = DB.getRaces();          // aufsteigend, sortiert der Getter
  if (!rennen.length) {
    el.innerHTML = `<div class="plan-day-empty" style="margin:24px 14px">Noch keine Wettkämpfe hinterlegt — tippe auf das + oben rechts.</div>`;
    return;
  }
  const laeufe = runNachTag();
  el.innerHTML = _wkAnsicht === 'strahl'
    ? wettkampfStrahl(rennen, laeufe)
    : rennen.map(r => wettkampfKarte(r, laeufe[r.date])).join('');
}

// Senkrechter Zeitstrahl, aelteste zuerst — dieselbe Reihenfolge wie die Liste.
// Die Bauform ist die der Einheiten-Detailansicht (`.hd-rail`/`.hd-step`): eine senkrechte
// Linie mit Marken daneben. BEWUSST kein Neubau — die App soll nur EINEN Zeitstrahl kennen.
//
// Die Karte jedes Wettkampfs steht IMMER im Markup und wird nur per Klasse ein- und
// ausgeblendet. Das Oeffnen ist damit ein Klassenwechsel statt eines Neuaufbaus: Beim
// Zuklappen durchs Scrollen (siehe `initWettkampfStrahl`) wuerde ein Neuaufbau mitten in
// der Bewegung ruckeln.
function wettkampfStrahl(rennen, laeufe) {
  let jahr = null;
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const teile = rennen.map(r => {
    const [y, m, d] = r.date.split('-').map(Number);
    const stueck = [];
    if (y !== jahr) { jahr = y; stueck.push(`<div class="wk-jahr">${y}</div>`); }
    const lauf = laeufe[r.date];
    // Drei Zustaende an der Marke, dieselbe Aussage wie in den Karten: gelaufen (gefuellt),
    // steht noch an (nur umrandet), vorbei ohne Werte (blass).
    const kuenftig = new Date(y, m - 1, d).getTime() > heute.getTime();
    // ACHTUNG: NICHT `offen` nennen — diese Klasse gehoert dem hervorgehobenen Eintrag.
    // Beim ersten Anlauf hiess der Zustand so und alle fuenf Karten standen sofort offen.
    const mk = lauf ? ' hat-lauf' : (kuenftig ? ' kuenftig' : ' fehlt');
    const offen = _wkOffen === r.date;
    return stueck.join('') + `
      <div class="wk-punkt${offen ? ' offen' : ''}${mk}" data-date="${r.date}">
        <button type="button" class="wk-punkt-kopf" onclick="wkStrahlWaehlen('${r.date}')"
                aria-expanded="${offen ? 'true' : 'false'}">
          <span class="wk-punkt-marke" aria-hidden="true"></span>
          <span class="wk-punkt-monat">${MONATE_KURZ[m - 1]}</span>
          <span class="wk-punkt-name">${escapeHtml(r.name || 'Wettkampf')}</span>
        </button>
        <div class="wk-punkt-karte">${wettkampfKarte(r, lauf)}</div>
      </div>`;
  });
  return `<div class="wk-strahl">${teile.join('')}</div>`;
}

// Genau EINER kann hervorgehoben sein. Ein zweiter Tipp auf denselben schliesst ihn wieder —
// dieselbe Regel wie bei der Fusszeile des Kalenders.
function wkStrahlWaehlen(datum) {
  _wkOffen = (_wkOffen === datum) ? null : datum;
  document.querySelectorAll('#races-list .wk-punkt').forEach(p => {
    const an = p.dataset.date === _wkOffen;
    if (an !== p.classList.contains('offen')) _wkKarteKlappen(p, an);
  });
}

// Oeffnet bzw. schliesst die Karte eines Wettkampfs mit der Ausklapp-Bewegung (13.09.2026,
// Leonard-Wunsch) — auch das Schliessen beim Wechsel auf einen anderen Wettkampf und beim
// Scrollen. Gefahren wird die KARTE (`.wk-punkt-karte`), nicht der ganze Eintrag: Dessen Marke
// sitzt links AUSSERHALB auf der Linie und waere mit `overflow: hidden` abgeschnitten.
// Beim Schliessen haelt `.zuklappend` die Karte bis zum Ende sichtbar; Marke und `aria-expanded`
// wechseln sofort. Derselbe Token-Schutz wie bei `_calFussSetzen`.
function _wkKarteKlappen(p, an) {
  const karte = p.querySelector('.wk-punkt-karte');
  const kopf = p.querySelector('.wk-punkt-kopf');
  if (kopf) kopf.setAttribute('aria-expanded', an ? 'true' : 'false');
  const token = (p._wkToken || 0) + 1;
  p._wkToken = token;
  const von = karte ? karte.getBoundingClientRect().height : 0;
  if (karte) { karte.getAnimations().forEach(a => a.cancel()); karte.style.overflow = ''; }
  p.classList.remove('zuklappend');
  p.classList.toggle('offen', an);
  if (!karte || _bewegungReduziert() || !karte.animate) return;
  if (!an) p.classList.add('zuklappend');
  const bis = an ? karte.getBoundingClientRect().height : 0;
  if (Math.abs(bis - von) < 1) { p.classList.remove('zuklappend'); return; }
  karte.style.overflow = 'hidden';
  _boxFahren(karte, von, bis, () => {
    if (p._wkToken !== token) return;
    karte.style.overflow = '';
    p.classList.remove('zuklappend');
  });
}

// Scrollen klappt den hervorgehobenen Wettkampf wieder zu (Leonard-Wunsch 09.09.2026).
// Nur ein Klassenwechsel, KEIN Neuaufbau — sonst ruckelte die Liste mitten in der Bewegung.
function initWettkampfStrahl() {
  const scr = document.getElementById('screen-wettkaempfe');   // v480: eigene Vollbildseite
  if (!scr) return;
  scr.addEventListener('scroll', () => {
    if (!_wkOffen) return;
    _wkOffen = null;
    document.querySelectorAll('#races-list .wk-punkt.offen').forEach(p => _wkKarteKlappen(p, false));
  }, { passive: true });
}

function wettkampfKarte(r, lauf) {
  const [y, m, d] = r.date.split('-').map(Number);
  const datum = new Date(y, m - 1, d).toLocaleDateString('de-DE',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // Aus einem Termin wird eine Ergebniskarte, SOBALD an dem Tag ein Lauf in der Tabelle steht
  // — ohne Zutun (Leonard-Entscheidung 06.09.2026, „Variante D"). Zwei Zwischenzustaende
  // fangen die Faelle ab, in denen noch nichts da ist:
  //   kuenftig            → „Steht noch an", kein Knopf. Es gibt nichts zu holen.
  //   vorbei, < 8 Tage    → „Noch keine Laufdaten" samt Abruf-Knopf. Normalfall direkt nach
  //                          dem Rennen: Health Auto Export hat vielleicht schon geschrieben,
  //                          FitTrack liest aber nur auf Anforderung.
  //   vorbei, >= 8 Tage   → NOTAUSGANG „Werte fehlen", auffaellig. So lange sollte es nicht
  //                          dauern; hier stimmt etwas nicht (Lauf nie aufgezeichnet, andere
  //                          Kategorie in der Tabelle, Termin verschoben).
  // Die Grenze ist bewusst grosszuegig — eine Woche Urlaub ohne App soll keine Warnung ausloesen.
  const WK_KULANZ_TAGE = 7;
  const heute = new Date(); heute.setHours(0, 0, 0, 0);
  const tag = new Date(y, m - 1, d);
  const kuenftig = tag > heute;
  const tageHer = Math.round((heute - tag) / TAG_MS);
  const ueberfaellig = !kuenftig && tageHer > WK_KULANZ_TAGE;

  // Liegt ein Lauf vor, zeigt die Karte DENSELBEN Inhalt wie die Laufdetailansicht
  // (`laufDetailInhalt`, seit 28.09.2026 — vorher sechs eigene Kacheln): gruener Kopf, Puls und
  // Hoehe, „Geplant" und Notiz. Ein Wettkampf sieht damit aus wie jeder andere Lauf.

  // Der Abruf-Knopf ruft dieselbe Funktion wie „Aktualisieren" in den Einstellungen. Er MUSS
  // `stopPropagation` rufen, sonst oeffnet der Tipp zugleich den Bearbeiten-Dialog der Karte.
  const holKnopf = `<button class="btn btn-sm wk-hol-btn" onclick="event.stopPropagation();runLaeufeLaden({interactive:true})">`
    + `Laufdaten holen</button>`;

  const koerper = lauf
    ? `<div class="wk-lauf">${laufDetailInhalt(r.date, lauf)}</div>`
    : kuenftig
      ? `<div class="wk-leer wk-anstehend">Steht noch an</div>`
      : ueberfaellig
        ? `<div class="wk-fehlt">
             <div class="wk-fehlt-txt"><strong>Werte fehlen</strong>
               Zu diesem Tag steht kein Lauf in der Tabelle — seit ${tageHer} Tagen.</div>
             ${holKnopf}
           </div>`
        : `<div class="wk-wartet"><span class="wk-leer">Noch keine Laufdaten.</span>${holKnopf}</div>`;

  // Ein Tipp oeffnet denselben Dialog wie das „+", nur mit gefuellten Feldern — sonst gaebe es
  // keinen Weg, einen Vertipper zu berichtigen oder einen Termin wieder zu entfernen.
  const zustand = kuenftig ? ' wk-kuenftig' : (!lauf && ueberfaellig ? ' wk-offen' : '');
  return `<div class="chart-card-v2 wk-card${zustand}" data-date="${r.date}"
       onclick="openRaceDialog('${r.date}')">
    <div class="wk-kopf">
      <div class="chart-card-v2-title wk-name">${escapeHtml(r.name || 'Wettkampf')}</div>
      <div class="wk-datum">${datum}</div>
    </div>
    ${koerper}
  </div>`;
}

// ── Wettkampf eintragen / bearbeiten ───────────────────────────────
// `_raceEditDate` merkt, WELCHER Eintrag bearbeitet wird (null = neuer). Das Datum ist der
// Schluessel: Pro Tag gibt es hoechstens einen Wettkampf.
let _raceEditDate = null;
function openRaceDialog(date) {
  _raceEditDate = date || null;
  const vorhanden = date ? DB.getRaces().find(r => r.date === date) : null;
  document.getElementById('race-dialog-title').textContent =
    vorhanden ? 'Wettkampf bearbeiten' : 'Wettkampf eintragen';
  document.getElementById('race-name').value = vorhanden ? (vorhanden.name || '') : '';
  document.getElementById('race-datum').value = vorhanden ? vorhanden.date : '';
  // „Löschen" gibt es nur beim Bearbeiten. `visibility` statt `display`, damit die Knopfzeile
  // in beiden Faellen gleich breit bleibt und „Speichern" nicht springt.
  document.getElementById('race-del-btn').style.visibility = vorhanden ? '' : 'hidden';
  openModal('modal-race');
}

function saveRaceFromDialog() {
  const name = document.getElementById('race-name').value.trim();
  const datum = document.getElementById('race-datum').value;   // 'YYYY-MM-DD', schon lokal
  if (!datum) { showToast('Bitte ein Datum wählen'); return; }
  const liste = DB.getRaces().filter(r => r.date !== _raceEditDate && r.date !== datum);
  liste.push({ date: datum, name: name || 'Wettkampf' });
  DB.saveRaces(liste);
  const neu = !_raceEditDate || _raceEditDate !== datum;
  _raceEditDate = null;
  closeModal('modal-race');
  _wettkampfNeuZeichnen();
  // Ein neuer Termin kommt wie eine Karte von unten herein — sonst steht er einfach da.
  if (neu) _zeileEinblenden(document.querySelector(`#races-list [data-date="${datum}"]`));
}

function deleteRaceFromDialog() {
  const datum = _raceEditDate;
  if (!datum) return;
  const r = DB.getRaces().find(x => x.date === datum);
  confirmAction('Wettkampf löschen?', `„${(r && r.name) || 'Wettkampf'}" wird aus dem Kalender entfernt.`, () => {
    _raceEditDate = null;
    closeModal('modal-race');
    // Eintrag wegklappen, dann loeschen (16.09.2026). `data-date` trifft im Zeitstrahl den
    // Punkt und in der Liste die Karte — beide tragen dieselbe Kennung.
    const zeile = document.querySelector(`#races-list [data-date="${datum}"]`);
    _zeileWegKlappen(zeile).then(() => {
      withUndo('Wettkampf gelöscht', () => {
        DB.saveRaces(DB.getRaces().filter(x => x.date !== datum));
      }, _wettkampfNeuZeichnen);
      _wettkampfNeuZeichnen();
    });
  }, { danger: true, confirmLabel: 'Löschen' });
}

// Nach jeder Aenderung: die Liste UND jeden Kalender, der den Tag zeigen koennte.
function _wettkampfNeuZeichnen() {
  renderWettkaempfe();
  if (document.getElementById('cal-grid')) renderTrainingCalendar('cal', 'ov-cal-card');
  if (document.getElementById('pcal-grid') && (plansViewMode === 'plans' || plansViewMode === 'runplans'))
    renderTrainingCalendar('pcal', 'plans-cal-card');
}

function toggleLibDaysArchive() {
  libDaysArchiveExpanded = !libDaysArchiveExpanded;
  _archivKlappen('libdays-list', libDaysArchiveExpanded, renderLibDays);
}

// Eine Kachel der Seite „Gymtage" — auch im Fenster „Aus den Gymtagen" (v462).
// `extra.tage` (Wochentage, an denen der Tag im Plan steht) und `extra.gewaehlt` (der Gymtag
// des angetippten Wochentags) nutzt nur das Wahlfenster (v463).
function _gymtagKachel(d, leiste, onclick, leisteTitel, extra) {
  const anzUeb = (d.exercises||[]).length;
  const setCount = (d.exercises||[]).reduce((a,e) => a + (e.targetSets||0), 0);
  const x = extra || {};
  return `<div class="plan-list-row pld-kachel${x.gewaehlt ? ' pld-gewaehlt' : ''}" onclick="${onclick}">
      ${leiste ? `<i class="pld-leiste" title="${leisteTitel}"></i>` : ''}
      <div class="plan-list-name">${pd(escapeHtml(d.name).replace(/\//g, '/<wbr>'))}</div>
      ${x.tage && x.tage.length ? `<div class="pld-tage">${x.tage.map(t => `<span>${t}</span>`).join('')}</div>` : ''}
      <div class="plan-list-meta">${anzUeb} ${anzUeb === 1 ? 'Übung' : 'Übungen'}<br>${setCount} Sätze</div>
    </div>`;
}

function renderLibDays() {
  // Seit v460 nur die VORLAGEN — die Kopien der Plaene erreicht man ueber deren Wochenplan.
  const days = DB.getTrainingDays().filter(_istVorlage);
  // Vorlagen, von denen der aktive Plan eine Kopie hat, bekommen die gruene Leiste
  // „Im aktuellen Plan" und werden in der Liste zuoberst einsortiert.
  const ap = getActivePlan();
  const activeDayIds = new Set(ap ? (ap.trainingDays || []).map(d => d.vorlageId || d.id) : []);
  const active = days.filter(d => !d.archived).sort((a,b) => {
    const ai = activeDayIds.has(a.id) ? 0 : 1, bi = activeDayIds.has(b.id) ? 0 : 1;
    if (ai !== bi) return ai - bi;                 // im aktuellen Plan zuerst
    return (a.createdAt||0) - (b.createdAt||0);
  });
  const archived = days.filter(d => d.archived).sort((a,b) => (b.createdAt||0) - (a.createdAt||0));
  syncPlansArchivBtn();
  // KOMPAKTE Kachel, drei pro Zeile (Leonard-Wunsch 07.09.2026). Auf 375px bleiben je Kachel
  // rund 109px, davon 81px Text — dafuer ist der bisherige Aufbau (Name, Meta, Chip und Pfeil
  // nebeneinander) zu breit. Deshalb:
  //   · Uebungen und Saetze stehen UNTEREINANDER statt durch „•" getrennt. Nebeneinander
  //     braechen sie ohnehin um, aber an einer beliebigen Stelle.
  //   · Der Pfeil „›" faellt weg — er kostet Breite und sagt nichts, was die Kachel nicht
  //     schon durch ihre Antippbarkeit zeigt.
  //   · „Im aktuellen Plan" ist die LEISTE oben (`.pld-leiste`, 26.09.2026) — vorher ein Punkt
  //     unten rechts, davor ein Chip (dessen Text misst rund 95px und passt nicht). Die
  //     Langfassung steht im `title`. Unten links stehen die Muskelgruppen als Punkte.
  //   · Nach jedem SCHRAEGSTRICH im Namen steht ein `<wbr>`: Ohne diese Trennstelle gilt
  //     „Shoulder/Legs" als EIN Wort und der Browser bricht es mitten im Wort um
  //     („Shoulder/Leg | s"). Mit `<wbr>` trennt er sauber nach dem Strich. Betrifft nur die
  //     Anzeige — gespeichert bleibt der Name unveraendert.
  const renderRow = (d) => _gymtagKachel(d, activeDayIds.has(d.id), `openLibDayDetail('${d.id}')`, 'Im aktuellen Plan');
  // (Kein Import-Button mehr nötig: im Referenz-Modell SIND alle Plan-Tage Bibliothek-Tage.
  //  Bestehende Pläne werden einmalig per migrateDayModelV2 verknüpft.)
  let html = '';
  if (!active.length && !archived.length) {
    html = `<div class="plan-day-empty" style="margin:24px 14px">Noch keine Gymtage — tippe auf das + oben rechts.</div>`;
  } else {
    html += active.map(renderRow).join('');
    if (archived.length) {
      if (libDaysArchiveExpanded) html += `<div class="archiv-inhalt">${
        _archivTitel('Archivierte Gymtage')}${archived.map(renderRow).join('')}</div>`;
    }
  }
  document.getElementById('libdays-list').innerHTML = html;
}

function createNewLibDay() {
  promptForName('Name des neuen Gymtags', 'Neuer Gymtag', (eingabe) => {
    const days = DB.getTrainingDays();
    const name = eindeutigerTagName(eingabe, days);
    const newDay = {
      id: 'libday_' + Date.now() + '_' + Math.floor(Math.random()*10000),
      name, exercises: [], notes: '', archived: false, createdAt: Date.now(),
    };
    days.push(newDay);
    DB.saveTrainingDays(days);
    showToast(`Gymtag "${name}" erstellt`);
    openLibDayDetail(newDay.id);
  });
}

// GYMTAGE WERDEN AUSSCHLIESSLICH HIER BEARBEITET (13.09.2026, Leonard-Entscheidung) — siehe
// den eigenen Abschnitt in CLAUDE.md. Zwei Wege fuehren auf diese Seite: die Kachel auf der
// Seite „Gymtage" und die Zeile im Trainingstage-Abschnitt einer Plan-Detailansicht.
// Der zweite Weg braucht einen RUECKWEG: `_applyTabState` raeumt `editingPlanId` ab, sobald
// man das Plan-Detail verlaesst — ohne diesen Merker landete der Zurueck-Pfeil in der
// Plan-LISTE statt im Plan, und der Plan waere nicht mehr der bearbeitete.
let _libDayZurueck = null;   // { screen: 'plan-detail', planId } oder null
function openLibDayDetail(id, zurueck) {
  editingLibDayId = id;
  _libDayZurueck = (zurueck === 'plan-detail' && editingPlanId)
    ? { screen: 'plan-detail', planId: editingPlanId } : null;
  resetDelEdit();
  showScreen('day-detail');
}
function closeLibDayDetail() {
  editingLibDayId = null;
  const z = _libDayZurueck; _libDayZurueck = null;
  // `editingPlanId` MUSS vor `showScreen` stehen: `_applyTabState` ruft `renderPlanDetail`,
  // und das liest den Edit-Kontext.
  if (z && z.planId) { editingPlanId = z.planId; showScreen('plan-detail'); return; }
  showScreen('gymtage');   // v480: die Gymtage sind eine eigene Vollbildseite
}
function _getEditingLibDay() { return DB.getTrainingDays().find(d => d.id === editingLibDayId) || null; }

// In welchen Gymplänen ist DIESER Tag? Im Referenz-Modell ist das ein trivialer,
// vollständiger Lookup über plan.dayIds (aktive Pläne) bzw. archivedDays (eingefrorene Pläne).
// Seit v460 zaehlt bei einer VORLAGE auch jede Kopie davon (`vorlageId`).
function getPlansContainingLibDay(libDayId) {
  if (!libDayId) return [];
  const lib = DB.getTrainingDays();
  const kopien = new Set(lib.filter(d => d.vorlageId === libDayId).map(d => d.id));
  const trifft = (d) => d && (d.id === libDayId || d.vorlageId === libDayId || kopien.has(d.id));
  return DB.getPlans().filter(p => {
    if (p.archived && Array.isArray(p.archivedDays)) return p.archivedDays.some(trifft);
    if (Array.isArray(p.dayIds)) return p.dayIds.some(id => id === libDayId || kopien.has(id));
    // Back-Compat (alte Plan-Form, noch nicht migriert)
    if (Array.isArray(p.trainingDays)) return p.trainingDays.some(d => d.id === libDayId || d.sourceLibDayId === libDayId);
    return false;
  });
}

function renderLibDayDetail() {
  const day = _getEditingLibDay();
  if (!day) { showScreen('gymtage'); return; }
  document.getElementById('day-detail-title').textContent = day.name;
  const setCount = (day.exercises||[]).reduce((a,e) => a + (e.targetSets||0), 0);
  document.getElementById('day-detail-subline').textContent =
    `${(day.exercises||[]).length} Übungen • ${setCount} Sätze${day.archived ? ' • archiviert' : ''}`;
  const nameEl = document.getElementById('day-name'); if (nameEl) nameEl.value = day.name || '';
  const notesEl = document.getElementById('day-notes'); if (notesEl) notesEl.value = day.notes || '';
  _mgWahlZeichnen(day);

  // In welchen Gymplänen ist dieser Tag (analog „Verwendet in" bei Übungen). EXAKT verknüpft
  // über sourceLibDayId — nur ab jetzt via Bibliothek hinzugefügte Tage; Altbestand/Import zeigen nichts.
  const usedInEl = document.getElementById('day-used-in');
  if (usedInEl) {
    const inPlans = getPlansContainingLibDay(day.id);
    usedInEl.innerHTML = inPlans.length
      ? `<label>In Gymplänen</label><div class="ex-item-using-list">${inPlans.map(p => `<span class="ex-item-day-chip">${escapeHtml(p.name)}${p.archived ? ' (archiviert)' : ''}</span>`).join('')}</div>`
      : `<label>In Gymplänen</label><div class="ex-item-using-empty">Noch in keinem Gymplan eingefügt.</div>`;
  }

  // Aktions-Button-Reihe: Archivieren-Label je nach Status. Die KOPIE eines Plans hat keine —
  // sie verlaesst den Plan, indem man sie im Wochenplan abwaehlt (v460).
  const aktionen = document.getElementById('day-aktionen');
  if (aktionen) aktionen.style.display = _istVorlage(day) ? '' : 'none';
  const archBtn = document.getElementById('day-archive-btn');
  if (archBtn) archBtn.textContent = day.archived ? '📦 Aus Archiv holen' : '📦 Archivieren';

  // Übungen im Workout-Tab-Stil: dieselben aex-v2-Preview-Cards via renderPreviewWorkout(mode='libday').
  // KEIN weißer mehr-card-Hintergrund — die Cards sitzen direkt auf dem Tab-Gradient (wie im Workouts-Tab).
  const addWrap = document.getElementById('day-add-ex-wrap');
  const exEditSlot = document.getElementById('day-ex-edit-slot');
  const visExs = (day.exercises || []);
  // Nur bei vorhandenen Übungen „Bearbeiten" anbieten
  const hasVis = visExs.some(pe => !!getEx(pe.exId));
  if (exEditSlot) exEditSlot.innerHTML = hasVis ? delEditBtn('libday-ex') : '';

  if (delEditActive('libday-ex')) {
    if (addWrap) addWrap.style.display = 'none';
    const items = visExs.map((pe, i) => {
      const ex = getEx(pe.exId); if (!ex) return null;
      return { id: i, name: ex.name, color: muscleColor(ex.muscle) };
    }).filter(Boolean);
    document.getElementById('day-ex-list').innerHTML = `<div style="padding:0 14px">${buildDelEditList(items)}</div>`;
  } else {
    if (addWrap) addWrap.style.display = '';
    if (visExs.length) {
      renderPreviewWorkout(day, 'libday', 'day-ex-list');
    } else {
      document.getElementById('day-ex-list').innerHTML =
        `<div class="plan-day-empty" style="color:rgba(255,255,255,0.85);background:transparent;margin:0 14px">Noch keine Übungen — tippe unten auf „+ Übung zum Gymtag hinzufügen".</div>`;
    }
  }
}

// ── MUSKELGRUPPEN EINES GYMTAGS (26.09.2026, Leonard-Wunsch) ─────────────────────────
// Eine Zeile Chips zwischen „Name des Trainingstags" und „Notizen", einer je Muskelgruppe.
// Alle sieben stehen in EINER Zeile (26.09.2026) — wie das geht, steht bei `.mg-wahl` im CSS.
// Dieselbe Bauart wie die Lauftage im Laufplan-Detail (`.lp-tagwahl-reihe`) — ein Tipp schaltet
// die Gruppe an oder aus, mehrere sind erlaubt. Ein angeschalteter Chip traegt die FARBE seiner
// Gruppe (`MUSCLE_META[].color`), dieselbe wie der Punkt im Uebungskatalog.
// GESPEICHERT wird `day.muscles` als Liste von Schluesseln in der Reihenfolge von
// `MUSCLE_ORDER` — nicht in der Tippreihenfolge, damit zwei Tage mit denselben Gruppen auch
// dieselbe Liste haben (die Kacheln faerben sich spaeter danach).
// KEINE Ableitung aus den Uebungen: Leonard gibt sie an. Ein Tag „Push" kann bewusst als
// „Brust · Schultern · Trizeps" gelten, auch wenn eine Bauchuebung mit drin steht.
// OHNE Neuaufbau der Seite (nur die Reihe wird neu gezeichnet) — ein Re-Render naehme dem
// Namensfeld darueber seine noch nicht gespeicherte Eingabe, wie im Laufplan-Detail.
function _mgWahlZeichnen(day) {
  const el = document.getElementById('day-muscles');
  if (!el) return;
  const an = new Set(day.muscles || []);
  el.innerHTML = MUSCLE_ORDER.map(m => {
    const meta = MUSCLE_META[m];
    const stil = an.has(m) ? ` style="background:${meta.color};border-color:${meta.color}"` : '';
    return `<button type="button" class="mg-wahl${an.has(m) ? ' an' : ''}"${stil}
             title="${escapeHtml(meta.name)}"
             onclick="toggleLibDayMuscle('${m}')">${escapeHtml(meta.name)}</button>`;
  }).join('');
}
function toggleLibDayMuscle(m) {
  const days = DB.getTrainingDays();
  const d = days.find(x => x.id === editingLibDayId); if (!d) return;
  const an = new Set(d.muscles || []);
  an.has(m) ? an.delete(m) : an.add(m);
  d.muscles = MUSCLE_ORDER.filter(k => an.has(k));   // feste Reihenfolge, nicht die Tippreihenfolge
  DB.saveTrainingDays(days);
  _mgWahlZeichnen(d);
}

// GLEICHNAMIGE GYMTAGE vermeiden (27.09.2026, Leonard-Wunsch): Technisch sind sie harmlos (alles
// laeuft ueber die Id), aber in jeder Liste und Auswahl, die nur den Namen zeigt, sind zwei
// „Push" nicht zu unterscheiden. Neu ENTSTEHENDE Tage (Kopie, Vorlage, Import, Zurueckholen aus
// dem Archiv, neu angelegt) bekommen deshalb einen Zusatz: „Push (2)", „Push (3)" …
// Verglichen wird ohne Gross-/Kleinschreibung und nur mit NICHT archivierten Tagen — archivierte
// stehen in einer eigenen Gruppe und sind dort ohnehin unterscheidbar.
// `tage` ist der Bestand, gegen den geprueft wird (beim Anlegen mehrerer Tage in einem Zug die
// schon ergaenzte Liste, damit auch die neuen untereinander eindeutig werden).
function eindeutigerTagName(name, tage, ausserId) {
  // Ohne eigene Liste zaehlen nur die VORLAGEN — die Kopien der Plaene tragen bewusst den Namen
  // ihrer Vorlage (v460). Wer innerhalb eines Plans pruefen will, reicht dessen Tage mit.
  const belegt = new Set((tage || DB.getTrainingDays().filter(_istVorlage))
    .filter(d => d && !d.archived && d.id !== ausserId)
    .map(d => String(d.name || '').trim().toLowerCase()));
  const gewuenscht = String(name || '').trim() || 'Gymtag';
  if (!belegt.has(gewuenscht.toLowerCase())) return gewuenscht;
  // Die Kopie einer Kopie heisst „Push (3)", nicht „Push (2) (2)".
  const basis = gewuenscht.replace(/ \(\d+\)$/, '');
  let n = 2;
  while (belegt.has(`${basis} (${n})`.toLowerCase())) n++;
  return `${basis} (${n})`;
}

function saveLibDayName() {
  const el = document.getElementById('day-name'); if (!el) return;
  const days = DB.getTrainingDays();
  const d = days.find(x => x.id === editingLibDayId); if (!d) return;
  d.name = el.value.trim() || 'Gymtag';
  DB.saveTrainingDays(days);
  document.getElementById('day-detail-title').textContent = d.name;
  // Beim UMBENENNEN wird nichts angehaengt — der Name ist bewusst getippt. Ein Hinweis genuegt.
  if (eindeutigerTagName(d.name, days, d.id) !== d.name) {
    showToast(`„${d.name}" gibt es schon als Gymtag — in Auswahllisten sind die beiden nicht zu unterscheiden`);
  }
}
function saveLibDayNotes() {
  const el = document.getElementById('day-notes'); if (!el) return;
  const days = DB.getTrainingDays();
  const d = days.find(x => x.id === editingLibDayId); if (!d) return;
  d.notes = el.value;
  DB.saveTrainingDays(days);
}
function toggleLibDayArchive() {
  const days = DB.getTrainingDays();
  const d = days.find(x => x.id === editingLibDayId); if (!d) return;
  d.archived = !d.archived;
  DB.saveTrainingDays(days);
  showToast(d.archived ? 'Gymtag archiviert' : 'Gymtag aus Archiv geholt');
  renderLibDayDetail();
}
function deleteCurrentLibDay() {
  const d = _getEditingLibDay(); if (!d) return;
  confirmAction('Gymtag löschen?',
    `"${d.name}" wird aus der Bibliothek gelöscht. Bereits in Pläne kopierte Tage bleiben dort erhalten.`,
    () => {
      const deletedId = editingLibDayId;
      const removed = DB.getTrainingDays().find(x => x.id === deletedId);
      withUndo('Gymtag gelöscht', () => {
        const days = DB.getTrainingDays().filter(x => x.id !== deletedId);
        DB.saveTrainingDays(days);
        if (removed) trashPut('day', removed.name || 'Gymtag', removed);
        editingLibDayId = null;
        showScreen('gymtage');
      }, () => renderLibDays());
    },
    { danger: true, confirmLabel: 'Löschen' });
}

// „+ Zu Trainingsplan" in der Detailansicht eines Gymtags (`modal-day-to-plan`) ist am 23.10.2026
// entfallen (v460): Ein Plan bekommt Gymtage nur noch ueber seinen Wochenplan, als eigene Kopie.

// Entfernt EINE Übung aus dem aktuell bearbeiteten Bibliotheks-Trainingstag — mit Sicherheits-Dialog.
function removeLibDayExercise(ei) {
  const days = DB.getTrainingDays();
  const day = days.find(d => d.id === editingLibDayId);
  if (!day || !day.exercises || !day.exercises[ei]) return;
  const exName = (getEx(day.exercises[ei].exId) || {}).name || 'Übung';
  confirmAction('Übung entfernen?', `„${exName}" wird aus dem Gymtag entfernt.`,
    () => {
      const d2 = DB.getTrainingDays();
      const dd = d2.find(d => d.id === editingLibDayId);
      if (!dd || !dd.exercises || !dd.exercises[ei]) return;
      dd.exercises.splice(ei, 1);
      DB.saveTrainingDays(d2);
      renderLibDayDetail();
    },
    { danger: true, confirmLabel: 'Entfernen' });
}

// ═══════════════════════════════════════════════
// BEARBEITEN-MODUS / LÖSCH-AUSWAHL (Auswählen-dann-Löschen)
// Pro Liste ein „Bearbeiten"-Button → Einträge werden ankreuzbar → „Löschen (N)"
// → kurzer Sicherheits-Dialog. KEIN globaler Entwurf; nur der Lösch-Vorgang wird gesammelt.
// Kontext: 'libday-ex' (Trainingstag-Detail-Übungen), IDs = Array-Index. ('plan-days' ist am
// 18.10.2026 entfallen, v454.) ('planday-ex' ist am 13.09.2026 mit dem
// Bearbeiten-Dialog des Plan-Details entfallen — Übungen ändert man nur noch im
// Trainingstag-Detail.)
// ═══════════════════════════════════════════════
let _delCtx = null;
let _delSel = new Set();
function delEditActive(ctx) { return _delCtx === ctx; }
function _rerenderDelCtx(ctx) {
  if (ctx === 'libday-ex') renderLibDayDetail();
}
function enterDelEdit(ctx) { _delCtx = ctx; _delSel = new Set(); _rerenderDelCtx(ctx); }
function exitDelEdit() { const c = _delCtx; _delCtx = null; _delSel = new Set(); if (c) _rerenderDelCtx(c); }
function resetDelEdit() { _delCtx = null; _delSel = new Set(); }
function toggleDelSel(id) {
  id = String(id);
  if (_delSel.has(id)) _delSel.delete(id); else _delSel.add(id);
  if (_delCtx) _rerenderDelCtx(_delCtx);
}
// „Bearbeiten"/„Fertig"-Umschalter für eine Liste
function delEditBtn(ctx) {
  const active = delEditActive(ctx);
  return `<button class="del-edit-toggle${active ? ' active' : ''}" onclick="${active ? 'exitDelEdit()' : `enterDelEdit('${ctx}')`}">${active ? 'Fertig' : 'Bearbeiten'}</button>`;
}
// Baut die ankreuzbare Liste + „Löschen (N)"-Leiste. items: [{id, name, color}]
function buildDelEditList(items) {
  const rows = (items || []).map(it => {
    const checked = _delSel.has(String(it.id));
    return `<div class="del-row${checked ? ' sel' : ''}" onclick="toggleDelSel('${it.id}')">
      <span class="del-check">${checked ? '✓' : ''}</span>
      <span class="del-row-stripe" style="background:${it.color}"></span>
      <span class="del-row-name">${escapeHtml(it.name)}</span>
    </div>`;
  }).join('');
  const n = _delSel.size;
  const bar = n > 0
    ? `<button class="del-confirm-btn" onclick="confirmDelEdit()">✕ Löschen (${n})</button>`
    : `<div class="del-edit-hint">Tippe die Einträge an, die du löschen möchtest.</div>`;
  return `<div class="del-edit-list">${rows || '<div class="del-edit-hint">Keine Einträge.</div>'}</div>${bar}`;
}
// „Löschen (N)" → Sicherheits-Dialog → löscht die markierten Einträge je Kontext
function confirmDelEdit() {
  const n = _delSel.size;
  if (!n) return;
  const ctx = _delCtx;
  const noun = `Übung${n > 1 ? 'en' : ''}`;
  const msg = 'Die markierten Übungen werden entfernt.';
  confirmAction(`${n} ${noun} wirklich löschen?`, msg,
    () => withUndo(`${n} ${noun} gelöscht`, () => _applyDelEdit(ctx), () => _rerenderDelCtx(ctx)),
    { danger: true, confirmLabel: 'Löschen' });
}
function _applyDelEdit(ctx) {
  const sel = _delSel;
  if (ctx === 'libday-ex') {
    const days = DB.getTrainingDays();
    const day = days.find(d => d.id === editingLibDayId);
    if (day && Array.isArray(day.exercises)) {
      day.exercises = day.exercises.filter((_, i) => !sel.has(String(i)));
      DB.saveTrainingDays(days);
    }
  }
  _delCtx = null; _delSel = new Set();
  _rerenderDelCtx(ctx);
}

// Start und Ende sind seit dem 04.09.2026 UNABHAENGIG voneinander — die Gesamtdauer wird aus
// beiden abgeleitet (Leonard-Wunsch, wie im Laufplan). Vorher schob ein neues Startdatum das
// Enddatum mit, und die Wochenzahl war ein eigenes Eingabefeld.
// `weeksTotal` bleibt GESPEICHERT, obwohl es rechnerisch redundant ist: Ein Dutzend Stellen
// lesen es (`_planProgramWeek`, Vorlagen, Sicherung). Es wird hier bei jeder Datumsaenderung
// nachgezogen, damit „Woche 5 / 12" nie den Datumsangaben widerspricht.
function _planDauerNachziehen(p) {
  if (p.startDate && p.endDate) p.weeksTotal = _weeksBetween(p.startDate, p.endDate);
}

function onStartDateChange() {
  const p = DB.getProgram();
  const start = _dateToMs(document.getElementById('prog-start').value);
  if (!start) return;
  if (p.endDate && start >= p.endDate) { showToast('Startdatum muss vor dem Enddatum liegen'); _renderAfterPlanEdit(); return; }
  p.startDate = start;
  if (!p.endDate) p.endDate = _planEnde(start, p.weeksTotal || 12);
  _planDauerNachziehen(p);
  DB.saveProgram(p);
  showToast('Gymplan aktualisiert');
  _renderAfterPlanEdit();
}

function onEndDateChange() {
  const p = DB.getProgram();
  const end = _dateToMs(document.getElementById('prog-end').value);
  if (!end) return;
  if (!p.startDate) p.startDate = Date.now();
  if (end <= p.startDate) { showToast('Enddatum muss nach Startdatum sein'); _renderAfterPlanEdit(); return; }
  p.endDate = end;
  _planDauerNachziehen(p);
  DB.saveProgram(p);
  showToast('Gymplan aktualisiert');
  _renderAfterPlanEdit();
}

// Gewaehlte Wochentage eines Gymplans (v451): `plan.wochentage`, ohne das Feld die Tage mit Gymtag.
function _gymWochentage(plan) {
  if (Array.isArray(plan.wochentage)) return plan.wochentage;
  return (plan.weekPlan || []).map((d, i) => d && d.planDayId ? i : -1).filter(i => i >= 0);
}
// Ein Tipp auf einen Wochentag schaltet ihn um. Abgewaehlt verliert er seinen Gymtag — sonst
// stuende im Kalender und in den Wochenkarten weiter ein Training, das man nicht mehr sieht.
function toggleGymWochentag(i) {
  // v461 (23.10.2026, Leonard-Wunsch): Die Zeile im Wochenplan klappt AUF bzw. ZU, statt zu
  // springen. Beim Abwaehlen faehrt erst die alte Zeile zu, dann wird gezeichnet; beim
  // Anwaehlen wird gezeichnet und die neue Zeile faehrt auf.
  // Gespeichert wird SOFORT, nur das Neuzeichnen wartet beim Abwaehlen auf die Bewegung —
  // ein zweiter Tipp waehrend der Bewegung zeichnet einfach mit dem neuesten Stand.
  const plan = _resolveEditPlan();
  const ab = !!plan && _gymWochentage(plan).includes(i);
  const alt = ab && document.querySelector(`#mehr-weekplan .wpe-row[data-tag="${i}"]`);
  const letzte = !!alt && alt.parentElement.querySelectorAll('.wpe-row').length === 1;
  _gymWochentagSchalten(i, false);
  const chip = document.querySelectorAll('#prog-wochentage .lp-tagwahl')[i];
  if (chip) chip.classList.toggle('an', !ab);
  if (alt && !letzte) { _wpeZeileFahren(alt, false, _renderAfterPlanEdit); return; }
  _renderAfterPlanEdit();   // letzte Zeile: der Hinweis ersetzt die Liste, nichts zu fahren
  if (!ab) _wpeZeileFahren(document.querySelector(`#mehr-weekplan .wpe-row[data-tag="${i}"]`), true);
}
// Faehrt EINE Zeile des Wochenplans auf (0 → volle Hoehe) bzw. zu. Hoehe, Polster und die
// Trennlinie oben fahren mit — die Zeile ist `content-box` mit 14px Polster und 38.8px
// Mindesthoehe, ohne das bliebe bei 0 ein Streifen stehen.
function _wpeZeileFahren(el, auf, fertig) {
  fertig = fertig || (() => {});
  if (!el || !el.animate || _bewegungReduziert()) { fertig(); return; }
  const cs = getComputedStyle(el);
  const voll = { height: el.getBoundingClientRect().height + 'px', paddingTop: cs.paddingTop,
                 paddingBottom: cs.paddingBottom, borderTopWidth: cs.borderTopWidth, opacity: 1 };
  const null_ = { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', opacity: 0 };
  Object.assign(el.style, { overflow: 'hidden', boxSizing: 'border-box', minHeight: '0' });
  _klappBewegung(el, auf ? [null_, voll] : [voll, null_], () => {
    if (auf) Object.assign(el.style, { overflow: '', boxSizing: '', minHeight: '' });
    else el.style.height = '0px';
    fertig();
  });
}
function _gymWochentagSchalten(i, zeichnen) {
  DB._bearbeitetenPlanAendern(p => {
    const tage = _gymWochentage(p).slice();
    const k = tage.indexOf(i);
    if (k >= 0) {
      tage.splice(k, 1);
      if (p.weekPlan && p.weekPlan[i]) p.weekPlan[i].planDayId = null;
    } else { tage.push(i); tage.sort((a, b) => a - b); }
    p.wochentage = tage;
    _planKopienAufraeumen(p);
  });
  if (zeichnen !== false) _renderAfterPlanEdit();
}

// EIN PLAN BESTEHT GENAU AUS DEN GYMTAGEN SEINES WOCHENPLANS (v460, Leonard-Entscheidung):
// Steht eine Kopie an keinem Wochentag mehr, faellt sie aus `dayIds`. Aus dem Speicher
// verschwindet sie nur, wenn keine Einheit auf sie zeigt — sonst fehlte deren Name.
function _planKopienAufraeumen(p) {
  if (p.archived || !Array.isArray(p.dayIds)) return;
  const belegt = new Set((p.weekPlan || []).map(w => w && w.planDayId).filter(Boolean));
  const raus = p.dayIds.filter(id => !belegt.has(id));
  if (!raus.length) return;
  p.dayIds = p.dayIds.filter(id => belegt.has(id));
  const genutzt = new Set(DB.getWorkouts().map(w => w.planDayId));
  const aktiv = DB.getActive(); if (aktiv) genutzt.add(aktiv.planDayId);
  const lib = DB.getTrainingDays();
  const rest = lib.filter(d => !(raus.includes(d.id) && d.planId === p.id && !genutzt.has(d.id)));
  if (rest.length !== lib.length) DB.saveTrainingDays(rest);
}

// Die Wahl eines Gymtags fuer einen Wochentag kennt drei Arten von Werten:
//   '<id>'        ein Gymtag, den der Plan schon hat (dieselbe Kopie an mehreren Wochentagen)
//   'v:<id>'      eine VORLAGE — der Plan bekommt davon eine eigene Kopie
//   ''            kein Gymtag
// Gewaehlt wird im Fenster `openGymtagWahl` (`waehleGymtag`).
function saveWeekPlanDay(i, value) {
  DB._bearbeitetenPlanAendern(p => {
    let id = value || null;
    if (id && id.startsWith('v:')) {
      const lib = DB.getTrainingDays();
      const vorlage = lib.find(d => d.id === id.slice(2));
      if (!vorlage) return;
      // v468 (Leonard-Meldung): Hat der Plan noch eine AUSSORTIERTE Kopie dieser Vorlage (sie blieb
      // gespeichert, weil Einheiten auf sie zeigen), wird SIE wieder eingesetzt. Eine neue Kopie
      // trennte die bisherigen Einheiten vom Plantag — Kalender und Wochenkarten zeigten
      // vorgezogene/nachgeholte Trainings dann als offen.
      const alt = lib.find(d => d.planId === p.id && d.vorlageId === vorlage.id && !d.archived);
      if (alt) id = alt.id;
      else {
        const kopie = _tagKopieren(vorlage, p.id);
        lib.push(kopie); DB.saveTrainingDays(lib);
        id = kopie.id;
      }
    }
    _wochenplanSetzen(p, i, id);
  });
  _renderAfterPlanEdit();
}
// FENSTER ZUR WAHL DES GYMTAGS (v462, seit v463 der EINZIGE Weg, 23.10.2026, Leonard-Wunsch):
// dieselben Kacheln wie die Seite „Gymtage" (`_gymtagKachel`) auf dem Verlauf des Plan-Tabs.
// Oben „In diesem Plan" — die Kopien des Plans, jede mit den Wochentagen, an denen sie steht,
// der Gymtag DIESES Wochentags umrandet. Darunter „Weitere Gymtage" — die Vorlagen ohne Kopie im
// Plan (beim Waehlen kopiert). Ein Tipp waehlt GENAU EINEN Gymtag (Leonard-Entscheidung) und
// schliesst das Fenster; „Kein Gymtag" leert den Wochentag.
let _gymtagWahlTag = null;
function openGymtagWahl(i) {
  const plan = _resolveEditPlan(); if (!plan) return;
  _gymtagWahlTag = i;
  const wp = plan.weekPlan || [];
  const aktuell = wp[i] && wp[i].planDayId;
  const planTage = resolvePlanDays(plan);
  const sichtbar = _gymWochentage(plan);
  const tageVon = (id) => wp.map((w, k) => w && w.planDayId === id && sichtbar.includes(k) ? WOCHENTAGE_KURZ[k] : null).filter(Boolean);
  const inPlan = new Set(planTage.map(d => d.vorlageId).filter(Boolean));
  const weitere = plan.archived ? [] : DB.getTrainingDays()
    .filter(d => _istVorlage(d) && !d.archived && !inPlan.has(d.id))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const titel = (t) => `<div class="gymtag-wahl-abschnitt">${t}</div>`;
  let html = '';
  if (planTage.length) html += titel('In diesem Plan') + planTage.map(d =>
    _gymtagKachel(d, true, `waehleGymtag('${d.id}')`, 'In diesem Plan',
      { tage: tageVon(d.id), gewaehlt: d.id === aktuell })).join('');
  if (weitere.length) html += titel(planTage.length ? 'Weitere Gymtage' : 'Gymtage') +
    weitere.map(d => _gymtagKachel(d, false, `waehleGymtag('v:${d.id}')`)).join('');
  if (!html) html = `<div class="plan-day-empty">Noch keine Gymtage — lege sie im Plan-Tab auf der Seite „Gymtage" an.</div>`;
  document.getElementById('gymtag-wahl-titel').textContent = `Gymtag für ${WOCHENTAGE_LANG[i]}`;
  document.getElementById('gymtag-wahl-liste').innerHTML = html;
  const leeren = document.getElementById('gymtag-wahl-leeren');
  if (leeren) leeren.hidden = !aktuell;
  openModal('modal-gymtag-wahl');
}
function waehleGymtag(wert) {
  const i = _gymtagWahlTag;
  closeModal('modal-gymtag-wahl');
  if (i === null) return;
  saveWeekPlanDay(i, wert);
}

// Weist einem Wochentag einen Gymtag zu und haelt `dayIds` dazu passend.
// Altbestand ohne `wochentage`: die Auswahl vorher festschreiben, sonst verschwaende ein Tag,
// dessen Gymtag man auf „Gymtag wählen" zuruecksetzt, aus der Liste.
function _wochenplanSetzen(p, i, id) {
  if (!Array.isArray(p.wochentage)) p.wochentage = _gymWochentage(p);
  if (!p.weekPlan) p.weekPlan = JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
  if (!p.weekPlan[i]) return;
  p.weekPlan[i].planDayId = id;
  if (p.archived) return;   // archiviert: Tage stehen im Schnappschuss, `dayIds` bleibt unberuehrt
  p.dayIds = p.dayIds || [];
  if (id && !p.dayIds.includes(id)) p.dayIds.push(id);
  _planKopienAufraeumen(p);
}

// Generischer Confirm-Helper (ersetzt confirm(), das in PWA-Mode oft blockiert wird).
let _confirmActionCb = null;
let _confirmActionCancelCb = null;
function confirmAction(title, message, onConfirm, opts) {
  opts = opts || {};
  _confirmActionCb = onConfirm || null;
  _confirmActionCancelCb = opts.onCancel || null;
  document.getElementById('confirm-action-title').textContent = title;
  document.getElementById('confirm-action-msg').textContent = message;
  const btn = document.getElementById('confirm-action-yes');
  btn.textContent = opts.confirmLabel || 'Bestätigen';
  btn.className = `btn btn-full ${opts.danger ? 'btn-danger' : 'btn-primary'}`;
  openModal('modal-confirm-action');
}
function confirmActionYes() {
  const cb = _confirmActionCb;
  _confirmActionCb = null;
  _confirmActionCancelCb = null;
  closeModal('modal-confirm-action');
  if (cb) cb();
}
function confirmActionNo() {
  const cb = _confirmActionCancelCb;
  _confirmActionCb = null;
  _confirmActionCancelCb = null;
  closeModal('modal-confirm-action');
  if (cb) cb();
}

// Generischer Name-Input-Helper (ersetzt prompt(), das in PWA-Mode oft blockiert wird).
let _nameInputCallback = null;
let _nameInputCancelCb = null;
function promptForName(title, defaultValue, onConfirm, onCancel) {
  _nameInputCallback = onConfirm || null;
  _nameInputCancelCb = onCancel || null;
  document.getElementById('name-input-title').textContent = title;
  const field = document.getElementById('name-input-field');
  field.value = defaultValue || '';
  openModal('modal-name-input');
  setTimeout(() => { field.focus(); field.select(); }, 120);
  // Enter-Taste = bestätigen
  field.onkeydown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); confirmNameInput(); }
    else if (e.key === 'Escape') { e.preventDefault(); cancelNameInput(); }
  };
}
function confirmNameInput() {
  const val = (document.getElementById('name-input-field').value || '').trim();
  const cb = _nameInputCallback;
  _nameInputCallback = null;
  _nameInputCancelCb = null;
  closeModal('modal-name-input');
  if (val && cb) cb(val);
}
function cancelNameInput() {
  const cb = _nameInputCancelCb;
  _nameInputCallback = null;
  _nameInputCancelCb = null;
  closeModal('modal-name-input');
  if (cb) cb();
}

// Der Weg „+ Trainingstag hinzufügen" (Auswahl „Neu erstellen" oder „Aus Bibliothek") ist mit
// dem Abschnitt „Trainingstage" am 23.10.2026 entfallen (v460) — hinzugefuegt wird im Wochenplan.

// ═══════════════════════════════════════════════
// SCREEN: ÜBUNGEN (Catalog)
// ═══════════════════════════════════════════════
let openExerciseId = null;   // currently expanded exercise in catalog
let exCatalogSearch = ''; // Suchtext im Übungen-Tab (filtert nach Name, klappt Treffer-Gruppen auf)
function filterExerciseCatalog() {
  const el = document.getElementById('ex-catalog-search');
  exCatalogSearch = (el ? el.value : '').trim().toLowerCase();
  renderExercises();
}
function _exMatchesSearch(ex) {
  if (!exCatalogSearch) return true;
  return (ex.name || '').toLowerCase().includes(exCatalogSearch);
}
const collapsedExGroups = new Set(); // Set of group keys (muscle-key oder planDay-id) die eingeklappt sind
// Default: Muskelgruppen EINGEKLAPPT (Leonard-Wunsch). Plan-Gruppierung bleibt aufgeklappt.
MUSCLE_ORDER.forEach(m => collapsedExGroups.add('muscle:' + m));

function toggleExGroup(key) {
  const auf = collapsedExGroups.has(key);
  if (auf) collapsedExGroups.delete(key);
  else collapsedExGroups.add(key);
  // Mit Bewegung (13.09.2026). NICHT waehrend einer Suche: Dort sind alle Treffergruppen
  // zwangsweise offen, der Neuaufbau zoege eine gerade zugeklappte Gruppe sofort wieder auf.
  if (exCatalogSearch) { renderExercises(); return; }
  _gruppeKlappAnimieren(_exGruppe(key), auf, renderExercises);
}

// Gruppen-Keys der aktuell sichtbaren Übungen-Ansicht (Muskelgruppen).
function _currentExGroupKeys() {
  return MUSCLE_ORDER.map(m => 'muscle:' + m);
}

// Alle Gruppen auf einen Schlag ein-/ausklappen (Toggle): sind alle eingeklappt → ausklappen, sonst alle einklappen.
function toggleAllExGroups() {
  const keys = _currentExGroupKeys();
  if (!keys.length) return;
  const allCollapsed = keys.every(k => collapsedExGroups.has(k));
  // Nur die Gruppen bewegen, deren Zustand sich wirklich aendert — und am Ende EINMAL neu
  // zeichnen, wenn alle fertig sind (13.09.2026). Gruppen ohne Uebungen stehen gar nicht im
  // Markup; `_gruppeKlappAnimieren` ruft fuer sie sofort zurueck, der Zaehler geht trotzdem auf.
  const betroffen = keys.filter(k => allCollapsed ? collapsedExGroups.has(k) : !collapsedExGroups.has(k));
  if (allCollapsed) keys.forEach(k => collapsedExGroups.delete(k));
  else keys.forEach(k => collapsedExGroups.add(k));
  if (exCatalogSearch || !betroffen.length) { renderExercises(); return; }
  let offen = betroffen.length;
  const einmal = () => { if (--offen === 0) renderExercises(); };
  betroffen.forEach(k => _gruppeKlappAnimieren(_exGruppe(k), allCollapsed, einmal));
}

// "Im aktuellen Plan"-Logik: sucht IMMER im aktiven Plan (per Datum), nie im Edit-Kontext.
// Wenn der User gerade einen neuen Plan editiert, soll der Übungen-Tab trotzdem zeigen,
// in welchen Trainingstagen des AKTIVEN Plans (= heute laufender Plan) eine Übung verwendet wird.
function getPlanDaysUsingExercise(exId) {
  const active = getActivePlan();
  if (!active) return [];
  return active.trainingDays.filter(d => d.exercises.some(e => e.exId === exId));
}

// ── STILLSTAND (27.09.2026, Leonard-Wunsch) ──────────────────────────────────────────────
// Eine Uebung „stagniert", wenn ihre letzten STILLSTAND_EINHEITEN Einheiten KEINEN neuen
// Bestwert gebracht haben. Fortschritt heisst: schwererer Satz ODER beim gleichen Hoechstgewicht
// mehr Wiederholungen — sonst zaehlte ein Satz mehr Wiederholungen nicht als Fortschritt.
// NUR Uebungen, die gerade trainiert werden (letzte Einheit hoechstens STILLSTAND_AKTUELL_TAGE
// her) und die mindestens eine Einheit VOR dem Fenster haben — sonst gaebe es keinen Vergleich.
// Uebungen ohne Gewicht (Koerpergewicht) bleiben aussen vor.
const STILLSTAND_EINHEITEN = 4;
const STILLSTAND_AKTUELL_TAGE = 42;
let _stillstandCache = { roh: null, index: null };

// exId → { best, seit } fuer alle stagnierenden Uebungen. Zwischengespeichert, solange sich die
// Einheiten nicht aendern — der Katalog fragt fuer jede Zeile.
function stillstandIndex() {
  // Schluessel mit Koerpergewicht und Unterstuetzungs-Uebungen (v537): beides aendert die Rechnung.
  const roh = (localStorage.getItem('ft_workouts') || '') + '|' + koerpergewicht() + '|'
    + DB.getExercises().filter(e => e.assisted).map(e => e.id).join(',');
  if (_stillstandCache.roh === roh) return _stillstandCache.index;
  const verlauf = {};   // exId → [{ ts, kg, wdh }] je Einheit: schwerster Satz und seine Wdh.
  DB.getWorkouts().forEach(w => (w.exercises || []).forEach(ex => {
    if (ex.skipped || !Array.isArray(ex.sets)) return;
    let kg = 0, wdh = 0;
    const bw = _bwVon(w), exId = ex.exId || ex.id;
    ex.sets.forEach(satz => {
      const g = satzKg(exId, satz.weight, bw), r = parseInt(satz.reps, 10) || 0;
      if (!g || !r) return;
      if (g > kg || (g === kg && r > wdh)) { kg = g; wdh = r; }
    });
    if (!kg) return;
    const id = ex.exId || ex.id;
    (verlauf[id] = verlauf[id] || []).push({ ts: w.startTs, kg, wdh });
  }));
  const besser = (a, b) => a.kg > b.kg || (a.kg === b.kg && a.wdh > b.wdh);
  const grenze = Date.now() - STILLSTAND_AKTUELL_TAGE * TAG_MS;
  const index = {};
  Object.entries(verlauf).forEach(([id, liste]) => {
    if (liste.length <= STILLSTAND_EINHEITEN) return;
    liste.sort((a, b) => a.ts - b.ts);
    if (liste[liste.length - 1].ts < grenze) return;
    const fenster = liste.slice(-STILLSTAND_EINHEITEN);
    const best = liste.slice(0, -STILLSTAND_EINHEITEN).reduce((m, x) => besser(x, m) ? x : m);
    if (fenster.some(x => besser(x, best))) return;
    // Wie viele Einheiten seit dem Bestwert vergangen sind — mindestens das Fenster, oft mehr.
    index[id] = { best, seit: liste.filter(x => x.ts > best.ts).length };
  });
  _stillstandCache = { roh, index };
  return index;
}

// Erklaerung im aufgeklappten Katalogeintrag; leer, wenn die Uebung nicht stagniert.
function stillstandHinweisHTML(exId) {
  const st = stillstandIndex()[exId];
  if (!st) return '';
  const datum = new Date(st.best.ts).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  return `<div class="ex-stillstand">Seit ${st.seit} Gym Sessions kein neuer Bestwert. Bisher bester Satz: ${fmtKg(st.best.kg)} kg × ${st.best.wdh} am ${datum}.</div>`;
}

// Bestleistung + letzte Ausfuehrung. Gemeinsamer Baustein von Uebungskatalog und
// Detail-Modal, damit beide nicht auseinanderlaufen.
function exStatsHTML(exId) {
  const pr = getExercisePR(exId);
  const last = getLastExData(exId);
  const prVal = pr != null
    ? `<div class="ex-stat-val">${fmtKg(pr)}${kgZusatz(exId)}</div>`
    : `<div class="ex-stat-val muted">Noch keine</div>`;
  let lastVal;
  if (last) {
    const dateStr = new Date(last.date).toLocaleDateString('de-DE',
      { day:'numeric', month:'long', year:'2-digit' });
    const fmt = formatLastSets(last.sets) || '–';
    lastVal = `<div class="ex-stat-val">${fmt}<span class="date">· ${dateStr}</span></div>`;
  } else {
    lastVal = `<div class="ex-stat-val muted">Noch keine</div>`;
  }
  return `<div class="ex-item-stats">
    <div class="ex-stat ex-stat-pr">
      <div class="ex-stat-key">Bestleistung</div>
      ${prVal}
    </div>
    <div class="ex-stat ex-stat-last">
      <div class="ex-stat-key">Letzte Ausführung</div>
      ${lastVal}
    </div>
  </div>`;
}

// Entwicklung der Uebung — umschaltbar zwischen schwerstem Satz und Gesamtwiederholungen.
// Die Wahl bleibt je Uebung gespeichert (getExChartMode). Erst ab zwei Einheiten sinnvoll:
// ein einzelner Punkt ist keine Entwicklung. Gezeichnet wird ueber _zeichneExDiagramm().
function exChartHTML(exId, canvasId) {
  const mode = getExChartMode(exId);
  const enough = exHistPoints(exId, mode).length >= 2;
  // Die einklappbare Variante der Einheiten-Detailansicht (`opts.collapsible`/`opts.zu`) ist mit
  // v525 entfallen — dort klappt jetzt die ganze Uebungszeile.
  const kopf = '<span>Entwicklung</span>';
  return `<div class="ex-chart-block">
    <div class="ex-item-body-label ex-chart-head">
      ${kopf}
      <div class="stats-mode-toggle ex-chart-toggle" data-ex="${exId}">
        <div class="stats-mode-pill${mode === 'weight' ? ' active' : ''}" data-mode="weight"
             onclick="setExChartMode('${exId}','weight')">Gewicht</div>
        <div class="stats-mode-pill${mode === 'reps' ? ' active' : ''}" data-mode="reps"
             onclick="setExChartMode('${exId}','reps')">Wdh.</div>
      </div>
    </div>
    <div class="ex-chart-body">
      <div class="ex-chart-wrap" data-ex="${exId}"${enough ? '' : ' style="display:none"'}><canvas id="${canvasId}" data-ex="${exId}"></canvas></div>
      <div class="ex-chart-empty" data-ex="${exId}"${enough ? ' style="display:none"' : ''}>${exChartEmptyText(mode)}</div>
    </div>
  </div>`;
}

function buildExItemHTML(ex, context) {
  const meta = MUSCLE_META[ex.muscle] || MUSCLE_META.chest;
  // In by-plan view, an exercise may appear in multiple days — use a composite key
  // (dayId + exId) so only the tapped instance expands.
  const uniqueKey = (context && context.dayId) ? `${context.dayId}__${ex.id}` : ex.id;
  const isOpen = uniqueKey === openExerciseId;
  const usingDays = getPlanDaysUsingExercise(ex.id);
  const planTag = usingDays.length
    ? '<span class="ex-item-plan-tag">Im aktuellen Plan</span>' : '';
  const stillstandTag = stillstandIndex()[ex.id]
    ? '<span class="ex-item-stillstand-tag" title="Seit mehreren Gym Sessions kein neuer Bestwert">Stillstand</span>' : '';
  const usingBlock = usingDays.length
    ? `<div class="ex-item-using">
         <div class="ex-item-using-label">Verwendet in:</div>
         <div class="ex-item-using-list">
           ${usingDays.map(d => `<span class="ex-item-day-chip">${escapeHtml(d.name)}</span>`).join('')}
         </div>
       </div>`
    : `<div class="ex-item-using">
         <div class="ex-item-using-empty">Wird aktuell in keinem Gymtag verwendet.</div>
       </div>`;

  const statsBlock = exStatsHTML(ex.id);
  const chartBlock = !isOpen ? '' : exChartHTML(ex.id, 'ex-chart-' + uniqueKey);

  return `<div class="ex-item ${isOpen?'open':''}" id="ex-item-${uniqueKey}" style="--mc:${meta.color}">
    <div class="ex-item-head" onclick="toggleExItem('${uniqueKey}')">
      ${figKleinHTML(ex.id)}
      <div class="ex-item-name">${escapeHtml(ex.name)}</div>
      ${stillstandTag}
      ${planTag}
      <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
    </div>
    <div class="ex-item-body">
      ${statsBlock}
      ${stillstandHinweisHTML(ex.id)}
      ${chartBlock}
      <div class="ex-item-body-label">Notizen</div>
      <textarea class="ex-notes-area" placeholder="z. B. Form-Tipps, Hinweise, Bemerkungen…"
                onchange="saveExerciseNote('${ex.id}', this.value)">${escapeHtml(ex.notes || '')}</textarea>
      ${usingBlock}
      <div class="ex-item-actions">
        <button class="primary" onclick="openAddExerciseToPlanDay('${ex.id}')">+ Zu Gymtag</button>
        <button onclick="editExerciseFromCatalog('${ex.id}')">✎ Bearbeiten</button>
        <button class="danger" onclick="deleteExerciseFromCatalog('${ex.id}')" title="Löschen">✕ Löschen</button>
      </div>
    </div>
  </div>`;
}

function renderExercises() {
  // Alle-ein/ausklappen-Button: nur bei gruppierter Ansicht zeigen, Icon nach Zustand
  const filterBtn = document.getElementById('ex-plan-filter-btn');
  if (filterBtn) filterBtn.classList.toggle('active', exPlanFilterAn);
  const collBtn = document.getElementById('ex-collapse-all-btn');
  if (collBtn) {
    const keys = _currentExGroupKeys();
    collBtn.style.display = keys.length ? '' : 'none';
    collBtn.dataset.state = (keys.length && keys.every(k => collapsedExGroups.has(k))) ? 'collapsed' : 'expanded';
  }
  renderExercisesByMuscle();
  // Diagramm der aufgeklappten Übung zeichnen (das Markup steht erst nach dem Render im DOM)
  _renderOpenExerciseChart();
  figKatalogEinrichten();   // v597: Strichmaennchen je Zeile
}

// Katalog der Übungen (v512 eine Vollbildseite).
// ═══════════════════════════════════════════════
// STRICHMAENNCHEN IM UEBUNGSKATALOG (v597, Leonard-Wahl „Stil B, Variante A")
// ═══════════════════════════════════════════════
// Jede Uebung zeigt ein animiertes, drehbares Maennchen im Stil einer Gliederpuppe (graue, runde
// Glieder, Kopf gefuellt). Die trainierten Koerperteile leuchten in der Muskelgruppenfarbe der App
// (`MUSCLE_META`), die Hantel bzw. das Geraet ist mitgezeichnet.
// KEINE GIF-Dateien: Die App kennt rund 25 BEWEGUNGSMUSTER (`FIG_BEWEGUNG`) mit zwei bis drei
// Stellungen in 3D; gezeichnet wird live als SVG, gedreht um die senkrechte Achse.
// Jede Uebung hat ein Muster: Standarduebungen ueber `FIG_STANDARD`, eigene ueber die Felder
// `ex.bewegung`, `ex.geraet`, `ex.bank` (gewaehlt im Dialog „Übung bearbeiten", mit Vorschlag aus
// dem Namen, `figBewegungVorschlag`). Ohne Muster steht das Maennchen neutral da.
// Koordinaten: x links/rechts, y senkrecht (negativ = oben, Fuesse bei 0), z nach vorne.

const FIG_GRAU = '#9a9a94';
const FIG_GERAETE = { langhantel: 'Langhantel', kurzhanteln: 'Kurzhanteln', kabel: 'Kabelzug', maschine: 'Maschine', koerper: 'Körpergewicht' };
const FIG_BANK = { flach: 0, schraeg: 0.6, negativ: -0.26 };

// Standarduebungen → Muster, Geraet, Bank
const FIG_STANDARD = {
  bench_press: { b: 'bank_druecken', g: 'langhantel' }, incline_bench: { b: 'bank_druecken', g: 'langhantel', bank: 'schraeg' },
  chest_fly: { b: 'fliegende', g: 'kurzhanteln' }, cable_fly: { b: 'kabel_fliegende', g: 'kabel' },
  shoulder_press: { b: 'ueberkopf', g: 'kurzhanteln' }, lateral_raise: { b: 'seitheben', g: 'kurzhanteln' },
  front_raise: { b: 'frontheben', g: 'kurzhanteln' }, tricep_pushdown: { b: 'trizeps_druecken', g: 'kabel' },
  tricep_overhead: { b: 'trizeps_ueberkopf', g: 'kurzhanteln' }, dips: { b: 'dips', g: 'koerper' },
  deadlift: { b: 'kreuzheben', g: 'langhantel' }, pullup: { b: 'klimmzug', g: 'koerper' },
  lat_pulldown: { b: 'latzug', g: 'kabel' }, cable_row: { b: 'rudern_kabel', g: 'kabel' },
  barbell_row: { b: 'rudern_vorgebeugt', g: 'langhantel' }, face_pull: { b: 'face_pull', g: 'kabel' },
  shrug: { b: 'schulterziehen', g: 'kurzhanteln' }, bicep_curl: { b: 'curl', g: 'kurzhanteln' },
  hammer_curl: { b: 'curl', g: 'kurzhanteln' }, chin_up: { b: 'klimmzug', g: 'koerper' },
  squat: { b: 'kniebeuge', g: 'langhantel' }, leg_press: { b: 'beinpresse', g: 'maschine' },
  rdl: { b: 'rumaenisch', g: 'langhantel' }, leg_curl: { b: 'beinbeuger', g: 'maschine' },
  leg_extension: { b: 'beinstrecker', g: 'maschine' }, calf_raise: { b: 'wadenheben', g: 'kurzhanteln' },
  lunges: { b: 'ausfallschritt', g: 'kurzhanteln' }, hip_thrust: { b: 'hip_thrust', g: 'langhantel' },
  goblet_squat: { b: 'kniebeuge', g: 'kurzhanteln' },
};

// Grundhaltung (stehend, Arme haengen). Arme/Beine als EINE Seite (x positiv); die andere wird
// gespiegelt. `knL`/`fuL` usw. setzen eine Seite einzeln (Ausfallschritt).
const _FIG_GRUND = { hals: [0, -150, 0], becken: [0, -95, 0], ell: [21, -122, 2], han: [22, -96, 4], kn: [12, -50, 2], fu: [13, 0, 0], schY: 0 };
const _fig = (o) => Object.assign({}, _FIG_GRUND, o);
const _v = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// Liegend auf der Bank (Kopf nach hinten): Rumpf je nach Bankwinkel
const _figLiegend = (w, arme) => {
  const becken = [0, -55, 20];
  const hals = [0, -55 - 55 * Math.sin(w), 20 - 55 * Math.cos(w)];
  return arme.map(([e, h]) => _fig({ becken, hals, ell: _v(hals, e), han: _v(hals, h), kn: [14, -55, 62], fu: [16, 0, 70] }));
};
const _figBank = (P) => [{ typ: 'bank', a: [0, -47, 30], b: _v(P.hals, [0, 9, -10]) }];
// v609: Ausfuehrung „sitzend" — dieselben Stellungen wie stehend, Oberkoerper und Arme 40 tiefer,
// Beine im rechten Winkel auf der Bank. `_FIG_SV` = Varianten stehend/sitzend.
const _FIG_SV = { stehend: 'Stehend', sitzend: 'Sitzend' };
const _figSitzend = (o, stellungen) => o.variante !== 'sitzend' ? stellungen : stellungen.map(f => {
  const g = {};
  Object.keys(f).forEach(key => {
    if (/^(kn|fu)/.test(key)) return;
    g[key] = Array.isArray(f[key]) && /^(hals|becken|ell|han)/.test(key) ? _v(f[key], [0, 40, 0]) : f[key];
  });
  return Object.assign(g, { kn: [12, -55, 44], fu: [13, 0, 48] });
});
// v610: Grundhaltung sitzend (Maschinen) — Becken auf der Bank, Beine rechtwinklig
const _FIG_SITZ = { becken: [0, -55, 0], hals: [0, -110, 0], kn: [12, -55, 44], fu: [13, 0, 48] };
const _figSitzMitLehne = [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, { typ: 'bank', a: [0, -50, -20], b: [0, -118, -24] }];
// Sitz (und Lehne, wenn `lehne`); bei „stehend" nichts
const _figSitz = (lehne) => (P, k, e) => e.variante !== 'sitzend' ? []
  : [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, ...(lehne ? [{ typ: 'bank', a: [0, -50, -20], b: [0, -118, -24] }] : [])];

// Bewegungsmuster: `t` Titel, `gr` Gruppe in der Auswahl, `g` Standardgeraet, `m` Abschnitt →
// Muskelgruppe, `f(opt)` Stellungen, `p(P)` Geraete der Umgebung (Bank, Stange …), `anker`
// Kabelrolle(n), `blick` Startdrehung in Grad, `bank` = Bankwinkel waehlbar.
const FIG_BEWEGUNG = {
  // v610 (Leonard-Wunsch „überall, wo Maschinen möglich sind, auch sitzend"): Brustpresse und
  // Butterfly-Maschine sitzend mit Lehne; die Titel nennen die Lage nicht mehr, das tut die Ausführung.
  bank_druecken: { t: 'Brustdrücken', gr: 'Brust', g: 'langhantel', bank: true, blick: 65,
    m: { torso: 'chest', oberarm: 'triceps', schulter: 'shoulders' }, varianten: { liegend: 'Liegend', sitzend: 'Sitzend' },
    f: o => o.variante === 'sitzend'
      ? [_fig({ ..._FIG_SITZ, ell: [36, -100, -14], han: [30, -104, 10] }), _fig({ ..._FIG_SITZ, ell: [24, -106, 24], han: [20, -106, 50] })]
      : _figLiegend(FIG_BANK[o.bank] || 0, [[[36, 9, 8], [26, -10, 10]], [[24, -22, 6], [24, -48, 8]]]),
    p: (P, k, e) => e.variante === 'sitzend' ? _figSitzMitLehne : _figBank(P) },
  fliegende: { t: 'Fliegende', gr: 'Brust', g: 'kurzhanteln', bank: true, blick: 40,
    m: { torso: 'chest', schulter: 'shoulders' }, varianten: { liegend: 'Liegend', sitzend: 'Sitzend' },
    f: o => o.variante === 'sitzend'
      ? [_fig({ ..._FIG_SITZ, ell: [42, -108, 12], han: [68, -104, 10] }), _fig({ ..._FIG_SITZ, ell: [26, -106, 24], han: [8, -106, 46] })]
      : _figLiegend(FIG_BANK[o.bank] || 0, [[[40, 0, 8], [62, 6, 8]], [[26, -26, 8], [8, -46, 8]]]),
    p: (P, k, e) => e.variante === 'sitzend' ? _figSitzMitLehne : _figBank(P) },
  kabel_fliegende: { einarm: true, t: 'Fliegende am Kabel', gr: 'Brust', g: 'kabel', blick: 30, m: { torso: 'chest', schulter: 'shoulders' },
    anker: [[-70, -205, -12], [70, -205, -12]],
    f: o => o.kabel === 'unten'
      ? [_fig({ hals: [0, -148, 8], ell: [38, -130, 4], han: [52, -108, 8] }), _fig({ hals: [0, -148, 8], ell: [26, -150, 22], han: [8, -158, 42] })]
      : o.kabel === 'mitte'
      ? [_fig({ hals: [0, -148, 8], ell: [40, -138, 2], han: [62, -132, 6] }), _fig({ hals: [0, -148, 8], ell: [26, -134, 24], han: [8, -132, 46] })]
      : [_fig({ hals: [0, -148, 8], ell: [38, -142, 4], han: [58, -152, 10] }), _fig({ hals: [0, -148, 8], ell: [26, -128, 22], han: [8, -118, 42] })] },
  ueberkopf: { einarm: true, t: 'Drücken über Kopf', gr: 'Schultern', g: 'kurzhanteln', blick: 25, m: { schulter: 'shoulders', oberarm: 'triceps' }, varianten: _FIG_SV,
    f: o => _figSitzend(o, [_fig({ ell: [40, -130, 2], han: [36, -155, 4] }), _fig({ ell: [27, -172, 0], han: [20, -198, 0] })]), p: _figSitz(true) },
  seitheben: { einarm: true, t: 'Seitheben', gr: 'Schultern', g: 'kurzhanteln', blick: 20, m: { schulter: 'shoulders', oberarm: 'shoulders' }, varianten: _FIG_SV,
    f: o => _figSitzend(o, [_fig({ ell: [25, -122, 2], han: [27, -97, 4] }), _fig({ ell: [44, -145, 2], han: [69, -143, 4] })]), p: _figSitz(false) },
  frontheben: { einarm: true, t: 'Frontheben', gr: 'Schultern', g: 'kurzhanteln', blick: 55, m: { schulter: 'shoulders', oberarm: 'shoulders' }, varianten: _FIG_SV,
    f: o => _figSitzend(o, [_fig({ ell: [20, -122, 6], han: [20, -97, 10] }), _fig({ ell: [20, -147, 25], han: [20, -147, 51] })]), p: _figSitz(false) },
  schulterziehen: { t: 'Schulterziehen', gr: 'Schultern', g: 'kurzhanteln', blick: 25, m: { schulter: 'shoulders' }, varianten: _FIG_SV,
    f: o => _figSitzend(o, [_fig({}), _fig({ schY: -10, ell: [21, -132, 2], han: [22, -106, 4] })]), p: _figSitz(false) },
  face_pull: { t: 'Face Pull', gr: 'Schultern', g: 'kabel', blick: 55, m: { schulter: 'shoulders', torso: 'back' },
    anker: [[0, -160, 95]],
    f: () => [_fig({ ell: [20, -145, 24], han: [12, -140, 48] }), _fig({ ell: [44, -150, -6], han: [24, -160, 10] })] },
  curl: { einarm: true, t: 'Curl', gr: 'Arme', g: 'kurzhanteln', blick: 55, m: { oberarm: 'biceps' }, varianten: _FIG_SV,
    f: o => _figSitzend(o, [_fig({ ell: [21, -122, 3], han: [21, -96, 6] }), _fig({ ell: [21, -122, 4], han: [21, -122, 30] }), _fig({ ell: [21, -123, 5], han: [21, -146, 14] })]),
    p: _figSitz(false) },
  trizeps_druecken: { einarm: true, t: 'Trizeps drücken', gr: 'Arme', g: 'kabel', blick: 55, m: { oberarm: 'triceps' }, varianten: _FIG_SV,
    anker: [[0, -215, 32]],
    f: o => _figSitzend(o, [_fig({ ell: [19, -124, 6], han: [11, -138, 26] }), _fig({ ell: [19, -124, 6], han: [13, -99, 14] })]), p: _figSitz(true) },
  // v609 (Leonard-Meldung): am Kabel steht der Turm HINTER der Figur — das Seil kommt von hinten
  // ueber die Schulter (vorher stand er vorne und das Kabel lief durch den Kopf).
  trizeps_ueberkopf: { einarm: true, t: 'Trizeps über Kopf', gr: 'Arme', g: 'kurzhanteln', blick: 35, m: { oberarm: 'triceps' }, varianten: _FIG_SV,
    anker: [[0, -120, -80]], turm: [0, 0, -14],
    f: o => _figSitzend(o, [_fig({ ell: [16, -172, -4], han: [8, -152, -20] }), _fig({ ell: [16, -172, -4], han: [8, -197, -4] })]), p: _figSitz(true) },
  // v610 sitzend = Dip-Maschine: Griffe neben dem Sitz, Arme druecken nach unten
  dips: { t: 'Dips', gr: 'Arme', g: 'koerper', blick: 45, m: { oberarm: 'triceps', torso: 'chest' }, varianten: { barren: 'Am Barren', sitzend: 'Sitzend' },
    f: o => o.variante === 'sitzend'
      ? [_fig({ ..._FIG_SITZ, ell: [26, -90, -20], han: [26, -82, 4] }), _fig({ ..._FIG_SITZ, ell: [24, -84, -2], han: [26, -60, 2] })]
      : [_fig({ becken: [0, -95, -2], ell: [22, -122, -2], han: [24, -97, 2], kn: [10, -55, -18], fu: [10, -25, -30] }),
              _fig({ hals: [0, -125, 6], becken: [0, -72, 0], ell: [24, -108, -16], han: [24, -97, 2], kn: [10, -32, -12], fu: [10, -2, -22] })],
    p: (P, k, e) => e.variante === 'sitzend' ? _figSitzMitLehne : [-1, 1].flatMap(s => [{ typ: 'stange', a: [s * 26, -95, -28], b: [s * 26, -95, 38] },
      { typ: 'stange', a: [s * 26, -95, -24], b: [s * 26, 0, -24] }, { typ: 'stange', a: [s * 26, -95, 34], b: [s * 26, 0, 34] }]) },
  klimmzug: { t: 'Klimmzug', gr: 'Rücken', g: 'koerper', blick: 30, m: { torso: 'back', oberarm: 'biceps' },
    f: () => [_fig({ hals: [0, -152, 0], becken: [0, -97, 0], ell: [26, -177, 0], han: [30, -204, 0], kn: [10, -55, -10], fu: [10, -12, -24] }),
              _fig({ hals: [0, -195, 4], becken: [0, -140, 2], ell: [36, -178, -6], han: [30, -204, 0], kn: [10, -98, -8], fu: [10, -55, -22] })],
    p: () => [{ typ: 'stange', a: [-55, -206, 0], b: [55, -206, 0] }] },
  // v599: Turm VOR der Figur (Leonard-Wunsch), Ausfuehrung „vor die Brust" oder „hinter den Kopf"
  latzug: { t: 'Latzug sitzend', gr: 'Rücken', g: 'kabel', blick: 35, turm: [0, 0, 72], m: { torso: 'back', oberarm: 'biceps' }, kabelStange: true,
    anker: [[0, -218, 0]], varianten: { vor: 'Vor die Brust', hinter: 'Hinter den Kopf' },
    f: o => {
      const s = { becken: [0, -55, 0], kn: [12, -52, 44], fu: [13, 0, 48] };
      return o.variante === 'hinter'
        ? [_fig({ ...s, hals: [0, -108, 8], ell: [28, -130, 2], han: [32, -152, 0] }), _fig({ ...s, hals: [0, -107, 12], ell: [38, -98, -8], han: [30, -120, -16] })]
        : [_fig({ ...s, hals: [0, -108, 6], ell: [28, -130, 6], han: [32, -152, 6] }), _fig({ ...s, hals: [0, -106, -4], ell: [36, -88, -6], han: [30, -112, 4] })];
    },
    p: () => [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, { typ: 'polster', p: [-12, -63, 40] }, { typ: 'polster', p: [12, -63, 40] }] },
  rudern_kabel: { einarm: true, t: 'Rudern am Kabel sitzend', gr: 'Rücken', g: 'kabel', blick: 70, m: { torso: 'back', oberarm: 'biceps' },
    anker: [[0, -60, 95]],
    f: () => {
      const s = { becken: [0, -50, -10], hals: [0, -104, -2], kn: [12, -62, 32], fu: [13, -32, 62] };
      return [_fig({ ...s, ell: [18, -96, 22], han: [16, -90, 46] }), _fig({ ...s, ell: [25, -93, -20], han: [18, -88, 4] })];
    },
    p: () => [{ typ: 'bank', a: [0, -42, -32], b: [0, -42, 8] }, { typ: 'platte', a: [-24, -28, 68], b: [24, -28, 68] }] },
  // v610 sitzend = Rudermaschine mit Brustpolster
  rudern_vorgebeugt: { einarm: true, t: 'Rudern', gr: 'Rücken', g: 'langhantel', blick: 70, m: { torso: 'back', oberarm: 'biceps' },
    varianten: { vorgebeugt: 'Vorgebeugt', sitzend: 'Sitzend' },
    p: (P, k, e) => e.variante !== 'sitzend' ? [] : [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, { typ: 'bank', a: [0, -66, 24], b: [0, -106, 24] }],
    f: o => {
      if (o.variante === 'sitzend') return [_fig({ ..._FIG_SITZ, ell: [20, -104, 25], han: [18, -102, 50] }), _fig({ ..._FIG_SITZ, ell: [28, -100, -20], han: [22, -100, 4] })];
      const s = { becken: [0, -85, -20], hals: [0, -124, 19], kn: [12, -47, 10] };
      return [_fig({ ...s, ell: [22, -95, 20], han: [22, -70, 20] }), _fig({ ...s, ell: [26, -118, -6], han: [22, -96, 6] })];
    } },
  kreuzheben: { t: 'Kreuzheben', gr: 'Rücken', g: 'langhantel', blick: 65, m: { torso: 'back', oberschenkel: 'legs', unterschenkel: 'legs' },
    f: () => [_fig({ becken: [0, -72, -22], hals: [0, -111, 17], ell: [22, -84, 19], han: [22, -60, 20], kn: [12, -42, 16] }),
              _fig({ hals: [0, -150, 2], ell: [21, -122, 4], han: [21, -97, 6] })] },
  rumaenisch: { t: 'Rumänisches Kreuzheben', gr: 'Beine', g: 'langhantel', blick: 70, m: { oberschenkel: 'legs', torso: 'back' },
    f: () => [_fig({ becken: [0, -90, -24], hals: [0, -115, 25], ell: [22, -87, 26], han: [22, -62, 27], kn: [12, -47, -4] }),
              _fig({ hals: [0, -150, 2], ell: [21, -122, 4], han: [21, -97, 6] })] },
  kniebeuge: { t: 'Kniebeuge', gr: 'Beine', g: 'langhantel', blick: 55, m: { oberschenkel: 'legs', unterschenkel: 'legs' },
    f: o => {
      const vorne = o.geraet !== 'langhantel';
      const a0 = vorne ? { ell: [16, -128, 14], han: [6, -140, 22] } : { ell: [32, -128, -14], han: [30, -150, -14] };
      const d = [0, 42, -4];
      return [_fig(a0), _fig({ becken: [0, -58, -28], hals: [0, -108, -4], ell: _v(a0.ell, d), han: _v(a0.han, d), kn: [13, -46, 24] })];
    } },
  ausfallschritt: { t: 'Ausfallschritt', gr: 'Beine', g: 'kurzhanteln', blick: 70, m: { oberschenkel: 'legs', unterschenkel: 'legs' },
    f: () => [_fig({}), _fig({ hals: [0, -110, -2], becken: [0, -55, -4], ell: [21, -82, 0], han: [22, -57, 2],
      knL: [-12, -45, 40], fuL: [-13, 0, 40], knR: [12, -10, -20], fuR: [13, 0, -62] })] },
  hip_thrust: { t: 'Hip Thrust', gr: 'Beine', g: 'langhantel', blick: 75, m: { oberschenkel: 'legs' },
    f: () => [_fig({ hals: [0, -45, -40], becken: [0, -18, 0], ell: [28, -40, -18], han: [26, -24, 0], kn: [13, -45, 30], fu: [14, 0, 45] }),
              _fig({ hals: [0, -48, -46], becken: [0, -48, 8], ell: [28, -58, -20], han: [26, -56, 8], kn: [13, -50, 48], fu: [14, 0, 45] })],
    p: () => [{ typ: 'bank', a: [-40, -40, -50], b: [40, -40, -50] }] },
  beinpresse: { t: 'Beinpresse', gr: 'Beine', g: 'maschine', blick: 75, beinMaschine: true, maschTurm: [-62, 0, -40], m: { oberschenkel: 'legs', unterschenkel: 'legs' },
    f: () => {
      const s = { becken: [0, -55, 0], hals: [0, -95, -40], ell: [24, -72, -14], han: [24, -58, 4] };
      return [_fig({ ...s, kn: [13, -98, 22], fu: [14, -110, 68] }), _fig({ ...s, kn: [13, -80, 44], fu: [14, -104, 90] })];
    },
    // Fussplatte: quer (links–rechts) UND senkrecht zur Beinrichtung, damit sie aus jeder Richtung zu sehen ist
    p: P => {
      const m = P.fuL.map((v, j) => (v + P.fuR[j]) / 2), dy = P.fuL[1] - P.knL[1], dz = P.fuL[2] - P.knL[2];
      const l = Math.hypot(dy, dz) || 1, n = [0, -dz / l * 24, dy / l * 24], m2 = _v(m, [0, dy / l * 6, dz / l * 6]);
      // Schlitten-Schienen: in Beinrichtung, die Platte faehrt darauf (v598)
      const sch = [-1, 1].map(sg => ({ typ: 'stange', a: [sg * 30, -118, 54], b: [sg * 30, -100, 118] }));
      return [{ typ: 'bank', a: [0, -47, -4], b: [0, -47, 24] }, { typ: 'bank', a: [0, -52, -6], b: [0, -94, -48] }, ...sch,
              { typ: 'stange', a: _v(m2, [-26, 0, 0]), b: [-30, m2[1] + 4, m2[2] + 4] }, { typ: 'stange', a: _v(m2, [26, 0, 0]), b: [30, m2[1] + 4, m2[2] + 4] },
              { typ: 'platte', a: _v(m2, [-26, 0, 0]), b: _v(m2, [26, 0, 0]) }, { typ: 'platte', a: _v(m2, n), b: _v(m2, n.map(v => -v)) }];
    } },
  // v610 sitzend: Beine gestreckt nach vorne, Polster hinter den Fersen, Unterschenkel beugen nach unten
  beinbeuger: { t: 'Beinbeuger', gr: 'Beine', g: 'maschine', blick: 80, beinMaschine: true, maschTurm: [-55, 0, 70], m: { oberschenkel: 'legs' },
    varianten: { liegend: 'Liegend', sitzend: 'Sitzend' },
    f: o => {
      if (o.variante === 'sitzend') {
        const t = { becken: [0, -57, -8], hals: [0, -112, -14], ell: [24, -84, -6], han: [26, -60, 4], kn: [12, -57, 38] };
        return [_fig({ ...t, fu: [12, -50, 88] }), _fig({ ...t, fu: [12, -12, 22] })];
      }
      const s = { becken: [0, -60, 0], hals: [0, -60, -55], ell: [24, -50, -78], han: [18, -62, -98], kn: [12, -60, 45] };
      return [_fig({ ...s, fu: [12, -60, 95] }), _fig({ ...s, fu: [12, -108, 62] })];
    },
    p: (P, k, e) => e.variante === 'sitzend'
      ? [{ typ: 'bank', a: [0, -49, -22], b: [0, -49, 26] }, { typ: 'bank', a: [0, -54, -24], b: [0, -110, -28] },
         { typ: 'polster', p: _v(P.fuL, [-4, 4, -6]) }, { typ: 'polster', p: _v(P.fuR, [4, 4, -6]) },
         ...[-1, 1].map(sg => ({ typ: 'hebel', a: [sg * 24, P.knL[1], P.knL[2]], b: [sg * 24, P.fuL[1] + 4, P.fuL[2] - 6] }))]
      : [{ typ: 'bank', a: [0, -51, -62], b: [0, -51, 42] }, { typ: 'polster', p: _v(P.fuL, [-4, 0, 6]) }, { typ: 'polster', p: _v(P.fuR, [4, 0, 6]) },
             ...[-1, 1].map(sg => ({ typ: 'hebel', a: [sg * 24, P.knL[1], P.knL[2]], b: [sg * 24, P.fuL[1], P.fuL[2] + 6] }))] },
  beinstrecker: { t: 'Beinstrecker sitzend', gr: 'Beine', g: 'maschine', blick: 75, beinMaschine: true, maschTurm: [-58, 0, -30], m: { oberschenkel: 'legs' },
    f: () => {
      const s = { becken: [0, -57, -8], hals: [0, -112, -14], ell: [24, -84, -6], han: [26, -60, 4], kn: [12, -57, 38] };
      return [_fig({ ...s, fu: [12, -8, 44] }), _fig({ ...s, fu: [12, -70, 86] })];
    },
    p: P => [{ typ: 'bank', a: [0, -49, -22], b: [0, -49, 26] }, { typ: 'bank', a: [0, -54, -24], b: [0, -110, -28] },
             { typ: 'polster', p: _v(P.fuL, [-4, -4, 6]) }, { typ: 'polster', p: _v(P.fuR, [4, -4, 6]) },
             ...[-1, 1].map(sg => ({ typ: 'hebel', a: [sg * 24, P.knL[1], P.knL[2]], b: [sg * 24, P.fuL[1] - 4, P.fuL[2] + 6] }))] },
  // v609: sitzend — Gewicht auf den Knien, die Fersen heben die Knie an
  wadenheben: { t: 'Wadenheben', gr: 'Beine', g: 'kurzhanteln', blick: 70, m: { unterschenkel: 'legs' }, varianten: _FIG_SV,
    f: o => o.variante === 'sitzend'
      ? [_fig({ becken: [0, -55, 0], hals: [0, -110, 2], ell: [22, -86, 18], han: [16, -64, 40], kn: [12, -55, 44], fu: [13, 0, 48] }),
         _fig({ becken: [0, -55, 0], hals: [0, -110, 2], ell: [22, -90, 18], han: [16, -72, 40], kn: [12, -64, 44], fu: [13, -9, 50] })]
      : [_fig({}), _fig({ hals: [0, -159, 0], becken: [0, -104, 0], ell: [21, -131, 2], han: [22, -105, 4], kn: [12, -59, 2], fu: [13, -9, 0] })],
    p: _figSitz(false) },
  // v610 sitzend = Bauchmaschine: Griffe an den Schultern, Rumpf rollt nach vorne
  crunch: { t: 'Crunch', gr: 'Bauch', g: 'koerper', blick: 80, m: { torso: 'core' }, varianten: { liegend: 'Liegend', sitzend: 'Sitzend' },
    p: _figSitz(false),
    f: o => {
      if (o.variante === 'sitzend') {
        const arme = h => ({ hals: h, ell: _v(h, [24, 22, 14]), han: _v(h, [14, 2, 16]) });
        return [_fig({ ..._FIG_SITZ, ...arme([0, -110, -4]) }), _fig({ ..._FIG_SITZ, ...arme([0, -100, 30]) })];
      }
      const s = { becken: [0, -10, 10], kn: [12, -45, 40], fu: [13, 0, 75] };
      return [_fig({ ...s, hals: [0, -10, -45], ell: [30, -14, -37], han: [10, -22, -51] }),
              _fig({ ...s, hals: [0, -38, -36], ell: [30, -42, -28], han: [10, -50, -42] })];
    } },
  plank: { t: 'Unterarmstütz', gr: 'Bauch', g: 'koerper', blick: 80, m: { torso: 'core' },
    f: () => {
      const s = { hals: [0, -30, -45], ell: [16, -3, -44], han: [10, -3, -70], kn: [12, -14, 52], fu: [13, -3, 95] };
      return [_fig({ ...s, becken: [0, -24, 10] }), _fig({ ...s, becken: [0, -30, 10] })];
    } },
  // v604 (Leonard-Wunsch): Curl auf der Schrägbank — Rumpf 45° zurückgelehnt, Arme hängen senkrecht
  schraeg_curl: { einarm: true, t: 'Curl auf der Schrägbank', gr: 'Arme', g: 'kurzhanteln', blick: 75, m: { oberarm: 'biceps' },
    f: () => {
      const s = { becken: [0, -55, 0], hals: [0, -94, -39], ell: [22, -66, -37], kn: [13, -55, 42], fu: [14, 0, 46] };
      return [_fig({ ...s, han: [22, -40, -35] }), _fig({ ...s, han: [22, -66, -11] }), _fig({ ...s, han: [22, -90, -26] })];
    },
    p: () => [{ typ: 'bank', a: [0, -47, -6], b: [0, -47, 22] }, { typ: 'bank', a: [0, -50, -8], b: [0, -98, -52] }] },
  // v601 (Leonard-Wunsch): Kurzhantel-Rudern einarmig, linkes Knie und linke Hand auf der Bank
  kh_rudern: { t: 'Kurzhantel-Rudern einarmig', gr: 'Rücken', g: 'kurzhanteln', blick: 290, nurRechts: true, m: { torso: 'back', oberarm: 'biceps' },
    f: () => {
      const s = { becken: [0, -80, -25], hals: [0, -85, 30], ellL: [-22, -66, 32], hanL: [-22, -50, 34],
                  knL: [-12, -50, -15], fuL: [-13, -50, -58], knR: [14, -42, -20], fuR: [16, 0, -30] };
      return [_fig({ ...s, ellR: [22, -58, 30], hanR: [22, -34, 32] }), _fig({ ...s, ellR: [24, -98, 8], hanR: [22, -78, 18] })];
    },
    p: () => [{ typ: 'bank', a: [-16, -44, -66], b: [-16, -44, 44] }] },
  // v609 (Leonard-Wunsch): Rudern brustgestützt — bauchab auf der Schrägbank, Füße hinten am Boden
  brust_rudern: { einarm: true, t: 'Rudern auf der Schrägbank', gr: 'Rücken', g: 'kurzhanteln', blick: 70, m: { torso: 'back', oberarm: 'biceps' },
    f: () => {
      const s = { becken: [0, -62, -28], hals: [0, -104, 12], kn: [13, -32, -50], fu: [14, 0, -88] };
      return [_fig({ ...s, ell: [22, -76, 16], han: [22, -50, 18] }), _fig({ ...s, ell: [28, -100, -12], han: [24, -80, 0] })];
    },
    p: () => [{ typ: 'bank', a: [0, -50, -16], b: [0, -92, 24] }, { typ: 'bank', a: [0, -42, -24], b: [0, -42, 4] }] },
  // ── v599 (Leonard-Wunsch) ──────────────────────────────────────────────────────────
  // v610 sitzend = Rueckenstrecker-Maschine: Polster am oberen Ruecken, Rumpf von vorgebeugt nach aufrecht
  rueckenstrecker: { t: 'Rückenstrecker', gr: 'Rücken', g: 'koerper', blick: 80, m: { torso: 'back', oberschenkel: 'legs' },
    varianten: { stuhl: 'Römischer Stuhl', sitzend: 'Sitzend' },
    f: o => {
      if (o.variante === 'sitzend') {
        const arme = h => ({ hals: h, ell: _v(h, [22, 22, 10]), han: _v(h, [-4, 12, 14]) });
        return [_fig({ ..._FIG_SITZ, ...arme([0, -94, 39]) }), _fig({ ..._FIG_SITZ, ...arme([0, -109, -12]) })];
      }
      const s = { becken: [0, -75, 8], kn: [12, -40, -18], fu: [13, -8, -45] };
      const arme = h => ({ hals: h, ell: _v(h, [24, 6, 6]), han: _v(h, [10, -8, 4]) });
      return [_fig({ ...s, ...arme([0, -35, 48]) }), _fig({ ...s, ...arme([0, -118, 42]) })];
    },
    p: (P, k, e) => e.variante === 'sitzend'
      ? [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, { typ: 'polster', p: _v(P.hals, [-10, 12, -14]) }, { typ: 'polster', p: _v(P.hals, [10, 12, -14]) }]
      : [{ typ: 'bank', a: [0, -4, -56], b: [0, -66, 16] }, { typ: 'polster', p: [-10, -70, 16] }, { typ: 'polster', p: [10, -70, 16] },
              { typ: 'polster', p: [-9, -12, -40] }, { typ: 'polster', p: [9, -12, -40] }] },
  // v608: Ausfuehrung „stehend" (aufrecht, Arme in Schulterhoehe von vorne zur Seite; Leonard-Wunsch)
  reverse_flies: { einarm: true, t: 'Reverse Flies', gr: 'Schultern',   /* v607: Gruppe Schultern (Leonard-Wunsch) */ g: 'kurzhanteln', blick: 25, m: { schulter: 'shoulders', torso: 'back' },
    varianten: { vorgebeugt: 'Vorgebeugt', stehend: 'Stehend', sitzend: 'Sitzend' },
    // v609 sitzend (z. B. an der Maschine): aufrecht, Brust am Polster, Arme in Schulterhoehe
    p: (P, k, e) => e.variante !== 'sitzend' ? [] : [{ typ: 'bank', a: [0, -47, -18], b: [0, -47, 18] }, { typ: 'bank', a: [0, -62, 26], b: [0, -112, 26] }],
    f: o => {
      if (o.variante === 'stehend' || o.variante === 'sitzend')
        return _figSitzend(o, [_fig({ ell: [16, -142, 25], han: [8, -140, 50] }), _fig({ ell: [45, -146, -2], han: [71, -145, -4] })]);
      const s = { becken: [0, -88, -20], hals: [0, -108, 30], kn: [12, -48, 6] };
      return [_fig({ ...s, ell: [24, -84, 34], han: [22, -60, 36] }), _fig({ ...s, ell: [44, -106, 32], han: [68, -110, 34] })];
    } },
  preacher_curl: { einarm: true, t: 'Preacher Curl', gr: 'Arme', g: 'langhantel', blick: 70, m: { oberarm: 'biceps' },
    f: () => {
      const s = { becken: [0, -55, 0], hals: [0, -108, 10], kn: [12, -55, 42], fu: [13, 0, 46], ell: [20, -100, 40] };
      return [_fig({ ...s, han: [20, -82, 62] }), _fig({ ...s, han: [20, -112, 64] }), _fig({ ...s, han: [20, -125, 48] })];
    },
    p: () => [{ typ: 'bank', a: [0, -47, -15], b: [0, -47, 15] }, { typ: 'bank', a: [0, -112, 30], b: [0, -90, 52] }] },
  skull_crusher: { t: 'Skull Crusher liegend', gr: 'Arme', g: 'langhantel', bank: true, blick: 70, m: { oberarm: 'triceps' },
    f: o => _figLiegend(FIG_BANK[o.bank] || 0, [[[16, -28, -6], [12, -12, -24]], [[16, -28, -6], [12, -54, -4]]]), p: _figBank },
  beinheben_haengend: { t: 'Beinheben hängend', gr: 'Bauch', g: 'koerper', blick: 75, m: { torso: 'core', oberschenkel: 'core' },
    f: () => {
      const s = { hals: [0, -152, 0], becken: [0, -97, 0], ell: [26, -177, 0], han: [30, -204, 0] };
      return [_fig({ ...s, kn: [11, -52, 2], fu: [12, -2, 2] }), _fig({ ...s, kn: [11, -97, 45], fu: [12, -97, 95] })];
    },
    p: () => [{ typ: 'stange', a: [-55, -206, 0], b: [55, -206, 0] }] },
  decline_crunch: { t: 'Decline Crunch / Sit-up', gr: 'Bauch', g: 'koerper', blick: 80, m: { torso: 'core' },
    f: () => {
      const s = { becken: [0, -60, 0], kn: [12, -90, 30], fu: [13, -70, 62] };
      const arme = h => ({ hals: h, ell: _v(h, [26, 4, 8]), han: _v(h, [10, -10, -4]) });
      return [_fig({ ...s, ...arme([0, -34, -48]) }), _fig({ ...s, ...arme([0, -110, -10]) })];
    },
    p: () => [{ typ: 'bank', a: [0, -75, 55], b: [0, -28, -62] }, { typ: 'polster', p: [-9, -80, 66] }, { typ: 'polster', p: [9, -80, 66] }] },
  klappmesser: { t: 'Klappmesser', gr: 'Bauch', g: 'koerper', blick: 80, m: { torso: 'core', oberschenkel: 'core' },
    f: () => [_fig({ becken: [0, -10, 0], hals: [0, -10, -55], ell: [22, -12, -80], han: [20, -14, -105], kn: [12, -10, 45], fu: [13, -10, 95] }),
              _fig({ becken: [0, -10, 0], hals: [0, -48, -40], ell: [22, -72, -22], han: [20, -88, 2], kn: [12, -42, 30], fu: [13, -75, 62] })] },
  seitbeugen: { t: 'Seitbeugen', gr: 'Bauch', g: 'kurzhanteln', blick: 10, nurRechts: true, m: { torso: 'core' },
    anker: [[60, -14, 10]],
    f: () => {
      const s = { ellL: [-30, -158, -2], hanL: [-8, -168, -8] };
      return [_fig({ ...s, hals: [14, -148, 0], ellR: [35, -120, 2], hanR: [36, -94, 4], ellL: [-16, -158, -2], hanL: [6, -168, -8] }),
              _fig({ ...s, hals: [-14, -148, 0], ellR: [7, -120, 2], hanR: [8, -94, 4], ellL: [-44, -158, -2], hanL: [-22, -168, -8] })];
    } },
  bicycle_crunch: { t: 'Bicycle Crunch', gr: 'Bauch', g: 'koerper', blick: 60, m: { torso: 'core', oberschenkel: 'core' },
    f: () => {
      const arme = h => ({ hals: h, ellL: _v(h, [-26, 2, 8]), hanL: _v(h, [-10, -12, -4]), ellR: _v(h, [26, 2, 8]), hanR: _v(h, [10, -12, -4]) });
      const s = { becken: [0, -10, 0] };
      const beinR = { knR: [12, -50, 25], fuR: [13, -40, 60], knL: [-12, -14, 45], fuL: [-13, -18, 95] };
      const beinL = { knL: [-12, -50, 25], fuL: [-13, -40, 60], knR: [12, -14, 45], fuR: [13, -18, 95] };
      return [_fig({ ...s, ...arme([8, -32, -46]), ...beinR }), _fig({ ...s, ...arme([0, -28, -48]), knL: [-12, -30, 38], fuL: [-13, -28, 80], knR: [12, -30, 38], fuR: [13, -28, 80] }),
              _fig({ ...s, ...arme([-8, -32, -46]), ...beinL })];
    } },
  seitstuetz: { t: 'Seitstütz', gr: 'Bauch', g: 'koerper', blick: 300, rolle: -46, m: { torso: 'core' },
    f: () => {
      const s = { hals: [0, -46, -45], knL: [14, -46, 50], fuL: [26, -46, 95], knR: [34, -46, 50], fuR: [46, -46, 95],
                  ellR: [46, -46, -45], hanR: [46, -22, -45], ellL: [-14, -40, -22], hanL: [6, -46, 5] };
      return [_fig({ ...s, becken: [22, -46, 10] }), _fig({ ...s, becken: [15, -46, 10] })];
    } },
  bulgarisch: { t: 'Bulgarian Split Squat', gr: 'Beine', g: 'kurzhanteln', blick: 75, m: { oberschenkel: 'legs', unterschenkel: 'legs' },
    f: () => [_fig({ hals: [0, -143, 0], becken: [0, -88, -6], ell: [21, -115, 2], han: [22, -89, 4], knL: [-12, -44, 20], fuL: [-13, 0, 30], knR: [12, -48, -24], fuR: [13, -45, -60] }),
              _fig({ hals: [0, -110, -4], becken: [0, -55, -12], ell: [21, -82, -2], han: [22, -56, 0], knL: [-12, -40, 34], fuL: [-13, 0, 30], knR: [12, -10, -30], fuR: [13, -45, -60] })],
    p: () => [{ typ: 'bank', a: [-25, -40, -64], b: [25, -40, -64] }] },
  neutral: { t: 'Noch nicht gewählt', gr: '', g: 'koerper', blick: 25, m: {}, f: () => [_fig({})] },
};

// Wirksame Einstellung einer Uebung (eigene Felder vor Standard-Zuordnung).
function figEinstellung(ex) {
  const st = (ex && FIG_STANDARD[ex.id]) || {};
  const b = (ex && ex.bewegung) || st.b || null;
  const bew = FIG_BEWEGUNG[b] ? b : null;
  return { bewegung: bew, geraet: (ex && ex.geraet) || st.g || (bew ? FIG_BEWEGUNG[bew].g : 'koerper'),
           bank: (ex && ex.bank) || st.bank || 'flach', muskel: ex && ex.muscle,
           kabel: (ex && ex.kabel) || null, einarmig: !!(ex && ex.einarmig),
           variante: (ex && ex.variante) || st.v || (bew && FIG_BEWEGUNG[bew].varianten ? Object.keys(FIG_BEWEGUNG[bew].varianten)[0] : null) };
}

// Gelenke einer Stellung (k = 0 … 1 zwischen den Stellungen)
function _figGelenke(bew, opt, k) {
  const fr = bew.f(opt);
  let a = fr[0], b = fr[0], u = 0;
  if (fr.length > 1) {
    const pos = k * (fr.length - 1), i = Math.min(fr.length - 2, Math.floor(pos));
    a = fr[i]; b = fr[i + 1]; u = pos - i;
  }
  const mix = (x, y) => x.map((v, j) => v + (y[j] - v) * u);
  const seite = (f, key, s) => f[key + (s < 0 ? 'L' : 'R')] || [s * f[key][0], f[key][1], f[key][2]];
  const P = { hals: mix(a.hals, b.hals), becken: mix(a.becken, b.becken) };
  const schY = a.schY + (b.schY - a.schY) * u;
  const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  const len = x => Math.hypot(x[0], x[1], x[2]);
  // v608 (Leonard-Wunsch „Gelenke natuerlicher"): Arme und Beine werden nicht mehr Punkt fuer Punkt
  // auf geraden Linien zwischen den Stellungen geschoben (dabei schrumpften Ober-/Unterarm und das
  // Ellbogen-/Kniegelenk knickte unnatuerlich). Stattdessen: Hand/Fuss schwenkt im BOGEN um
  // Schulter/Huefte (Richtung gedreht, Abstand gemischt), steht er still, bleibt er stehen; die
  // Gliedlaengen bleiben erhalten und Ellbogen/Knie ergeben sich daraus (zweigliedrige Kette),
  // in die Richtung, in die sie in den Stellungen zeigen.
  const punkt = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const einheit = x => { const l = len(x); return l > 1e-6 ? x.map(v => v / l) : null; };
  // Drehung von Richtung nA nach nB (Bogen), Anteil u
  const bogen = (nA, nB) => {
    const w = Math.acos(Math.max(-1, Math.min(1, punkt(nA, nB))));
    if (w < 1e-3) return nA;
    const sw = Math.sin(w), fa = Math.sin((1 - u) * w) / sw, fb = Math.sin(u * w) / sw;
    return nA.map((v, j) => v * fa + nB[j] * fb);
  };
  // Beugerichtung einer Stellung: Lage des Gelenks quer zur Linie Wurzel → Ende
  const quer = (w0, m0, e0) => { const dir = einheit(sub(e0, w0)); const m = sub(m0, w0); if (!dir) return null;
    const pd = punkt(m, dir); return m.map((v, j) => v - dir[j] * pd); };   // Laenge = Staerke der Beugung
  const glied = (wurzelA, wurzelB, wurzel, mA, mB, eA, eB, L1, L2, natur) => {
    // Gelenk steht still (Polster am Ellbogen, Knie am Beinstrecker): nur das Endglied schwenkt darum
    if (len(sub(mA, mB)) < 1.5 && len(sub(wurzelA, wurzelB)) < 1.5) {
      const mitte = mix(mA, mB), nA = einheit(sub(eA, mA)), nB = einheit(sub(eB, mB));
      return [mitte, (nA && nB) ? mitte.map((v, j) => v + bogen(nA, nB)[j] * L2) : mix(eA, eB)];
    }
    const fest = len(sub(eA, eB)) < 1.5;
    const ende = fest ? mix(eA, eB) : (() => {
      const vA = sub(eA, wurzelA), vB = sub(eB, wurzelB), lA = len(vA) || 1, lB = len(vB) || 1;
      const n = bogen(vA.map(v => v / lA), vB.map(v => v / lB));
      // reicht das Glied nicht bis dorthin, endet die Hand/der Fuss am gestreckten Glied
      return wurzel.map((v, j) => v + n[j] * Math.min(L1 + L2 - 0.02, lA + (lB - lA) * u));
    })();
    const dv = sub(ende, wurzel), d0 = len(dv) || 1e-6;
    const dir = dv.map(v => v / d0);
    const d = Math.max(Math.abs(L1 - L2) + 0.01, Math.min(L1 + L2 - 0.01, d0));
    const ax = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L1 * L1 - ax * ax));
    // Beugerichtung aus beiden Stellungen gemischt (stabil auch bei fast gestrecktem Glied)
    const qA = quer(wurzelA, mA, eA), qB = quer(wurzelB, mB, eB);
    // Ungewichtet gemischt: eine fast gestreckte Stellung bestimmt die Richtung kaum. Zeigen beide
    // Stellungen in entgegengesetzte Richtungen, gilt die staerker gebeugte (kein Umklappen).
    // Sind beide fast gestreckt, beugt sich das Gelenk in seine natuerliche Richtung (`natur`).
    let pA = qA || [0, 0, 0], pB = qB || [0, 0, 0];
    if (punkt(pA, pB) < 0) { if (len(pA) >= len(pB)) pB = pA; else pA = pB; }
    let pol = pA.map((v, j) => v + (pB[j] - v) * u);
    pol = pol.map((v, j) => v + natur[j] * 0.8);   // v610: sanft zur natuerlichen Richtung, kein Sprung
    const pd = punkt(pol, dir); pol = einheit(pol.map((v, j) => v - dir[j] * pd)) || einheit(natur.map((v, j) => v + 0.3 * j)) || [0, 0, 1];
    const mitte = wurzel.map((v, j) => v + dir[j] * ax + pol[j] * hh);
    return [mitte, ende];
  };
  // Gliedlaengen: ueber alle Stellungen des Musters gemittelt und waehrend der Bewegung FEST
  const laenge = (s, w, wurzelVon, m, e) => {
    let l1 = 0, l2 = 0;
    fr.forEach(f => { const w0 = wurzelVon(f), m0 = seite(f, m, s), e0 = seite(f, e, s); l1 += len(sub(m0, w0)); l2 += len(sub(e0, m0)); });
    return [l1 / fr.length, l2 / fr.length];
  };
  [-1, 1].forEach(s => {
    const n = s < 0 ? 'L' : 'R';
    const schA = _v(a.hals, [s * 20, 3 + a.schY, 0]), schB = _v(b.hals, [s * 20, 3 + b.schY, 0]);
    const hufA = _v(a.becken, [s * 11, 0, 0]), hufB = _v(b.becken, [s * 11, 0, 0]);
    P['sch' + n] = _v(P.hals, [s * 20, 3 + schY, 0]);
    P['huf' + n] = _v(P.becken, [s * 11, 0, 0]);
    const arm = laenge(s, 'sch', f => _v(f.hals, [s * 20, 3 + f.schY, 0]), 'ell', 'han');
    const bein = laenge(s, 'huf', f => _v(f.becken, [s * 11, 0, 0]), 'kn', 'fu');
    [P['ell' + n], P['han' + n]] = glied(schA, schB, P['sch' + n], seite(a, 'ell', s), seite(b, 'ell', s), seite(a, 'han', s), seite(b, 'han', s), arm[0], arm[1], [s * 0.4, 0, -1]);
    [P['kn' + n], P['fu' + n]] = glied(hufA, hufB, P['huf' + n], seite(a, 'kn', s), seite(b, 'kn', s), seite(a, 'fu', s), seite(b, 'fu', s), bein[0], bein[1], [0, 0, 1]);
  });
  // v598: einarmig — der linke Arm haengt locker neben dem Koerper
  if (opt.einarmig && bew.einarm) { P.ellL = _v(P.schL, [-1, 25, 2]); P.hanL = _v(P.schL, [-2, 51, 4]); }
  const d = P.hals.map((v, j) => v - P.becken[j]);
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  P.kopf = P.hals.map((v, j) => v + d[j] / l * 19);
  // v599: Seitlage (Seitstuetz) — die Figur wird um ihre Laengsachse auf die rechte Seite gerollt;
  // `rolle` ist die Hoehe dieser Achse. Gebaut wird die Stellung „bauchab", dann gedreht.
  if (bew.rolle != null) {
    const yc = bew.rolle;
    Object.keys(P).forEach(key => { const [x, y, z] = P[key]; P[key] = [-(y - yc), x + yc, z]; });
  }
  return P;
}

const _FIG_SEG = [['hals', 'becken', 'torso'], ['schL', 'ellL', 'oberarm'], ['ellL', 'hanL', 'unterarm'],
  ['schR', 'ellR', 'oberarm'], ['ellR', 'hanR', 'unterarm'], ['hufL', 'knL', 'oberschenkel'],
  ['knL', 'fuL', 'unterschenkel'], ['hufR', 'knR', 'oberschenkel'], ['knR', 'fuR', 'unterschenkel']];
const _FIG_MUSKEL_STANDARD = { chest: ['torso'], back: ['torso'], core: ['torso'], shoulders: ['schulter'], biceps: ['oberarm'], triceps: ['oberarm'], legs: ['oberschenkel', 'unterschenkel'] };

// Kabelrolle: Hoehe waehlbar (v598). Nicht jedes Muster hat eigene Rollen — dann steht sie vorne.
const FIG_KABEL_Y = { oben: -215, mitte: -110, unten: -14 };
const FIG_KABEL_NAME = { oben: 'oben', mitte: 'Mitte', unten: 'unten' };
function _figAnker(bew, e) {
  const basis = bew.anker || [[0, -110, 75]];
  if (!e.kabel) return basis;   // ohne Wahl: die natuerliche Rolle des Musters
  return basis.map(a => [a[0], FIG_KABEL_Y[e.kabel], a[2]]);
}

// Liefert den SVG-Inhalt fuer eine Uebung (Einstellung `e`), Zeit `t`, Drehung `blick` (Grad, um
// die senkrechte Achse) und Neigung `neigung` (Grad, Blick von oben > 0 / von unten < 0; v598).
// `fein` (v601, grosse Figur im Blatt): Jede Linie wird in kurze Stuecke von ~9 Einheiten zerlegt und
// jedes Stueck einzeln nach Tiefe sortiert. Mit ganzen Linien entschied die MITTLERE Tiefe eines
// langen Glieds, ob es vor oder hinter einem anderen liegt — beim Drehen sprangen Arm, Rumpf,
// Bank und Hantel deshalb ploetzlich vor- oder hintereinander.
function figSVG(e, t, blick, neigung, fein) {
  const bew = FIG_BEWEGUNG[e.bewegung] || FIG_BEWEGUNG.neutral;
  const k = (1 - Math.cos(t)) / 2;
  const P = _figGelenke(bew, e, k);
  const yaw = (blick == null ? bew.blick : blick) * Math.PI / 180;
  const pit = (neigung == null ? 7 : neigung) * Math.PI / 180;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pit), sp = Math.sin(pit);
  const pr = p => {
    const x = p[0] * c + p[2] * s, d1 = p[0] * s - p[2] * c;
    const y = p[1] * cp - d1 * sp, d = d1 * cp + p[1] * sp;
    const f = 420 / (420 + d);
    return [x * f, y * f, d];
  };
  const einarm = !!(e.einarmig && bew.einarm);
  // Muskeln: Muster + Hauptmuskel der Uebung (falls das Muster ihn nicht ohnehin zeigt)
  const farbe = Object.assign({}, bew.m);
  if (e.muskel && MUSCLE_META[e.muskel] && !Object.values(farbe).includes(e.muskel) && e.bewegung) {
    (_FIG_MUSKEL_STANDARD[e.muskel] || []).forEach(seg => { farbe[seg] = e.muskel; });
  }
  if (!e.bewegung && e.muskel) (_FIG_MUSKEL_STANDARD[e.muskel] || []).forEach(seg => { farbe[seg] = e.muskel; });
  const teile = [];
  // v618 (Leonard-Wunsch): Baenke, Polster, Stangen, Maschinen, Gewichtsturm und Kabel liegen
  // IMMER hinter der Figur (`hinten`) — sie scheinen nirgends mehr durch Rumpf oder Glieder.
  let hinten = false;
  const linie = (a, b, w, col, extra) => {
    const n = fein ? Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 9)) : 1;
    let A = pr(a);
    for (let i = 1; i <= n; i++) {
      const B = pr(a.map((v, j) => v + (b[j] - v) * i / n));
      teile.push({ d: (A[2] + B[2]) / 2 + (extra || 0), A, B, w, col, hinten });
      A = B;
    }
  };
  const kreis = (p, r, col, extra, umriss) => { const Q = pr(p); teile.push({ d: Q[2] + (extra || 0), kreis: Q, r, col, umriss, hinten }); };
  // v606 (Leonard-Vorlage): Kontur wie eine Figur aus einem Guss. Zusammenhaengende Glieder bilden
  // eine KETTE (Rumpf mit Schultern/Huefte, je Arm, je Bein); jede Kette wird erst ganz schwarz
  // umrandet und dann gefuellt — so liegt die Kontur nur aussen um Arm, Bein oder Rumpf, ohne Ringe
  // an Ellbogen und Knie. v608: ohne plastische Schattierung (Leonard-Wunsch).
  const UMRISS = fein ? 3 : 7;
  const HANTEL = '#555';   // v612: Vollansicht wieder auf hellem Grund (Leonard-Wunsch)
  const ketten = {};
  const STUECK = fein ? 9 : 18;
  _FIG_SEG.forEach(([a, b, seg]) => {
    // v619 (Leonard-Wunsch): keine Verbindung zwischen Rumpf und Schulter — die Schulterkugel
    // setzt direkt am Rumpf an.
    // v620 (Leonard-Wunsch): kein waagerechtes Hueftstueck — die Beine setzen direkt am Rumpf an.
    // v620: Rumpf in BRUST (obere Haelfte) und BAUCH (untere) getrennt — nur ueber die Farbe
    // (Leonard-Wunsch: keine Linie). Brust faerbt nur die obere, Bauch nur die untere Haelfte,
    // Ruecken beide.
    if (seg === 'torso') {
      const K = ketten.rumpf = ketten.rumpf || [];
      const t = farbe.torso || null;
      const mitte = P.hals.map((v, j) => v + (P.becken[j] - v) * 0.5);
      [[P.hals, mitte, t === 'core' ? null : t], [mitte, P.becken, t === 'chest' ? null : t]].forEach(([pa, pb, mm]) => {
        const col = mm ? MUSCLE_META[mm].color : FIG_GRAU;
        const n = Math.max(1, Math.ceil(Math.hypot(pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]) / STUECK));
        let A = pr(pa);
        for (let i = 1; i <= n; i++) { const B = pr(pa.map((v, j) => v + (pb[j] - v) * i / n)); K.push({ A, B, w: 22, col }); A = B; }
      });
      return;
    }
    // Einarmig: Nur der rechte Arm arbeitet, der linke bleibt grau.
    let m = (einarm && (a === 'schL' || a === 'ellL')) ? null : farbe[seg];
    // v619 (Leonard-Wunsch): Die Schultern sind NUR die runden Gelenke am Armansatz (siehe unten),
    // der Oberarm zeigt nur Bizeps/Trizeps — „Schultern" am Oberarm wandert in die Schulterkugel.
    if (seg === 'oberarm' && m === 'shoulders') m = null;
    const w = m ? 15 : 13, col = m ? MUSCLE_META[m].color : FIG_GRAU;
    const kette = (seg === 'oberarm' || seg === 'unterarm') ? 'arm' + a.slice(-1) : 'bein' + a.slice(-1);
    const K = ketten[kette] = ketten[kette] || [];
    // Stuecke am Ansatz (Schulter/Huefte) zaehlen nicht fuer die Reihenfolge — dort beruehren sich
    // Rumpf und Glied immer, ohne voreinander zu liegen.
    const ansatz = (seg === 'oberarm' || seg === 'oberschenkel') ? P[a] : null;
    // v621 (Leonard-Wahl „B"): Der Oberarm beginnt am RAND der Schulterkugel (8 vom Mittelpunkt),
    // nicht in ihrer Mitte — so startet er nie sichtbar innerhalb der Kugel.
    let PA = P[a];
    if (seg === 'oberarm') { const dv = P[b].map((v, j) => v - P[a][j]), l = Math.hypot(...dv) || 1; PA = P[a].map((v, j) => v + dv[j] / l * 8); }
    const n = Math.max(1, Math.ceil(Math.hypot(P[b][0] - PA[0], P[b][1] - PA[1], P[b][2] - PA[2]) / STUECK));
    let A = pr(PA);
    for (let i = 1; i <= n; i++) {
      const Q = PA.map((v, j) => v + (P[b][j] - v) * i / n), B = pr(Q);
      K.push({ A, B, w, col, ansatz: ansatz ? (i - 0.5) / n * Math.hypot(P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]) < 16 : false,
               huefte: seg === 'oberschenkel' });
      A = B;
    }
  });
  // v619: Schulterkugel am Ende jeder Armkette — liegt rund ueber dem Ansatz des Oberarms, in der
  // Schulterfarbe, wenn die Schultern trainiert werden (sonst grau).
  [['L', 'armL'], ['R', 'armR']].forEach(([sd, kn]) => {
    const K = ketten[kn]; if (!K) return;
    const schulterFarbe = (farbe.schulter === 'shoulders' || farbe.oberarm === 'shoulders') && !(einarm && sd === 'L');
    const S = pr(P['sch' + sd]);
    // v620 (Leonard-Meldung, Bankdruecken von der Seite): Der Oberarm liegt VOR der Kugel (sie wird
    // vor der Armkette gezeichnet), ausser er zeigt deutlich vom Betrachter weg — dann liegt die
    // Kugel vorne.
    const E2 = pr(P['ell' + sd]), lo = Math.hypot(E2[0] - S[0], E2[1] - S[1], E2[2] - S[2]) || 1;
    K.kugel = { S, w: 19, col: schulterFarbe ? MUSCLE_META.shoulders.color : FIG_GRAU, vorne: (E2[2] - S[2]) / lo > 0.15 };
  });
  // v608 (Leonard-Meldung, Butterfly von oben): Die Reihenfolge der Ketten richtet sich nicht mehr
  // nach ihrer MITTLEREN Tiefe (dabei sprang die Schulter beim Drehen mal vor, mal hinter den Arm),
  // sondern danach, welche Kette an den Stellen, an denen sie sich im Bild wirklich ueberdecken,
  // vorne liegt. Ueberdecken sich zwei nirgends (ausser am Ansatz), liegt das Glied ueber dem Rumpf.
  const namen = Object.keys(ketten);
  const tiefe = {}; namen.forEach(nm => { const K = ketten[nm]; tiefe[nm] = K.reduce((x, q) => x + q.A[2] + q.B[2], 0) / (2 * K.length); });
  const abst = (p, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-6;
    const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / l2));
    return Math.hypot(p[0] - A[0] - dx * t, p[1] - A[1] - dy * t); };
  const vorher = {};   // vorher[x][y] = true: x wird vor y gezeichnet (liegt dahinter)
  namen.forEach(x => { vorher[x] = {}; });
  for (let i = 0; i < namen.length; i++) for (let j = i + 1; j < namen.length; j++) {
    const x = namen[i], y = namen[j];
    // v617 (Leonard-Meldung: von der Seite war der Ansatz des hinteren Arms ueber dem Rumpf zu
    // sehen): Stuecke am Ansatz zaehlen jetzt mit, sobald sie deutlich (> 6) vor oder hinter dem
    // Rumpf liegen — nur bei fast gleicher Tiefe (Blick von oben auf die Schultern) nicht.
    // Jede Stimme wiegt nach dem Tiefenunterschied (bis 20), damit knappe Faelle wenig zaehlen.
    let stimme = 0, treffer = 0;
    ketten[x].forEach(q => { const mq = [(q.A[0] + q.B[0]) / 2, (q.A[1] + q.B[1]) / 2], dq = (q.A[2] + q.B[2]) / 2;
      ketten[y].forEach(r => {
        const mr = [(r.A[0] + r.B[0]) / 2, (r.A[1] + r.B[1]) / 2];
        const grenze = (q.w + r.w) / 2;
        if (Math.min(abst(mq, r.A, r.B), abst(mr, q.A, q.B)) >= grenze) return;
        const dr = (r.A[2] + r.B[2]) / 2, diff = dq - dr;
        if ((q.ansatz || r.ansatz) && Math.abs(diff) <= 6) return;
        // v618 (Leonard-Wunsch): an der HUEFTE nie — sonst stand das runde Ende des Hueftstuecks
        // ueber dem hinteren Bein. Die Beine liegen dort wie frueher ueber dem Rumpf.
        if ((q.ansatz && q.huefte) || (r.ansatz && r.huefte)) return;
        treffer++; stimme += Math.sign(diff) * Math.min(Math.abs(diff), 20); }); });
    if (treffer && stimme > 0) vorher[x][y] = true;          // x weiter weg → zuerst
    else if (treffer && stimme < 0) vorher[y][x] = true;
    else if (x === 'rumpf') vorher[x][y] = true;               // Glied ueber dem Rumpf
    else if (y === 'rumpf') vorher[y][x] = true;
  }
  const reihe = [], rest = namen.slice();
  while (rest.length) {
    rest.sort((x, y) => tiefe[y] - tiefe[x]);
    const frei = rest.find(x => !rest.some(y => y !== x && vorher[y][x])) || rest[0];
    reihe.push(frei); rest.splice(rest.indexOf(frei), 1);
  }
  // Ketten stehen zwischen Kopf und Geraeten an ihrer Tiefe, untereinander in dieser Reihenfolge
  const kettenTeile = reihe.map(nm => ({ d: tiefe[nm], kette: ketten[nm], kettenRang: reihe.indexOf(nm) }));
  kettenTeile.forEach(t => teile.push(t));
  kreis(P.kopf, 16, FIG_GRAU, 0, true);
  // Umgebung (Bank, Stange, Hebel …)
  hinten = true;
  (bew.p ? bew.p(P, k, e) : []).forEach(u => {
    if (u.typ === 'polster') { kreis(u.p, 8, '#6b6b66', 2); return; }
    if (u.typ === 'bank') {
      linie(u.a, u.b, 12, '#c2c0b8', 6);
      [u.a, u.b].forEach(p => linie(p, [p[0], 0, p[2]], 4, '#8f8d86', 8));
      return;
    }
    if (u.typ === 'hebel') { linie(u.a, u.b, 6, '#6f6f69', 2); kreis(u.a, 5, '#4a4a46', 1.5); return; }
    linie(u.a, u.b, u.typ === 'platte' ? 9 : 4, u.typ === 'platte' ? '#6b6b66' : HANTEL, 3);
  });
  hinten = false;
  // Gewichtsturm (Kabelzug und Maschinen, v598): Rahmen, Rolle oben, Gewichtsblock hebt sich mit k.
  const turm = (T, rolle) => {
    const vorher = hinten; hinten = true;
    const x = T[0], z = T[2];
    linie([x - 9, 0, z], [x - 9, -228, z], 3, '#8f8d86', 6);
    linie([x + 9, 0, z], [x + 9, -228, z], 3, '#8f8d86', 6);
    linie([x - 11, -228, z], [x + 11, -228, z], 4, '#8f8d86', 6);
    const hub = -8 - k * 30;
    linie([x - 7, hub, z], [x + 7, hub, z], 16, '#4a4a46', 5);
    linie([x, hub - 8, z], [x, -226, z], 1.6, '#7a7a74', 5.5);
    if (rolle) {
      linie(rolle, [x, -226, z].map((v, j) => j === 1 ? rolle[1] : v), 1.6, '#7a7a74', 4);
      linie([x, rolle[1], z], [x, -226, z], 1.6, '#7a7a74', 4);
      kreis(rolle, 6, '#4a4a46', 1);
    }
    hinten = vorher;
  };
  // Geraet in den Haenden
  const scheibe = (p, r) => { const Q = pr(p); teile.push({ d: Q[2] - 0.5, scheibe: Q, rx: Math.max(2.5, r * Math.abs(s)), ry: r }); };
  const hL = P.hanL, hR = P.hanR, mitte = hL.map((v, j) => (v + hR[j]) / 2);
  const haende = (einarm || bew.nurRechts) ? [hR] : [hL, hR];
  if (e.geraet === 'langhantel') {
    linie(_v(mitte, [-66, 0, 0]), _v(mitte, [66, 0, 0]), 4, HANTEL, -0.4);
    [-1, 1].forEach(sg => { scheibe(_v(mitte, [sg * 52, 0, 0]), 15); scheibe(_v(mitte, [sg * 58, 0, 0]), 12); });
  } else if (e.geraet === 'kurzhanteln') {
    haende.forEach(h => { linie(_v(h, [-9, 0, 0]), _v(h, [9, 0, 0]), 3.5, HANTEL, -0.4); [-1, 1].forEach(sg => scheibe(_v(h, [sg * 9, 0, 0]), 7)); });
  } else if (e.geraet === 'kabel') {
    const anker = _figAnker(bew, e);
    const versatz = bew.turm || [0, 0, 14];
    anker.forEach(a => turm([a[0] + Math.sign(a[0]) * Math.abs(versatz[0]), 0, a[2] + versatz[2]], a));
    if (bew.kabelStange && !einarm) {
      linie(_v(mitte, [-48, 0, 0]), _v(mitte, [48, 0, 0]), 4, HANTEL, -0.4);
      hinten = true; linie(mitte, anker[0], 2, '#7a7a74', 1); hinten = false;
    } else {
      haende.forEach(h => {
        const a = anker.length > 1 ? anker[h === hL ? 0 : 1] : anker[0];
        hinten = true; linie(h, a, 2, '#7a7a74', 1); hinten = false; linie(_v(h, [-6, 0, 0]), _v(h, [6, 0, 0]), 3.5, HANTEL, -0.4);
      });
    }
  } else if (e.geraet === 'maschine') {
    // Maschine: Gewichtsturm seitlich, bei Oberkoerper-Mustern Griffe an den Haenden.
    turm(bew.maschTurm || [-62, 0, -20], null);
    if (!bew.beinMaschine) haende.forEach(h => linie(_v(h, [-7, 0, 0]), _v(h, [7, 0, 0]), 4, HANTEL, -0.4));
  }
  {
    // Ketten bekommen ihre Tiefen in der ermittelten Reihenfolge (weitester Wert zuerst) …
    const kt = teile.filter(p => p.kette);
    const werte = kt.map(p => p.d).sort((x, y) => y - x);
    kt.sort((x, y) => x.kettenRang - y.kettenRang).forEach((p, i) => { p.d = werte[i]; });
    // … und alles Uebrige (Kopf, Bank, Hantel …), das eine Kette im Bild ueberdeckt, liegt davor
    // oder dahinter je nachdem, wie tief die Kette GENAU AN DIESER STELLE liegt (v608: vorher schob
    // sich die Bank beim Drehen ueber den Rumpf, weil nur dessen mittlere Tiefe zaehlte).
    const EPS = 0.01;
    teile.forEach(p => {
      if (p.kette || p.hinten) return;
      const mp = p.kreis ? p.kreis : p.scheibe ? p.scheibe : [(p.A[0] + p.B[0]) / 2, (p.A[1] + p.B[1]) / 2];
      const rp = p.kreis ? p.r : p.scheibe ? p.ry : p.w / 2;
      kt.forEach(K => {
        let best = null, bestAbst = Infinity;
        K.kette.forEach(q => {
          const a = p.A ? Math.min(abst(mp, q.A, q.B), abst([(q.A[0] + q.B[0]) / 2, (q.A[1] + q.B[1]) / 2], p.A, p.B)) : abst(mp, q.A, q.B);
          if (a < (p.A ? 0 : rp) + q.w / 2 + (p.A ? p.w / 2 : 0) && a < bestAbst) { bestAbst = a; best = q; }
        });
        if (!best) return;
        const dq = (best.A[2] + best.B[2]) / 2;
        const roh = p.kreis ? p.kreis[2] : p.scheibe ? p.scheibe[2] : (p.A[2] + p.B[2]) / 2;
        const zusatz = p.d - roh;   // eingestellter Versatz (Bank liegt etwas tiefer usw.)
        if (roh + zusatz > dq) { if (p.d <= K.d) p.d = K.d + EPS; }   // dahinter
        else if (p.d >= K.d) p.d = K.d - EPS;                           // davor
      });
    });
  }
  teile.sort((x, y) => (y.hinten ? 1 : 0) - (x.hinten ? 1 : 0) || y.d - x.d);
  // Boden: Kreis um die Figur, je nach Neigung flacher oder runder
  const B0 = pr([0, 0, 0]);
  const bodenRy = Math.max(1.5, 78 * Math.abs(sp) * (420 / (420 + B0[2])));
  // Umriss merken (fuer den Bildausschnitt, `_figAusschnitt`)
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const rein = (x, y, r) => { box[0] = Math.min(box[0], x - r); box[1] = Math.min(box[1], y - r); box[2] = Math.max(box[2], x + r); box[3] = Math.max(box[3], y + r); };
  teile.forEach(p => {
    if (p.kette) { p.kette.forEach(q => { rein(q.A[0], q.A[1], q.w / 2 + 3); rein(q.B[0], q.B[1], q.w / 2 + 3); });
      if (p.kette.kugel) rein(p.kette.kugel.S[0], p.kette.kugel.S[1], p.kette.kugel.w / 2 + 3); return; }
    if (p.kreis) rein(p.kreis[0], p.kreis[1], p.r);
    else if (p.scheibe) rein(p.scheibe[0], p.scheibe[1], p.ry);
    else { rein(p.A[0], p.A[1], p.w / 2); rein(p.B[0], p.B[1], p.w / 2); }
  });
  rein(B0[0], B0[1], 0);
  _figBox = box;
  const z = v => Math.round(v * 10) / 10;
  let h = '';
  if (fein) {
    // v606: Bodenraster (dreht und neigt sich mit) und dunklerer Schatten auf dem dunklen Grund
    for (let i = -2; i <= 2; i++) {
      const a1 = pr([i * 40, 0, -80]), b1 = pr([i * 40, 0, 80]), a2 = pr([-80, 0, i * 40]), b2 = pr([80, 0, i * 40]);
      h += `<line x1="${z(a1[0])}" y1="${z(a1[1])}" x2="${z(b1[0])}" y2="${z(b1[1])}" stroke="rgba(15,23,42,.10)" stroke-width="1.2"/>`
        + `<line x1="${z(a2[0])}" y1="${z(a2[1])}" x2="${z(b2[0])}" y2="${z(b2[1])}" stroke="rgba(15,23,42,.10)" stroke-width="1.2"/>`;
    }
  }
  h += `<ellipse cx="${z(B0[0])}" cy="${z(B0[1])}" rx="78" ry="${z(bodenRy)}" fill="rgba(0,0,0,${fein ? '.13' : '.1'})"/>`;
  const strich = (A, B, w, col) => `<line x1="${z(A[0])}" y1="${z(A[1])}" x2="${z(B[0])}" y2="${z(B[1])}" stroke="${col}" stroke-width="${z(w)}" stroke-linecap="round"/>`;
  for (const p of teile) {
    if (p.kette) {
      // Kontur, dann Fuellung — je fuer die ganze Kette; Schulterkugel davor oder dahinter
      const kg = p.kette.kugel;
      const kugelHTML = kg ? `<circle cx="${z(kg.S[0])}" cy="${z(kg.S[1])}" r="${z(kg.w / 2 + UMRISS / 2)}" fill="#141414"/><circle cx="${z(kg.S[0])}" cy="${z(kg.S[1])}" r="${z(kg.w / 2)}" fill="${kg.col}"/>` : '';
      if (kg && !kg.vorne) h += kugelHTML;
      p.kette.forEach(q => { h += strich(q.A, q.B, q.w + UMRISS, '#141414'); });
      p.kette.forEach(q => { h += strich(q.A, q.B, q.w, q.col); });
      if (kg && kg.vorne) h += kugelHTML;
      continue;
    }
    if (p.kreis && p.umriss) {
      h += `<circle cx="${z(p.kreis[0])}" cy="${z(p.kreis[1])}" r="${z(p.r + UMRISS / 2)}" fill="#141414"/>`
        + `<circle cx="${z(p.kreis[0])}" cy="${z(p.kreis[1])}" r="${p.r}" fill="${p.col}"/>`;
      continue;
    }
    if (p.kreis) h += `<circle cx="${z(p.kreis[0])}" cy="${z(p.kreis[1])}" r="${p.r}" fill="${p.col}"/>`;
    else if (p.scheibe) h += `<ellipse cx="${z(p.scheibe[0])}" cy="${z(p.scheibe[1])}" rx="${z(p.rx)}" ry="${p.ry}" fill="#3a3a3a" stroke="#777" stroke-width="1.5"/>`;
    else h += `<line x1="${z(p.A[0])}" y1="${z(p.A[1])}" x2="${z(p.B[0])}" y2="${z(p.B[1])}" stroke="${p.col}" stroke-width="${p.w}" stroke-linecap="round"/>`;
  }
  return h;
}
const FIG_VIEWBOX = '-120 -232 240 250';
let _figBox = null;
// Bildausschnitt einer KLEINEN Figur: quadratisch um alle Stellungen (Anfang, Mitte, Ende), damit
// die Figur die 44px fuellt und waehrend der Bewegung nicht wackelt.
// `blick === 'alle'`: Ausschnitt fuer JEDE Drehung (grosse Figur im Blatt), damit beim Drehen
// nichts aus dem Bild laeuft.
function _figAusschnitt(e, blick) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  const blicke = blick === 'alle' ? [0, 45, 90, 135, 180, 225, 270, 315] : [blick];
  const neigungen = blick === 'alle' ? [-85, -45, 7, 45, 85] : [7];
  blicke.forEach(bl => neigungen.forEach(ng => [0, Math.PI / 2, Math.PI].forEach(t => { figSVG(e, t, bl, ng); b[0] = Math.min(b[0], _figBox[0]); b[1] = Math.min(b[1], _figBox[1]); b[2] = Math.max(b[2], _figBox[2]); b[3] = Math.max(b[3], _figBox[3]); })));
  const w = b[2] - b[0], h = b[3] - b[1], g = Math.max(w, h) + 16;
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  return `${Math.round(cx - g / 2)} ${Math.round(cy - g / 2)} ${Math.round(g)} ${Math.round(g)}`;
}

// Vorschlag aus dem Namen (Dialog „Neue Übung" / „Übung bearbeiten")
function figBewegungVorschlag(name) {
  const n = ' ' + (name || '').toLowerCase() + ' ';
  const hat = (...w) => w.some(x => n.includes(x));
  let b = null, bank = null;
  // v599 zuerst die spezielleren Namen
  if (hat('chest supported', 'chest-supported', 'brustgestützt', 'brust gestützt', 'incline row', 'seal row', 'bauchlage') ||
      (hat('rudern', 'row') && hat('schräg', 'incline'))) b = 'brust_rudern';
  else if (hat('reverse fl', 'reverse butterfly', 'rear delt', 'reverse-fl', 'umgekehrte')) b = 'reverse_flies';
  else if (hat('back extension', 'rückenstreck', 'hyperext', 'rumpfheb')) b = 'rueckenstrecker';
  else if (hat('preacher', 'scott')) b = 'preacher_curl';
  else if (hat('curl') && hat('incline', 'schräg')) b = 'schraeg_curl';
  else if (hat('skull', 'french', 'stirndrück')) b = 'skull_crusher';
  else if (hat('leg raise', 'beinheb', 'knee raise', 'knieheb')) b = 'beinheben_haengend';
  else if (hat('decline') && hat('crunch', 'sit')) b = 'decline_crunch';
  else if (hat('jackknife', 'klappmesser', 'v-up', 'v up')) b = 'klappmesser';
  else if (hat('side bend', 'seitbeug', 'seitneig')) b = 'seitbeugen';
  else if (hat('bicycle', 'fahrrad')) b = 'bicycle_crunch';
  else if (hat('side plank', 'seitstütz', 'seitlicher stütz')) b = 'seitstuetz';
  else if (hat('bulgar', 'split squat')) b = 'bulgarisch';
  else if (hat('butterfly', 'fly', 'fliegend', 'pec deck', 'pec-deck')) b = hat('kabel', 'cable') ? 'kabel_fliegende' : 'fliegende';
  else if (hat('face pull', 'facepull')) b = 'face_pull';
  else if (hat('shrug', 'schulterzieh')) b = 'schulterziehen';
  else if (hat('seitheb', 'lateral')) b = 'seitheben';
  else if (hat('frontheb', 'front raise')) b = 'frontheben';
  else if (hat('pushdown', 'pressdown', 'trizepsdrück', 'trizeps drück')) b = 'trizeps_druecken';
  else if (hat('french', 'skull', 'überkopf') && hat('trizeps', 'triceps', 'french', 'skull')) b = 'trizeps_ueberkopf';
  else if (hat('trizeps', 'triceps') && hat('overhead')) b = 'trizeps_ueberkopf';
  else if (hat('dip')) b = 'dips';
  else if (hat('beincurl', 'leg curl', 'beinbeug')) b = 'beinbeuger';
  else if (hat('curl')) b = 'curl';
  else if (hat('bank', 'bench', 'brustpresse', 'chest press', 'liegestütz')) b = 'bank_druecken';
  else if (hat('schulterdr', 'military', 'overhead press', 'arnold', ' ohp', 'shoulder press', 'schulterpresse')) b = 'ueberkopf';
  else if (hat('klimmz', 'pull-up', 'pullup', 'pull up', ' chin')) b = 'klimmzug';   // v610: ' chin' — sonst traf es jede „Maschine"
  else if (hat('latzug', 'pulldown', 'lat pull')) b = 'latzug';
  else if (hat('dumbbell row', 'kurzhantelrudern', 'kurzhantel-rudern', 'kurzhantel rudern', 'einarmiges rudern', 'kh rudern', 'one arm row', 'single arm row')) b = 'kh_rudern';
  else if (hat('rudern', 'row', 'rudermaschine')) b = hat('maschine', 'machine') ? 'rudern_vorgebeugt' : hat('kabel', 'cable', 'sitz', 'seated') ? 'rudern_kabel' : 'rudern_vorgebeugt';
  else if (hat('rumän', 'romanian', 'rdl', 'stiff', 'gestreckt')) b = 'rumaenisch';
  else if (hat('kreuzheb', 'deadlift')) b = 'kreuzheben';
  else if (hat('beinpresse', 'leg press')) b = 'beinpresse';
  else if (hat('beinstreck', 'leg extension')) b = 'beinstrecker';
  else if (hat('wade', 'calf')) b = 'wadenheben';
  else if (hat('ausfall', 'lunge', 'split', 'bulgar')) b = 'ausfallschritt';
  else if (hat('hip thrust', 'glute bridge', 'hüftheb', 'hip-thrust')) b = 'hip_thrust';
  else if (hat('kniebeug', 'squat', 'goblet')) b = 'kniebeuge';
  else if (hat('crunch', 'sit-up', 'situp', 'sit up', 'bauchpresse', 'bauchmaschine')) b = 'crunch';
  else if (hat('plank', 'unterarmstütz', 'stütz')) b = 'plank';
  if (hat('schräg', 'incline')) bank = 'schraeg';
  else if (hat('negativ', 'decline')) bank = 'negativ';
  let g = null;
  if (hat('kurzhantel', 'dumbbell', ' kh ', 'goblet')) g = 'kurzhanteln';
  else if (hat('langhantel', 'barbell', ' lh ')) g = 'langhantel';
  else if (hat('kabel', 'cable', 'seilzug', ' seil', 'rope')) g = 'kabel';
  else if (hat('maschine', 'machine', 'gerät', 'pec deck', 'pec-deck', 'brustpresse', 'chest press')) g = 'maschine';
  // v610: Gibt es „Sitzend", gilt es bei „sitzend"/„seated" im Namen und bei Maschinen
  const sitz = hat('sitzend', 'seated', 'sitting', 'im sitzen');
  const vs = b && FIG_BEWEGUNG[b].varianten;
  const variante = b === 'latzug' ? (hat('hinter', 'nacken', 'behind') ? 'hinter' : 'vor')
    : !vs ? null
    : (vs.sitzend && (sitz || g === 'maschine')) ? 'sitzend'
    : (vs.stehend && hat('stehend', 'standing', 'aufrecht')) ? 'stehend'
    : Object.keys(vs)[0];
  return { bewegung: b, geraet: g || (b ? FIG_BEWEGUNG[b].g : null), bank, variante };
}

// ── Animation: EINE Schleife fuer alle sichtbaren Figuren (Katalog, Blatt, Dialog) ──────────
// Gezeichnet wird nur, was im Bild ist (IntersectionObserver) und nur, solange eine Figur
// ueberhaupt sichtbar sein kann. ~30 Bilder je Sekunde reichen; bei „Bewegung reduzieren" steht
// das Maennchen in der Endstellung.
let _figT = 0, _figRaf = null, _figZuletzt = 0;
const _figSichtbar = new Set();
let _figBeobachter = null;
function _figBeobachten(el) {
  if (!('IntersectionObserver' in window)) { _figSichtbar.add(el); return; }
  if (!_figBeobachter) _figBeobachter = new IntersectionObserver(eintraege => {
    eintraege.forEach(en => { if (en.isIntersecting) _figSichtbar.add(en.target); else _figSichtbar.delete(en.target); });
    if (_figSichtbar.size) figStart();
  });
  _figBeobachter.observe(el);
}
function _figZeichnen(el) {
  const ex = el._figEx; if (!ex) return;
  el.innerHTML = figSVG(ex, _bewegungReduziert() ? Math.PI : _figT, el._figBlick, el._figNeigung, el._figFein);
}
function _figSchleife(ts) {
  _figRaf = null;
  // v611: Figuren gibt es ueberall, wo Uebungen stehen — die Schleife laeuft, solange eine davon
  // sichtbar ist (im Bild laut IntersectionObserver und nicht in einem verborgenen Fenster).
  const blatt = !document.getElementById('modal-figur')?.classList.contains('hidden');
  const zeigen = [];
  _figSichtbar.forEach(el => { if (!el.isConnected) { _figSichtbar.delete(el); return; } 
    if (el.ownerDocument !== document && currentScreen !== 'training') return;   // Rahmen gerade nicht zu sehen
    if (el.getClientRects().length) zeigen.push(el); });
  if (!zeigen.length) return;
  if (ts - _figZuletzt >= 33) {
    const dt = Math.min(ts - _figZuletzt, 100);
    _figT += dt * 0.0024;
    _figZuletzt = ts;
    // v598: Im Blatt dreht sich die Figur langsam von selbst im Uhrzeigersinn (von oben gesehen),
    // 12 Grad je Sekunde — nicht, solange der Finger sie haelt.
    const buehne = document.getElementById('figur-buehne');
    if (blatt && buehne && !buehne._ziehen && !buehne._figAngefasst && !_bewegungReduziert()) buehne._figBlick = ((buehne._figBlick || 0) - dt * 0.012 + 360) % 360;
    zeigen.forEach(_figZeichnen);
  }
  _figRaf = requestAnimationFrame(_figSchleife);
}
function figStart() { if (!_figRaf) { _figZuletzt = performance.now(); _figRaf = requestAnimationFrame(_figSchleife); } }

// v611 (Leonard-Wahl „A, Abzeichen oben links"): Kleine Figur fuer JEDE Stelle mit einer Uebung.
// `figKleinHTML` liefert nur die leere Huelle; eingerichtet wird sie von selbst (`_figAutoEinrichten`
// beobachtet das Dokument), damit kein Renderer sich darum kuemmern muss. Tipp → grosses Blatt.
// `imRahmen`: für die Health-Welt, dort ohne `onclick` (siehe `statsTipp`), eingerichtet über `figurenEinrichten`.
function figKleinHTML(exId, cls, imRahmen) {
  return `<svg class="ex-fig${cls ? ' ' + cls : ''}" data-ex="${exId}" viewBox="${FIG_VIEWBOX}" role="button" aria-label="Bewegung ansehen"
    ${imRahmen ? 'data-ft="figur"' : `onclick="event.stopPropagation();oeffneFigur('${exId}')" onpointerdown="event.stopPropagation()"`}></svg>`;
}
function figurenEinrichten(wurzel) {
  wurzel.querySelectorAll('svg.ex-fig[data-ex]').forEach(svg => _figEinrichten(svg, false));
  figStart();
}
const _figAusschnittSpeicher = new Map();
function _figEinrichten(svg, neu) {
  if (svg._figEx && !neu) return;
  const ex = getEx(svg.dataset.ex);
  svg._figEx = figEinstellung(ex);
  svg._figBlick = null;
  const key = JSON.stringify(svg._figEx);
  if (!_figAusschnittSpeicher.has(key)) _figAusschnittSpeicher.set(key, _figAusschnitt(svg._figEx, null));
  svg.setAttribute('viewBox', _figAusschnittSpeicher.get(key));
  _figZeichnen(svg);
  // Gleich mitlaufen lassen, wenn sie im Bild steht (der Beobachter meldet sich erst spaeter)
  const b = svg.getBoundingClientRect();
  if (b.width && b.bottom > 0 && b.top < innerHeight) _figSichtbar.add(svg);
  _figBeobachten(svg);
}
// Kleine Figuren im Katalog nach dem Zeichnen der Liste einrichten (neu, falls die Uebung geaendert wurde).
function figKatalogEinrichten() {
  _figAusschnittSpeicher.clear();
  document.querySelectorAll('svg.ex-fig[data-ex]').forEach(svg => _figEinrichten(svg, true));
  figStart();
}
let _figAutoGeplant = false;
function _figAutoEinrichten() {
  if (typeof MutationObserver === 'undefined') return;
  new MutationObserver(liste => {
    if (_figAutoGeplant) return;
    // Die Figuren zeichnen sich selbst neu (innerHTML im <svg>) — das loest hier nichts aus.
    if (!liste.some(m => m.addedNodes.length && !(m.target.closest && m.target.closest('svg')))) return;
    _figAutoGeplant = true;
    setTimeout(() => {
      _figAutoGeplant = false;
      document.querySelectorAll('svg.ex-fig[data-ex]').forEach(svg => _figEinrichten(svg, false));
      if (_figSichtbar.size) figStart();
    }, 0);
  }).observe(document.body, { childList: true, subtree: true });
}

// ── Blatt von unten: grosse, drehbare Figur ─────────────────────────────────────────────
let _figBlattEx = null;
function oeffneFigur(exId) {
  const ex = DB.getExercises().find(x => x.id === exId);
  if (!ex) return;
  _figBlattEx = exId;
  const e = figEinstellung(ex);
  const bew = FIG_BEWEGUNG[e.bewegung] || FIG_BEWEGUNG.neutral;
  document.getElementById('figur-titel').textContent = ex.name;
  document.getElementById('figur-sub').textContent = e.bewegung
    ? `${bew.t} · ${FIG_GERAETE[e.geraet] || ''}${bew.bank && e.bank !== 'flach' ? ' · Bank ' + (e.bank === 'schraeg' ? 'schräg' : 'negativ') : ''}`
      + (bew.varianten && e.variante ? ' · ' + bew.varianten[e.variante] : '')
      + (e.geraet === 'kabel' && e.kabel ? ' · Kabel ' + FIG_KABEL_NAME[e.kabel] : '') + (e.einarmig && bew.einarm ? ' · einarmig' : '')
    : 'Noch keine Bewegung gewählt';
  const muskeln = [...new Set([...Object.values(bew.m), ex.muscle].filter(m => MUSCLE_META[m]))];
  document.getElementById('figur-legende').innerHTML = muskeln.map(m =>
    `<span><i style="background:${MUSCLE_META[m].color}"></i>${MUSCLE_META[m].name}</span>`).join('');
  document.getElementById('figur-waehlen').style.display = e.bewegung ? 'none' : '';
  const svg = document.getElementById('figur-buehne');
  // v612 (Leonard-Wunsch): Startblick 20 Grad von oben; dreht sich von selbst, bis man sie anfasst
  svg._figEx = e; svg._figBlick = bew.blick; svg._figNeigung = 20; svg._figFein = true; svg._figAngefasst = false;
  svg.setAttribute('viewBox', _figAusschnitt(e, 'alle'));
  _figSichtbar.add(svg);
  _figZeichnen(svg);
  _figDrehenEinrichten(svg);
  // v612 (Leonard-Meldung): Das Blatt liegt immer ganz vorne — es stand im Dokument VOR dem
  // Rueckblick einer Session (gleiche Ebene) und erschien deshalb dahinter.
  const blattEl = document.getElementById('modal-figur');
  if (blattEl.parentNode.lastElementChild !== blattEl) blattEl.parentNode.appendChild(blattEl);
  openModal('modal-figur');
  figStart();
}
function figurBewegungWaehlen() {
  const id = _figBlattEx;
  closeModal('modal-figur');
  if (id) setTimeout(() => editExerciseFromCatalog(id), MODAL_AUS_MS || 250);
}
// Ziehen dreht um die senkrechte Achse (Wischen nach rechts = Figur dreht nach rechts).
function _figDrehenEinrichten(svg) {
  if (svg._drehen) return;
  svg._drehen = true;
  // v598: in ALLE Richtungen — waagerecht dreht um die senkrechte Achse, senkrecht neigt den Blick
  // (nach unten ziehen = von oben auf die Figur sehen), begrenzt auf ±89 Grad.
  let start = null;
  svg.addEventListener('pointerdown', e => {
    start = { x: e.clientX, y: e.clientY, b: svg._figBlick || 0, n: svg._figNeigung == null ? 7 : svg._figNeigung };
    svg._ziehen = true;
    svg._figAngefasst = true;   // v612: nach dem Loslassen bleibt sie stehen (Leonard-Wunsch)
    try { svg.setPointerCapture(e.pointerId); } catch {}
  });
  svg.addEventListener('pointermove', e => {
    if (!start) return;
    svg._figBlick = ((start.b + (e.clientX - start.x) * 0.9) % 360 + 360) % 360;   // v600: gespiegelt (Leonard-Wunsch)
    svg._figNeigung = Math.max(-89, Math.min(89, start.n + (e.clientY - start.y) * 0.6));
    _figZeichnen(svg);
  });
  const ende = () => { start = null; svg._ziehen = false; };
  svg.addEventListener('pointerup', ende);
  svg.addEventListener('pointercancel', ende);
}

// ── Dialog „Neue Übung" / „Übung bearbeiten": Bewegung, Gerät, Bank ───────────────────────
let _figWahlManuell = false;
function figDialogFuellen(ex) {
  const gs = document.getElementById('new-ex-geraet');
  if (gs && !gs.options.length) gs.innerHTML = Object.entries(FIG_GERAETE).map(([id, t]) => `<option value="${id}">${t}</option>`).join('');
  const e = ex ? figEinstellung(ex) : { bewegung: null, geraet: 'koerper', bank: 'flach' };
  _figWahlManuell = !!(ex && e.bewegung);
  _figBewegungsListe(e.bewegung);
  document.getElementById('new-ex-bewegung').value = e.bewegung || '';
  document.getElementById('new-ex-geraet').value = e.geraet || 'koerper';
  document.getElementById('new-ex-bank').value = e.bank || 'flach';
  document.getElementById('new-ex-einarm').value = e.einarmig ? '1' : '';
  _figVariantenFuellen(e.bewegung, e.variante);
  document.getElementById('new-ex-kabel').value = e.kabel || _figKabelStandard(e.bewegung);
  figDialogVorschau();
}
// v600/v602 (Leonard-Wunsch): Die Liste der Bewegungen zeigt nur die Muster der gewaehlten Muskelgruppe.
// Eine schon gewaehlte Bewegung ausserhalb des Filters bleibt oben unter „Gewählt" stehen.
const FIG_MUSKEL_GRUPPE = { chest: 'Brust', back: 'Rücken', shoulders: 'Schultern', biceps: 'Arme', triceps: 'Arme', legs: 'Beine', core: 'Bauch' };
function _figBewegungsListe(aktuell) {
  const sel = document.getElementById('new-ex-bewegung');
  const m = document.getElementById('new-ex-muscle').value;
  // v602 (Leonard-Meldung): AUSSCHLIESSLICH Bewegungen der gewaehlten Gruppe — vorher kamen auch
  // fremde Gruppen dazu, die den Muskel nur mit einfaerben (Rücken zeigte Face Pull, Rum. Kreuzheben).
  // Bizeps und Trizeps teilen sich „Arme": dort zusaetzlich nur, was diesen Muskel einfaerbt.
  const nurMuskel = m === 'biceps' || m === 'triceps';
  const passt = b => b.gr === FIG_MUSKEL_GRUPPE[m] && (!nurMuskel || Object.values(b.m).includes(m));
  const gruppen = {};
  Object.entries(FIG_BEWEGUNG).forEach(([id, b]) => { if (passt(b)) (gruppen[b.gr] = gruppen[b.gr] || []).push([id, b.t]); });
  const extra = aktuell && FIG_BEWEGUNG[aktuell] && !passt(FIG_BEWEGUNG[aktuell])
    ? `<optgroup label="Gewählt"><option value="${aktuell}">${FIG_BEWEGUNG[aktuell].t}</option></optgroup>` : '';
  sel.innerHTML = '<option value="">Noch nicht gewählt</option>' + extra + Object.entries(gruppen).map(([g, l]) =>
    `<optgroup label="${g}">${l.map(([id, t]) => `<option value="${id}">${t}</option>`).join('')}</optgroup>`).join('');
  sel.value = aktuell || '';
}
function figDialogMuskel() {
  _figBewegungsListe(document.getElementById('new-ex-bewegung').value || null);
  figDialogVorschau();
}
// v599: Ausfuehrungsvarianten eines Musters (z. B. Latzug vor die Brust / hinter den Kopf)
function _figVariantenFuellen(b, wert) {
  const sel = document.getElementById('new-ex-variante');
  const v = (FIG_BEWEGUNG[b] && FIG_BEWEGUNG[b].varianten) || null;
  sel.innerHTML = v ? Object.entries(v).map(([id, t]) => `<option value="${id}">${t}</option>`).join('') : '';
  if (v) sel.value = (wert && v[wert]) ? wert : Object.keys(v)[0];
}
// Natuerliche Rollenhoehe eines Musters (fuer die Vorauswahl im Dialog)
function _figKabelStandard(b) {
  const a = (FIG_BEWEGUNG[b] && FIG_BEWEGUNG[b].anker) || [[0, -110, 75]];
  return a[0][1] < -160 ? 'oben' : a[0][1] > -60 ? 'unten' : 'mitte';
}
function figDialogName() {
  if (_figWahlManuell) return;
  const v = figBewegungVorschlag(document.getElementById('new-ex-name').value);
  _figBewegungsListe(v.bewegung);
  if (v.geraet) document.getElementById('new-ex-geraet').value = v.geraet;
  if (v.bank) document.getElementById('new-ex-bank').value = v.bank;
  _figVariantenFuellen(v.bewegung, v.variante);
  figDialogVorschau();
}
function figDialogBewegung() {
  _figWahlManuell = true;
  const id = document.getElementById('new-ex-bewegung').value, b = FIG_BEWEGUNG[id];
  if (b) document.getElementById('new-ex-geraet').value = b.g;
  document.getElementById('new-ex-kabel').value = _figKabelStandard(id);
  _figVariantenFuellen(id, null);
  figDialogVorschau();
}
// v610: Wer „Maschine" waehlt, bekommt bei Bewegungen mit Ausfuehrung „Sitzend" diese vorgeschlagen
function figDialogGeraet() {
  _figWahlManuell = true;
  const b = document.getElementById('new-ex-bewegung').value || null;
  const v = b && FIG_BEWEGUNG[b].varianten;
  if (v && v.sitzend && document.getElementById('new-ex-geraet').value === 'maschine') document.getElementById('new-ex-variante').value = 'sitzend';
  figDialogVorschau();
}
function figDialogVorschau() {
  const b = document.getElementById('new-ex-bewegung').value || null;
  // Bankwinkel nur, wenn liegend (v610: bei „Sitzend" ausgeblendet)
  document.getElementById("new-ex-bank").style.display = (b && FIG_BEWEGUNG[b].bank && document.getElementById('new-ex-variante').value !== 'sitzend') ? '' : 'none';
  const geraet = document.getElementById('new-ex-geraet').value;
  document.getElementById('new-ex-kabel').style.display = (b && geraet === 'kabel') ? '' : 'none';
  document.getElementById('new-ex-einarm').style.display = (b && FIG_BEWEGUNG[b].einarm) ? '' : 'none';
  document.getElementById('new-ex-variante').style.display = (b && FIG_BEWEGUNG[b].varianten) ? '' : 'none';
  const kabel = document.getElementById('new-ex-kabel').value;
  const svg = document.getElementById('new-ex-fig');
  svg._figEx = { bewegung: b, geraet, bank: document.getElementById('new-ex-bank').value, muskel: document.getElementById('new-ex-muscle').value,
    kabel: kabel !== _figKabelStandard(b) ? kabel : null, einarmig: document.getElementById('new-ex-einarm').value === '1',
    variante: document.getElementById('new-ex-variante').value || null };
  svg._figBlick = null;
  svg.setAttribute('viewBox', _figAusschnitt(svg._figEx, null));
  _figSichtbar.add(svg);
  _figZeichnen(svg);
  figStart();
}
// Uebernimmt die Wahl in die Uebung (beim Speichern).
function figDialogUebernehmen(ex) {
  const b = document.getElementById('new-ex-bewegung').value;
  if (b) {
    ex.bewegung = b;
    ex.geraet = document.getElementById('new-ex-geraet').value;
    if (FIG_BEWEGUNG[b].bank) ex.bank = document.getElementById('new-ex-bank').value; else delete ex.bank;
    // Kabelrolle nur speichern, wenn sie von der natuerlichen Hoehe des Musters abweicht
    const kabel = document.getElementById('new-ex-kabel').value;
    if (ex.geraet === 'kabel' && kabel !== _figKabelStandard(b)) ex.kabel = kabel; else delete ex.kabel;
    if (FIG_BEWEGUNG[b].einarm && document.getElementById('new-ex-einarm').value === '1') ex.einarmig = true; else delete ex.einarmig;
    if (FIG_BEWEGUNG[b].varianten) ex.variante = document.getElementById('new-ex-variante').value; else delete ex.variante;
  } else { delete ex.bewegung; delete ex.geraet; delete ex.bank; delete ex.kabel; delete ex.einarmig; delete ex.variante; }
}

function renderExercisesScreen() {
  renderExercises();
}

// Gewichtsentwicklung einer Übung: pro Einheit das höchste Gewicht, chronologisch.
// Verlauf einer Übung je Einheit: schwerster Satz (maxW) und Gesamtzahl der
// Wiederholungen (reps, Summe über alle Sätze). Welche Reihe gezeichnet wird, entscheidet
// der Umschalter in der Übungskarte — deshalb liefert die Funktion beide Werte.
function getExerciseHistory(exId) {
  const ws = DB.getWorkouts().slice().sort((a, b) => a.startTs - b.startTs);
  const out = [];
  ws.forEach(w => {
    const we = (w.exercises || []).find(e => (e.exId || e.id) === exId);
    if (!we || !Array.isArray(we.sets) || !we.sets.length) return;
    const maxW = _uebungMaxKg(we, w);   // bewegte Last (v537)
    const reps = we.sets.reduce((a, s) => a + (parseInt(s.reps) || 0), 0);
    if (maxW > 0 || reps > 0) out.push({ ts: w.startTs, maxW, reps, setCount: we.sets.length });
  });
  return out;
}

// Punkte für den gewählten Modus — Einheiten ohne Wert in dieser Größe fallen raus
// (Körpergewichtsübungen haben kein Gewicht, hätten dort also eine Nulllinie).
function exHistPoints(exId, mode) {
  const key = mode === 'reps' ? 'reps' : 'maxW';
  return getExerciseHistory(exId).filter(h => h[key] > 0).map(h => ({ ts: h.ts, v: h[key], setCount: h.setCount }));
}

// ─── Anzeigemodus des Verlaufsdiagramms je Übung ───────────────────
// Bleibt pro Übung gespeichert, damit Einklappen oder ein Tabwechsel die Auswahl nicht
// zurücksetzt. Eigener Key statt eines Felds an der Übung: reine Anzeige-Einstellung,
// die weder in die Trainingsdaten noch in die Cloud-Sicherung gehört.
function getExChartMode(exId) {
  try {
    const m = JSON.parse(localStorage.getItem('ft_ex_chart_modes') || '{}');
    return m[exId] === 'reps' ? 'reps' : 'weight';
  } catch { return 'weight'; }
}
function setExChartMode(exId, mode) {
  let m = {};
  try { m = JSON.parse(localStorage.getItem('ft_ex_chart_modes') || '{}'); } catch {}
  m[exId] = (mode === 'reps' ? 'reps' : 'weight');
  try { localStorage.setItem('ft_ex_chart_modes', JSON.stringify(m)); } catch {}
  // Nur die betroffene Karte auffrischen — ein Neuaufbau der Liste würde die Karte
  // zuklappen und die Scrollposition verlieren.
  document.querySelectorAll(`.ex-chart-toggle[data-ex="${exId}"] .stats-mode-pill`).forEach(p => {
    p.classList.toggle('active', p.dataset.mode === m[exId]);
  });
  // querySelectorAll, nicht querySelector: Katalogkarte und Detail-Modal koennen gleichzeitig
  // offen sein — sonst bliebe eines der beiden auf dem alten Modus stehen.
  const enough = exHistPoints(exId, m[exId]).length >= 2;
  document.querySelectorAll(`.ex-chart-empty[data-ex="${exId}"]`).forEach(hint => {
    hint.style.display = enough ? 'none' : '';
    hint.textContent = exChartEmptyText(m[exId]);
  });
  document.querySelectorAll(`.ex-chart-wrap[data-ex="${exId}"]`).forEach(wrap => {
    wrap.style.display = enough ? '' : 'none';
  });
  _renderOpenExerciseChart();
  _renderHdCharts();
  _renderAexCharts();
}
function exChartEmptyText(mode) {
  return mode === 'reps'
    ? 'Ab der zweiten Gym Session mit dieser Übung erscheint hier die Entwicklung der Wiederholungen.'
    : 'Ab der zweiten Gym Session mit dieser Übung erscheint hier die Gewichtsentwicklung.';
}

// Farbe mit Transparenz versehen — akzeptiert „#rrggbb" und „rgb(r, g, b)".
function _withAlpha(color, alpha) {
  const c = (color || '').trim();
  const hex = c.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  const rgb = c.match(/^rgba?\(([^)]+)\)$/i);
  if (rgb) {
    const parts = rgb[1].split(',').map(s => s.trim());
    return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha})`;
  }
  return `rgba(0, 0, 0, ${alpha})`;
}

let _exChart = null;
function _renderOpenExerciseChart() {
  if (_exChart) { _exChart.destroy(); _exChart = null; }
  if (!openExerciseId) return;
  const exId = openExerciseId.includes('__') ? openExerciseId.split('__')[1] : openExerciseId;
  _exChart = _zeichneExDiagramm(document.getElementById('ex-chart-' + openExerciseId), exId);
}

// Zeichnet den Verlauf einer Uebung in ein beliebiges Canvas und gibt die Chart-Instanz
// zurueck (oder null). Genutzt vom Katalog UND vom Detail-Modal — beide halten ihre
// eigene Instanz, sonst wuerde das eine das andere zerstoeren.
function _zeichneExDiagramm(canvas, exId) {
  if (!canvas || typeof Chart === 'undefined') return null;
  const mode = getExChartMode(exId);
  const hist = exHistPoints(exId, mode);
  if (hist.length < 2) return null;
  const unit = mode === 'reps' ? 'Wdh.' : 'kg';
  // Weiss NUR auf dem Schleier, nicht ueberall im Glas-Modus: Der Glas-Modus gilt bewusst
  // nur innerhalb der Tabs (`.screen:not(#screen-mehr)`, siehe CSS). Modalfenster und die
  // Einstellungen behalten ihren weissen Grund — eine weisse Linie war dort unsichtbar
  // (Detailansicht einer Einheit, gemeldet 01.09.2026). Massgeblich ist also, WO das
  // Diagramm haengt. Die Farben werden hier ausdruecklich gesetzt, weil Chart.defaults
  // global auf den Glas-Modus eingestellt ist.
  const aufGlas = glasAktiv() && !!canvas.closest('.screen:not(#screen-mehr, #screen-plan-detail, #screen-runplan-detail)');
  const accent = aufGlas ? '#ffffff'
    : (getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#1E40AF');
  const schrift = aufGlas ? 'rgba(255,255,255,0.8)' : '#64748B';
  const raster  = aufGlas ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.06)';
  // getComputedStyle liefert je nach Browser „#1E40AF" ODER „rgb(30, 64, 175)" — ein
  // angehängtes Alpha-Suffix wäre im zweiten Fall ungültig und die Fläche würde schwarz.
  const accentFill = _withAlpha(accent, 0.14);
  return new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: hist.map(h => fmtDateShort(h.ts)),
      datasets: [{
        data: hist.map(h => h.v),
        borderColor: accent,
        backgroundColor: accentFill,
        fill: true, tension: 0.3,
        pointRadius: 3, pointBackgroundColor: accent, borderWidth: 3,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: {
          // Bei Wiederholungen die Sätze mitnennen — „30 Wdh." allein sagt nicht,
          // ob das 3×10 oder 5×6 war.
          label: (c) => {
            const p = hist[c.dataIndex];
            return mode === 'reps'
              ? `${c.parsed.y} Wdh.${p && p.setCount ? ` (${p.setCount} ${p.setCount === 1 ? 'Satz' : 'Sätze'})` : ''}`
              : `${c.parsed.y} kg`;
          },
        } },
      },
      // Achsenschrift = Stufe „Etikett" der Schriftskala (`--fs-etikett`, 11px; bis 21.09.2026 10px).
      // Chart.js zeichnet auf ein Canvas und liest keine CSS-Variablen — der Wert steht deshalb fest.
      scales: {
        x: { grid: { display: false }, ticks: { color: schrift, font: { size: 11 }, maxRotation: 0, autoSkipPadding: 12 } },
        y: { grid: { color: raster }, ticks: { color: schrift, font: { size: 11 }, precision: 0, callback: (v) => v + ' ' + unit } },
      },
    },
  });
}

// Katalog-Filter „nur aus dem aktiven Plan". Bewusst NICHT gespeichert: ein Filter, der
// einen Neustart überlebt, lässt den Katalog später unerklärlich leer wirken.
let exPlanFilterAn = false;

// Übungs-IDs, die im aktiven Plan über irgendeinen Trainingstag vorkommen.
function exIdsImAktivenPlan() {
  const plan = getActivePlan();
  const ids = new Set();
  if (plan) plan.trainingDays.forEach(d => d.exercises.forEach(e => ids.add(e.exId)));
  return ids;
}

function toggleExPlanFilter() {
  exPlanFilterAn = !exPlanFilterAn;
  if (exPlanFilterAn && !exIdsImAktivenPlan().size) {
    exPlanFilterAn = false;
    showToast(getActivePlan() ? 'Im aktiven Plan sind keine Übungen hinterlegt.' : 'Es gibt gerade keinen aktiven Gymplan.');
    return;
  }
  // Beim Filtern die Gruppen mit aufklappen — sonst bleibt die verkürzte Liste hinter
  // zugeklappten Kopfzeilen verborgen und der Filter sieht wirkungslos aus.
  if (exPlanFilterAn) collapsedExGroups.clear();
  // Der Knopf zeigt den neuen Zustand SOFORT, die Liste folgt mit der Staffel (18.09.2026).
  const filterBtn = document.getElementById('ex-plan-filter-btn');
  if (filterBtn) filterBtn.classList.toggle('active', exPlanFilterAn);
  _ansichtWechsel(document.getElementById('exercises-groups'), renderExercises);
}

function renderExercisesByMuscle() {
  const planIds = exPlanFilterAn ? exIdsImAktivenPlan() : null;
  const exs = DB.getExercises()
    .filter(_exMatchesSearch)
    .filter(e => !planIds || planIds.has(e.id));
  const byMuscle = {};
  MUSCLE_ORDER.forEach(m => byMuscle[m] = []);
  exs.forEach(e => { if (byMuscle[e.muscle]) byMuscle[e.muscle].push(e); });

  const groupsHTML = MUSCLE_ORDER.map(m => {
    const meta = MUSCLE_META[m];
    const items = byMuscle[m].sort((a,b) => a.name.localeCompare(b.name, 'de'));
    if (!items.length) return '';
    const itemsHTML = items.map(ex => buildExItemHTML(ex)).join('');
    const isCollapsed = !exCatalogSearch && collapsedExGroups.has('muscle:' + m);
    return `<div class="ex-group${isCollapsed ? ' collapsed' : ''}" data-gruppe="muscle:${m}" style="--mc:${meta.color}">
      <button type="button" class="weitere-btn ex-group-btn" aria-expanded="${!isCollapsed}"
              onclick="toggleExGroup('muscle:${m}')">
        <span class="dot"></span>
        <span class="ex-group-name">${meta.name}</span>
        <span class="aex-v2-chev">${AEX_CHEV_SVG}</span>
      </button>
      <div class="ex-list">${itemsHTML}</div>
    </div>`;
  }).filter(Boolean).join('');

  const leerText = exCatalogSearch ? 'Keine Treffer.'
    : exPlanFilterAn ? 'Keine Übung aus dem aktiven Plan gefunden.'
    : 'Keine Übungen vorhanden. Füge eine neue Übung hinzu.';
  document.getElementById('exercises-groups').innerHTML = groupsHTML
    || `<p style="text-align:center;color:#fff;opacity:0.85;padding:32px 16px">${leerText}</p>`;
}

// Mit derselben Bewegung wie Uebungskarten und Muskelgruppen (13.09.2026, Leonard-Wunsch).
// Im Katalog ist immer nur EINE Uebung offen: Wer eine andere antippt, schliesst die alte und
// oeffnet die neue — beide bewegen sich GLEICHZEITIG, danach wird EINMAL neu gezeichnet.
function toggleExItem(id) {
  const alt = openExerciseId;
  openExerciseId = (openExerciseId === id) ? null : id;
  const zu  = alt ? document.getElementById('ex-item-' + alt) : null;
  const auf = openExerciseId ? document.getElementById('ex-item-' + openExerciseId) : null;
  if (_bewegungReduziert() || (!zu && !auf)) { renderExercises(); return; }
  let offen = (zu ? 1 : 0) + (auf ? 1 : 0);
  const einmal = () => { if (--offen === 0) renderExercises(); };
  if (zu) _exItemKlappen(zu, alt, false, einmal);
  if (auf) _exItemKlappen(auf, openExerciseId, true, einmal);
}
// Gefahren wird die Hoehe der ZEILE (Web Animations API, `_klappBewegung`), wie bei den
// Uebungskarten: Das Umschalten baut die Liste neu, eine CSS-Transition liefe nie.
// ZWEI Besonderheiten des Katalogs:
// 1. Eine ZUGEKLAPPTE Zeile enthaelt KEIN Diagramm (es wird nur fuer die offene gebaut). Beim
//    Aufklappen fehlten seine 162px in der Zielhoehe, und die Zeile spraenge am Ende um genau
//    diesen Betrag. Deshalb wird der Diagrammblock VOR dem Messen eingesetzt — noch leer; er
//    wird erst mit dem Neuaufbau gezeichnet (vorher gezeichnet, begaenne seine Einblendung beim
//    Neuaufbau ein zweites Mal).
// 2. Beim ZUklappen bleibt `.open` bis zum Ende stehen (sonst waere der Inhalt sofort weg und es
//    schrumpfte eine leere Flaeche). Den Pfeil dreht `.zuklappend` trotzdem sofort zurueck.
function _exItemKlappen(el, key, auf, fertig) {
  if (!el.animate) { fertig(); return; }
  const von = el.getBoundingClientRect().height;
  if (auf) {
    const body = el.querySelector('.ex-item-body');
    if (body && !body.querySelector('.ex-chart-block')) {
      const exId = key.includes('__') ? key.split('__')[1] : key;
      // Hinter den Kennzahlen bzw. dem Stillstand-Hinweis — dieselbe Stelle wie im Neuaufbau.
      const vor = body.querySelector('.ex-stillstand') || body.querySelector('.ex-item-stats');
      if (vor) vor.insertAdjacentHTML('afterend', exChartHTML(exId, 'ex-chart-' + key));
    }
    el.classList.add('open');
  } else {
    el.classList.remove('open');
  }
  const bis = el.getBoundingClientRect().height;
  if (!auf) el.classList.add('open', 'zuklappend');
  if (Math.abs(bis - von) < 1) { fertig(); return; }
  el.style.overflow = 'hidden';
  _klappBewegung(el, [{ height: von + 'px' }, { height: bis + 'px' }],
                 () => { el.style.overflow = ''; fertig(); });
}

function saveExerciseNote(id, value) {
  const exs = DB.getExercises();
  const ex = exs.find(e => e.id === id);
  if (!ex) return;
  ex.notes = value;
  DB.saveExercises(exs);
  // If we're currently viewing an active workout, refresh notes textarea(s) for this exercise
  if (DB.getActive()) {
    document.querySelectorAll(`.aex-v2-notes-area[data-ex-id="${id}"]`).forEach(t => {
      if (document.activeElement !== t) t.value = value;
    });
  }
}

function editExerciseFromCatalog(id) {
  newExContext = 'edit-from-catalog';
  editingExerciseId = id;
  const ex = DB.getExercises().find(e => e.id === id);
  if (!ex) return;
  document.getElementById('new-ex-name').value = ex.name;
  document.getElementById('new-ex-muscle').value = ex.muscle || 'chest';
  document.getElementById('new-ex-assisted').checked = !!ex.assisted;   // v537
  figDialogFuellen(ex);   // v597: Bewegung, Geraet, Bank
  document.querySelector('#modal-new-ex .sheet-title').textContent = 'Übung bearbeiten';
  document.getElementById('new-ex-speichern').textContent = 'Speichern';   // v603
  openModal('modal-new-ex');
}

function deleteExerciseFromCatalog(id) {
  const ex = DB.getExercises().find(e => e.id === id);
  if (!ex) return;
  const usedInPlan = DB.getTrainingDays().some(d => (d.exercises || []).some(e => e.exId === id));
  const msg = usedInPlan
    ? `„${ex.name}" wird in mindestens einem Gymtag verwendet. Trotzdem löschen? Die Übung wird auch aus den Gymtagen entfernt.`
    : `„${ex.name}" wirklich löschen?`;
  confirmAction('Übung löschen?', msg, () => {
    // Erst die Zeile wegklappen, dann loeschen und neu zeichnen (16.09.2026).
    const zeile = document.getElementById('ex-item-' + id);
    _zeileWegKlappen(zeile).then(() => _exLoeschenAusfuehren(id, ex, usedInPlan));
  }, { danger: true, confirmLabel: 'Löschen' });
}
function _exLoeschenAusfuehren(id, ex, usedInPlan) {
    withUndo('Übung gelöscht', () => {
      if (usedInPlan) {
        const tage = DB.getTrainingDays();   // alle Gymtage, nicht nur die des laufenden Plans
        tage.forEach(d => { d.exercises = (d.exercises || []).filter(e => e.exId !== id); });
        DB.saveTrainingDays(tage);
      }
      const exs = DB.getExercises().filter(e => e.id !== id);
      DB.saveExercises(exs);
      trashPut('exercise', ex.name || 'Übung', ex);
      if (openExerciseId === id) openExerciseId = null;
      renderExercises();
    }, () => renderExercises());
}

// "Zum Plan hinzufügen" aus dem Übungen-Tab
let exerciseToAddId = null;

function openAddExerciseToPlanDay(exId) {
  exerciseToAddId = exId;
  const ex = DB.getExercises().find(e => e.id === exId);
  document.getElementById('modal-ex-to-day-title').textContent =
    ex ? `„${ex.name}" zu welchem Gymtag?` : 'Zu welchem Gymtag hinzufügen?';
  renderExToDayList();
  openModal('modal-ex-to-day');
}

// Zwei Abschnitte (v636, Leonard-Wunsch): die Tage des LAUFENDEN Plans und die Vorlagen der Seite
// „Gymtage". Ein Plan hat eigene Kopien — eine Vorlage zu aendern wirkt deshalb nicht in den Plan
// und umgekehrt. Ohne laufenden Plan fehlt der erste Abschnitt (nie `DB.getPlan()`: DEFAULT_PLAN).
function _exZuTagListen() {
  const alle = DB.getTrainingDays(), plan = getActivePlan();
  const planIds = plan ? (plan.trainingDays || []).map(d => d.id) : [];
  return {
    imPlan: planIds.map(id => alle.find(d => d.id === id)).filter(Boolean),
    vorlagen: alle.filter(d => _istVorlage(d) && !d.archived && !planIds.includes(d.id))
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)),
  };
}
function renderExToDayList() {
  const zeile = d => {
    const setCount = d.exercises.reduce((a, e) => a + e.targetSets, 0);
    const n = d.exercises.length;
    const drin = d.exercises.some(e => e.exId === exerciseToAddId);
    const actions = drin
      ? `<span class="day-pick-icon done">✓</span>
         <button class="day-pick-remove" onclick="event.stopPropagation();removeExerciseFromDay('${d.id}')" aria-label="Entfernen">−</button>`
      : `<span class="day-pick-icon">+</span>`;
    return `<div class="day-pick-row ${drin ? 'in-day' : 'not-in-day'}" ${drin ? '' : `onclick="addExerciseToDay('${d.id}')"`}>
      <div class="day-pick-info">
        <div class="day-pick-name">${pd(escapeHtml(d.name))}</div>
        <div class="day-pick-sub">${n} ${n === 1 ? 'Übung' : 'Übungen'} · ${setCount} ${setCount === 1 ? 'Satz' : 'Sätze'}${drin ? ' · Bereits enthalten' : ''}</div>
      </div>
      <div class="day-pick-actions">${actions}</div>
    </div>`;
  };
  const { imPlan, vorlagen } = _exZuTagListen();
  const teil = (titel, tage) => tage.length
    ? `<div class="gymtag-wahl-abschnitt">${titel}</div>${tage.map(zeile).join('')}` : '';
  document.getElementById('ex-to-day-list').innerHTML =
    teil('Im laufenden Gymplan', imPlan) + teil('Vorlagen', vorlagen) ||
    '<p style="color:var(--text3);text-align:center;padding:20px">Noch keine Gymtage</p>';
}

function removeExerciseFromDay(dayId) {
  if (!exerciseToAddId) return;
  const exId = exerciseToAddId;
  confirmActiveWorkoutDataLoss(dayId, [exId], () => {
    const days = DB.getTrainingDays();
    const day = days.find(d => d.id === dayId);
    if (!day || !day.exercises.some(e => e.exId === exId)) return;
    day.exercises = day.exercises.filter(e => e.exId !== exId);
    DB.saveTrainingDays(days);
    syncActiveWorkoutWithPlanDay(dayId);
    showToast(`„${getEx(exId)?.name || 'Übung'}" aus ${day.name} entfernt`);
    renderExToDayList();       // Modal-Liste neu zeichnen
    renderExercises();         // Übungen-Tab im Hintergrund aktualisieren
  });
}

function addExerciseToDay(dayId) {
  if (!exerciseToAddId) return;
  const days = DB.getTrainingDays();
  const day = days.find(d => d.id === dayId);
  if (!day || day.exercises.some(e => e.exId === exerciseToAddId)) return;
  day.exercises.push({ exId: exerciseToAddId, targetSets: 3, targetReps: 8 });
  DB.saveTrainingDays(days);
  syncActiveWorkoutWithPlanDay(dayId);
  const name = getEx(exerciseToAddId)?.name || 'Übung';
  closeModal('modal-ex-to-day');
  exerciseToAddId = null;
  showToast(`„${name}" zu ${_istVorlage(day) ? 'Vorlage ' : ''}${day.name} hinzugefügt`);
  renderExercises(); // refresh "Im Plan"-Tag & "Verwendet in"-Liste
}

function createNewPlanDayAndAddEx() {
  const exId = exerciseToAddId;
  if (!exId) return;
  // Erst Day-Picker schließen, dann Name-Input öffnen
  closeModal('modal-ex-to-day');
  setTimeout(() => {
    promptForName('Name des neuen Gymtags', 'Neuer Tag',
      (eingabe) => {
        // Seit v460 eine VORLAGE auf der Seite „Gymtage": Ein Plan besteht nur aus den Tagen
        // seines Wochenplans, ein Tag ohne Wochentag fiele dort sofort wieder heraus.
        const lib = DB.getTrainingDays();
        const name = eindeutigerTagName(eingabe);
        lib.push({ id: 'libday_' + Date.now() + '_' + Math.floor(Math.random()*10000), name, color: null,
                   exercises: [{ exId, targetSets: 3, targetReps: 8 }], notes: '', archived: false, createdAt: Date.now() });
        DB.saveTrainingDays(lib);
        const ex = DB.getExercises().find(e => e.id === exId);
        showToast(`„${ex?.name||'Übung'}" zum neuen Gymtag ${name} hinzugefügt`);
        exerciseToAddId = null;
        renderExercises();
      },
      () => { exerciseToAddId = null; }
    );
  }, 100);
}

let planAddSelection = new Set();

// Das Mehrfach-Auswahl-Add-Modal hat nur noch EIN Ziel: den Trainingstag, der gerade in
// seiner Detailansicht offen ist (`editingLibDayId`). Der zweite Zweig ('planday', ueber
// `editingDayIdx` im Bearbeiten-Dialog des Plan-Details) ist am 13.09.2026 entfallen —
// Gymtage werden ausschliesslich in ihrer Detailansicht angepasst.
// Liefert die aktuellen Übungen des Ziel-Tags (für „bereits enthalten").
function _planAddTargetDay() {
  return DB.getTrainingDays().find(d => d.id === editingLibDayId) || null;
}
function openAddToPlanModal() {
  document.getElementById('plan-add-search').value = '';
  planAddSelection.clear();
  renderPlanAddList('');
  updatePlanAddSubmitBtn();
  openModal('modal-add-to-plan');
}

function filterPlanAdd() { renderPlanAddList(document.getElementById('plan-add-search').value); }

function togglePlanAddSelection(exId) {
  if (planAddSelection.has(exId)) planAddSelection.delete(exId);
  else planAddSelection.add(exId);
  renderPlanAddList(document.getElementById('plan-add-search').value);
  updatePlanAddSubmitBtn();
}

function updatePlanAddSubmitBtn() {
  const btn = document.getElementById('plan-add-confirm');
  if (!btn) return;
  const n = planAddSelection.size;
  btn.disabled = n === 0;
  btn.textContent = n === 0 ? 'Hinzufügen' : `${n} Übung${n>1?'en':''} hinzufügen`;
}

function exitPlanAddModal() {
  planAddSelection.clear();
  closeModal('modal-add-to-plan');
}

function confirmPlanAddSelection() {
  if (planAddSelection.size === 0) return;
  const _push = (day) => {
    let added = 0;
    planAddSelection.forEach(exId => {
      day.exercises.push({ exId, targetSets: 3, targetReps: 8 });
      added++;
    });
    return added;
  };
  // Trainingstag-Detail: direkt den globalen Bibliothek-Tag editieren
  const days = DB.getTrainingDays();
  const day = days.find(d => d.id === editingLibDayId);
  if (!day) return;
  const added = _push(day);
  DB.saveTrainingDays(days);
  syncActiveWorkoutWithPlanDay(day.id);
  planAddSelection.clear();
  closeModal('modal-add-to-plan');
  renderLibDayDetail();
  showToast(`${added} Übung${added>1?'en':''} hinzugefügt`);
}

function renderPlanAddList(q) {
  const exs = DB.getExercises();
  const targetDay = _planAddTargetDay();
  const existing = new Set((targetDay?.exercises || []).map(e => e.exId));
  const query = (q || '').toLowerCase();

  const byMuscle = {};
  MUSCLE_ORDER.forEach(m => byMuscle[m] = []);
  exs.forEach(e => {
    if (query && !e.name.toLowerCase().includes(query)) return;
    if (byMuscle[e.muscle]) byMuscle[e.muscle].push(e);
  });

  const groupsHTML = MUSCLE_ORDER.map(m => {
    const meta = MUSCLE_META[m];
    const items = byMuscle[m].sort((a,b) => a.name.localeCompare(b.name, 'de'));
    if (!items.length) return '';
    const itemsHTML = items.map(ex => {
      const usingDays = getPlanDaysUsingExercise(ex.id);
      const planTag = usingDays.length
        ? '<span class="ex-item-plan-tag">Im aktuellen Plan</span>'
        : '';
      const inCurrent = existing.has(ex.id);
      const selected = planAddSelection.has(ex.id);
      const cls = `ex-item${inCurrent ? ' in-current-day' : ''}`;
      const checkCls = inCurrent ? 'in-day' : (selected ? 'checked' : '');
      const onclickAttr = inCurrent ? '' : `onclick="togglePlanAddSelection('${ex.id}')"`;
      return `<div class="${cls}" style="--mc:${meta.color}" ${onclickAttr}>
        <div class="ex-item-head">
          <div class="ex-item-name">${escapeHtml(ex.name)}</div>
          ${planTag}
          <span class="plan-add-check ${checkCls}">✓</span>
        </div>
      </div>`;
    }).join('');
    return `<div class="ex-group" style="--mc:${meta.color}">
      <div class="ex-group-title">
        <span class="dot"></span>
        ${meta.name}
        <span class="count">(${items.length})</span>
      </div>
      <div class="ex-list">${itemsHTML}</div>
    </div>`;
  }).filter(Boolean).join('');

  document.getElementById('plan-add-list').innerHTML = groupsHTML ||
    '<p style="color:var(--text3);text-align:center;padding:20px">Keine Übung gefunden</p>';
}

let editingExerciseId = null;
let newExContext = 'plan'; // 'plan' | 'exercises' | 'edit-from-catalog'

function openNewExModal(context) {
  newExContext = context || 'plan';
  editingExerciseId = null;
  document.getElementById('new-ex-name').value = '';
  document.getElementById('new-ex-muscle').value = 'chest';
  document.getElementById('new-ex-assisted').checked = false;   // v537
  figDialogFuellen(null);   // v597
  const titleEl = document.querySelector('#modal-new-ex .sheet-title');
  if (titleEl) titleEl.textContent = 'Neue Übung erstellen';
  document.getElementById('new-ex-speichern').textContent = 'Übung erstellen';   // v603
  openModal('modal-new-ex');
}

function saveNewEx() {
  const name = document.getElementById('new-ex-name').value.trim();
  if (!name) { showToast('Bitte Namen eingeben'); return; }
  const exs = DB.getExercises();

  // Edit-mode (from exercises catalog)
  if (editingExerciseId) {
    const ex = exs.find(e => e.id === editingExerciseId);
    if (ex) {
      ex.name = name;
      const muscle = document.getElementById('new-ex-muscle').value;
      ex.muscle = muscle;
      ex.category = muscle === 'legs' ? 'legs'
                  : (muscle === 'back' || muscle === 'biceps') ? 'pull'
                  : 'push';
      ex.assisted = document.getElementById('new-ex-assisted').checked || undefined;   // v537
      figDialogUebernehmen(ex);   // v597
      DB.saveExercises(exs);
    }
    editingExerciseId = null;
    closeModal('modal-new-ex');
    _seiteZeichnen(currentScreen);
    showToast('Übung aktualisiert');
    _kgNachfragen();
    return;
  }

  // Create new
  const id = 'custom_' + Date.now();
  const muscle = document.getElementById('new-ex-muscle').value;
  const cat = muscle === 'legs' ? 'legs'
            : (muscle === 'back' || muscle === 'biceps') ? 'pull'
            : 'push';
  const assisted = document.getElementById('new-ex-assisted').checked;   // v537
  const neu = { id, name, muscle, category: cat, isCustom: true, notes: '', ...(assisted ? { assisted: true } : {}) };
  figDialogUebernehmen(neu);   // v597
  exs.push(neu);
  DB.saveExercises(exs);
  if (assisted) _kgNachfragen();
  closeModal('modal-new-ex');

  if (newExContext === 'exercises' || currentScreen === 'exercises') {
    openExerciseId = id;
    renderExercises();
  } else {
    // Plan-Kontext: neue Übung gleich auto-selektieren und bestehende Auswahl beibehalten
    planAddSelection.add(id);
    document.getElementById('plan-add-search').value = '';
    renderPlanAddList('');
    updatePlanAddSubmitBtn();
    openModal('modal-add-to-plan');
  }
  showToast(`"${name}" erstellt`);
}

// ═══════════════════════════════════════════════
// DATA EXPORT / IMPORT
// ═══════════════════════════════════════════════

// MANUELLE SICHERUNG („Daten exportieren" / „Daten importieren").
// Seit dem 11.11.2026 dasselbe Format wie die Drive-Sicherung (`collectLocalData`): ALLE Plaene,
// Gymtage, Gym Sessions, Uebungen, nachgetragene Tage, Wettkaempfe, Laufplaene, Favoriten und das
// Koerpergewicht. Vorher (Format „version 2") standen nur Gym Sessions, Uebungen und die Tage EINES
// Plans in der Datei — Laufplaene, Wettkaempfe, weitere Plaene und die Vorlagen fehlten, und das
// Einspielen stellte den Plan ohne laufenden Plan gar nicht wieder her.
// Alte Dateien (mit `plan` statt `plans`) lassen sich weiter einlesen.
function exportData() {
  const data = collectLocalData();
  const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `fittrack-${_dayKeyOf(Date.now())}.json`;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Backup exportiert ✓');
}

// Gymtage einer alten Sicherung als Vorlagen ablegen. Eine Vorlage mit derselben Id wird ersetzt;
// gehoert die Id schon einem Plan-Tag, bekommt die Vorlage eine neue. Liefert die Anzahl.
function _alteTageAlsVorlagen(tage) {
  const lib = DB.getTrainingDays();
  const liste = (tage || []).filter(d => d && Array.isArray(d.exercises));
  liste.forEach((d, i) => {
    const { planId, vorlageId, ...rest } = d;
    const da = lib.findIndex(x => x.id === d.id);
    const ersetzen = da >= 0 && _istVorlage(lib[da]);
    const neu = { notes: '', createdAt: Date.now() + i, ...rest, archived: false,
      id: !d.id || (da >= 0 && !ersetzen) ? `libday_${Date.now()}_${i}` : d.id,
      name: eindeutigerTagName(d.name, lib.filter(_istVorlage), d.id) };
    if (ersetzen) lib[da] = neu; else lib.push(neu);
  });
  DB.saveTrainingDays(lib);
  return liste.length;
}
function importData(event) {
  const file = event.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const data = JSON.parse(e.target.result);
      const neuesFormat = Array.isArray(data.plans);
      if (!Array.isArray(data.workouts) || !Array.isArray(data.exercises) || !(neuesFormat || Array.isArray(data.plan))) {
        showToast('Ungültige Datei'); event.target.value=''; return;
      }
      const exportDate = data.exportedAt ? new Date(data.exportedAt).toLocaleDateString('de-DE') : 'unbekannt';
      confirmAction('Backup importieren?',
        `Backup vom ${exportDate} importieren? Alle aktuellen Daten werden überschrieben.`,
        () => {
          let vorlagen = 0;
          if (neuesFormat) {
            try { driveApplyCloudData(data); }
            catch (err) { showToast('Backup konnte nicht eingespielt werden'); return; }
            _entwurfVergessen();
            markLocalChange();   // der eingespielte Stand ist der neue — er soll auch gesichert werden
          } else {
            // Altes Format (bis v556): Gym Sessions, Uebungen und die Tage des laufenden Plans.
            DB.saveWorkouts(data.workouts);
            DB.saveExercises(data.exercises);
            // Ohne Gymplan hat `savePlan` kein Ziel — die Tage werden dann Vorlagen (v637).
            if (_resolveEditPlan()) DB.savePlan(data.plan);
            else vorlagen = _alteTageAlsVorlagen(data.plan);
          }
          showToast(`${data.workouts.length} Gym Sessions importiert ✓`
            + (vorlagen ? ` — ${vorlagen} ${vorlagen === 1 ? 'Gymtag liegt' : 'Gymtage liegen'} bei den Vorlagen` : ''));
          prerenderAllTabs();
        },
        { danger: true, confirmLabel: 'Importieren' }
      );
      event.target.value = '';
    } catch { showToast('Fehler beim Lesen der Datei'); event.target.value=''; }
  };
  reader.readAsText(file);
}

// Gymplan- und Uebungs-Import (JSON) sind am 09.11.2026 entfallen (v551, Leonard-Wunsch)
// samt ihrer gemeinsamen Bausteine (`_importDateiLesen`, `_importFindeUebung` …) und Fenster.

// ═══════════════════════════════════════════════
// MODAL HELPERS
// ═══════════════════════════════════════════════

// Blaetter von unten fahren beim Oeffnen herein (`@keyframes slideUp`) und seit dem 16.09.2026
// beim Schliessen wieder hinaus (Leonard-Wunsch) — vorher verschwanden sie schlagartig, nur das
// Herunterwischen hatte eine Bewegung.
// KEIN `animationend`: Bei `prefers-reduced-motion` laeuft gar keine Animation, das Ereignis
// kaeme nie und das Blatt bliebe fuer immer stehen (dieselbe Falle wie bei der Seitenleiste).
// Die Dauer MUSS zur `animation`-Angabe von `.overlay.schliesst` passen.
// Die NACHARBEIT (Diagramme abraeumen, Modus-Uebergang der Seite „Gym") laeuft erst am ENDE der
// Fahrt — der Uebergang soll nicht hinter einem noch sichtbaren Blatt beginnen.
const MODAL_AUS_MS = 200;
function openModal(id) {
  // Ein Blatt, das gerade abfaehrt, sofort abschliessen — sonst liegen zwei Schleier
  // uebereinander und der Timer des alten wuerde spaeter das neue treffen.
  document.querySelectorAll('.overlay.schliesst').forEach(o => _modalZu(o));
  const ov = document.getElementById(id);
  ov.classList.remove('hidden');
  // Tipp auf die abgedunkelte Flaeche schliesst. Der Zuhoerer haengt nur EINMAL am Fenster —
  // vorher kam bei jedem Oeffnen ein weiterer dazu.
  if (!ov._hintergrundTipp) {
    ov._hintergrundTipp = true;
    ov.addEventListener('click', e => { if (e.target === ov) closeModal(id); });
  }
}
// `ohneBewegung`: Das Blatt ist schon unten (Herunterwischen) — dann nur noch ausblenden.
function closeModal(id, ohneBewegung) {
  const ov = document.getElementById(id);
  if (!ov || ov.classList.contains('hidden')) return;
  if (ohneBewegung || _bewegungReduziert()) { _modalZu(ov); return; }
  if (ov.classList.contains('schliesst')) return;          // faehrt schon
  ov.classList.add('schliesst');
  const nr = (ov._zuNr = (ov._zuNr || 0) + 1);
  setTimeout(() => { if (ov._zuNr === nr) _modalZu(ov); }, MODAL_AUS_MS);
}
// Wirklich zu: ausblenden und die Nacharbeit des jeweiligen Blattes erledigen.
function _modalZu(ov) {
  ov._zuNr = (ov._zuNr || 0) + 1;                          // laufende Fahrt entwerten
  ov.classList.remove('schliesst');
  ov.classList.add('hidden');
  const id = ov.id;
  // Das Diagramm der Uebungs-Detailansicht hier abraeumen: Geschlossen wird das Modal
  // ueber den Hintergrund-Tipp oder die Wischgeste, beide landen in dieser Funktion.
  if (id === 'modal-hist-detail') { _hdCharts.forEach(c => c.destroy()); _hdCharts = []; }
  // Abschlussansicht zu: Jetzt wechselt die Seite „Gym" mit Bewegung in den normalen Modus
  // (siehe `_woEndeHalten`). Greift fuer „Fertig", den Tipp daneben und das Herunterwischen.
  if (id === 'modal-summary' && _woEndeHalten) {
    _woEndeHalten = false;
    if (currentScreen === 'workouts') { _woUebergangVormerken('ende'); renderWorkoutsScreen(); }
    else syncWorkoutActiveUI();
  }
}

// Swipe-down-to-dismiss für ALLE Bottom-Sheet-Modals (.overlay > .sheet).
// Zieht das Sheet fingergebunden nach unten; ab Schwelle schließt es, sonst schnappt es zurück.
// Greift nur, wenn der Inhalt oben ist (kein nach-oben-scrollbarer Bereich offen) → stört das Scrollen nicht.
function _sheetScrolledDown(fromEl, sheet) {
  let el = fromEl;
  while (el && el !== sheet.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && el.scrollTop > 0) return true;
    if (el === sheet) break;
    el = el.parentElement;
  }
  return false;
}
function initSheetSwipeDismiss() {
  document.querySelectorAll('.overlay > .sheet').forEach(sheet => {
    const overlay = sheet.closest('.overlay');
    let startY = 0, dy = 0, dragging = false, decided = false;
    sheet.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      dy = 0; dragging = false; decided = false;
      sheet.style.transition = 'none';
    }, { passive: true });
    sheet.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) return;
      const delta = e.touches[0].clientY - startY;
      if (!decided) {
        if (Math.abs(delta) < 6) return;
        decided = true;
        // Nur nach unten + nur wenn nichts nach oben scrollbar offen ist
        dragging = delta > 0 && !_sheetScrolledDown(e.target, sheet);
      }
      if (!dragging) return;
      dy = Math.max(0, delta);
      e.preventDefault();
      sheet.style.transform = `translateY(${dy}px)`;
      if (overlay) overlay.style.background = `rgba(0,0,0,${Math.max(0, 0.4 - dy / 700)})`;
    }, { passive: false });
    const end = () => {
      if (!dragging) { sheet.style.transform = ''; sheet.style.transition = ''; return; }
      dragging = false;
      sheet.style.transition = 'transform .22s ease';
      if (dy > 110) {
        sheet.style.transform = 'translateY(100%)';
        const id = overlay && overlay.id;
        setTimeout(() => {
          // Das Blatt liegt schon unten — ohne Bewegung schliessen, sonst faehrt es ein
          // zweites Mal los und springt dafuer erst wieder nach oben.
          if (id) closeModal(id, true);
          sheet.style.transition = ''; sheet.style.transform = '';
          if (overlay) overlay.style.background = '';
        }, 200);
      } else {
        sheet.style.transform = 'translateY(0)';
        if (overlay) overlay.style.background = '';
        setTimeout(() => { sheet.style.transition = ''; sheet.style.transform = ''; }, 220);
      }
    };
    sheet.addEventListener('touchend', end);
    sheet.addEventListener('touchcancel', end);
  });
}

// ═══════════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════════

let toastTmr;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;   // Klartext: Namen brauchen beim Aufrufer kein escapeHtml
  t.classList.remove('with-undo');
  t.classList.add('show');
  t.onclick = null;
  clearTimeout(toastTmr);
  toastTmr = setTimeout(() => t.classList.remove('show'), 2500);
}

// Einblendung mit „Rückgängig" — die Sicherheitsabfrage fängt den Fehlgriff ab, nicht die
// Fehlentscheidung. Sechs Sekunden reichen, um ein versehentliches Löschen zurückzunehmen.
let _undoAction = null;
function showUndoToast(msg, undoFn) {
  const t = document.getElementById('toast');
  _undoAction = undoFn;
  t.innerHTML = `<span class="toast-msg">${msg}</span><button class="toast-undo" onclick="runUndo()">Rückgängig</button>`;
  t.classList.add('show', 'with-undo');
  clearTimeout(toastTmr);
  toastTmr = setTimeout(() => { t.classList.remove('show', 'with-undo'); _undoAction = null; }, 6000);
}
function runUndo() {
  const fn = _undoAction;
  _undoAction = null;
  const t = document.getElementById('toast');
  t.classList.remove('show', 'with-undo');
  clearTimeout(toastTmr);
  if (typeof fn === 'function') fn();
}

// ─── Papierkorb ────────────────────────────────────────────────────
// Zweite Sicherung neben „Rückgängig": Die Einblendung fängt den Fehlgriff ab, der
// Papierkorb die Fehlentscheidung von vorgestern. Gelöschtes bleibt 30 Tage liegen.
const TRASH_KEEP_DAYS = 30;
const TRASH_LABELS = { workout: 'Gym Session', plan: 'Plan', day: 'Gymtag', exercise: 'Übung', runplan: 'Laufplan' };

function trashPut(type, label, payload) {
  const trash = DB.getTrash();
  trash.unshift({
    id: 'tr_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
    type, label, payload, deletedAt: Date.now(),
  });
  DB.saveTrash(trash);
}

// Abgelaufene Einträge entfernen (läuft beim App-Start).
function purgeTrash() {
  const cutoff = Date.now() - TRASH_KEEP_DAYS * TAG_MS;
  const trash = DB.getTrash();
  const kept = trash.filter(t => t.deletedAt >= cutoff);
  if (kept.length !== trash.length) DB.saveTrash(kept);
}

function trashRestore(id) {
  // Die Zeile klappt weg, bevor der Eintrag zurueckwandert (16.09.2026) — sonst springt die
  // Liste. Ein zweiter Tipp waehrend der Bewegung findet den Eintrag nicht mehr und tut nichts.
  const zeile = document.querySelector(`.trash-row[data-trash="${id}"]`);
  if (zeile && !zeile.dataset.faehrt) {
    zeile.dataset.faehrt = '1';
    _zeileWegKlappen(zeile).then(() => trashRestore(id));
    return;
  }
  const trash = DB.getTrash();
  const idx = trash.findIndex(t => t.id === id);
  if (idx < 0) return;
  const entry = trash[idx];
  const item = entry.payload;

  if (entry.type === 'workout') {
    const ws = DB.getWorkouts();
    if (!ws.some(w => w.id === item.id)) {
      ws.push(item);
      ws.sort((a, b) => b.startTs - a.startTs);
      DB.saveWorkouts(ws);
    }
  } else if (entry.type === 'plan') {
    const ps = DB.getPlans();
    if (!ps.some(p => p.id === item.id)) { ps.push(item); DB.savePlans(ps); }
  } else if (entry.type === 'day') {
    const ds = DB.getTrainingDays();
    if (!ds.some(d => d.id === item.id)) { ds.push(item); DB.saveTrainingDays(ds); }
  } else if (entry.type === 'exercise') {
    const es = DB.getExercises();
    if (!es.some(e => e.id === item.id)) { es.push(item); DB.saveExercises(es); }
  } else if (entry.type === 'runplan') {
    const rs = DB.getRunPlans();
    if (!rs.some(r => r.id === item.id)) { rs.push(item); DB.saveRunPlans(rs); }
  }

  trash.splice(idx, 1);
  DB.saveTrash(trash);
  renderTrash();
  if (currentScreen === 'overview') renderOverview();
  showToast(`${TRASH_LABELS[entry.type] || 'Eintrag'} wiederhergestellt`);
}

function trashDeleteForever(id) {
  const entry = DB.getTrash().find(t => t.id === id);
  if (!entry) return;
  confirmAction('Endgültig löschen?',
    `„${entry.label}" wird unwiderruflich entfernt. Das lässt sich nicht mehr rückgängig machen.`,
    () => {
      const zeile = document.querySelector(`.trash-row[data-trash="${id}"]`);
      _zeileWegKlappen(zeile).then(() => {
        DB.saveTrash(DB.getTrash().filter(t => t.id !== id));
        renderTrash();
        showToast('Endgültig gelöscht');
      });
    },
    { danger: true, confirmLabel: 'Endgültig löschen' });
}

function emptyTrash() {
  const n = DB.getTrash().length;
  if (!n) return;
  confirmAction('Papierkorb leeren?',
    `${n} ${n === 1 ? 'Eintrag wird' : 'Einträge werden'} unwiderruflich entfernt.`,
    () => { DB.saveTrash([]); renderTrash(); showToast('Papierkorb geleert'); },
    { danger: true, confirmLabel: 'Leeren' });
}

// ─── App-Version + Update ──────────────────────────────────────────
// Die PWA übernimmt einen neuen Stand erst beim zweiten Start (erster Start
// installiert den Service Worker, zweiter aktiviert ihn). Diese beiden Helfer
// machen sichtbar, was läuft, und holen das Update auf Wunsch sofort.
async function renderAppVersion() {
  const el = document.getElementById('app-version');
  if (!el) return;
  try {
    const keys = await caches.keys();
    const eigene = keys.filter(k => k.startsWith('fittrack-v'))
                       .sort((a, b) => parseInt(a.slice(10), 10) - parseInt(b.slice(10), 10));
    el.textContent = eigene.length ? eigene[eigene.length - 1].replace('fittrack-', '') : 'unbekannt';
  } catch { el.textContent = 'unbekannt'; }
}

function updateJetzt() {
  confirmAction('Jetzt aktualisieren?',
    'Die App lädt den neuesten Stand vom Server und startet neu. Deine Daten bleiben unberührt.',
    async () => {
      const knopf = document.getElementById('version-btn');
      _knopfErgebnis('version-btn'); knopf.classList.add('dreht'); knopf.disabled = true;
      _fortSchritt('version', 0);
      // Erst fragen, ob der Server antwortet (v657): Ohne Netz waeren sonst die gespeicherten Dateien
      // weg und die App liesse sich nicht mehr oeffnen.
      let ziel = '';
      try {
        const r = await Promise.race([fetch('sw.js?neu=' + Date.now(), { cache: 'no-store' }),
          new Promise((_, nein) => setTimeout(() => nein(new Error('Zeit abgelaufen')), 15000))]);
        ziel = r.ok ? ((await r.text()).match(/fittrack-v\d+/) || [''])[0] : '';
      } catch {}
      if (!ziel) {
        knopf.classList.remove('dreht'); knopf.disabled = false; _fortEnde('version', false);
        _knopfErgebnis('version-btn', 'fehler'); showToast('Server nicht erreichbar'); return;
      }
      try { sessionStorage.setItem('ft_update_ziel', ziel); } catch {}
      try {
        // Nur das Eigene (v637): andere Seiten desselben Ursprungs nicht anfassen.
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) await reg.unregister();
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k.startsWith('fittrack-')).map(k => caches.delete(k)));
      } catch {}
      location.reload();
    },
    { confirmLabel: 'Aktualisieren' });
}

// Liste im Einstellungen-Overlay.
function renderTrash() {
  const wrap = document.getElementById('trash-card');
  const info = document.getElementById('trash-info');
  if (!wrap || !info) return;
  renderDriveStatus();   // Wiederhergestelltes zaehlt bei den Gymdaten mit
  const trash = DB.getTrash();
  info.disabled = !trash.length;
  document.getElementById('trash-sub').textContent = trash.length
    ? `${trash.length} ${trash.length === 1 ? 'Eintrag' : 'Einträge'}`
    : `Leer, Gelöschtes bleibt ${TRASH_KEEP_DAYS} Tage hier`;
  if (!trash.length) { _mehrFachZu(info); wrap.innerHTML = ''; return; }
  wrap.innerHTML = trash.map(t => {
    const daysLeft = Math.max(0, TRASH_KEEP_DAYS - Math.floor((Date.now() - t.deletedAt) / TAG_MS));
    return `<div class="trash-row" data-trash="${t.id}">
      <div class="trash-info">
        <div class="trash-name">${escapeHtml(t.label)}</div>
        <div class="trash-meta">${TRASH_LABELS[t.type] || 'Eintrag'} · gelöscht am ${fmtDateShort(t.deletedAt)} · noch ${daysLeft} ${daysLeft === 1 ? 'Tag' : 'Tage'}</div>
      </div>
      <button class="trash-btn" onclick="trashRestore('${t.id}')">Zurückholen</button>
      <button class="trash-btn trash-btn-del" onclick="trashDeleteForever('${t.id}')" aria-label="Endgültig löschen">✕</button>
    </div>`;
  }).join('') + '<button class="mehr-row mehr-row-info rot" onclick="emptyTrash()"><span class="mehr-row-label">Papierkorb leeren</span></button>';
}

// Löschen mit Sicherheitsnetz: Der Stand aller Datenspeicher wird VOR und NACH der Aktion festgehalten.
// „Rückgängig" nimmt nur zurueck, was die AKTION geaendert hat (v637, `_umkehren`) — auch Folgen wie
// geloeste Wochenplan-Zuweisungen. Was in den sechs Sekunden danach dazukam, bleibt stehen; vorher
// wurden die ganzen Speicher zurueckgeschrieben und solche Aenderungen gingen verloren.
function _snapshotStores() {
  return {
    plans: JSON.parse(JSON.stringify(DB.getPlans())),
    days: JSON.parse(JSON.stringify(DB.getTrainingDays())),
    exercises: JSON.parse(JSON.stringify(DB.getExercises())),
    workouts: JSON.parse(JSON.stringify(DB.getWorkouts())),
    runPlans: JSON.parse(JSON.stringify(DB.getRunPlans())),
    races: JSON.parse(JSON.stringify(DB.getRaces())),
    runFavs: JSON.parse(JSON.stringify(DB.getRunFavs())),
    // Papierkorb mitsichern: sonst bliebe nach einem „Rückgängig" der Eintrag dort liegen
    // und dasselbe Objekt existierte zweimal.
    trash: JSON.parse(JSON.stringify(DB.getTrash())),
  };
}
const _SNAP_SPEICHERN = {
  plans: v => DB.savePlans(v), days: v => DB.saveTrainingDays(v), exercises: v => DB.saveExercises(v),
  workouts: v => DB.saveWorkouts(v), runPlans: v => DB.saveRunPlans(v), races: v => DB.saveRaces(v),
  runFavs: v => DB.saveRunFavs(v), trash: v => DB.saveTrash(v),
};
const _gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Kennung eines Listeneintrags; null, wenn die Liste keine eindeutigen Kennungen hat.
function _listenKennungen(liste) {
  const k = liste.map(e => e && typeof e === 'object' ? (e.id ?? e.exId ?? e.date) : e);
  return k.every(x => x != null) && new Set(k).size === k.length ? k : null;
}
// Drei Staende: `vor` und `nach` der Aktion und `jetzt`. Ergebnis ist `jetzt` ohne die Aktion.
function _umkehren(vor, nach, jetzt) {
  if (_gleich(vor, nach)) return jetzt;
  if (_gleich(jetzt, nach)) return vor;
  if (Array.isArray(vor) && Array.isArray(nach) && Array.isArray(jetzt)) {
    const kv = _listenKennungen(vor), kn = _listenKennungen(nach), kj = _listenKennungen(jetzt);
    if (!kv || !kn || !kj) {
      return vor.length === nach.length && nach.length === jetzt.length
        ? jetzt.map((e, i) => _umkehren(vor[i], nach[i], e)) : vor;
    }
    const erg = [], ke = [];
    jetzt.forEach((e, i) => {
      const k = kj[i], v = kv.indexOf(k), n = kn.indexOf(k);
      if (v < 0 && n >= 0) return;                               // von der Aktion hinzugefuegt
      erg.push(v >= 0 && n >= 0 ? _umkehren(vor[v], nach[n], e) : e); ke.push(k);
    });
    vor.forEach((e, i) => {
      if (kn.includes(kv[i]) || ke.includes(kv[i])) return;      // nicht geloescht bzw. schon wieder da
      // vor den naechsten spaeteren Nachbarn, sonst hinter den letzten frueheren (Sessions stehen
      // neueste zuerst, neue kommen also VORNE dazu)
      let p = kv.slice(i + 1).map(k => ke.indexOf(k)).find(x => x >= 0);
      if (p === undefined) p = Math.max(-1, ...kv.slice(0, i).map(k => ke.indexOf(k))) + 1;
      erg.splice(p, 0, e); ke.splice(p, 0, kv[i]);
    });
    return erg;
  }
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (obj(vor) && obj(nach) && obj(jetzt)) {
    const erg = {};
    new Set([...Object.keys(jetzt), ...Object.keys(vor)]).forEach(k => {
      const w = _umkehren(vor[k], nach[k], jetzt[k]);
      if (w !== undefined) erg[k] = w;
    });
    return erg;
  }
  return jetzt;   // derselbe Wert wurde inzwischen von Hand geaendert — die neuere Eingabe gilt
}
function withUndo(label, fn, afterRestore) {
  const vor = _snapshotStores();
  fn();
  const nach = _snapshotStores();
  showUndoToast(label, () => {
    const jetzt = _snapshotStores();
    Object.keys(_SNAP_SPEICHERN).forEach(k => {
      if (!_gleich(vor[k], nach[k])) _SNAP_SPEICHERN[k](_umkehren(vor[k], nach[k], jetzt[k]));
    });
    if (typeof afterRestore === 'function') afterRestore();
    showToast('Wiederhergestellt');
  });
}
// Die Muskelgruppen-Punkte unten links auf den Gymtag-Kacheln (`_mgPunkte`, `.pld-mg`) sind
// am 23.10.2026 entfallen (v464, Leonard-Wunsch). `day.muscles` und die Chips in der
// Detailansicht bleiben.
function pd(name) { return `<span class="pd-name">${name}</span>`; }

// ═══════════════════════════════════════════════
// GOOGLE-KONTO (v640, Etappe 3) — EINE Anmeldung für Sicherung, Laufdaten und Health-Welt
// ═══════════════════════════════════════════════
// Ein Token-Client mit beiden Rechten (eigene Sicherungsdatei in Drive, Tabellen lesen). Der
// Zugang liegt in `g_token`/`g_expiry`/`g_scopes` (localStorage, gilt höchstens eine Stunde) — die
// Health-Welt liest dieselben Schlüssel. `g_scopes` hält fest, was Google WIRKLICH erlaubt hat:
// Im Google-Fenster lässt sich ein Recht einzeln abwählen. Fehlt der Eintrag (Zugang von vor
// v640), galt er nur für die Tabellen. Gekoppelt ist nur die ANMELDUNG, nicht der Datenabruf.
let _googleClient = null;
let _googleWarter = [];            // offene Anfragen; EINE Antwort von Google beantwortet alle
function googleToken(scope) {
  try {
    const t = localStorage.getItem('g_token');
    if (!t || Date.now() >= Number(localStorage.getItem('g_expiry') || 0)) return null;
    return (localStorage.getItem('g_scopes') || RUN_SCOPE).split(' ').includes(scope) ? t : null;
  } catch { return null; }
}
function _googleSpeichern(resp) {
  const bis = Date.now() + (Number(resp.expires_in || 3600) - 60) * 1000;
  try {
    localStorage.setItem('g_token', resp.access_token);
    localStorage.setItem('g_expiry', String(bis));
    localStorage.setItem('g_scopes', resp.scope || GOOGLE_SCOPES);
  } catch {}
  _healthNachricht({ fittrack: 'token', token: resp.access_token, gueltigBis: bis });
  if (googleToken(DRIVE_SCOPE)) {
    // War die Sicherung nur wegen der Anmeldung stehen geblieben, holt sie das jetzt nach.
    const nachholen = driveReauthNeeded() && driveIsEnabled();
    driveSetReauthNeeded(false);
    if (nachholen) driveTriggerSync('Anmeldung erneuert');
  }
}
function googleVergessen() {
  try { ['g_token', 'g_expiry', 'g_scopes'].forEach(k => localStorage.removeItem(k)); } catch {}
  _healthNachricht({ fittrack: 'token', token: null });
  renderGoogleKonto();
}
// WICHTIG: Jede Anfrage MUSS enden. Google ruft in manchen Situationen (blockiertes Fenster,
// abgelaufene Sitzung, installierte PWA) weder callback noch error_callback auf — deshalb die
// Zeitgrenze je Anfrage. Ein Tipp (`interactive`) startet immer eine neue Anfrage, auch wenn eine
// stille noch hängt; stille Anfragen schliessen sich einer laufenden an.
async function googleAnmelden({ interactive = true } = {}) {
  await driveEnsureGisReady();
  return new Promise((resolve, reject) => {
    const laeuft = _googleWarter.length > 0;
    const w = { resolve, reject };
    w.timer = setTimeout(() => {
      _googleWarter = _googleWarter.filter(x => x !== w);
      reject(new Error(interactive ? 'Zeitüberschreitung bei der Google-Anmeldung' : 'Google-Anmeldung abgelaufen — bitte in den Einstellungen neu anmelden'));
    }, DRIVE_TOKEN_TIMEOUT_MS);
    _googleWarter.push(w);
    if (laeuft && !interactive) return;
    try { _googleClient.requestAccessToken({ prompt: '' }); }   // '' = Google fragt nur beim ersten Mal nach der Zustimmung (v637)
    catch (err) { _googleFertig('reject', err); }
  });
}
function _googleFertig(art, wert) {
  const alle = _googleWarter; _googleWarter = [];
  alle.forEach(w => { clearTimeout(w.timer); w[art](wert); });
  renderGoogleKonto(); renderDriveStatus();
}
// Gültigen Zugang für EIN Recht liefern, wenn nötig nach einer Anmeldung.
async function googleHolen(scope, opts) {
  const da = googleToken(scope);
  if (da) return da;
  await googleAnmelden(opts);
  const neu = googleToken(scope);
  if (!neu) throw new Error(scope === DRIVE_SCOPE
    ? 'Google hat den Zugriff auf die Sicherung nicht erlaubt — bitte neu anmelden und beide Häkchen setzen'
    : 'Google hat den Zugriff auf die Tabellen nicht erlaubt — bitte neu anmelden und beide Häkchen setzen');
  return neu;
}
async function googleKnopf() {
  try { await googleAnmelden(); showToast('Mit Google angemeldet'); }
  catch (err) { showToast(String(err.message || err)); }
}
function renderGoogleKonto() {
  const el = document.getElementById('google-card');
  if (!el) return;
  const an = !!(googleToken(RUN_SCOPE) || googleToken(DRIVE_SCOPE));
  const min = Math.max(1, Math.ceil((Number(localStorage.getItem('g_expiry')) - Date.now()) / 60000));
  el.innerHTML = `<span class="mehr-row-text">
      <span class="mehr-row-label"><i class="konto-punkt${an ? ' an' : ''}"></i>${an ? 'Angemeldet' : 'Nicht angemeldet'}</span>
      <span class="mehr-row-sub">${an ? `Google, noch ${min} min` : 'Google, gilt jeweils eine Stunde'}</span>
    </span>
    ${an ? '<button class="mehr-textknopf leise" onclick="driveDisconnect()">Trennen</button>'
         : '<button class="mehr-textknopf" onclick="googleKnopf()">Anmelden</button>'}`;
}

// ═══════════════════════════════════════════════
// GOOGLE DRIVE SYNC
// ═══════════════════════════════════════════════
// Speichert eine zentrale Backup-Datei `fittrack-backup.json` im Google-Drive-Hauptordner.
// Sync wird automatisch nach jeder lokalen Änderung (debounced 2s) sowie beim App-Start ausgelöst.
// Bei Konflikten (Cloud UND lokal verändert seit letztem Sync) erscheint ein Auswahl-Dialog.

const DRIVE_CLIENT_ID = '153846550864-8pb6bdh4tgg74kqndo5aim9hod3h0vpn.apps.googleusercontent.com';
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const GOOGLE_SCOPES = DRIVE_SCOPE + ' ' + RUN_SCOPE;
const DRIVE_FILE_NAME = 'fittrack-backup.json';
const DRIVE_DEBOUNCE_MS = 2000;
const DRIVE_LOG_MAX = 50;

// In-memory state
let driveSyncTimer = null;         // debounce timer for auto-sync
let driveSyncInFlight = false;     // prevents parallel syncs
let driveSyncStartedAt = 0;        // Startzeit des laufenden Syncs (Hänger-Erkennung)
const DRIVE_SYNC_STUCK_MS = 120000;
let driveConflictData = null;      // staging for unresolved conflict {local, cloud}

// ─── Persistente Helper-Keys ─────────────────────────
// Merkt, dass die stille Verlängerung fehlgeschlagen ist. Ohne diesen Zustand drehte die
// Anzeige weiter, ohne je zu sagen, dass eine neue Anmeldung nötig ist.
function driveReauthNeeded() { return localStorage.getItem('ft_drive_reauth') === '1'; }
function driveSetReauthNeeded(v) {
  if (v) localStorage.setItem('ft_drive_reauth', '1');
  else localStorage.removeItem('ft_drive_reauth');
}
function driveIsEnabled() { return localStorage.getItem('ft_drive_enabled') === '1'; }
function driveSetEnabled(v) { localStorage.setItem('ft_drive_enabled', v ? '1' : '0'); }
function driveGetFileId() { return localStorage.getItem('ft_drive_file_id') || null; }
function driveSetFileId(id) {
  if (id) localStorage.setItem('ft_drive_file_id', id);
  else localStorage.removeItem('ft_drive_file_id');
}
function driveGetLastPushed() { return parseInt(localStorage.getItem('ft_drive_last_pushed') || '0', 10); }
function driveSetLastPushed(ts) { localStorage.setItem('ft_drive_last_pushed', String(ts)); }
function driveGetLastCloudEtag() { return localStorage.getItem('ft_drive_last_cloud_etag') || null; }
function driveSetLastCloudEtag(et) {
  if (et) localStorage.setItem('ft_drive_last_cloud_etag', et);
  else localStorage.removeItem('ft_drive_last_cloud_etag');
}
function driveGetLastLocalChange() { return parseInt(localStorage.getItem('ft_drive_last_local_change') || '0', 10); }

// ─── Log ─────────────────────────────────────────────
function driveLog(level, msg) {
  let log = [];
  try { log = JSON.parse(localStorage.getItem('ft_drive_log') || '[]'); } catch {}
  log.unshift({ t: Date.now(), level, msg });
  if (log.length > DRIVE_LOG_MAX) log = log.slice(0, DRIVE_LOG_MAX);
  try { localStorage.setItem('ft_drive_log', JSON.stringify(log)); } catch {}
  renderDriveLog();
}
function clearDriveLog() {
  localStorage.removeItem('ft_drive_log');
  renderDriveLog();
}

// ─── markLocalChange (hook aus DB.save*) ──────────────
// Markiert den Änderungs-Zeitpunkt für die Konflikt-Erkennung UND stößt die Sicherung an.
// Früher lief die Sicherung nur am Ende einer Einheit — wer eine Weile nur Pläne pflegte,
// sicherte nie. Der Trigger ist entprellt (DRIVE_DEBOUNCE_MS), es entsteht also ein Upload
// pro Bearbeitungsphase, nicht pro Tastendruck.
function markLocalChange() {
  localStorage.setItem('ft_drive_last_local_change', String(Date.now()));
  if (driveIsEnabled()) driveTriggerSync('Änderung');
}

// ─── Debounced trigger ───────────────────────────────
function driveTriggerSync(reason) {
  if (driveSyncTimer) clearTimeout(driveSyncTimer);
  driveSyncTimer = setTimeout(() => {
    driveSyncTimer = null;
    driveSync(reason).catch(err => driveLog('error', `Sync-Fehler: ${err.message || err}`));
  }, DRIVE_DEBOUNCE_MS);
}

// ─── GIS Initialisierung ─────────────────────────────
function driveEnsureGisReady() {
  return new Promise((resolve, reject) => {
    if (_googleClient) return resolve();
    if (typeof google === 'undefined' || !google.accounts || !google.accounts.oauth2) {
      // GIS-Script noch nicht geladen → warten (max 5s)
      let attempts = 0;
      const iv = setInterval(() => {
        attempts++;
        if (typeof google !== 'undefined' && google.accounts && google.accounts.oauth2) {
          clearInterval(iv);
          _initTokenClient();
          resolve();
        } else if (attempts > 50) {
          clearInterval(iv);
          reject(new Error('Google Identity Services konnte nicht geladen werden (Netzwerkproblem oder CSP?)'));
        }
      }, 100);
    } else {
      _initTokenClient();
      resolve();
    }
  });
}
function _initTokenClient() {
  if (_googleClient) return;
  _googleClient = google.accounts.oauth2.initTokenClient({
    client_id: DRIVE_CLIENT_ID,
    scope: GOOGLE_SCOPES,
    callback: (resp) => {
      if (resp.error) return _googleFertig('reject', new Error(`Zugriff verweigert (${resp.error})`));
      _googleSpeichern(resp);
      _googleFertig('resolve');
    },
    error_callback: (e) => {
      const t = (e && (e.type || e.message)) || 'unbekannt';
      _googleFertig('reject', new Error(t === 'popup_closed' ? 'Anmeldung abgebrochen' : `Google-Anmeldung nicht möglich (${t})`));
    },
  });
}

const DRIVE_TOKEN_TIMEOUT_MS = 45000;

// Gültiger Zugang für Drive (still verlängern, wenn möglich)
async function driveGetValidToken() {
  try {
    return await googleHolen(DRIVE_SCOPE, { interactive: false });
  } catch (err) {
    // Stille Verlängerung gescheitert: Zustand merken, damit die Oberfläche zur neuen
    // Anmeldung auffordert, statt weiter „synchronisiert…" anzuzeigen.
    driveSetReauthNeeded(true);
    renderDriveStatus();
    throw err;
  }
}

// ─── Drive-API Wrapper ───────────────────────────────
// Mit Timeout (30s default, 60s für Uploads) via AbortController.
// Verhindert, dass hängende fetch()-Calls den Sync-State dauerhaft blockieren.
async function driveApi(path, opts = {}) {
  const token = await driveGetValidToken();
  const url = path.startsWith('http') ? path : `https://www.googleapis.com/drive/v3/${path}`;
  const headers = Object.assign({ Authorization: `Bearer ${token}` }, opts.headers || {});
  const timeoutMs = opts.timeout || (opts.method === 'PATCH' || opts.method === 'POST' ? 60000 : 30000);

  const doFetch = async (authHeader) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const fetchOpts = Object.assign({}, opts, {
        headers: Object.assign({}, headers, authHeader ? { Authorization: authHeader } : {}),
        signal: ctrl.signal,
      });
      return await fetch(url, fetchOpts);
    } catch (err) {
      if (err.name === 'AbortError') throw new Error(`Drive-Request Timeout nach ${timeoutMs/1000}s`);
      throw err;
    } finally {
      clearTimeout(timer);
    }
  };

  let resp = await doFetch();
  if (resp.status === 401) {
    // Token abgelaufen → einmal neu holen und wiederholen
    googleVergessen();
    const token2 = await driveGetValidToken();
    resp = await doFetch(`Bearer ${token2}`);
  }
  if (!resp.ok) throw new Error(`Drive ${resp.status}: ${await resp.text().catch(()=>resp.statusText)}`);
  return resp;
}

// Sucht die FitTrack-Backup-Datei im Drive
async function driveFindFile() {
  const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
  const resp = await driveApi(`files?q=${q}&fields=files(id,name,modifiedTime)&spaces=drive&pageSize=10`);
  const data = await resp.json();
  return (data.files && data.files[0]) || null;
}

// Datei-Inhalt + Metadaten laden
async function driveDownloadFile(id) {
  const meta = await driveApi(`files/${id}?fields=id,name,modifiedTime,size`).then(r => r.json());
  const content = await driveApi(`files/${id}?alt=media`).then(r => r.text());
  let parsed;
  try { parsed = JSON.parse(content); } catch { throw new Error('Cloud-Datei ist kein gültiges JSON'); }
  return { meta, data: parsed };
}

// Datei hochladen (PATCH oder neue Datei)
async function driveUploadFile(id, payload) {
  const body = JSON.stringify(payload);
  const metadata = { name: DRIVE_FILE_NAME, mimeType: 'application/json' };
  const boundary = '-------ft' + Math.random().toString(36).slice(2);
  const delim = `\r\n--${boundary}\r\n`;
  const closeDelim = `\r\n--${boundary}--`;
  const multipart =
    delim + 'Content-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(metadata) +
    delim + 'Content-Type: application/json\r\n\r\n' + body +
    closeDelim;
  const url = id
    ? `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=multipart&fields=id,modifiedTime`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;
  const resp = await driveApi(url, {
    method: id ? 'PATCH' : 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  return await resp.json();
}

// ─── Daten-Bundle (lokal → Cloud) ────────────────────
function collectLocalData() {
  return {
    version: 4,
    exportedAt: new Date().toISOString(),
    lastLocalChange: driveGetLastLocalChange(),
    exercises: DB.getExercises(),
    plans: DB.getPlans(),
    workouts: DB.getWorkouts(),
    trainingDays: DB.getTrainingDays(),   // v4: planunabhängige Gymtage-Bibliothek
    manualDays: DB.getManualDays(),       // v4: nachgetragene Tage ohne Aufzeichnung
    races: DB.getRaces(),                 // v4: eigenstaendige Wettkampftage ohne Laufplan
    runPlans: DB.getRunPlans(),           // v4: Laufplaene (die Laeufe selbst stehen in der Tabelle)
    runFavs: DB.getRunFavs(),             // v535: favorisierte Laeufe (nur die Tage)
    koerpergewicht: koerpergewicht() || null,   // v537
  };
}

// Validierung + Anwendung von Cloud-Daten. Akzeptiert sowohl neues Multi-Plan-Format (v2)
// als auch altes Single-Plan-Format (v1) — letzteres wird beim Anwenden in v2 migriert.
function driveApplyCloudData(data) {
  if (!data || typeof data !== 'object') throw new Error('Cloud-Daten leer');
  if (!Array.isArray(data.exercises)) throw new Error('Cloud-Daten: exercises fehlt/ungültig');
  if (!Array.isArray(data.workouts)) throw new Error('Cloud-Daten: workouts fehlt/ungültig');

  let plansArray;
  if (Array.isArray(data.plans)) {
    plansArray = data.plans;
  } else if (Array.isArray(data.plan)) {
    // Legacy v1: einzelner Plan/Program/Weekplan → in einen Plan migrieren
    const prog = data.program || {};
    const wp = Array.isArray(data.weekplan) ? data.weekplan : JSON.parse(JSON.stringify(DEFAULT_WEEKPLAN));
    const startDate = prog.startDate || Date.now();
    const weeksTotal = prog.weeksTotal || 12;
    plansArray = [{
      id: 'plan_' + Date.now(),
      name: prog.name || 'Mein Gymplan',
      weeksTotal, startDate,
      endDate: prog.endDate || (startDate + weeksTotal * WOCHE_MS),
      trainingDays: data.plan,
      weekPlan: wp,
      archived: false,
      createdAt: Date.now(),
    }];
  } else {
    throw new Error('Cloud-Daten: weder plans noch plan vorhanden');
  }

  // Apply
  localStorage.setItem('ft_exercises', JSON.stringify(data.exercises));
  localStorage.setItem('ft_plans', JSON.stringify(plansArray));
  localStorage.setItem('ft_workouts', JSON.stringify(data.workouts));
  // v4: Trainingstage-Bibliothek nur überschreiben, wenn in der Cloud vorhanden
  // (ältere Backups ohne dieses Feld lassen die lokale Bibliothek unangetastet).
  if (Array.isArray(data.trainingDays)) localStorage.setItem('ft_trainingdays', JSON.stringify(data.trainingDays));
  if (Array.isArray(data.manualDays)) localStorage.setItem('ft_manual_days', JSON.stringify(data.manualDays));
  if (Array.isArray(data.races)) localStorage.setItem('ft_races', JSON.stringify(data.races));
  if (Array.isArray(data.runPlans)) localStorage.setItem('ft_runplans', JSON.stringify(data.runPlans));
  if (Array.isArray(data.runFavs)) localStorage.setItem('ft_run_favs', JSON.stringify(data.runFavs));
  // Koerpergewicht: `null` heisst „entfernt" (v558) — vorher blieb ein lokal gesetzter Wert stehen.
  // Fehlt das Feld ganz (Sicherung vor v537), bleibt der lokale Wert unangetastet.
  if (data.koerpergewicht > 0) localStorage.setItem('ft_koerpergewicht', String(data.koerpergewicht));
  else if (data.koerpergewicht === null) localStorage.removeItem('ft_koerpergewicht');
  // Legacy-Keys bei v1-Migration sauber halten (sonst würde migrateToMultiPlan beim nächsten App-Start nochmal greifen)
  if (Array.isArray(data.plan)) {
    localStorage.removeItem('ft_program');
    localStorage.removeItem('ft_plan2');
    localStorage.removeItem('ft_weekplan');
  }
  // Lokale Änderungs-Marke zurücksetzen
  localStorage.setItem('ft_drive_last_local_change', '0');
  // Tag-Modell v2: frisch gezogene Cloud-Pläne ggf. noch in alter (eingebetteter) Form →
  // erzwungen ins Referenz-Modell überführen (idempotent).
  migrateDayModelV2(true);
  migrateTagKopienJePlan(true);
  migrateVerwaisteKopien(true);
  migrateZonenEntfernen(true);
}

// ─── Haupt-Sync-Funktion ─────────────────────────────
async function driveSync(reason = 'manuell') {
  // Sicherheitsnetz: Ein Sync, der länger als DRIVE_SYNC_STUCK_MS „läuft", gilt als hängen
  // geblieben und blockiert nicht länger alle weiteren Versuche. Ohne das half nur noch
  // ein App-Neustart.
  if (driveSyncInFlight) {
    const runningFor = Date.now() - driveSyncStartedAt;
    if (runningFor < DRIVE_SYNC_STUCK_MS) {
      driveLog('info', `Sync übersprungen (läuft bereits, Grund: ${reason})`);
      return;
    }
    driveLog('warn', `Vorheriger Sync hängt seit ${Math.round(runningFor/1000)}s — wird verworfen`);
  }
  if (!driveIsEnabled()) { driveLog('info', 'Sync übersprungen — nicht verbunden'); return; }
  driveSyncInFlight = true;
  const gestartet = driveSyncStartedAt = Date.now();
  let fehler = false;
  driveSetSyncIndicator(true);
  if (_driveTipp) { _knopfErgebnis('drive-sync-btn'); _fortSchritt('drive', 1); }
  try {
    driveLog('info', `Sync gestartet (${reason})`);

    // 1) Cloud-Datei suchen
    let fileId = driveGetFileId();
    let cloudMeta = null;
    if (fileId) {
      try {
        const r = await driveApi(`files/${fileId}?fields=id,name,modifiedTime`);
        cloudMeta = await r.json();
      } catch (err) {
        driveLog('warn', `Gespeicherte Datei-ID nicht gefunden — Suche per Name…`);
        fileId = null;
      }
    }
    if (!fileId) {
      const found = await driveFindFile();
      if (found) { fileId = found.id; cloudMeta = found; driveSetFileId(fileId); driveLog('info', `Cloud-Datei gefunden (ID: ${fileId.slice(0,8)}…)`); }
    }

    // 2) Erstauf: noch keine Cloud-Datei → neu anlegen
    if (_driveTipp) _fortSchritt('drive', 2);
    if (!fileId) {
      driveLog('info', 'Keine Cloud-Datei vorhanden — erstelle neu');
      const stand = Date.now();   // VOR dem Hochladen: was waehrenddessen geaendert wird, gilt weiter als offen
      const uploaded = await driveUploadFile(null, collectLocalData());
      driveSetFileId(uploaded.id);
      driveSetLastCloudEtag(uploaded.modifiedTime);
      driveSetLastPushed(stand);
      driveLog('ok', 'Erste Cloud-Datei erstellt ✓');
      renderDriveStatus();
      return;
    }

    // 3) Conflict-Detection
    const localChanged = driveGetLastLocalChange() > driveGetLastPushed();
    const lastEtag = driveGetLastCloudEtag();
    const cloudChanged = !lastEtag || cloudMeta.modifiedTime !== lastEtag;

    driveLog('info', `Diff: local=${localChanged ? 'JA' : 'nein'} cloud=${cloudChanged ? 'JA' : 'nein'}`);

    if (!localChanged && !cloudChanged) {
      driveLog('info', 'Keine Änderungen — nichts zu tun');
      return;
    }
    if (localChanged && !cloudChanged) {
      // Push
      const stand = Date.now();
      const uploaded = await driveUploadFile(fileId, collectLocalData());
      driveSetLastCloudEtag(uploaded.modifiedTime);
      driveSetLastPushed(stand);
      driveLog('ok', `Hochgeladen → Cloud aktualisiert ✓`);
      renderDriveStatus();
      return;
    }
    if (!localChanged && cloudChanged) {
      // Pull
      const { data } = await driveDownloadFile(fileId);
      if (driveGetLastLocalChange() > driveGetLastPushed()) {
        // Waehrend des Ladens wurde hier etwas geaendert — nicht ueberschreiben; der Folge-Sync fragt nach.
        driveLog('warn', 'Lokale Änderung während des Ladens — Cloud-Stand nicht übernommen');
        return;
      }
      driveApplyCloudData(data);
      driveSetLastCloudEtag(cloudMeta.modifiedTime);
      driveSetLastPushed(Date.now());
      driveLog('ok', `Aus Cloud geladen ✓ (${(data.workouts || []).length} Gym Sessions)`);
      // UI neu rendern
      try { showScreen(currentScreen || 'overview'); } catch {}
      renderDriveStatus();
      return;
    }
    // Konflikt
    driveLog('warn', 'Konflikt: beide Seiten geändert — Auswahl erforderlich');
    const { data: cloudData } = await driveDownloadFile(fileId);
    driveConflictData = {
      local: collectLocalData(),
      cloud: cloudData,
      cloudMeta,
    };
    driveShowConflictDialog();
  } catch (err) {
    fehler = true;
    driveLog('error', err.message || String(err));
  } finally {
    // Wurde dieser Sync als haengend verworfen, gehoert der Zustand schon dem naechsten.
    if (driveSyncStartedAt === gestartet) {
      driveSyncInFlight = false;
      driveSetSyncIndicator(false);
    }
    // Folge-Sync NUR, wenn WAEHREND des Syncs etwas geaendert wurde — bzw. nach einer Minute, wenn er
    // an der Verbindung scheiterte. Vorher genuegte „noch nicht gesichert": Ohne Netz, mit abgelaufener
    // Anmeldung oder bei offenem Konflikt lief der Sync dann alle 2 Sekunden erneut an.
    const offen = driveIsEnabled() && driveGetLastLocalChange() > driveGetLastPushed();
    const waehrend = driveGetLastLocalChange() >= gestartet;
    // Offener Konflikt oder gleich folgender Folge-Sync: noch kein Ergebnis, der Knopf bleibt neutral.
    if (!driveSyncInFlight) {
      if (!_driveTipp) { if (fehler) _knopfErgebnis('drive-sync-btn'); }   // altes Gruen gilt dann nicht mehr
      else if (fehler || !(driveConflictData || (offen && waehrend))) _driveErgebnis(!fehler);
      else _fortEnde('drive', false);
    }
    if (offen && (waehrend || fehler) && !driveReauthNeeded()) {
      if (driveSyncTimer) clearTimeout(driveSyncTimer);
      driveSyncTimer = setTimeout(() => {
        driveSyncTimer = null;
        driveSync(fehler ? 'neuer Versuch nach Fehler' : 'Folge-Sync nach Änderung während laufendem Sync').catch(() => {});
      }, fehler ? 60000 : DRIVE_DEBOUNCE_MS);
    }
  }
}

// ─── Conflict-Dialog ─────────────────────────────────
function driveShowConflictDialog() {
  if (!driveConflictData) return;
  const { local, cloud, cloudMeta } = driveConflictData;
  const localMeta = `${(local.workouts || []).length} Gym Sessions<br>Stand: ${new Date(driveGetLastLocalChange()).toLocaleString('de-DE')}`;
  const cloudMetaStr = `${(cloud.workouts || []).length} Gym Sessions<br>Stand: ${new Date(cloudMeta.modifiedTime).toLocaleString('de-DE')}`;
  document.getElementById('conflict-local-meta').innerHTML = localMeta;
  document.getElementById('conflict-cloud-meta').innerHTML = cloudMetaStr;
  openModal('modal-drive-conflict');
}
// Der angetippte Abruf ist fertig: Farbe setzen, Fuellung beenden.
function _driveErgebnis(ok) {
  if (!_driveTipp) return;
  _driveTipp = false;
  _knopfErgebnis('drive-sync-btn', ok ? 'ok' : 'fehler');
  _fortEnde('drive', ok);
}
async function driveResolveConflict(choice) {
  closeModal('modal-drive-conflict');
  if (!driveConflictData) return;
  if (choice === 'cancel') {
    driveLog('info', 'Konflikt-Auflösung verschoben');
    _driveErgebnis(false);   // es wurde nichts gesichert
    driveConflictData = null;
    return;
  }
  const fileId = driveGetFileId();
  if (_driveTipp) _fortSchritt('drive', 2);
  try {
    if (choice === 'local') {
      const stand = Date.now();
      const uploaded = await driveUploadFile(fileId, collectLocalData());
      driveSetLastCloudEtag(uploaded.modifiedTime);
      driveSetLastPushed(stand);
      driveLog('ok', 'Konflikt: lokale Version hochgeladen ✓');
    } else if (choice === 'cloud') {
      driveApplyCloudData(driveConflictData.cloud);
      driveSetLastCloudEtag(driveConflictData.cloudMeta.modifiedTime);
      driveSetLastPushed(Date.now());
      driveLog('ok', 'Konflikt: Cloud-Version übernommen ✓');
      try { showScreen(currentScreen || 'overview'); } catch {}
    }
    renderDriveStatus();
    _driveErgebnis(true);
  } catch (err) {
    _driveErgebnis(false);
    driveLog('error', `Konflikt-Auflösung fehlgeschlagen: ${err.message || err}`);
  }
  driveConflictData = null;
}

// ─── Public UI-Actions ───────────────────────────────
async function driveConnect() {
  try {
    driveLog('info', 'Verbindungsaufbau gestartet…');
    await googleHolen(DRIVE_SCOPE);
    driveSetEnabled(true);
    driveLog('ok', 'Sicherung eingeschaltet ✓');
    renderDriveStatus(); renderGoogleKonto();
    await driveSync('Erstverbindung');
  } catch (err) {
    driveLog('error', `Verbindung fehlgeschlagen: ${err.message || err}`);
    showToast('Verbindung fehlgeschlagen');
  }
}
function driveDisconnect() {
  confirmAction('Verbindung trennen?',
    'Du wirst bei Google abgemeldet und die Sicherung schaltet sich aus. Deine Daten bleiben auf dem Gerät und in Google Drive erhalten.',
    () => {
      driveSetEnabled(false);
      driveSetReauthNeeded(false);
      googleVergessen();
      driveSetFileId(null);
      driveSetLastCloudEtag(null);
      localStorage.removeItem('ft_drive_last_pushed');
      driveLog('info', 'Verbindung getrennt');
      renderDriveStatus();
      showToast('Verbindung getrennt');
    }
  );
}
async function driveManualSync() {
  if (_fort.drive) return;
  _driveTipp = true;
  _knopfErgebnis('drive-sync-btn');
  _fortSchritt('drive', 0);
  // Direkt beim Tipp anmelden — später, mitten im Sync, blockiert iOS das Google-Fenster.
  try { await googleHolen(DRIVE_SCOPE); }
  catch (err) { _driveErgebnis(false); driveLog('error', err.message || String(err)); showToast(String(err.message || err)); return; }
  _driveTipp = true;   // ein nebenher laufender Sync kann inzwischen fertig geworden sein
  await driveSync('manuell');
}
// ─── UI Rendering ────────────────────────────────────
function renderDriveStatus() {
  const info = document.getElementById('drive-info');
  if (!info) return;
  const an = driveIsEnabled(), last = driveGetLastPushed();
  const sub = document.getElementById('drive-status-sub');
  info.disabled = !an;
  document.getElementById('drive-sync-btn').hidden = !an;
  document.getElementById('drive-an-btn').hidden = an;
  // Ohne den Hinweis auf die abgelaufene Anmeldung sähe man nur einen alten Zeitstempel und wüsste
  // nicht, dass die Sicherung seitdem nicht mehr läuft.
  const abgelaufen = an && driveReauthNeeded();
  sub.classList.toggle('fehler', abgelaufen);
  // Aufbau wie bei den Laufdaten (v662). „Gymdaten" ist nur der Name der Zeile: gesichert wird alles.
  const n = DB.getWorkouts().length;
  sub.textContent = `${n} ${n === 1 ? 'Gym Session' : 'Gym Sessions'} · `
    + (!an ? 'Sicherung aus' : last ? `gesichert ${_standText(last)}` : 'noch nie gesichert')
    + (abgelaufen ? ' · Anmeldung abgelaufen' : '');
  if (!an) _mehrFachZu(info);
  renderDriveDebug();
  renderDriveLog();
}
function driveSetSyncIndicator(active) {
  const el = document.getElementById('drive-sync-btn');
  if (el) el.classList.toggle('dreht', active);
}
function renderDriveLog() {
  const el = document.getElementById('drive-log');
  if (!el) return;
  let log = [];
  try { log = JSON.parse(localStorage.getItem('ft_drive_log') || '[]'); } catch {}
  if (!log.length) { el.innerHTML = '<div class="drive-log-empty">Keine Einträge</div>'; return; }
  el.innerHTML = log.map(e => {
    const cls = `drive-log-entry drive-log-${e.level}`;
    const time = new Date(e.t).toLocaleTimeString('de-DE');
    return `<div class="${cls}"><span class="drive-log-time">${time}</span><span class="drive-log-msg">${escapeHtml(e.msg)}</span></div>`;
  }).join('');
}
function renderDriveDebug() {
  const el = document.getElementById('drive-debug-grid');
  if (!el) return;
  const tok = googleToken(DRIVE_SCOPE);
  const tokRemaining = Math.max(0, Math.round((Number(localStorage.getItem('g_expiry') || 0) - Date.now()) / 60000));
  const rows = [
    ['Verbunden', driveIsEnabled() ? 'ja' : 'nein'],
    ['Token vorhanden', tok ? 'ja' : 'nein'],
    ['Token-Restlaufzeit', tok ? `${tokRemaining} min` : '—'],
    ['Datei-ID', driveGetFileId() ? driveGetFileId().slice(0,12)+'…' : '—'],
    ['Letzte Cloud-Modifizierung', driveGetLastCloudEtag() || '—'],
    ['Letzter erfolgreicher Push', driveGetLastPushed() ? new Date(driveGetLastPushed()).toLocaleString('de-DE') : '—'],
    ['Letzte lokale Änderung', driveGetLastLocalChange() ? new Date(driveGetLastLocalChange()).toLocaleString('de-DE') : '—'],
    ['Lokale Workouts', String(DB.getWorkouts().length)],
  ];
  el.innerHTML = rows.map(([k,v]) => `<div class="drive-debug-row"><span class="drive-debug-k">${k}</span><span class="drive-debug-v">${escapeHtml(String(v))}</span></div>`).join('');
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]); }

// ─── Init beim App-Start ─────────────────────────────
async function driveInit() {
  renderDriveStatus();
  if (!driveIsEnabled()) return;
  try {
    // Liegt noch ein gültiger Zugang (unter einer Stunde alt), fragt das Google gar nicht erst.
    await googleHolen(DRIVE_SCOPE, { interactive: false });
    driveLog('info', 'Anmeldung in Ordnung');
    await driveSync('App-Start');
  } catch (err) {
    driveLog('warn', `Anmeldung nicht möglich — bitte in den Einstellungen „Anmelden“ antippen. (${err.message || err})`);
    renderDriveStatus();
  }
}

// ═══════════════════════════════════════════════
// PWA
// ═══════════════════════════════════════════════
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(()=>{}));
  // v639: Reste der frueheren eigenstaendigen Health-App (/health-dashboard/) wegraeumen. Ihre
  // Daten (`hcc_*` im Speicher) bleiben — die Health-Welt nutzt sie weiter.
  window.addEventListener('load', async () => {
    try {
      for (const r of await navigator.serviceWorker.getRegistrations())
        if (new URL(r.scope).pathname === '/health-dashboard/') await r.unregister();
      for (const k of await caches.keys()) if (/^hcc-v\d+$/.test(k)) await caches.delete(k);
    } catch {}
  });
}

// ═══════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════
// Daten-Hygiene: verwaiste Wochenplan-Referenzen entfernen.
// Iteriert durch ALLE Pläne und reinigt jeweils deren weekPlan, falls dort eine
// Trainingstag-ID referenziert wird, die im trainingDays-Array nicht (mehr) existiert.
function cleanupOrphanWeekplan() {
  const plans = DB.getPlans();
  let dirty = false;
  for (const plan of plans) {
    const dayIds = new Set(resolvePlanDays(plan).map(d => d.id));
    for (const d of (plan.weekPlan || [])) {
      if (d.planDayId && !dayIds.has(d.planDayId)) {
        d.planDayId = null;
        dirty = true;
      }
    }
  }
  if (dirty) DB.savePlans(plans);
  return dirty;
}

// ── Tag-Modell v2-Migration ──────────────────────────────────────────────
// Einmalig (gegatet über ft_daymodel_v2_done): wandelt die alte Plan-Form (eingebettete
// plan.trainingDays = Kopien) in das Referenz-Modell um:
//  • aktive Pläne: eingebettete Tage in den globalen Store ft_trainingdays heben (oder per
//    sourceLibDayId/id auf bereits vorhandene Bibliothek-Tage referenzieren → kein Duplikat),
//    plan.dayIds setzen, weekPlan-Referenzen remappen.
//  • archivierte Pläne: Tage als eingefrorener Snapshot (plan.archivedDays) belassen — sie
//    landen NICHT in der lebendigen Bibliothek (Rückblick bleibt korrekt).
// Idempotent + force-bar (für Cloud-Pull alter Daten).
function migrateDayModelV2(force) {
  if (!force && localStorage.getItem('ft_daymodel_v2_done')) return;
  const plans = DB.getPlans();
  if (!plans.length) { localStorage.setItem('ft_daymodel_v2_done', '1'); return; }
  const lib = DB.getTrainingDays();
  const libById = {};
  lib.forEach(d => { libById[d.id] = d; });
  let libChanged = false, plansChanged = false;

  plans.forEach(plan => {
    if (!Array.isArray(plan.trainingDays)) return; // schon migriert
    const embedded = plan.trainingDays;

    if (plan.archived) {
      plan.archivedDays = embedded.map(d => JSON.parse(JSON.stringify(d)));
      plan.dayIds = [];
      delete plan.trainingDays;
      plansChanged = true;
      return;
    }

    const dayIds = [];
    const seen = new Set();
    const idMap = {}; // alte eingebettete id → referenzierte globale id
    embedded.forEach(d => {
      let targetId;
      if (d.sourceLibDayId && libById[d.sourceLibDayId]) {
        targetId = d.sourceLibDayId;
      } else if (libById[d.id]) {
        targetId = d.id;
      } else {
        const promoted = {
          id: d.id,
          name: d.name,
          color: d.color || null,
          exercises: JSON.parse(JSON.stringify(d.exercises || [])),
          notes: d.notes || '',
          archived: false,
          createdAt: d.createdAt || Date.now(),
        };
        lib.push(promoted);
        libById[promoted.id] = promoted;
        libChanged = true;
        targetId = promoted.id;
      }
      idMap[d.id] = targetId;
      if (!seen.has(targetId)) { seen.add(targetId); dayIds.push(targetId); }
    });
    plan.dayIds = dayIds;
    (plan.weekPlan || []).forEach(w => {
      if (w.planDayId && idMap[w.planDayId]) w.planDayId = idMap[w.planDayId];
    });
    delete plan.trainingDays;
    plansChanged = true;
  });

  if (libChanged) DB.saveTrainingDays(lib);
  if (plansChanged) DB.savePlans(plans);
  localStorage.setItem('ft_daymodel_v2_done', '1');
}

// ── JEDER GYMPLAN HAT EIGENE KOPIEN SEINER GYMTAGE (v460, 23.10.2026, Leonard-Wunsch) ──────────
// Vorher zeigten alle Plaene auf DIESELBEN Tage in `ft_trainingdays`: Wer „Push" fuer den
// naechsten Plan aenderte, aenderte ihn auch im laufenden — und beim Archivieren wurde dieser
// geaenderte Stand eingefroren, nicht der, mit dem trainiert wurde. Jetzt:
//   · VORLAGE = Tag ohne `planId`. Nur Vorlagen stehen auf der Seite „Gymtage".
//   · PLAN-KOPIE = Tag mit `planId` (der Plan, dem er gehoert) und `vorlageId` (woraus er
//     kopiert wurde, bei im Plan neu angelegten Tagen fehlt sie). Sie liegt im selben Store,
//     damit alles, was ueber die Id liest (Einheiten, Kalender, Satzanzahl), unveraendert bleibt.
// Ein Plan besteht genau aus den Gymtagen seines Wochenplans (`_planKopienAufraeumen`).
function _tagKopieren(quelle, planId) {
  return {
    id: 'libday_' + Date.now() + '_' + Math.floor(Math.random()*100000),
    name: quelle.name, color: quelle.color || null,
    exercises: JSON.parse(JSON.stringify(quelle.exercises || [])),
    muscles: Array.isArray(quelle.muscles) ? quelle.muscles.slice() : undefined,
    notes: quelle.notes || '', archived: false, createdAt: Date.now(),
    planId, vorlageId: quelle.planId ? (quelle.vorlageId || null) : (quelle.vorlageId || quelle.id),
  };
}
function _istVorlage(d) { return !!d && !d.planId; }

// EINMALIGE REPARATUR (v468, 23.10.2026, Leonard-Meldung mit Screenshot): Bis v467 legte das
// Zuruecksetzen eines Wochentags auf einen schon einmal entfernten Gymtag eine NEUE Kopie an; die
// alte blieb (wegen ihrer Einheiten) aussortiert gespeichert. Die Einheiten hingen damit an der
// alten Id, der Plantag an der neuen — Kalender und Wochenkarten zeigten vorgezogene und
// nachgeholte Trainings als offen. Hier: Gibt es zu einer aussortierten Kopie eine aktuelle
// desselben Gymtags (gleiche `vorlageId`, ohne Vorlage gleicher Name), wandern ihre Einheiten
// (und die laufende) auf die aktuelle, und die alte wird geloescht. Merker `ft_tagwaisen_v1`.
// ZONEN ENTFERNT (v470, 23.10.2026, Leonard-Wunsch „ueberall"): einmalig `unit.zone` aus allen
// Laufplaenen loeschen (Merker `ft_zonen_weg_v1`, nach Cloud-Abruf erzwungen).
function migrateZonenEntfernen(force) {
  if (!force && localStorage.getItem('ft_zonen_weg_v1')) return;
  const ps = DB.getRunPlans();
  let geaendert = false;
  ps.forEach(p => (p.units || []).forEach(u => { if ('zone' in u) { delete u.zone; geaendert = true; } }));
  if (geaendert) DB.saveRunPlans(ps);
  localStorage.setItem('ft_zonen_weg_v1', '1');
}

function migrateVerwaisteKopien(force) {
  if (!force && localStorage.getItem('ft_tagwaisen_v1')) return;
  const plans = DB.getPlans();
  let lib = DB.getTrainingDays();
  const ws = DB.getWorkouts();
  const aktiv = DB.getActive();
  const umzug = {};
  plans.forEach(p => {
    if (p.archived || !Array.isArray(p.dayIds)) return;
    const aktuell = lib.filter(d => d.planId === p.id && p.dayIds.includes(d.id));
    lib.filter(d => d.planId === p.id && !p.dayIds.includes(d.id)).forEach(waise => {
      const ziel = aktuell.find(c => waise.vorlageId ? c.vorlageId === waise.vorlageId
                                                    : (!c.vorlageId && c.name === waise.name));
      if (ziel) umzug[waise.id] = ziel.id;
    });
  });
  if (Object.keys(umzug).length) {
    ws.forEach(w => { if (umzug[w.planDayId]) w.planDayId = umzug[w.planDayId]; });
    DB.saveWorkouts(ws);
    if (aktiv && umzug[aktiv.planDayId]) { aktiv.planDayId = umzug[aktiv.planDayId]; DB.saveActive(aktiv); }
    lib = lib.filter(d => !umzug[d.id]);
    DB.saveTrainingDays(lib);
  }
  localStorage.setItem('ft_tagwaisen_v1', '1');
}

// Einmalig (Merker `ft_tagkopien_v1`, nach einem Cloud-Abruf erzwungen): Jeder NICHT archivierte
// Gymplan bekommt eigene Kopien; die bisherigen gemeinsamen Tage bleiben als Vorlagen stehen.
// Einheiten, die im Zeitraum des Plans liefen, wandern auf dessen Kopie — sonst stimmten
// Kalender, Wochenkarten und Vorziehen/Nachholen nicht mehr. Archivierte Plaene behalten ihren
// Schnappschuss, ihre Einheiten zeigen weiter auf die alten Ids (die als Vorlagen leben).
function migrateTagKopienJePlan(force) {
  if (!force && localStorage.getItem('ft_tagkopien_v1')) return;
  const plans = DB.getPlans();
  const lib = DB.getTrainingDays();
  const byId = {}; lib.forEach(d => { byId[d.id] = d; });
  const ws = DB.getWorkouts();
  const aktiv = DB.getActive();
  let geaendert = false, wsGeaendert = false, aktivGeaendert = false;
  const imPlan = (p, ts) => {
    if (!p.startDate || !ts) return false;
    const t = _calLokalTag(ts);
    return t >= _calLokalTag(p.startDate) && (!p.endDate || t <= _calLokalTag(p.endDate));
  };
  plans.forEach(p => {
    if (p.archived || !Array.isArray(p.dayIds)) return;
    const idMap = {};
    p.dayIds.forEach(id => {
      const d = byId[id];
      if (!d || d.planId === p.id) return;
      const k = _tagKopieren(d, p.id);
      lib.push(k); byId[k.id] = k; idMap[id] = k.id;
    });
    if (!Object.keys(idMap).length) return;
    geaendert = true;
    p.dayIds = p.dayIds.map(id => idMap[id] || id);
    (p.weekPlan || []).forEach(w => { if (w.planDayId && idMap[w.planDayId]) w.planDayId = idMap[w.planDayId]; });
    ws.forEach(w => {
      if (w.planDayId && idMap[w.planDayId] && imPlan(p, w.startTs)) { w.planDayId = idMap[w.planDayId]; wsGeaendert = true; }
    });
    if (aktiv && aktiv.planDayId && idMap[aktiv.planDayId] && imPlan(p, aktiv.startTs)) {
      aktiv.planDayId = idMap[aktiv.planDayId]; aktivGeaendert = true;
    }
  });
  if (geaendert) { DB.saveTrainingDays(lib); DB.savePlans(plans); }
  if (wsGeaendert) DB.saveWorkouts(ws);
  if (aktivGeaendert) DB.saveActive(aktiv);
  localStorage.setItem('ft_tagkopien_v1', '1');
}

// Horizontal-Snap-Scroll-Sync: Wenn der Nutzer per Wisch-Geste auf einen anderen Tab
// snappt, erkennen wir den neuen Tab via scrollLeft und triggern den Renderer / Theme.
// Programmatische Scrolls (showScreen) werden via _suppressScrollSync uebergangen.
// ─── Seitenleiste: der Seitenschalter der Tabs, unten am Bildschirm ──────────
// Der Seitenschalter sieht aus wie eh und je (`.seg-toggle` mit `.seg-btn`), steht aber
// nicht mehr im Kopf des Tabs, sondern fest unten am Bildschirm — und macht dort den
// aktiven und passiven Modus mit (08.09.2026, Leonard-Wunsch; Position und passiver
// Modus sind aus der Zeitleiste der App „Health Command Center" uebernommen).
// Sichtbar in Training, Uebungen und Plan; die Uebersicht hat keine Seiten, die
// Vollbild-Overlays auch nicht.
//
// Welche Seiten ein Tab hat, steht in EINER Tabelle — wie schon `PLANS_SEITEN` und
// `OVERLAY_SCREENS`. Wer einem Tab eine Seite gibt, traegt sie hier ein; der Schalter
// folgt von selbst.
//
// ACHTUNG: `seiten` ist eine FUNKTION, kein Array. Diese Tabelle steht weit VOR
// `PLANS_SEITEN` in der Datei; ein Array-Literal wuerde dessen Wert schon beim Laden
// lesen und liefe in die temporale Todeszone von `const` (derselbe Fehler wie einst bei
// `_datenStand` vor dem DB-Objekt). Aus demselben Grund sind auch `aktiv` und `setzen`
// Funktionen.
// ── Seitenwechsel innerhalb eines Tabs (16.09.2026, Leonard-Wunsch, „Variante C: Staffel") ──
// Gym ↔ Laufen, Uebungen ↔ Stats und die vier Plan-Seiten wechseln nicht mehr hart: Die GANZE
// Flaeche unter der Kopfzeile blendet aus, dann wird gezeichnet, dann kommen die Karten der neuen
// Seite NACHEINANDER von unten herein (je 80ms versetzt) — dieselbe Formensprache wie beim
// Wechsel in den aktiven Modus auf der Seite „Gym".
// VORGESCHICHTE: Vom selben Tag stammt „Variante B" (die ganze Flaeche blendete als EIN Stueck
// ein). Sie ist auf Leonards Wunsch durch diese Staffel ersetzt worden.
// WAS EINE KARTE IST, entscheidet `_staffelElemente`: Es laeuft vom Screen abwaerts und nimmt das
// erste Element mit eigener KLASSE als Karte. Reine Huellen ohne Klasse (`#wo-view-gym`,
// `#active-ex-list`, `#plans-list`, `#exercises-groups` …) sind keine Karten, dort geht es eine
// Ebene tiefer — sonst waere die ganze Uebungsliste EIN Schritt der Staffel.
// Karten UNTERHALB des Bildschirms bewegen sich nicht, und die Verzoegerung ist ab der sechsten
// Karte gedeckelt: Im Uebungskatalog stehen sonst zwanzig Gruppen in der Warteschlange.
// EINBLENDEN IN ZWEI BEWEGUNGEN je Karte (Leonard-Meldung 16.09.2026 „die Karten erscheinen zu
// ploetzlich"): Deckkraft und Schub haben verschiedene Dauern UND Kurven, und das geht nur
// getrennt — eine Web-Animation kennt genau EINE Kurve fuer alle ihre Eigenschaften.
// NACH OBEN SCROLLEN gehoert dazu (Leonard-Entscheidung): Der Sprung liegt im unsichtbaren
// Moment zwischen Aus- und Einblenden.
// KEINE Bewegung, wenn der Tab gerade nicht sichtbar ist (die Uebersicht ruft `setPlansView`,
// bevor sie in den Plan-Tab wischt), bei `prefers-reduced-motion` und ohne Breite.
// TOKEN: Wer waehrend der Bewegung weiterschaltet, bricht die laufende ab (`_seitenNr`); die alte
// Kette hoert auf, BEVOR sie zeichnet — gezeichnet wird nur das neueste Ziel.
const SEITEN_AUS_MS = 120;        // Abgang der alten Seite, als ein Stueck
const SEITEN_EIN_MS = 220;        // Deckkraft je Karte, gleichmaessig anlaufend
const SEITEN_SCHUB_MS = 260;      // Schub je Karte, weich ausrollend
const SEITEN_STAFFEL_MS = 80;     // Abstand von Karte zu Karte
const SEITEN_STAFFEL_MAX = 5;     // ab hier warten alle weiteren gleich lang
const SEITEN_EIN_KURVE = 'cubic-bezier(.35,0,.5,1)';
const SEITEN_SCHUB_KURVE = 'cubic-bezier(.22,.7,.3,1)';
let _seitenNr = 0;

function _seitenInhalt(screen) {
  return [...screen.children].filter(el => !el.classList.contains('ph') && el.offsetParent !== null);
}
// Die Karten der Seite, eine Ebene tiefer als die Flaeche (siehe Kommentar oben).
function _staffelElemente(screen) {
  return _staffelKarten(_seitenInhalt(screen));
}
// Dieselbe Suche ab beliebigen Wurzeln — der Ansichtswechsel (`_ansichtWechsel`) setzt beim
// Behaelter an, nicht beim ganzen Screen.
// Die Huelle der archivierten Eintraege (`.archiv-inhalt`) traegt eine Klasse, ist aber genauso
// wenig eine Karte wie die klassenlosen Huellen: Die Karten darin kommen einzeln.
function _staffelKarten(wurzeln) {
  const karten = [];
  const sammeln = (el) => {
    // Hoehe 0 = nicht zu sehen (leere Liste, ausgeblendeter Block) — so ein Element wuerde sonst
    // einen unsichtbaren Schritt in der Staffel kosten.
    if (!el.offsetHeight) return;
    const huelle = !el.getAttribute('class') || el.classList.contains('archiv-inhalt');
    if (huelle && el.children.length) { [...el.children].forEach(sammeln); return; }
    karten.push(el);
  };
  wurzeln.forEach(sammeln);
  return karten;
}

// ── Ansichtswechsel innerhalb einer Seite (18.09.2026, Leonard-Wunsch) ──────────────────
// Katalogfilter „nur aus dem aktiven Plan" (Seite „Übungen") und Liste ↔ Zeitstrahl der
// Wettkaempfe: dieselbe Staffel wie beim Seitenwechsel, aber nur fuer den BEHAELTER, dessen
// Inhalt sich aendert. Kopfzeile, Suchfeld und der Knopf selbst bleiben stehen — der Knopf
// zeigt seinen neuen Zustand sofort, der Aufrufer setzt ihn VOR dem Wechsel.
// KEIN Sprung nach oben (anders als beim Seitenwechsel): Man bleibt auf derselben Seite.
// TOKEN (`_ansichtNr`): Wer waehrend der Bewegung erneut tippt, bricht die laufende ab; die alte
// Kette hoert vor dem Zeichnen auf. Die neue blendet von der AKTUELLEN Deckkraft aus, damit der
// Behaelter nicht erst auf voll zurueckspringt.
let _ansichtNr = 0;
function _ansichtWechsel(behaelter, zeichnen) {
  const nr = ++_ansichtNr;
  if (!behaelter || _bewegungReduziert() || !behaelter.clientWidth) { zeichnen(); return; }
  const abraeumen = () => {
    behaelter.getAnimations().forEach(a => a.cancel());
    behaelter.querySelectorAll('*').forEach(el => el.getAnimations().forEach(a => a.cancel()));
  };
  const von = parseFloat(getComputedStyle(behaelter).opacity);
  abraeumen();
  _animFahren(behaelter, [{ opacity: isNaN(von) ? 1 : von }, { opacity: 0 }],
              { duration: SEITEN_AUS_MS, fill: 'forwards' })
    .then(() => {
      if (nr !== _ansichtNr) return;
      behaelter.getAnimations().forEach(a => a.cancel());
      zeichnen();
      const karten = _staffelKarten([...behaelter.children])
        .filter(el => el.getBoundingClientRect().top < window.innerHeight);
      return _kartenStaffelFahren(karten.length ? karten : [behaelter]);
    })
    .then(() => { if (nr === _ansichtNr) abraeumen(); });
}

// Karten eines Behaelters gestaffelt einblenden — der gemeinsame Teil von Seitenwechsel und
// Tagwechsel auf der Seite „Gym". Die Karten stehen schon im DOM; hier kommt nur die Bewegung
// dazu. Karten unterhalb des Bildschirms bleiben aussen vor, die Verzoegerung ist gedeckelt.
// ── Eine Listenzeile klappt beim Loeschen weg (16.09.2026, Leonard-Wunsch) ─────────────
// Vorher verschwand sie und alles darunter sprang hoch. Gefahren werden Hoehe, senkrechtes
// Polster UND die Aussenabstaende: Bei `box-sizing: border-box` kann ein Kasten nicht flacher
// werden als sein Polster, und der Abstand zur naechsten Zeile bliebe sonst als Luecke stehen.
// `overflow: hidden` schneidet den Inhalt waehrenddessen ab. Aufgeraeumt wird nicht — direkt
// danach zeichnet der Aufrufer die Liste neu.
const ZEILE_WEG_MS = 220;
function _zeileWegKlappen(el) {
  if (!el || _bewegungReduziert() || !el.offsetHeight) return Promise.resolve();
  const cs = getComputedStyle(el);
  const z = (name) => parseFloat(cs[name]) || 0;
  const voll = { height: el.offsetHeight + 'px', opacity: 1,
                 marginTop: z('marginTop') + 'px', marginBottom: z('marginBottom') + 'px',
                 paddingTop: z('paddingTop') + 'px', paddingBottom: z('paddingBottom') + 'px' };
  const leer = { height: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px',
                 paddingTop: '0px', paddingBottom: '0px' };
  el.style.overflow = 'hidden';
  return _animFahren(el, [voll, leer], { duration: ZEILE_WEG_MS, easing: 'ease', fill: 'forwards' });
}
// Gegenstueck: eine NEU dazugekommene Zeile kommt wie eine Karte von unten herein.
function _zeileEinblenden(el) {
  if (!el || _bewegungReduziert()) return Promise.resolve();
  return _kartenStaffelFahren([el]).then(() => el.getAnimations().forEach(a => a.cancel()));
}

function _kartenStaffelFahren(karten, grundVerzug) {
  const rein = [];
  karten.forEach((el, i) => {
    const verzug = (grundVerzug || 0) + Math.min(i, SEITEN_STAFFEL_MAX) * SEITEN_STAFFEL_MS;
    rein.push(_animFahren(el, [{ opacity: 0 }, { opacity: 1 }],
                          { duration: SEITEN_EIN_MS, delay: verzug, easing: SEITEN_EIN_KURVE, fill: 'backwards' }));
    rein.push(_animFahren(el, [{ transform: 'translateY(14px)' }, { transform: 'none' }],
                          { duration: SEITEN_SCHUB_MS, delay: verzug, easing: SEITEN_SCHUB_KURVE, fill: 'backwards' }));
  });
  return Promise.all(rein);
}

function _seitenWechsel(screenId, tabName, setzen) {
  const screen = document.getElementById(screenId);
  const nr = ++_seitenNr;
  if (!screen || currentScreen !== tabName || _bewegungReduziert() || screen.clientWidth <= 0) {
    setzen();
    return;
  }
  // Eine noch laufende Bewegung abraeumen — sonst faehrt sie gegen die neue.
  screen.querySelectorAll('*').forEach(el => el.getAnimations().forEach(a => a.cancel()));
  const alt = _seitenInhalt(screen);
  Promise.all(alt.map(el => _animFahren(el, [{ opacity: 1 }, { opacity: 0 }],
                                        { duration: SEITEN_AUS_MS, fill: 'forwards' })))
    .then(() => {
      if (nr !== _seitenNr) return;               // inzwischen weitergeschaltet: die neuere Kette zeichnet
      alt.forEach(el => el.getAnimations().forEach(a => a.cancel()));
      setzen();
      screen.scrollTop = 0;
      // Nur was auf dem Bildschirm steht, wird gestaffelt — der Rest ist ohnehin nicht zu sehen.
      const karten = _staffelElemente(screen).filter(el => el.getBoundingClientRect().top < window.innerHeight);
      // Ohne erkennbare Karten (leere Seite) faehrt die Flaeche selbst herein.
      const ziele = karten.length ? karten : _seitenInhalt(screen);
      return _kartenStaffelFahren(ziele);
    })
    .then(() => {
      if (nr === _seitenNr) screen.querySelectorAll('*').forEach(el => el.getAnimations().forEach(a => a.cancel()));
    });
}

// Die Übersicht hat keinen Seitenschalter: Ihr Bereichsschalter steht seit v649 (Leonard-Wunsch) wieder
// in der Titelzeile (`.welt-schalter` in index.html, `weltWechseln`).
const SEITEN_LEISTE = {
  workouts:  { seiten: () => [['gym', 'Gym'], ['laufen', 'Laufen']],
               aktiv:  () => workoutsViewMode,
               setzen: (k) => setWorkoutsView(k) },
  plans:     { seiten: () => Object.keys(PLANS_SEITEN).map(k => [k, PLANS_SEITEN[k].schalter]),
               aktiv:  () => plansViewMode,
               setzen: (k) => setPlansView(k) },
  // „Stats" im Bereich Health (v650): schaltet die Seite im Rahmen um.
  training:  { seiten: () => [['gym', 'Gym'], ['laufen', 'Laufen']],
               aktiv:  () => _statsSeite,
               setzen: (k) => setStatsSeite(k) },
};

let _slPassiv = false;   // Schalter geschrumpft?
// Laufendes Abtauchen. Die Dauer MUSS zur `animation`-Angabe von `.sl-raus` im CSS passen —
// stehen die beiden auseinander, verschwindet die Leiste entweder zu frueh (Sprung) oder
// bleibt nach der Bewegung noch einen Moment stehen.
// 300ms — am 21.09.2026 erst auf 200 („schneller"), dann auf 250 und schliesslich zurueck auf
// 300 („noch langsamer"). Seither beginnt die Bewegung beim Wisch aber schon an der
// 50-%-Schwelle und nicht mehr nach dem Einrasten und Neuzeichnen.
const SL_ANIM_MS = 300;
let _slAusTimer = null;

function seitenleisteBauen() {
  if (document.getElementById('seitenleiste')) return;
  const el = document.createElement('div');
  el.id = 'seitenleiste';
  el.hidden = true;   // bis `seitenleisteAktualisieren` weiss, in welchem Tab wir stehen
  el.innerHTML = `<div class="seg-toggle" role="group" aria-label="Seite"></div>`;
  document.body.appendChild(el);
  seitenleisteAktualisieren();
}

// Fuellt den Schalter mit den Seiten des GERADE sichtbaren Tabs. Laeuft bei jedem
// Tabwechsel (`_applyTabState`) und bei jedem Seitenwechsel (`set*View`).
// `ziel` (21.09.2026): Beim WISCH laeuft sie schon an der 50-%-Schwelle, wenn `currentScreen`
// noch der alte Tab ist (gesetzt wird er erst beim Einrasten) — der Scroll-Handler nennt den
// kommenden Tab deshalb ausdruecklich. Ohne Angabe gilt `currentScreen`.
// Ist gerade eine Vollbildseite (`OVERLAY_SCREENS`) sichtbar? Geprueft wird die SICHTBARE Seite,
// nicht `currentScreen` (v593/v594).
function _vollbildOffen() {
  return Object.values(OVERLAY_SCREENS).some(id => {
    const o = document.getElementById(id); return !!(o && o.classList.contains('active'));
  });
}
function seitenleisteAktualisieren(ziel) {
  const el = document.getElementById('seitenleiste');
  if (!el) return;
  const tabName = ziel || currentScreen;
  // v593 (Leonard-Meldung): Solange eine Vollbildseite offen ist, gibt es KEINEN Seitenschalter.
  // Beim Drehen des Geraets aendert sich die Breite von `#tab-container`; dessen Scroll-Ereignis
  // meldet dann den Tab DARUNTER (z. B. „plans") und rief hierher — der Schalter erschien
  // ueber der Plan-Detailansicht. Geprueft wird die SICHTBARE Seite, nicht `currentScreen`.
  const tab = _vollbildOffen() ? null : SEITEN_LEISTE[tabName];

  // AUF- UND ABTAUCHEN am unteren Bildschirmrand (Leonard-Wunsch 08.09.2026). Nur beim
  // UEBERGANG zwischen „Tab ohne Leiste" und „Tab mit Leiste" — zwischen zwei Tabs MIT
  // Leiste bleibt sie stehen, dort waere die Bewegung nur Unruhe.
  // Die Animationsklasse muss vor dem Setzen entfernt und nach einem erzwungenen Reflow
  // neu vergeben werden, sonst startet die Animation beim zweiten Mal nicht erneut.
  const tauchtAuf = !!tab && el.hidden;
  if (tab) {
    // Ein noch laufendes Abtauchen abbrechen: Wer schnell zurueckwischt, soll die Leiste
    // sofort wiederhaben und nicht auf das Ende der alten Bewegung warten.
    if (_slAusTimer) { clearTimeout(_slAusTimer); _slAusTimer = null; }
    el.classList.remove('sl-raus');
    el.hidden = false;
    if (tauchtAuf) {
      el.classList.remove('sl-rein');
      void el.offsetWidth;
      el.classList.add('sl-rein');
    }
  } else if (!el.hidden && !_slAusTimer) {
    // Abtauchen: `hidden` erst NACH der Bewegung setzen, sonst waere die Leiste sofort weg.
    // Kein `animationend`, sondern eine Zeitgrenze — bei `prefers-reduced-motion` laeuft gar
    // keine Animation, das Ereignis kaeme nie und die Leiste bliebe fuer immer stehen.
    el.classList.remove('sl-rein');
    void el.offsetWidth;
    el.classList.add('sl-raus');
    _slAusTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove('sl-raus');
      _slAusTimer = null;
      // Erst jetzt darf die Laufanzeige-Pille nachruecken — waehrend die Leiste noch
      // abtaucht, wuerde sie sonst durch sie hindurchfallen.
      document.documentElement.classList.remove('sl-an');
    }, SL_ANIM_MS);
  }

  // `--sl-off` (Ausweichhoehe von Laufanzeige-Pille und Toast) haengt an dieser Klasse
  // und NICHT am Theme: Die Vollbild-Overlays tragen das Theme ihres Tabs, haben aber
  // keine Leiste — die Pille schwebte dort sonst grundlos zu hoch.
  // Beim Abtauchen bleibt sie stehen, bis die Bewegung durch ist (siehe oben).
  if (tab) document.documentElement.classList.add('sl-an');
  if (!tab) return;
  el.classList.toggle('ueber-zl', tabName === 'training');   // über der Zeitleiste

  const seiten = tab.seiten();
  const jetzt  = tab.aktiv();
  const box = el.querySelector('.seg-toggle');
  if (!box) return;
  // Vier Knoepfe brauchen die engere Schrift — genau wie frueher im Kopf. Zwei Knoepfe
  // brauchen umgekehrt die Breite nicht und stehen 30 % schmaler mittig (`.seg-zwei`).
  // KENNUNG des Inhalts: Beim Wisch hat die 50-%-Schwelle den Schalter schon umgestellt, und das
  // Einrasten ruft diese Funktion ueber `_applyTabState` NOCHMAL mit demselben Stand. Ein zweites
  // Fuellen braeche die laufende Einblendung der neuen Beschriftungen ab (sie stuenden
  // schlagartig da) — bei gleicher Kennung bleibt der Schalter deshalb, wie er ist.
  const kennung = tabName + '|' + seiten.map(([k, t]) => k + ':' + t).join(',') + '|' + jetzt;
  const fuellen = () => {
    box.dataset.kennung = kennung;
    box.classList.toggle('seg-vier', seiten.length >= 4);
    box.classList.toggle('seg-zwei', seiten.length === 2);
    // Eine noch ausblendende alte Beschriftung (`.sl-alt`, siehe `_slUeberblenden`) bleibt stehen.
    const alt = box.querySelector(':scope > .sl-alt');
    box.innerHTML = seiten.map(([k, titel]) =>
      `<button type="button" class="seg-btn${k === jetzt ? ' active' : ''}" data-seite="${k}">${escapeHtml(titel)}</button>`
    ).join('');
    if (alt) box.appendChild(alt);
  };
  // Wechsel zwischen zwei Tabs, die BEIDE eine Leiste haben: ueberblenden statt springen.
  // Nur wenn die Leiste schon stand (nicht beim Auftauchen) und der Tab ein anderer ist — ein
  // Seitenwechsel im selben Tab schaltet nur die aktive Pille um.
  const blenden = !tauchtAuf && _slTab && _slTab !== tabName;
  _slTab = tabName;
  if (blenden) _slUeberblenden(box, fuellen);
  else if (box.dataset.kennung !== kennung) fuellen();
}

// ── Wechsel der Seitenleiste zwischen zwei Tabs: UEBERBLENDEN (18.09.2026, Leonard-Wunsch) ──
// Vorher sprang der Schalter beim Wischen von „Gym | Laufen" auf „Übungen | Stats" schlagartig
// um, und zwar erst beim Einrasten. Jetzt bleibt er stehen, die alten Beschriftungen blenden aus,
// die neuen ein, und die BREITE gleitet auf die neue Knopfzahl (zweiseitig 70 % ↔ vierseitig
// volle Breite, `.seg-zwei`). Leonard hat das gegen „Ab- und Auftauchen" und „Mitschieben"
// gewaehlt.
// Ausgeloest wird es in `seitenleisteAktualisieren`, also beim EINRASTEN des Wischs (Settle von
// `initTabScrollSync` → `_applyTabState`) — die Geste selbst bleibt unangetastet (siehe „AM
// WISCHEN NICHTS AENDERN"). Derselbe Weg gilt fuer den Tipp auf die Tableiste.
// DIE ALTEN KNOEPFE wandern in eine eigene Ebene ueber dem Schalter (`.sl-alt`), in ihrer ALTEN
// Breite und mittig — so bleiben sie beim Ausblenden stehen, waehrend der Schalter um sie herum
// seine Breite aendert. Schrift und seitliches Polster werden eingefroren: Der Schalter traegt
// schon die Klassen des neuen Tabs (`.seg-vier` hat 12 statt 13px), und die alten Beschriftungen
// wuerden sonst im Ausblenden springen. `overflow: hidden` am Schalter beschneidet die breitere
// alte Ebene, wenn er schmaler wird.
// Waehrend der Bewegung haelt ein Inline-`margin: auto` den Schalter mittig — der vierseitige
// steht sonst ueber `margin: 0 14px` links an, und mit fester Breite waere er nicht mehr mittig.
// TOKEN `_slBlendeNr`: Ein zweiter Wechsel waehrend der Bewegung raeumt die alte Ebene ab und
// startet von der aktuellen Breite; nur die neueste Kette raeumt am Ende auf.
// Bei `prefers-reduced-motion` und ohne Breite (Leiste nicht sichtbar) wird nur umgeschaltet.
// Seit dem 21.09.2026 rund 30 % schneller (Leonard-Wunsch; vorher 260/160/200/60ms).
const SL_BLENDE_MS = 180;      // Breite
// Die beiden Blenden UEBERLAPPEN: Die neue beginnt, solange die alte noch zu sehen ist — sonst
// stuende der Schalter kurz leer da.
const SL_BLENDE_AUS_MS = 110;  // alte Beschriftungen
const SL_BLENDE_EIN_MS = 140;  // neue Beschriftungen, nach kurzem Vorlauf
const SL_BLENDE_VORLAUF_MS = 40;
let _slTab = null;             // Tab, dessen Seiten gerade im Schalter stehen
let _slBlendeNr = 0;
let _slBreiteAnim = null;

function _slUeberblenden(box, fuellen) {
  const nr = ++_slBlendeNr;
  if (_bewegungReduziert() || !box.animate || !box.offsetWidth) { fuellen(); return; }
  // Reste eines noch laufenden Wechsels abraeumen — die Breite startet dort, wo sie gerade steht.
  // `offsetWidth` ist die LAYOUT-Breite — der passive Modus (`scale(.7)`) rechnet nicht mit hinein.
  const vonBreite = box.offsetWidth;
  box.querySelectorAll(':scope > .sl-alt').forEach(x => x.remove());
  if (_slBreiteAnim) { _slBreiteAnim.cancel(); _slBreiteAnim = null; }
  const alteKnoepfe = [...box.querySelectorAll(':scope > .seg-btn')];
  alteKnoepfe.forEach(k => {
    k.getAnimations().forEach(a => a.cancel());
    const cs = getComputedStyle(k);
    k.style.fontSize = cs.fontSize;
    k.style.paddingLeft = cs.paddingLeft;
    k.style.paddingRight = cs.paddingRight;
  });
  const innen = box.clientWidth - (parseFloat(getComputedStyle(box).paddingLeft) || 0)
                                - (parseFloat(getComputedStyle(box).paddingRight) || 0);
  fuellen();
  const nachBreite = box.offsetWidth;
  const alt = document.createElement('div');
  alt.className = 'sl-alt';
  alt.setAttribute('aria-hidden', 'true');
  alt.style.width = innen + 'px';
  alteKnoepfe.forEach(k => alt.appendChild(k));
  box.appendChild(alt);
  box.style.overflow = 'hidden';
  box.style.marginLeft = 'auto';
  box.style.marginRight = 'auto';
  const kurve = 'cubic-bezier(.4,0,.2,1)';
  const ketten = [];
  if (Math.abs(nachBreite - vonBreite) > 0.5) {
    // `fill: 'forwards'`: Die Breite bleibt stehen, bis das Aufraeumen sie ZUSAMMEN mit dem
    // Inline-`margin: auto` wegnimmt. Endete sie vorher, stuende der vierseitige Schalter fuer
    // einen Moment ohne seine 14px-Raender da (`width: auto` + `margin: auto` = volle Breite).
    _slBreiteAnim = box.animate([{ width: vonBreite + 'px' }, { width: nachBreite + 'px' }],
                                { duration: SL_BLENDE_MS, easing: kurve, fill: 'forwards' });
    ketten.push(_slBreiteAnim.finished.catch(() => {}));
  }
  ketten.push(_animFahren(alt, [{ opacity: 1 }, { opacity: 0 }],
                          { duration: SL_BLENDE_AUS_MS, easing: kurve, fill: 'forwards' }));
  box.querySelectorAll(':scope > .seg-btn').forEach(k => ketten.push(
    _animFahren(k, [{ opacity: 0 }, { opacity: 1 }],
                { duration: SL_BLENDE_EIN_MS, delay: SL_BLENDE_VORLAUF_MS, easing: kurve, fill: 'backwards' })));
  // Notbremse: Die Zeitleiste steht, solange die Seite nicht sichtbar ist — `finished` kaeme dann nie.
  Promise.race([Promise.all(ketten), new Promise(r => setTimeout(r, SL_BLENDE_MS + 400))]).then(() => {
    if (nr !== _slBlendeNr) return;
    alt.remove();
    if (_slBreiteAnim) { _slBreiteAnim.cancel(); _slBreiteAnim = null; }
    box.querySelectorAll(':scope > .seg-btn').forEach(k => k.getAnimations().forEach(a => a.cancel()));
    box.style.overflow = '';
    box.style.marginLeft = '';
    box.style.marginRight = '';
  });
}

// ── Tipp auf eine andere Seite: die PILLE GLEITET hinueber (21.09.2026, Leonard-Wunsch) ──
// Vorher sprang die Markierung — und das erst nach dem Ausblenden der alten Seite (120ms), weil
// `seitenleisteAktualisieren` erst laeuft, wenn die neue Seite gesetzt ist.
// Jetzt verschiebt der Tipp die Klasse `.active` SOFORT, ohne den Schalter neu zu fuellen, und
// eine eigene Flaeche (`.seg-gleiter`, in der Farbe der aktiven Pille, HINTER den Beschriftungen)
// gleitet von der alten zur neuen Stelle. Der neue Knopf traegt so lange keinen eigenen Grund
// (`.seg-gleitet`), die Schriftfarben blenden in derselben Zeit um (`.seg-toggle.gleitet`).
// Die KENNUNG des Schalters wird gleich auf den neuen Stand gesetzt — sonst saehe der spaetere
// Aufruf von `seitenleisteAktualisieren` einen Unterschied und fuellte neu (Bewegung weg).
// Ein zweiter Tipp waehrend der Bewegung startet an der Stelle, an der die Pille gerade steht
// (Token `_slGleitNr`). Gerechnet wird in LAYOUT-Koordinaten (`offsetLeft`, berechnetes
// `transform`), damit der passive Modus (`scale(.7)`) nicht hineinspielt.
const SL_GLEIT_MS = 260;
let _slGleitNr = 0;
function _slSchalterGleiten(box, knopf) {
  const alt = box && box.querySelector(':scope > .seg-btn.active');
  if (!alt || alt === knopf) return;
  const nr = ++_slGleitNr;
  if (box.dataset.kennung) box.dataset.kennung = box.dataset.kennung.replace(/\|[^|]*$/, '|' + knopf.dataset.seite);
  // Start: dort, wo eine noch laufende Pille gerade steht — sonst am alten Knopf.
  let x0 = alt.offsetLeft, w0 = alt.offsetWidth;
  const vorige = box.querySelector(':scope > .seg-gleiter');
  if (vorige) {
    const cs = getComputedStyle(vorige);
    x0 = vorige.offsetLeft + new DOMMatrix(cs.transform === 'none' ? undefined : cs.transform).m41;
    w0 = parseFloat(cs.width) || w0;
    vorige.getAnimations().forEach(a => a.cancel());
    vorige.remove();
  }
  box.querySelectorAll(':scope > .seg-btn.seg-gleitet').forEach(b => b.classList.remove('seg-gleitet'));
  const bewegt = !_bewegungReduziert() && box.animate && box.offsetWidth;
  if (bewegt) { box.classList.add('gleitet'); knopf.classList.add('seg-gleitet'); }
  alt.classList.remove('active');
  knopf.classList.add('active');
  if (!bewegt) { box.classList.remove('gleitet'); return; }
  const g = document.createElement('span');
  g.className = 'seg-gleiter';
  g.setAttribute('aria-hidden', 'true');
  Object.assign(g.style, { left: x0 + 'px', top: knopf.offsetTop + 'px',
                           width: w0 + 'px', height: knopf.offsetHeight + 'px' });
  box.insertBefore(g, box.firstChild);
  _animFahren(g, [{ transform: 'translateX(0)', width: w0 + 'px' },
                  { transform: `translateX(${knopf.offsetLeft - x0}px)`, width: knopf.offsetWidth + 'px' }],
              { duration: SL_GLEIT_MS, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
    .then(() => {
      if (nr !== _slGleitNr) return;
      // Reihenfolge: erst den eigenen Grund des Knopfs zurueck (solange `.gleitet` die
      // Hintergrund-Transition noch abschaltet — sonst blendete er 0.15s nach), dann aufraeumen.
      knopf.classList.remove('seg-gleitet');
      void knopf.offsetWidth;
      g.remove();
      box.classList.remove('gleitet');
    });
}

// PASSIVER MODUS. Der Schalter steht dauerhaft ueber dem Inhalt; wer gerade liest,
// scrollt oder in einen anderen Tab wischt, braucht ihn nicht — dann schrumpft er auf
// 70 %, bleibt aber sichtbar, bedienbar und an derselben Unterkante stehen. Ein Tipp
// darauf holt ihn zurueck.
// BEWUSST anders geloest als das Ausblenden der Bottom-Nav: die verschwindet ganz und
// kommt nur ueber einen Tipp auf den blanken Tab-Hintergrund zurueck. Der Seitenschalter
// muss jederzeit erreichbar bleiben — er ist das einzige Bedienelement fuer die Seite.
function seitenleistePassiv(ja) {
  const el = document.getElementById('seitenleiste');
  if (!el || _slPassiv === !!ja) return;   // nichts tun, wenn der Zustand schon stimmt
  _slPassiv = !!ja;
  el.classList.toggle('passiv', _slPassiv);
}

// EIN Handler fuer die ganze Leiste, am Dokument.
function initSeitenleiste() {
  seitenleisteBauen();
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof Element)) return;

    // Aktiv oder passiv: Ein Tipp auf den Schalter holt ihn zurueck, ein Tipp irgendwo
    // daneben schickt ihn in den passiven Modus — nicht aber ein Tipp in ein Fenster (v539).
    if (t.closest('#seitenleiste')) seitenleistePassiv(false);
    else if (!_tippImFenster(e)) seitenleistePassiv(true);

    const knopf = t.closest('#seitenleiste .seg-btn');
    if (!knopf) return;
    const tab = SEITEN_LEISTE[currentScreen];
    if (!tab) return;
    // Die Pille gleitet SOFORT zum getippten Knopf (21.09.2026) — die Seite selbst wechselt erst
    // nach ihrem Ausblenden. Kein eigenes `seitenleisteAktualisieren()` mehr hinter `setzen`: Das
    // lief, solange die Seite noch die alte war, und haette den Schalter mitten in der Bewegung
    // neu gefuellt. Die `set*View` rufen es selbst, sobald die neue Seite gesetzt ist.
    if (!knopf.classList.contains('active')) _slSchalterGleiten(knopf.closest('.seg-toggle'), knopf);
    tab.setzen(knopf.dataset.seite);
  });
}

function initTabScrollSync() {
  const container = document.getElementById('tab-container');
  if (!container) return;
  let ticking = false;
  let lastReported = currentScreen;
  let settleTimer = null;

  // Wisch-Synchronisation. Die Geste selbst macht jetzt der Browser NATIV (CSS
  // scroll-snap am #tab-container + scroll-snap-stop:always an .screen = Momentum,
  // Einrasten, max. ein Tab pro Wisch — Dashboard-Gefuehl). Hier wird NUR scrollLeft
  // ausgelesen, um den Hintergrund-Crossfade + Theme + Nav-Highlight fingergebunden
  // mitzufuehren und im Settle den Renderer auszuloesen.
  // (Frueheres JS-Flick-/Paging-/Commit-System wurde 2026-05-29 bewusst entfernt.)
  container.addEventListener('scroll', () => {
    if (_suppressScrollSync) return;   // programmatischer Scroll (showScreen) → ignorieren
    if (ticking) return;               // pro Frame nur einmal verarbeiten
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (_suppressScrollSync) return; // Race-Schutz: Commit kam zwischen Event und Frame
      // v594 (Leonard-Auftrag, mit iPhone-Gegenpruefung): Liegt eine Vollbildseite darueber, kann
      // niemand die Tabs wischen. Ein Scroll-Ereignis entsteht dann nur durch das DREHEN des
      // Geraets (neue Breite von `#tab-container`) und meldete den Tab darunter — oder durch die
      // neue Breite sogar einen anderen. Es setzte `currentScreen`, Theme (Hintergrundfarbe der
      // Einstellungen!) und Seitenschalter falsch. Deshalb hier NICHTS tun; beim Schliessen
      // stellt `showScreen` den Tab-Container ohnehin neu ein.
      // ZURUECKNEHMEN: diese eine Zeile entfernen.
      if (_vollbildOffen()) return;
      const w = container.clientWidth;
      if (w <= 0) return;
      // a) Hintergrund-Crossfade fingergebunden pro Frame mitfuehren.
      const progress = container.scrollLeft / w;
      updateBackgroundForSwipe(progress);
      // Der Wisch braucht einen EIGENEN Ausloeser fuer den passiven Modus der
      // Seitenleiste — er erzeugt keinen Klick, die Regel „Tipp neben die Leiste"
      // greift also nicht. Beim Tabwechsel per Tableiste tut sie es sehr wohl (die
      // Nav liegt ausserhalb von `#seitenleiste`); beide Wege enden im selben Zustand.
      seitenleistePassiv(true);
      // b) Aktiven Tab an der 50%-Schwelle bestimmen (das Einrasten macht CSS-Snap).
      const idx = Math.max(0, Math.min(TAB_ORDER.length - 1, Math.round(progress)));
      const name = TAB_ORDER[idx];
      // Theme + Nav-Highlight schon WAEHREND des Snaps wechseln (responsiv);
      // der "schwere" Renderer kommt erst im Settle.
      if (name !== lastReported) {
        // SEITENLEISTE SCHON HIER UMSCHALTEN, nicht erst beim Einrasten (21.09.2026, auf
        // Leonards ausdruecklichen Auftrag, EINZELN ausgeliefert — siehe „AM WISCHEN NICHTS
        // AENDERN"). Auftauchen, Abtauchen und Ueberblenden beginnen damit mitten im Wisch.
        // BEWUSST VOR dem Wechsel der Theme-Klasse: Die Leiste misst ihre Breite
        // (`offsetWidth`) und erzwingt damit ein Layout. Vorher ist das Dokument noch sauber und
        // das Messen billig; nach dem Klassenwechsel am body muesste der Browser dafuer sofort
        // die Stile der ganzen Seite neu rechnen — mitten in der Geste.
        // Das Einrasten ruft sie ueber `_applyTabState` noch einmal; die Kennung in
        // `seitenleisteAktualisieren` laesst den Schalter dann stehen.
        // ZURUECKNEHMEN: diese eine Zeile entfernen.
        seitenleisteAktualisieren(name);
        // Der Wisch blendet die Tableiste aus (Leonard-Wunsch 12.09.2026) — hier, weil der
        // Handler die Schwelle von 50 % ohnehin schon kennt. Deckt den Fingerwisch UND die
        // programmatische Fahrt aus `wischeZuTab` ab; der harte Wechsel ueber die Tableiste
        // selbst hat seinen Ausloeser in `showScreen`.
        _navVerstecken(true);
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        const navEl = document.getElementById('nav-'+name);
        if (navEl) navEl.classList.add('active');
        const themeName = (name === 'plan-detail') ? 'plans' : name;
        document.body.className = 'theme-' + themeName;
        updateThemeColorMeta();
        lastReported = name;
      }
      // c) Settle: ~90 ms nach dem letzten Scroll-Tick. CSS-Snap hat dann i.d.R. schon
      //    exakt eingerastet — wir korrigieren nur Restdrift (instant) und rufen den Renderer.
      if (settleTimer) clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        const exact = idx * w;
        if (Math.abs(container.scrollLeft - exact) > 1) {
          _suppressScrollSync = true;
          container.scrollTo({ left: exact, behavior: 'auto' });
          requestAnimationFrame(() => { _suppressScrollSync = false; });
        }
        if (currentScreen !== name) {
          currentScreen = name;
          _applyTabState(name);
        } else {
          // Zurueck-Snap zum selben Tab: Background final setzen, falls die Layer
          // mitten in der Interpolation stehen blieben.
          const themeName = (name === 'plan-detail') ? 'plans' : name;
          setThemeBackground(themeName);
        }
      }, 90);
    });
  }, { passive: true });

  // Beim Resize Snap-Position neu berechnen (Tab-Breiten haengen an clientWidth).
  window.addEventListener('resize', () => {
    if (!TAB_ORDER.includes(currentScreen)) return;
    _scrollTabContainerTo(currentScreen);
  });
}

// Auto-Hide der Bottom-Nav beim vertikalen Scrollen IM AKTIVEN TAB.
// Jeder Tab hat seinen eigenen scrollContainer → wir haengen den Listener an alle 5 Tabs an,
// reagieren aber nur, wenn der Listener vom aktuell aktiven Tab feuert.
// _navLastScrollY ist module-level, damit ein programmatisch verursachter scrollTop-Sprung
// nicht faelschlich als "User scrollt runter" interpretiert wird.
let _navLastScrollY = 0;
// Kalender bei Groessenaenderung (Drehen des Geraets) neu rechnen — die Kaestchengroesse
// haengt an der verfuegbaren Breite.
let _calResizeTimer = null;
function initLaufWochenResize() {
  let t = null;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(_laufWochenBreitePruefen, 150); });
}

function initCalendarResize() {
  // v566: Nur eine BREITENaenderung zeichnet neu — die Hoehe (z. B. Tastatur, Adressleiste)
  // aendert am Raster nichts, und jedes Neuzeichnen schloss eine offene Fusszeile.
  let breite = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === breite) return;
    breite = window.innerWidth;
    if (_calResizeTimer) clearTimeout(_calResizeTimer);
    _calResizeTimer = setTimeout(() => {
      _calResizeTimer = null;
      if (document.getElementById('cal-grid')) renderTrainingCalendar('cal', 'ov-cal-card');
      const pc = document.getElementById('plans-cal-card');
      if (pc && pc.style.display !== 'none' && document.getElementById('pcal-grid')) {
        renderTrainingCalendar('pcal', 'plans-cal-card');
      }
      if (currentScreen === 'plan-detail' && document.getElementById('dcal-grid')) renderTrainingCalendar('dcal', 'pd-cal-card');
      // Mit offener Planungs-Fusszeile bleibt der Laufkalender stehen (feste Kaestchengroesse;
      // die Wochenseiten messen sich ueber `_laufWochenBreitePruefen` selbst neu).
      const lcalFuss = document.getElementById('lcal-detail');
      if (currentScreen === 'runplan-detail' && document.getElementById('lcal-grid') && !(lcalFuss && lcalFuss.innerHTML)) renderTrainingCalendar('lcal', 'lp-cal-card');
    }, 180);
  });
}

// Ein Tipp INS Diagramm zeigt nur den Messwert (Chart.js-Tooltip) — die umgebende Karte
// soll dabei nicht zucken. Waehrend der Beruehrung bekommt sie `.keine-tipp-anim`; das CSS
// setzt ihr `transform: none`. Bewusst ueber pointerdown/-up statt `:has(canvas:active)`:
// Ob Safari einem <canvas> ueberhaupt `:active` gibt, haengt an Details der Trefferpruefung.
const TIPP_ANIM_KARTEN = '.card, .plan-section-card, .chart-card-v2, ' +
  '.hero-v2, .aex-v2, .ex-list, .plan-card-v2, .plan-list-row, .mehr-card';
function _initKeineTippAnimationAufDiagramm() {
  let aktiv = null;
  const loesen = () => { if (aktiv) { aktiv.classList.remove('keine-tipp-anim'); aktiv = null; } };
  document.addEventListener('pointerdown', (e) => {
    loesen();
    const cv = e.target && e.target.closest ? e.target.closest('canvas') : null;
    if (!cv) return;
    const karte = cv.closest(TIPP_ANIM_KARTEN);
    if (!karte) return;
    aktiv = karte;
    karte.classList.add('keine-tipp-anim');
  }, { passive: true, capture: true });
  document.addEventListener('pointerup', loesen, { passive: true, capture: true });
  document.addEventListener('pointercancel', loesen, { passive: true, capture: true });
}

// v539 (08.11.2026, Leonard-Wunsch): Lag der Tipp in einem Fenster (`.overlay` — Blatt ODER
// abgedunkelte Flaeche daneben)? Dann darf er den Hintergrund nicht beeinflussen: keine
// zugeklappte Kalender-Fusszeile, kein passiver Seitenschalter, kein geschlossenes Zahlenfeld.
// Ueber `composedPath`, weil ein Fenster seinen Inhalt beim Tipp neu zeichnen oder sich schon
// schliessen kann — das Ziel haengt dann nicht mehr im DOM, der Pfad kennt es trotzdem.
function _tippImFenster(e) {
  const pfad = e.composedPath ? e.composedPath() : [];
  return pfad.some(n => n && n.classList && n.classList.contains('overlay'));
}

// Tipp ausserhalb des Kalenders hebt die Tagesauswahl wieder auf.
function initCalendarDeselect() {
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('.cal-scroll')) return;   // im Raster: Auswahl behalten
    if (_tippImFenster(e)) return;   // v539: Tipp im Fenster laesst die Fusszeile offen
    if (e.target.closest && e.target.closest('.lcal-fuss')) return;   // v566: Planen in der Fusszeile
    // KEIN Vorab-Abbruch, wenn gerade keine Zelle markiert ist: Beim Neuzeichnen des
    // Rasters verliert die Zelle ihr .sel, die Beschreibung darunter bleibt aber stehen.
    // Ein Abbruch liess den Text dann fuer immer stehen.
    document.querySelectorAll('.cal-day.sel').forEach(c => c.classList.remove('sel'));
    // Zuklappen mit Bewegung; eine ohnehin leere Fusszeile laesst `_calFussSetzen` in Ruhe.
    document.querySelectorAll('.cal-detail').forEach(el => { if (el.innerHTML) _calFussSetzen(el, ''); });
  });
}

function initScrollHideNav() {
  const nav = document.getElementById('bottom-nav');
  if (!nav) return;
  const bar = document.getElementById('workout-active-bar');
  const rest = document.getElementById('rest-bar');
  // ACHTUNG Reihenfolge im Init: `initSeitenleiste()` MUSS vorher gelaufen sein, sonst
  // ist `seitenLeiste` hier null und die Leiste bekaeme den Startzustand „Nav
  // eingeklappt" nicht mit — sie saesse auf Nav-Hoehe ueber einer Luecke.
  const seitenLeiste = document.getElementById('seitenleiste');
  // Laufanzeige, Satzpause UND Seitenleiste folgen der Nav: die Pille rueckt nach, die
  // Pausenleiste nimmt bei ausgeblendeter Nav deren Platz ein, die Leiste rutscht mit.
  const setNavHidden = (h) => {
    document.documentElement.classList.toggle('nav-weg', h);   // Zeitleiste der Übersicht (health/karten.css)
    nav.classList.toggle('nav-hidden', h);
    if (bar) bar.classList.toggle('nav-hidden', h);
    if (rest) rest.classList.toggle('nav-hidden', h);
    if (seitenLeiste) seitenLeiste.classList.toggle('nav-hidden', h);
  };
  // Von aussen erreichbar machen — der Tabwechsel blendet die Leiste damit ebenfalls aus.
  _navVerstecken = setNavHidden;
  const _navTickingByTab = new Map();

  function attachToScreen(screenEl, tabName) {
    if (!screenEl) return;
    // Tipp auf den LEEREN Tab-Hintergrund (nicht auf Karten/Buttons) toggelt die Bottom-Nav
    // ein/aus — same Mechanik wie das Runterscrollen (Leonard-Wunsch). e.target===screenEl
    // trifft nur den Hintergrund (Kinder/Karten bubblen, sind aber !== screenEl).
    screenEl.addEventListener('click', (e) => {
      if (currentScreen !== tabName) return;
      // NUR der blanke Tab-Hintergrund holt die Bottom-Nav zurueck — ein Tipp auf eine Karte
      // nicht mehr (Leonard-Entscheidung 01.09.2026). `e.target === screenEl` trifft genau
      // das: Jedes Kind (Karte, Kopfzeile, Knopf) meldet sich selbst als Ziel, auch wenn das
      // Ereignis danach bis hierher hochblubbert. Die fruehere Pruefung ueber composedPath
      // liess auch „tote" Karten ohne eigene Aktion durch — genau das war unerwuenscht.
      if (e.target !== screenEl) return;
      // Übersicht von Health (v647, Leonard-Wunsch): Der Tipp holt Tableiste UND Zeitleiste, der nächste nimmt beide
      // wieder weg. Scrollen blendet nur die Tableiste aus, deshalb zählt hier der Stand der Zeitleiste.
      if (tabName === 'overview' && _welt === 'health' && document.getElementById('zeitleiste')) {
        const an = document.documentElement.classList.toggle('zl-an');
        setNavHidden(!an);
        setTimeout(() => { try { _hcc()?.passiv(!an); } catch {} }, 0);   // nach dem Klick-Horcher der Health-Seite
        return;
      }
      setNavHidden(!nav.classList.contains('nav-hidden'));
    });
    screenEl.addEventListener('scroll', () => {
      // Nur reagieren, wenn dieser Tab gerade der sichtbare ist
      if (currentScreen !== tabName) return;
      if (_navTickingByTab.get(tabName)) return;
      _navTickingByTab.set(tabName, true);
      requestAnimationFrame(() => {
        const cur = screenEl.scrollTop;
        const delta = cur - _navLastScrollY;
        // Scrollen blendet die Nav nur noch AUS, nie wieder ein (Leonard-Entscheidung,
        // 20.08.2026) — auch nicht am Seitenanfang. Zurück holt sie ausschließlich der
        // Tipp auf eine nicht-interaktive Fläche. Die 60px-Grenze bleibt, damit ein
        // kleiner Wisch ganz oben die Leiste nicht sofort wegnimmt.
        if (cur >= 60 && delta > 5) setNavHidden(true);
        // Die Seitenleiste geht dagegen in BEIDE Richtungen in den passiven Modus und
        // schon ab dem ersten Stueck Bewegung — wer scrollt, liest. Die 2px sind gegen
        // das Nachfedern von iOS, nicht gegen echte Gesten.
        if (Math.abs(delta) > 2) seitenleistePassiv(true);
        _navLastScrollY = cur;
        _navTickingByTab.set(tabName, false);
      });
    }, { passive: true });
  }

  TABS_FIT.forEach(tabName => {
    attachToScreen(document.getElementById('screen-'+tabName), tabName);
  });
  // Overlays haben eigenes Scrollen — Nav-Hide auch dort.
  const planDetail = document.getElementById('screen-plan-detail');
  if (planDetail) attachToScreen(planDetail, 'plan-detail');
  const dayDetail = document.getElementById('screen-day-detail');
  if (dayDetail) attachToScreen(dayDetail, 'day-detail');
  const mehrEl = document.getElementById('screen-mehr');
  if (mehrEl) attachToScreen(mehrEl, 'mehr');
  // Beim App-Start ist die Tableiste EINGEKLAPPT (Leonard-Wunsch 07.09.2026). Sie kommt wie
  // gewohnt durch einen Tipp auf den blanken Tab-Hintergrund zurueck. Bewusst ueber
  // `setNavHidden`, damit Laufanzeige und Pausenleiste denselben Zustand mitbekommen.
  setNavHidden(true);
}

// Alle Tab-Inhalte einmal im Hintergrund rendern (App-Start), damit beim Wischen KEIN
// leerer Tab kurz aufblitzt, bevor _applyTabState ihn beim Ankommen rendert. Die Tabs
// liegen alle (off-screen) im DOM mit voller Breite → Charts etc. messen korrekt.
function prerenderAllTabs() {
  try { renderOverview(); }       catch (e) { console.warn('prerender overview', e); }
  try { renderWorkoutsScreen(); } catch (e) { console.warn('prerender workouts', e); }
  try { renderExercisesScreen(); } catch (e) { console.warn('prerender exercises', e); }
  try { renderPlansScreen(); }    catch (e) { console.warn('prerender plans', e); }
  try { renderMehr(); }           catch (e) { console.warn('prerender mehr', e); }
}

document.addEventListener('DOMContentLoaded', () => {
  // Daten-Migration: altes ft_program/ft_plan2/ft_weekplan in neue ft_plans-Struktur
  _figAutoEinrichten();   // v611: Strichmaennchen ueberall, wo Uebungen stehen
  applyGlasModus();
  _setzeChartFarben();
  initAudioUnlock();
  migrateRemoveCardio();
  migrateImportManualDays();
  migrateImportRaces();
  migrateToMultiPlan();
  // Tag-Modell v2: eingebettete Plan-Tage in geteilte Bibliothek-Referenzen überführen (einmalig)
  migrateDayModelV2();
  // Jeder Gymplan bekommt eigene Kopien seiner Gymtage (v460, einmalig)
  migrateTagKopienJePlan();
  // Aussortierte Kopien, die eine neuere Kopie desselben Gymtags abgeloest hat (v468, einmalig)
  migrateVerwaisteKopien();
  migrateZonenEntfernen();
  // Daten-Hygiene: verwaiste Wochenplan-Referenzen entfernen (legacy fallback, falls noch
  // jemand auf den ft_weekplan-Key zugreift — mit Multi-Plan sind die weekPlans pro Plan)
  cleanupOrphanWeekplan();
  // Satzanzahl der Trainingstage einmalig an die letzte absolvierte Einheit angleichen
  migrateSetCountsFromHistory();
  // Beendete Gym- und Laufplaene ins Archiv (18.09.2026) — vor dem ersten Zeichnen
  autoArchivBeendetePlaene();
  // Papierkorb ausmisten: Einträge älter als TRASH_KEEP_DAYS verschwinden endgültig
  purgeTrash();
  const activeWo = DB.getActive();
  if (activeWo) {
    showScreen('workouts');
  } else {
    showScreen('overview');
  }
  // Alle uebrigen Tabs vorab im Hintergrund rendern → kein leeres Aufblitzen beim ersten Wischen.
  prerenderAllTabs();
  // Drive-Sync initialisieren (versucht stillen Auto-Login, lädt Cloud-Daten falls verbunden)
  driveInit();
  // Zeitstrahl der Wettkaempfe: Scrollen klappt den hervorgehobenen wieder zu
  initWettkampfStrahl();
  // Seitenleiste unten (Seitenschalter der Tabs) — MUSS vor `initScrollHideNav` stehen:
  // das dortige `setNavHidden` merkt sich das Element beim Einrichten.
  initSeitenleiste();
  // Bottom-Nav versteckt sich beim Runterscrollen, taucht beim Hochscrollen wieder auf
  initScrollHideNav();
  // Kalender: Kaestchengroesse beim Drehen neu rechnen, Auswahl bei Tipp daneben aufheben
  initLaufWochenResize();
  initCalendarResize();
  initCalendarDeselect();
  _initKeineTippAnimationAufDiagramm();
  // Tab-Wechsel per nativem horizontalem Snap-Scroll am Tab-Container
  initTabScrollSync();
  // Bottom-Sheet-Modals nach unten wegswipen
  initSheetSwipeDismiss();
  // Edge-Swipe-Back im Plan-Detail (vom linken Bildschirmrand mit Finger nach rechts ziehen)
  initOverlayEdgeSwipe('screen-plan-detail', closePlanDetail);
  initOverlayEdgeSwipe('screen-day-detail', closeLibDayDetail);
  initOverlayEdgeSwipe('screen-runplan-detail', closeRunPlanDetail);
  initOverlayEdgeSwipe('screen-mehr', closeMehr);
  initOverlayEdgeSwipe('screen-gymtage', closeGymtageSeite);
  initOverlayEdgeSwipe('screen-wettkaempfe', closeWettkampfSeite);
  initOverlayEdgeSwipe('screen-lauf-favoriten', closeLaufFavoriten);
  initOverlayEdgeSwipe('screen-exercises', closeUebungenSeite);
  _updateErgebnisZeigen();
});

// Edge-Swipe-Back fuer Plan-Detail-Overlay.
// Touchstart in den ersten EDGE_PX vom linken Bildschirmrand startet das Tracking.
// Anschliessend folgt das Overlay finger-controlled der horizontalen Fingerbewegung.
// Bei Touchend wird entschieden: ueber Threshold (40% Bildschirmbreite) oder schnelle Velocity
// => Overlay schliessen via closePlanDetail(); sonst Snap-Back nach links.
function initOverlayEdgeSwipe(overlayId, closeFn) {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  const EDGE_PX = 24;
  const DIR_LOCK_THRESHOLD = 8;     // Pixels Bewegung bis Richtung gelockt wird
  const CLOSE_RATIO = 0.4;          // 40% Bildschirmbreite => schliessen
  const CLOSE_VELOCITY = 0.6;       // px/ms Flick-Schwelle => schliessen
  const ANIM_MS = 290;

  let startX = 0, startY = 0, startTime = 0;
  let tracking = false;
  let viewportW = 0;
  let lockedDir = null;             // null | 'h' | 'v'

  overlay.addEventListener('touchstart', (e) => {
    if (!overlay.classList.contains('active')) return;
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX > EDGE_PX) return;                  // nur linker Rand
    startX = t.clientX;
    startY = t.clientY;
    startTime = Date.now();
    viewportW = window.innerWidth;
    tracking = true;
    lockedDir = null;
    overlay.style.transition = 'none';                // Drag soll instant folgen
  }, { passive: true });

  overlay.addEventListener('touchmove', (e) => {
    if (!tracking || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (!lockedDir) {
      if (Math.abs(dx) < DIR_LOCK_THRESHOLD && Math.abs(dy) < DIR_LOCK_THRESHOLD) return;
      lockedDir = (Math.abs(dx) > Math.abs(dy)) ? 'h' : 'v';
      if (lockedDir === 'v') {
        // Vertikales Scrollen erlaubt — Tracking abbrechen
        tracking = false;
        overlay.style.transform = '';
        overlay.style.transition = '';
        return;
      }
    }

    // Horizontaler Drag: Browser-Scroll unterbinden + Overlay finger-gesteuert verschieben
    if (e.cancelable) e.preventDefault();
    const x = Math.max(0, dx);
    overlay.style.transform = `translateX(${x}px)`;
  }, { passive: false });

  overlay.addEventListener('touchend', (e) => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dt = Date.now() - startTime;
    const velocity = dx / Math.max(1, dt);
    const shouldClose = dx > viewportW * CLOSE_RATIO || velocity > CLOSE_VELOCITY;

    overlay.style.transition = 'transform 0.28s cubic-bezier(0.2, 0.7, 0.2, 1)';

    if (shouldClose) {
      overlay.style.transform = 'translateX(100%)';
      setTimeout(() => {
        overlay.style.transition = '';
        overlay.style.transform = '';
        closeFn();
      }, ANIM_MS);
    } else {
      overlay.style.transform = 'translateX(0)';
      setTimeout(() => {
        overlay.style.transition = '';
        overlay.style.transform = '';
      }, ANIM_MS);
    }
  }, { passive: true });

  overlay.addEventListener('touchcancel', () => {
    if (!tracking) return;
    tracking = false;
    overlay.style.transition = 'transform 0.28s cubic-bezier(0.2, 0.7, 0.2, 1)';
    overlay.style.transform = 'translateX(0)';
    setTimeout(() => {
      overlay.style.transition = '';
      overlay.style.transform = '';
    }, ANIM_MS);
  }, { passive: true });
}


// ═══════════════════════════════════════════════════════════════════════════
// ZWEI BEREICHE (v626), seit v649 wieder mit je eigener Übersicht: EIN Tab `#screen-overview`, der je nach
// Bereich `.ov-health` oder `.ov-fit` zeigt. Der Schalter in seiner Titelzeile bestimmt auch,
// welche Tabs folgen: Training/Plan oder Herz/Schlaf/Stats. Letztere sind eine
// eigene Seite (Ordner `health/`) in einem Rahmen; der Rahmen ist die Tab-Seite `#screen-health`.
// Er wird NIE im DOM verschoben — das lüde ihn neu. Gleicher Ursprung, deshalb zwei Wege:
//   direkt      `contentWindow.hccUebersicht` (Ziele, Tab zeigen/verlassen); HCC zeichnet Warnung,
//               „Zielerreichung", Muster und Zeitleiste selbst in unsere Übersicht (`#ov-warnung`, `#ov-mehr`)
//               und ruft `renderZiele()`, sobald sich Zeitraum oder Werte ändern.
//   Nachrichten (Feld `fittrack`), nur von eigenem Ursprung und Rahmen:
//     HCC → FitTrack: 'bereit', 'uebersicht', 'uebersicht-bereit', 'token-anfrage', 'stand',
//                     'lade-schritt', 'lade-ergebnis' (siehe `healthLaden`), 'trainingstabelle' {werte, gelesen} (beide Richtungen).
//     FitTrack → HCC: 'safe' {t,r,b,l} (Ränder des Geräts — im Rahmen liefert iOS dafür 0), 'glas' {stufe},
//                     'token' {token, gueltigBis} (null = abgemeldet) bzw. 'token-fehler' {meldung},
//                     'stand-anfrage', 'laden'.
// Google-Anmeldung: Google verweigert sie im Rahmen — FitTrack meldet an (`googleHolen`).
// ═══════════════════════════════════════════════════════════════════════════
const HEALTH_PFAD = 'health/?eingebettet=1';
let _welt = 'health';
function _healthRahmen() { return document.getElementById('health-rahmen'); }
function healthRahmenLaden() {
  const f = _healthRahmen();
  if (f && !f.getAttribute('src')) f.src = HEALTH_PFAD;
}
function _healthNachricht(d) {
  const f = _healthRahmen();
  if (f && f.getAttribute('src') && f.contentWindow) f.contentWindow.postMessage(d, location.origin);
}
// Ränder des Geräts in CSS-Pixeln (dieselben, mit denen `--safe-*` rechnet).
function _geraeteRaender() {
  const p = document.createElement('div');
  p.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;' +
    'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.appendChild(p);
  const cs = getComputedStyle(p);
  const r = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0,
              b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  p.remove();
  return r;
}
function _healthRaenderSenden() { _healthNachricht({ fittrack: 'safe', ..._geraeteRaender() }); }
// ── Karte „Gesundheitsdaten" der gemeinsamen Einstellungen (v640) ──
// Den Stand kennt nur die Health-Welt: Sie schickt ihn als 'stand' {bis, alt, geladen}; „Aktualisieren"
// schickt ihr 'laden', sie stösst den Import an, liest neu und antwortet mit 'lade-ergebnis' {ok, text}.
let _healthStand = null, _healthLaedt = false, _healthMeldung = null, _healthTimer = null;
function _healthFertig(meldung) {
  clearTimeout(_healthTimer);
  _healthLaedt = false; _healthMeldung = meldung;
  _fortEnde('health', meldung.ok);
  renderHealthDaten();
  renderGoogleKonto();   // ein von Google abgewiesener Zugang ist dann schon verworfen
}
async function healthLaden() {
  if (_healthLaedt) return;
  _healthLaedt = true; _healthMeldung = null; _fortSchritt('health', 0); renderHealthDaten();
  clearTimeout(_healthTimer);
  _healthTimer = setTimeout(() => _healthFertig({ ok: false, text: 'Keine Antwort — bitte später noch einmal versuchen' }), 120000);
  try {
    const token = await googleHolen(RUN_SCOPE);
    _healthNachricht({ fittrack: 'token', token, gueltigBis: Number(localStorage.getItem('g_expiry')) });
    _fortSchritt('health', 1);
    _healthNachricht({ fittrack: 'laden' });
  } catch (err) { _healthFertig({ ok: false, text: String((err && err.message) || err) }); }
}
function renderHealthDaten() {
  const el = document.getElementById('health-daten-card');
  if (!el) return;
  const st = _healthStand;
  el.innerHTML = _mehrDatenZeile('health-btn', 'Gesundheitsdaten',
    st ? `<span${st.alt ? ' class="alt"' : ''}>Bis ${escapeHtml(st.bis)}</span>` : '',
    st ? `Gelesen: ${escapeHtml(st.geladen)}` : 'Noch nie gelesen',
    _healthMeldung, _healthLaedt, 'healthLaden()', '<br>');
  _fortZeichnen('health');
}
function weltWechseln(ziel, ohneNav) {
  ziel = ziel === 'health' ? 'health' : 'fit';
  if (ziel === _welt) return;
  _welt = ziel;
  TAB_ORDER = ziel === 'health' ? TABS_HEALTH : TABS_FIT;
  document.documentElement.classList.toggle('welt-health', ziel === 'health');
  if (ziel === 'health') { healthRahmenLaden(); _healthRaenderSenden(); }
  document.documentElement.classList.remove('zl-an');   // die Zeitleiste gehört nur zur Übersicht von Health
  document.querySelectorAll('.welt-seg').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.welt === ziel)));
  const ov = document.getElementById('screen-overview');
  ov.scrollTop = 0;
  // Neu zeichnen: Verdeckt hatten Kalender und Knöpfe keine Breite zum Messen.
  renderOverview();
  if (currentScreen === 'overview' && !_bewegungReduziert()) {
    ov.querySelectorAll(':scope > .ov-' + ziel).forEach(el => el.animate && el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease' }));
  }
  // Wie jeder Tabwechsel: Die Tableiste erscheint nicht und geht weg, falls sie offen war (v663, Leonard-Wunsch).
  if (!ohneNav) _navVerstecken(true);
}
// Wer einen Tab des anderen Bereichs öffnet (z. B. die Pille der laufenden Session), wechselt mit.
function _weltFuer(name) {
  if (TAB_ORDER.includes(name)) return;
  if (TABS_FIT.includes(name)) weltWechseln('fit', true); else if (TABS_HEALTH.includes(name)) weltWechseln('health', true);
}
// Aus dem Rahmen: die Tableiste aus- oder einblenden (`aus` leer = umschalten).
function healthTableiste(aus) {
  _navVerstecken(aus === undefined ? !document.documentElement.classList.contains('nav-weg') : aus);
}
// Der Rahmen erfährt, welcher seiner Tabs zu sehen ist (`_applyTabState`).
function _healthSeiteMelden(name) {
  // Auch ohne Daten (Anmeldebild) – `hccUebersicht` gibt es dann noch nicht.
  const wurzel = _healthRahmen()?.contentDocument?.documentElement;
  if (wurzel) { wurzel.style.setProperty('--tab-i', Math.max(0, TABS_HEALTH.indexOf(name) - 1)); wurzel.dataset.tab = name; }
  if (name === 'training') figStart();   // Figuren der Bestleistungen
  const h = _hcc();
  if (!h) return;
  try { if (name !== 'overview' && TABS_HEALTH.includes(name)) h.zeigen(name); else h.verlassen(); } catch (e) { console.warn('[Health]', e); }
}
window.addEventListener('message', async (e) => {
  if (e.origin !== location.origin) return;
  const f = _healthRahmen();
  if (!f || e.source !== f.contentWindow) return;
  const d = e.data || {};
  if (d.fittrack === 'bereit') {
    _healthRaenderSenden();
    _healthNachricht({ fittrack: 'glas', stufe: glasStufe() });
    _healthSeiteMelden(currentScreen);
  } else if (d.fittrack === 'uebersicht') {
    if (currentScreen !== 'overview' && TABS_HEALTH.includes(currentScreen)) showScreen('overview');
  } else if (d.fittrack === 'uebersicht-bereit') {
    _healthSeiteMelden(currentScreen);
  } else if (d.fittrack === 'stand') {
    _healthStand = d.bis ? { bis: String(d.bis), alt: !!d.alt, geladen: String(d.geladen) } : null;
    // Hatte sie noch gar keine Daten, lädt sie nach der Anmeldung neu, statt 'laden' zu beantworten.
    if (_healthLaedt && d.start) _healthFertig({ ok: true, text: 'Aktualisiert' }); else renderHealthDaten();
  } else if (d.fittrack === 'trainingstabelle') {
    // Von der Health-Welt mitgelesen — auf Knopfdruck und seit v642 auch beim App-Start.
    // Ohne neue Laeufe nichts neu zeichnen; auf der Seite „Gym" auch sonst nicht: Sie zeigt keine
    // Laeufe, und eine laufende Gym Session soll nicht unter dem Finger neu aufgebaut werden.
    try {
      const vorher = JSON.stringify(DB.getRuns());
      runTabelleUebernehmen(d.werte, Number(d.gelesen) || Date.now());
      runFehler = '';
      if (JSON.stringify(DB.getRuns()) === vorher) renderRunSourceCard();
      else if (currentScreen === 'workouts' && workoutsViewMode === 'gym') { renderLaufVerwaltung(); renderRunSourceCard(); }
      else { _laufAnsichtenZeichnen(); if (currentScreen === 'plans') renderPlansScreen(); }
    }
    catch (err) { console.warn('[Laufdaten] Tabelle der Health-Welt nicht übernommen:', err.message); }
  } else if (d.fittrack === 'lade-schritt') {   // Import fertig, jetzt liest sie die Tabelle
    if (_healthLaedt) _fortSchritt('health', 2);
  } else if (d.fittrack === 'lade-ergebnis') {
    if (_healthLaedt) _healthFertig({ ok: !!d.ok, text: String(d.text) });
  } else if (d.fittrack === 'token-anfrage') {
    try {
      const token = await googleHolen(RUN_SCOPE);
      _healthNachricht({ fittrack: 'token', token, gueltigBis: Number(localStorage.getItem('g_expiry')) });
    } catch (err) {
      _healthNachricht({ fittrack: 'token-fehler', meldung: String((err && err.message) || err) });
    }
  }
});
window.addEventListener('resize', () => { if (_healthRahmen()?.getAttribute('src')) _healthRaenderSenden(); });
// Kurz nach dem Start laden: Die Übersicht braucht die Gesundheitswerte und die Zeitleiste.
window.addEventListener('load', () => setTimeout(healthRahmenLaden, 300));
