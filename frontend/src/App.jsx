import { useState, useRef, useEffect } from "react";
import { unisci, ricomponi, senzaRipetizioni } from "./voce";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3002";

const VictorianFrame = ({ width, height }) => (
  <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}
    style={{ position:"absolute", top:0, left:0, pointerEvents:"none", zIndex:2 }}>
    <rect x="4" y="4" width={width-8} height={height-8} rx="12" fill="none" stroke="#D4AF37" strokeWidth="2.5"/>
    <rect x="12" y="12" width={width-24} height={height-24} rx="8" fill="none" stroke="#8B1A1A" strokeWidth="1"/>
    <rect x="8" y="8" width={width-16} height={height-16} rx="10" fill="none" stroke="#D4AF37" strokeWidth="0.5" strokeDasharray="6,4"/>
    <g transform="translate(14,14)"><circle cx="0" cy="0" r="6" fill="#D4AF37" opacity="0.8"/><circle cx="0" cy="0" r="3" fill="#8B1A1A"/><path d="M8,0 Q20,0 20,12" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><path d="M0,8 Q0,20 12,20" fill="none" stroke="#D4AF37" strokeWidth="1.5"/></g>
    <g transform={`translate(${width-14},14) scale(-1,1)`}><circle cx="0" cy="0" r="6" fill="#D4AF37" opacity="0.8"/><circle cx="0" cy="0" r="3" fill="#8B1A1A"/><path d="M8,0 Q20,0 20,12" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><path d="M0,8 Q0,20 12,20" fill="none" stroke="#D4AF37" strokeWidth="1.5"/></g>
    <g transform={`translate(14,${height-14}) scale(1,-1)`}><circle cx="0" cy="0" r="6" fill="#D4AF37" opacity="0.8"/><circle cx="0" cy="0" r="3" fill="#8B1A1A"/><path d="M8,0 Q20,0 20,12" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><path d="M0,8 Q0,20 12,20" fill="none" stroke="#D4AF37" strokeWidth="1.5"/></g>
    <g transform={`translate(${width-14},${height-14}) scale(-1,-1)`}><circle cx="0" cy="0" r="6" fill="#D4AF37" opacity="0.8"/><circle cx="0" cy="0" r="3" fill="#8B1A1A"/><path d="M8,0 Q20,0 20,12" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><path d="M0,8 Q0,20 12,20" fill="none" stroke="#D4AF37" strokeWidth="1.5"/></g>
    <g transform={`translate(${width/2},6)`}><path d="M-30,0 Q-15,-8 0,0 Q15,-8 30,0" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><circle cx="0" cy="-2" r="4" fill="#D4AF37" opacity="0.9"/><circle cx="0" cy="-2" r="2" fill="#C0392B"/><circle cx="-18" cy="0" r="2" fill="#D4AF37" opacity="0.6"/><circle cx="18" cy="0" r="2" fill="#D4AF37" opacity="0.6"/></g>
    <g transform={`translate(${width/2},${height-6}) scale(1,-1)`}><path d="M-30,0 Q-15,-8 0,0 Q15,-8 30,0" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><circle cx="0" cy="-2" r="4" fill="#D4AF37" opacity="0.9"/><circle cx="0" cy="-2" r="2" fill="#C0392B"/></g>
    <g transform={`translate(6,${height/2})`}><path d="M0,-30 Q-8,-15 0,0 Q-8,15 0,30" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><circle cx="-2" cy="0" r="4" fill="#D4AF37" opacity="0.9"/><circle cx="-2" cy="0" r="2" fill="#C0392B"/></g>
    <g transform={`translate(${width-6},${height/2}) scale(-1,1)`}><path d="M0,-30 Q-8,-15 0,0 Q-8,15 0,30" fill="none" stroke="#D4AF37" strokeWidth="1.5"/><circle cx="-2" cy="0" r="4" fill="#D4AF37" opacity="0.9"/><circle cx="-2" cy="0" r="2" fill="#C0392B"/></g>
    <text x="24" y="40" fontSize="14" fill="#C0392B" opacity="0.4">♥</text>
    <text x={width-38} y="40" fontSize="14" fill="#C0392B" opacity="0.4">♦</text>
    <text x="24" y={height-24} fontSize="14" fill="#8B1A1A" opacity="0.4">♣</text>
    <text x={width-38} y={height-24} fontSize="14" fill="#8B1A1A" opacity="0.4">♠</text>
  </svg>
);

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
  <div style={{ position:"absolute", inset:0, zIndex:1, pointerEvents:"none", overflow:"hidden", borderRadius:12 }}>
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
const DOMANDA_PREMESSA = "Quale premessa lasceresti cadere, e che cosa metteresti al suo posto?";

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
          {!c.indotta && <div style={{ marginTop:8, color:"#D4AF37", fontStyle:"italic" }}>{DOMANDA_PREMESSA}</div>}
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
  const contr = (lista, chi) => lista.forEach((c, i) => righe.push(`${i + 1}. ${c.titolo}${c.indotta ? " (indotta da una trappola)" : ""}\n   ${[...c.primo, ...c.secondo].filter(e => e.citazione).map(e => `${chi} ${e.battuta}: «${e.citazione}»`).join(" / ")}\n   ${c.spiegazione}${chi === "Tu, battuta" && !c.indotta ? `\n   ${DOMANDA_PREMESSA}` : ""}`));
  righe.push("", "LE CONTRADDIZIONI DELLA REGINA");
  if (!d.contraddizioni_regina.length) righe.push("Nessuna.");
  contr(d.contraddizioni_regina, "Regina, battuta");
  righe.push("", "LE CONTRADDIZIONI DEL SUDDITO");
  if (!d.contraddizioni_suddito.length) righe.push("Nessuna.");
  contr(d.contraddizioni_suddito, "Tu, battuta");
  return righe.join("\n");
};

export default function App() {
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
  const [congedato, setCongedato] = useState(false);
  const [smasch, setSmasch] = useState(null);             // null | "attesa" | dati | { errore }      // il suddito è uscito con «Esci»

  const frameRef = useRef(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const audioCtxRef = useRef(null);
  const sourceRef = useRef(null);
  const recognitionRef = useRef(null);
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
  const ff = "Georgia, 'Palatino Linotype', Palatino, serif";

  // Come in Socrate: il turno del suddito si chiude quando tocca «Parla» oppure dopo
  // un lungo silenzio, che lascia il tempo di pensare senza spedire la frase a metà
  const SILENZIO_FINE_TURNO = 15000;
  // Su Android l'ascolto continuo non è affidabile (dopo gli aggiornamenti di sistema può
  // non restituire nulla): lì si ascolta una frase alla volta e il microfono si riaccende
  // da solo dopo ogni frase, come nella versione che sul telefono ha sempre funzionato
  const IS_ANDROID = typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent);
  // Protezione dei costi: se per due minuti nessuno parla, il microfono si spegne da solo
  const MICROFONO_INATTIVO = 120000;
  // Lo sguardo, come in Socrate: un'occhiata all'inizio e poi una ogni tot risposte del suddito
  const RISPOSTE_PER_OCCHIATA = 3;

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    setMicSupported(!!SR);
  }, []);

  useEffect(() => { finishedRef.current = finished; }, [finished]);

  // Alla chiusura della pagina: microfono spento e timer azzerati
  useEffect(() => () => {
    micOnRef.current = false;
    clearTimeout(autoSendTimerRef.current);
    clearTimeout(resumeTimerRef.current);
    try { recognitionRef.current?.abort(); } catch(e) {}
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
    const src = sourceRef.current;
    sourceRef.current = null;
    if (src) { try { src.stop(); } catch(e) {} }
  };

  // Una richiesta che non arriva al server (rete che vacilla, server Render appena svegliato)
  // si riprova da sola fino a due volte; gli errori del server invece no, perché
  // una seconda chiamata costerebbe di nuovo.
  const fetchConRiprova = async (url, body) => {
    const attese = [1500, 4000];
    for (let tentativo = 0; ; tentativo++) {
      try {
        return await fetch(url, { method:"POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(body) });
      } catch (err) {
        if (!(err instanceof TypeError) || tentativo >= attese.length) throw err;
        await new Promise(r => setTimeout(r, attese[tentativo]));
      }
    }
  };

  // Scarica la voce con i tempi di ogni carattere: { buffer, fine } oppure null
  const fetchAudio = async (text) => {
    try {
      const res = await fetchConRiprova(`${BACKEND_URL}/api/voce`, { text });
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
    stopAudio();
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
  const MAX_SEGMENTO = 80;
  const iniziSegmenti = (text) => {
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
        while (t - inizio > MAX_SEGMENTO * 1.4) {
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
  const finishActiveReveal = () => {
    if (revealIntervalRef.current) {
      clearInterval(revealIntervalRef.current);
      revealIntervalRef.current = null;
    }
    if (revealTargetRef.current) {
      const { index, text } = revealTargetRef.current;
      setMessages(prev => {
        const copy = [...prev];
        if (copy[index]) copy[index] = { ...copy[index], displayContent: fraseInCorso(text, text.length) };
        return copy;
      });
      revealTargetRef.current = null;
    }
  };

  // Il testo scorre insieme alla voce: con i tempi di ElevenLabs parola per parola,
  // altrimenti in proporzione alla durata. Si mostra sempre fino alla fine della parola in corso.
  const revealText = (index, fullText, durationMs, fine = []) => {
    finishActiveReveal();
    if (!fullText) return;
    revealTargetRef.current = { index, text: fullText };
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
          if (copy[index]) copy[index] = { ...copy[index], displayContent: fraseInCorso(fullText, chars) };
          return copy;
        });
      }
      if (chars >= total || elapsed > durationMs + 1500) {
        clearInterval(revealIntervalRef.current);
        revealIntervalRef.current = null;
        revealTargetRef.current = null;
        if (chars < total) finishActiveReveal();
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
      res = await fetchConRiprova(`${BACKEND_URL}/api/chat`, { messages: msgs, ...(foto ? { foto } : {}), ...(finale ? { finale: true } : {}) });
    } catch(e) {
      throw new Error("la connessione con la corte si è interrotta");
    }
    if (!res.ok) throw new Error(`errore del server (${res.status})`);
    return await res.json();
  };

  // ── Microfono ───────────────────────────────────────────────────────────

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

  // Ferma il riconoscimento senza spegnere l'intenzione del suddito (pausa)
  const pauseRecognition = () => {
    clearMicTimers();
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) { try { rec.abort(); } catch(e) {} }
    setIsListening(false);
  };

  const turnMicOff = () => {
    micOnRef.current = false;
    setMicOn(false);
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    pauseRecognition();
  };

  const turnMicOn = () => {
    restartTimesRef.current = [];
    micOnRef.current = true;
    setMicOn(true);
  };

  const startRecognition = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || !micOnRef.current || busyRef.current || finishedRef.current) return;
    if (recognitionRef.current) return; // già in ascolto

    // Protezione: troppi riavvii in pochi secondi = qualcosa non va, si spegne
    const now = Date.now();
    restartTimesRef.current = [...restartTimesRef.current.filter(t => now - t < 5000), now];
    if (restartTimesRef.current.length > 8) {
      turnMicOff();
      setError("Il microfono si è fermato: riprova a toccarlo.");
      return;
    }

    const recognition = new SR();
    recognition.lang = "it-IT";
    // Sul computer resta acceso per tutto il turno; su Android una frase alla volta
    recognition.continuous = !IS_ANDROID;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    sessionTextRef.current = "";

    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return;
      // Si ricostruisce tutto il detto a ogni evento: Android in modo continuo
      // a volte ripete per intero i pezzi precedenti, e qui le ripetizioni si scartano
      const pezzi = [];
      for (let i = 0; i < event.results.length; i++) pezzi.push(event.results[i][0].transcript || "");
      const testo = ricomponi(pezzi);
      sessionTextRef.current = testo;
      setInput(senzaRipetizioni(unisci(committedRef.current, testo)));
      armIdleTimer();

      // Ogni parola sposta in avanti la fine del turno
      clearTimeout(autoSendTimerRef.current);
      autoSendTimerRef.current = setTimeout(() => {
        const text = unisci(committedRef.current, sessionTextRef.current);
        if (text) sendRef.current?.(text);
      }, SILENZIO_FINE_TURNO);
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        turnMicOff();
        setError("Per parlare alla Regina devi consentire l'uso del microfono. Puoi anche scrivere qui sotto.");
      } else if (event.error === "audio-capture") {
        turnMicOff();
        setError("Il microfono non è disponibile: forse lo sta usando un'altra app. Chiudila e tocca il microfono.");
      } else if (event.error === "network") {
        turnMicOff();
        setError("Il riconoscimento vocale non è raggiungibile: controlla la connessione, oppure scrivi qui sotto.");
      }
      // "no-speech" e "aborted": ci pensa onend a riprendere l'ascolto
    };

    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return; // sessione chiusa da noi
      recognitionRef.current = null;
      setIsListening(false);
      // Il browser si è spento da solo durante una pausa: il detto si conserva e si riprende
      // (unione per sovrapposizione: ciò che il telefono ripete dopo la riaccensione non si duplica)
      committedRef.current = unisci(committedRef.current, sessionTextRef.current);
      sessionTextRef.current = "";
      // Riaccensione rapida, per perdere meno parole possibile; se il telefono rifiuta, si riprova
      if (micOnRef.current && !busyRef.current && !finishedRef.current) {
        setTimeout(() => startRecognition(), IS_ANDROID ? 150 : 250);
      }
    };

    recognitionRef.current = recognition;
    setIsListening(true);
    if (!idleTimerRef.current) armIdleTimer();
    try { recognition.start(); }
    catch(e) {
      // Il riconoscimento precedente non si è ancora chiuso del tutto: si riprova tra poco
      recognitionRef.current = null; setIsListening(false);
      setTimeout(() => startRecognition(), 600);
    }
  };

  // Il suddito riprende la parola: ascolto da capo (o da ciò che è già nel riquadro)
  const resumeListening = (daQui = "") => {
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    busyRef.current = false;
    if (micOnRef.current && !finishedRef.current) {
      committedRef.current = daQui;
      sessionTextRef.current = "";
      armIdleTimer();
      startRecognition();
    }
  };

  // Tocco sul video della Regina mentre parla: la si interrompe e si passa all'ascolto
  const interrompiRegina = () => {
    if (!sourceRef.current) return;
    stopAudio();
    finishActiveReveal();
    resumeListening();
  };

  const toggleListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setMicSupported(false); return; }
    if (micOnRef.current) {
      if (recognitionRef.current || busyRef.current || loading) { turnMicOff(); return; }
      // acceso ma fermo (il telefono lo ha chiuso): il tocco lo riaccende e si continua la frase
      setError(null);
      restartTimesRef.current = [];
      resumeListening(input.trim());
      return;
    }

    unlockAudio();
    setError(null);
    turnMicOn();
    // Se la Regina sta ancora parlando, il suddito la interrompe
    if (sourceRef.current) { stopAudio(); finishActiveReveal(); }
    if (!loading) resumeListening(input.trim());
  };

  // Mentre la Regina risponde e parla il microfono è in pausa
  const beginBusy = () => {
    busyRef.current = true;
    clearTimeout(resumeTimerRef.current); resumeTimerRef.current = null;
    pauseRecognition();
  };

  // La Regina pronuncia la sua battuta; finita la voce, il suddito riprende la parola
  const speakReply = (index, reply, audio, dopo = null) => {
    const seguito = () => { if (dopo) dopo(); else resumeListening(); };
    if (audio && playBuffer(audio.buffer, () => { finishActiveReveal(); seguito(); })) {
      revealText(index, reply, audio.buffer.duration * 1000, audio.fine);
    } else {
      // Senza voce il dialogo continua: il testo scorre e poi si torna ad ascoltare
      const durationMs = Math.max(1500, reply.length * 45);
      revealText(index, reply, durationMs);
      resumeTimerRef.current = setTimeout(() => seguito(), durationMs + 300);
    }
  };

  // ── Udienza ─────────────────────────────────────────────────────────────
  const startAudience = async () => {
    const udienza = udienzaRef.current;
    const superata = () => udienza !== udienzaRef.current;
    setCongedato(false);
    unlockAudio();
    beginBusy();
    setError(null); setStarted(true); setLoading(true); setMessages([]); setFinished(false);
    // Come in Socrate: il microfono è acceso dall'inizio, e il permesso si chiede subito
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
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
      const foto = await scattaFoto();
      if (superata()) return;
      const data = await callBackend(initialHistory, foto);
      if (superata()) return;
      if (!data.reply) throw new Error("la Regina è rimasta senza parole");
      const audio = await fetchAudio(data.reply);
      if (superata()) return;
      setMessages([
        { role:"user", content:"Presentati e inizia l'udienza.", hidden:true },
        { role:"assistant", content:data.reply, displayContent:"" },
      ]);
      setLoading(false);
      speakReply(1, data.reply, audio);
    } catch(e) {
      if (superata()) return;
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
      if (!finale && risposteDaOcchiataRef.current >= RISPOSTE_PER_OCCHIATA) {
        risposteDaOcchiataRef.current = 0;
        foto = await scattaFoto();
        if (superata()) return;
      }
      const data = await callBackend(historyForBackend, foto, finale);
      if (superata()) return;
      if (!data.reply) throw new Error("la Regina è rimasta senza parole");
      const audio = await fetchAudio(data.reply);
      if (superata()) return;
      const assistantIndex = newMessages.length;
      setMessages([...newMessages, { role:"assistant", content:data.reply, displayContent:"" }]);
      if (data.isFinale) {
        finishedRef.current = true;
        setFinished(true);
        turnMicOff();
      }
      setLoading(false);
      // Dopo la sentenza il microfono resta spento: lo smascheramento lo avvia il suddito col pulsante
      speakReply(assistantIndex, data.reply, audio, data.isFinale ? () => {} : null);
    } catch(e) {
      if (superata()) return;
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
    if (loading || finishedRef.current) return;
    const ultima = unisci(committedRef.current, sessionTextRef.current) || input.trim();
    sendMessage(ultima, true);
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

  const saveDialog = () => {
    const visible = messages.filter(m => !m.hidden);
    if (!visible.length) return;
    const text = visible.map(m => m.role==="assistant" ? `REGINA DI CUORI:\n${m.content}` : `SUDDITO:\n${m.content}`).join("\n\n---\n\n");
    const extra = smasch && smasch.argomenti ? "\n\n" + smascheramentoInTesto(smasch) : "";
    const blob = new Blob([`UDIENZA REALE\n${"=".repeat(40)}\n\n${text}${extra}`], { type:"text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "udienza-regina-di-cuori.txt"; a.click();
    URL.revokeObjectURL(url);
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
    setMessages([]); setStarted(false); setError(null); setInput(""); setFinished(false); setLoading(false); setSmasch(null);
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

  return (
    <div style={{ height:"100vh", width:"100%", background:"radial-gradient(ellipse at center, #2a0000 0%, #0d0000 70%)", display:"flex", alignItems:"center", justifyContent:"center", padding:"clamp(10px,2vw,24px)", boxSizing:"border-box", fontFamily:ff }}>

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

      <div ref={frameRef} style={{ width:"100%", maxWidth:820, height:"clamp(500px,90vh,95vh)", position:"relative", display:"flex", flexDirection:"column", background:"linear-gradient(160deg,#1a0000 0%,#2a0000 50%,#1a0008 100%)", borderRadius:12, boxShadow:"0 0 60px rgba(192,57,43,0.2), 0 0 120px rgba(0,0,0,0.8)" }}>

        <CardSuitsBackground/>

        {dims.w > 0 && <VictorianFrame width={dims.w} height={dims.h}/>}

        <div style={{ position:"relative", zIndex:3, flex:1, display:"flex", flexDirection:"column", padding:"clamp(24px,4vw,40px) clamp(20px,4vw,36px) 0", minHeight:0 }}>

          <div style={{ textAlign:"center", marginBottom:"clamp(6px,1.5vw,10px)", flexShrink:0 }}>
            {!started && (
            <div style={{ display:"flex", justifyContent:"center", alignItems:"center", marginBottom:6, gap:12 }}>
              <div style={{ filter:"drop-shadow(0 0 8px #D4AF37)" }}><CrownIcon/></div>
            </div>
            )}
            <div style={{ fontSize:"clamp(20px,5vw,32px)", fontWeight:"bold", color:"#D4AF37", letterSpacing:3, textShadow:"0 0 20px rgba(212,175,55,0.5)", marginBottom:3 }}>La Regina di Cuori</div>
            {!started && (<>
            <div style={{ color:"#8B3333", fontSize:"clamp(10px,2.5vw,13px)", fontStyle:"italic", letterSpacing:1 }}>♥ &nbsp; Sovrana Assoluta del Regno delle Carte &nbsp; ♥</div>
            <div style={{ display:"flex", alignItems:"center", gap:10, margin:"6px 0" }}>
              <div style={{ flex:1, height:1, background:"linear-gradient(to right,transparent,#8B1A1A)" }}/>
              <span style={{ color:"#D4AF37", fontSize:14 }}>♦</span>
              <div style={{ flex:1, height:1, background:"linear-gradient(to left,transparent,#8B1A1A)" }}/>
            </div>
            </>)}
          </div>

          {error && <div style={{ marginBottom:8, background:"rgba(180,0,0,0.3)", border:"1px solid #C0392B", borderRadius:6, padding:"8px 14px", color:"#ff9999", fontSize:13, fontStyle:"italic", flexShrink:0 }}>⚠ {error}</div>}

          {started && !(smasch && smasch.argomenti) && (
            <div style={{ display:"flex", justifyContent:"center", marginBottom:8, flexShrink:0 }}>
              <video ref={avviaVideo} poster="/regina-attesa.jpg" autoPlay loop muted playsInline preload="auto" onClick={interrompiRegina} title="Tocca Sua Maestà per interromperla" style={{ width:"clamp(100px, min(24vw, 24vh), 210px)", borderRadius:8, border:"2px solid #8B1A1A", boxShadow:"0 0 18px rgba(192,57,43,0.5)", cursor:"pointer" }}>
                <source src="/regina.mp4" type="video/mp4"/>
              </video>
            </div>
          )}

          <div style={{ borderTop:"1px solid #3d0000", borderBottom:"1px solid #3d0000", marginBottom:8, flexShrink:0, padding:"clamp(6px,1.5vw,10px) 0", position:"relative" }}>
            <span className="fire-title" style={{ fontSize:"clamp(20px,4.5vw,40px)" }}>
              Udienza Reale
            </span>
            {started && (
              <div style={{ display:"flex", justifyContent:"center", flexWrap:"wrap", gap:8, marginTop:8 }}>
                <button onClick={saveDialog} title="Salva il dialogo" style={{ background:"transparent", border:"1px solid #5a3a1a", borderRadius:3, color:"#D4AF37", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>💾 Salva</button>
                <button onClick={resetDialog} title="Nuova udienza" style={{ background:"transparent", border:"1px solid #8B1A1A", borderRadius:3, color:"#b05050", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>↺ Nuova</button>
                {!finished && (
                  <button onClick={concludi} disabled={loading || userCount === 0} title="Concludi l'udienza: sentenza e smascheramento" style={{ background:"transparent", border:"1px solid #D4AF37", borderRadius:3, color:"#D4AF37", fontSize:12, padding:"4px 10px", cursor: loading || userCount === 0 ? "not-allowed" : "pointer", opacity: loading || userCount === 0 ? 0.45 : 1, fontFamily:ff }}>⚖ Concludi</button>
                )}
                <button onClick={esci} title="Esci: spegne microfono e voce" style={{ background:"transparent", border:"1px solid #8B1A1A", borderRadius:3, color:"#b05050", fontSize:12, padding:"4px 10px", cursor:"pointer", fontFamily:ff }}>✕ Esci</button>
              </div>
            )}
          </div>

          <div style={{ flex:1, overflowY: started && !finished ? "hidden" : "auto", display:"flex", flexDirection:"column", gap:14, WebkitOverflowScrolling:"touch", paddingBottom:24 }}>

            {!started && !loading && (
              <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:"clamp(12px,2.5vw,20px)", padding:"clamp(4px,1vw,12px) 0" }}>
                {/* Immagine animata e non video: le immagini partono sempre da sole,
                    mentre alcuni telefoni bloccano i video finché non si tocca lo schermo */}
                <img src="/regina.webp" alt="La Regina di Cuori" style={{ width:"clamp(260px,55vw,520px)", borderRadius:14, border:"2px solid #8B1A1A", boxShadow:"0 0 50px rgba(192,57,43,0.6), 0 0 100px rgba(100,0,0,0.4)" }} />
                {congedato && (
                  <div style={{ color:"#D4AF37", fontStyle:"italic", fontSize:"clamp(13px,3vw,15px)", textAlign:"center", lineHeight:1.7 }}>
                    Sua Maestà vi ha congedato. Microfono e voce sono spenti:<br/>potete chiudere questa scheda.
                  </div>
                )}
                <div style={{ color:"#6b3333", fontStyle:"italic", fontSize:"clamp(13px,3vw,16px)", textAlign:"center", lineHeight:1.9 }}>
                  La Regina di Cuori ti attende in udienza.<br/>
                  <span style={{ color:"#8B3333" }}>Osa presentarti alla sua corte...</span>
                </div>
                <button onClick={startAudience} style={{ background:"linear-gradient(135deg,#8B1A1A,#C0392B 50%,#8B1A1A)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(14px,3.5vw,18px)", fontWeight:"bold", letterSpacing:2, padding:"clamp(12px,3vw,18px) clamp(28px,7vw,52px)", borderRadius:4, cursor:"pointer", fontFamily:ff, boxShadow:"0 0 20px rgba(212,175,55,0.2)" }}>
                  Chiedi Udienza
                </button>
                <div style={{ color:"#3d1a1a", fontSize:"clamp(9px,1.8vw,11px)", fontStyle:"italic", textAlign:"center" }}>
                  Attenzione: potreste non avere la testa al termine dell'udienza.
                </div>
              </div>
            )}

            {started && smasch && smasch !== "attesa" && smasch.argomenti && <Smascheramento dati={smasch}/>}

            {started && !(smasch && smasch !== "attesa" && smasch.argomenti) && (
              <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"flex-start", gap:10, padding:"clamp(14px,4vh,40px) 0 48px", textAlign:"center" }}>
                {loading ? (<>
                  {lastUser && (
                    <div style={{ maxWidth:"85%", color:"#8a6060", fontStyle:"italic", fontSize:"clamp(13px,3vw,15px)", lineHeight:1.6, display:"-webkit-box", WebkitLineClamp:3, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
                      «{lastUser.content}»
                    </div>
                  )}
                  <div style={{ color:"#D4AF37", fontSize:28, letterSpacing:6 }}>{dots}</div>
                </>) : lastQueen && (
                  <div style={{ maxWidth:"80%", padding:"0 8px", color:"#f5e6d3", fontSize:"clamp(17px,3.8vw,24px)", lineHeight:1.5, maxHeight:"4.6em", overflow:"hidden", textShadow:"0 0 12px rgba(192,57,43,0.45), 0 2px 4px rgba(0,0,0,0.8)" }}>
                    {lastQueen.displayContent ?? lastQueen.content}
                  </div>
                )}
              </div>
            )}

            {finished && smasch === "attesa" && (
              <div style={{ textAlign:"center", padding:"16px", color:"#D4AF37", fontStyle:"italic", fontSize:"clamp(13px,3vw,15px)" }}>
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
                ♥ L'udienza è terminata ♥<br/>Tocca «🔍 Smascheramento» per scoprire i trucchi della Regina e le contraddizioni di entrambi.
              </div>
            )}

            <div ref={bottomRef}/>
          </div>
        </div>

        {started && !finished && (
          <div style={{ position:"relative", zIndex:3, borderTop:"1px solid #3d0000", padding:"clamp(10px,2vw,14px) clamp(20px,4vw,36px)", background:"rgba(8,0,0,0.9)", display:"flex", flexDirection:"column", gap:8, borderRadius:"0 0 12px 12px", flexShrink:0 }}>
            <textarea ref={inputRef} value={input} onChange={e => { setInput(e.target.value); if (micOnRef.current) { committedRef.current = e.target.value; sessionTextRef.current = ""; } }} onKeyDown={handleKey} disabled={loading} placeholder={isListening ? "Ti ascolto… quando hai finito tocca «Parla»" : (micOn ? (loading || sourceRef.current ? "Sua Maestà parla… toccala per interromperla" : "Tocca il microfono per continuare a parlare") : "Osa parlare alla Regina…")} rows={3}
              style={{ width:"100%", background:"rgba(25,0,0,0.85)", border: micOn ? "1px solid #D4AF37" : "1px solid #8B1A1A", borderRadius:4, color:"#f5e6d3", fontSize:"clamp(14px,3.5vw,16px)", padding:"clamp(10px,2vw,12px) 14px", fontFamily:ff, fontStyle:"italic", resize:"none", outline:"none", boxSizing:"border-box" }}
              onFocus={e => e.target.style.borderColor="#D4AF37"}
              onBlur={e => e.target.style.borderColor="#8B1A1A"}
            />
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              {micSupported && (
                <button onClick={toggleListening}
                  title={!micOn ? "Parla al microfono" : (isListening ? "Ti ascolto: tocca per spegnere" : "La Regina sta parlando: tocca per spegnere")}
                  style={{ background: micOn ? "linear-gradient(135deg,#C0392B,#8B1A1A)" : "rgba(80,20,20,0.5)", border:"1px solid #D4AF37", borderRadius:4, color:"#D4AF37", fontSize:"clamp(15px,3.5vw,18px)", padding:"clamp(8px,1.8vw,10px) clamp(12px,2.5vw,16px)", cursor:"pointer", fontFamily:ff, boxShadow: micOn ? "0 0 14px rgba(192,57,43,0.7)" : "none", animation: isListening ? "pulseMic 1.2s ease-in-out infinite" : "none", opacity: micOn && !isListening ? 0.75 : 1 }}>
                  {micOn ? "⏺" : "🎙"}
                </button>
              )}
              <button onClick={() => sendMessage()} disabled={loading||!input.trim()}
                style={{ background:loading||!input.trim()?"rgba(80,20,20,0.5)":"linear-gradient(135deg,#8B1A1A,#C0392B)", border:"1px solid #D4AF37", borderRadius:4, color:loading||!input.trim()?"#6b3333":"#D4AF37", fontSize:"clamp(13px,3vw,15px)", fontWeight:"bold", padding:"clamp(8px,1.8vw,10px) clamp(14px,3vw,22px)", cursor:loading||!input.trim()?"not-allowed":"pointer", fontFamily:ff, whiteSpace:"nowrap" }}>
                Parla
              </button>
            </div>
          </div>
        )}


        {started && finished && (
          <div style={{ position:"relative", zIndex:3, borderTop:"1px solid #3d0000", padding:"clamp(10px,2vw,14px) clamp(20px,4vw,36px)", background:"rgba(8,0,0,0.9)", display:"flex", justifyContent:"center", flexWrap:"wrap", gap:10, borderRadius:"0 0 12px 12px", flexShrink:0 }}>
            {(!smasch || smasch.errore) && (
              <button onClick={() => chiediSmascheramento()} style={{ background:"linear-gradient(135deg,#3a0a0a,#6b1a1a 50%,#3a0a0a)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(13px,3vw,16px)", fontWeight:"bold", letterSpacing:1, padding:"clamp(10px,2vw,14px) clamp(16px,4vw,30px)", borderRadius:4, cursor:"pointer", fontFamily:ff }}>
                🔍 Smascheramento
              </button>
            )}
            <button onClick={resetDialog} style={{ background:"linear-gradient(135deg,#8B1A1A,#C0392B 50%,#8B1A1A)", border:"2px solid #D4AF37", color:"#D4AF37", fontSize:"clamp(13px,3vw,16px)", fontWeight:"bold", letterSpacing:2, padding:"clamp(10px,2vw,14px) clamp(16px,4vw,30px)", borderRadius:4, cursor:"pointer", fontFamily:ff }}>
              Nuova Udienza
            </button>
          </div>
        )}
      </div>
    </div>
  );
}