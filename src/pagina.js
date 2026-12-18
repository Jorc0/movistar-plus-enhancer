// Corre en el mundo de la página para llegar al reproductor de Movistar (Shaka Player en window.shakaPlayer
// y su capa yomvi.player). Los ajustes llegan del puente (src/puente.js) como texto JSON en eventos.
(function () {
  'use strict';
  if (window.__mpe) return;
  window.__mpe = true;

  const L = window.MPE_logica;
  const NOMBRES = {
    es: 'Español', qaa: 'Versión original', ads: 'Audiodescripción', ca: 'Català',
    eu: 'Euskara', gl: 'Galego', en: 'English', sc: 'Español para sordos',
  };
  const nombre = c => NOMBRES[c] || c;

  let ajustes = null; // llega del puente; hasta entonces no se hace nada
  let prefs = {};

  let sp = null;
  let video = null;
  let clave = null;
  let tramos = [];
  let saltados = new Set();
  let creditosHecho = false;
  let cuenta = null; // cuenta atrás hacia el siguiente capítulo
  let grabar = false; // guardar cambios de volumen, audio y subtítulos
  let temporizadores = [];
  let topeOriginal = null;
  let vueltas = 0;

  document.addEventListener('mpe:estado', e => {
    let d;
    try { d = JSON.parse(e.detail); } catch { return; }
    ajustes = d.ajustes;
    prefs = d.prefs || {};
    aplicarCalidad();
    if (!ajustes.siguienteEnCreditos) cancelarCuenta();
  });
  document.dispatchEvent(new CustomEvent('mpe:pedir'));

  function guardar(cambio) {
    if (!grabar || !ajustes || !ajustes.recordar) return;
    const nuevo = {};
    for (const [k, v] of Object.entries(cambio)) {
      if (JSON.stringify(prefs[k]) !== JSON.stringify(v)) nuevo[k] = v;
    }
    if (!Object.keys(nuevo).length) return;
    Object.assign(prefs, nuevo);
    document.dispatchEvent(new CustomEvent('mpe:guardar', { detail: JSON.stringify(nuevo) }));
  }

  function datos() {
    try { return (window.yomvi && window.yomvi.player && window.yomvi.player.getData()) || null; } catch { return null; }
  }

  function claveActual() {
    const d = datos();
    if (d && d.id != null) return 'id:' + d.id;
    try { return sp.getAssetUri() || null; } catch { return null; }
  }

  function varianteActiva() {
    return sp.getVariantTracks().find(t => t.active) || null;
  }

  // --- Vigilancia: el reproductor y el <video> se crean de nuevo en cada capítulo o canal ---

  setInterval(vigilar, 500);

  function vigilar() {
    const nuevoSp = window.shakaPlayer || null;
    const nuevoVideo = document.querySelector('video#player-multidrm') || document.querySelector('video');
    if (nuevoSp !== sp) engancharReproductor(nuevoSp);
    if (nuevoVideo !== video) engancharVideo(nuevoVideo);
    if (!sp || !video || !ajustes) return;
    const k = claveActual();
    if (k && k !== clave && sp.getVariantTracks().length) nuevoCapitulo(k);
    // La web podría volver a poner su tope; se mira cada 2 s.
    if (++vueltas % 4 === 0) aplicarCalidad();
  }

  function engancharReproductor(nuevo) {
    if (sp) {
      for (const ev of ['texttrackvisibility', 'textchanged', 'variantchanged']) sp.removeEventListener(ev, alCambiarPistas);
    }
    sp = nuevo;
    clave = null;
    if (!sp) return;
    for (const ev of ['texttrackvisibility', 'textchanged', 'variantchanged']) sp.addEventListener(ev, alCambiarPistas);
    aplicarCalidad();
  }

  function engancharVideo(nuevo) {
    if (video) {
      video.removeEventListener('timeupdate', comprobarTramos);
      video.removeEventListener('volumechange', alCambiarVolumen);
    }
    video = nuevo;
    if (!video) { cancelarCuenta(); return; }
    video.addEventListener('timeupdate', comprobarTramos);
    video.addEventListener('volumechange', alCambiarVolumen);
  }

  function nuevoCapitulo(k) {
    clave = k;
    const d = datos();
    tramos = L.normalizarTramos(d && (d.streamTracks || d.streamEvents));
    saltados = new Set();
    creditosHecho = false;
    cancelarCuenta();
    grabar = false;
    temporizadores.forEach(clearTimeout);
    temporizadores = [];
    if (ajustes.recordar) {
      aplicarPrefs();
      // La web pone sus propios valores al cargar; se vuelven a poner los guardados por si los pisa.
      temporizadores.push(setTimeout(aplicarPrefs, 2000));
    }
    temporizadores.push(setTimeout(() => { grabar = true; }, 3000));
  }

  // --- Calidad: la web limita el ABR a 2,5 Mbps (576p) aunque haya 1080p ---

  function aplicarCalidad() {
    if (!sp || !ajustes) return;
    let tope;
    try { tope = sp.getConfiguration().abr.restrictions.maxBandwidth; } catch { return; }
    if (ajustes.calidadMax) {
      if (Number.isFinite(tope)) {
        topeOriginal = tope;
        sp.configure({ abr: { restrictions: { maxBandwidth: Infinity } } });
      }
    } else if (topeOriginal !== null && !Number.isFinite(tope)) {
      sp.configure({ abr: { restrictions: { maxBandwidth: topeOriginal } } });
    }
  }

  // --- Tramos: saltar intro y pasar al siguiente capítulo en los créditos ---

  function comprobarTramos() {
    if (!ajustes || !sp || !tramos.length || sp.isLive()) return;
    const t = video.currentTime;
    if (cuenta && !L.enCreditos(tramos, t)) cancelarCuenta();
    if (ajustes.saltarIntro) {
      const tr = L.tramoASaltar(tramos, t, saltados);
      if (tr) {
        saltados.add(L.claveTramo(tr));
        video.currentTime = tr.fin;
        avisar('Intro saltada · ' + Math.round(tr.fin - tr.ini) + ' s');
        return;
      }
    }
    if (ajustes.siguienteEnCreditos && !creditosHecho && L.enCreditos(tramos, t) && haySiguiente()) {
      creditosHecho = true;
      empezarCuenta();
    }
  }

  function botonSiguiente() {
    return document.querySelector('#pyr-nextchapter-button');
  }

  function haySiguiente() {
    const d = datos();
    const n = d && d.data_next;
    return !!(n && typeof n === 'object' && Object.keys(n).length && botonSiguiente());
  }

  function empezarCuenta() {
    let quedan = 5;
    const caja = document.createElement('div');
    caja.id = 'mpe-siguiente';
    const texto = document.createElement('span');
    const cancelar = document.createElement('button');
    cancelar.textContent = 'Cancelar';
    cancelar.addEventListener('click', e => { e.stopPropagation(); cancelarCuenta(); });
    caja.append(texto, cancelar);
    (document.fullscreenElement || document.body).appendChild(caja);
    const pintar = () => { texto.textContent = 'Siguiente capítulo en ' + quedan + ' s'; };
    pintar();
    const id = setInterval(() => {
      if (--quedan > 0) { pintar(); return; }
      cancelarCuenta();
      const b = botonSiguiente();
      if (b) b.click();
    }, 1000);
    cuenta = { id, caja };
  }

  function cancelarCuenta() {
    if (!cuenta) return;
    clearInterval(cuenta.id);
    cuenta.caja.remove();
    cuenta = null;
  }

  // --- Recordar volumen, audio y subtítulos ---

  function alCambiarVolumen() {
    guardar({ volumen: video.volume, silencio: video.muted });
  }

  function alCambiarPistas() {
    if (!sp) return;
    const sub = sp.getTextTracks().find(t => t.active);
    const v = varianteActiva();
    const cambio = { subtitulos: sp.isTextTrackVisible() && sub ? sub.language : '' };
    if (v) cambio.audio = { language: v.language, role: (v.audioRoles || [])[0] || '' };
    guardar(cambio);
  }

  function aplicarPrefs() {
    if (!sp || !video) return;
    if (typeof prefs.volumen === 'number') video.volume = prefs.volumen;
    if (typeof prefs.silencio === 'boolean') video.muted = prefs.silencio;
    if (prefs.audio) {
      const lista = sp.getAudioLanguagesAndRoles();
      const a = lista.find(x => x.language === prefs.audio.language && (x.role || '') === prefs.audio.role)
        || lista.find(x => x.language === prefs.audio.language);
      const v = varianteActiva();
      if (a && v && (v.language !== a.language || ((v.audioRoles || [])[0] || '') !== (a.role || ''))) {
        sp.selectAudioLanguage(a.language, a.role || undefined);
      }
    }
    if (typeof prefs.subtitulos === 'string') {
      if (!prefs.subtitulos) sp.setTextTrackVisibility(false);
      else {
        const pista = sp.getTextTracks().find(t => t.language === prefs.subtitulos);
        if (pista) {
          sp.selectTextTrack(pista);
          sp.setTextTrackVisibility(true);
        }
      }
    }
  }

  // --- Atajos de teclado ---

  window.addEventListener('keydown', alPulsar, true);

  function alPulsar(e) {
    if (cuenta && e.key === 'Escape') { cancelarCuenta(); e.preventDefault(); e.stopPropagation(); return; }
    if (!ajustes || !ajustes.atajos || !sp || !video || !video.isConnected) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    switch (e.key.length === 1 ? e.key.toLowerCase() : e.key) {
      case ' ': pausar(); break;
      case 'ArrowLeft': mover(-10); break;
      case 'ArrowRight': mover(10); break;
      case 'f': pantallaCompleta(); break;
      case 'm': video.muted = !video.muted; avisar(video.muted ? 'Silencio' : 'Sonido'); break;
      case 's': cambiarSubtitulos(); break;
      case 'a': cambiarAudio(); break;
      default: return;
    }
    e.preventDefault();
    e.stopPropagation();
  }

  function pausar() {
    const b = document.querySelector('#pyr-btn-video-play-pause');
    if (b) b.click();
    else if (video.paused) video.play();
    else video.pause();
    setTimeout(() => avisar(video.paused ? 'Pausa' : 'Reproduciendo'), 50);
  }

  function mover(s) {
    const r = sp.seekRange();
    video.currentTime = Math.min(Math.max(video.currentTime + s, r.start), r.end - 1);
    avisar((s > 0 ? '+' : '−') + Math.abs(s) + ' s');
  }

  function pantallaCompleta() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }

  function cambiarSubtitulos() {
    const pistas = sp.getTextTracks();
    if (!pistas.length) { avisar('No hay subtítulos'); return; }
    const activa = sp.isTextTrackVisible() ? pistas.findIndex(t => t.active) : -1;
    const i = L.siguienteEnCiclo(pistas.length, activa, true);
    if (i < 0) {
      sp.setTextTrackVisibility(false);
      avisar('Subtítulos: no');
      return;
    }
    sp.selectTextTrack(pistas[i]);
    sp.setTextTrackVisibility(true);
    avisar('Subtítulos: ' + nombre(pistas[i].language));
  }

  function cambiarAudio() {
    const lista = sp.getAudioLanguagesAndRoles();
    if (lista.length < 2) { avisar('Solo hay un audio'); return; }
    const v = varianteActiva();
    const rol = v ? (v.audioRoles || [])[0] || '' : '';
    const actual = v ? lista.findIndex(x => x.language === v.language && (x.role || '') === rol) : -1;
    const sig = lista[L.siguienteEnCiclo(lista.length, actual, false)];
    sp.selectAudioLanguage(sig.language, sig.role || undefined);
    avisar('Audio: ' + nombre(sig.language));
  }

  // --- Avisos en pantalla ---

  const estilos = document.createElement('style');
  estilos.textContent = `
    #mpe-aviso, #mpe-siguiente {
      position: fixed; z-index: 2147483647; font: 600 16px/1.3 system-ui, sans-serif;
      color: #fff; background: rgba(0, 0, 0, .75); border-radius: 8px; pointer-events: none;
    }
    #mpe-aviso { top: 8%; left: 50%; transform: translateX(-50%); padding: 10px 18px; transition: opacity .3s; }
    #mpe-siguiente { right: 4%; bottom: 14%; padding: 14px 18px; display: flex; gap: 14px; align-items: center; pointer-events: auto; }
    #mpe-siguiente button {
      font: inherit; color: #fff; background: rgba(255, 255, 255, .15); border: 1px solid rgba(255, 255, 255, .5);
      border-radius: 6px; padding: 6px 12px; cursor: pointer;
    }`;
  document.head.appendChild(estilos);

  let aviso = null;
  let avisoFin = 0;
  function avisar(texto) {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.id = 'mpe-aviso';
    }
    (document.fullscreenElement || document.body).appendChild(aviso);
    aviso.textContent = texto;
    aviso.style.opacity = '1';
    clearTimeout(avisoFin);
    avisoFin = setTimeout(() => { aviso.style.opacity = '0'; }, 1500);
  }
})();
