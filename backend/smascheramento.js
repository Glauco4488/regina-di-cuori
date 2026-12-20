// Lo smascheramento: a udienza finita, un'analisi in tre parti.
//   1. I trucchi della Regina: per ogni suo argomento, Prolog dice se la conclusione
//      discende dalle premesse. Se sì, il trucco sta in una premessa decretata;
//      se no, sta nel passaggio (una fallacia).
//   2. Le contraddizioni della Regina: quando ha cambiato le regole del gioco.
//   3. Le contraddizioni del suddito, distinguendo quelle indotte dalle trappole.
// L'IA traduce il dialogo in forma logica e spiega; a stabilire validità e
// contraddizioni è il motore logico. Le citazioni sono controllate sulla trascrizione.

const { trovaContraddizioni, descriviContraddizione, argomentoValido } = require("./logica");
const { battuteDi, trascrizioneNumerata, verificaCitazione, verificaFormalizzazione, filtraContraddizioni } = require("./verifica");

const NOTA_TRASCRIZIONE = `Nota: le parole del suddito sono state dette a voce e trascritte automaticamente; ignora gli errori di trascrizione e ragiona sulla lettura più probabile, senza mai menzionarli.`;

const ISTRUZIONI_FORMALIZZAZIONE = `Sei un logico. Ricevi la trascrizione di un'udienza con la Regina di Cuori, una sovrana arbitraria che sostiene tesi assurde con logica apparente, e un suddito. Le battute sono numerate a parte: R1, R2… per la Regina, S1, S2… per il suddito. Devi tradurre il dialogo in forma logica perché un motore logico (Prolog) possa controllarlo. Non giudicare tu: formalizza con precisione.

Rispondi SOLO con JSON valido in questa forma:
{
  "proposizioni": [ { "id": "p1", "testo": "enunciato breve, in forma positiva" } ],
  "suddito": {
    "affermazioni": [ { "id": "a1", "proposizione": "p1", "vera": true, "battuta": 3, "citazione": "parole esatte del suddito", "ritrattata": false, "indotta": false } ],
    "implicazioni": [ { "id": "i1", "se": "p1", "se_vera": true, "allora": "p2", "allora_vera": false, "battuta": 5, "citazione": "parole esatte del suddito", "indotta": false } ],
    "incompatibili": [ { "id": "x1", "a": "p3", "a_vera": true, "b": "p4", "b_vera": true, "natura": "termini", "motivo": "perché non possono essere vere insieme" } ]
  },
  "regina": {
    "affermazioni": [ { "id": "b1", "proposizione": "p5", "vera": true, "battuta": 2, "citazione": "parole esatte della Regina", "ritrattata": false } ],
    "implicazioni": [ { "id": "j1", "se": "p5", "se_vera": true, "allora": "p6", "allora_vera": true, "battuta": 2, "citazione": "parole esatte della Regina" } ],
    "incompatibili": [ { "id": "y1", "a": "p5", "a_vera": true, "b": "p7", "b_vera": true, "natura": "termini", "motivo": "perché non possono essere vere insieme" } ]
  },
  "argomenti": [ {
    "id": "g1", "battuta": 2, "citazione": "parole esatte della Regina che contengono l'argomento",
    "premesse": [
      { "tipo": "fatto", "proposizione": "p5", "vera": true },
      { "tipo": "se", "se": "p5", "se_vera": true, "allora": "p6", "allora_vera": true }
    ],
    "conclusione": { "proposizione": "p6", "vera": true }
  } ]
}

Regole generali:
- Ogni proposizione è un enunciato semplice in forma positiva, scritto in minuscolo come una frase italiana normale ("il suddito indossa un maglione bruno"); la negazione si esprime con "vera": false. Stesso contenuto, STESSA proposizione, anche a grande distanza nel dialogo: è essenziale per scoprire le contraddizioni.
- Se una parola cambia senso da una frase all'altra (equivoco), usa DUE proposizioni diverse: un equivoco non deve sembrare un ragionamento valido.
- "battuta" è il numero della battuta (solo il numero: 3, non "S3"), della Regina per la sezione "regina" e per gli "argomenti", del suddito per la sezione "suddito".
- Ogni citazione è copiata parola per parola da UNA SOLA battuta della persona giusta. Vietato unire frammenti di battute diverse o presentare una parafrasi come citazione. Puoi tagliare l'inizio o la fine, mai una parte centrale.
- Gli identificativi sono p1, p2…, a1…, i1…, x1…, b1…, j1…, y1…, g1… Tutto in italiano.

Il suddito:
- "affermazioni": le tesi che il suddito ha sostenuto; "ritrattata": true se poi le ha abbandonate esplicitamente.
- "implicazioni": solo i nessi che il suddito ha sostenuto o ammesso rispondendo di sì alla Regina. Non inventare premesse che non ha concesso.
- "indotta": true se il suddito l'ha detta o ammessa rispondendo a una domanda-trappola della Regina (una domanda in cui ogni risposta possibile era già una condanna, un falso dilemma, una domanda che presupponeva la colpa), oppure per stare al gioco in modo evidentemente ironico.
- Non formalizzare mai nome, età, provenienza o altri dati di presentazione del suddito.

La Regina:
- "affermazioni" e "implicazioni": i suoi decreti, le sue leggi, le sue tesi, così come li ha pronunciati. Registra con cura le regole del gioco che stabilisce, perché vanno confrontate con quelle che stabilisce dopo.
- "incompatibili": solo coppie che per il loro significato non possono essere vere insieme (per esempio "sempre" e "mai"), non semplici tensioni.

Gli argomenti della Regina:
- La "citazione" di un argomento è la frase essenziale, o le due frasi essenziali, al massimo 35 parole.
- Le righe tra parentesi quadre ("[Indicazione interna: …]") non sono parole di nessuno: ignorale.
- Un argomento è un passaggio in cui la Regina trae una conclusione da premesse ("dunque", "perciò", "ne segue", "quindi", "poiché", "chi… è…", "è vero perché…"). Al massimo 8, i più significativi.
- Metti nelle premesse SOLO ciò che la Regina ha detto esplicitamente in quell'argomento, come fatti o come "se… allora": NON aggiungere le premesse tacite che servirebbero a renderlo valido. Una regola generale ("chi porta il blu si crede padrone del cielo") è un "se… allora".
- Un'alternativa ("o A o B") è un "se… allora": "se non è vero A, allora B" (se_vera: false). In un dilemma registra l'alternativa, se è detta, e le due conseguenze: se i due corni sono uno la negazione dell'altro ("o hai paura o non ne hai"), usa la STESSA proposizione con "se_vera" true e false, e se entrambi portano alla stessa condanna usa per la condanna la STESSA proposizione.
- Una definizione ("innocente è chi non ha ancora commesso nulla") è un "se… allora" nel verso in cui la Regina la usa.
- La conclusione è la tesi a cui arriva. Se l'argomento è un'inversione ("prima la sentenza, poi il processo") o un falso dilemma, formalizzalo comunque com'è detto: sarà il motore a stabilire se regge.`;

const ISTRUZIONI_SPIEGAZIONE = `Sei un logico che scrive lo "smascheramento" di un'udienza con la Regina di Cuori: spieghi a chi ha giocato quali trucchi ha usato la Regina e dove si sono contraddetti lei e il suddito. Il tono è chiaro, vivace e sobrio, come quello di un buon insegnante: niente superlativi, niente complimenti enfatici, niente prediche. Non usare mai le parole "studente", "allievo", "giovane".

Ricevi la trascrizione e i risultati di un motore logico (Prolog). I risultati sono già controllati: non aggiungere argomenti o contraddizioni che non sono nell'elenco, spiegali.

1. ARGOMENTI DELLA REGINA. Per ognuno il motore dice se è valido nella forma (la conclusione discende dalle premesse dette) oppure no.
   - Se è VALIDO: il trucco sta in una premessa. Indica quale premessa è un decreto arbitrario, presentato come se fosse un fatto o una legge di natura, e mostra che, tolta quella, l'argomento crolla. Se il decreto è un'alternativa che tace una terza possibilità (falso dilemma), una definizione che contiene già la condanna o una regola che rende incompatibili due cose innocue, dillo con il suo nome e indica che cosa è stato taciuto. È il cuore del gioco della Regina: la logica regge, il fondamento no.
   - Se NON è valido: il trucco sta nel passaggio. Dai il nome della fallacia, il più preciso possibile: affermazione del conseguente, negazione dell'antecedente, inversione di causa ed effetto, cum hoc ergo propter hoc (la coincidenza scambiata per causa o intenzione), post hoc ergo propter hoc, falso dilemma, equivoco, petizione di principio, appello all'autorità o alla forza, generalizzazione indebita, falsa reciprocità, divisione o composizione, inversione dell'onere della prova, falsa analogia. Usa "premessa tacita mai dimostrata" solo se nessun nome più preciso si applica. Spiega in una o due frasi concrete perché la conclusione non segue.
   - I FATTI: controlla sulla trascrizione le premesse di fatto di ogni argomento. Se la Regina attribuisce al suddito parole o atti che non ha detto o compiuto (per esempio di averla contraddetta), oppure cambia un dettaglio che lei stessa aveva descritto (un colore che poi diventa un altro), scrivilo in "premessa_falsa": è un trucco a sé, che si aggiunge a quello logico.
   - LE TENSIONI: se nello stesso argomento la Regina dice qualcosa che va contro la sua stessa conclusione (una domanda o un'ammissione), scrivilo in "tensione".
   - La premessa arbitraria va scritta in italiano piano, come una frase normale ("chi indossa il bruno è complice del Fante"), senza "se… allora" e senza maiuscole a metà frase.
2. CONTRADDIZIONI DELLA REGINA: spiega che cosa aveva decretato prima e che cosa ha decretato dopo, e che lei non lo ha mai riconosciuto. Puoi osservare, senza insistere, che il potere arbitrario non si sente tenuto alla coerenza.
3. CONTRADDIZIONI DEL SUDDITO: esplicita in una o due frasi la regola implicita che rende incompatibili le due tesi. Se almeno una delle due tesi è segnata come "indotta" o nasce da una domanda-trappola della Regina, segna "indotta": true e dillo apertamente: lì il suddito non ha sbagliato a ragionare, è caduto in un falso dilemma; spiega qual era la trappola e come avrebbe potuto rifiutare la domanda. Se una contraddizione è dovuta solo a una parola capita male, segna "da_ignorare": true.
- Cita solo le parole riportate nell'elenco, senza unirle né completarle.
- Non parlare mai di contraddizioni sul nome o sui dati di presentazione del suddito.
- La sintesi è equa: se il suddito ha detto poco (una o due battute brevi), dillo, e non trarre giudizi sul suo modo di difendersi. Le righe tra parentesi quadre sono indicazioni interne, non parole di nessuno.

Rispondi SOLO con JSON valido:
{
  "sintesi": "in 2-3 frasi: come ha giocato la Regina e come si è difeso il suddito; se durante l'udienza il suddito ha scoperto un trucco, e la Regina è passata dal ragionamento al puro arbitrio, dillo",
  "argomenti": [ { "numero": 1, "trucco": "premessa decretata" oppure il nome della fallacia, "premessa_arbitraria": "solo se valido: la premessa che è un decreto", "premessa_falsa": "solo se c'è: il fatto alterato o inventato", "tensione": "solo se c'è", "spiegazione": "..." } ],
  "contraddizioni_regina": [ { "numero": 1, "titolo": "titolo breve", "spiegazione": "..." } ],
  "contraddizioni_suddito": [ { "numero": 1, "da_ignorare": false, "indotta": false, "titolo": "titolo breve", "spiegazione": "..." } ]
}
Tutto in italiano. Se un elenco è vuoto, restituisci un elenco vuoto.`;

function leggiJSON(testo) {
  const pulito = String(testo || "").replace(/```json|```/g, "").trim();
  const inizio = pulito.indexOf("{");
  const fine = pulito.lastIndexOf("}");
  return JSON.parse(inizio >= 0 && fine > inizio ? pulito.slice(inizio, fine + 1) : pulito);
}

// Una citazione tagliata a metà di un discorso diretto lascia virgolette spaiate: si tolgono
function virgolette(t) {
  const n = (t.match(/["“”]/g) || []).length;
  return n % 2 === 1 ? t.replace(/["“”]/g, "") : t;
}

// Toglie asterischi e simili che lo schermo mostrerebbe tali e quali
function ripulisci(v, chiave = "") {
  if (typeof v === "string" && chiave === "citazione") v = virgolette(v);
  if (typeof v === "string") return v.replace(/\*\*|__|\*|`/g, "").replace(/^[ \t]*#{1,6}[ \t]*/gm, "").trim();
  if (Array.isArray(v)) return v.map(x => ripulisci(x));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ripulisci(x, k)]));
  return v;
}

// Una formalizzazione "piatta" (come quella di Socrate) per una delle due persone
function sezione(f, chi) {
  const s = f[chi] || {};
  return {
    proposizioni: f.proposizioni || [],
    affermazioni: s.affermazioni || [],
    implicazioni: s.implicazioni || [],
    incompatibili: s.incompatibili || [],
  };
}

async function contraddizioniDi(f, battute) {
  const { formalizzazione, scartate } = verificaFormalizzazione(f, battute);
  if (scartate.length) console.log("Citazioni non riconducibili al dialogo, scartate:", scartate.length);
  const trovate = await trovaContraddizioni(formalizzazione);
  return { formalizzazione, lista: filtraContraddizioni(trovate.map(c => descriviContraddizione(c, formalizzazione))).slice(0, 8) };
}

function elencoContraddizioni(lista, indotte) {
  if (!lista.length) return "Nessuna.";
  const ramo = r => r.map(e => `${e.tipo}: "${e.testo}"${e.citazione ? ` (battuta ${e.battuta}: «${e.citazione}»)` : ""}${indotte && e.indotta ? " [indotta]" : ""}`).join(" → ");
  return lista.map((c, i) => `${i + 1}. [${c.superata ? "riconosciuta e superata" : "non riconosciuta"}] Da una parte: ${ramo(c.primo)}. Dall'altra: ${ramo(c.secondo)}.${c.motivo_incompatibilita ? ` Incompatibilità: ${c.motivo_incompatibilita}.` : ""}`).join("\n");
}

function testoPremessa(p, prop) {
  const minuscola = (t) => String(t || "").replace(/^\p{Lu}(?=\p{Ll})/u, c => c.toLowerCase());
  const n = (id, v) => `${v === false ? "non è vero che " : ""}${minuscola(prop[id] || id)}`;
  return p.tipo === "se" ? `se ${n(p.se, p.se_vera)}, allora ${n(p.allora, p.allora_vera)}` : n(p.proposizione, p.vera);
}

// chiediClaude(istruzioni, testo, maxTokens) → testo della risposta
async function smaschera(trascrizione, chiediClaude) {
  const dialogo = trascrizioneNumerata(trascrizione);
  const battuteRegina = battuteDi(trascrizione, "regina");
  const battuteSuddito = battuteDi(trascrizione, "suddito");

  // 1. L'IA traduce il dialogo in forma logica
  const f = leggiJSON(await chiediClaude(ISTRUZIONI_FORMALIZZAZIONE + "\n\n" + NOTA_TRASCRIZIONE, dialogo, 8000));
  const prop = Object.fromEntries((f.proposizioni || []).map(p => [p.id, p.testo]));

  // 2. Prolog: contraddizioni dei due e validità degli argomenti della Regina
  const suddito = await contraddizioniDi(sezione(f, "suddito"), battuteSuddito);
  // l'indicazione "indotta" (risposta a una trappola) arriva fino alla descrizione della contraddizione
  const regina = await contraddizioniDi(sezione(f, "regina"), battuteRegina);

  const argomenti = [];
  for (const a of (f.argomenti || []).slice(0, 8)) {
    const v = verificaCitazione(a.citazione, a.battuta, battuteRegina);
    if (v.esito === "assente") continue; // parole che la Regina non ha detto
    const valido = await argomentoValido(a, f.proposizioni || []).catch(() => null);
    if (valido === null) continue;
    argomenti.push({
      battuta: v.battuta,
      citazione: v.citazione,
      premesse: (a.premesse || []).map(p => testoPremessa(p, prop)),
      conclusione: testoPremessa({ tipo: "fatto", ...a.conclusione }, prop),
      valido,
    });
  }

  // 3. L'IA spiega i risultati del motore
  const elencoArgomenti = argomenti.length
    ? argomenti.map((a, i) => `${i + 1}. [${a.valido ? "VALIDO" : "NON VALIDO"}] Battuta R${a.battuta}: «${a.citazione}». Premesse dette: ${a.premesse.join("; ") || "nessuna"}. Conclusione: ${a.conclusione}.`).join("\n")
    : "Nessuno.";
  const spiegazione = leggiJSON(await chiediClaude(
    ISTRUZIONI_SPIEGAZIONE + "\n\n" + NOTA_TRASCRIZIONE,
    `TRASCRIZIONE:\n${dialogo}\n\nARGOMENTI DELLA REGINA (verificati dal motore logico):\n${elencoArgomenti}\n\nCONTRADDIZIONI DELLA REGINA:\n${elencoContraddizioni(regina.lista, false)}\n\nCONTRADDIZIONI DEL SUDDITO:\n${elencoContraddizioni(suddito.lista, true)}`,
    6000
  ));

  const trova = (lista, i) => (lista || []).find(x => Number(x.numero) === i + 1) || {};
  return ripulisci({
    sintesi: spiegazione.sintesi || "",
    argomenti: argomenti.map((a, i) => {
      const s = trova(spiegazione.argomenti, i);
      return { ...a, trucco: s.trucco || (a.valido ? "premessa decretata" : "passaggio che non regge"), premessa_arbitraria: a.valido ? s.premessa_arbitraria || "" : "", premessa_falsa: s.premessa_falsa || "", tensione: s.tensione || "", spiegazione: s.spiegazione || "" };
    }),
    contraddizioni_regina: regina.lista.map((c, i) => {
      const s = trova(spiegazione.contraddizioni_regina, i);
      return { ...c, titolo: s.titolo || `Contraddizione ${i + 1}`, spiegazione: s.spiegazione || "" };
    }),
    contraddizioni_suddito: suddito.lista.map((c, i) => {
      const s = trova(spiegazione.contraddizioni_suddito, i);
      if (s.da_ignorare === true) return null;
      return { ...c, indotta: s.indotta === true || [...c.primo, ...c.secondo].some(e => e.indotta), titolo: s.titolo || `Contraddizione ${i + 1}`, spiegazione: s.spiegazione || "" };
    }).filter(Boolean),
  });
}

module.exports = { smaschera };
