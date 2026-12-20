// L'archivio delle udienze: sta solo su questo dispositivo, nella memoria del navigatore.
const CHIAVE_ARCHIVIO = "regina-udienze";

// null = archivio illeggibile: in quel caso non si scrive, per non cancellarlo
const leggi = () => {
  try {
    const l = JSON.parse(localStorage.getItem(CHIAVE_ARCHIVIO) || "[]");
    return Array.isArray(l) ? l : null;
  } catch { return null; }
};
const scrivi = (lista) => {
  try { localStorage.setItem(CHIAVE_ARCHIVIO, JSON.stringify(lista)); return true; }
  catch { return false; }
};

// Dalla più recente alla più vecchia
export const leggiUdienze = () => (leggi() || []).sort((a, b) => b.id - a.id);

// Inserisce o aggiorna; restituisce false se il dispositivo non ha potuto salvare
export const conservaUdienza = (udienza) => {
  const lista = leggi();
  return !!lista && scrivi([...lista.filter(u => u.id !== udienza.id), udienza]);
};

export const eliminaUdienza = (id) => {
  const lista = leggi();
  return !!lista && scrivi(lista.filter(u => u.id !== id));
};

export const dataUdienza = (id) =>
  new Date(id).toLocaleString("it-IT", { day:"numeric", month:"long", year:"numeric", hour:"2-digit", minute:"2-digit" });

export const nomeFile = (id) => {
  const d = new Date(id), z = (n) => String(n).padStart(2, "0");
  return `udienza-regina-${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.txt`;
};
