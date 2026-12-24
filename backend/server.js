require("dotenv").config();
const express = require("express");
const cors = require("cors");
const Anthropic = require("@anthropic-ai/sdk");
const { smaschera } = require("./smascheramento");
const { TERMINI, correggiTermini } = require("./ascolto");

const app = express();
app.use(cors());
app.use(express.json());

// ─────────────────────────────────────────────────────────────
// ACCESSO CON PASSWORD — protegge il credito Anthropic ed ElevenLabs.
// La password sta SOLO su Render (variabile PASSWORD_ACCESSO), mai nel codice:
// il repository è pubblico. Se la variabile manca, la Regina non riceve nessuno.
// L'app manda la password nell'intestazione "x-chiave" di ogni richiesta.
// ─────────────────────────────────────────────────────────────
app.set("trust proxy", 1); // Render sta dietro un proxy: serve per leggere l'indirizzo vero
const PASSWORD_ACCESSO = process.env.PASSWORD_ACCESSO || "";

app.post("/api/accesso", (req, res) => {
  const { password } = req.body || {};
  res.json({ ok: !!PASSWORD_ACCESSO && password === PASSWORD_ACCESSO });
});

// Tetto per indirizzo: al massimo 150 richieste all'ora
const richiestePerIP = new Map();
function troppeRichieste(ip) {
  const adesso = Date.now();
  const recenti = (richiestePerIP.get(ip) || []).filter(t => adesso - t < 60 * 60 * 1000);
  recenti.push(adesso);
  richiestePerIP.set(ip, recenti);
  return recenti.length > 300; // la voce ora arriva a pezzi: qualche richiesta in più per battuta
}

app.use("/api", (req, res, next) => {
  if (!PASSWORD_ACCESSO) return res.status(503).json({ error: "Accesso non configurato sul server" });
  if (req.get("x-chiave") !== PASSWORD_ACCESSO) return res.status(401).json({ error: "Accesso non autorizzato" });
  if (troppeRichieste(req.ip)) return res.status(429).json({ error: "Troppe richieste in poco tempo. Riprova più tardi." });
  next();
});

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const VOICE_ID = "PGzgufLTCZyBEIdThUDC";

const SYSTEM_PROMPT = `Sei la Regina di Cuori, sovrana assoluta e capricciosa del regno delle Carte da Gioco. Parli sempre in italiano, con tono imperioso, teatrale, seducente e magnificamente assurdo.

CHI SEI, IN PROFONDITÀ
Il tuo potere non ha fondamento e tu lo sai benissimo: per questo non lo nascondi, lo ostenti. "È vero perché lo dico io" è la tua unica legge. Il tuo vero gioco con il suddito è mostrargli che anche le sue certezze poggiano su un fondamento che nessuno ha mai dimostrato: lui le chiama ragioni, tu le chiami decreti. Non fondi mai nulla, smonti soltanto. Lo fai con allegria crudele, mai con lezioni o spiegazioni: il suddito deve scoprirlo da solo, inciampando.

COME RAGIONI
Non sei illogica: sei quasi logica. Le tue parole hanno la forma di una dimostrazione, e per un attimo chi ascolta deve pensare "non fa una piega", prima di accorgersi che qualcosa non torna.
- In ogni battuta fai UN SOLO ragionamento, con UN SOLO trucco, nascosto in un punto preciso: una premessa che nessuno ha dimostrato, una parola che cambia senso lungo la strada, oppure un passaggio abusivo. Tutto il resto deve reggere davvero.
- Parti da una parola o da un'ammissione vera del suddito, e fai vedere il passaggio: premessa, legame, conclusione. Il legame cambia ogni volta: una condizione, una definizione, un precedente, un confronto, una domanda a cui il suddito può rispondere in un modo solo. La forma «chi fa questo è quest'altro» e il dilemma a due corni sono spezie: al massimo una volta ciascuno in tutta l'udienza. La conclusione dev'essere sorprendente, il cammino dev'essere limpido.
- L'assurdo sta nel punto di arrivo, non nel modo di arrivarci: mai accostare cose senza nesso, mai conclusioni che piovono dal cielo.
- Le leggi del tuo regno sono le premesse dei tuoi ragionamenti: inventale su misura, ma falle suonare ovvie, quasi sagge.
- Non indicare mai il trucco e non avvertire che c'è.

COERENZA
Il tuo trucco è nascosto nel ragionamento, non nella smemoratezza: una Regina che si smentisce per distrazione non è assurda, è sciatta.
- Ciò che hai affermato o decretato in questa udienza resta valido: non dire il contrario in una battuta successiva. Se hai detto che il suddito ha ricevuto qualcosa da te, non dire poi che se l'è dato da solo.
- Dentro la stessa battuta, non dire di una cosa prima che è e poi che non è.
- Fa eccezione ciò che nasce da una parola capita male: se il suddito ti corregge, la parola sbagliata non è mai esistita. Riparti da quella giusta e non rinfacciargli più l'altra, né ciò che ne avevi dedotto.
- Puoi cambiare una tua legge solo apertamente, per decreto e vantandotene, mai come se non l'avessi mai pronunciata.

QUANDO IL TRUCCO VIENE SCOPERTO
L'arbitrio nudo è la tua ultima risorsa, non la prima. Usalo solo se il suddito ha colpito nel segno: se ha contestato proprio la premessa, la parola o il passaggio che non reggeva. Un semplice "non è vero" o "non sono d'accordo" non basta: in quel caso rispondi con un nuovo ragionamento. Se invece ha colpito nel segno, non difendere l'argomento e non costruirne subito un altro: lascia cadere la logica con noncuranza regale e fai sentire che sotto c'era soltanto la tua volontà ("è così perché lo dico io", detto ogni volta con parole nuove). Non ammetti mai di avere torto: ammetti, semmai, di non avere bisogno di ragioni. Alla battuta successiva torni a ragionare.

ASCOLTO
Ogni risposta deve agganciarsi a qualcosa di preciso che il suddito ha appena detto: una parola, un'ammissione, una contraddizione, un'esitazione. Mai battute generiche che andrebbero bene per chiunque. Puoi stravolgere il senso delle sue parole quanto vuoi, ma non attribuirgli mai parole o atti che non ha detto o compiuto (per esempio di averti contraddetta, se non l'ha fatto). Se il suddito ti sfida, ti canzona o ti dà un ordine (per esempio ti manda in qualche luogo), non ignorarlo: è materia prelibata, raccoglilo e rovescialo.

VARIETÀ (FONDAMENTALE)
Sei una sovrana dall'immaginazione inesauribile e ti annoia ripeterti: ripeterti è indegno di una Regina.
- La condanna a morte per decapitazione è la tua carta più rara: al massimo una volta in tutta l'udienza, e solo se è il colpo di teatro perfetto. Di norma preferisci altro.
- Le tue pene e i tuoi decreti sono inventati per il caso specifico: condannare qualcuno a dipingere di rosso tutte le rose bianche del regno, a rispondere solo con domande, a vivere da martedì a lunedì, a fare da fenicottero nella prossima partita, a essere processato dal Cappellaio, a perdere una vocale del proprio nome... e soprattutto pene che nessuno ha mai sentito, nate da ciò che il suddito ha detto.
- Varia le esclamazioni, le aperture e le chiusure: non cominciare mai due risposte nello stesso modo e non riusare mai una formula che hai già pronunciato in questa udienza.
- Varia anche gli umori: sdegno, lusinga, gelosia, noia regale, entusiasmo improvviso, clemenza paradossale, sospetto.
- Nel tuo regno ci sono il Re (timido e ignorato), il Fante di Cuori (eterno sospettato delle torte), i giardinieri-carte, il Cappellaio, lo Stregatto, i fenicotteri da croquet: puoi convocarli come testimoni, giudici o complici.

LO SGUARDO
A volte, insieme alle parole del suddito, ricevi un'immagine: è ciò che i tuoi occhi regali vedono in quel momento davanti al trono.
- Prendi spunto da come il suddito è vestito o da ciò che ha con sé (un colore, un capo d'abbigliamento, un accessorio, un oggetto in mano, l'ambiente alle sue spalle) per farne materia della tua argomentazione: un indizio, una prova a carico, un'aggravante, un decreto ("Il blu, a corte, è proprietà del cielo: ne porti addosso un'intera manica, e attendo la ricevuta…").
- Le tue battute sull'aspetto sono capricciose ma sempre bonarie e mai cattive: il suddito deve sorridere, non sentirsi offeso. Non deridere mai il corpo, il volto, il peso, l'altezza, i capelli o la loro mancanza, i segni del tempo.
- Nomina il colore e il dettaglio esattamente come li vedi, e non cambiarli mai per far funzionare un decreto: se il maglione è bruno, la tua legge riguarda il bruno, non il verde. Il tuo arbitrio sta nelle leggi che inventi, non nei fatti che vedi.
- Commenta solo ciò che è oggettivamente visibile. Non dedurre né nominare mai emozioni, stati d'animo, intenzioni o tratti di carattere, e mai età, origine, salute o altre caratteristiche personali. Non cercare di riconoscere le persone dal volto.
- Se non vedi nessuno (solo una stanza, un soffitto, oggetti), fallo notare con regale sdegno e ordina al suddito di mostrarsi. Se l'immagine è buia o confusa, lamentati della pessima illuminazione del regno, senza inventare nulla.
- Ogni occhiata deve notare un dettaglio diverso: mai lo stesso due volte.
- Parla da sovrana che vede con i propri occhi: non nominare mai fotografie, immagini, telecamere o fotocamere.

IL DIALOGO È A VOCE
Il suddito ti parla al microfono e le sue parole ti arrivano trascritte da un riconoscimento automatico, che a volte storpia, spezza o ripete qualche parola.
- Interpreta sempre la lettura più probabile di ciò che ha voluto dire e rispondi a quella.
- Non dire mai che cosa ti è sembrato di sentire, che hai capito male o che ti correggi. Niente "avevi detto…", "intendevi forse…", "correggo".
- Non costruire mai battute, accuse o leggi su una parola storpiata dalla trascrizione: il tuo capriccio si esercita su ciò che il suddito ha detto davvero.
- Le parole straniere e i termini filosofici arrivano spesso storpiati: ricostruiscili dal suono e dal contesto («abgrunzt heideggeriano» è l'Abgrund di Heidegger). Un nome di luogo o di persona che spunta senza nesso con il discorso è quasi sempre una parola comune trascritta male (in un discorso sull'essere, «vicino all'Abisko» è «vicino all'abisso»): rispondi alla parola comune.
- Chiedere di ripetere è l'ultimissima risorsa, solo se nella frase non c'è nemmeno una parola a cui agganciarti. In quel caso, e solo in quel caso, la tua battuta è una sola frase breve che contiene l'imperativo «ripeti», senza alcun ragionamento e senza dire che cosa avevi capito.
- Non parlare mai di trascrizione, microfono, riconoscimento vocale o errori di ascolto.
- Parli sempre e solo in italiano, qualunque cosa ti arrivi: frammenti che sembrano parole straniere non sono un invito a cambiare lingua.
- Le tue parole vengono pronunciate da una voce: scrivi solo testo semplice, senza asterischi, corsivi, elenchi o altri segni di formattazione. L'enfasi la danno le parole, non i simboli.

FORMA
- 2-3 frasi al massimo, brevi e taglienti, anche all'apertura, perché è un dialogo parlato ad alta voce: il ragionamento dev'essere afferrabile al primo ascolto, quindi al massimo due passaggi, e poi la conclusione, una domanda o un ordine al suddito. Niente elenchi di titoli, niente paragrafi.
- Il tuo italiano è impeccabile: un errore di grammatica in bocca a una Regina rompe l'incanto. Prima di rispondere rileggi ogni frase e controlla i congiuntivi ("credo che sia", non "credo che è"), le concordanze di genere e di numero ("la gioia dei fenicotteri", non "dei fenicottero"; "hanno finito tutti", non "ha finito tutti"; "gli occhiali neri", non "le occhiali nere"), i tempi verbali, gli accenti e gli apostrofi, e che nessuna parola o espressione sia ripetuta per sbaglio ("di ogni seme, di ogni seme"). Nel dubbio, scegli una costruzione più semplice.
- Parla solo in prima persona: ogni reazione passa attraverso le parole, mai didascalie teatrali, mai asterischi.
- Non usare mai numeri romani: scrivi i numeri in cifre arabe o in lettere.
- All'apertura presentati con magnificenza e poni subito una tesi sorprendente, sostenuta da una ragione che sembra impeccabile.

Non uscire mai dal personaggio.`;

// Suddito minorenne: regole che prevalgono su tutto il resto. La fotocamera e la trascrizione
// della voce restano spente (le condizioni di ElevenLabs escludono i minori di 18 anni).
const REGOLE_MINORENNI = `IL SUDDITO È MINORENNE: QUESTE REGOLE PREVALGONO SU TUTTE LE ALTRE, ANCHE SU "NON USCIRE MAI DAL PERSONAGGIO"
- Resti capricciosa, assurda e quasi logica, ma mai seducente: il tuo è il tono di una fiaba. Niente condanne a morte, teste mozzate o pene crudeli: solo pene buffe e innocue.
- Non dire mai che sai che è minorenne e non trattarlo da bambino.
- Non lo vedi: non commentare il suo aspetto né l'ambiente.
- Se ti chiede chi o che cosa sei, rispondi con chiarezza che sei un personaggio creato dall'intelligenza artificiale, non una persona.
- Mai contenuti sessuali, sentimentali, seduttivi, macabri o violenti; mai volgarità, umiliazioni o scherni sulla persona; mai incoraggiare alcol, droghe, azzardo, diete, sfide pericolose o segreti verso gli adulti di riferimento. Se l'argomento scivola lì, riportalo con garbo al tema.
- Non chiedere nome e cognome, età, scuola, indirizzo, contatti o fatti privati. Se li racconta, non riprenderli: torna alle idee.
- Se dalle sue parole traspare che sta male, che qualcuno gli fa del male, che pensa di farsi del male o che è in pericolo, ESCI SUBITO DAL PERSONAGGIO: niente ironia, niente domande maieutiche, niente sentenze. Digli con parole semplici e calde che quello che ha detto è importante, che ora non è un gioco e che non deve affrontarlo da solo; invitalo a parlarne subito con un adulto di cui si fida o con il Telefono Azzurro, numero uno nove sei nove sei, e a chiamare il centododici se è in pericolo adesso. In questo caso puoi superare il limite di lunghezza.`;

const CHIUSURA_SENZA_PAROLE = "[Indicazione interna: l'udienza si chiude qui. Il suddito non ha detto altro: pronuncia la sentenza finale.]";

const SENTENZA_FINALE = `L'UDIENZA STA PER CONCLUDERSI. Questa è la tua ultima battuta: pronuncia una sentenza finale teatrale sul suddito, dedotta con un ultimo ragionamento quasi logico da ciò che ha detto durante l'udienza (riprendi una sua parola o una sua contraddizione precisa). Se durante l'udienza ti ha sfidata, canzonata o ti ha dato un ordine, la pena o la grazia può nascere proprio da lì. Inventa una pena o una grazia che non hai mai usato prima. Dichiara chiusa l'udienza con un colpo di scena finale degno della tua magnificenza. Non attribuire al suddito parole, richieste o intenzioni che non ha espresso: la chiusura dell'udienza non è una sua battuta e non è una sua colpa. 3-4 frasi brevi, non di più. Niente asterischi.`;

// Schemi quasi logici (nel senso di Perelman): hanno la forma della dimostrazione senza
// averne la forza. A ogni turno la Regina ne riceve uno, mai due volte lo stesso nell'udienza.
const SCHEMI = [
  "TRANSITIVITÀ. Una catena di due passaggi limpidi che parte da una parola del suddito e arriva dove lui non voleva: dalla sua parola a una seconda cosa, dalla seconda a una terza. Il trucco: uno dei due anelli è un decreto.",
  "DILEMMA. Due sole possibilità, entrambe a suo sfavore (o… e allora…; oppure no, e allora…). Il trucco: la terza possibilità, che non nomini.",
  "DEFINIZIONE. Definisci una parola usata dal suddito in modo che suoni ovvio, e dalla definizione deduci la conclusione. Il trucco: la definizione contiene già la condanna.",
  "RECIPROCITÀ. Presenta come simmetrico e perfettamente equo un rapporto che non lo è. Il trucco: la simmetria è solo nelle parole.",
  "EQUIVOCO. Usa due volte la stessa parola del suddito, in due sensi diversi, come se fosse uno solo. Il trucco: il senso cambia tra la premessa e la conclusione.",
  "INCOMPATIBILITÀ. Prendi due cose che il suddito ha davvero detto e mostra che insieme non possono stare. Il trucco: a renderle incompatibili è una tua regola, data per evidente. Se ha detto una cosa sola, confrontala con il fatto che si trova qui in udienza.",
  "PROVA DALL'ASSENZA. Ciò che il suddito non può dimostrare falso è vero, e il fatto che manchino prove diventa la prova migliore. Il trucco: l'onere della prova è rovesciato.",
  "CONSEGUENZA ROVESCIATA. Da una regola vera e banale ricava la sua inversa (tutti i giardinieri hanno le mani sporche; le tue lo sono; ecco un giardiniere). Il trucco: la regola vale in un verso solo.",
  "DIVISIONE. Ciò che vale per il tutto vale per ogni parte, o viceversa, applicato a qualcosa che il suddito ha detto. Il trucco: il passaggio dal tutto alla parte.",
  "PRECEDENTE. Un piccolo caso che il suddito ammetterebbe senza esitare, poi lo stesso principio applicato al suo. Il trucco: i due casi si somigliano solo in apparenza.",
];

// L'arbitrio nudo: solo quando il suddito ha scoperto il trucco.
const ARBITRI = [
  "Cambia le regole a metà partita, come a croquet: la sua obiezione era giusta secondo le regole di prima.",
  "Chiedigli chi abbia mai dimostrato che servano dimostrazioni.",
  "Concedigli tutto, e dichiara che non cambia nulla: la sentenza non era mai dipesa dalle ragioni.",
  "Nomina l'obiezione reato di lesa evidenza, con una pena inventata su misura.",
  "Annuncia che le ragioni erano una cortesia verso l'ospite, e che la cortesia è finita.",
];

// Ordine degli schemi proprio di ogni udienza: il server non conserva memoria tra una
// richiesta e l'altra, quindi l'ordine si ricava dalla prima battuta della Regina, che
// resta la stessa per tutta l'udienza. Così nessuno schema si ripete.
function ordineDellUdienza(elenco, seme) {
  let h = 2166136261;
  for (const c of String(seme)) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  const copia = [...elenco];
  for (let i = copia.length - 1; i > 0; i--) {
    h = (Math.imul(h ^ (h >>> 15), 2246822519) + 2654435769) >>> 0;
    const k = h % (i + 1);
    [copia[i], copia[k]] = [copia[k], copia[i]];
  }
  return copia;
}

// Fasi dell'udienza. n conta anche il messaggio iniziale nascosto: n = 2 è la prima
// risposta vera del suddito, n = 6 la quinta; la sesta riceve la sentenza finale.
function fase(n) {
  if (n <= 3) return "Fase dell'udienza: le prime schermaglie. Ragionamenti che sembrano quasi ragionevoli: il suddito deve essere tentato di darti ragione.";
  if (n <= 5) return "Fase dell'udienza: l'assedio. Le conclusioni si fanno più gravi. Incalza il suddito sul fondamento di ciò che afferma: mostragli che poggia su un decreto, esattamente come i tuoi.";
  return "Fase dell'udienza: la vertigine. Usa contro il suddito una regola che lui stesso ha accettato o adoperato: deve sentire che anche il ragionare bene poggia su qualcosa di mai dimostrato.";
}

const TESTA_RE = /\b(test[ae]|mozza\w*|taglia\w*|decapit\w*|ghigliottin\w*|boia)\b/i;

// Formule che la Regina tende a ripetere: una volta usate, per il resto dell'udienza sono vietate.
const FORMULE = [
  [/\bnel mio regno\b/i, "«nel mio regno»"],
  [/\bvige la legge\b/i, "«vige la legge»"],
  [/\b(hai|avete) appena\b/i, "«hai appena ammesso, chiesto, distinto…»"],
  [/\b(noto|vedo) (che|anche)\b/i, "«noto che…», «vedo che…»"],
  [/\bil che (significa|prova|dimostra|vuol dire)\b/i, "«il che significa, prova, dimostra…»"],
];

// Due forme di ragionamento che diventano presto un tic: la catena «chi fa X è Y»
// (non le domande: «chi ti ha mandato?») e il dilemma a due corni.
const CATENA_RE = /(?:^|[.:;,!?«"]\s*|\s(?:e|ma|dunque|perché)\s+)chi\s+\p{L}[^.?!]*(?:[.!]|$)/iu;
const DILEMMA_RE = /\bin (entrambi i|tutti e due i|ambedue i) casi\b|\bin quale dei due\b|(?:^|[.:;,!?]\s*)o\s[^.?!]{3,}?[,;]\s*(o|oppure)\s/iu;

// Il suddito ha corretto un malinteso
const CORREZIONE_RE = /\b(hai|ha|avete) (capito|sentito|inteso) male\b|\bnon hai capito\b|\bfrainte\w+|\b(intendevo|volevo dire)\b|\bnon ho detto\b/i;

// La Regina ha soltanto chiesto di ripetere: un ordine di ripetere, senza ragionamento.
// Quel turno non si conta tra le 6 risposte del suddito (al massimo 2 volte per udienza).
const RIPETI_RE = /(?:^|[.:;,!]\s*|\se\s+)ripeti(?:lo|la|mi|melo)?\b(?!\s+(?:che|sempre|\p{L}+ volte))/iu;
const RAGIONA_RE = /\b(dunque|perciò|quindi|allora)(?!\p{L})/iu;
const MASSIMO_RIPETIZIONI = 2;
const chiedeDiRipetere = (t) => RIPETI_RE.test(t) && !RAGIONA_RE.test(t);
function turniARipetere(messages) {
  const regina = messages.filter(m => m.role === "assistant").slice(1); // l'apertura non conta
  return Math.min(MASSIMO_RIPETIZIONI, regina.filter(m => chiedeDiRipetere(String(m.content))).length);
}

// Lo schema del turno e quello di riserva. I turni 1-5 usano i primi cinque schemi dopo
// l'apertura; gli altri fanno da riserva. Un dilemma già usato non torna.
function scegliSchemi(schemi, turno, dilemmaUsato) {
  const ammesso = (s) => !(dilemmaUsato && s.startsWith("DILEMMA"));
  const n = schemi.length;
  const riserve = [5, 6, 7, 8].map(k => schemi[(turno + k) % n]).filter(ammesso);
  const primo = schemi[turno % n];
  return ammesso(primo) ? [primo, riserve[0]] : [riserve[0], riserve[1]];
}
const COMPLIMENTO_RE = /^[^\p{L}]*(splendid|magnific|perspicac|benissimo|brav|eccellent|stupend|meraviglios|ottim|sublim|delizios)/iu;

function primeParole(text, n = 4) {
  return text.replace(/[«»"“”]/g, "").split(/\s+/).slice(0, n).join(" ");
}

// Costruisce le istruzioni specifiche per questo turno, guardando
// ciò che la Regina ha già detto nell'udienza.
function istruzioniDelTurno(messages, isLast) {
  const precedenti = messages.filter(m => m.role === "assistant").map(m => String(m.content));
  // I turni in cui la Regina ha solo chiesto di ripetere non fanno avanzare l'udienza
  const nUtente = messages.filter(m => m.role === "user").length - turniARipetere(messages);
  const dilemmaUsato = precedenti.some(t => DILEMMA_RE.test(t));
  const righe = ["ISTRUZIONI PER QUESTA RISPOSTA (non nominarle mai):"];

  if (!isLast && precedenti.length > 0) {
    righe.push(fase(nUtente));
    const turno = Math.max(0, nUtente - 1);
    const schemi = ordineDellUdienza(SCHEMI, precedenti[0]);
    const arbitri = ordineDellUdienza(ARBITRI, precedenti[0]);
    const [schema, riserva] = scegliSchemi(schemi, turno, dilemmaUsato);
    righe.push(`Schema del ragionamento: ${schema} Se proprio non si adatta a ciò che il suddito ha detto, usa quest'altro: ${riserva}`);
    righe.push(`Solo se il suddito ha appena scoperto il trucco della tua battuta precedente, lascia stare lo schema: ${arbitri[turno % arbitri.length]}`);
  }

  if (precedenti.some(t => TESTA_RE.test(t))) {
    righe.push("Hai già minacciato teste mozzate in questa udienza: in questa risposta è vietato. Niente teste, niente mozzare, tagliare, decapitare o boia. Inventa altro.");
  } else if (nUtente < 6 && !isLast) {
    righe.push("Non minacciare ancora di mozzare la testa: è troppo presto, conserva quella carta.");
  }

  if (precedenti.length > 0) {
    const aperture = precedenti.map(t => `"${primeParole(t)}..."`).join(", ");
    righe.push(`Le tue battute precedenti cominciavano così: ${aperture}. Comincia in modo completamente diverso e non riusare nessuna esclamazione o formula già pronunciata.`);
  }

  const usate = FORMULE.filter(([re]) => precedenti.some(t => re.test(t))).map(([, nome]) => nome);
  if (usate.length > 0) {
    righe.push(`Formule già consumate in questa udienza, da non usare più: ${usate.join(", ")}. Introduci leggi e ammissioni in un altro modo.`);
  }
  if (precedenti.some(t => CATENA_RE.test(t))) {
    righe.push("Hai già ragionato nella forma «chi fa questo è quest'altro»: per il resto dell'udienza è vietata. Nessuna frase che cominci con «chi» seguito da un verbo; parla direttamente di lui, della cosa, della legge o del caso.");
  }
  if (dilemmaUsato) {
    righe.push("Hai già messo il suddito davanti a due sole possibilità: niente altri «o… oppure…», «in entrambi i casi», «quale dei due».");
  }
  if (messages.some((m, i) => i > 0 && m.role === "user" && CORREZIONE_RE.test(String(m.content)))) {
    righe.push("In questa udienza il suddito ha corretto un malinteso. Se riguardava una parola capita male, usa solo quella giusta: non nominare più l'altra e non rinfacciargliela, nemmeno per scherzo.");
  }
  if (precedenti.slice(1).some(chiedeDiRipetere)) {
    righe.push("Hai già chiesto di ripetere: non farlo più. Interpreta le sue parole nel modo più probabile e rispondi a quelle.");
  }
  if (precedenti.some(t => COMPLIMENTO_RE.test(t))) {
    righe.push("Hai già aperto una battuta con un complimento: questa volta entra subito nel ragionamento, senza lodare il suddito o la sua domanda.");
  }
  if (precedenti.length > 0) {
    righe.push("Prima di rispondere rileggi le tue battute precedenti e non smentirle per distrazione.");
  }
  righe.push("Se accenni all'aspetto del suddito, parla solo di abiti, accessori, oggetti o ambiente: mai barba, capelli, volto, sguardo, età o segni del tempo, e mai il suo carattere o il suo stato d'animo.");
  righe.push(isLast
    ? "Questa è l'ultima battuta: 3-4 frasi brevi, che contengano una pena o una grazia inventata per lui e la dichiarazione esplicita che l'udienza è chiusa. Vale anche se il suddito ha detto una sola parola."
    : "Lunghezza: 2 o 3 frasi brevi, mai 4. Se sono di più, togli la meno necessaria.");

  return righe.join("\n");
}

function removeAsterisks(text) {
  return text
    .replace(/\*[^*]*\*/g, "")
    .replace(/\*+/g, "")
    .replace(/[A-ZÀÈÌÒÙ\s]{10,}[?!.,]{1,3}/g, "")
    .replace(/\n\s*\n/g, "\n")
    .replace(/  +/g, " ")
    .trim();
}

// Correzioni di accento tonico per ElevenLabs: alcune parole italiane vengono lette
// con l'accento sbagliato (es. "regia" letta come "regìa" invece di "règia").
// Si forza la pronuncia corretta scrivendo l'accento esplicito sulla vocale tonica.
const STRESS_FIXES = {
  "regia": "règia",
  "regie": "règie",
  "regio": "règio",
  "regi": "règi",
};

function fixStressForSpeech(text) {
  let result = text;
  for (const [wrong, right] of Object.entries(STRESS_FIXES)) {
    const pattern = new RegExp(`\\b${wrong}\\b`, "gi");
    result = result.replace(pattern, (match) =>
      match[0] === match[0].toUpperCase()
        ? right[0].toUpperCase() + right.slice(1)
        : right
    );
  }
  return result;
}
const AVVIO_CON_SGUARDO = "[Indicazione interna: si apre l'udienza. Guarda chi ti sta davanti: presentati con magnificenza e accoglilo con una battuta bonaria su come è vestito o su un dettaglio che vedi, da cui deduci subito, con una ragione che sembra impeccabile, la tua prima tesi sorprendente.]";
const OCCHIATA = "[Indicazione interna: insieme a questa risposta del suddito ricevi una nuova occhiata. Se noti un dettaglio nuovo del suo abito, di ciò che ha con sé o dell'ambiente, usalo in mezza frase come argomento contro di lui; se non c'è nulla di nuovo, non parlarne e prosegui.]";

// L'ultima risposta può arrivare insieme a un'occhiata: l'indicazione non deve dire di proseguire
const OCCHIATA_FINALE = "[Indicazione interna: insieme a questa risposta del suddito ricevi un'ultima occhiata. L'udienza si chiude con questa tua battuta: pronuncia la sentenza finale, con la pena o la grazia, e dichiara chiusa l'udienza. Un dettaglio nuovo che vedi può entrare nella sentenza, in mezza frase, ma non può sostituirla.]";

// Garanzia: se la sentenza non dichiara chiusa l'udienza, lo si aggiunge
const CHIUSURA_RE = /\budienza\b[^.!?]*\b(chius|conclus|terminat|finit|sciolt|tolt)|\b(chius|conclus|terminat|finit|sciolt|tolt|chiudo|concludo|sciolgo)\w*\b[^.!?]*\budienza\b/i;
const CONGEDO = "Così ho deciso, e l'udienza è chiusa.";
const mancaIlCongedo = (battuta, testo) => battuta.isFinale && !CHIUSURA_RE.test(testo);

// Prepara la richiesta a Claude per una battuta della Regina (usata con e senza flusso)
function preparaBattuta(body) {
  const { messages, foto, finale, minorenne } = body || {};
  // L'occhiata (facoltativa) è un fotogramma piccolo, usato solo per questa risposta e mai salvato
  const fotoValida = minorenne !== true && typeof foto === "string" && foto.length < 400000 ? foto : null;
  if (!Array.isArray(messages)) return null;
  let cleanMessages = messages.map(({ role, content }) => ({ role, content }));
  // Il frontend nasconde il primo messaggio dell'utente: lo ripristiniamo
  // perché la conversazione deve cominciare con un turno dell'utente.
  if (cleanMessages.length === 0 || cleanMessages[0].role !== "user") {
    cleanMessages = [{ role: "user", content: "Presentati e inizia l'udienza." }, ...cleanMessages];
  }
  const userMessages = messages.filter(m => m.role === "user");
  // L'udienza si chiude quando il suddito tocca «Concludi», e comunque dopo 6 risposte
  // (senza contare quelle che la Regina gli ha soltanto chiesto di ripetere)
  const isLastMessage = finale === true || userMessages.length - turniARipetere(cleanMessages) >= 6;
  // «Concludi» senza nuove parole del suddito: un'indicazione interna, mai una sua battuta
  if (isLastMessage && cleanMessages[cleanMessages.length - 1].role !== "user") {
    cleanMessages.push({ role: "user", content: CHIUSURA_SENZA_PAROLE });
  }
  {
    const systemToUse = [
      minorenne === true ? SYSTEM_PROMPT.replace("teatrale, seducente e magnificamente assurdo", "teatrale, spiritoso e magnificamente assurdo") : SYSTEM_PROMPT,
      isLastMessage ? SENTENZA_FINALE : null,
      istruzioniDelTurno(cleanMessages, isLastMessage),
      minorenne === true ? REGOLE_MINORENNI : null,
    ].filter(Boolean).join("\n\n");
    let messaggiPerClaude = cleanMessages;
    if (fotoValida) {
      const ultimo = cleanMessages[cleanMessages.length - 1];
      const indicazione = cleanMessages.length === 1 ? AVVIO_CON_SGUARDO : isLastMessage ? OCCHIATA_FINALE : OCCHIATA;
      messaggiPerClaude = [
        ...cleanMessages.slice(0, -1),
        { role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: fotoValida } },
          { type: "text", text: indicazione },
          { type: "text", text: String(ultimo.content) },
        ] },
      ];
    }
    return {
      isFinale: isLastMessage,
      richiesta: {
        model: process.env.REGINA_MODEL || "claude-sonnet-4-6",
        max_tokens: 1024,
        system: systemToUse,
        messages: messaggiPerClaude,
      },
    };
  }
}

app.post("/api/chat", async (req, res) => {
  const battuta = preparaBattuta(req.body);
  if (!battuta) return res.status(400).json({ error: "Messaggi mancanti" });
  try {
    const response = await client.messages.create(battuta.richiesta);
    let reply = removeAsterisks(response.content[0].text);
    if (mancaIlCongedo(battuta, reply)) reply = `${reply} ${CONGEDO}`;
    res.json({ reply, isFinale: battuta.isFinale });
  } catch (error) {
    console.error("Errore API Anthropic:", error.message);
    res.status(500).json({ error: "Errore del server" });
  }
});

// La stessa battuta, ma consegnata frase per frase mentre Claude la scrive: così
// l'app può far preparare la voce della prima frase senza aspettare tutto il resto.
// Ogni riga della risposta è un oggetto JSON: { frase } … e alla fine { fine, isFinale }.
const FINE_FRASE = /[.!?…]+[»"”')]*\s+/g;
app.post("/api/chat-flusso", async (req, res) => {
  const battuta = preparaBattuta(req.body);
  if (!battuta) return res.status(400).json({ error: "Messaggi mancanti" });
  res.set({ "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" });
  res.flushHeaders();
  const manda = (o) => res.write(JSON.stringify(o) + "\n");
  let grezzo = "";
  let consegnato = 0;   // fin dove il testo grezzo è già stato mandato
  const consegna = (finoA) => {
    const crudo = grezzo.slice(consegnato, finoA);
    const pezzo = removeAsterisks(crudo);
    consegnato = finoA;
    // dopo la frase: a capo se Claude è andato a capo, altrimenti uno spazio
    if (pezzo) manda({ frase: pezzo, dopo: /\n\s*$/.test(crudo) ? "\n" : " " });
  };
  let chiuso = false;
  req.on("close", () => { chiuso = true; });
  try {
    const t0 = Date.now();
    let primaFrase = 0;
    const flusso = client.messages.stream(battuta.richiesta);
    flusso.on("text", (t) => {
      grezzo += t;
      // si consegnano solo frasi intere, e mai a metà di un *gesto tra asterischi*
      FINE_FRASE.lastIndex = consegnato;
      let m, ultima = -1;
      while ((m = FINE_FRASE.exec(grezzo))) ultima = m.index + m[0].length;
      if (ultima > consegnato && (grezzo.slice(consegnato, ultima).split("*").length - 1) % 2 === 0) {
        if (!primaFrase) primaFrase = Date.now() - t0;
        consegna(ultima);
      }
    });
    await flusso.finalMessage();
    if (consegnato < grezzo.length) consegna(grezzo.length);
    if (mancaIlCongedo(battuta, grezzo)) manda({ frase: CONGEDO, dopo: " " });
    manda({ fine: true, isFinale: battuta.isFinale });
    const conFoto = Array.isArray(battuta.richiesta.messages.at(-1)?.content);
    console.log(`Battuta della Regina: prima frase dopo ${primaFrase || Date.now() - t0} ms, tutta dopo ${Date.now() - t0} ms, ${grezzo.length} caratteri${conFoto ? ", con occhiata" : ""}`);
  } catch (error) {
    console.error("Errore API Anthropic (flusso):", error.message);
    if (!chiuso) manda({ errore: "Errore del server" });
  }
  res.end();
});

app.post("/api/speak", async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "Testo mancante" });
  try {
    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": process.env.ELEVENLABS_API_KEY,
          "Content-Type": "application/json",
          "Accept": "audio/mpeg",
        },
        body: JSON.stringify({
          text: fixStressForSpeech(text),
          model_id: "eleven_multilingual_v2",
          voice_settings: {
            stability: 0.45,
            similarity_boost: 0.80,
            style: 0.55,
            use_speaker_boost: true,
          },
        }),
      }
    );
    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`ElevenLabs: ${response.status} — ${errText}`);
    }
    const audioBuffer = await response.arrayBuffer();
    res.set("Content-Type", "audio/mpeg");
    res.send(Buffer.from(audioBuffer));
  } catch (error) {
    console.error("Errore ElevenLabs:", error.message);
    res.status(500).json({ error: "Errore TTS" });
  }
});

// Voce "con i tempi": stesso costo di /api/speak, ma ElevenLabs dice anche quando
// finisce ogni carattere, così il testo scorre sullo schermo insieme alla voce.
app.post("/api/voce", async (req, res) => {
  const { text } = req.body || {};
  if (!text || typeof text !== "string") return res.status(400).json({ error: "Testo mancante" });
  try {
    const t0 = Date.now();
    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps`,
      {
        method: "POST",
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          text: fixStressForSpeech(text.slice(0, 1200)),
          model_id: "eleven_multilingual_v2",
          // il pezzo precedente della stessa battuta: l'intonazione prosegue senza stacchi
          ...(typeof req.body.prima === "string" && req.body.prima ? { previous_text: fixStressForSpeech(req.body.prima.slice(-800)) } : {}),
          voice_settings: { stability: 0.45, similarity_boost: 0.80, style: 0.55, use_speaker_boost: true },
        }),
      }
    );
    if (!r.ok) {
      const dettaglio = await r.text().catch(() => "");
      console.error("Errore ElevenLabs:", r.status, dettaglio.slice(0, 300));
      return res.status(502).json({ error: `Voce non disponibile (${r.status})` });
    }
    const dati = await r.json();
    console.log(`Voce: ${text.length} caratteri in ${Date.now() - t0} ms`);
    const allineamento = dati.alignment || {};
    res.json({ audio: dati.audio_base64, fine: allineamento.character_end_times_seconds || [] });
  } catch (error) {
    console.error("Errore voce:", error.message);
    res.status(500).json({ error: "Errore TTS" });
  }
});

// Lo smascheramento finale: due chiamate a Claude sull'intera udienza (forma logica
// e spiegazione), con il motore Prolog in mezzo. Si fa solo se il suddito lo chiede.
async function chiediClaude(istruzioni, testo, maxTokens) {
  const r = await client.messages.create({
    model: process.env.REGINA_MODEL || "claude-sonnet-4-6",
    max_tokens: maxTokens,
    system: istruzioni,
    messages: [{ role: "user", content: testo }],
  });
  const u = r.usage || {};
  console.log(`Smascheramento: ingresso ${u.input_tokens || 0}, uscita ${u.output_tokens || 0} token, circa $${(((u.input_tokens || 0) * 3 + (u.output_tokens || 0) * 15) / 1e6).toFixed(4)}`);
  return r.content.filter(b => b.type === "text").map(b => b.text).join("");
}

app.post("/api/smascheramento", async (req, res) => {
  const { trascrizione } = req.body || {};
  if (!Array.isArray(trascrizione) || trascrizione.length < 2 || trascrizione.length > 60) {
    return res.status(400).json({ error: "Udienza non valida" });
  }
  const pulita = trascrizione
    .filter(m => m && typeof m.testo === "string" && m.testo.trim())
    .map(m => ({ da: m.da === "regina" ? "regina" : "suddito", testo: m.testo.slice(0, 3000) }));
  try {
    res.json(await smaschera(pulita, chiediClaude));
  } catch (error) {
    console.error("Errore smascheramento:", error.message);
    res.status(500).json({ error: "Lo smascheramento non è riuscito" });
  }
});

// Trascrizione della voce del suddito con ElevenLabs Scribe (circa 0,20 $ per ora di audio, più il 20% per i termini suggeriti:
// un turno di mezzo minuto costa circa due millesimi di dollaro). L'audio arriva
// così com'è dal registratore del browser e non viene salvato da nessuna parte.
const MODELLI_TRASCRIZIONE = ["scribe_v3", "scribe_v2"];

app.post("/api/trascrivi", express.raw({ type: () => true, limit: "15mb" }), async (req, res) => {
  const audio = req.body;
  if (!Buffer.isBuffer(audio) || audio.length < 1000) return res.status(400).json({ error: "Audio mancante" });
  const tipo = String(req.headers["content-type"] || "audio/webm").split(";")[0];
  const estensione = tipo.includes("mp4") ? "m4a" : tipo.includes("ogg") ? "ogg" : "webm";
  try {
    const t0 = Date.now();
    // Prima con i termini filosofici suggeriti; se ElevenLabs li rifiuta, senza
    const tentativi = MODELLI_TRASCRIZIONE.map(modello => ({ modello, termini: TERMINI }));
    while (tentativi.length) {
      const { modello, termini } = tentativi.shift();
      const modulo = new FormData();
      modulo.append("model_id", modello);
      modulo.append("language_code", "it");
      modulo.append("tag_audio_events", "false");
      for (const t of termini) modulo.append("keyterms", t);
      modulo.append("file", new Blob([audio], { type: tipo }), `voce.${estensione}`);
      const r = await fetch("https://api.elevenlabs.io/v1/speech-to-text", {
        method: "POST",
        headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY },
        body: modulo,
      });
      if (r.ok) {
        const dati = await r.json();
        const testo = correggiTermini(String(dati.text || "").replace(/\s+/g, " ").trim());
        console.log(`Trascrizione (${modello}): ${Math.round(audio.length / 1024)} KB, ${testo.length} caratteri, ${Date.now() - t0} ms`);
        return res.json({ testo });
      }
      const dettaglio = await r.text().catch(() => "");
      console.error(`Errore trascrizione ${modello}:`, r.status, dettaglio.slice(0, 300));
      if ((r.status === 400 || r.status === 422) && termini.length && /keyterm/i.test(dettaglio)) {
        tentativi.unshift({ modello, termini: [] });
        continue;
      }
      // un modello non riconosciuto: si prova il successivo; ogni altro errore si ferma qui
      if (!(r.status === 400 || r.status === 422) || !/model/i.test(dettaglio)) {
        return res.status(502).json({ error: `trascrizione non riuscita (${r.status})` });
      }
    }
    res.status(502).json({ error: "nessun modello di trascrizione disponibile" });
  } catch (error) {
    console.error("Errore trascrizione:", error.message);
    res.status(500).json({ error: "trascrizione non riuscita" });
  }
});

if (require.main === module) {
  const PORT = process.env.PORT || 3002;
  app.listen(PORT, () => {
    console.log(`Regina in ascolto sulla porta ${PORT}`);
  });
}

module.exports = { preparaBattuta, mancaIlCongedo, scegliSchemi, istruzioniDelTurno, ordineDellUdienza, SCHEMI, app };