// Motore logico (ripreso da Socrate): trova le contraddizioni con Prolog (Tau Prolog)
// e, per la Regina, controlla se la conclusione di un argomento discende davvero
// dalle sue premesse. L'IA si limita a tradurre il dialogo in proposizioni;
// a stabilire che c'è una contraddizione, o che un argomento è valido, è il motore logico.

const pl = require('tau-prolog')
require('tau-prolog/modules/lists')(pl)

const REGOLE = `
:- use_module(library(lists)).

% Un letterale vale se è stato affermato, oppure se discende da una
% implicazione ammessa. La catena registra gli identificativi usati.
deriva(L, [A], _) :- afferma(A, L).
deriva(Q, [I|C], Visti) :- implica(I, P, Q), \\+ member(P, Visti), deriva(P, C, [P|Visti]).

opposto(pos(P), neg(P)).

% Contraddizione diretta: vale una proposizione e anche la sua negazione.
contraddizione(diretta, nessuno, L, C1, M, C2) :-
    opposto(L, M), deriva(L, C1, [L]), deriva(M, C2, [M]).

% Contraddizione per incompatibilità: valgono due proposizioni che non possono stare insieme.
contraddizione(incompatibili, X, L, C1, M, C2) :-
    incompatibili(X, L, M), deriva(L, C1, [L]), deriva(M, C2, [M]).
`

const ID = /^[a-z][a-z0-9_]{0,30}$/

function letterale(id, vero) {
  return `${vero === false ? 'neg' : 'pos'}(${id})`
}

// Costruisce i fatti Prolog dalla formalizzazione in JSON prodotta dall'IA,
// scartando tutto ciò che non ha la forma attesa.
function costruisciFatti(f) {
  const prop = new Set((f.proposizioni || []).map(p => p.id).filter(id => ID.test(id)))
  const fatti = []
  for (const a of f.affermazioni || []) {
    if (ID.test(a.id) && prop.has(a.proposizione)) fatti.push(`afferma(${a.id}, ${letterale(a.proposizione, a.vera)}).`)
  }
  for (const i of f.implicazioni || []) {
    if (ID.test(i.id) && prop.has(i.se) && prop.has(i.allora)) {
      fatti.push(`implica(${i.id}, ${letterale(i.se, i.se_vera)}, ${letterale(i.allora, i.allora_vera)}).`)
    }
  }
  for (const x of f.incompatibili || []) {
    if (ID.test(x.id) && prop.has(x.a) && prop.has(x.b)) {
      fatti.push(`incompatibili(${x.id}, ${letterale(x.a, x.a_vera)}, ${letterale(x.b, x.b_vera)}).`)
    }
  }
  // Predicati sempre definiti, anche se vuoti
  fatti.push(':- dynamic(afferma/2).', ':- dynamic(implica/3).', ':- dynamic(incompatibili/3).')
  return fatti.reverse().join('\n')
}

function interroga(programma, domanda, massimo = 40) {
  return new Promise((risolvi, rifiuta) => {
    const sessione = pl.create(50000)
    sessione.consult(programma, {
      success() {
        sessione.query(domanda, {
          success() {
            const risposte = []
            const prossima = () => sessione.answer({
              success(r) {
                risposte.push(r)
                if (risposte.length >= massimo) risolvi({ sessione, risposte })
                else prossima()
              },
              fail() { risolvi({ sessione, risposte }) },
              error(e) { rifiuta(new Error(pl.format_answer ? sessione.format_answer(e) : String(e))) },
              limit() { risolvi({ sessione, risposte }) }
            })
            prossima()
          },
          error(e) { rifiuta(new Error(String(e))) }
        })
      },
      error(e) { rifiuta(new Error(String(e))) }
    })
  })
}

function termineInTesto(t) {
  return t.toString({ quoted: false })
}

function listaIds(t) {
  const ids = []
  let cella = t
  while (cella && cella.indicator === './2') {
    ids.push(termineInTesto(cella.args[0]))
    cella = cella.args[1]
  }
  return ids
}

// Restituisce l'elenco delle contraddizioni trovate, senza doppioni.
async function trovaContraddizioni(formalizzazione) {
  const programma = costruisciFatti(formalizzazione) + '\n' + REGOLE
  const { risposte } = await interroga(programma, 'contraddizione(Tipo, X, L, C1, M, C2).')
  const viste = new Set()
  const risultato = []
  for (const r of risposte) {
    const v = r.links
    const c1 = listaIds(v.C1)
    const c2 = listaIds(v.C2)
    const chiave = [...new Set([...c1, ...c2])].sort().join(',')
    if (viste.has(chiave)) continue
    viste.add(chiave)
    risultato.push({
      tipo: termineInTesto(v.Tipo),
      incompatibilita: termineInTesto(v.X),
      primo: { letterale: termineInTesto(v.L), catena: c1.reverse() },
      secondo: { letterale: termineInTesto(v.M), catena: c2.reverse() }
    })
  }
  return risultato.slice(0, 20)
}

// Traduce una contraddizione in testo leggibile, per spiegarla e mostrarla.
function descriviContraddizione(c, f) {
  const prop = Object.fromEntries((f.proposizioni || []).map(p => [p.id, p.testo]))
  const elementi = Object.fromEntries([
    ...(f.affermazioni || []).map(a => [a.id, { tipo: 'affermazione', testo: `${a.vera === false ? 'non è vero che ' : ''}${prop[a.proposizione]}`, citazione: a.citazione, battuta: a.battuta, intervallo: a.intervallo, verifica: a.verifica, ritrattata: !!a.ritrattata, indotta: !!a.indotta }]),
    ...(f.implicazioni || []).map(i => [i.id, { tipo: 'premessa ammessa', testo: `se ${i.se_vera === false ? 'non è vero che ' : ''}${prop[i.se]}, allora ${i.allora_vera === false ? 'non è vero che ' : ''}${prop[i.allora]}`, citazione: i.citazione, battuta: i.battuta, intervallo: i.intervallo, verifica: i.verifica, indotta: !!i.indotta }]),
    ...(f.incompatibili || []).map(x => [x.id, { tipo: 'incompatibilità', testo: x.motivo, natura: x.natura === 'presupposto' ? 'presupposto' : 'termini' }])
  ])
  const ramo = (r) => r.catena.map(id => elementi[id]).filter(Boolean)
  const primo = ramo(c.primo)
  const secondo = ramo(c.secondo)
  const incompatibilita = c.tipo === 'incompatibili' ? elementi[c.incompatibilita] || {} : {}
  return {
    tipo: c.tipo,
    // interna: entrambe le tesi sono dell'interlocutore e si escludono da sole;
    // presupposto: lo scontro dipende da un presupposto che l'interlocutore non ha posto
    natura: incompatibilita.natura === 'presupposto' ? 'presupposto' : 'interna',
    primo,
    secondo,
    superata: [...primo, ...secondo].some(e => e.ritrattata),
    motivo_incompatibilita: c.tipo === 'incompatibili' ? incompatibilita.testo || null : null
  }
}

// Un argomento della Regina: le sue premesse (fatti e "se… allora") bastano a
// ottenere la conclusione? Se sì, l'argomento è valido nella forma e il trucco
// sta in una premessa decretata; se no, il trucco sta nel passaggio.
// Si ammettono anche la contrapposizione (se P allora Q; non Q; dunque non P) e la
// prova per assurdo, che copre il dilemma (se P allora Q; se non P allora Q; dunque Q).
async function argomentoValido(arg, proposizioni) {
  const f = { proposizioni, affermazioni: [], implicazioni: [], incompatibili: [] }
  ;(arg.premesse || []).forEach((p, k) => {
    if (p.tipo === 'se') {
      f.implicazioni.push({ id: `s${k + 1}`, se: p.se, se_vera: p.se_vera, allora: p.allora, allora_vera: p.allora_vera })
      f.implicazioni.push({ id: `t${k + 1}`, se: p.allora, se_vera: p.allora_vera === false, allora: p.se, allora_vera: p.se_vera === false })
    }
    else f.affermazioni.push({ id: `f${k + 1}`, proposizione: p.proposizione, vera: p.vera })
  })
  const c = arg.conclusione || {}
  const ids = new Set((proposizioni || []).map(p => p.id))
  if (!ID.test(c.proposizione || '') || !ids.has(c.proposizione)) return null // non verificabile
  const l = letterale(c.proposizione, c.vera)
  const discende = async () => {
    const programma = costruisciFatti(f) + '\n' + REGOLE
    const { risposte } = await interroga(programma, `deriva(${l}, C, [${l}]).`, 1)
    return risposte.length > 0
  }
  if (await discende()) return true
  // Per assurdo: si suppone il contrario della conclusione; se ne segue comunque la conclusione, è valido
  f.affermazioni.push({ id: 'assurdo', proposizione: c.proposizione, vera: c.vera === false })
  return discende()
}

module.exports = { trovaContraddizioni, descriviContraddizione, argomentoValido }
