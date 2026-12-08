// Unione dei pezzi riconosciuti dal microfono.
// Su Android il riconoscimento si spegne dopo ogni frase e si riaccende; ogni volta
// può restituire di nuovo, in tutto o in parte, ciò che aveva già sentito. Qui i pezzi
// si uniscono per sovrapposizione di parole, così nulla si ripete e nulla si perde.

const parole = (t) => String(t || "").trim().split(/\s+/).filter(Boolean);
const forma = (p) => p.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

// È contenuta come sequenza contigua di parole?
function contiene(grande, piccola) {
  if (!piccola.length || piccola.length > grande.length) return false;
  for (let i = 0; i + piccola.length <= grande.length; i++) {
    let ok = true;
    for (let j = 0; j < piccola.length; j++) if (grande[i + j] !== piccola[j]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

// Unisce b dopo a, togliendo la parte di b che ripete la fine di a
export function unisci(a, b) {
  const pa = parole(a), pb = parole(b);
  if (!pa.length) return pb.join(" ");
  if (!pb.length) return pa.join(" ");
  const fa = pa.map(forma), fb = pb.map(forma);
  if (contiene(fa, fb)) return pa.join(" ");                       // b già detto
  if (contiene(fb, fa)) return pb.join(" ");                       // b ridice a e lo allunga
  for (let k = Math.min(fa.length, fb.length); k >= 1; k--) {      // la fine di a è l'inizio di b
    let ok = true;
    for (let j = 0; j < k; j++) if (fa[fa.length - k + j] !== fb[j]) { ok = false; break; }
    if (ok) return [...pa, ...pb.slice(k)].join(" ");
  }
  return [...pa, ...pb].join(" ");
}

// Ricompone tutti i risultati di una sessione del riconoscimento
export function ricomponi(pezzi) {
  return pezzi.reduce((testo, t) => unisci(testo, t), "");
}

// Toglie le ripetizioni immediate di gruppi di parole ("ciao come stai ciao come stai")
export function senzaRipetizioni(testo) {
  let p = parole(testo);
  let cambiato = true;
  while (cambiato) {
    cambiato = false;
    for (let n = Math.min(8, Math.floor(p.length / 2)); n >= 2 && !cambiato; n--) {
      for (let i = 0; i + 2 * n <= p.length; i++) {
        let uguali = true;
        for (let j = 0; j < n; j++) if (forma(p[i + j]) !== forma(p[i + n + j])) { uguali = false; break; }
        if (uguali) { p = [...p.slice(0, i + n), ...p.slice(i + 2 * n)]; cambiato = true; break; }
      }
    }
  }
  return p.join(" ");
}
