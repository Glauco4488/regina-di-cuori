// Controllo deterministico delle citazioni e dell'elenco delle contraddizioni.
// Il modello può ricucire frasi di battute diverse, sbagliare il numero della battuta
// o attribuire all'interlocutore parole che non ha detto: qui ogni citazione viene
// confrontata con la trascrizione, e solo ciò che vi compare davvero arriva al motore logico.
// Dopo il motore logico si tolgono i doppioni e le "contraddizioni" ottenute
// spezzando in due una sola frase.

// Le battute di uno dei due (da: 'regina' oppure 'suddito'), numerate da 1 nell'ordine del dialogo.
function battuteDi(trascrizione, chi) {
  return (trascrizione || []).filter(m => m.da === chi).map(m => String(m.testo || ''))
}

// Trascrizione con le battute numerate separatamente: R1, R2… per la Regina, S1, S2… per il suddito.
function trascrizioneNumerata(trascrizione) {
  let r = 0, s = 0
  return (trascrizione || [])
    .map(m => m.da === 'regina' ? `REGINA [R${++r}]: ${m.testo}` : `SUDDITO [S${++s}]: ${m.testo}`)
    .join('\n')
}

// Forma normalizzata per il confronto: minuscole, apostrofi e virgolette uniformi,
// punteggiatura ridotta a spazi. Conserva una mappa verso le posizioni originali.
function normalizza(testo) {
  const sostituzioni = { '’': "'", '‘': "'", '`': "'", '´': "'" }
  let uscita = ''
  const posizioni = []
  let spazio = true
  for (let i = 0; i < testo.length; i++) {
    let c = sostituzioni[testo[i]] || testo[i].toLowerCase()
    if (!/[\p{L}\p{N}']/u.test(c)) c = ' '
    if (c === ' ') {
      if (spazio) continue
      spazio = true
    } else spazio = false
    uscita += c
    posizioni.push(i)
  }
  if (uscita.endsWith(' ')) { uscita = uscita.slice(0, -1); posizioni.pop() }
  return { testo: uscita, posizioni }
}

// Toglie eventuali letture tra parentesi quadre ([probabilmente: «…»]) e le virgolette esterne.
function ripulisci(citazione) {
  return String(citazione || '').replace(/\[[^\]]*\]/g, ' ').replace(/^[\s«"“']+|[\s»"”']+$/g, '').trim()
}

// Cerca la citazione in una battuta. I puntini di sospensione sono ammessi solo
// all'inizio o alla fine: un taglio interno vuol dire due frammenti, e i frammenti
// devono comparire tutti, in ordine e contigui, altrimenti la citazione è ricucita.
// Restituisce l'intervallo [inizio, fine) nella battuta originale, oppure null.
function trovaIn(citazione, battuta) {
  const frammenti = ripulisci(citazione).split(/\.{3}|…/).map(f => normalizza(f).testo).filter(Boolean)
  if (frammenti.length !== 1) return null
  const b = normalizza(battuta)
  const inizio = b.testo.indexOf(frammenti[0])
  if (inizio < 0) return null
  const fine = inizio + frammenti[0].length - 1
  return [b.posizioni[inizio], b.posizioni[fine] + 1]
}

// Almeno l'80% delle parole della citazione (di almeno tre parole) si trova nella battuta.
function somigliante(citazione, battuta) {
  const parole = normalizza(ripulisci(citazione)).testo.split(' ').filter(Boolean)
  if (parole.length < 3) return false
  const disponibili = normalizza(battuta).testo.split(' ')
  let trovate = 0
  for (const p of parole) {
    const i = disponibili.indexOf(p)
    if (i >= 0) { trovate++; disponibili.splice(i, 1) }
  }
  return trovate / parole.length >= 0.8
}

// Verifica una citazione rispetto alla battuta indicata.
//   esatta      compare nella battuta indicata
//   ricollocata compare in un'altra battuta: si corregge il numero
//   sostituita  non compare tale e quale ma quasi: si mostra la battuta intera indicata
//   assente     non c'è modo di ricondurla a parole dell'interlocutore
function verificaCitazione(citazione, numero, battute) {
  const n = Number(numero)
  if (n >= 1 && n <= battute.length) {
    const r = trovaIn(citazione, battute[n - 1])
    if (r) return { esito: 'esatta', battuta: n, citazione: battute[n - 1].slice(r[0], r[1]), intervallo: r }
  }
  const trovate = []
  battute.forEach((b, i) => { const r = trovaIn(citazione, b); if (r) trovate.push({ i, r }) })
  if (trovate.length) {
    const { i, r } = trovate[0]
    return { esito: 'ricollocata', battuta: i + 1, citazione: battute[i].slice(r[0], r[1]), intervallo: r }
  }
  // Non compare tale e quale: si accetta la battuta intera solo se la citazione
  // ne riprende quasi tutte le parole (piccole differenze di trascrizione o di
  // punteggiatura). Parole inventate o frasi ricucite da più battute non passano.
  if (n >= 1 && n <= battute.length && somigliante(citazione, battute[n - 1])) {
    return { esito: 'sostituita', battuta: n, citazione: battute[n - 1], intervallo: [0, battute[n - 1].length] }
  }
  return { esito: 'assente', battuta: null, citazione: null, intervallo: null }
}

// Applica la verifica a tutta la formalizzazione. Le affermazioni e le premesse
// che non si possono ricondurre a nessuna parola dell'interlocutore vengono tolte:
// senza un appiglio nel testo, non possono fondare una contraddizione.
// Le proposizioni sul nome dell'interlocutore non sono tesi: il riconoscimento
// vocale storpia i nomi e una correzione non deve mai diventare una contraddizione.
const SUL_NOME = /\b(si chiama|mi chiamo|chiamarsi|chiamato|chiamata|il (suo|mio|proprio) nome|nome (dell'interlocutore|è))\b/i

function verificaFormalizzazione(f, battute) {
  const scartate = []
  const sulNome = new Set((f.proposizioni || []).filter(p => SUL_NOME.test(p.testo || '')).map(p => p.id))
  if (sulNome.size) {
    f = {
      ...f,
      proposizioni: f.proposizioni.filter(p => !sulNome.has(p.id)),
      affermazioni: (f.affermazioni || []).filter(a => !sulNome.has(a.proposizione)),
      implicazioni: (f.implicazioni || []).filter(i => !sulNome.has(i.se) && !sulNome.has(i.allora)),
      incompatibili: (f.incompatibili || []).filter(x => !sulNome.has(x.a) && !sulNome.has(x.b))
    }
  }
  const verifica = (el) => {
    const v = verificaCitazione(el.citazione, el.battuta, battute)
    if (v.esito === 'assente') { scartate.push({ id: el.id, citazione: el.citazione }); return null }
    return { ...el, citazione: v.citazione, battuta: v.battuta, verifica: v.esito, intervallo: v.intervallo }
  }
  return {
    formalizzazione: {
      ...f,
      affermazioni: (f.affermazioni || []).map(verifica).filter(Boolean),
      implicazioni: (f.implicazioni || []).map(verifica).filter(Boolean)
    },
    scartate
  }
}

// Le parole citate in un ramo della contraddizione.
function citazioniDi(ramo) {
  return ramo.filter(e => e.battuta && e.intervallo)
}

// Due citazioni della stessa battuta che si sovrappongono sono la stessa frase.
function sovrapposte(a, b) {
  return a.battuta === b.battuta && a.intervallo[0] < b.intervallo[1] && b.intervallo[0] < a.intervallo[1]
}

// Toglie le contraddizioni costruite su una sola frase spezzata in due (o citata
// da entrambi i lati) e quelle che ne ripetono un'altra con qualche anello in più.
function filtraContraddizioni(lista) {
  const valide = lista.filter(c => {
    const a = citazioniDi(c.primo)
    const b = citazioniDi(c.secondo)
    return !a.some(x => b.some(y => sovrapposte(x, y)))
  })
  const chiave = c => new Set([...citazioniDi(c.primo), ...citazioniDi(c.secondo)]
    .map(e => `${e.battuta}:${e.intervallo[0]}-${e.intervallo[1]}`))
  const chiavi = valide.map(chiave)
  const contiene = (grande, piccola) => [...piccola].every(k => grande.has(k))
  return valide.filter((c, i) => !chiavi.some((k, j) => {
    if (j === i || k.size === 0 || !contiene(chiavi[i], k)) return false
    // chiavi[i] contiene k: si tiene la più essenziale; a parità, la prima
    return k.size < chiavi[i].size || j < i
  }))
}

module.exports = {
  battuteDi,
  trascrizioneNumerata,
  verificaCitazione,
  verificaFormalizzazione,
  filtraContraddizioni
}
