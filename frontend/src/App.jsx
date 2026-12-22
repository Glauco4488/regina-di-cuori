import { createPortal } from "react-dom"
import { useState, useRef, useEffect } from "react";
import { senzaRipetizioni } from "./voce";
import { leggiUdienze, conservaUdienza, eliminaUdienza, dataUdienza, nomeFile } from "./archivio";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3002";

// Password d'accesso: verificata dal server, ricordata su questo dispositivo
const CHIAVE_SALVATA = "regina-chiave";
function leggiChiave() { try { return localStorage.getItem(CHIAVE_SALVATA) || ""; } catch { return ""; } }
function salvaChiave(c) { try { if (c) localStorage.setItem(CHIAVE_SALVATA, c); else localStorage.removeItem(CHIAVE_SALVATA); } catch { /* niente */ } }
let CHIAVE = leggiChiave();

// Cornice vittoriana leggera: doppio filetto con angoli rientranti ad arco,
// perlinatura tra i due filetti, un piccolo fregio di foglie in ogni angolo
// e un fregio al centro dei lati alto e basso. Solo linee sottili.
// Oro antico smorzato, in armonia con la corona e i titoli
const CORNICE = { linea:"#B8963E", fregio:"#C9A54E", perle:"#B8963E" };

// Un filetto rettangolare con gli angoli rientranti ad arco (raggio r)
const filetto = (w, h, d, r) =>
  `M ${d + r},${d} H ${w - d - r} A ${r} ${r} 0 0 0 ${w - d},${d + r} V ${h - d - r} A ${r} ${r} 0 0 0 ${w - d - r},${h - d} H ${d + r} A ${r} ${r} 0 0 0 ${d},${h - d - r} V ${d + r} A ${r} ${r} 0 0 0 ${d + r},${d} Z`;

// Fregio d'angolo: un arco che ripete l'angolo rientrante, con un punto sulla diagonale
const FregioAngolo = ({ x, y, sx, sy, c }) => (
  <g transform={`translate(${x},${y}) scale(${sx},${sy})`} fill="none" stroke={c} strokeWidth="0.9" strokeLinecap="round">
    <path d="M 0,22 A 22 22 0 0 0 22,0"/>
    <circle cx="13" cy="13" r="1.3" fill={c} stroke="none"/>
  </g>
);

// Fregio centrale: una piccola losanga tra due filetti diritti e due punti
const FregioCentro = ({ x, y, sy, c }) => (
  <g transform={`translate(${x},${y}) scale(1,${sy})`} fill="none" stroke={c} strokeWidth="0.9" strokeLinecap="round">
    <path d="M -40,0 H -9"/>
    <path d="M 9,0 H 40"/>
    <path d="M 0,-3.5 L 4,0 L 0,3.5 L -4,0 Z" fill={c}/>
    <circle cx="-45" cy="0" r="1.1" fill={c} stroke="none"/>
    <circle cx="45" cy="0" r="1.1" fill={c} stroke="none"/>
  </g>
);

const VictorianFrame = ({ width: w, height: h }) => {
  const c = CORNICE, d1 = 4, d2 = 11, r = 14;
  // perlinatura lungo i quattro lati, tra i due filetti, lasciando liberi angoli e fregi
  const perle = [];
  const m = (d1 + d2) / 2, passo = 7, libero = 54;
  for (let x = libero; x < w - libero; x += passo) {
    if (Math.abs(x - w / 2) > 56) { perle.push([x, m]); perle.push([x, h - m]); }
  }
  for (let y = libero; y < h - libero; y += passo) { perle.push([m, y]); perle.push([w - m, y]); }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h}
      style={{ position:"absolute", top:0, left:0, pointerEvents:"none", zIndex:5 }}>
      <path d={filetto(w, h, d1, r)} fill="none" stroke={c.linea} strokeWidth="1.6"/>
      <path d={filetto(w, h, d2, r - 4)} fill="none" stroke={c.linea} strokeWidth="0.8"/>
      {perle.map(([x, y], k) => <circle key={k} cx={x} cy={y} r="0.9" fill={c.perle} opacity="0.75"/>)}
      <FregioAngolo x={d2 + 3} y={d2 + 3} sx={1} sy={1} c={c.fregio}/>
      <FregioAngolo x={w - d2 - 3} y={d2 + 3} sx={-1} sy={1} c={c.fregio}/>
      <FregioAngolo x={d2 + 3} y={h - d2 - 3} sx={1} sy={-1} c={c.fregio}/>
      <FregioAngolo x={w - d2 - 3} y={h - d2 - 3} sx={-1} sy={-1} c={c.fregio}/>
      <FregioCentro x={w / 2} y={m} sy={1} c={c.fregio}/>
      <FregioCentro x={w / 2} y={h - m} sy={-1} c={c.fregio}/>
    </svg>
  );
};

const CrownIcon = () => (
  <svg width="48" height="36" viewBox="0 0 48 36" fill="none">
    <path d="M4 32L8 12L18 22L24 4L30 22L40 12L44 32H4Z" fill="#D4AF37" stroke="#B8960C" strokeWidth="1.5" strokeLinejoin="round"/>
    <circle cx="24" cy="4" r="3" fill="#C0392B"/>
    <circle cx="8" cy="12" r="2.5" fill="#C0392B"/>
    <circle cx="40" cy="12" r="2.5" fill="#C0392B"/>
    <rect x="2" y="31" width="44" height="4" rx="1" fill="#D4AF37" stroke="#B8960C" strokeWidth="1"/>
  </svg>
);

// Semi delle carte sparsi come sfondo dentro la cornice principale
const CARD_SUITS = ["♠", "♥", "♦", "♣"];
const BACKGROUND_SUITS = [
  { suit:0, top:"4%",  left:"6%",  size:70,  rot:-18 },
  { suit:1, top:"12%", left:"88%", size:56,  rot:22 },
  { suit:2, top:"28%", left:"3%",  size:44,  rot:12 },
  { suit:3, top:"22%", left:"93%", size:64,  rot:-10 },
  { suit:1, top:"48%", left:"9%",  size:50,  rot:-24 },
  { suit:0, top:"55%", left:"90%", size:46,  rot:16 },
  { suit:3, top:"70%", left:"5%",  size:60,  rot:8 },
  { suit:2, top:"75%", left:"91%", size:54,  rot:-14 },
  { suit:0, top:"90%", left:"12%", size:40,  rot:20 },
  { suit:1, top:"92%", left:"85%", size:48,  rot:-8 },
];

const CardSuitsBackground = () => (
  <div style={{ position:"absolute", inset:0, zIndex:1, pointerEvents:"none", overflow:"hidden", borderRadius:2 }}>
    {BACKGROUND_SUITS.map((s, i) => (
      <span key={i} style={{
        position:"absolute", top:s.top, left:s.left,
        fontSize:s.size, color: s.suit === 3 ? "#D4AF37" : "#8B1A1A",
        opacity:0.16, transform:`rotate(${s.rot}deg)`,
        fontFamily:"Georgia, serif", userSelect:"none",
      }}>
        {CARD_SUITS[s.suit]}
      </span>
    ))}
  </div>
);

// Avvia un video decorativo: muto davvero (anche come attributo), e se il browser
// blocca l'avvio automatico riparte al primo tocco sulla pagina
const avviaVideo = (el) => {
  if (!el) return;
  el.muted = true;
  el.defaultMuted = true;
  el.setAttribute("muted", "");
  const prova = () => el.play()?.catch(() => {
    const alTocco = () => { el.play()?.catch(() => {}); };
    document.addEventListener("pointerdown", alTocco, { once:true });
  });
  if (el.readyState >= 2) prova(); else el.addEventListener("loadeddata", prova, { once:true });
};

// ── Lo smascheramento: la schermata finale in tre parti ──
const Sezione = ({ titolo, children }) => (
  <div style={{ marginTop:22 }}>
    <div style={{ color:"#D4AF37", fontSize:"clamp(15px,3.6vw,18px)", letterSpacing:1, borderBottom:"1px solid #5a1a1a", paddingBottom:6, marginBottom:10 }}>{titolo}</div>
    {children}
  </div>
);

const Scheda = ({ children }) => (
  <div style={{ background:"rgba(25,0,0,0.6)", border:"1px solid rgba(139,26,26,0.6)", borderRadius:8, padding:"12px 14px", marginBottom:12 }}>{children}</div>
);

const Etichetta = ({ testo, colore }) => (
  <span style={{ display:"inline-block", fontSize:11, letterSpacing:0.5, color:colore, border:`1px solid ${colore}`, borderRadius:3, padding:"1px 7px", marginBottom:6 }}>{testo}</span>
);

const Citazione = ({ chi, battuta, testo }) => (
  <div style={{ fontStyle:"italic", color:"#d9b8a8", margin:"4px 0" }}>
    <span style={{ fontStyle:"normal", fontSize:11, color:"#8a6060", marginRight:6 }}>{chi} {battuta}</span>«{testo}»
  </div>
);

const Ramo = ({ elementi, chi }) => elementi.map((e, k) => e.citazione
  ? <Citazione key={k} chi={chi} battuta={`battuta ${e.battuta}`} testo={e.citazione}/>
  : <div key={k} style={{ color:"#8a6060", fontSize:13, margin:"4px 0" }}>{e.testo}</div>);

// L'attesa dello smascheramento: lo Stregatto compare, sfila la maschera dorata alla Regina e svanisce, in ciclo.
// Solo immagini leggere e movimenti CSS: niente servizi esterni, niente costi.
const Smascheratura = () => (
  <div aria-hidden="true" style={{ position:"relative", width:"min(280px, 66vw)", aspectRatio:"645 / 750", margin:"6px auto 14px" }}>
    <style>{`
      @keyframes sm-gatto { 0%,12% { opacity:0; transform:translate(0,0) scale(.85) } 26% { opacity:1; transform:translate(0,0) scale(1) }
        38% { opacity:1; transform:translate(-30%,22%) rotate(-8deg) } 50% { opacity:1; transform:translate(-34%,24%) rotate(-12deg) }
        62% { opacity:1; transform:translate(0,0) rotate(0) } 84% { opacity:1; transform:translate(0,0) scale(1) } 96%,100% { opacity:0; transform:translate(0,0) scale(1.05) } }
      @keyframes sm-maschera { 0%,44% { opacity:1; transform:translate(-50%,-50%) rotate(0) } 50% { opacity:1; transform:translate(-50%,-50%) translate(8%,-30%) rotate(6deg) }
        62% { opacity:1; transform:translate(-50%,-50%) translate(150%,-260%) rotate(40deg) scale(.8) } 66%,90% { opacity:0; transform:translate(-50%,-50%) translate(170%,-300%) rotate(48deg) scale(.7) }
        96%,100% { opacity:1; transform:translate(-50%,-50%) rotate(0) } }
      @keyframes sm-regina { 0%,52% { transform:rotate(0) } 56% { transform:rotate(-1.6deg) } 60% { transform:rotate(1.6deg) } 64% { transform:rotate(-1deg) } 68%,100% { transform:rotate(0) } }
      @keyframes sm-lampo { 0%,46% { opacity:0 } 50% { opacity:.85 } 58%,100% { opacity:0 } }
      .sm-ciclo { animation-duration:6.5s; animation-iteration-count:infinite; animation-timing-function:ease-in-out }
    `}</style>
    <div className="sm-ciclo" style={{ position:"absolute", inset:0, animationName:"sm-regina", transformOrigin:"50% 90%" }}>
      <img src="/smasch-regina.webp" alt="" style={{ width:"100%", height:"100%", display:"block", borderRadius:12, border:"2px solid #D4AF37", boxShadow:"0 0 26px rgba(212,175,55,0.35)" }}/>
      {/* bagliore sul volto quando cade la maschera */}
      <div className="sm-ciclo" style={{ position:"absolute", left:"51%", top:"43%", width:"40%", height:"22%", transform:"translate(-50%,-50%)", borderRadius:"50%", background:"radial-gradient(closest-side, rgba(255,240,190,0.95), rgba(255,220,140,0))", animationName:"sm-lampo" }}/>
      <svg className="sm-ciclo" viewBox="0 0 200 84" style={{ position:"absolute", left:"51.2%", top:"43%", width:"30%", animationName:"sm-maschera", filter:"drop-shadow(0 2px 3px rgba(0,0,0,0.6))" }}>
        <defs><linearGradient id="sm-oro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f7e08a"/><stop offset=".5" stopColor="#c9962e"/><stop offset="1" stopColor="#8a5f16"/></linearGradient></defs>
        <path fillRule="evenodd" fill="url(#sm-oro)" stroke="#5a3a08" strokeWidth="2.5"
          d="M100 30 C120 6 168 2 196 20 C190 54 160 80 128 72 C114 68 106 58 100 52 C94 58 86 68 72 72 C40 80 10 54 4 20 C32 2 80 6 100 30 Z
             M48 32 C60 24 80 28 86 40 C78 52 58 54 46 44 C42 40 44 35 48 32 Z
             M152 32 C140 24 120 28 114 40 C122 52 142 54 154 44 C158 40 156 35 152 32 Z"/>
        <path d="M20 24 C40 16 60 14 76 20 M180 24 C160 16 140 14 124 20" fill="none" stroke="#fff3c2" strokeWidth="2" opacity=".7"/>
        <circle cx="100" cy="40" r="5" fill="#8b0000" stroke="#5a3a08" strokeWidth="1.5"/>
      </svg>
    </div>
    <img className="sm-ciclo" src="/smasch-gatto.webp" alt="" style={{ position:"absolute", width:"72%", right:"-30%", top:"-12%", animationName:"sm-gatto",
      WebkitMaskImage:"radial-gradient(ellipse 48% 50% at 46% 56%, #000 62%, transparent 100%)", maskImage:"radial-gradient(ellipse 48% 50% at 46% 56%, #000 62%, transparent 100%)" }}/>
  </div>
);

const Smascheramento = ({ dati }) => (
  <div style={{ textAlign:"left", color:"#f0dccb", fontSize:"clamp(14px,3.4vw,16px)", lineHeight:1.65, padding:"4px 14px 64px", maxWidth:680, margin:"0 auto", width:"100%", boxSizing:"border-box" }}>
    <div className="fire-title" style={{ fontSize:"clamp(18px,4.2vw,28px)", marginBottom:8 }}>Lo smascheramento</div>
    {dati.sintesi && <p style={{ margin:"6px 0 0", color:"#e8cdbb" }}>{dati.sintesi}</p>}

    <Sezione titolo="I trucchi della Regina">
      {dati.argomenti.length === 0 && <p style={{ color:"#8a6060", fontStyle:"italic" }}>Sua Maestà non ha costruito veri argomenti: ha soltanto decretato.</p>}
      {dati.argomenti.map((a, i) => (
        <Scheda key={i}>
          <Etichetta testo={a.valido ? "forma valida · premessa decretata" : `non segue · ${a.trucco}`} colore={a.valido ? "#D4AF37" : "#e06050"}/>
          <Citazione chi="Regina" battuta={`battuta ${a.battuta}`} testo={a.citazione}/>
          {a.valido && a.premessa_arbitraria && <div style={{ margin:"6px 0", color:"#D4AF37" }}>Il decreto nascosto: <em>{a.premessa_arbitraria}</em></div>}
          {a.premessa_falsa && <div style={{ margin:"6px 0", color:"#e8a080" }}>Il fatto alterato: <em>{a.premessa_falsa}</em></div>}
          {a.tensione && <div style={{ margin:"6px 0", color:"#c0a0d0" }}>Contro sé stessa: <em>{a.tensione}</em></div>}
          <div style={{ marginTop:6 }}>{a.spiegazione}</div>
        </Scheda>
      ))}
    </Sezione>

    <Sezione titolo="Le contraddizioni della Regina">
      {dati.contraddizioni_regina.length === 0 && <p style={{ color:"#8a6060", fontStyle:"italic" }}>Questa volta Sua Maestà non ha cambiato le regole del gioco.</p>}
      {dati.contraddizioni_regina.map((c, i) => (
        <Scheda key={i}>
          <div style={{ color:"#D4AF37", marginBottom:4 }}>{c.titolo}</div>
          <Ramo elementi={c.primo} chi="Regina"/>
          <div style={{ color:"#8a6060", fontSize:12, margin:"2px 0" }}>e poi</div>
          <Ramo elementi={c.secondo} chi="Regina"/>
          <div style={{ marginTop:6 }}>{c.spiegazione}</div>
        </Scheda>
      ))}
    </Sezione>

    <Sezione titolo="Le tue contraddizioni">
      {dati.contraddizioni_suddito.length === 0 && <p style={{ color:"#8a6060", fontStyle:"italic" }}>Il motore logico non ha trovato contraddizioni nelle tue parole.</p>}
      {dati.contraddizioni_suddito.map((c, i) => (
        <Scheda key={i}>
          {c.indotta && <Etichetta testo="indotta da una trappola della Regina" colore="#c08040"/>}
          <div style={{ color:"#D4AF37", marginBottom:4 }}>{c.titolo}</div>
          <Ramo elementi={c.primo} chi="Tu,"/>
          <div style={{ color:"#8a6060", fontSize:12, margin:"2px 0" }}>e poi</div>
          <Ramo elementi={c.secondo} chi="Tu,"/>
          <div style={{ marginTop:6 }}>{c.spiegazione}</div>
        </Scheda>
      ))}
    </Sezione>
  </div>
);

// Lo smascheramento in testo semplice, da aggiungere al dialogo salvato
const smascheramentoInTesto = (d) => {
  const righe = ["", "LO SMASCHERAMENTO", "=".repeat(40), d.sintesi || "", "", "I TRUCCHI DELLA REGINA"];
  if (!d.argomenti.length) righe.push("Nessun vero argomento: soltanto decreti.");
  d.argomenti.forEach((a, i) => righe.push(`${i + 1}. [${a.valido ? "forma valida, premessa decretata" : "non segue: " + a.trucco}] (battuta ${a.battuta}) «${a.citazione}»${a.premessa_arbitraria ? `\n   Il decreto nascosto: ${a.premessa_arbitraria}` : ""}${a.premessa_falsa ? `\n   Il fatto alterato: ${a.premessa_falsa}` : ""}${a.tensione ? `\n   Contro sé stessa: ${a.tensione}` : ""}\n   ${a.spiegazione}`));
  const contr = (lista, chi) => lista.forEach((c, i) => righe.push(`${i + 1}. ${c.titolo}${c.indotta ? " (indotta da una trappola)" : ""}\n   ${[...c.primo, ...c.secondo].filter(e => e.citazione).map(e => `${chi} ${e.battuta}: «${e.citazione}»`).join(" / ")}\n   ${c.spiegazione}`));
  righe.push("", "LE CONTRADDIZIONI DELLA REGINA");
  if (!d.contraddizioni_regina.length) righe.push("Nessuna.");
  contr(d.contraddizioni_regina, "Regina, battuta");
  righe.push("", "LE CONTRADDIZIONI DEL SUDDITO");
  if (!d.contraddizioni_suddito.length) righe.push("Nessuna.");
  contr(d.contraddizioni_suddito, "Tu, battuta");
  return righe.join("\n");
};

// Tutta l'udienza in un file di testo: dialogo, sentenza e smascheramento
const scaricaUdienza = ({ id, messaggi, smascheramento }) => {
  const dialogo = messaggi.map(m => `${m.role === "assistant" ? "REGINA DI CUORI" : "SUDDITO"}:\n${m.content}`).join("\n\n---\n\n");
  const extra = smascheramento ? "\n\n" + smascheramentoInTesto(smascheramento) : "";
  const blob = new Blob([`UDIENZA REALE\n${dataUdienza(id)}\n${"=".repeat(40)}\n\n${dialogo}${extra}\n`], { type:"text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nomeFile(id);
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000); // sul telefono lo scaricamento può partire in ritardo
};

const ff = "Georgia, 'Palatino Linotype', Palatino, serif";
const stileTasto = { background:"transparent", border:"1px solid #D4AF37", borderRadius:4, color:"#D4AF37", fontSize:14, padding:"9px 14px", cursor:"pointer", fontFamily:ff };

// ── Le udienze salvate: elenco e rilettura ──
const Archivio = ({ chiudi }) => {
  const [lista, setLista] = useState(leggiUdienze);
  const [aperta, setAperta] = useState(null);
  const [daEliminare, setDaEliminare] = useState(null);
  const [errore, setErrore] = useState(false);
  const elimina = (id) => {
    setErrore(!eliminaUdienza(id));
    setLista(leggiUdienze()); setDaEliminare(null); setAperta(null);
  };
  const tastoElimina = (id) => daEliminare === id
    ? <><button onClick={() => elimina(id)} style={{ ...stileTasto, background:"#8B1A1A" }}>Elimina per sempre</button>
        <button onClick={() => setDaEliminare(null)} style={stileTasto}>Annulla</button></>
    : <button onClick={() => setDaEliminare(id)} style={{ ...stileTasto, border:"1px solid #8B1A1A", color:"#d07070" }}>Elimina</button>;
  const contenitore = { textAlign:"left", color:"#f0dccb", fontSize:"clamp(14px,3.4vw,16px)", lineHeight:1.65, padding:"4px 14px 64px", maxWidth:680, margin:"0 auto", width:"100%", boxSizing:"border-box" };

  if (aperta) return (
    <div style={contenitore}>
      <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:14 }}>
        <button onClick={() => { setAperta(null); setDaEliminare(null); }} style={stileTasto}>← Elenco</button>
        <button onClick={() => scaricaUdienza(aperta)} style={stileTasto}>💾 Scarica</button>
        {tastoElimina(aperta.id)}
      </div>
      <div style={{ color:"#D4AF37", marginBottom:12 }}>{dataUdienza(aperta.id)}</div>
      {aperta.messaggi.map((m, i) => (
        <div key={i} style={{ marginBottom:14 }}>
          <div style={{ fontSize:12, letterSpacing:1, color: m.role === "assistant" ? "#D4AF37" : "#b08080" }}>{m.role === "assistant" ? "Regina di Cuori" : "Suddito"}</div>
          <div style={{ whiteSpace:"pre-wrap" }}>{m.content}</div>
        </div>
      ))}
      {aperta.smascheramento && <div style={{ margin:"28px -14px 0" }}><Smascheramento dati={aperta.smascheramento}/></div>}
    </div>
  );

  return (
    <div style={contenitore}>
      <button onClick={chiudi} style={stileTasto}>← Torna a corte</button>
      <div style={{ color:"#D4AF37", fontSize:"clamp(17px,4vw,21px)", margin:"16px 0 4px" }}>Udienze salvate</div>
      <div style={{ color:"#b08080", fontSize:13, marginBottom:14 }}>Sono conservate solo su questo dispositivo. Scarica quelle che vuoi tenere al sicuro.</div>
      {errore && <div style={{ color:"#ff9999", marginBottom:12 }}>Non sono riuscita a eliminare l'udienza.</div>}
      {!lista.length && <p style={{ color:"#b08080", fontStyle:"italic" }}>Nessuna udienza, per ora.</p>}
      {lista.map(u => {
        const prima = u.messaggi.find(m => m.role === "user")?.content || "";
        return (
          <Scheda key={u.id}>
            <div style={{ color:"#D4AF37" }}>{dataUdienza(u.id)}</div>
            <div style={{ color:"#b08080", fontSize:13 }}>{u.conclusa ? "conclusa" : "interrotta"}{u.smascheramento ? " · con smascheramento" : ""}</div>
            <div style={{ fontStyle:"italic", margin:"6px 0 10px" }}>«{prima.length > 110 ? prima.slice(0, 110) + "…" : prima}»</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              <button onClick={() => { setAperta(u); setDaEliminare(null); }} style={stileTasto}>Apri</button>
              <button onClick={() => scaricaUdienza(u)} style={stileTasto}>💾 Scarica</button>
              {tastoElimina(u.id)}
            </div>
          </Scheda>
        );
      })}
    </div>
  );
};


// Il filmato di presentazione, a tutto schermo: verticale sui telefoni in piedi, orizzontale altrove
function Presentazione({ chiudi }) {
  // Il filmato si scarica tutto prima di partire: poi non si ferma più, anche con poca rete.
  // Se lo scaricamento si inceppa, si ripiega sul filmato in diretta.
  const [src, setSrc] = useState(null)
  const [pct, setPct] = useState(0)
  const [fermo, setFermo] = useState(false)   // il telefono non l'ha fatto partire da solo
  const video = useRef(null)
  const verticale = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(orientation: portrait)').matches
  const indirizzo = verticale ? '/presentazione-verticale.mp4' : '/presentazione-orizzontale.mp4'
  useEffect(() => {
    const ctrl = new AbortController()
    let url = null, cane = null
    const ripiega = () => { ctrl.abort(); setSrc(indirizzo) }
    const sorveglia = () => { clearTimeout(cane); cane = setTimeout(ripiega, 8000) }
    ;(async () => {
      try {
        sorveglia()
        const res = await fetch(indirizzo, { signal: ctrl.signal })
        if (!res.ok || !res.body) throw new Error()
        const tot = Number(res.headers.get('content-length')) || 0
        const lettore = res.body.getReader()
        const pezzi = []
        let letti = 0
        for (;;) {
          const { done, value } = await lettore.read()
          if (done) break
          sorveglia()
          pezzi.push(value); letti += value.length
          if (tot) setPct(Math.min(99, Math.round(letti * 100 / tot)))
        }
        clearTimeout(cane)
        url = URL.createObjectURL(new Blob(pezzi, { type: 'video/mp4' }))
        setSrc(url)
      } catch (e) { clearTimeout(cane); if (!ctrl.signal.aborted) setSrc(indirizzo) }
    })()
    return () => { clearTimeout(cane); ctrl.abort(); if (url) URL.revokeObjectURL(url) }
  }, [])
  // Si avvia da sé; se il telefono lo impedisce, compare un pulsante per avviarlo
  useEffect(() => {
    const v = video.current
    if (!v || !src) return
    const p = v.play()
    if (p && p.catch) p.catch(() => setFermo(true))
  }, [src])
  const avvia = (e) => { e.stopPropagation(); setFermo(false); video.current?.play()?.catch(() => setFermo(true)) }
  // fuori dalla cornice dell'app, che altrimenti la rimpicciolirebbe
  return createPortal(
    <div role="dialog" aria-label="Presentazione" onClick={chiudi} style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(0,0,0,0.94)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {!src && <div style={{ color: '#D4AF37', fontStyle: 'italic', textAlign: 'center' }}>{`Caricamento del filmato… ${pct}%`}</div>}
      {src && <video ref={video} src={src} controls playsInline preload="auto" onEnded={chiudi} onClick={e => e.stopPropagation()} onPlaying={() => setFermo(false)}
        style={{ maxWidth: '100vw', maxHeight: '100vh', width: verticale ? 'auto' : '100%', height: verticale ? '100%' : 'auto', background: '#000' }} />}
      {src && fermo && <button onClick={avvia} style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', background: 'rgba(0,0,0,0.7)', border: '2px solid #D4AF37', color: '#D4AF37', fontSize: 20, padding: '14px 28px', borderRadius: 6, cursor: 'pointer' }}>▶ Avvia</button>}
      <button onClick={chiudi} aria-label="Chiudi la presentazione" style={{ position: 'fixed', top: 12, right: 12, width: 44, height: 44, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.5)', background: 'rgba(0,0,0,0.6)', color: 'white', fontSize: 20, cursor: 'pointer' }}>✕</button>
    </div>,
    document.body
  )
}

export default function App() {
  const [presentazione, setPresentazione] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [dots, setDots] = useState(".");
  const [error, setError] = useState(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });
  const [isListening, setIsListening] = useState(false); // riconoscimento effettivamente attivo
  const [micOn, setMicOn] = useState(false);             // il suddito ha acceso il microfono
  const [micSupported, setMicSupported] = useState(true);
  const [parlando, setParlando] = useState(false);       // il suddito sta parlando (voce rilevata)
  const [livello, setLivello] = useState(0);             // volume della voce, per il pulsante
  const [trascrivendo, setTrascrivendo] = useState(false);
  const [congedato, setCongedato] = useState(false);
  const [accesso, setAccesso] = useState(false);          // password verificata dal server
  const [chiaveInput, setChiaveInput] = useState("");
  const [erroreChiave, setErroreChiave] = useState("");
  const [verifica, setVerifica] = useState(false);
  const [smasch, setSmasch] = useState(null);             // null | "attesa" | dati | { errore }      // il suddito è uscito con «Esci»

  const [eta, setEta] = useState(null);                   // "minorenne" | "maggiorenne": si sceglie a ogni udienza
  const minorenne = eta === "minorenne";                  // senza fotocamera e senza registrazione della voce
  const scorrimentoRef = useRef(null);
  const inFondoRef = useRef(true);   // il suddito è in fondo al dialogo (non sta rileggendo più in alto)
  // Mentre la Regina parla il dialogo segue l'ultima riga, ma solo se il suddito non sta rileggendo più in alto
  useEffect(() => {
    const el = scorrimentoRef.current;
    if (el && inFondoRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, loading]);
  const [archivio, setArchivio] = useState(false);        // si guardano le udienze salvate
  const [nonSalvata, setNonSalvata] = useState(false);    // il dispositivo non ha potuto conservare l'udienza
  const idUdienzaRef = useRef(0);          // ora d'inizio: identifica l'udienza nell'archivio
  const frameRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sourceRef = useRef(null);
  const turnoVoceRef = useRef(0);          // cambia a ogni interruzione: i pezzi di voce ancora in arrivo si scartano
  const parlaRef = useRef(false);          // la Regina sta pronunciando una battuta (anche tra un pezzo e l'altro)
  const [battuteComplete, setBattuteComplete] = useState(0); // per salvare la battuta quando è arrivata tutta
  const recorderRef = useRef(null);        // registratore del turno in corso
  const streamRef = useRef(null);          // microfono aperto
  const sorgenteMicRef = useRef(null);
  const vadRef = useRef(null);             // misura periodica del volume
  const pezziRef = useRef([]);
  const parlatoRef = useRef(false);
  const trascrivendoRef = useRef(false);
  const aperturaRef = useRef(false);
  const revealIntervalRef = useRef(null);
  const revealTargetRef = useRef(null);
  // Microfono
  const micOnRef = useRef(false);          // intenzione del suddito: microfono acceso
  const committedRef = useRef("");         // testo già acquisito nelle sessioni precedenti
  const sessionTextRef = useRef("");       // testo definitivo della sessione in corso
  const autoSendTimerRef = useRef(null);   // fine del turno dopo un lungo silenzio
  const idleTimerRef = useRef(null);       // microfono spento dopo minuti di silenzio
  const udienzaRef = useRef(0);
  const risposteDaOcchiataRef = useRef(0); // risposte del suddito dall'ultima occhiata            // cambia a ogni uscita: le risposte in ritardo si scartano
  const resumeTimerRef = useRef(null);     // riascolto quando la Regina ha finito (se manca la voce)
  const restartTimesRef = useRef([]);      // protezione contro i riavvii a raffica
  const busyRef = useRef(false);           // attesa della risposta o Regina che parla
  const finishedRef = useRef(false);
  const sendRef = useRef(null);

  // Come in Socrate: il turno del suddito si chiude quando tocca «Parla» oppure dopo
  // un lungo silenzio, che lascia il tempo di pensare senza spedire la frase a metà
  const SILENZIO_DOPO_PAROLA = 2500;   // dopo aver parlato, due secondi e mezzo di silenzio chiudono il turno
  const REGISTRAZIONE_MAX = 120000;    // un turno non supera i due minuti
  // Su Android l'ascolto continuo non è affidabile (dopo gli aggiornamenti di sistema può
  // non restituire nulla): lì si ascolta una frase alla volta e il microfono si riaccende
  // da solo dopo ogni frase, come nella versione che sul telefono ha sempre funzionato
  // Protezione dei costi: se per due minuti nessuno parla, il microfono si spegne da solo
  const MICROFONO_INATTIVO = 120000;
  // Lo sguardo, come in Socrate: un'occhiata all'inizio e poi una ogni tot risposte del suddito
  const RISPOSTE_PER_OCCHIATA = 3;

  useEffect(() => {
    setMicSupported(!!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder));
  }, []);

  useEffect(() => { finishedRef.current = finished; }, [finished]);

  // Alla chiusura della pagina: microfono spento e timer azzerati
  useEffect(() => () => {
    micOnRef.current = false;
    clearTimeout(autoSendTimerRef.current);
    clearTimeout(resumeTimerRef.current);
    try { recorderRef.current?.stop(); } catch(e) {}
    streamRef.current?.getTracks().forEach(t => t.stop());
  }, []);

  useEffect(() => {
    document.body.style.cssText = "margin:0;padding:0;background:#0d0000;height:100%;";
    document.documentElement.style.cssText = "margin:0;padding:0;background:#0d0000;height:100%;";
    return () => { document.body.style.cssText=""; document.documentElement.style.cssText=""; };
  }, []);

  useEffect(() => {
    const update = () => {
      if (frameRef.current) setDims({ w: frameRef.current.offsetWidth, h: frameRef.current.offsetHeight });
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  useEffect(() => { if (finished) bottomRef.current?.scrollIntoView({ behavior:"smooth" }); }, [finished]);
  // Lo smascheramento si legge dall'inizio: quando arriva, la schermata torna in cima
  useEffect(() => {
    const el = scorrimentoRef.current;
    if (!el) return;
    // in attesa si va in fondo, dove lo Stregatto è al lavoro; a risultato pronto si torna in cima
    if (smasch === "attesa") { inFondoRef.current = true; requestAnimationFrame(() => { el.scrollTop = el.scrollHeight; }); }
    else if (smasch) { inFondoRef.current = false; el.scrollTop = 0; }
  }, [smasch]);

  useEffect(() => {
    if (!loading && smasch !== "attesa") return;
    const id = setInterval(() => setDots(d => d.length >= 3 ? "." : d + "."), 450);
    return () => clearInterval(id);
  }, [loading, smasch]);

  const unlockAudio = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  // Ferma la voce senza far ripartire l'ascolto (chi chiama decide che cosa fare dopo)
  const stopAudio = () => {
    turnoVoceRef.current++;
    parlaRef.current = false;
    const src = sourceRef.current;
    sourceRef.current = null;
    if (src) { try { src.stop(); } catch(e) {} }
  };

  const verificaChiave = async (candidata) => {
    if (!candidata || verifica) return;
    setVerifica(true); setErroreChiave("");
    try {
      const res = await fetch(`${BACKEND_URL}/api/accesso`, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify({ password: candidata }) });
      const dati = await res.json().catch(() => ({}));
      if (dati.ok) { CHIAVE = candidata; salvaChiave(candidata); setAccesso(true); }
      else { CHIAVE = ""; salvaChiave(""); setErroreChiave("Password errata. La Regina non riceve sconosciuti."); setChiaveInput(""); }
    } catch {
      setErroreChiave("La corte non risponde: riprova tra qualche istante.");
    } finally { setVerifica(false); }
  };
  // Se la password è già ricordata su questo dispositivo, la si verifica all'apertura
  useEffect(() => { if (CHIAVE) verificaChiave(CHIAVE); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Una richiesta che non arriva al server (rete che vacilla, server Render appena svegliato)
  // si riprova da sola fino a due volte; gli errori del server invece no, perché
  // una seconda chiamata costerebbe di nuovo.
  const fetchConRiprova = async (url, body) => {
    const attese = [1500, 4000];
    for (let tentativo = 0; ; tentativo++) {
      try {
        return await fetch(url, { method:"POST", headers:{ "Content-Type":"application/json", "x-chiave": CHIAVE }, body: JSON.stringify(body) });
      } catch (err) {
        if (!(err instanceof TypeError) || tentativo >= attese.length) throw err;
        await new Promise(r => setTimeout(r, attese[tentativo]));
      }
    }
  };

  // Scarica la voce con i tempi di ogni carattere: { buffer, fine } oppure null
  const fetchAudio = async (text, prima = "") => {
    try {
      const res = await fetchConRiprova(`${BACKEND_URL}/api/voce`, { text, ...(prima ? { prima } : {}) });
      if (!res.ok) return null;
      const { audio, fine = [] } = await res.json();
      const ctx = audioCtxRef.current;
      if (!ctx || !audio) return null;
      if (ctx.state === "suspended") await ctx.resume();
      const binario = Uint8Array.from(atob(audio), c => c.charCodeAt(0));
      const buffer = await ctx.decodeAudioData(binario.buffer);
      return { buffer, fine };
    } catch(e) {
      console.error("Errore voce:", e);
      return null;
    }
  };

  // Suona la voce; quando finisce da sola si chiama onEnd (non se viene fermata con stopAudio)
  const playBuffer = (audioBuffer, onEnd) => {
    if (!audioBuffer || !audioCtxRef.current) return false;
    const vecchia = sourceRef.current;
    sourceRef.current = null;
    if (vecchia) { try { vecchia.stop(); } catch(e) {} }
    const source = audioCtxRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtxRef.current.destination);
    source.onended = () => {
      if (sourceRef.current !== source) return; // fermata da noi
      sourceRef.current = null;
      onEnd?.();
    };
    sourceRef.current = source;
    source.start(0);
    return true;
  };

  // Il sottotitolo è diviso in segmenti brevi, come al cinema: prima le frasi
  // (dopo . ! ? …), poi, se una frase è lunga, ai segni , ; : e trattini, e in
  // ultima istanza tra le parole. Ogni segmento sta in due righe circa.
  // La lunghezza dei segmenti si adatta allo schermo: sul telefono il sottotitolo
  // è stretto e 80 caratteri occupano quattro righe, e l'ultima veniva tagliata.
  const maxSegmento = () => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1000;
    const corpo = Math.min(24, Math.max(17, vw * 0.038));          // come fontSize del sottotitolo
    const larghezza = Math.min(vw, 760) * 0.8 - 16;                // come maxWidth 80% e padding
    const perRiga = larghezza / (corpo * 0.55);
    return Math.max(36, Math.min(80, Math.floor(perRiga * 2)));    // circa due righe
  };
  const iniziSegmenti = (text) => {
    const MAX_SEGMENTO = maxSegmento();
    const inizi = [];
    const frasi = [];
    const reFrase = /[.!?…]+[»"”')]*\s+/g;
    let da = 0, m;
    while ((m = reFrase.exec(text))) {
      const a = m.index + m[0].length;
      if (a < text.length) { frasi.push([da, a]); da = a; }
    }
    frasi.push([da, text.length]);
    for (const [a, b] of frasi) {
      inizi.push(a);
      if (b - a <= MAX_SEGMENTO) continue;
      // pezzi della frase divisi alla punteggiatura interna
      const tagli = [];
      const reInterna = /[,;:—–]+[»"”')]*\s+/g;
      reInterna.lastIndex = 0;
      const frase = text.slice(a, b);
      while ((m = reInterna.exec(frase))) tagli.push(a + m.index + m[0].length);
      tagli.push(b);
      let inizio = a, prec = a;
      for (const t of tagli) {
        if (t - inizio > MAX_SEGMENTO && prec > inizio) { inizi.push(prec); inizio = prec; }
        // un pezzo da solo ancora troppo lungo: si taglia tra le parole
        while (t - inizio > MAX_SEGMENTO * 1.2) {
          let k = text.lastIndexOf(" ", inizio + MAX_SEGMENTO);
          if (k <= inizio) k = text.indexOf(" ", inizio + MAX_SEGMENTO);
          if (k < 0 || k >= t) break;
          inizi.push(k + 1); inizio = k + 1;
        }
        prec = t;
      }
    }
    return inizi;
  };
  // Il sottotitolo mostra solo il segmento in corso, fino a ciò che è già stato pronunciato
  const fraseInCorso = (text, n) => {
    let inizio = 0;
    for (const i of iniziSegmenti(text)) if (i < n) inizio = i;
    return text.slice(inizio, n).trim();
  };

  // Completa istantaneamente l'animazione del testo in corso (se presente)
  // Il pezzo pronunciato è una parte della battuta: «mostrati» conta dall'inizio della battuta intera
  const fineMostrata = (contenuto, pezzo, da, chars) => {
    const c = typeof contenuto === "string" ? contenuto : "";
    let base = c.indexOf(pezzo, Math.max(0, da - 8));
    if (base < 0) base = c.indexOf(pezzo);
    if (base < 0) base = da;
    return base + chars;
  };

  const finishActiveReveal = () => {
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
    if (revealTargetRef.current) {
      const { index, text, da } = revealTargetRef.current;
      setMessages(prev => {
        const copy = [...prev];
        if (copy[index]) copy[index] = { ...copy[index], displayContent: fraseInCorso(text, text.length), mostrati: fineMostrata(copy[index].content, text, da, text.length) };
        return copy;
      });
      revealTargetRef.current = null;
    }
  };

  // Il testo scorre insieme alla voce: con i tempi di ElevenLabs parola per parola,
  // altrimenti in proporzione alla durata. Si mostra sempre fino alla fine della parola in corso.
  const revealText = (index, fullText, durationMs, fine = [], da = 0) => {
    finishActiveReveal();
    if (!fullText) return;
    revealTargetRef.current = { index, text: fullText, da };
    const start = performance.now();
    const total = fullText.length;
    const conTempi = fine.length > 0;
    let ultimo = -1;
    revealIntervalRef.current = setInterval(() => {
      const elapsed = performance.now() - start;
      let chars;
      if (conTempi) {
        const t = elapsed / 1000;
        chars = 0;
        while (chars < fine.length && fine[chars] <= t) chars++;
        if (chars >= fine.length) chars = total;
      } else {
        chars = Math.ceil(total * Math.min(elapsed / durationMs, 1));
      }
      while (chars < total && !/\s/.test(fullText[chars])) chars++;
      chars = Math.max(1, chars);
      if (chars !== ultimo) {
        ultimo = chars;
        setMessages(prev => {
          const copy = [...prev];
          if (copy[index]) copy[index] = { ...copy[index], displayContent: fraseInCorso(fullText, chars), mostrati: fineMostrata(copy[index].content, fullText, da, chars) };
          return copy;
        });
      }
      if (chars >= total || elapsed > durationMs + 1500) {
        clearInterval(revealIntervalRef.current);
        revealIntervalRef.current = null;
        // se il tempo è scaduto prima della fine, si mostra comunque l'ultima frase intera
        if (chars < total) finishActiveReveal();
        revealTargetRef.current = null;
      }
    }, 35);
  };

  // Un solo fotogramma, piccolo, dalla fotocamera anteriore: la fotocamera si accende
  // per un attimo e si spegne subito; l'immagine non viene salvata da nessuna parte
  const scattaFoto = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } } });
      video.srcObject = stream;
      await video.play().catch(() => {});
      const inizio = Date.now();
      while (!video.videoWidth && Date.now() - inizio < 3000) await new Promise(r => setTimeout(r, 100));
      await new Promise(r => setTimeout(r, 800)); // messa a fuoco ed esposizione
      if (!video.videoWidth) return null;
      const canvas = document.createElement("canvas");
      const scala = Math.min(1, 512 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scala);
      canvas.height = Math.round(video.videoHeight * scala);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dati = canvas.toDataURL("image/jpeg", 0.7).split(",")[1];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return dati;
    } catch {
      return null; // fotocamera negata o assente: la Regina parla senza guardare
    } finally {
      if (stream) stream.getTracks().forEach(t => t.stop());
      video.srcObject = null;
    }
  };

  const callBackend = async (msgs, foto = null, finale = false) => {
    let res;
    try {
      res = await fetchConRiprova(`${BACKEND_URL}/api/chat`, { messages: msgs, ...(foto ? { foto } : {}), ...(finale ? { finale: true } : {}), ...(minorenne ? { minorenne: true } : {}) });
    } catch(e) {
      throw new Error("la connessione con la corte si è interrotta");
    }
    if (!res.ok) throw new Error(`errore del server (${res.status})`);
    return await res.json();
  };

  // La battuta arriva frase per frase mentre Claude la scrive: onFrase(frase, dopo)
  // si chiama a ogni frase intera. Se il flusso non è disponibile si ripiega sulla
  // risposta intera. Restituisce { reply, isFinale }.
  const chiediBattuta = async (msgs, foto, finale, onFrase) => {
    const corpo = { messages: msgs, ...(foto ? { foto } : {}), ...(finale ? { finale: true } : {}), ...(minorenne ? { minorenne: true } : {}) };
    let res;
    try {
      res = await fetchConRiprova(`${BACKEND_URL}/api/chat-flusso`, corpo);
    } catch(e) {
      throw new Error("la connessione con la corte si è interrotta");
    }
    if (res.status === 404 || !res.body) {
      // server non ancora aggiornato: la vecchia strada, tutta in una volta
      const data = await callBackend(msgs, foto, finale);
      if (data.reply) onFrase(data.reply, "");
      return data;
    }
    if (!res.ok) throw new Error(`errore del server (${res.status})`);
    const lettore = res.body.getReader();
    const decodifica = new TextDecoder();
    let resto = "", reply = "", isFinale = false, concluso = false;
    const riga = (r) => {
      if (!r.trim()) return;
      let o; try { o = JSON.parse(r); } catch(e) { return; }
      if (o.frase) { reply += o.frase + (o.dopo || " "); onFrase(o.frase, o.dopo || " "); }
      if (o.fine) { concluso = true; isFinale = !!o.isFinale; }
      if (o.errore && !reply) throw new Error(o.errore);
    };
    try {
      for (;;) {
        const { value, done } = await lettore.read();
        if (done) break;
        resto += decodifica.decode(value, { stream: true });
        const righe = resto.split("\n");
        resto = righe.pop();
        righe.forEach(riga);
      }
      riga(resto);
    } catch(e) {
      if (!reply) throw new Error(e instanceof TypeError ? "la connessione con la corte si è interrotta" : e.message);
    }
    if (!reply.trim()) throw new Error("la Regina è rimasta senza parole");
    // Un flusso interrotto a metà: la Regina dice ciò che ha detto, e l'udienza prosegue
    if (!concluso) console.warn("Battuta interrotta prima della fine");
    return { reply: reply.trim(), isFinale };
  };

  // ── Microfono ───────────────────────────────────────────────────────────
  // Il microfono registra la voce del suddito per tutto il suo turno, senza mai
  // riaccendersi (niente "bip", niente parole perse), e capisce da solo quando
  // si parla misurando il volume rispetto al rumore di fondo. A fine turno la
  // registrazione va al server, che la fa trascrivere a ElevenLabs (Scribe).
  // Si invia solo l'audio di un turno in cui il suddito ha davvero parlato.

  const clearMicTimers = () => {
    clearTimeout(autoSendTimerRef.current); autoSendTimerRef.current = null;
    clearTimeout(idleTimerRef.current); idleTimerRef.current = null;
  };

  const armIdleTimer = () => {
    clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      turnMicOff();
      setError("Il microfono si è spento dopo due minuti di silenzio: toccalo per riprendere.");
    }, MICROFONO_INATTIVO);
  };

  // Chiude registratore, misura del volume e microfono. Se scarta, l'audio si butta.
  const chiudiRegistrazione = (scarta = true) => {
    clearInterval(vadRef.current); vadRef.current = null;
    const rec = recorderRef.current;
    recorderRef.current = null;
    if (rec) {
      if (scarta) rec.ondataavailable = null;
      if (scarta) rec.onstop = null;
      try { if (rec.state !== "inactive") rec.stop(); } catch(e) {}
    }
    if (sorgenteMicRef.current) { try { sorgenteMicRef.current.disconnect(); } catch(e) {} sorgenteMicRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    setIsListening(false);
    setParlando(false);
    setLivello(0);
  };

  // Ferma l'ascolto senza spegnere l'intenzione del suddito (pausa: la Regina parla)
  const pauseRecognition = () => {
    clearMicTimers();
    chiudiRegistrazione(true);
  };

  const turnMicOff = () => {
    micOnRef.current = false;
    setMicOn(false);
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    pauseRecognition();
  };

  const turnMicOn = () => {
    micOnRef.current = true;
    setMicOn(true);
  };

  const formatoAudio = () => {
    const candidati = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    return candidati.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
  };

  const startRecognition = async () => {
    if (!micOnRef.current || busyRef.current || finishedRef.current) return;
    if (recorderRef.current || trascrivendoRef.current || aperturaRef.current) return;
    aperturaRef.current = true;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation:true, noiseSuppression:true, autoGainControl:true } });
    } catch (err) {
      aperturaRef.current = false;
      turnMicOff();
      setError(err && err.name === "NotAllowedError"
        ? "Per parlare alla Regina devi consentire l'uso del microfono. Puoi anche scrivere qui sotto."
        : "Il microfono non è disponibile: forse lo sta usando un'altra app. Chiudila e tocca il microfono.");
      return;
    }
    aperturaRef.current = false;
    // Nel frattempo la situazione può essere cambiata (la Regina parla, udienza chiusa…)
    if (!micOnRef.current || busyRef.current || finishedRef.current || recorderRef.current) {
      stream.getTracks().forEach(t => t.stop());
      return;
    }
    streamRef.current = stream;

    // Misura del volume
    const ctx = audioCtxRef.current;
    let analizzatore = null, campioni = null;
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      sorgenteMicRef.current = ctx.createMediaStreamSource(stream);
      analizzatore = ctx.createAnalyser();
      analizzatore.fftSize = 1024;
      sorgenteMicRef.current.connect(analizzatore);
      campioni = new Uint8Array(analizzatore.fftSize);
    }

    const tipo = formatoAudio();
    // 32 kbit/s bastano per la voce e rendono l'invio dal telefono molto più rapido
    const rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000, ...(tipo ? { mimeType: tipo } : {}) });
    const pezzi = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) pezzi.push(e.data); };
    recorderRef.current = rec;
    rec.start(250);

    const inizio = Date.now();
    let fondo = 0.01, voceMs = 0, ultimaVoce = Date.now(), parlato = false;
    setIsListening(true);
    armIdleTimer();

    vadRef.current = setInterval(() => {
      if (recorderRef.current !== rec) return;
      let livello = 0;
      if (analizzatore) {
        analizzatore.getByteTimeDomainData(campioni);
        let somma = 0;
        for (let i = 0; i < campioni.length; i++) { const v = (campioni[i] - 128) / 128; somma += v * v; }
        livello = Math.sqrt(somma / campioni.length);
      }
      const soglia = Math.max(0.018, fondo * 2.8);
      const ora = Date.now();
      if (livello > soglia) {
        voceMs += 100; ultimaVoce = ora; armIdleTimer();
        if (!parlato && voceMs >= 300) { parlato = true; parlatoRef.current = true; setParlando(true); }
      } else {
        fondo = fondo * 0.95 + livello * 0.05; // il rumore di fondo si aggiorna solo nel silenzio
      }
      setLivello(Math.min(1, livello * 6));
      // Fine del turno: dopo aver parlato, qualche secondo di silenzio
      if (parlato && ora - ultimaVoce > SILENZIO_DOPO_PAROLA) { concludiTurno(); return; }
      // Turno troppo lungo: si chiude comunque
      if (ora - inizio > REGISTRAZIONE_MAX) { concludiTurno(); return; }
      // Nessuno ha ancora parlato: si ricomincia la registrazione, per non accumulare silenzio
      if (!parlato && ora - inizio > 20000) { chiudiRegistrazione(true); startRecognition(); }
    }, 100);

    parlatoRef.current = false;
    pezziRef.current = pezzi;
  };

  // Chiude il turno: la registrazione va trascritta e la frase parte.
  // finale: con «Concludi», dopo la trascrizione la Regina pronuncia la sentenza.
  const concludiTurno = (finale = false) => {
    const rec = recorderRef.current;
    const parlato = parlatoRef.current;
    const pezzi = pezziRef.current;
    const scritto = input.trim();
    if (!rec || !parlato) {
      // Niente voce da trascrivere: parte ciò che è scritto (o la sola chiusura)
      pauseRecognition();
      if (finale) { sendRef.current?.(scritto, true); return; }
      if (scritto) { sendRef.current?.(scritto); return; }
      startRecognition();
      return;
    }
    const tipo = rec.mimeType || formatoAudio() || "audio/webm";
    clearInterval(vadRef.current); vadRef.current = null;
    trascrivendoRef.current = true;
    setTrascrivendo(true);
    rec.onstop = async () => {
      chiudiRegistrazione(false);
      const audio = new Blob(pezzi, { type: tipo });
      const udienza = udienzaRef.current;
      let testo = "";
      try {
        const res = await fetch(`${BACKEND_URL}/api/trascrivi`, { method:"POST", headers:{ "Content-Type": tipo, "x-chiave": CHIAVE }, body: audio });
        const dati = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(dati.error || `errore del server (${res.status})`);
        testo = (dati.testo || "").trim();
      } catch (e) {
        trascrivendoRef.current = false; setTrascrivendo(false);
        if (udienza !== udienzaRef.current) return;
        setError(`Non sono riuscita a trascrivere: ${e instanceof TypeError ? "la connessione si è interrotta" : e.message}. Ripeti, oppure scrivi qui sotto.`);
        startRecognition();
        return;
      }
      trascrivendoRef.current = false; setTrascrivendo(false);
      if (udienza !== udienzaRef.current) return;
      const frase = [scritto, testo].filter(Boolean).join(" ");
      // la trascrizione è tornata vuota: lo si dice, invece di tacere come se nulla fosse
      if (!frase && !finale) { setError("Non ho sentito le tue parole: ripeti, per favore."); startRecognition(); return; }
      sendRef.current?.(frase, finale);
    };
    try { rec.stop(); } catch(e) { rec.onstop(); }
  };

  // Il suddito riprende la parola
  const resumeListening = () => {
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    busyRef.current = false;
    if (micOnRef.current && !finishedRef.current) startRecognition();
  };

  // Tocco sul video della Regina mentre parla: la si interrompe e si passa all'ascolto
  const interrompiRegina = () => {
    if (!sourceRef.current && !parlaRef.current) return;
    stopAudio();
    finishActiveReveal();
    resumeListening();
  };

  const toggleListening = () => {
    if (!micSupported || minorenne) return;
    if (micOnRef.current) { turnMicOff(); return; }
    unlockAudio();
    setError(null);
    turnMicOn();
    // Se la Regina sta ancora parlando, il suddito la interrompe
    if (sourceRef.current || parlaRef.current) { stopAudio(); finishActiveReveal(); }
    if (!loading) resumeListening();
  };

  // «Parla»: se il suddito sta parlando al microfono, il turno si chiude e si trascrive;
  // altrimenti parte ciò che ha scritto
  const premiParla = () => {
    if (recorderRef.current) concludiTurno();
    else sendMessage();
  };

  // Mentre la Regina risponde e parla il microfono è chiuso
  const beginBusy = () => {
    busyRef.current = true;
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    pauseRecognition();
  };

  // La voce a pezzi: la prima frase si fa pronunciare appena arriva, le altre si
  // preparano mentre la Regina parla. Ogni pezzo porta con sé il testo precedente,
  // perché ElevenLabs ne continui l'intonazione.
  const creaVoce = (index, alTermine) => {
    const turno = turnoVoceRef.current;
    const valida = () => turno === turnoVoceRef.current;
    const pezzi = [];
    let attesa = "", prima = "", finito = false, inCorso = false, i = 0;
    parlaRef.current = true;
    const chiudiPezzo = () => {
      const testo = attesa.trim();
      attesa = "";
      if (!testo || !valida()) return;
      pezzi.push({ testo, da: prima.length, audio: fetchAudio(testo, prima.trim()) });
      prima += testo + " ";
      avanza();
    };
    const avanza = () => {
      if (inCorso || !valida()) return;
      if (i >= pezzi.length) {
        if (finito) { parlaRef.current = false; finishActiveReveal(); alTermine(); }
        return;
      }
      inCorso = true;
      const p = pezzi[i++];
      p.audio.then(a => {
        if (!valida()) return;
        const prossimo = () => { inCorso = false; avanza(); };
        if (a && playBuffer(a.buffer, () => { finishActiveReveal(); prossimo(); })) {
          revealText(index, p.testo, a.buffer.duration * 1000, a.fine, p.da);
        } else {
          // Senza voce il dialogo continua: il testo scorre e poi si va avanti
          const durationMs = Math.max(1500, p.testo.length * 45);
          revealText(index, p.testo, durationMs, [], p.da);
          resumeTimerRef.current = setTimeout(() => { if (valida()) prossimo(); }, durationMs + 300);
        }
      });
    };
    return {
      // la prima frase parte subito se non è una semplice esclamazione; poi pezzi più lunghi
      aggiungi: (frase, dopo) => {
        if (!valida()) return;
        attesa += frase + dopo;
        if (attesa.trim().length >= (pezzi.length === 0 ? 25 : 160)) chiudiPezzo();
      },
      termina: () => { chiudiPezzo(); finito = true; avanza(); },
    };
  };

  // ── Udienza ─────────────────────────────────────────────────────────────
  const startAudience = async () => {
    if (!eta) return;
    const udienza = udienzaRef.current;
    const superata = () => udienza !== udienzaRef.current;
    idUdienzaRef.current = Date.now();
    setCongedato(false); setNonSalvata(false);
    unlockAudio();
    beginBusy();
    setError(null); setStarted(true); setLoading(true); setMessages([]); setFinished(false);
    // Come in Socrate: il microfono è acceso dall'inizio, e il permesso si chiede subito
    if (!minorenne && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      turnMicOn();
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach(t => t.stop());
      } catch (err) {
        if (err && err.name === "NotAllowedError") {
          turnMicOff();
          setError("Senza microfono puoi comunque scrivere alla Regina qui sotto.");
        }
      }
    }
    const initialHistory = [{ role:"user", content:"Presentati e inizia l'udienza." }];
    risposteDaOcchiataRef.current = 0;
    try {
      // La prima occhiata: la Regina accoglie il suddito guardandolo
      const foto = minorenne ? null : await scattaFoto();
      if (superata()) return;
      const voce = creaVoce(1, () => resumeListening());
      let detto = "";
      await chiediBattuta(initialHistory, foto, false, (frase, dopo) => {
        if (superata()) return;
        const primo = !detto;
        detto += frase + dopo;
        const testo = detto.trim();
        if (primo) {
          setMessages([
            { role:"user", content:"Presentati e inizia l'udienza.", hidden:true },
            { role:"assistant", content:testo, displayContent:"", mostrati:0 },
          ]);
          setLoading(false);
        } else {
          setMessages(prev => prev.map((m, k) => k === 1 ? { ...m, content: testo } : m));
        }
        voce.aggiungi(frase, dopo);
      });
      if (superata()) return;
      voce.termina();
      setBattuteComplete(n => n + 1);
    } catch(e) {
      if (superata()) return;
      stopAudio();
      setLoading(false);
      turnMicOff();
      busyRef.current = false;
      setError(`La Regina non può ricevervi: ${e.message}. Riprovate tra poco.`);
      setStarted(false);
    }
  };

  const sendMessage = async (textOverride, finale = false) => {
    const text = senzaRipetizioni((typeof textOverride === "string" ? textOverride : input).trim());
    // Con «Concludi» si può chiudere anche senza dire nulla: nessuna battuta viene attribuita al suddito
    if ((!text && !finale) || loading || finishedRef.current) return;
    const udienza = udienzaRef.current;
    const superata = () => udienza !== udienzaRef.current;
    beginBusy();
    committedRef.current = "";
    sessionTextRef.current = "";
    stopAudio();
    finishActiveReveal();
    unlockAudio();
    setError(null);
    const userMsg = { role:"user", content:text };
    const nuove = text ? [userMsg] : [];
    const historyForBackend = [...messages.filter(m => !m.hidden), ...nuove]
      .map(({ role, content }) => ({ role, content }));
    const previous = messages;
    const newMessages = [...messages, ...nuove];
    setMessages(newMessages);
    setInput(""); setLoading(true);
    try {
      // Ogni tot risposte la Regina dà un'altra occhiata
      if (text) risposteDaOcchiataRef.current++;
      let foto = null;
      if (!minorenne && !finale && risposteDaOcchiataRef.current >= RISPOSTE_PER_OCCHIATA) {
        risposteDaOcchiataRef.current = 0;
        foto = await scattaFoto();
        if (superata()) return;
      }
      const assistantIndex = newMessages.length;
      const esito = { isFinale: false };
      // Dopo la sentenza il microfono resta spento: lo smascheramento lo avvia il suddito col pulsante
      const voce = creaVoce(assistantIndex, () => { if (!esito.isFinale) resumeListening(); });
      let detto = "";
      const data = await chiediBattuta(historyForBackend, foto, finale, (frase, dopo) => {
        if (superata()) return;
        const primo = !detto;
        detto += frase + dopo;
        const testo = detto.trim();
        if (primo) {
          setMessages([...newMessages, { role:"assistant", content:testo, displayContent:"", mostrati:0 }]);
          setLoading(false);
        } else {
          setMessages(prev => prev.map((m, k) => k === assistantIndex ? { ...m, content: testo } : m));
        }
        voce.aggiungi(frase, dopo);
      });
      if (superata()) return;
      if (data.isFinale) {
        esito.isFinale = true;
        finishedRef.current = true;
        setFinished(true);
        turnMicOff();
      }
      voce.termina();
      setBattuteComplete(n => n + 1);
    } catch(e) {
      if (superata()) return;
      stopAudio();
      // La battuta rimasta senza risposta torna nel riquadro: basta toccare «Parla» per riprovare
      setMessages(previous);
      setInput(text);
      setLoading(false);
      setError(`La Regina non ha risposto: ${e.message}. Tocca «Parla» per riprovare.`);
      resumeListening(text);
    } finally {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  };
  sendRef.current = sendMessage;

  const handleKey = (e) => { if (e.key==="Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } };

  // «Concludi»: la Regina pronuncia la sentenza; lo smascheramento si avvia poi col suo pulsante.
  // Ciò che il suddito stava dicendo diventa la sua ultima battuta.
  const concludi = () => {
    if (loading || finishedRef.current || trascrivendoRef.current) return;
    if (recorderRef.current) { concludiTurno(true); return; }
    sendMessage(input.trim(), true);
  };

  // Lo smascheramento: due chiamate a Claude sull'intera udienza, con Prolog in mezzo
  const chiediSmascheramento = async (lista = messages) => {
    const udienza = udienzaRef.current;
    setSmasch("attesa");
    const trascrizione = (Array.isArray(lista) ? lista : messages).filter(m => !m.hidden)
      .map(m => ({ da: m.role === "assistant" ? "regina" : "suddito", testo: m.content }));
    try {
      const res = await fetchConRiprova(`${BACKEND_URL}/api/smascheramento`, { trascrizione });
      const dati = await res.json().catch(() => ({}));
      if (udienza !== udienzaRef.current) return;
      if (!res.ok) throw new Error(dati.error || `errore del server (${res.status})`);
      setSmasch({ sintesi:"", argomenti:[], contraddizioni_regina:[], contraddizioni_suddito:[], ...dati });
    } catch (e) {
      if (udienza !== udienzaRef.current) return;
      setSmasch({ errore: e instanceof TypeError ? "la connessione si è interrotta" : e.message });
    }
  };

  // L'udienza com'è adesso, pronta per l'archivio o per il file
  const udienzaAttuale = () => ({
    id: idUdienzaRef.current,
    conclusa: finished,
    messaggi: messages.filter(m => !m.hidden).map(({ role, content }) => ({ role, content })),
    smascheramento: smasch && smasch.argomenti ? smasch : null,
  });

  // Salvataggio automatico a ogni battuta, alla sentenza e allo smascheramento
  // (non a ogni lettera che compare: conta il numero delle battute, non il testo mostrato)
  const numeroBattute = messages.length;
  useEffect(() => {
    if (!started || !messages.some(m => m.role === "user" && !m.hidden)) return;
    setNonSalvata(!conservaUdienza(udienzaAttuale()));
  }, [numeroBattute, battuteComplete, finished, smasch, started]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveDialog = () => {
    const u = udienzaAttuale();
    if (u.messaggi.length) scaricaUdienza(u);
  };

  const resetDialog = () => {
    udienzaRef.current++;   // le risposte ancora in viaggio verranno ignorate
    turnMicOff();
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    busyRef.current = false;
    finishedRef.current = false;
    committedRef.current = "";
    stopAudio();
    if (revealIntervalRef.current) { clearInterval(revealIntervalRef.current); revealIntervalRef.current = null; }
    revealTargetRef.current = null;
    setMessages([]); setStarted(false); setError(null); setInput(""); setFinished(false); setLoading(false); setSmasch(null); setEta(null);
  };

  // «Esci»: tutto spento (microfono, voce, richieste in corso). Da qui in poi non si spende nulla.
  const esci = () => {
    resetDialog();
    setCongedato(true);
    try { window.close(); } catch(e) {} // funziona solo se la scheda è stata aperta da un altro sito
  };

  // Se la scheda viene nascosta (altra scheda, telefono in tasca), microfono e voce si spengono
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && micOnRef.current) {
        turnMicOff();
        stopAudio();
        finishActiveReveal();
        busyRef.current = false;
        setError("Microfono spento perché avete lasciato la pagina: toccatelo per riprendere.");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  });

  const visible = messages.filter(m => !m.hidden);
  const userCount = visible.filter(m => m.role === "user").length; // per abilitare «Concludi»
  // Sottotitolo: solo l'ultima battuta della Regina (e, mentre medita, l'ultima del suddito)
  const lastQueen = [...visible].reverse().find(m => m.role === "assistant");
  const lastUser = [...visible].reverse().find(m => m.role === "user");

  // durante l'attesa e a risultato pronto la schermata è dello smascheramento, non del dialogo
  const smasch_occupa = smasch === "attesa" || !!(smasch && smasch.argomenti);
  return (<>
    {presentazione && <Presentazione chiudi={() => setPresentazione(false)}/>}
    {/* mentre il filmato è aperto la corte dietro si spegne: immagine animata, fiamme e semi non tolgono forze al filmato */}
    <div style={{ height:"100vh", width:"100%", background:"radial-gradient(ellipse at center, #2a0000 0%, #0d0000 70%)", display: presentazione ? "none" : "flex", alignItems:"center", justifyContent:"center", padding:"clamp(10px,2vw,24px)", boxSizing:"border-box", fontFamily:ff }}>

      <style>{`
        @keyframes fiamma {
          0%   { text-shadow: 0 0 8px #fff, 0 0 20px #fff, 0 0 40px #FF4500, 0 0 60px #FF4500, 0 0 80px #CC2200; color: #FFD700; }
          25%  { text-shadow: 0 0 6px #fff, 0 0 16px #FFD700, 0 0 32px #FF6600, 0 0 52px #FF4500, 0 0 72px #AA1100; color: #FF8C00; }
          50%  { text-shadow: 0 0 12px #fff, 0 0 24px #fff, 0 0 48px #FF3300, 0 0 70px #FF2200, 0 0 92px #CC0000; color: #FFD700; }
          75%  { text-shadow: 0 0 5px #FFD700, 0 0 18px #FF8C00, 0 0 36px #FF4500, 0 0 56px #FF2200, 0 0 76px #990000; color: #FFA500; }
          100% { text-shadow: 0 0 8px #fff, 0 0 20px #fff, 0 0 40px #FF4500, 0 0 60px #FF4500, 0 0 80px #CC2200; color: #FFD700; }
        }
        @keyframes pulseMic {
          0%   { box-shadow: 0 0 8px rgba(192,57,43,0.6); }
          50%  { box-shadow: 0 0 22px rgba(192,57,43,0.95); }
          100% { box-shadow: 0 0 8px rgba(192,57,43,0.6); }
        }
        .fire-title { animation: fiamma 1.8s ease-in-out infinite; font-family: 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif; font-weight: bold; text-transform: uppercase; letter-spacing: 0.15em; text-align: center; display: block; width: 100%; }
        body { margin:0; padding:0; background:#0d0000; }
      `}</style>

      <div ref={frameRef} style={{ width:"100%", maxWidth:820, height:"clamp(500px,90vh,95vh)", position:"relative", display:"flex", flexDirection:"column", background:"linear-gradient(160deg,#1a0000 0%,#2a0000 50%,#1a0008 100%)", borderRadius:2, boxShadow:"0 0 60px rgba(192,57,43,0.2), 0 0 120px rgba(0,0,0,0.8)" }}>

        <CardSuitsBackground/>

        {dims.w > 0 && <VictorianFrame width={dims.w} height={dims.h}/>}

        <div style={{ position:"relative", zIndex:3, flex:1, display:"flex", flexDirection:"column", padding: started ? "18px clamp(20px,4vw,36px) 0" : "clamp(24px,4vw,40px) clamp(20px,4vw,36px) 0", minHeight:0 }}>

          {!started && (
          <div style={{ textAlign:"center", marginBottom:"clamp(6px,1.5vw,10px)", flexShrink:0 }}>
            {!started && (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", marginBottom:6, gap:12 }}>
              <div style={{ filter:"drop-shadow(0 0 8px #D4AF37)" }}><CrownIcon/></div>
            </div>
            )}
            <div style={{ fontSize:"clamp(20px,5vw,32px)", fontWeight:"bold", color:"#D4AF37", letterSpacing:3, textShadow:"0 0 20px rgba(212,175,55,0.5)", marginBottom:3 }}>La Regina di Cuori</div>
            {!started && (<>
            <div style={{ color:"#8B3333", fontSize:"clamp(10px,2.5vw,13px)", fontStyle:"italic", letterSpacing:1 }}>Sovrana Assoluta del Regno delle Carte</div>
            <div style={{ display:"flex", alignItems:"center", gap:10, margin:"6px 0" }}>
              <div style={{ flex:1, height:1, background:"linear-gradient(to right,transparent,#8B1A1A)" }}/>
              <span style={{ color:"#D4AF37", fontSize:14 }}>♦</span>
              <div style={{ flex:1, height:1, background:"linear-gradient(to left,transparent,#8B1A1A)" }}/>
            </div>
            </>)}
          </div>
          )}

          {error && <div style={{ marginBottom:8, background:"rgba(180,0,0,0.3)", border:"1px solid #C0392B", borderRadius:6, padding:"8px 14px", color:"#ff9999", fontSize:13, fontStyle:"italic", flexShrink:0 }}>⚠ {error}</div>}

          {started && nonSalvata && <div style={{ marginBottom:8, color:"#ff9999", fontSize:13, fontStyle:"italic", flexShrink:0, textAlign:"center" }}>⚠ Salvataggio automatico non riuscito: tocca «Salva» prima di uscire.</div>}

          {started && !(smasch && smasch.argomenti) && (
            <div style={{ display:"flex", justifyContent:"center", marginBottom:4, flexShrink:0 }}>
              <video ref={avviaVideo} poster="/regina-attesa.jpg" autoPlay loop muted playsInline preload="auto" onClick={interrompiRegina} title="Tocca Sua Maestà per interromperla" style={{ width:"clamp(84px, min(20vw, 17vh), 170px)", borderRadius:8, border:"2px solid #8B1A1A", boxShadow:"0 0 18px rgba(192,57,43,0.5)", cursor:"pointer" }}>
                <source src="/regina.mp4" type="video/mp4"/>
              </video>
            </div>
          )}

          <div style={{ borderTop:"1px solid #3d0000", borderBottom:"1px solid #3d0000", marginBottom: started ? 4 : 8, flexShrink:0, padding: started ? "4px 0 6px" : "clamp(6px,1.5vw,10px) 0", position:"relative" }}>
            <span className="fire-title" style={{ fontSize: started ? "clamp(17px,4vw,28px)" : "clamp(20px,4.5vw,40px)" }}>
              Udienza Reale
            </span>
            {started && (
              <div style={{ display:"flex", justifyContent:"center", flexWrap:"wrap", gap:8, marginTop:6 }}>
                <button onClick={saveDialog} title="Scarica tutta l'udienza in un file" style={{ background:"transparent", border:"1px solid #5a3a1a", borderRadius:3, color:"#D4AF37", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>💾 Salva</button>
                <button onClick={resetDialog} title="Nuova udienza" style={{ background:"transparent", border:"1px solid #8B1A1A", borderRadius:3, color:"#b05050", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>↺ Nuova</button>
                {!finished && (
                  <button onClick={concludi} disabled={loading || userCount === 0} title="Concludi l'udienza: sentenza e smascheramento" style={{ background:"transparent", border:"1px solid #D4AF37", borderRadius:3, color:"#D4AF37", fontSize:12, padding:"4px 10px", cursor: loading || userCount === 0 ? "not-allowed" : "pointer", opacity: loading || userCount === 0 ? 0.45 : 1, fontFamily:ff }}>⚖ Concludi</button>
                )}
                <button onClick={esci} title="Esci: spegne microfono e voce" style={{ background:"transparent", border:"1px solid #8B1A1A", borderRadius:3, color:"#b05050", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>✕ Esci</button>
              </div>
            )}
          </div>

          <div ref={scorrimentoRef} onScroll={e => { const el = e.currentTarget; inFondoRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60; }} style={{ flex:1, overflowY: "auto", display:"flex", flexDirection:"column", gap:14, WebkitOverflowScrolling:"touch", paddingBottom:24 }}>

            {!accesso && (
              <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14, padding:"clamp(4px,1vw,12px) 0" }}>
                <img src="/regina.webp" alt="La Regina di Cuori" style={{ width:"clamp(180px, min(45vw, 36vh), 400px)", borderRadius:14, border:"2px solid #8B1A1A", boxShadow:"0 0 50px rgba(192,57,43,0.6)" }} />
                <div style={{ color:"#D4AF37", fontStyle:"italic", fontSize:"clamp(14px,3.2vw,17px)", textAlign:"center" }}>Pronunciate la parola d'ordine della corte</div>
                <input type="password" value={chiaveInput} onChange={e => { setChiaveInput(e.target.value); setErroreChiave(""); }} onKeyDown={e => e.key === "Enter" && verificaChiave(chiaveInput)} placeholder="Password..." style={{ width:"min(320px, 80vw)", padding:"12px 16px", borderRadius:4, border:`1px solid ${erroreChiave ? "#C0392B" : "#D4AF37"}`, background:"rgba(0,0,0,0.4)", color:"#D4AF37", fontSize:16, textAlign:"center", letterSpacing:3, fontFamily:ff, outline:"none" }} />
                {erroreChiave && <div style={{ color:"#C0392B", fontStyle:"italic", fontSize:13, textAlign:"center" }}>{erroreChiave}</div>}
                <button onClick={() => verificaChiave(chiaveInput)} disabled={verifica || !chiaveInput} style={{ background:"linear-gradient(135deg,#8B1A1A,#C0392B 50%,#8B1A1A)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:16, fontWeight:"bold", letterSpacing:2, padding:"12px 36px", borderRadius:4, cursor: verifica || !chiaveInput ? "not-allowed" : "pointer", opacity: verifica || !chiaveInput ? 0.6 : 1, fontFamily:ff }}>
                  {verifica ? "Verifica..." : "Entra a corte"}
                </button>
              </div>
            )}

            {accesso && !started && archivio && <Archivio chiudi={() => setArchivio(false)}/>}

            {accesso && !started && !loading && !archivio && (
              <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"clamp(12px,2.5vw,20px)", padding:"clamp(4px,1vw,12px) 0" }}>
                {/* Immagine animata e non video: le immagini partono sempre da sole,
                    mentre alcuni telefoni bloccano i video finché non si tocca lo schermo */}
                <img src="/regina.webp" alt="La Regina di Cuori" style={{ width:"clamp(220px, min(55vw, 46vh), 520px)", borderRadius:14, border:"2px solid #8B1A1A", boxShadow:"0 0 50px rgba(192,57,43,0.6), 0 0 100px rgba(100,0,0,0.4)" }} />
                {congedato && (
                  <div style={{ color:"#D4AF37", fontStyle:"italic", fontSize:"clamp(13px,3vw,15px)", textAlign:"center", lineHeight:1.7 }}>
                    Sua Maestà vi ha congedato. Microfono e voce sono spenti:<br/>potete chiudere questa scheda.
                  </div>
                )}
                <div style={{ color:"#6b3333", fontStyle:"italic", fontSize:"clamp(13px,3vw,16px)", textAlign:"center", lineHeight:1.9 }}>
                  La Regina di Cuori ti attende in udienza.<br/>
                  <span style={{ color:"#8B3333" }}>Osa presentarti alla sua corte...</span>
                </div>
                <div role="group" aria-label="La tua età" style={{ display:"flex", gap:10, flexWrap:"wrap", justifyContent:"center" }}>
                  {[["minorenne", "Sono minorenne"], ["maggiorenne", "Sono maggiorenne"]].map(([v, t]) => (
                    <button key={v} aria-pressed={eta === v} onClick={() => setEta(v)} style={{ ...stileTasto, background: eta === v ? "#D4AF37" : "transparent", color: eta === v ? "#1a0000" : "#D4AF37", fontWeight: eta === v ? "bold" : "normal" }}>{t}</button>
                  ))}
                </div>
                <div style={{ color:"#d9b8a8", fontSize:13, lineHeight:1.5, textAlign:"center", maxWidth:440 }}>
                  {!eta ? "Scegli prima di chiedere udienza."
                    : minorenne ? "Scrivi le tue risposte: microfono e fotocamera restano spenti. Se hai meno di 14 anni serve il consenso di un genitore."
                    : "Parli al microfono o scrivi. Se lo consenti, la Regina ti guarda ogni tanto con la fotocamera."}
                  {" "}La Regina è un personaggio creato dall'intelligenza artificiale.
                </div>
                <button onClick={startAudience} disabled={!eta} style={{ opacity: eta ? 1 : 0.45, background:"linear-gradient(135deg,#8B1A1A,#C0392B 50%,#8B1A1A)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(14px,3.5vw,18px)", fontWeight:"bold", letterSpacing:2, padding:"clamp(12px,3vw,18px) clamp(28px,7vw,52px)", borderRadius:4, cursor: eta ? "pointer" : "not-allowed", fontFamily:ff, boxShadow:"0 0 20px rgba(212,175,55,0.2)" }}>
                  Chiedi Udienza
                </button>
                <button onClick={() => setArchivio(true)} style={stileTasto}>📜 Udienze salvate</button>
                <button onClick={() => setPresentazione(true)} style={stileTasto}>▶ Guarda la presentazione</button>
                <div style={{ color:"#3d1a1a", fontSize:"clamp(9px,1.8vw,11px)", fontStyle:"italic", textAlign:"center" }}>
                  Attenzione: potreste non avere la testa al termine dell'udienza.
                </div>
              </div>
            )}

            {started && smasch && smasch !== "attesa" && smasch.argomenti && <Smascheramento dati={smasch}/>}

            {/* L'udienza per intero, da scorrere: tutte le battute della Regina e del suddito.
                La battuta in corso compare man mano che la Regina la pronuncia. */}
            {started && !smasch_occupa && (
              <div style={{ display:"flex", flexDirection:"column", gap:14, padding:"6px 14px 24px", maxWidth:680, margin:"0 auto", width:"100%", boxSizing:"border-box", textAlign:"left" }}>
                {visible.map((m, i) => {
                  const regina = m.role === "assistant";
                  const testo = regina && typeof m.mostrati === "number" ? m.content.slice(0, m.mostrati) : (typeof m.content === "string" ? m.content : "");
                  if (regina && !testo) return null;
                  return (
                    <div key={i} style={{ alignSelf: regina ? "flex-start" : "flex-end", maxWidth:"92%" }}>
                      <div style={{ fontSize:12, letterSpacing:1, color: regina ? "#D4AF37" : "#b08080", textAlign: regina ? "left" : "right" }}>{regina ? "Regina di Cuori" : "Tu"}</div>
                      <div style={{ whiteSpace:"pre-wrap", color: regina ? "#f5e6d3" : "#d9b8a8", fontStyle: regina ? "normal" : "italic", fontSize: regina ? "clamp(16px,3.6vw,19px)" : "clamp(14px,3.2vw,16px)", lineHeight:1.55, textAlign: regina ? "left" : "right" }}>{testo}</div>
                    </div>
                  );
                })}
                {loading && <div style={{ color:"#D4AF37", fontSize:28, letterSpacing:6, textAlign:"center" }}>{dots}</div>}
              </div>
            )}

            {finished && smasch === "attesa" && (
              <div style={{ textAlign:"center", padding:"16px", color:"#D4AF37", fontStyle:"italic", fontSize:"clamp(13px,3vw,15px)" }}>
                <Smascheratura/>
                Lo Stregatto sta smascherando la Regina{dots}<br/>
                <span style={{ color:"#8a6060", fontSize:12 }}>ci vuole circa mezzo minuto</span>
              </div>
            )}
            {finished && smasch && smasch.errore && (
              <div style={{ textAlign:"center", padding:"12px", color:"#ff9999", fontStyle:"italic", fontSize:13 }}>
                Lo smascheramento non è riuscito: {smasch.errore}. Puoi riprovare.
              </div>
            )}
            {finished && !smasch && (
              <div style={{ textAlign:"center", padding:"16px", color:"#8B3333", fontStyle:"italic", fontSize:"clamp(12px,2.5vw,14px)", borderTop:"1px solid #3d0000", marginTop:8 }}>
                L'udienza è terminata<br/>Tocca «🔍 Smascheramento» per scoprire i trucchi della Regina e le contraddizioni di entrambi.
              </div>
            )}

            <div ref={bottomRef}/>
          </div>
        </div>

        {started && !finished && (
          <div style={{ position:"relative", zIndex:3, borderTop:"1px solid #3d0000", padding:"clamp(10px,2vw,14px) clamp(26px,4vw,36px) 34px", background:"rgba(8,0,0,0.9)", display:"flex", flexDirection:"column", gap:8, borderRadius:0, flexShrink:0 }}>
            <textarea ref={inputRef} value={loading && lastUser ? lastUser.content : input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} disabled={loading || trascrivendo} placeholder={trascrivendo ? "Trascrivo le tue parole…" : isListening ? (parlando ? "Ti ascolto… quando hai finito tocca «Parla»" : "Ti ascolto: parla pure") : (micOn ? (loading || sourceRef.current || parlaRef.current ? "Sua Maestà parla… toccala per interromperla" : "Tocca il microfono per parlare") : minorenne ? "Osa scrivere alla Regina…" : "Osa parlare alla Regina…")} rows={3}
              style={{ width:"100%", background:"rgba(25,0,0,0.85)", border: micOn ? "1px solid #D4AF37" : "1px solid #8B1A1A", borderRadius:4, color:"#f5e6d3", fontSize:"clamp(14px,3.5vw,16px)", padding:"clamp(10px,2vw,12px) 14px", fontFamily:ff, fontStyle:"italic", resize:"none", outline:"none", boxSizing:"border-box" }}
              onFocus={e => e.target.style.borderColor="#D4AF37"}
              onBlur={e => e.target.style.borderColor="#8B1A1A"}
            />
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              {micSupported && !minorenne && (
                <button onClick={toggleListening}
                  title={!micOn ? "Accendi il microfono" : "Spegni il microfono"}
                  style={{ background: micOn ? "linear-gradient(135deg,#C0392B,#8B1A1A)" : "rgba(80,20,20,0.5)", border:"1px solid #D4AF37", borderRadius:4, color:"#D4AF37", fontSize:"clamp(15px,3.5vw,18px)", padding:"clamp(8px,1.8vw,10px) clamp(12px,2.5vw,16px)", cursor:"pointer", fontFamily:ff, boxShadow: isListening ? `0 0 ${8 + Math.round(livello * 26)}px rgba(212,175,55,${0.35 + livello * 0.6})` : (micOn ? "0 0 10px rgba(192,57,43,0.6)" : "none"), transition:"box-shadow 0.1s", opacity: micOn && !isListening ? 0.75 : 1 }}>
                  {micOn ? "⏺" : "🎙"}
                </button>
              )}
              {(() => { const spento = loading || trascrivendo || (!input.trim() && !parlando); return (
              <button onClick={premiParla} disabled={spento}
                style={{ background:spento?"rgba(80,20,20,0.5)":"linear-gradient(135deg,#8B1A1A,#C0392B)", border:"1px solid #D4AF37", borderRadius:4, color:spento?"#6b3333":"#D4AF37", fontSize:"clamp(13px,3vw,15px)", fontWeight:"bold", padding:"clamp(8px,1.8vw,10px) clamp(14px,3vw,22px)", cursor:spento?"not-allowed":"pointer", fontFamily:ff, whiteSpace:"nowrap" }}>
                Parla
              </button>
              ); })()}
            </div>
          </div>
        )}


        {started && finished && (
          <div style={{ position:"relative", zIndex:3, borderTop:"1px solid #3d0000", padding:"clamp(10px,2vw,14px) clamp(26px,4vw,36px) 34px", background:"rgba(8,0,0,0.9)", display:"flex", justifyContent:"center", flexWrap:"wrap", gap:10, borderRadius:0, flexShrink:0 }}>
            {(!smasch || smasch.errore) && (
              <button onClick={() => chiediSmascheramento()} style={{ background:"linear-gradient(135deg,#3a0a0a,#6b1a1a 50%,#3a0a0a)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(13px,3vw,16px)", fontWeight:"bold", letterSpacing:1, padding:"clamp(10px,2vw,14px) clamp(16px,4vw,30px)", borderRadius:4, cursor:"pointer", fontFamily:ff }}>
                🔍 Smascheramento
              </button>
            )}
            <button onClick={saveDialog} style={{ ...stileTasto, fontSize:"clamp(13px,3vw,16px)", padding:"clamp(10px,2vw,14px) clamp(16px,4vw,30px)" }}>💾 Salva tutto</button>
            <button onClick={resetDialog} style={{ background:"linear-gradient(135deg,#8B1A1A,#C0392B 50%,#8B1A1A)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(13px,3vw,16px)", fontWeight:"bold", letterSpacing:2, padding:"clamp(10px,2vw,14px) clamp(16px,4vw,30px)", borderRadius:4, cursor:"pointer", fontFamily:ff }}>
              Nuova Udienza
            </button>
          </div>
        )}
      </div>
    </div>
  </>);
}