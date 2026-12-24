// Prova senza chiamate a pagamento: node prova-ascolto.js
process.env.ANTHROPIC_API_KEY ||= "prova";
process.env.PASSWORD_ACCESSO = "prova";
const assert = require("node:assert");
const { TERMINI, correggiTermini } = require("./ascolto");
const { app } = require("./server");

// Limiti di ElevenLabs
assert.ok(TERMINI.length <= 100 && new Set(TERMINI).size === TERMINI.length);
for (const t of TERMINI) assert.ok(t.length <= 50 && t.split(/\s+/).length <= 5 && !/[<>{}[\]\\]/.test(t), t);

for (const [detto, atteso] of [
  ["in particolare l'abglut Heideggeriano, è chiaro", "in particolare l'Abgrund Heideggeriano, è chiaro"],
  ["all'abgrunzt heideggeriano", "all'Abgrund heideggeriano"],
  ["intuisca qualcosaaa come l'abgrund non èèè detto", "intuisca qualcosa come l'Abgrund non è detto"],
  ["il dazain di Aidegger", "il Dasein di Heidegger"],
  ["la prospettiva aideggeriana", "la prospettiva heideggeriana"],
  ["Nitche e Kirkegard", "Nietzsche e Kierkegaard"],
]) assert.equal(correggiTermini(detto).replace("Heideggeriano", "heideggeriano"), atteso.replace("Heideggeriano", "heideggeriano"));
// Parole vere: non si toccano
for (const t of ["Il labirinto heideggeriano", "Sono stato ad Abisko, vicino all'abisso", "Le idee create, la zoologia, un gruppo", "Tre nicchie nel muro, un mercato niche", "Abbiamo grande cura"]) assert.equal(correggiTermini(t), t);

// La trascrizione, con ElevenLabs simulato
const vera = globalThis.fetch;
const server = app.listen(0, async () => {
  const chiama = async (risposte) => {
    const inviati = [];
    globalThis.fetch = async (_u, o) => { inviati.push({ m: o.body.get("model_id"), n: o.body.getAll("keyterms").length }); const [s, c] = risposte.shift(); return new Response(JSON.stringify(c), { status: s }); };
    const r = await vera(`http://127.0.0.1:${server.address().port}/api/trascrivi`, { method: "POST", headers: { "x-chiave": "prova", "Content-Type": "audio/webm" }, body: Buffer.alloc(2000) });
    return { stato: r.status, dati: await r.json(), inviati };
  };
  const N = TERMINI.length, ok = [200, { text: "l'abglut" }];
  try {
    let r = await chiama([ok]);
    assert.deepEqual([r.dati.testo, r.inviati], ["l'Abgrund", [{ m: "scribe_v3", n: N }]]);
    r = await chiama([[422, { detail: "keyterms not allowed" }], ok]);
    assert.deepEqual([r.stato, r.inviati], [200, [{ m: "scribe_v3", n: N }, { m: "scribe_v3", n: 0 }]]);
    r = await chiama([[400, { detail: "invalid model_id" }], ok]);
    assert.deepEqual([r.stato, r.inviati.map(i => i.m)], [200, ["scribe_v3", "scribe_v2"]]);
    r = await chiama([[401, { detail: "no" }]]);
    assert.deepEqual([r.stato, r.inviati.length], [502, 1]);
    console.log("Ascolto: tutte le prove superate.");
  } catch (e) { console.error(e); process.exitCode = 1; }
  server.close();
});
