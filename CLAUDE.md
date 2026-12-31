# FitTrack — Projektkontext für Claude Code

Persönliche Fitness-PWA von Leonard (iPhone-first), Ersatz für iPhone-Notizen: Krafttraining
(„Gym") und Laufen. Vanilla JS, **kein Framework, kein Build-Step**, Daten in `localStorage`,
optional Google-Drive-Sicherung. UI-Sprache Deutsch.

Antworten an Leonard auf Deutsch, knapp und direkt. Leonard programmiert nicht selbst — Fachbegriffe
übersetzen. Bei mehrdeutigen Anweisungen präzise zurückfragen. Bei Gestaltungsfragen zeichnet Claude
meist mehrere Varianten (A/B/C/D), Leonard wählt.

**Diese Datei beschreibt den AKTUELLEN Stand.** Die vollständige Entstehungsgeschichte (jede Version
seit Juli 2026, Messwerte, verworfene Varianten) steht in `.claude/historie.md` (wird nicht
automatisch geladen). Dort nachschlagen, bevor etwas geändert wird, das schon einmal anders war —
per `grep -n "<Bezeichner>" .claude/historie.md`.

---

## Dateien

| Datei | Zweck |
|---|---|
| `index.html` (~1090 Z.) | Markup, alle Screens + Fenster (Modals) |
| `style.css` (~4610 Z.) | gesamtes Styling, Theme-Variablen |
| `app.js` (~14210 Z.) | komplette Logik — **eine Datei, keine Module** |
| `sw.js` | Service Worker, Cache-Version `fittrack-vNN` (aktuell **v691**, gilt für FitTrack UND Health-Welt) |
| `manifest.json`, `icon*.png`, `icon.svg`, `apple-touch-icon.png` | PWA. Symbol: vier Zeichen der Karte „Ziele“, seit v666 in reinem Weiß (Gym-Hälfte `#A9CCDD`) auf einfarbigem `#0C4A6E` (v667), damit iOS sie im transparenten Glasmodus hell auf dunkel zeigt — keine bunten Zeichen, kein schräger Verlauf; Quelle `icon.svg`, PNGs mit `python3 .claude/icon-png.py` (ohne Transparenz-Ebene) |
| `.claude/devserver.py` | Testserver ohne Caching, Port 8123 (`.claude/launch.json`: „fittrack"); ist 8123 belegt (andere App), „fittrack-8124" nehmen (eigener Speicher, also ohne Daten) |
| `.claude/historie.md` | Vorgeschichte (früher CLAUDE.md, Stand v557) und Änderungsprotokoll bis v681 |
| `health/` (`index.html`, `app.js`, `style.css`, `karten.css`, `takt.js`) | Health-Bereich (früher eigene App „Health Command Center“, seit v639 hier). **Vor Änderungen `health/CLAUDE.md` lesen** |
| `_apps-script/` | Google-Skript, das die Gesundheitsdaten von Drive in die Tabelle schreibt; nur Referenz (Pages überspringt `_`-Ordner) |
| `.claude/health-test.html` | Prüfstand der Health-Welt mit erfundenen Daten |
| `.claude/historie-health.md` | Vorgeschichte der Health-Welt bis `hcc-v265` |

Die früheren lokalen Altdateien (`app.js.bak-daymodel`, `Trainings JSONs/`,
`prompt-farbuebergang-tabs.md`) liegen seit dem 11.11.2026 im macOS-Papierkorb.

## Deploy

Repo `https://github.com/lebrongoku-prog/fittrack` (`origin`, Branch `main`), live über GitHub
Pages: **https://lebrongoku-prog.github.io/fittrack/**. Deploy = `git push`.
**Claude committet UND pusht selbst, ohne Rückfrage** (Leonard, 26.07.2026; Token im
macOS-Keychain). Nach dem Push sofort melden, nicht auf die Live-Seite warten.
Ausnahmen, in denen gefragt wird: (1) nicht lauffähig/ungeprüft (Konsolenfehler, CSS-Klammern
unausgeglichen, halbfertig) → melden statt pushen; (2) heikle Eingriffe (`push --force`, Branch
löschen, versehentlich mitcommittete Zugangsdaten).

## Workflow bei JEDER Änderung

1. **`sw.js`: `const CACHE = 'fittrack-vNN'` hochzählen** — sonst liefert die PWA die alten Dateien.
2. **Alle geänderten Dateien committen, v. a. `sw.js`**, dann pushen.
3. **In CLAUDE.md einen kurzen Eintrag unter „Änderungsprotokoll" ergänzen** (Version, Datum,
   Leonard-Wunsch/-Entscheidung, was gemessen wurde). Nur Dauerhaftes in die Abschnitte darüber.
4. **Verifizieren vor Abschluss:**
   - Syntax: `jsc` (siehe unten). **`node` ist NICHT installiert.**
   - Laufzeit nur im Browser: `preview_start` „fittrack", vor JEDEM Neuladen Service Worker
     deregistrieren und Caches löschen (sonst läuft alte `app.js`). Konsole prüfen. Hochformat mit
     375×812 messen (seit v581 `resize_window` Preset „mobile“ —
     nur so gilt die Viewport-Vergrößerung, die App rechnet dann mit 326px), Querformat mit 1100px, Glas-Modus mitprüfen.
   - CSS-Klammerbalance prüfen. Beim Löschen von CSS NIE eine ganze Selektorliste entfernen, nur
     weil EIN Selektor tot ist — nur den toten Teil.
   - Bei Umbauten ohne Verhaltensänderung: alte Fassung (`git show HEAD:…`) in einen Unterordner
     von `.claude/` legen, beide mit denselben Daten laden, gerenderte Ausgaben vergleichen.
     Die CSP verbietet `eval` — Prüfskripte als `<script src>` (gleicher Ursprung) einhängen.
   - `exportData` im Vorschau-Browser speichert eine Datei im Projektordner — danach löschen.
5. **Updates greifen erst nach dem ZWEITEN App-Neustart.** Einstellungen → „App“ zeigt „Aktuell: Version N“ (was gerade
   läuft) und „Auf GitHub: Version M“ (`renderAppVersion`, v690); das Symbol daneben (`updateJetzt`) holt die neue Version, ist sie schon da, sagt es das nur.
   Bei Fehlermeldungen zuerst die Version abfragen.

## Nützliche Befehle
```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e 'try{ new Function(readFile("app.js")); print("OK") }catch(e){ print(e) }'
python3 -c "s=open('style.css').read(); print(s.count('{'), s.count('}'))"
grep -n "fittrack-v" sw.js
```

---

## Sprache in der Oberfläche

- **Plan** (Zeitraum) · **Gymtag** (Trainingstag, Vorlage bzw. Kopie im Plan) · **Gym Session(s)**
  (absolvierte Krafteinheit, seit v519 überall, auch Einzahl). Laufplan-Detail: „Läufe". „Trainingsplan" heißt in der UI seit v637 überall „Gymplan".
  Im Code heißt es weiter „Einheit"/`workout`. „Workout" und „Ruhetag" kommen in der UI NICHT vor:
  „Kein Gym"/„Kein Lauf" (kurz), „Kein Gym geplant"/„Kein Lauf geplant" (lang).
- Tableiste: **Übersicht · Training · Plan**. Training-Seiten **Gym · Laufen**, Plan-Seiten
  seit v643 im Schalter ebenfalls **Gym · Laufen** (die Seiten selbst heißen weiter Gymplan/Laufplan),
  im Health-Bereich folgen auf dieselbe Übersicht **Herz · Schlaf · Stats** (v645). Seit v572 zeigen die drei Tabs im Kopf statt eines Titels das Symbol
  ihres Tabs aus der Tableiste (`.ph-tab-titel`/`.ph-tab-ic`, seit v573 38.4px weiß); der Name steht nur noch
  für Screenreader (`.sr-only`, `#wo-h1-text`, `#plans-h1-text`). Im Tab Training folgt es seit v680
  dem Seitenschalter (Hantel/Läufer, `renderWorkoutsScreen`). Vollbildseiten behalten Titel.
- Dezimaltrenner ist der **Punkt** (kein `toLocaleString('de-DE')` für Zahlen). `fmtVol` liefert
  ab 1000 kg Tonnen inkl. Einheit. Pace-Format `5'54'' /km` (`fmtPace`, erst auf ganze Sekunden
  runden).

---

## Architektur

### Daten & Speicher
- `const DB = {…}` kapselt `localStorage`. Lesen/Schreiben über `_speicherLesen(key, leer)` /
  `_speicherSchreiben(key, wert)`; Letzteres ruft `markLocalChange()` (Drive-Sync) und
  `_entwurfPruefen()`. Ohne Sync-Anstoß bewusst: `saveActive` (laufende Session), `saveRuns`.
- Wichtige Keys: `ft_plans`, `ft_trainingdays`, `ft_exercises`, `ft_workouts`, `ft_active`,
  `ft_runplans`, `ft_runs_cache`, `ft_races`, `ft_manual_days`, `ft_run_favs`,
  `ft_koerpergewicht`, `ft_trash`. Reine Anzeige-Einstellungen (`ft_glas`, `ft_ex_chart_modes`,
  `ft_rueckblick_zu`) gehören NICHT in die Sicherung.
- Zeitspannen nur über `TAG_MS` / `WOCHE_MS` — aber NIE als Wochen-/Tagesgrenze (`von + WOCHE_MS - 1`
  geht bei der Zeitumstellung um eine Stunde daneben): Wochenende über `_wochenEndeMs(mo)`, Planwoche
  über `_planWocheNr`, letzter Plantag über `_planEnde(start, wochen)`, Tagvergleich über `_dayKeyOf`.
- Namen und Notizen im Markup immer durch `escapeHtml`. Aktuelle Seite neu zeichnen ohne Wechsel:
  `_seiteZeichnen(currentScreen)`.
- `getEx(id)` ist gegen den Rohtext von `ft_exercises` zwischengespeichert (`_exNachId`) — das
  gelieferte Übungsobjekt NICHT verändern, sondern Liste holen, ändern, `DB.saveExercises`.
- Einmal-Migrationen (`migrate*`, Merker `ft_*_v1` usw.) und `DEFAULT_PLAN`/`DEFAULT_WEEKPLAN`
  bleiben: `driveApplyCloudData` ruft die Migrationen erzwungen für alte Sicherungen auf.
- Tabellen wie `OVERLAY_SCREENS`, `PLANS_SEITEN`, `ARCHIV_SEITEN`, `SEITEN_LEISTE` stehen weit oben;
  Einträge, die Zustand lesen, sind **Funktionen** (sonst temporale Todeszone von `let` weiter unten).
  Aus demselben Grund ist `_entwurf` ein `var`.

### Gympläne und Gymtage (Modell seit v460)
- **VORLAGE** = Gymtag in `ft_trainingdays` OHNE `planId` (`_istVorlage`); nur Vorlagen stehen auf
  der Seite „Gymtage". **PLAN-KOPIE** = Tag MIT `planId` (Besitzer) und meist `vorlageId`.
  Jeder Plan hat eigene Kopien (`_tagKopieren`); Änderungen am Plan wirken nicht in andere Pläne.
- Ein Plan besteht GENAU aus den Tagen seines Wochenplans (`saveWeekPlanDay` → `_wochenplanSetzen`
  → `_planKopienAufraeumen`); eine Kopie ohne Wochentag fliegt raus, außer eine Session zeigt auf
  sie. Eine aussortierte Kopie derselben Vorlage wird beim erneuten Wählen WIEDER eingesetzt.
- Reihenfolge im Gymplan-Detail: Gymplandaten · Gymkalender · Wochenplan ·
  Wochenvolumen. Archivieren und Löschen sind seit v569 quadratische Knöpfe rechts in der
  Titelzeile (Gym- und Laufplan, `.plan-archiv-knopf` gefüllt = archiviert über
  `_archivKnopfSetzen`, `.plan-loesch-knopf` rotes Symbol); der Abschnitt „Aktionen" ist weg.
- Plan-Detail: Chips „Wochentage" (`plan.wochentage`, `toggleGymWochentag`), darunter „Wochenplan"
  mit einer Zeile je gewähltem Tag; Tipp öffnet `openGymtagWahl(i)` („In diesem Plan" / „Weitere
  Gymtage" / „Kein Gymtag"). Abschnitt „Wochenvolumen" (`renderPlanVolumen`).
- Gymtage werden NUR in ihrer Detailansicht bearbeitet (`renderLibDayDetail`). Einzige Ausnahme:
  `syncSetCountsToPlanDay` übernimmt beim Beenden die trainierte Satzanzahl.
- **Rest Weeks** (v559): `plan.restWeeks = [Planwoche, …]` (1-basiert ab dem Montag der
  Startwoche, wie „Woche N / M"). Geprüft über `_istRestWoche(plan, datum)` / `_planWocheNr`.
  In einer Rest Week ist kein Gymtag geplant — eingebaut in `getCurrentWeekDays` (Feld
  `restWeek`), `getWeekStatus`, `getWeekStreak` (überspringt, bricht nicht ab), `_calPlanInfo`
  (`rest: true`), `_calPlanStand`, `_kombiTage`, `buildPlanCard` (laufende Woche), rote Wochen,
  Ø-Wochenvolumen (`rest` in den Wochendaten). Knopf/Fußzeile/Wochenkarte sagen „Rest Week",
  im Kalender steht „Rest" unter dem Gym-Balken (`.cal-rest`). Einstellen im Gymplan-Detail über
  die Chip-Reihe „Rest Weeks" unter „Wochentage" (`_restWochenZeichnen`, `toggleRestWoche`,
  `.rw-reihe`, Chips `.lp-tagwahl` „W1 … Wn", sieben je Zeile). Wochenzählung und
  Planende bleiben unverändert. Laufpläne haben eigene Rest Weeks (v568, siehe Laufen) — dort
  bedeuten sie etwas anderes. Neue Stellen, die „geplant" für Gym
  rechnen, MÜSSEN `_istRestWoche` beachten.
- Gymtag hat Muskelgruppen (`day.muscles`, Reihenfolge `MUSCLE_ORDER`, nicht aus Übungen abgeleitet).
- **Entwurf** in Gym-/Laufplan-Detail bestehender Pläne: Alles speichert sofort, der Stand beim
  Öffnen wird gemerkt (`_entwurfBeginnen`); Leiste „Speichern / Änderungen verwerfen"
  (`entwurfSpeichern`, `entwurfVerwerfen`), Nachfrage beim Verlassen. Neue Pläne (`_neuePlaene`)
  starten ohne Entwurf.
- Zeiträume rechnen in **Kalendertagen inkl. erstem und letztem Tag** (`_planHatBegonnen`,
  `_planIstVorbei`, `_calLokalTag`). Gymplan speichert UTC-Mitternacht, Laufplan lokale
  Mitternacht — nicht halb angleichen. Laufplan-Datum nie per `toISOString()` zurücklesen.
- Beendete Pläne wandern von selbst ins Archiv (`autoArchivBeendetePlaene`, einmal je Enddatum);
  archivierte Gympläne frieren ihre Tage in `archivedDays` ein.
- `getActivePlan()` / `getCurrentWeekDays()` in Anzeigepfaden nutzen — `DB.getPlan()` fällt ohne
  Plan auf `DEFAULT_PLAN` zurück (Phantom-Tage).
- Gleichnamige Gymtage sind technisch harmlos (alles über Ids); neu entstehende bekommen „(2)"
  (`eindeutigerTagName`).

### Gym Sessions
- `pe.sets = [{reps, weight}]` (weight String). Start: Anzahl aus dem Gymtag, Werte aus der letzten
  Session (`buildSetsForExercise`, `displaySetsForPe`, `getLastExData`).
- `wo.dayIdx` (0=Mo…6=So) beim Start setzen, lesen über `woDayIdx(wo)`. Wochentag NIE über
  `weekPlan.findIndex(planDayId)` bestimmen. Freies Training: `planDayId === null`.
- Unterstützte Übungen (`ex.assisted`): gerechnet mit bewegter Last = Körpergewicht − Unterstützung
  (`satzKg`, `wo.bw` je Session, `_bwVon`).
- Verschobene Sessions (an anderem Tag derselben Woche) decken ihren Plantag ab, Zuordnung über
  `planDayId` (`_verschobeneZuordnen`, `_calGymVerschiebungen`).
- Nur in der Session hinzugefügte Übungen tragen `zusatz: true` (`addExToWorkout`) — der Abgleich mit
  dem Gymtag (`syncActiveWorkoutWithPlanDay`) lässt sie stehen.
- Gespeichert werden NUR abgehakte Sätze (v633, `_abgehakteUebungen`); übersprungene Übungen fallen
  weg. Ohne abgehakten Satz kein Speichern. Für die Satzanzahl des Gymtags zählen offene Sätze mit.
- Satzpause startet immer bei 1:30 (`REST_DEFAULT_SEC`), nur wenn danach noch ein Satz offen ist.
  Ende: Vibration (nicht auf iOS), WebAudio-Ton, Meldung.
- Bestleistung wird gefeiert, sobald die Übung komplett abgehakt ist (`celebratePR`).
- Löschen: `withUndo` (6 s Rückgängig, nimmt nur die Aktion selbst zurück, `_umkehren`, v637) + Papierkorb `ft_trash` (30 Tage).

### Laufen
- Gelaufene Einheiten kommen NUR aus Leonards Google-Tabelle „Workout Data" (`RUN_SHEET_ID`,
  nur lesen, Spalten über die Kopfzeile). Zwischenspeicher `ft_runs_cache`, nicht in der Sicherung.
  „Hochintensives Intervalltraining" zählt mit (`istHiit`, `art: 'hiit'`).
- Anmeldung über das gemeinsame Google-Konto (`googleHolen(RUN_SCOPE)`, siehe „Google-Konto“).
  `sheets.googleapis.com` MUSS in der CSP (`connect-src`) UND in `NO_CACHE_HOSTS` (sw.js) stehen.
- Abruf nur über „Aktualisieren" (Einstellungen → Google und Daten → Laufdaten) bzw. die Laufknöpfe
  (`runLaeufeLaden`) — und seit v642 (Leonard: „Ja, automatisch“) beim App-Start über die Health-Welt, die
  die Tabelle dann ohnehin liest. KEIN eigener automatischer Abruf in FitTrack, KEINE Kopplung an den
  Drive-Sync (beides zurückgenommen — nicht ohne Frage wieder einbauen).
- Laufplan `{ id, name, notes, startDate, endDate, runDays:[0..6], archived, raceDate,
  units:[{week, dayIdx, km, minutes, note, skipped}] }`; Datum einer Einheit wird gerechnet
  (`runEinheitDatum`). Geplant werden die Läufe seit v566 in der Fußzeile des Laufkalenders im
  Laufplan-Detail (`lcal`): Tipp auf einen Tag → Läufe seiner Woche (`_lcalFussHTML`, Zeilen
  `_lpEinheitHTML` mit km/min/Notiz/Längenbalken), Pfeile `lcalWocheSchritt` oder Wischen
  (`_lcalWischEinrichten` → `_laufWochenWischEinrichten`), Woche im Kalender `.wk-hl`
  (`_lcalWocheZeigen`). Speichern ohne Neuaufbau (`setRunUnit` → `_lpEinheitenNachziehen`).
  Seit v616 ist der Wischbereich der Fußzeile 6px je Seite breiter und jede Wochenseite hat 6px
  Rand mit `overflow-x: clip` — der um 6px überstehende Balken des gewählten Tags blieb sonst am
  Rand der Nachbarwoche sichtbar.
  Der Abschnitt „Läufe" samt Auf-/Zuklappen ist entfallen.
- **Rest Weeks im Laufplan** (v568): `runPlan.restWeeks`, Chips „W1 … Wn" unter „Lauftage"
  (`_lpRestWochenHTML`, `toggleRunRestWoche`). Eine Rest Week ist beim Laufen eine Woche mit
  REDUZIERTEN km, nicht ohne Lauf — die Markierung ändert an der Planung nichts (Läufe bleiben
  geplant, zählen in Kennzahlen und Wochenkilometer). Sichtbar: „Wn" in der Tabfarbe, „Rest"
  unter dem Lauf-Balken in allen Kalendern (`.cal-rest.lauf`), Kopf der Fußzeile
  „Woche N · Rest" in der Tabfarbe. Reihenfolge Laufplan-Detail:
  Laufplandaten · Laufkalender · Geplante · Gelaufene Wochenkilometer (Archivieren/Löschen im
  Kopf, `runPlanArchivUmschalten`, `deleteRunPlan(editingRunPlanId)`). Geplante Tage nur innerhalb der Laufzeit (`runGeplanteTage`).
  Herzfrequenzzonen sind seit v470 überall entfallen.
- Vorgezogene/nachgeholte Läufe: `runVerschiebungen(mo)` paart Läufe mit offenen Plantagen
  (nur Plantage vor heute). Übersprungene Läufe (`unit.skipped`, `openRunSkip`) sehen aus wie
  verpasste (rot), zählen aber als geplant.
- Wettkämpfe: `ft_races` = `{date, name}` (Getter sortiert aufsteigend) plus `plan.raceDate`.
  Werte kommen aus dem Lauf des Tages. Vollbildseite mit Liste/Zeitstrahl.
- Favoriten `ft_run_favs` (Stern in `showRunDetail`, Seite „lauf-favoriten").

### Strichmännchen im Übungskatalog (v597)
- Jede Katalogzeile zeigt links eine kleine, laufende Figur (`svg.ex-fig`); Tipp öffnet
  `#modal-figur` (groß, Ziehen dreht; seit v601 ohne Ansichtsknöpfe).
  Stil „Gliederpuppe“ (graue runde Glieder), trainierte Abschnitte in den `MUSCLE_META`-Farben,
  Hantel/Gerät und Umgebung (Bank, Stange, Barren, Polster, Fußplatte) mitgezeichnet.
- KEINE Bilddateien: `FIG_BEWEGUNG` = 40 Bewegungsmuster (Stand v604) mit 2–3 Stellungen in 3D (`f(opt)`),
  gezeichnet live in `figSVG` (Projektion, Tiefensortierung); `_figAusschnitt` schneidet das Bild
  zu (klein: um alle Stellungen; Blatt: um alle Drehungen). Standardübungen über `FIG_STANDARD`,
  eigene über `ex.bewegung`/`ex.geraet`/`ex.bank` (Dialog „Übung bearbeiten“, Vorschlag aus dem
  Namen `figBewegungVorschlag`, `figDialog*`). Ohne Muster: neutrale Figur + „Bewegung wählen“.
- EINE Animationsschleife (`_figSchleife`, ~30 fps), läuft nur solange Katalog, Blatt oder Dialog
  offen sind, zeichnet nur sichtbare Figuren (IntersectionObserver).
- Seit v598: Drehen in alle Richtungen (waagerecht = Drehung, senkrecht = Neigung ±89°,
  `figSVG(e, t, blick, neigung, fein)`); im Blatt dreht sich die Figur
  von selbst im Uhrzeigersinn (12°/s, steht beim Festhalten). Gewichtsturm mit sich hebendem
  Block bei Kabelzug und Maschinen, Hebel mit Polster bei Beinstrecker/-beuger, Schlitten-Schienen
  bei der Beinpresse. Kabelrolle wählbar (`ex.kabel` oben/mitte/unten, nur gespeichert, wenn sie
  von der natürlichen Höhe abweicht, `_figKabelStandard`), einarmig bei Mustern mit `einarm`
  (`ex.einarmig`; linker Arm hängt, nur rechte Hand trägt Gerät).
- Seit v599: Ausführungsvarianten je Muster (`varianten`, `ex.variante`, Dialogfeld „Ausführung“;
  bisher Latzug vor die Brust / hinter den Kopf), Seitlage über `rolle` (Seitstütz: Stellung
  bauchab bauen, dann um die Längsachse gerollt), `nurRechts` (Seitbeugen: Gerät nur rechts).
- Seit v600/v602: Bewegungsliste im Dialog nach Muskelgruppe gefiltert (`_figBewegungsListe`:
  AUSSCHLIESSLICH Muster der Gruppe; bei Bizeps/Trizeps innerhalb „Arme“ nur, was diesen Muskel
  einfärbt; eine gewählte Bewegung außerhalb steht unter „Gewählt“). Waagerechtes Ziehen dreht gespiegelt (nach rechts
  ziehen = Blickwinkel steigt). Bewegungsnamen ohne Klammerzusätze.
- Seit v601: Im Blatt zeichnet `figSVG` mit `fein` — jede Linie in ~9er-Stücke zerlegt und
  einzeln nach Tiefe sortiert, damit sich Glieder, Bank und Hantel beim Drehen nicht plötzlich
  falsch überlappen. Kleine Figuren bleiben grob (Leistung). Katalogzeilen und Übungsauswahl
  ohne den farbigen Streifen links (`.ex-item-stripe` entfernt).
- Seit v606 (Leonard-Vorlage): Körper als KETTEN (Rumpf mit Schultern/Hüfte, je Arm, je Bein) —
  jede Kette erst ganz schwarz umrandet (`UMRISS` 3 im Blatt, 7 klein), dann gefüllt, dann
  plastisch schattiert (dunkler Streifen rechts unten, heller Streifen links oben). Keine Ringe an
  Ellbogen/Knie; Ketten werden untereinander nach mittlerer Tiefe sortiert, Geräte und Umgebung
  weiter in feinen Stücken. Kopf mit Kontur und Glanzpunkt. Vollansicht: dunkle Bühne
  (`.figur-buehne`, Verlauf mit Lichtkegel), Bodenraster 160×160 auf dem Boden (dreht/neigt mit),
  dunklerer Schatten, hellere Hanteln (`HANTEL`).
- Seit v608: KEINE plastische Schattierung mehr (nur Kontur + Füllung, Kopf ebenso).
  Gelenke (`_figGelenke`): Gliedlängen fest (Mittel über alle Stellungen), Hand/Fuß schwenkt im
  Bogen um Schulter/Hüfte (steht er still, bleibt er stehen; steht Ellbogen/Knie still, schwenkt
  nur das Endglied), Ellbogen/Knie per zweigliedriger Kette, Beugerichtung aus beiden Stellungen
  (kein Umklappen). Reihenfolge der Ketten: nach der Tiefe an den Stellen, wo sie sich im Bild
  WIRKLICH überdecken (Ansatz an Schulter/Hüfte zählt nicht; ohne Überdeckung liegt das Glied
  über dem Rumpf); Kopf, Bank, Geräte ebenso gegen die überdeckte Kette. Reverse Flies mit
  Ausführung „Vorgebeugt“/„Stehend“/„Sitzend“ (Vorschlag bei „stehend“/„standing“, „sitzend“/
  „seated“, Gerät Maschine → sitzend).
- Seit v609: Variante „sitzend“ über `_FIG_SV` + `_figSitzend` (Oberkörper/Arme 40 tiefer, Beine
  rechtwinklig) und `_figSitz(lehne)` bei Drücken über Kopf, Seitheben, Frontheben, Curl,
  Trizeps über Kopf, Wadenheben (eigene Stellungen); Standard bleibt „Stehend“. Neue Bewegung
  `brust_rudern` (Rudern auf der Schrägbank, Vorschlag „chest supported“, „Rudern“ + „schräg“/
  „incline“ — steht im Vorschlag GANZ VORNE, sonst greift „bank“ → Drücken liegend).
  Trizeps über Kopf am Kabel: Turm HINTER der Figur (`anker` z −80, `turm` z −14).
- Seit v610: JEDE Bewegung, die es an einer Maschine gibt, hat „Sitzend“ (`_FIG_SITZ`,
  `_figSitzMitLehne`): zusätzlich Brustdrücken, Fliegende, Schulterziehen, Trizeps drücken, Dips,
  Rudern, Beinbeuger, Crunch, Rückenstrecker. Titel ohne Lage („Brustdrücken“, „Fliegende“,
  „Beinbeuger“, „Dips“, „Rudern“, „Trizeps drücken“) — die Lage steht in der Ausführung.
  Gerät „Maschine“ (Namensvorschlag oder Wahl im Dialog, `figDialogGeraet`) → „Sitzend“;
  Bankwinkel nur bei liegend sichtbar. Bereits sitzend gebaut: Latzug, Rudern am Kabel,
  Beinpresse, Beinstrecker. Bewusst ohne: freie Übungen ohne Maschinenform (Kniebeuge,
  Kreuzheben, Klimmzug …).
- Seit v611: Figuren ÜBERALL, wo Übungen stehen. `figKleinHTML(exId, cls)` liefert nur die leere
  Hülle (`svg.ex-fig[data-ex]`, Tipp → `oeffneFigur`, `stopPropagation`); eingerichtet wird von
  selbst über einen MutationObserver (`_figAutoEinrichten`, `_figEinrichten`, Ausschnitt-Speicher
  `_figAusschnittSpeicher`) — Renderer müssen nichts aufrufen. Die Schleife läuft, solange eine
  Figur im Bild ist (IntersectionObserver + `getClientRects`), egal auf welcher Seite.
  Übungskarten (`.aex-v2`, Session und Gymtag-Detail): Figur 50px statt Nummernkreis, Nummer als
  Abzeichen oben links (`.aex-fig-huelle`, Zustände offen/erledigt wie vorher). Listen mit
  `.liste-fig` (40px) links vor dem Namen: Rückblick/Gymtag-Vorschau (`.hd-zeile`), „Übung
  hinzufügen“ (`.sheet-item.mit-fig`, ohne Farbstreifen), PR-Liste (`.pr-v2-row.mit-fig`),
  Zusammenfassung (`.sum-pr-row`). Die große Bestleistungs-Karte bleibt ohne Figur.
- Seit v612: Großansicht (`#modal-figur`) wird beim Öffnen ans Ende von `body` gehängt (liegt
  so über jedem anderen offenen Blatt), startet mit 20° Blick von oben, dreht sich von selbst,
  bis man sie anfasst (`_figAngefasst`, beim nächsten Öffnen zurückgesetzt), helle Bühne
  (heller Verlauf, Raster dunkel 10 %, Schatten 13 %, Hanteln wie klein). Die dunkle Bühne aus
  v606 ist damit ersetzt.
- Seit v617: In die Reihenfolge der Ketten zählen auch die Stücke am Schulter-/Hüftansatz, sobald
  sie mehr als 6 vor oder hinter dem Rumpf liegen; jede Stimme wiegt nach dem Tiefenunterschied
  (bis 20). So liegt von der Seite der hintere Arm (und das hintere Bein) hinter dem Rumpf; bei
  fast gleicher Tiefe (Schultern von oben) gilt weiter „Glied über dem Rumpf“.
- Seit v618: An der HÜFTE zählt der Ansatz nie mit (Flag `huefte`) — die Beine liegen dort wie
  früher über dem Rumpf (kein rundes Ende des Hüftstücks über dem hinteren Bein). Bänke, Polster,
  Stangen/Barren, Hebel, Fußplatten, Gewichtsturm und Kabel tragen `hinten` und werden IMMER vor
  der Figur gezeichnet (liegen also dahinter); Hanteln, Scheiben und Griffe in den Händen
  sortieren weiter nach Tiefe.
- Seit v619: Körperbau neu (Leonard-Mockups). Schultern NUR als runde Kugel am Armansatz (Ende der
  Armkette, Breite 19, `kugel`, hellblau wenn Schultern trainiert, sonst grau; einarmig links
  grau), KEIN Schulterbalken und KEIN waagerechtes Hüftstück mehr (`_FIG_SEG` behält sie, `figSVG`
  überspringt `schulter`/`huefte`). Oberarm nur Bizeps/Trizeps farbig („shoulders“ am Oberarm →
  Kugel). Rumpf in zwei Hälften: Brust (oben) färbt nur `chest`, Bauch (unten) nur `core`,
  Rücken beide — Trennung NUR über die Farbe, keine Linie.
- Seit v620: Die Schulterkugel ist kein Kettenstück mehr, sondern `kette.kugel` mit eigener
  Kontur: Sie wird VOR der Armkette gezeichnet (Arm liegt darüber), außer der Oberarm zeigt
  deutlich vom Betrachter weg (Tiefenanteil der Richtung Schulter → Ellbogen > 0.15) — dann
  danach (Kugel vorne). Seit v621 beginnt der Oberarm am RAND der Kugel (8 vom Schulterpunkt
  entlang Schulter → Ellbogen), nicht in ihrer Mitte.

### Zwei Bereiche, je eigene Übersicht (v645/v649)
- EIN Tab `#screen-overview` zeigt je nach Bereich `.ov-health` (Startseite: Belastungswarnung · Ziele ·
  ausklappbar Zielerreichung und Muster) oder `.ov-fit` (Rückblick · Diese Woche · Heute · Trainingskalender). Der
  Bereichsschalter (EKG | Hantel, `.welt-schalter`) steht seit v649 wieder in der TITELZEILE, die Übersicht hat
  keinen Seitenschalter unten. Startbereich ist Health, mit laufender Gym Session FitTrack.
  `weltWechseln` (`_welt`) zeichnet die Übersicht neu (verdeckt fehlen Breiten) und bestimmt, welche Tabs folgen: `TAB_ORDER` = `TABS_FIT` oder `TABS_HEALTH`
  (`overview`, `herz`, `schlaf`, `training`). Wer einen Tab des
  anderen Bereichs öffnet, wechselt von selbst mit (`_weltFuer`).
- `#screen-health` enthält EINEN Rahmen (`health/?eingebettet=1`), der DREI Seiten breit ist (Herz, Schlaf,
  Stats nebeneinander). **Gewischt wird nur in FitTracks `#tab-container` (v646)**; Rastpunkte sind die drei
  `.h-rast`, `#screen-health` selbst rastet nicht und ist kein Scrollbereich. Im Rahmen darf es KEINEN
  seitlichen Scrollbereich geben: zwei ineinander blockierten auf dem iPhone das Wischen (v645). Tableiste,
  Verläufe und Zeitleiste stellt FitTrack. **Rahmen nie im DOM verschieben** (lädt neu). Die Tabs des
  anderen Bereichs liegen `position: absolute` und unsichtbar dahinter (`html.welt-health`).
- Direkter Zugriff (gleicher Ursprung): `hccUebersicht` im Rahmen (`ziele`, `detail`, `passiv`, `seite`,
  `zeigen`, `verlassen`); HCC ruft `renderZiele()` und zeichnet Warnung (`#ov-warnung`), „Zielerreichung“ und Muster
  (`#ov-mehr`) sowie die Zeitleiste (`#zeitleiste`, für Übersicht und alle drei Tabs) selbst in FitTracks Seite.
  Gemeinsames CSS: `health/karten.css` (lädt FitTrack VOR `style.css`), Variablen dafür an `.hcc-teil`.
- **Zeitleiste in der Übersicht von Health (v647):** ausgeblendet, bis ein Tipp auf den blanken Hintergrund sie holt
  (`html.zl-an`, `initZeitleisteTipp`), der nächste (oder ein Tipp auf das Haus-Symbol) schickt sie weg. In FitTracks Übersicht gibt es sie nie. Verlassen der Übersicht setzt zurück. In Herz,
  Schlaf und Stats ist sie immer sichtbar. „Stats“ öffnet immer mit dem aktuellen Jahr (`_statsStart`). Bereiche seit v669: 7T · 1M · 3M · 6M · Total (bis v669 „Y“), dazu YoY und „Y“ (v671, statt je Jahr ein Knopf: immer das aktuelle Jahr, frühere über ‹; 12M und 24M entfernt).
- `health/takt.js` leitet den Bildtakt an FitTrack um: Safari drosselt rAF in Rahmen ausserhalb des Bildes.
- **Tab „Stats“ (v650):** zwei Seiten über den Seitenschalter: Gym (Trainingsvolumen · Volumen pro Muskelgruppe · PRs &
  Bestleistungen · Letzte Gym Sessions · Einblicke) und Laufen (Laufstrecke · Pace · VO₂max · Einblicke; Einblicke seit v688 auf
  beiden hinter dem Ausklapp-Knopf, Gym ab 3 Gym Sessions: `gymInsights` in HCC, Daten aus `statsGymDaten`), in jeder Breite ein Diagramm pro Zeile (v651). Die frühere Vollbildseite „Stats“ im Plan-Tab ist entfernt. HCC zeichnet, der Inhalt der drei Gym-Karten
  kommt aus FitTrack (`statsGymTeile`, `muskelKarteHTML`, `prHTML`); Tipps laufen über `data-ft` →
  `statsTipp`. Nur Muskelgruppen und Trainingsvolumen folgen dem Zeitraum. Die Gym-Seite geht auch ohne Anmeldung
  (`statsOhneDaten`; was dort gebraucht wird, muss in `health/app.js` VOR der großen IIFE stehen). Figuren im Rahmen laufen nur
  bei offenem Tab (`figurenEinrichten`).
- **Karte „Ziele“** (`renderZiele`): Zeilen Puls · HRV · Schlaf · Sport (v650, vorher Emojis; zentriert seit v657, in der Farbe ihrer Kreise `--zi-f` seit v654), Kreise 30px (v646), seitlich
  8px Polster. Trainingszeile der laufenden Woche aus `_kombiTage` (Plan und Sessions), vergangene Wochen nur
  Absolviertes, ab 1M Füllkreise. „Sport“ = Filter Trainings-/Gym-/Laufwoche (seit v649 nur für diese Karte). Tipp auf
  einen Tag klappt seine Werte auf (künftige Tage reagieren nicht), „Heute“ folgt ihm seit v649 nicht mehr. Ohne
  Gesundheitsdaten bleibt die Karte bedienbar; `ft_ziele_cache` überbrückt das Laden (nicht in der Sicherung).
- **Trainingsziel (v645, heisst in „Ziele“ und „Zielerreichung“ seit v651 „Sport“; „Training“ bleibt überall sonst):** 3 Tage mit Gym und/oder Lauf je Woche Mo–So. Ab dem 3. Trainingstag gilt es für
  ALLE Tage der Woche als erreicht. Nicht mehr „letzte sieben Tage“.
- Nachrichten (`postMessage`, Feld `fittrack`): Liste im Kopf des Blocks „ZWEI BEREICHE“ in app.js.
- Google verweigert die Anmeldung im Rahmen — FitTrack meldet an und schickt den Zugang als 'token'.
- Der Rahmen wird mit der 115-%-Anzeige mitvergrößert (HCC sieht 326px Breite); HCC gleicht
  das mit `html.eingebettet` aus (`--skala: 1.15`, Schriftstufen wie FitTrack, kein
  Schleier-Abstand, Titelzeile auf FitTrack-Höhe). Gleicher Ursprung = gemeinsamer
  `localStorage` (FitTrack `ft_*`, HCC `hcc_*`/`g_*` — keine Überschneidung; FitTrack sichert
  nur seine eigenen Schlüssel).
- Transparenzmodus gilt für BEIDE Bereiche (v627): HCC liest `ft_glas` (gemeinsamer
  Speicher), Umschalten (nur noch in FitTrack) schickt 'glas' {stufe} an HCC. Verglichen wird mit der ANGEZEIGTEN Stufe (Klassen `glas`/`glas-voll`), nicht mit dem
  Speicher — der steht schon auf dem neuen Wert. Kopfknöpfe, Tab-Symbol (38.4px, Haus) und
  Abstände der HCC-Titelzeile sind seit v627 1:1 die von FitTrack.
- Seit `hcc-v257` (17.12.2026, nur HCC geändert): Kartentitel der Health-Welt stehen wie
  FitTracks Abschnittstitel über der Karte (Großbuchstaben, weiß), die Tableiste folgte bis v676 dem
  Transparenzmodus.
  Seit `hcc-v258`: Legenden rechts neben dem Kartentitel (gekürzt, wenn nötig), keine
  Zwischentitel mehr in den ausgeklappten Einblicken.
- Seit `hcc-v259` (17.12.2026): Karte „Trainingsvolumen“ im Tab Training der Health-Welt unter
  „Laufstrecke“ — HCC liest dafür `ft_workouts`, `ft_exercises`, `ft_koerpergewicht` (nur lesen)
  und rechnet wie `calcVolume`. Wer die Volumenrechnung oder das Format dieser Schlüssel in
  FitTrack ändert, muss `fitTrackGymTage()` in HCC mitziehen.
  Seit `hcc-v266` (23.12.2026) zählt auch HCCs Trainingsziel „3× pro Woche“ die Gym Sessions mit
  (`gymTage()` in HCC: `ft_workouts` mit `duration` in Sekunden, dazu `ft_manual_days`), je Tag einmal.
  Seit `hcc-v260` als Verlauf in HCCs Tabfarbe; „Trainingszeit“ und alle Median-Zeilen sind
  in der Health-Welt entfallen. Seit v629 gibt es das Volumen NUR noch dort (FitTracks
  „Volumenentwicklung“ auf der Stats-Seite ist entfernt).
- **Linienstärke in beiden Welten (v629/hcc-v262):** Datenlinien 3px (Chart.js-Standard, wie
  „Ruhepuls & HRV“), gestrichelte Ø-/Ziellinien 1.5px. Neue Diagramme: `borderWidth` weglassen.
- Tabfarben der Health-Welt bleiben HCCs eigene (Herz, Schlaf, Training) — Leonard-Entscheidung
  17.12.2026, keine Angleichung an FitTrack. Nur die Übersicht hat in beiden Welten FitTracks Farbe.
- **Ein Service Worker, eine Version (v639):** `sw.js` hält auch `health/…` vor (samt Chart.js 4.5.0;
  FitTrack nutzt 4.4.1). JEDE Änderung in `health/` braucht deshalb das Hochzählen in `sw.js`. Beim
  Aktivieren löscht er nur `fittrack-…`-Caches. Reste der alten App (Service Worker
  `/health-dashboard/`, `hcc-v…`-Caches) räumt app.js beim Start weg; `hcc_*` im Speicher bleibt.
- **Schutzregel (CSP) der Health-Welt (v639):** strenger als FitTracks — kein Skript im Markup
  (`onclick` geht dort NICHT, Listener nehmen), Verbindungen nur zu Tabelle und Import-Skript. Neue
  Adressen in `health/index.html` UND `NO_CACHE_HOSTS` (sw.js) eintragen.
- **Altes Repo `health-dashboard`** ist seit dem 23.12.2026 gelöscht (durch Leonard; Repo und Seite
  antworten mit 404). Der Ordner `../Health Dashboard` ist die EINZIGE Kopie mit dem vollständigen Verlauf
  (316 Commits) — nicht löschen, dort nichts mehr ändern.
- **Trainingstabelle gemeinsam (v641, Etappe 4):** Wer „Workout Data“ liest, schickt
  sie der anderen Welt ('trainingstabelle' {werte, gelesen}): `trainingstabelleTeilen()` in HCC →
  `runTabelleUebernehmen` in FitTrack; `runLaeufeLaden` → `_gestartet.training` in HCC. Seit v642 auch, wenn
  HCC beim Start von selbst lädt; FitTrack zeichnet dann nur bei neuen Läufen neu, die Seite „Gym“ nie.
  FitTracks Sicherung enthält bewusst keine Daten aus der Health-Tabelle.
- Lokal testen: `/.claude/health-test.html?tage=900` füllt `hcc_daten_v3`, danach zeigt auch der Rahmen in
  FitTrack diese Daten. Nachher `hcc_*`, `g_*` aus dem Speicher löschen.

### Google-Konto (v640)
- EINE Anmeldung für Sicherung, Laufdaten und Health-Welt: ein Token-Client (`_googleClient`) mit beiden
  Rechten (`GOOGLE_SCOPES`), immer `prompt: ''`. Zugang holen NUR über `googleHolen(scope)`; er liegt in
  `g_token`/`g_expiry`/`g_scopes` (localStorage, ≤ 1 h, nicht in der Sicherung). `g_scopes` = was Google
  wirklich erlaubt hat (Rechte sind einzeln abwählbar). Nach 401 `googleVergessen()`.
- Beim Tipp zuerst anmelden, dann arbeiten (iOS blockiert das Google-Fenster sonst). Gekoppelt ist nur
  die Anmeldung, NICHT der Abruf der Laufdaten. „Verbindung trennen“ meldet ab und schaltet die Sicherung aus.

### Sicherung
- Drive (`driveSync`, `collectLocalData`/`driveApplyCloudData`, Format version 4). Token-Anfragen
  MÜSSEN enden (`DRIVE_TOKEN_TIMEOUT_MS`), hängende Syncs werden nach 2 min verworfen,
  Folge-Sync nur bei Änderung WÄHREND des Syncs, nach einem Fehler
  erst nach 60 s, nie bei abgelaufener Anmeldung oder offenem Konflikt (v632). Neue Daten-Stores in `collectLocalData`, `driveApplyCloudData`,
  `_snapshotStores`/`_restoreStores` UND ggf. Papierkorb eintragen.
- „Daten exportieren/importieren" nutzt seit v557 dasselbe Format; alte Dateien (`plan`) gehen noch.

---

## Navigation & Screens

- **Drei Tabs** (`TAB_ORDER`): `overview`, `workouts`, `plans` — nebeneinander in `#tab-container`
  mit CSS-Scroll-Snap. `.screen.active` steht FEST an `#screen-overview` (nur Marker) — Selektoren
  wie `#screen-workouts.active` greifen nie; `#screen-xy.screen` nehmen.
- **Vollbildseiten** über `OVERLAY_SCREENS`: `plan-detail`, `day-detail`, `runplan-detail`, `mehr`
  (Einstellungen, Zahnrad in der Übersicht), `gymtage`, `wettkaempfe`, `lauf-favoriten`,
  `exercises` (Übungskatalog). Zurück-Pfeil und Wischen vom linken Rand. Wer eine ergänzt,
  prüft die drei Stellen in `_applyTabState` (Theme, Edit-Kontext, Renderer).
  Gymtag-Detail lässt die aufrufende Seite als `.darunter` liegen.
- Knöpfe oben rechts im Plan-Tab: Gymplan → Hantel (Gymtage), Liste (Übungen),
  Archiv, „+"; Laufplan → Stern (Favoriten), Pokal (Wettkämpfe), Archiv, „+". Archiv-Knopf nur, wenn
  es Archiviertes gibt (`ARCHIV_SEITEN`, `syncPlansArchivBtn`). Seit v613 sind alle diese Knöpfe außer „+"
  in jeder Glasstufe so durchscheinend wie die Kopfknöpfe der Übersicht (`.ph-gear`: 18-%-Weiß,
  weiße Symbole, kein Schatten, Radius 12; Archiv aktiv 45 %); „+" bleibt die weiße Kachel
  (im Glas-Modus wie bisher durchscheinend). Seit v615 genauso im Übungskatalog (Filter, Alle
  ein-/ausklappen) und auf „Wettkämpfe“ (Ansichtswechsel); „+“ bleibt dort jeweils die Kachel.
- **Seitenschalter Gym | Laufen** (`#seitenleiste`, `SEITEN_LEISTE`, Training, Plan, Stats): seit v679 zwei Symbole (`SL_ICON_GYM`,
  `SL_ICON_LAUFEN`) rechts NEBEN der Tableiste, beide zusammen mittig (`.mit-schalter`, `--sl-b`).
  Kein passiver Modus mehr. Nie über einer offenen Vollbildseite (v593); schaltet an der 50-%-Schwelle des Wischs um.
- **Gym/Laufen gilt überall (v683):** `_sportTeilen(laufen)` hält `workoutsViewMode`, `plansViewMode` und `_statsSeite` gleich. Nie einzeln zuweisen;
  auch der Start einer Gym Session stellt alle drei auf Gym. Nicht gespeichert, Start immer Gym.
- **Tableiste** (`#bottom-nav`, v677, 1:1 aus der App „Kleiderschrank“, `../Clothing App/app`): schwebende Glas-Pille, aktiver
  Tab gefüllt (`--nav-akz`, Glastönung `--nav-glas`, je Tab am Theme). Verschwindet nur in den Einstellungen (v681, `body.theme-mehr`) und in Herz, Schlaf, Stats (v689), sonst nie, auch nicht auf den übrigen Vollbildseiten.
  Seit v684 IMMER klein, nur Symbole (Namen nur für Screenreader), in jeder Breite; kein Vergrössern mehr, ein Tipp auf den blanken
  Hintergrund tut nur noch in der Übersicht von Health etwas (Zeitleiste). `--nav-oben` = Oberkante, daran richtet sich alles darüber. Gleiches
  Aussehen in allen Glasstufen; die Speichern-Leiste reicht unter sie.
  Ein Tipp auf das Haus, während die Übersicht offen ist, wechselt den Bereich FitTrack ↔ Health (v690); steht dort die Zeitleiste, holt er zuerst die Tabs.
  Die Hervorhebung ist EINE Pille (`.nav-gleiter`), die per CSS zum Tab `--i` gleitet (v678, `_navMarkieren`; beim Wisch ab der
  50-%-Schwelle, folgt dem Finger bewusst nicht); alle Knöpfe müssen dafür gleich breit bleiben. Zeitleiste und Seitenschalter
  tragen seit v678 dasselbe Glas (`--nav-glas`, `--nav-akz`).
- **Keine Tableiste in Herz, Schlaf und Stats (v689):** Dort wird nur gewischt; die Tableiste fährt mit derselben Bewegung nach unten hinaus wie Zeitleiste
  und Seitenschalter (0.3 s). Die Zeitleiste (`--zg-*`; seit v687 drei Glas-Pillen: „Heute“ | ‹ Zeitraum › | Ausklapp-Knopf) nimmt die ganze Zeile, in Stats steht
  rechts der Seitenschalter mit nur der gewählten Sportart (Tipp wechselt). In der Übersicht von Health mit `zl-an` steht links davon nur das Haus-Symbol
  (v685), ein Tipp darauf holt alle Tabs. Aussehen nur über CSS an der Theme-Klasse („EINE Zeile“ in style.css), damit es dem Wisch folgt.
  Kein passiver Modus der Zeitleiste mehr.
- Farbverlauf beim Wisch (`updateBackgroundForSwipe`, v682): Ebene A bleibt IMMER deckend, nur B blendet ein — sonst scheint der helle Seitengrund durch.
- `showScreen` = harter Wechsel; `wischeZuTab` = Wischbewegung (`_tabFahrt`, Snap währenddessen aus,
  Notbremse).
- Theme je Tab über `body.theme-*` und `THEME_GRADIENTS` (Übersicht Cyan, Training Grün — seit v631 immer, das Grau
  ohne anstehendes Training ist entfernt —, Plan Kobaltblau `#172554→#2563EB` (seit v630, vorher Amber), Einstellungen Hellblau). Alle
  Vollbildseiten außer `mehr` tragen das Plan-Theme.

### ⚠️ AM WISCHEN NICHTS ÄNDERN
Ohne Gegenprüfung auf dem iPhone nichts an Tab-Wisch, Scroll-Snap oder dem Scroll-Handler von
`initTabScrollSync` ändern. Das Loslassen selbst zu führen ist ZWEIMAL gescheitert (08.09.2026) —
nicht ein drittes Mal versuchen. `#tab-container` trägt `-webkit-overflow-scrolling: auto`.
Wischen ist auf diesem Rechner nicht prüfbar. Einzige Änderung seit dem 08.09.2026: v594 — der Scroll-Handler tut
nichts, solange eine Vollbildseite sichtbar ist (`_vollbildOffen()`, eine Zeile, auf Leonards
Auftrag; iPhone-Gegenprüfung durch Leonard am 27.11.2026 bestanden). Scrollbereiche in Karten (Kalender, Wochenkarten)
brauchen `overscroll-behavior-x: contain`, keinen `transform` am Vorfahren (bricht die Geste auf
iOS ab) und das unsichtbare sticky Kind `.cal-sticky-anchor`.

---

## Was wo steht (aktueller Aufbau)

**Übersicht Health** (`.ov-health`): „Belastung" (nur falls ausgelöst; v674 Puls · HRV · Schlaf mit Abweichung) · „Ziele" (`#ov-ziele`,
`renderZiele`) · ausgeklappt über den Pfeil der Zeitleiste „Zielerreichung" und Muster (`#ov-mehr`).
**Übersicht FitTrack** (`.ov-fit`): Rückblick „Letzte Woche" (`renderRueckblick`, ab Montag)
· „Diese Woche“ (v650, `#ov-woche`, `renderOvWoche`: Wochentage mit Wochenzeichen; Tipp auf den Titel wechselt beide →
Gymplan → Laufplan, `_ovWochenFilter`, nicht gespeichert; immer so hoch wie „Heute“, 91.6px, v651)
· „Heute" (`#ov-diese-woche`, `renderUebersichtWoche`: Startblock mit Gym- und Laufknopf für
heute, Titel klappt die Tageszeilen auf) · Trainingskalender (v571;
`#ov-cal-card` in `#ov-cal-abschnitt`, einklappbar über den Titel — eingeklappt ist die Karte
ganz weg, startet zu; Kennzahl oben rechts seit v595 NUR bei laufendem Plan: die Quote der
Sportart(en) mit Plan; bleibt sie leer — kein Plan für die gezeigte Sportart, Jahresansicht —,
steht dort seit v624 der Filtername „Gym + Lauf“/„Gym“/„Lauf“ (`.cal-filter-name`, seit v625 ohne Hintergrund),
damit der Filter-Schalter `#cal-stats` antippbar bleibt). Keine Herocard mehr.

**Training → Gym**: Herocard „Heute" (`buildHeuteHero`, Knopf nennt den Gymtag, Titel klappt die
Übungsvorschau auf) · „Diese Woche" (`renderGymWoche`, wischbar über die Planwochen, Diagramm
„Wochenvolumen" per Tipp auf die Karte, offene Tage öffnen `showGymtagVorschau`). Keine
Wochenplan-Karte, keine Tagesauswahl (Hülle `#wo-week-card` und `_woWocheFahren` seit v558
entfernt). Laufende Session: `buildSessionCard`, Übungskarten `.aex-v2` (seit v590 Inhalt auf 100 % per
`zoom: 1/1.15` der Kinder in `#active-ex-list` und seit v591 `#day-ex-list` (Gymtag-Detail): Schrift 11/13/15/18, Abstände, Satz-Häkchen;
auf 110 % nur Satzfelder, Nummernkreis, Haken „Übung erledigt“, Pfeil, Notizhöhe, Knopfpolster;
Titel 19).
**Training → Laufen**: Herocard · „Diese Woche" (`laufWochenListe`, wischbar,
„Wochenkilometer").
In „Diese Woche" (Gym und Laufen) stehen die Wochenpunkte bzw. die Leiste nur in der
AUFGEKLAPPTEN Karte (Hülle `.wochen-anzeige`, fährt in `_wochenDiagrammKlappen` mit); Karten
ohne Diagramm zeigen sie nie (v578). Leere Woche: „Aktuell kein laufender Gymplan“ bzw. „… Laufplan“, wenn kein Plan
läuft (v622), sonst „Rest Week“ / „Kein Gym geplant“ / „Kein Lauf geplant“.

**Plan-Tab**: Trainingskalender des Plans · Abschnitt „Aktueller Gymplan"/„Aktueller Laufplan"
(laufender Plan, `_aktuellerPlanAbschnitt`, Karte als `.abschnitt-karte`) · künftige Pläne ohne
Titel darunter (`buildPlanCard` / `buildRunPlanCard` mit `nurPlan`) · Archiv. Läuft kein Plan,
steht seit v614 an derselben Stelle nur der Titel „Aktuell kein laufender Gymplan“ bzw.
„… Laufplan“ (`_keinPlanTitel`, `.kein-plan`, 8px bis zur nächsten Karte), auch ganz ohne Pläne.

**Einstellungen** (`#screen-mehr`, v655): drei Gruppen, eine Karte je Gruppe, keine Emojis, kurze Texte. „Google und
Daten“ (Konto · Gesundheitsdaten · Gymdaten · Laufdaten, je eigenes Aktualisieren-Symbol; „Gymdaten“ hiess bis v661 „Sicherung“ und sichert weiter ALLES) · „Training“ (Körpergewicht,
bei Bedarf „Übersprungene Übungen“) · „App“ (Version · Papierkorb · Export und Import). Zeile = `.mehr-block`/`.mehr-row`, LINKS (über `order`) der Knopf, direkt daneben der
Text (v670); Zeilen ohne Knopf (Papierkorb, Export und Import) beginnen ganz links, Aufklapp-Pfeil immer rechts (v671): `.mehr-knopf` (Symbol, dreht mit `.dreht`) oder `.mehr-textknopf`, alle gleich breit (94px, v656; auch Gewichtsfeld samt „kg“, `.kg-huelle`); Zusätzliches im Fach `.mehr-fach` darunter
(`mehrFach`, startet zu). Debug-Info, Sync-Log und Ausschalten liegen im Fach der Sicherung. Angetippte
Aktualisieren-Knöpfe werden grün/rot (`.ok`/`.fehler`, v657), bis die Seite verlassen wird (`_knopfErgebnisseLeeren`). Während
des Abrufs füllt sich der Knopf grün von links (v658, `_FORT`/`_fortSchritt`/`_fortEnde`): echte Schritte, dazwischen geschätzt nach
der zuletzt gemessenen Dauer (`ft_abruf_dauer`, nicht in der Sicherung); HCC meldet 'lade-schritt', sobald der Import fertig ist. „Version“
fragt zuerst den Server (ohne Netz bleibt alles, wie es ist) und kehrt nach dem Neustart in die Einstellungen zurück. Neue Einstellungen als
Zeile einer dieser Gruppen, nicht als eigene Karte.

### Herocard / Knöpfe
- Knöpfe nennen den Inhalt: geplant „Push" / „8 km", erledigt grau („Push" mit Haken, „8.2 km"),
  nichts geplant grau „Kein Gym" (fragt vor freiem Training) / „Kein Lauf". Während einer Session
  führt der Gymknopf „Zur laufenden Gym Session". Gym-Verlauf `#0B4F49→#14B8A6`, Lauf
  `#15803D→#4ADE80`, neutral `#475569`, Beenden rot.
- Zu lange Beschriftungen: `_knopfSchriftAnpassen` verkleinert 18 → 15 → 13px.
- „Pausieren“/„Beenden“ der laufenden Session (v586) so groß und in derselben Schrift wie die
  Gym-/Lauf-Knöpfe der Übersicht (63.6px, Stufe „Betont“); die Karte hat dann keine feste Höhe.
- Start/Ende einer Session auf der Seite „Gym" laufen mit Übergang (`_woUebergang*`).

### Wochenzeichen & Farben
- **Gym = Quadrat in #0F766E, Lauf = Quadrat in #4ADE80** (seit v500/v501), Tag ohne Einheit rund.
  Gefüllt = absolviert, Umriss = geplant/offen, rot = verpasst, grau = verschoben/übersprungen.
  Beide Sportarten an einem Tag: diagonal geteilt (oben links Gym, unten rechts Lauf); geplante
  Hälfte = Randstück. Zeichen: `_kombiZeichen` (`.ppv-k-dot`).
- Wettkampf im Kalender: goldenes Quadrat `#EAB308`.
- **Transparenz-Modus** (`html.glas`, `toggleGlasModus`, Überblendung per View Transitions),
  seit v596 DREI Stufen wie im Health Command Center (`glasStufe()` 0/1/2 in `ft_glas`, ein Tipp
  schaltet weiter, Knopf `aria-pressed` false/mixed/true mit heller werdender Fläche):
  deckend · halb transparent (12-%-Weiß mit Schatten, Klasse `glas`) · ganz transparent ohne
  Fläche, Schatten und Rand (zusätzlich `glas-voll`, Inhalte direkt auf dem Tab-Hintergrund).
  `glasAktiv()` = Stufe 1 oder 2. Alter Wert '1' wurde einmalig zu '2' (`ft_glas_v3`). Gilt nicht in `#screen-mehr`, `#screen-plan-detail`, `#screen-runplan-detail`
  (Präfix `html.glas .screen:not(#screen-mehr, #screen-plan-detail, #screen-runplan-detail)`,
  ebenso die Diagramm-Abfragen in app.js), Sportfarben in Wochen- und Kalenderkarten werden weiß (Gym 60 %, Lauf
  ~92 %). Farbig bleiben Warnrot, Wettkampf, Muskelgruppenfarben. `.mehr-card` bleibt weiß.
  `glasAktiv()` liest den Speicher, nicht die Klasse.

### Trainingskalender
- `renderTrainingCalendar(id, cardId)`, drei Instanzen (`cal` Übersicht, `pcal` Plan-Tab,
  `dcal` Gymplan-Detail in `#pd-cal-card` — immer Gymkalender über den Zeitraum des BEARBEITETEN
  Plans, ohne Zeitraum-Wechsler, NICHT einklappbar, Spalten mit „W1 … Wn" beschriftet, zeigt NUR den Plan
  (gewählte Wochentage außer Rest Weeks als Umriss, nichts Absolviertes, keine roten Wochen,
  Kennzahl „N Gym Sessions geplant"; Tipp auf einen Tag nennt in der Fußzeile nur den Plan:
  Gymtag → Vorschau, „Rest Week", „Kein Gymtag gewählt" oder „Kein Gym geplant"). Titel
  (`#dcal-titel`) und Kennzahl (`#dcal-stats`) stehen im Abschnittskopf ÜBER der Karte wie bei
  den anderen Abschnitten. Ohne Kopf in der Karte rückt `.cal-body` oben 7.5px und unten 5px
  heraus, damit sichtbar genau die 14px Kartenpolster bleiben; `--cal-months-gap` dort 2px.
  Bei Plänen, die schon begonnen haben (laufend oder abgeschlossen), blendet ein Tipp auf den
  Titel (`dcal`/`lcal`) die ABSOLVIERTEN Einheiten ein (`toggleKalIst`, `_kalIstAn`, v580):
  Zellen, rote Wochen, Fußzeile wie in den übrigen Kalendern, Kennzahl „x/y"; startet
  ausgeblendet, nicht gespeichert; künftige Pläne ohne Schalter.
  Übersichts-Kalender klappt über `toggleOvKalender` (Karte fährt ganz weg)),
  `_calModus(id)`: Übersicht folgt dem Titel-Filter (Trainings-/Gym-/Laufkalender), Plan-Tab der
  Seite. Startet immer bei „Aktuell" (laufender Plan), Zeitraum-Wechsler Aktuell → Jahre.
- `--cal-cell` / `--cal-gap` sind die einzige Quelle für Maße (JS liest sie, deshalb reine Zahlen).
  Seit v586 steht das Raster samt Marken und Monatsschrift (17) auf 110 % des Ausgangswerts
  (× 1.10 / `--skala`), nicht auf den 115 % der übrigen App. `.cal-scroll` muss
  ein gewöhnlicher Block bleiben.
- Fußzeile mit Kachel je Sportart, bei mehreren Gym Sessions am Tag eine je Session (`_calKachel`), zweiter Tipp schließt.
- Rote Wochen (kein Training) nur in Einzelkalendern, nur abgelaufene Wochen.
- Tipp auf Monatsnamen tönt jeden zweiten Monat (`toggleCalMonate`).

### Diagramme (Chart.js 4.4.1 vom CDN)
- Wochenkilometer/Wochenvolumen: Wert über jeder Säule (`_balkenWertePlugin`), Tooltip nur per
  Klick, zweiter Tipp auf dieselbe Säule schließt (`_tooltipZweiterTipp`), Ø-Linie per Tipp auf den
  Ø-Wert (`toggleSchnittLinie`, gemeinsamer Zustand), Säulen-Tipp wischt die Wochenkarte dorthin.
- Farben nach Untergrund, nicht nach globalem Glas-Modus (`canvas.closest('.screen:not(#screen-mehr)')`).
- Verstecktes Canvas hat keine Breite — erst aufklappen, dann zeichnen.

---

## Gestaltungsregeln

- **Anzeige 115 % (v581 110 %, v582 120 %, seit v585 115 %):** Viewport-Angabe
  `initial-scale=1.15` OHNE `width=device-width` (nur so wird die Seitenbreite Gerätebreite/1.15
  = ~326px statt seitlich zu schieben); `--skala` in style.css und der `zoom` der Einstellungen
  MÜSSEN dazu passen. **Einstellungen (`#screen-mehr`) stehen auf 100 %**: ihre Kinder tragen
  `zoom: 1/1.15`, die Schriftstufen dort die alten Werte, `--safe-*` × 1.15 (sonst rutscht der
  Kopf unter die Statusleiste); der Screen selbst bleibt ungezoomt (Zurückwischen);
  ALLE Breitenschwellen sind durch die Skala geteilt (Querformat-Raster ab 890.43px statt 1024,
  auch in den beiden `matchMedia`-Abfragen in app.js; 560→486.96, 480→417.39, 460→400), damit
  sie auf denselben Geräten greifen wie vor der Vergrößerung. Im Browser-Test entspricht ein
  Fenster von 957px einem Gerät mit 1100 Punkten; Sicherung
  `anzeigeGroesseSichern` am Anfang von app.js fällt auf 100 % zurück, falls ein Browser nur
  vergrößert. Alle Maße bleiben in CSS-Pixeln wie bisher. Was auf ~341px nicht passt, wird im
  Block `@media (max-width: 380px)` am Ende von style.css gezielt angepasst (bisher: Übungskarten
  `.aex-v2` breiter, Namen zweizeilig mit Silbentrennung, Knopfzeile enger; Titel der
  Vollbildseiten 28 statt 32; Muskelgruppen-Chips im Gymtag-Detail Schrift 11 — Leonard-Wahl).
  Neue Engstellen dort eintragen; Schrift nur nach Rückfrage verkleinern.
- **Schriftskala, fünf Stufen** (seit v585 als Bildschirmgröße bei 115 %, im CSS
  `calc(Npx / var(--skala))`): `--fs-etikett` 13 · `--fs-neben` 15 · `--fs-text` 18 ·
  `--fs-titel` 19 (Kartentitel) · `--fs-betont` 21 (Original 11/13/15/16/18 × 1.15, aufgerundet). Jede Schriftgröße ergibt auf dem Bildschirm
  eine GANZE Zahl (Leonard-Wunsch, immer aufgerundet); neue feste Größen genauso schreiben. Keine neuen Größen; lieber eine Stufe höher.
  Ausnahmen nur große Einzelanzeigen (und 12px im Quadrat-Wochentag, ausdrücklicher Wunsch).
- Eingabefelder mindestens **16px** (sonst zoomt iOS). Zahleneingabe über den eigenen Zahlenblock
  (`#modal-numpad`, Felder sind `div role="button"`). Schalt-Texte `user-select: none`.
- **Abschnitte statt Kartenköpfe (v570, ganze App):** Jede Karte mit Titel steht in einem
  `.mehr-section`; Titel (11px, fett, Großbuchstaben, weiß auf dem Tab-Hintergrund, in den
  Einstellungen grau) und rechte Angaben (Kennzahl, Datum, Knöpfe) im `.mehr-section-kopf
  .abschnitt-kopf` darüber, Karte `.abschnitt-karte` ohne Außenabstand, Radius `--radius`.
  Statisch im Markup: Kalender `#ov-cal-abschnitt`/`#plans-cal-abschnitt` (Kopf `#cal-kopf`/
  `#pcal-kopf`, gefüllt von `calendarInnerHTML`). Dynamisch: `_alsAbschnitt(karte, kopf)`
  verschiebt den Kopf nach dem Zeichnen (Rückblick, Wochenkarte, „Heute" der Übersicht,
  Herocards Gym/Laufen — AUSNAHME laufende Gym Session: Name des Gymtags und Uhr bleiben seit
  v587 als Kartentitel IN der Karte, Abschnitt ohne Kopf, 8px Abstand oben, „Diese Woche"). Titel, die Schalter waren,
  bleiben Schalter. Neue Karten mit Titel genauso bauen. Im Glas-Modus bleiben die Karten
  durchscheinend. Ausgenommen: Plan- und Wettkampfkarten in Listen (Name = Eintrag).
- **Kartenpolster 14px**; im Querformat (ab 1024px) steht der seitliche Rand in EINER Selektorliste
  — neue Karten dort eintragen. Senkrechter Abstand kommt immer von der Karte darüber.
- **Sichtbares Kartenpolster überall 14px** (v574 nachgemessen: Inhalt bis Kartenrand oben und
  unten). Wochenplan-Karten (`.plan-card-v2`) haben keine Mindesthöhe mehr, sondern 14px Polster
  und 10px zwischen den Blöcken. Planlisten unten 5.75px (die Wochentagsspalte hält 8.25px für das Heute-Feld
  frei). Herocard-Knöpfe 63.6px.
- Tab-Kopfzeilen gleich hoch (`--ph-h` 74px), Knöpfe oben rechts 38px (`--ph-btn`); seit v628
  18px Polster unter den Knöpfen bis zum ersten Abschnitt (wie die Kopfzeile der Health-Welt).
- **Ein Ausklapp-Pfeil** für die App (`.aex-v2-chev` + `AEX_CHEV_SVG`), rechts, zugeklappt nach
  unten, aufgeklappt 180°. Viele Stellen klappen inzwischen ohne Pfeil über den Titel.
- **Bewegung:** Klappen 200ms über `_klappBewegung` / `_boxFahren` (Höhe UND Polster), immer mit
  Notbremse (Timer), weil `onfinish`/rAF bei verdeckter Seite nie kommen; Token gegen schnelle
  Doppeltipps. Seitenwechsel gestaffelt (`_seitenWechsel`, `_kartenStaffelFahren`),
  Ansichtswechsel `_ansichtWechsel`, Listenzeile löschen `_zeileWegKlappen`, Blätter fahren beim
  Schließen hinunter (`closeModal`, `MODAL_AUS_MS`). Bei `prefers-reduced-motion` sofort.
  Kein `animationend` als Auslöser verwenden.
- Statusleiste bleibt `black-translucent`; oberes Polster aller Seiten = `--safe-t` + 8px. Den
  Zusatzabstand gegen den iOS-27-Schleier (`--schleier-t`, 20px) gibt es seit v623 nicht mehr.
- Karten mit eigenem Scrollbereich und reine Formulare haben keine Tipp-Animation, ebenso „Ziele“ (v660; Tagesspalte und „Sport“ behalten ihre, v661).
- `backdrop-filter` auf dem Seitenschalter zeichnete am 01.09.2026 auf iOS eine dunkle Linie an der Oberkante; seit v678 (Glas, Leonard-Wunsch)
  wieder an. Meldet Leonard die Linie, dort nur diese Zeile entfernen.

---

## Verworfen — nicht ohne Leonards Frage wieder einbauen

Loslassen beim Tab-Wisch selbst führen · Akzentfarben-Blende beim Wisch · Statusleiste `black` ·
Tableiste vergrössern (v684) · Kalender-Rad (Commit 3fd3f9a) · feste Höhe der Kalenderkarte beim Filterwechsel · gespeicherte
Kalenderansicht · eigener automatischer Laufdaten-Abruf in FitTrack (Commit e9e07a6) · Laufdaten-Sync an Drive
gekoppelt · Kreis-Animation beim Glas-Wechsel (Commit 7fb92af) · Herzfrequenzzonen · Sportsymbole
in Knöpfen/Titeln (im Seitenschalter seit v679 wieder gewünscht) · Herocard in der Übersicht · Wochenplan-Karte im Trainings-Tab ·
Sicherungs-Chip im Kopf · Plan-/Übungs-JSON-Import · Cardio-Übungen.

---

## Gotchas & Testhinweise

- In der verdeckten Browser-Ansicht feuern rAF, Transitions, View Transitions und Scroll-Ereignisse
  nicht; Animationen enden nur über die Notbremse (≥ 600ms warten). Weiches `scrollTo` bleibt
  stehen → `_bewegungReduziert` vorübergehend auf true. Chart-Klicks direkt über
  `chart._eventHandler({type:'click', x, y, native})`. `tabs_context` zeigt, ob die Ansicht
  verdeckt ist; bei schmaler Ansicht ist `clientWidth` 0 und Bewegungen nehmen den Schnellpfad.
- Absolut positionierte Bedienelemente mit `document.elementFromPoint` prüfen, nicht mit `.click()`.
- `getComputedStyle` während einer Transition liefert den Startwert → `transition: none` setzen.
- Bestätigungsdialog heißt `confirmAction` (nicht `confirmDialog`).
- `array.map(buildPlanCard)` reicht den Index als `onTap` durch — immer Lambda.
- Laufende Session: `html.wo-running` nur, wenn Session läuft, Training-Tab + Seite Gym offen und
  der Tag passt. `syncWorkoutActiveUI` läuft jede Sekunde — dort nichts neu aufbauen.
- `--accent` ist per `@property` als `<color>` registriert und kommt als `rgb(…)` zurück.
- Nav-Symbole: Punkte sind `fill="currentColor"` — `color` mitsetzen, nicht nur `stroke`.
- Beim Suchen nach totem CSS: zur Laufzeit zusammengesetzte Klassen (`theme-*`,
  `plan-status-chip-*`, `drive-log-*`, `cal-stat-*`, `rd-w-*`) sind lebendig;
  Klassen mit Präfix-Gleichheit (`chart-card` vs. `chart-card-v2`) mit Wortgrenze suchen; Ketten
  toter Funktionen lösen sich erst nacheinander auf.

---

## Änderungsprotokoll

Ältere Einträge (bis v681) in `.claude/historie.md`. Neue Einträge hier kurz anhängen; hier bleiben
nur etwa die letzten zehn, ältere unverändert ans Ende von `.claude/historie.md` verschieben.

- **v682 (28.12.2026, Leonard-Meldung „wird zunächst hell“):** Farbverlauf beim Tab-Wisch wie im Kleiderschrank (untere Ebene deckend, vorher in der Mitte nur
  75 % Deckung). Geste und Einrasten unverändert. GEMESSEN (Preset mobile): Deckkraft in Viertelschritten in beiden Bereichen, Bildvergleich der Mitte. Auf dem
  iPhone von Leonard bestätigt.
- **v683 (28.12.2026, Leonard-Wunsch):** Auswahl Gym/Laufen gilt gemeinsam in Training, Plan und Stats. GEMESSEN (Preset mobile, Testdaten): Umschalten in
  jedem der drei Tabs, Inhalt und Symbole der anderen, schnelle Mehrfachtipps. NICHT gesehen: iPhone.
- **v684 (28.12.2026, Leonard-Wunsch):** Tableiste immer klein, Vergrössern samt Code entfernt; Zeitleiste, Satzpause und Speichern-Leiste rücken 5px nach
  unten, Satzpause gleich hoch wie die kleine Leiste. GEMESSEN (Preset mobile, 1100px, Testdaten, echte Tipps): Hintergrund-Tipp in Übersicht, Stats, Plan;
  Zeitleiste, Schalter, Satzpause ohne Überdeckung. NICHT gesehen: iPhone.
- **v685 (28.12.2026, Leonard-Wunsch):** Tableiste auf ein Symbol verkleinert, Zeitleiste rechts daneben in derselben Zeile, „Heute“ als Kalender-Symbol.
  Von Claude ergänzt: Tipp auf das Symbol holt die Tabs zurück, Seitenschalter in Stats als ein Knopf, passiver Modus entfällt. GEMESSEN (Preset mobile, 320px,
  1100px, Testdaten, echte Tipps): alle vier Tabs, Auswahl, Blättern, Heute, Ausklappen, Scrollen, Einstellungen, ohne Anmeldung. Bei 320px in Stats
  nur 25px breite Knöpfe. NICHT gesehen: iPhone, echter Fingerwisch.
- **v686 (28.12.2026, Leonard-Wunsch):** Zeitleiste fährt wie der Seitenschalter von unten ein und aus (0.3 s, kein Überblenden), „Heute“ als eigene
  runde Pille. GEMESSEN (Preset mobile, 320px, 1100px, Testdaten): Bewegung in Zwischenschritten, Übersicht, Stats, Auswahl, Heute. In Stats → Laufen
  sind die Pfeile noch 29.6px breit (bei 320px 19.4px). NICHT gesehen: iPhone.
- **v687 (28.12.2026, Leonard-Wunsch):** Ausklapp-Knopf als eigene Pille. Wo es eng ist (Stats → Laufen), werden „Heute“ und Ausklapp-Knopf schmaler
  (34.5 statt 47px), die Pfeile bleiben 30px. GEMESSEN (Preset mobile, 320px, 1100px, Testdaten, echte Tipps): Herz, Stats Gym/Laufen, Auf- und
  Zuklappen; bei 320px in Stats → Laufen sind die Pfeile nur 13px breit. NICHT gesehen: iPhone.
- **v688 (28.12.2026, Leonard-Wunsch):** Muster und Zusammenhänge auf Stats → Gym (Rekorde, Gewohnheiten, Entwicklung, Zusammenhänge mit Schlaf, HRV,
  Läufen, Pause, Tageszeit), hinter dem Ausklapp-Knopf. Von Claude festgelegt: Unterschied nur ab doppeltem Standardfehler und 8 Gym Sessions je Gruppe,
  sonst Sammelkarte „kein messbarer Unterschied“. GEMESSEN (Preset mobile, 1100px, ganz transparent, erfundene Gym Sessions): Volumen, Summe, Bestleistungen gegen
  FitTracks Rechnung; eingebauter Schlaf-Effekt von 4 % als 3.8 % gefunden, ohne Effekt keiner; 2/4 Sessions, Löschen ohne Neuladen. NICHT gesehen: iPhone, echte Daten.
- **v689 (28.12.2026, Leonard-Wunsch):** Tab-Symbol in Herz, Schlaf und Stats entfernt, fährt nach unten hinaus; Zeitleiste nimmt den Platz ein, `nav-auf` samt
  Code entfällt. GEMESSEN (Preset mobile, 320px, 1100px, Testdaten): Tipp, gesetzte Scrollposition, Rückweg, Übersicht mit Zeitleiste, FitTrack-Bereich, ohne
  Anmeldung; Pfeile in Stats → Laufen jetzt 38px (bei 320px 30px). NICHT gesehen: iPhone, echter Fingerwisch.
- **v690 (28.12.2026, Leonard-Wunsch):** Zweiter Tipp auf das Haus-Symbol wechselt den Bereich (vorher: nach oben scrollen); Versionshinweise wie im
  Kleiderschrank. Der Service Worker speichert die Versionsfrage nicht mehr. GEMESSEN (Preset mobile, echter Tipp): Wechsel in beide Richtungen, aus Plan
  nur zur Übersicht; aktuell, nicht erreichbar, neuere Version im Hintergrund geladen, ganzes Update 690 → 691 (erfunden). NICHT gesehen: iPhone.
- **v691 (31.12.2026, Leonard-Wunsch):** „Schlafdauerverteilung“ mit „Längster Schlaf“/„Kürzester Schlaf“; Durchschnittszeilen ohne Bereich davor („Ø pro
  Nacht“ statt „Ø Total · pro Nacht“), in allen Bereichen und Karten der Health-Welt. Oberes Polster der Verteilungskarte 19.2 → 12.8px (übrige Karten 11–16px).
  GEMESSEN (Preset mobile, 1100px, Testdaten): Herz, Schlaf, Stats bei 3M, Jahr, Total. Werte über den Schlafbalken bleiben „7:25“
  (Leonard; verworfen: 7h25, hochgestellte Minuten, zweizeilig, 7.4h, 7h25', 7'25).
- **Ohne Versionswechsel (23.12.2026):** v641–v644 durch Leonard bestätigt („klappt alles“). Altes Repo
  `health-dashboard` gelöscht, nur Notizen angepasst.
