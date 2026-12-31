# Health-Welt (früher „Health Command Center“) — Ergänzung zur CLAUDE.md im Hauptordner

Herz (Ruhepuls/HRV), Schlaf, Training und VO₂max aus Apple-Health-Daten. Seit v639 (23.12.2026) Teil von
FitTrack; Workflow, Deploy und Sprache wie dort. Vorgeschichte: `.claude/historie-health.md`
(`grep -n "<Bezeichner>" …` vor Änderungen an Dingen, die schon einmal anders waren).

- `app.js` (~6700 Z., eine IIFE, nichts global), `style.css`, `karten.css` (Karten und Zeitleiste, auch von
  FitTracks Übersicht geladen), `takt.js` (Bildtakt, vor Chart.js), `index.html` (Hülle, CSP).
- Version = `fittrack-vNN` in `../sw.js`; bei jeder Änderung hier hochzählen.
- **Kein `onclick`/Inline-Skript** (CSP); Listener oder die Klick-Delegation nehmen.
- Beim Löschen von CSS nur den toten Teil einer Selektorliste entfernen (die Klammerbalance merkt eine
  zerrissene Liste NICHT).

## Testen

- `/.claude/health-test.html` (Testserver von FitTrack) ersetzt Anmeldung und Sheets-API:
  `?scenario=normal|nodata|woerror|stale|inject|dubletten|quellen`, `?tage=900` (nötig für YoY/Jahre),
  `?auth=aus`, `?cache=behalten`, `?netz=langsam`, `?tipp=sofort`, `?meta=fehlt`, `?raf=timer`
  (die verdeckte Vorschau feuert kein rAF und kein `scroll`). Eigene Kopie der Hülle, OHNE CSP —
  Änderungen an `index.html` dort nachziehen und zusätzlich im Rahmen von FitTrack prüfen.
- Hochformat 375×812, Querformat 812×375, ab 1024px, Transparenzmodus. Vor jedem Neuladen Service
  Worker abmelden und Caches löschen.
- Sichtbarkeit am Ergebnis messen (`getComputedStyle`, Höhe, Bild), nicht am Zustandsflag.

---

## Eingebettet in FitTrack

FitTrack zeigt die Seite in einem Rahmen (`health/?eingebettet=1`), erkannt über `EINGEBETTET` →
`html.eingebettet`. Direkt aufgerufen leitet sie zu FitTrack; ohne Rahmen läuft nur der Prüfstand.
- **Übersicht von Health (v649):** steht in FitTrack (`OV_DOC`), hier gibt es nur `TAB_ORDER` = Herz, Schlaf, Stats.
  'overview' ist ein GEDACHTER Tab (`ALLE_TABS`, aktiv, solange der Rahmen nicht zu sehen ist). Elemente über
  `tabScreen(name)`/`_beideIds(id)` holen, Klick- und Touch-Listener über `lauschen()` (hört auch auf
  `.hcc-teil` und `#zeitleiste` in FitTracks Seite; hängt an `OV_SIGNAL`). Schnittstelle:
  `window.hccUebersicht`, zurück über `zieleMelden()`. Die Zeitleiste steht in
  FitTracks Seite und gilt für alle vier Tabs.
- **Wischen (v646):** nur in FitTracks Tab-Scroller. Der Rahmen ist drei Seiten breit, `#tab-container` hier
  KEIN Scrollbereich (nur im Prüfstand). Deshalb: `100vw`/`innerWidth` sind die DREIFACHE Breite; `@media` auf
  Breite/Ausrichtung wertet `medienAngleichen` am FitTrack-Fenster aus; fest stehende Elemente richten sich
  nach `--tab-i`. `showScreen`/`navAusblenden` rufen FitTrack, das meldet sich über `hccUebersicht.zeigen`.
- **Nachrichten** (`postMessage`, Feld `fittrack`, nur gleicher Ursprung und Elternfenster): an
  FitTrack 'bereit' / 'uebersicht' / 'uebersicht-bereit' / 'token-anfrage'; von FitTrack 'safe' (Geräteränder, im Rahmen
  liefert iOS 0) / 'token' / 'token-fehler' / 'glas'.
- **Anmeldung:** Google verweigert sie im Rahmen; FitTrack holt den Zugang mit demselben
  Leserecht.
- **115 %:** Der Rahmen wird mitvergrössert (326px Breite); `--skala: 1.15` teilt die Schrift wieder.
- **Gemeinsamer Speicher:** `localStorage` (FitTrack `ft_*`, hier `hcc_*`/`g_*`; `ft_*` nur LESEN).
- **Transparenzmodus gemeinsam** (`ft_glas`); beim Empfang mit der ANGEZEIGTEN Stufe vergleichen.
- Kopfknöpfe, Tab-Symbol, Abschnittstitel, Schriftstufen und Wischverhalten sind 1:1 wie in
  FitTrack. Die Tabfarben (Übersicht Teal, Herz Rot, Schlaf Violett, Training Orange) bleiben eigene.
- **Gym-Daten aus FitTrack:** `fitTrackGymTage()` (Volumen wie FitTracks `calcVolume`, Minuten) und
  `gymTage()` (Trainingstage, dazu `ft_manual_days`). Ändert FitTrack diese Formate, hier mitziehen.
  Ein `storage`-Ereignis baut Übersicht und Training neu auf.

---

## Daten

- Google Sheets, **nur lesend** (`spreadsheets.readonly`), Token im `localStorage`.
- **Health Dashboard Data** (12 Spalten, nur diese App): `date`, `steps`, `restHR`, `hrv`,
  `sleepTotal`, `sleepCore`, `sleepRem`, `sleepDeep`, `sleepAwake`, `vo2max`, `sleepStart`, `sleepEnd`.
  Blatt `Meta`: `letzterExport` für „Daten bis“ (fehlt es, steht nur das Datum da).
- **Workout Data** (11 Spalten) liest **auch FitTrack — nie Spalten kürzen**, auch wenn diese App sie
  nicht auswertet (ist am 05.09.2026 passiert und kostete FitTrack Daten).
- **Apps Script:** Import Drive → Sheet alle 6 Stunden (`installiereImportZeitplan()`, nie von Hand
  Trigger anlegen) und auf Zuruf über „Daten aktualisieren“ (POST, Token im Rumpf). Wirkt erst nach
  Einfügen UND neuer Bereitstellung im Apps-Script-Projekt. Beide Importe schreiben
  POSITIONSBASIERT: wer `COLUMNS`/`WORKOUT_SPALTEN` ändert, muss Bestandszeilen über
  `migriereSpalten()` mitziehen. Der iPhone-Kurzbefehl stösst den Import bewusst nicht an.
- Die Sheets-API liefert die ANGEZEIGTE Zeichenkette: wer im Sheet formatiert, ändert Daten.
- `allData` = genau eine Zeile je Datum (Dubletten werden zusammengeführt). `workoutData[datum]` fasst
  mehrere Einheiten zusammen: Dauer/Strecke summiert, Puls nach Dauer gewichtet, Tempo nur über
  Einheiten mit Tempo; `anzahl`, `laeufe` (mit Strecke), `einheiten` (einzeln, für Rekorde).
- 0 bei Ruhepuls/HRV/VO₂max/Schlafdauer = keine Messung (`_nullIstKeinWert`).
- **Sofortstart** aus `hcc_daten_v3`, dann `hintergrundLaden()`; Neuzeichnen still, solange nichts
  berührt wurde, sonst Hinweisleiste. Ändert sich das Einlesen, die Versionsnummer des Schlüssels
  erhöhen. Der Zwischenspeicher wird beim Lesen geprüft wie eine Sheet-Zelle.
- Eine abgelaufene Anmeldung sperrt nichts; ihr Stand steht nur in den Einstellungen von FitTrack. `#err-screen`/`#login-screen` gibt es nur beim Start OHNE Zwischenspeicher; die
  Fehlerseite hat „Erneut versuchen“.

## Aufbau der App

- **Zustand:** `timeRange` (`7d`,`1m`,`3m`,`6m`,`1y` = „Total“, bis v669 „Y“, `yoy`, `jahr`) und
  `referenceDate`. `filtered()` liefert die Zeilen, `timeDim()` die Achse (Tag/Woche/Monat/Jahr),
  `moWindow()` das Fenster (im YoY null), `_navZiel()` die EINE Quelle für mögliche Schritte.
- **„Stats“ hat einen eigenen Zeitfilter** (v643) und zeigt bei jedem Öffnen das aktuelle Jahr (v647, `statsZuruecksetzen` beim Verlassen). `timeRange`/`referenceDate` usw.
  gehören stets dem SICHTBAREN Tab, der andere Stand liegt in `_zeitStand`. Umschalten: `zeitStandWaehlen`
  (in `_applyTabState`); wer einen Tab im Hintergrund baut: `mitZeitstand(tab, fn)`.
- **Rendern:** `_renderTab(name)` → `pgOverview`/`pgHerz`/`pgSchlaf`/`pgTraining` (Letztere asynchron)
  → `_tabNachbereiten`. Diagramme über `zeichneDiagramm(id, cfg)` mit `__keys`/`__keyTyp` (sonst
  fehlen Markierung und Wochentrenner) und `__werteFmt` (Zahlen über den Punkten). Neues am Diagramm
  VOR dem abschliessenden `draw()` anhängen.
- **Übersicht** (in FitTrack): Belastungswarnung · Ziele (`zieleModell`/`zieleDetail` liefern, FitTrack
  zeichnet) · ausgeklappt „Zielerreichung“ und Muster.
  **Herz:** Ruhepuls & HRV · Ruhepuls-, HRV-, Herz-Kreislauf-Einordnung · Einblicke.
  **Schlaf:** Schlafdauer · Verteilung · Schlafschuld · Schlafphasen · Einblicke.
  **Stats** (bis v642 „Training“, intern weiter `training`), seit v650 zwei Seiten (`_statsSeite`, `window.hccStats.seite`): Gym = Trainingsvolumen + drei Karten aus FitTrack (`ftGymKarten`) · Einblicke (`gymInsights`, v688; Methode steht im Kopfkommentar, neue Zusammenhänge über `_ebVergleich`), Laufen = Trainingskilometer · Pace · VO₂max · Einblicke. Reihenfolge ist
  Leonards Festlegung.
- **Trainingsziel (v645):** 3 Trainingstage je Woche Mo–So, ab dem dritten gilt es für alle Tage der Woche.
  `istTrainingstag(d)` = Gym oder Lauf (`trainingsArt`), aus Workout-Blatt oder FitTrack, je Tag einmal. Die Einblicke rechnen weiter nur mit dem Workout-Blatt.
- **Belastungswarnung** nur, wenn der neueste Datentag heute oder gestern ist (v266).
  Karte „Belastung“ (`belastungsKarte`, v674): Puls und HRV gegen den 30-Tage-Schnitt, Schlaf gegen das Ziel (7.5 h, ausgelöst erst unter 6 h).
- **Ruhepuls-Stufen** überall < 50 / 60 / 70 / 80 (Bezeichnung und Verteilung, gleiche Farben, v266).
- **Ausklappen:** ein Knopf in der Zeitleiste für alle Tabs (`AUSKLAPP`, `_weitereOffen`, Start zu).
  Alles, was er zeigt, trägt `ausklapp-teil`. Verborgene Diagramme haben Breite 0 → neu aufbauen.
- **Einstellungen** gibt es hier seit v640 nicht mehr: Sie stehen in FitTrack (Zahnrad der Übersicht). `standSenden()`
  und `refreshData()` beantworten deren Karte „Gesundheits- und Laufdaten“ (Zugriffe in `_gestartet`).
- **Tabs:** waagrechter Snap-Scroller; ein Grössenwechsel wechselt nie den Tab (`groesseGeaendert`).
  Tabfarbe nur über `themaSetzen()`, nie `body.className =` (nähme `nav-weg` mit).
- **Tableiste** steht in FitTrack und ist seit v684 immer klein; in Herz, Schlaf und Stats gibt es sie seit v689 nicht mehr (nur wischen), in der Übersicht neben der Zeitleiste nur das Haus-Symbol.
- **Zeitleiste** (`#zeitleiste`): seit v689 über die ganze Zeile, in der Übersicht rechts neben dem Haus-Symbol (Lage und Bewegung in FitTracks style.css), drei Glas-Pillen (v687): Heute (Symbol) | ‹ ·
  Zeitraum · › | Ausklapp-Knopf, darüber Auswahl (Zeile 1 Y, YoY, Total, Zeile 2 Bereiche; alle Knöpfe EINE CSS-Regel, v673). Kein passiver Modus mehr;
  `zeitleisteRuhe()` (Tipp daneben, Scrollen) schliesst die Auswahl. Nicht mögliche Schritte: Klasse
  `.inaktiv`, **nie `disabled`** (iOS liesse den Tipp durch). „Heute“ ist ein Sprung, kein Bereich; am neuesten Tag schaltet er auf 7T.
  Am engsten ist Stats → Laufen (fünf Knöpfe neben dem Seitenschalter).
- **Wischen im Diagramm** blättert (`touch-action: pan-y` auf `.chart-wrap` ist Voraussetzung), ausgelöst
  beim Loslassen; bei Monatsbalken 1:1 über mehrere Monate.
- **YoY** = derselbe Monat über alle Jahre: keine Ø-Zeilen, dafür „2026 vs. 2025“. **Einzeljahr** (Knopf „Y“, v671) =
  Jan–Dez, ein Tipp zeigt immer das aktuelle Jahr, frühere über ‹. **Total** = je Kalenderjahr ein Wert.

---

## Regeln für Inhalt und Gestaltung

- **`esc()` für jeden Fremdtext** (Sheet-Zellen, Google-Meldungen): die Seiten entstehen per `innerHTML`,
  sonst käme eingeschleuster Code an den Google-Token.
- **`ZIELE` ist die einzige Quelle für Sollwerte** (`zielErfuellt`). Farbe bedeutet Bewertung, nie
  Richtung; Tatsachen bleiben neutral.
- **Kein erfundener Ersatzwert:** fehlt etwas, steht „—“. Einblicke mit zu wenig Daten fehlen ganz.
- Ø-Zeilen nennen ihren Bezug, aber nicht den Zeitraum (`oeLabel('pro Tag')` → „Ø pro Tag“, v691), Ø-Zeile = Wert der gestrichelten Linie. Bei
  Monatsbalken im Training zählen Monate ohne Training mit 0. Keine Kunst-Einheiten („bpm/d“).
- Zahlen über `zahl()` (schneidet Nullen ab), Dauern über Balken `stdMinLabel()` (`1:37`, `28'`), im
  Text `alsStdMin()` (`7h 25m`), Pace `fmtPace`, Volumen `fmtVol`.
- Kartentitel schreibt der Seitenbauer IN die Karte; `_kartenTitelAussen` verschiebt Titel, Legende und
  Zeitraum in den Abschnittskopf darüber. Legenden kurz halten.
- **Schrift nur über die fünf Stufen** `--fs-etikett` 13 · `--fs-neben` 15 · `--fs-text` 18 ·
  `--fs-titel` 19 · `--fs-betont` 21 (durch `--skala` geteilt).
- **Diagramme:** keine eigene Höhe (`--diagramm-hoch`/`--diagramm-quer`), keine Inline-Abstände an Titel
  oder Legende, Datenlinien 3px (Standard), Ø/Ziel 1.5px, `BALKEN_RADIUS`, nur waagrechte
  Gitterlinien. Label von Hilfslinien beginnt mit `Ø`/`Ziel`; Tooltips brauchen
  `filter: nurMesswerte`; in gestapelten Diagrammen eigener `stack`. `hilfslinienVoll` MUSS vor
  `hilfslinienBlende` und `spaltenPlugin` registriert sein.
- **Einordnungs-Karten** (`.split2`): zwei Spalten nur ab 260px je Spalte, sonst untereinander (v266).
- **Transparenzmodus** (deckend / halb / ganz): Farben über die Tokens `--txt…`, `--zw-…`; neue Karten
  oder feste Farben in den `html.glas`-Regeln ergänzen. Datenfarben hellt `hellerFarbe()` auf.
- Ab 1024px zweispaltig mit `minmax(0, 1fr)` (nie `1fr`). Im Hochformat IMMER eine Karte pro Zeile (v659, Regel `max-aspect-ratio: 3/1`,
  weil der Rahmen drei Seiten breit ist); neue mehrspaltige Raster dort eintragen.
- Keine IDs in wiederholten Bausteinen. Emojis nur in den Einblick-Karten. `button` hat eine
  Tipp-Animation; eigene `transition` muss `opacity`/`transform` mitführen.
- Animationen brauchen einen Zeitgeber als Rückfall (`finish()`), weil verdeckte Seiten nicht zeichnen;
  bei `prefers-reduced-motion` keine.
- Neue Tooltip-Anker in `TT_TAP_SELECTOR`, neue Bedienelemente in die Ausnahmeliste des
  Hintergrund-Tipps (`initScrollHideNav`).

## Gotchas

- **NIE ein Geheimnis in `app.js`, `index.html`, `style.css` oder `sw.js`** — Pages liefert sie an jeden.
- **Nie `toISOString()` für Datumstexte** (Vortag!) und nie in Millisekunden weiterzählen (Zeitumstellung):
  `toLocalDateStr`, `addDays`, `addMonths`. Tagesabstände mit `Math.round(… / 86400000)`.
- **`hidden` wirkt nicht**, sobald eigenes CSS `display` setzt → eigene `[hidden]{display:none}`-Regel.
- Zwei „Caches“: `fittrack-vNN` = Programmdateien, `hcc_daten_v3` = Messdaten.
- `text-size-adjust: 100%` auf `<html>` nicht entfernen (iOS vergrössert sonst Text blockweise).
- Kein Hintergrundverlauf mit `background-attachment: fixed` (friert auf iOS ein). Statusleiste bleibt
  `black-translucent`; oben verankerte Elemente addieren `var(--schleier-t)` zu `--safe-t`.
- Ein `transform` während `:active` bricht auf iOS die Wischgeste in Scrollbereichen ab.

## Verworfen oder entfernt — nicht ohne Leonards Frage wieder einbauen

Laufplan-Tab und Schreibzugriff · Gesundheits-Score, Trend-Karte, Schlaf-Score (v266) · Ziel-Ringe,
Minikacheln, 5-Wochen-Raster · Verlaufs-, Vergleichs- und Leistungs-Diagramm, Trainingskalender ·
Karte „Trainingszeit“ · Median-Zeilen · Schritte/Kalorien als Ziel oder Diagramm · Zeile „Differenz“ ·
Dunkelmodus · Hilfslinien von Rand zu Rand · deckende Statusleiste · Importauslösung per Kurzbefehl
mit Passwort · Bereich „Heute“ · Tableiste folgt dem Wisch.

---

## Änderungsprotokoll (bis zur Übernahme)

Neue Einträge nur noch in der CLAUDE.md im Hauptordner.

- **hcc-v266 (23.12.2026, Leonard: „Alle umsetzen“):** (1) Trainingsziel zählt FitTracks Gym Sessions und
  nachgetragene Trainingstage mit, je Tag einmal; Tagesdetail zeigt die Gym-Dauer bzw. „Gym“, wenn das
  Workout-Blatt nichts hat. (2) Belastungswarnung nur mit Daten von heute/gestern. (3) Ruhepuls-Stufen
  überall 50/60/70/80. (4) Schlaf-Score samt Kachel-Bausteinen (`kpiCard`, `prevPeriod`, `.kpi*`)
  entfernt. (5) „Erneut versuchen“ auf der Fehlerseite. (6) Notizen gekürzt, Vorgeschichte nach
  `.claude/historie.md`. Nebenbei behoben: In den Einordnungs-Karten ragten Werte rechts aus der Karte und
  die Balken waren auf dem Handy unsichtbar → untereinander. GEMESSEN (Prüfstand, 375/812/1440px und
  eingebettet): Woche 2/3 → 3/3 nach neuer Gym Session ohne Neuladen, Tag mit Lauf + Gym zählt
  einmal; Warnung bei Daten von heute/gestern ja, vor 2/3 Tagen nein; kein Überlauf bei 24M; keine
  neuen Konsolenfehler. NICHT gesehen: iPhone, echte Google-Anmeldung, echte Daten.
