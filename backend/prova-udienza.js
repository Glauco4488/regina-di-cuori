// Prova senza chiamate a pagamento: node prova-udienza.js
// Ripercorre l'udienza del 24 dicembre 2026 e controlla le istruzioni date alla Regina.
process.env.ANTHROPIC_API_KEY ||= "prova";
const assert = require("node:assert");
const { preparaBattuta, mancaIlCongedo, scegliSchemi, ordineDellUdienza, SCHEMI } = require("./server");

const R = (content) => ({ role: "assistant", content });
const S = (content) => ({ role: "user", content });
const udienza = [
  R("Vedo che indossi un maglione verde scuro: chi sceglie il verde scuro sceglie il colore del bosco. Dunque, suddito, parla: cosa hai fatto?"),
  S("Ho cercato la verità tutta la vita."),
  R("Chi cerca tutta la vita senza trovare, non ha cercato davvero. In entrambi i casi, la verità era già in mio possesso."),
  S("Mi dovresti dare una definizione di verità."),
  R("La verità è ciò che non ha bisogno di definizione, il che significa che la tua era una passeggiata. Dove sei stato, esattamente?"),
  S("Sono stato addirittura vicino all'Abisko."),
  R("O sei andato ad Abisko perché sapevi già dove cercare, oppure non lo sapevi. In quale dei due imbarazzi preferisci sistemarti?"),
  S("Avevo fatto riferimento all'abgrunzt heideggeriano, hai capito male."),
  R("Ogni parola che giunge al mio trono è già trasformata in decreto regale: ripeti, suddito, e questa volta articola con la devozione che si addice a chi parla davanti a una Regina."),
  S("Abgrund chiaro"),
  R("Abgrund, il fondamento che non ha fondamento. Perfetto: tu stesso ammetti che sotto ogni ragionamento c'è un abisso."),
  S("Nessuno può aprire l'abisso a proprio piacimento, neanche tu."),
];
const istruzioni = (m, altro = {}) => preparaBattuta({ messages: m, ...altro }).richiesta.system.split("ISTRUZIONI PER QUESTA RISPOSTA")[1];
const finale = (m) => preparaBattuta({ messages: m }).isFinale;

// Le ripetizioni non consumano un turno
assert.equal(finale(udienza), false, "la risposta ripetuta non conta");
const ultima = [...udienza, R("Una battuta."), S("Settima risposta.")];
assert.equal(finale(ultima), true, "poi la sentenza arriva");
assert.equal(preparaBattuta({ messages: udienza, finale: true }).isFinale, true, "«Concludi» chiude sempre");
const senza = Array.from({ length: 5 }, (_, i) => [S(`Risposta ${i}`), R(`Battuta ${i}.`)]).flat();
assert.equal(finale([R("Apertura."), ...senza, S("Sesta.")]), true, "senza ripetizioni sono sei");
const sempre = Array.from({ length: 7 }, () => [S("Mah"), R("Ripeti, suddito!")]).flat();
assert.equal(finale([R("Apertura."), ...sempre, S("Mah")]), true, "al massimo due turni in più");
const penitenza = Array.from({ length: 5 }, () => [S("Sì"), R("La pena è pronta: ripeti tre volte il mio nome.")]).flat();
assert.equal(finale([R("Apertura."), ...penitenza, S("No")]), true, "una pena non è una richiesta di ripetere");

// La sentenza non si perde quando arriva insieme a un'occhiata, e il congedo c'è sempre
const conFoto = preparaBattuta({ messages: ultima, foto: "AAAA" }).richiesta;
assert.ok(conFoto.messages.at(-1).content[1].text.includes("pronuncia la sentenza finale"));
assert.ok(!conFoto.messages.at(-1).content[1].text.includes("prosegui"));
assert.ok(preparaBattuta({ messages: udienza, foto: "AAAA" }).richiesta.messages.at(-1).content[1].text.includes("prosegui"));
const chiusura = { isFinale: true };
assert.ok(mancaIlCongedo(chiusura, "Chi apre porte e poi nega di avere le chiavi è un portiere disonesto."));
for (const c of ["L'udienza è chiusa!", "Dichiaro chiusa l'udienza.", "Sciolgo l'udienza.", "L'udienza è tolta."]) assert.ok(!mancaIlCongedo(chiusura, c), c);
assert.ok(!mancaIlCongedo({ isFinale: false }, "Prosegui."));

// Formule, dilemma, correzione
const t = istruzioni(udienza);
for (const atteso of ["«chi fa questo è quest'altro»: per il resto", "due sole possibilità: niente altri", "ha corretto un malinteso", "Hai già chiesto di ripetere", "«noto che…»", "«il che significa"]) assert.ok(t.includes(atteso), atteso);
const pulita = istruzioni([R("Benvenuto. Chi ti ha mandato qui?"), S("Nessuno.")]);
for (const no of ["è vietata", "niente altri", "malinteso", "Hai già chiesto"]) assert.ok(!pulita.includes(no), no);

// Con un dilemma già usato lo schema non torna, e gli schemi del turno sono sempre due e diversi
for (let k = 0; k < 500; k++) for (let turno = 1; turno <= 5; turno++) for (const usato of [true, false]) {
  const [a, b] = scegliSchemi(ordineDellUdienza(SCHEMI, `udienza ${k}`), turno, usato);
  assert.ok(a && b && a !== b);
  if (usato) assert.ok(!a.startsWith("DILEMMA") && !b.startsWith("DILEMMA"));
}
console.log("Tutte le prove superate.");
