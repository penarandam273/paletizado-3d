// Ventana pequeña arriba: trabajar con el agente (y sus especialistas) desde cualquier pestaña.
// Se puede minimizar a una pastilla y abrir el chat completo. Funciona sin internet igual que el agente.
import { ESPECIALISTAS, especialista } from './agente-especialistas.js';
import { htmlMensaje } from './agente-conversa.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CLAVE = 'paletizado3d:miniAgente';
const leerPref = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch { return {}; } };
const guardarPref = (p) => { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* sin almacenamiento */ } };

/**
 * opciones: { contenedor, estado, preguntar(texto), irA(tab), pestana(): string, alCambiarEspecialista(id) }
 * Devuelve { pintar() } para repintar cuando cambie el chat.
 */
export function montarMiniAgente({ contenedor, estado, preguntar, irA, pestana = () => '', alCambiarEspecialista = () => {} }) {
  if (!contenedor) return { pintar() {} };
  let pref = { abierto: true, ...leerPref() };

  function ultimo() {
    const chat = estado.chat || [];
    for (let i = chat.length - 1; i >= 0; i--) if (chat[i].de === 'agente') return { m: chat[i], i, pregunta: [...chat.slice(0, i)].reverse().find((x) => x.de === 'yo') };
    return null;
  }

  function pintar() {
    const enAgente = pestana() === 'agente';
    contenedor.hidden = enAgente;
    if (enAgente) return;
    const esp = especialista(estado.especialista);
    if (!pref.abierto) {
      contenedor.className = 'mini-agente cerrado';
      contenedor.innerHTML = `<button type="button" class="mini-pastilla" id="miniAbrir" aria-label="Abrir la ventana del agente">${esc(esp.icono)} ${esc(esp.corto)} · toca para trabajar</button>`;
      contenedor.querySelector('#miniAbrir').addEventListener('click', () => { pref.abierto = true; guardarPref(pref); pintar(); });
      return;
    }
    const u = ultimo();
    contenedor.className = 'mini-agente';
    contenedor.innerHTML = `
      <div class="mini-cab">
        <label class="mini-esp"><span class="vh">Especialista</span>
          <select id="miniEsp" aria-label="Especialista">${ESPECIALISTAS.map((e) => `<option value="${esc(e.id)}" ${e.id === esp.id ? 'selected' : ''}>${esc(e.icono)} ${esc(e.corto)}</option>`).join('')}</select></label>
        <button type="button" class="mini-btn" id="miniCompleto" title="Abrir el chat completo">⤢</button>
        <button type="button" class="mini-btn" id="miniCerrar" title="Minimizar">▴</button>
      </div>
      <form class="mini-form" id="miniForm"><input id="miniTexto" autocomplete="off" placeholder="Pregúntale a ${esc(esp.corto)}…" aria-label="Pregunta para el agente"><button class="boton" type="submit">➤</button></form>
      <div class="mini-resp" id="miniResp">${u ? `${u.pregunta ? `<p class="mini-yo">Tú: ${esc((u.pregunta.texto || []).join(' ').slice(0, 120))}</p>` : ''}${htmlMensaje(u.m, u.i)}` : `<p class="nota">${esc(esp.desc)}</p>`}</div>
      <div class="mini-sug">${esp.sugerencias.slice(0, 4).map((q) => `<button type="button" class="boton sec mini" data-miniq="${esc(q)}">${esc(q)}</button>`).join('')}</div>`;
    const $ = (s) => contenedor.querySelector(s);
    $('#miniEsp').addEventListener('change', (e) => { estado.especialista = e.target.value; alCambiarEspecialista(e.target.value); pintar(); });
    $('#miniCerrar').addEventListener('click', () => { pref.abierto = false; guardarPref(pref); pintar(); });
    $('#miniCompleto').addEventListener('click', () => irA('agente'));
    $('#miniForm').addEventListener('submit', (e) => { e.preventDefault(); const t = $('#miniTexto').value.trim(); if (t) { $('#miniTexto').value = ''; preguntar(t); } });
    contenedor.querySelectorAll('[data-miniq]').forEach((b) => b.addEventListener('click', () => preguntar(b.dataset.miniq)));
    // Botones dentro de la respuesta: opciones → se responden aquí; lo demás abre el chat completo
    $('#miniResp').addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.opc) { preguntar(b.dataset.opc); return; }
      if (b.dataset.irTab) { irA(b.dataset.irTab); return; }
      if (b.dataset.calif) return; // la calificación se hace en el chat completo
      irA('agente');
    });
    $("#miniResp").scrollTop = 0;
  }

  pintar();
  return { pintar };
}
