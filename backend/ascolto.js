// L'ascolto dei termini filosofici: due difese contro le parole storpiate.
// 1. TERMINI: parole suggerite a ElevenLabs Scribe prima che trascriva (supplemento del 20%
//    sulla trascrizione). Mai più di 100: oltre, ogni turno si paga come almeno 20 secondi.
//    Al massimo 5 parole e 50 caratteri per voce.
// 2. correggiTermini: storpiature già incontrate e che non sono parole italiane, corrette nel
//    testo. Se una storpiatura è una parola vera («labirinto», «Abisko») qui non si tocca:
//    il suddito potrebbe averla detta davvero.

const TERMINI = [
  // Heidegger e la fenomenologia
  "Heidegger", "heideggeriano", "Abgrund", "Grund", "Dasein", "Ereignis", "Lichtung", "Gestell",
  "Sorge", "Geworfenheit", "Husserl", "epoché", "noema", "noesi", "Lebenswelt", "Merleau-Ponty",
  // tedeschi
  "Kant", "noumeno", "Hegel", "Aufhebung", "Schelling", "Hölderlin", "Schopenhauer", "Nietzsche",
  "Übermensch", "Zarathustra", "Wittgenstein", "Plessner", "Simmel", "Luhmann", "Gadamer",
  // greci e latini
  "aletheia", "logos", "physis", "arché", "apeiron", "elenchos", "maieutica", "aporia", "phronesis",
  "mètis", "daimonion", "ousia", "Parmenide", "Eraclito", "Gorgia", "Protagora", "Menone",
  "conatus", "clinamen", "Boezio", "Qohelet",
  // moderni e contemporanei
  "Kierkegaard", "Pascal", "Spinoza", "Leibniz", "Sartre", "Lévinas", "Derrida", "Deleuze",
  "différance", "Foucault", "Peirce", "Łukasiewicz", "Gödel", "Nagel", "Pirandello",
];

const CORREZIONI = [
  [/ab[\s-]?(?:gl[uo]t|gl[uo]n[dt]|gr[uo]n[dtz]*|gr[uo]nzt)/, "Abgrund"],
  [/(?:h?aid|eid|haid)[ei]g+er/, "Heidegger"],
  [/(?:h?aid|eid|haid)[ei]g+erian([oaie])/, "heideggerian$1"],
  [/da[\s-]?(?:zain|sain|zein)/, "Dasein"],
  [/er[ae]i[gk]nis+/, "Ereignis"],
  [/auf[\s-]?(?:ebung|hebun|ebun)/, "Aufhebung"],
  [/ni(?:tz|z|tsc|tzc|t[cs])he/, "Nietzsche"],
  [/(?:kirke|chirche|kierke)(?:gard|gor|gaard)/, "Kierkegaard"],
].map(([re, giusto]) => [new RegExp(`(?<![\\p{L}\\p{N}])${re.source}(?![\\p{L}\\p{N}])`, "giu"), giusto]);

function correggiTermini(testo) {
  // vocali trascinate nel parlato: «qualcosaaa», «èèè»
  let t = String(testo || "").replace(/([aeiouàèéìòù])\1{2,}/g, "$1");
  for (const [re, giusto] of CORREZIONI) t = t.replace(re, giusto);
  return t;
}

module.exports = { TERMINI, correggiTermini };
