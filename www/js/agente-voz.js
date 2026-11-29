// Voz del agente: hablar (leer respuestas) y escuchar (dictado).
// En la APK usa el complemento nativo «Voz» (voz de Android y dictado de Google);
// en el navegador usa la voz y el dictado del propio navegador. Si nada está disponible, los botones no aparecen.
import { guardar, leer } from './datos/almacen.js';

const cap = window.Capacitor;
const esApk = !!(cap?.isNativePlatform?.() && cap.registerPlugin);
const nativo = esApk ? cap.registerPlugin('Voz') : null;
const Reconocedor = window.SpeechRecognition || window.webkitSpeechRecognition || null;

let nativoOk = null; // se averigua una vez (si la APK es vieja, no trae el complemento)
async function hayNativo() {
  if (!nativo) return false;
  if (nativoOk !== null) return nativoOk;
  try { const r = await nativo.disponible(); nativoOk = !!(r && (r.voz || r.dictado)); }
  catch { nativoOk = false; }
  return nativoOk;
}

export const voz = {
  leerRespuestas: leer('vozLeer', false),
  manosLibres: leer('vozManos', false),
  hablando: false,
  escuchando: false,

  // { hablar, escuchar } según lo que tenga este equipo
  async disponible() {
    if (await hayNativo()) { try { const r = await nativo.disponible(); return { hablar: !!r.voz, escuchar: !!r.dictado }; } catch { /* sigue */ } }
    return { hablar: !!window.speechSynthesis, escuchar: !!Reconocedor };
  },

  ponerLeer(v) { this.leerRespuestas = !!v; guardar('vozLeer', this.leerRespuestas); if (!v) this.callar(); },
  ponerManos(v) { this.manosLibres = !!v; guardar('vozManos', this.manosLibres); if (v) this.ponerLeer(true); },

  // Habla y termina cuando acaba de leer (así el modo manos libres sabe cuándo volver a escuchar).
  async hablar(texto) {
    const t = limpiarParaVoz(texto);
    if (!t) return;
    this.hablando = true;
    try {
      if (await hayNativo()) { await nativo.hablar({ texto: t }); return; }
      if (!window.speechSynthesis) return;
      await new Promise((resolver) => {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(t);
        u.lang = 'es-CO';
        const v = speechSynthesis.getVoices().find((x) => /^es[-_](CO|US|MX|419)/i.test(x.lang)) || speechSynthesis.getVoices().find((x) => /^es/i.test(x.lang));
        if (v) u.voice = v;
        u.rate = 1.02;
        u.onend = resolver; u.onerror = resolver;
        speechSynthesis.speak(u);
        setTimeout(resolver, Math.min(60000, 1500 + t.length * 90)); // por si el navegador no avisa el final
      });
    } catch { /* sin voz: no pasa nada */ } finally { this.hablando = false; }
  },

  callar() {
    this.hablando = false;
    try { nativo?.callar(); } catch { /* nada */ }
    try { window.speechSynthesis?.cancel(); } catch { /* nada */ }
  },

  // Devuelve el texto dictado ('' si no se entendió o se canceló).
  async escuchar() {
    this.callar();
    this.escuchando = true;
    try {
      if (await hayNativo()) { const r = await nativo.escuchar({ idioma: 'es-CO' }); return String(r?.texto || '').trim(); }
      if (!Reconocedor) return '';
      return await new Promise((resolver) => {
        const rec = new Reconocedor();
        rec.lang = 'es-CO'; rec.interimResults = false; rec.maxAlternatives = 1;
        let texto = '';
        rec.onresult = (e) => { texto = e.results?.[0]?.[0]?.transcript || ''; };
        rec.onerror = () => resolver('');
        rec.onend = () => resolver(texto.trim());
        rec.start();
        setTimeout(() => { try { rec.stop(); } catch { /* nada */ } }, 15000);
      });
    } catch { return ''; } finally { this.escuchando = false; }
  },
};

// Quita viñetas, emojis y flechas para que se oiga natural.
export function limpiarParaVoz(texto) {
  const t = Array.isArray(texto) ? texto.join('. ') : String(texto || '');
  return t.replace(/[•·]/g, ', ').replace(/→/g, ' a ').replace(/×/g, ' por ').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ').replace(/\s+([.,;:])/g, '$1').trim().slice(0, 1500);
}
