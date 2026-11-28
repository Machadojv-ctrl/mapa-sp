// Estado global e utilidades do app saMPa.
window.App = {
  dados: {},          // dados carregados (catálogo, eleições etc.)
  mapa: null,         // instância MapLibre
  overlay: null,      // deck.gl MapboxOverlay
  deckLayers: {},     // camadas deck.gl por módulo
  modulos: {},        // módulos registrados (camadas, eleicoes, calor...)
  versaoReceita: 2,
};

App.fmt = {
  n: (v) => (v == null || isNaN(v)) ? '–' : Math.round(v).toLocaleString('pt-BR'),
  d: (v, casas = 1) => (v == null || isNaN(v)) ? '–' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }),
  pct: (v, casas = 1) => (v == null || isNaN(v)) ? '–' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }) + '%',
  titulo: (s) => String(s || '').toLowerCase().replace(/(^|\s|-|\/)([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (Da|De|Do|Das|Dos|E|Di|Du) /g, (m, p) => ' ' + p.toLowerCase() + ' '),
};

App.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

App.carregarJSON = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Falha ao carregar ' + url);
  return r.json();
};
App.carregarBin = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Falha ao carregar ' + url);
  return r.arrayBuffer();
};

// Paletas (cores em hex)
App.paletas = {
  roxo: ['#f2f0f7', '#cbc9e2', '#9e9ac8', '#756bb1', '#54278f'],
  azul: ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'],
  vermelho: ['#fee5d9', '#fcae91', '#fb6a4a', '#de2d26', '#a50f15'],
  verde: ['#edf8e9', '#bae4b3', '#74c476', '#31a354', '#006d2c'],
  laranja: ['#feedde', '#fdbe85', '#fd8d3c', '#e6550d', '#a63603'],
  magma: ['#fcfdbf', '#fc8961', '#b73779', '#51127c', '#000004'],
  viridis: ['#fde725', '#5ec962', '#21918c', '#3b528b', '#440154'],
  divergente: ['#b2182b', '#ef8a62', '#fddbc7', '#f7f7f7', '#d1e5f0', '#67a9cf', '#2166ac'],
  categorias: ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#00acc1', '#6d4c41', '#c0ca33', '#d81b60', '#3949ab'],
};
// Cores de referência por número de partido (usadas em "quem venceu"); demais partidos usam a paleta.
App.CORES_PARTIDO = { '13': '#c62828', '50': '#f9a825', '15': '#2e7d32', '22': '#1565c0', '10': '#3949ab', '45': '#0288d1', '28': '#6d4c41',
  '40': '#ef6c00', '12': '#d84315', '44': '#00838f', '55': '#5e35b1', '30': '#ff7043', '65': '#8e0000', '18': '#00897b', '77': '#f57c00', '20': '#43a047', '11': '#1e88e5', '43': '#7cb342', '16': '#ad1457', '21': '#880e4f', '29': '#b71c1c' };
App.nomesPaletas = { roxo: 'Roxo', azul: 'Azul', vermelho: 'Vermelho', verde: 'Verde', laranja: 'Laranja', magma: 'Magma', viridis: 'Viridis' };

App.hexParaRgb = (h, a = 255) => {
  const x = h.replace('#', '');
  return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), a];
};

// Classifica um valor em quebras (n+1 quebras para n classes)
App.classe = (v, quebras) => {
  if (v == null || isNaN(v)) return -1;
  for (let i = 1; i < quebras.length; i++) if (v <= quebras[i]) return i - 1;
  return quebras.length - 2;
};
App.quantis = (valores, n = 5) => {
  const v = valores.filter(x => x != null && !isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return [0, 1];
  const q = [];
  for (let i = 0; i <= n; i++) q.push(v[Math.min(v.length - 1, Math.floor(i * (v.length - 1) / n))]);
  return [...new Set(q)];
};

App.aviso = (msg, ms = 2600) => {
  const el = document.getElementById('aviso');
  el.textContent = msg; el.classList.remove('oculto');
  clearTimeout(App._avisoT);
  App._avisoT = setTimeout(() => el.classList.add('oculto'), ms);
};

// Atualiza as camadas deck.gl juntando as de todos os módulos (ordem fixa)
App.ORDEM_DECK = ['calor', 'dados', 'eleicao', 'raio', 'rotulos', 'local', 'desenho'];
App.DECK_ABAIXO = { calor: 'marcador-analise', eleicao: 'marcador-analise' };
App.atualizarDeck = () => {
  if (!App.overlay) return;
  const layers = [];
  for (const k of App.ORDEM_DECK) (App.deckLayers[k] || []).forEach(l => l && layers.push(App.DECK_ABAIXO[k] ? l.clone({ beforeId: App.DECK_ABAIXO[k] }) : l));
  App.overlay.setProps({ layers });
};

// Distância em metros (haversine)
App.distM = (lon1, lat1, lon2, lat2) => {
  const R = 6371008.8, r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Armazenamento local (IndexedDB) para dados enviados pelo usuário
App.db = {
  _db: null,
  abrir() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const req = indexedDB.open('sampa', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('dados', { keyPath: 'nome' });
      req.onsuccess = () => { this._db = req.result; res(this._db); };
      req.onerror = () => rej(req.error);
    });
  },
  async salvar(obj) {
    const db = await this.abrir();
    return new Promise((res, rej) => { const tx = db.transaction('dados', 'readwrite'); tx.objectStore('dados').put(obj); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  },
  async todos() {
    const db = await this.abrir();
    return new Promise((res, rej) => { const r = db.transaction('dados').objectStore('dados').getAll(); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  },
  async apagar(nome) {
    const db = await this.abrir();
    return new Promise((res, rej) => { const tx = db.transaction('dados', 'readwrite'); tx.objectStore('dados').delete(nome); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
  },
};

App.lsGet = (k, padrao) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : padrao; } catch (e) { return padrao; } };
App.lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

App.baixarArquivo = (blob, nome) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
};
App.nomeArquivo = (s) => (String(s || 'mapa').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').toLowerCase() || 'mapa');

// Ícones da interface (abas e ferramentas), desenhados em linha
App.ICONES = {
  camadas: '<path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z"/><path d="m3 12 9 4.5 9-4.5"/><path d="m3 16.5 9 4.5 9-4.5"/>',
  eleicoes: '<path d="M4 11h16v9H4z"/><path d="M8 11V4h8v7"/><path d="m10 7.5 1.5 1.5 3-3"/>',
  calor: '<path d="M12 21.5c3.9 0 6.5-2.8 6.5-6.5 0-3.8-2.6-6-3.8-9.8-1.4 1.8-1.9 3.3-1.9 4.8-1.5-1-2.4-2.8-2.4-4.8C7.6 7.4 5.5 10.7 5.5 15c0 3.7 2.6 6.5 6.5 6.5Z"/>',
  ferramentas: '<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L3.5 17.5l3 3 5.9-5.9a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.4-.6-.6-2.4 2.4-2.4Z"/>',
  dados: '<path d="M12 15V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4 14v6h16v-6"/>',
  mapas: '<path d="M6.5 3.5h11v17l-5.5-3.8-5.5 3.8v-17Z"/>',
  admin: '<path d="M12 3 4.5 6v5.5c0 4.8 3.2 7.8 7.5 9 4.3-1.2 7.5-4.2 7.5-9V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  inicio: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 9.8V19.5h11V9.8"/><path d="M10 19.5v-5h4v5"/>',
  novo: '<path d="M12 5v14M5 12h14"/>',
  raio: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><path d="M12 12h8.5" stroke-dasharray="2 2"/>',
  desenho: '<path d="M4 20l1.2-4.4L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20Z"/><path d="m14.5 6.5 3 3"/>',
  comparar: '<rect x="3" y="4.5" width="7.5" height="15" rx="1.2"/><rect x="13.5" y="4.5" width="7.5" height="15" rx="1.2"/><path d="M12 2.5v19"/>',
  local: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22"/>',
  'd-mover': '<path d="M12 3v18M3 12h18"/><path d="m9 6 3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
  'd-caneta': '<path d="M4 20l1.2-4.4L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.4 18.8 4 20Z"/>',
  'd-linha': '<path d="M5 19 19 5"/>',
  'd-seta': '<path d="M5 19 19 5"/><path d="M10 5h9v9"/>',
  'd-retangulo': '<rect x="4" y="6" width="16" height="12" rx="1"/>',
  'd-circulo': '<circle cx="12" cy="12" r="8"/>',
  'd-poligono': '<path d="m12 3.5 8 6-3 9.5H7L4 9.5l8-6Z"/>',
  'd-texto': '<path d="M5 7V4.5h14V7M12 4.5v15M9 19.5h6"/>',
  'd-spray': '<path d="M8 12h6v9H8z"/><path d="M9.5 12V9.5h3V12"/><g fill="currentColor" stroke="none"><circle cx="16.5" cy="6.5" r="1"/><circle cx="19.5" cy="9" r="1"/><circle cx="19" cy="4" r="1"/><circle cx="21.5" cy="6.5" r="1"/><circle cx="15" cy="3.5" r="1"/></g>',
  'd-borracha': '<path d="m8.5 20-4.2-4.2a1.5 1.5 0 0 1 0-2.1L13.6 4.4a1.5 1.5 0 0 1 2.1 0l4.2 4.2a1.5 1.5 0 0 1 0 2.1L11 20H8.5Z"/><path d="m9 10 5 5"/><path d="M13 20h7"/>',
  'd-desfazer': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  'd-refazer': '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  'd-ok': '<path d="m5 12.5 4.5 4.5L19 7"/>',
};
App.icone = (nome) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${App.ICONES[nome] || ''}</svg>`;
App.preencherIcones = (raiz = document) => raiz.querySelectorAll('[data-ico]').forEach(el => { if (!el.firstChild) el.innerHTML = App.icone(el.dataset.ico); });
// Identidade visual (nome, logo, cor), definida em js/marca.js
App.marca = Object.assign({ nome: 'saMPa', subtitulo: 'Mapas da cidade de São Paulo', laboratorio: '', logo: '', cor: '#3b4cca' }, window.SAMPA_MARCA || {});
App.marcaHTML = (classe = '') => App.marca.logo
  ? `<img class="marca-logo ${classe}" src="${App.esc(App.marca.logo)}" alt="${App.esc(App.marca.nome)}">`
  : `<div class="marca-nome ${classe}">${App.esc(App.marca.nome)}</div>`;
App.aplicarMarca = () => {
  const M = App.marca;
  document.title = M.nome + ' · Mapas';
  const cab = document.querySelector('#lateral .marca');
  if (cab) cab.innerHTML = App.marcaHTML() + `<div class="marca-sub">${App.esc(M.subtitulo)}</div>`;
  if (/^#[0-9a-f]{6}$/i.test(M.cor) && M.cor.toLowerCase() !== '#3b4cca') {
    const [r, g, b] = App.hexParaRgb(M.cor);
    document.documentElement.style.setProperty('--destaque', M.cor);
    document.documentElement.style.setProperty('--destaque-claro', `rgba(${r},${g},${b},0.1)`);
    const t = document.querySelector('meta[name=theme-color]'); if (t) t.setAttribute('content', M.cor);
  }
};
App.ehCelular = () => !document.body.classList.contains('embed') && window.matchMedia('(max-width: 760px)').matches;
