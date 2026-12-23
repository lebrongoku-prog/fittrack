// Muss VOR Chart.js laden. Solange die Übersicht zu sehen ist, liegt dieser Rahmen neben dem Bild, und
// Safari drosselt seinen Bildtakt (requestAnimationFrame) dort fast auf null. Diagramm und Zeitleiste
// der gemeinsamen Übersicht laufen aber von hier aus – deshalb den Takt der FitTrack-Seite nehmen.
if (window.self !== window.top && new URLSearchParams(location.search).has('eingebettet')) {
  const oben = window.parent;
  window.requestAnimationFrame = fn => oben.requestAnimationFrame(fn);
  window.cancelAnimationFrame = nr => oben.cancelAnimationFrame(nr);
}
