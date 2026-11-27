// Dados próprios: CSV, planilha (XLSX) ou GeoJSON enviados pelo usuário.
App.modulos.dados = {
  conjuntos: [], // {uid, nome, tipo, cor, estilo, visivel, latCol, lonCol, chaveCol, valorCol, linhas, geojson, paleta, opacidade}
  _ids: new Map(), // uid -> camadas MapLibre desenhadas
  _cache: new Map(), // uid -> GeoJSON montado a partir das linhas
  _aberto: null,

  async iniciar() {
    const p = document.getElementById('painel-dados');
    p.innerHTML = `
      <div class="zona-arquivo" id="da-zona">Arraste um arquivo aqui ou clique para escolher<br><span class="dica">CSV, planilha do Excel (.xlsx) ou GeoJSON</span></div>
      <input type="file" id="da-arquivo" accept=".csv,.txt,.xlsx,.xls,.geojson,.json" class="oculto">
      <div id="da-config"></div>
      <div id="da-lista"></div>
      <p class="dica">Os dados ficam guardados só neste navegador, neste computador. Para levar um mapa para outra pessoa, envie também o arquivo de dados.</p>`;
    const zona = document.getElementById('da-zona'), inp = document.getElementById('da-arquivo');
    zona.addEventListener('click', () => inp.click());
    zona.addEventListener('dragover', e => { e.preventDefault(); zona.classList.add('sobre'); });
    zona.addEventListener('dragleave', () => zona.classList.remove('sobre'));
    zona.addEventListener('drop', e => { e.preventDefault(); zona.classList.remove('sobre'); if (e.dataTransfer.files[0]) this.ler(e.dataTransfer.files[0]); });
    inp.addEventListener('change', () => { if (inp.files[0]) this.ler(inp.files[0]); inp.value = ''; });
    try { this.conjuntos = (await App.db.todos()).map((c, i) => ({ ...c, visivel: false, uid: c.uid || ('d' + Date.now().toString(36) + i) })); } catch (e) { this.conjuntos = []; }
    this.renderLista();
  },

  async ler(arq) {
    const nome = arq.name.replace(/\.[^.]+$/, '');
    const ext = arq.name.split('.').pop().toLowerCase();
    try {
      if (ext === 'geojson' || ext === 'json') {
        const gj = JSON.parse(await arq.text());
        if (!gj.type) throw new Error('Arquivo JSON não é GeoJSON');
        await this.adicionar({ nome: this.nomeLivre(nome), tipo: 'geojson', cor: '#e65100', visivel: true, geojson: gj.type === 'FeatureCollection' ? gj : { type: 'FeatureCollection', features: [gj.type === 'Feature' ? gj : { type: 'Feature', properties: {}, geometry: gj }] } });
        return;
      }
      let linhas;
      if (ext === 'xlsx' || ext === 'xls') {
        const wb = XLSX.read(await arq.arrayBuffer(), { type: 'array' });
        linhas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '', raw: false });
      } else {
        const txt = await arq.text();
        linhas = Papa.parse(txt, { header: true, skipEmptyLines: true, dynamicTyping: false }).data;
      }
      if (!linhas.length) throw new Error('Nenhuma linha encontrada');
      this.configurar(this.nomeLivre(nome), linhas);
    } catch (e) { App.aviso('Não consegui ler o arquivo: ' + e.message, 4000); }
  },

  nomeLivre(n) { let x = n, k = 2; while (this.conjuntos.some(c => c.nome === x)) x = `${n} (${k++})`; return x; },
  num(v) { if (typeof v === 'number') return v; const s = String(v).trim().replace(/\s/g, ''); if (!s) return NaN; const t = /,\d+$/.test(s) && !/\.\d+,/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); return Number(t); },
  norm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim(); },

  configurar(nome, linhas) {
    const cols = Object.keys(linhas[0]);
    const acha = (re) => cols.find(c => re.test(this.norm(c)));
    const lat = acha(/^(LAT|LATITUDE|Y|NU_LATITUDE|NR_LATITUDE)$/), lon = acha(/^(LON|LNG|LONG|LONGITUDE|X|NU_LONGITUDE|NR_LONGITUDE)$/);
    const dist = acha(/DISTRITO/), setor = acha(/SETOR/);
    const tipo = lat && lon ? 'pontos' : dist ? 'distrito' : setor ? 'setor' : 'pontos';
    const op = (sel) => cols.map(c => `<option ${c === sel ? 'selected' : ''}>${App.esc(c)}</option>`).join('');
    const amostra = linhas.slice(0, 50);
    const numericas = cols.filter(c => amostra.filter(l => !isNaN(this.num(l[c]))).length > amostra.length / 2);
    const el = document.getElementById('da-config');
    el.innerHTML = `<div class="caixa"><strong>${App.esc(nome)}</strong> · ${App.fmt.n(linhas.length)} linhas
      <label>Nome no mapa <input type="text" id="dc-nome" value="${App.esc(nome)}"></label>
      <label>Como localizar <select id="dc-tipo"><option value="pontos">Pontos (latitude e longitude)</option><option value="distrito">Por distrito (nome do distrito)</option><option value="setor">Por setor censitário (código do setor)</option></select></label>
      <div id="dc-pontos"><label>Coluna de latitude <select id="dc-lat">${op(lat)}</select></label><label>Coluna de longitude <select id="dc-lon">${op(lon)}</select></label></div>
      <div id="dc-junta"><label>Coluna com o distrito ou setor <select id="dc-chave">${op(dist || setor)}</select></label>
        <label>Valor para colorir <select id="dc-valor">${numericas.map(c => `<option>${App.esc(c)}</option>`).join('') || '<option value="">(nenhuma coluna numérica)</option>'}</select></label></div>
      <div id="dc-estilo-pontos"><div class="ed-rot" style="margin-top:10px">Como os pontos aparecem</div><div id="dc-estilo"></div></div>
      <label id="dc-paleta-l">Cores do mapa <select id="dc-paleta">${Object.entries(App.nomesPaletas).map(([k, n]) => `<option value="${k}" ${k === 'laranja' ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="linha-botoes"><button class="primario" id="dc-ok">Adicionar ao mapa</button><button id="dc-cancelar">Cancelar</button></div></div>`;
    const g = id => document.getElementById(id);
    g('dc-tipo').value = tipo;
    const estilo = App.simbolos.padrao('ponto', '#e65100');
    App.simbolos.editor(g('dc-estilo'), ['ponto'], estilo, () => {});
    const mostra = () => {
      const pt = g('dc-tipo').value === 'pontos';
      g('dc-pontos').classList.toggle('oculto', !pt); g('dc-estilo-pontos').classList.toggle('oculto', !pt);
      g('dc-junta').classList.toggle('oculto', pt); g('dc-paleta-l').classList.toggle('oculto', pt);
    };
    g('dc-tipo').addEventListener('change', mostra); mostra();
    g('dc-cancelar').addEventListener('click', () => { el.innerHTML = ''; });
    g('dc-ok').addEventListener('click', async () => {
      const c = { nome: this.nomeLivre(g('dc-nome').value.trim() || nome), tipo: g('dc-tipo').value, cor: estilo.cor, estilo: { ...estilo }, visivel: true, linhas, paleta: g('dc-paleta').value, opacidade: 0.78,
        latCol: g('dc-lat').value, lonCol: g('dc-lon').value, chaveCol: g('dc-chave').value, valorCol: g('dc-valor').value };
      el.innerHTML = '';
      await this.adicionar(c);
    });
  },

  async adicionar(c) {
    c.uid = c.uid || ('d' + Date.now().toString(36));
    if (c.tipo === 'pontos') {
      let ok = 0; c.linhas.forEach(l => { const la = this.num(l[c.latCol]), lo = this.num(l[c.lonCol]); if (!isNaN(la) && !isNaN(lo) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) ok++; });
      App.aviso(`${App.fmt.n(ok)} de ${App.fmt.n(c.linhas.length)} linhas com coordenada válida.`, 3500);
    }
    if (c.tipo === 'distrito' || c.tipo === 'setor') this.conjuntos.forEach(x => { if (x.tipo === 'distrito' || x.tipo === 'setor') x.visivel = false; });
    this.conjuntos.push(c);
    if (c.tipo === 'geojson') this._aberto = c.uid;
    try { await App.db.salvar(c); } catch (e) { App.aviso('Os dados aparecem no mapa, mas não couberam no armazenamento do navegador.', 4000); }
    this.renderLista(); this.desenhar();
    if (App.modulos.calor) App.modulos.calor.preencherFontes();
  },

  geometrico(c) { return c.tipo === 'pontos' || c.tipo === 'geojson'; },

  // Geometrias presentes, da mais comum para a menos comum
  geomsDe(c) {
    if (c.tipo === 'pontos') return ['ponto'];
    if (c._geoms) return c._geoms;
    const n = { ponto: 0, linha: 0, area: 0 };
    for (const f of c.geojson.features) {
      const t = f.geometry && f.geometry.type;
      if (/Point/.test(t)) n.ponto++; else if (/LineString/.test(t)) n.linha++; else if (/Polygon/.test(t)) n.area++;
    }
    const gs = Object.keys(n).filter(k => n[k]).sort((a, b) => n[b] - n[a]);
    Object.defineProperty(c, '_geoms', { value: gs.length ? gs : ['ponto'], enumerable: false, configurable: true });
    return c._geoms;
  },
  estiloDe(c) {
    if (!c.estilo || !c.estilo.cor) c.estilo = App.simbolos.completar(this.geomsDe(c), c.cor || '#e65100', c.estilo);
    return c.estilo;
  },
  geojsonDe(c) {
    if (c.tipo === 'geojson') return c.geojson;
    if (!this._cache.has(c.uid)) {
      const features = [];
      for (const l of c.linhas) {
        const lo = this.num(l[c.lonCol]), la = this.num(l[c.latCol]);
        if (!isNaN(lo) && !isNaN(la) && Math.abs(la) <= 90 && Math.abs(lo) <= 180) features.push({ type: 'Feature', properties: l, geometry: { type: 'Point', coordinates: [lo, la] } });
      }
      this._cache.set(c.uid, { type: 'FeatureCollection', features });
    }
    return this._cache.get(c.uid);
  },
  amostra(c, tam) {
    if (this.geometrico(c)) return `<img class="amostra-img" data-dp-amostra="${c.uid}" src="${App.simbolos.amostraURL(this.geomsDe(c), this.estiloDe(c), tam || 16)}" alt="">`;
    const p = App.paletas[c.paleta] || App.paletas.laranja;
    return `<span class="amostra" style="background:linear-gradient(90deg,${p[0]},${p[p.length - 1]})"></span>`;
  },
  salvarDepois(c) { clearTimeout(this._tSalvar); this._tSalvar = setTimeout(() => App.db.salvar(c).catch(() => {}), 600); },

  renderLista() {
    const el = document.getElementById('da-lista');
    if (!this.conjuntos.length) { el.innerHTML = ''; return; }
    const desc = { pontos: 'pontos', distrito: 'por distrito', setor: 'por setor', geojson: 'GeoJSON' };
    if (this._aberto && !this.conjuntos.some(c => c.uid === this._aberto)) this._aberto = null;
    el.innerHTML = `<h3>Seus dados</h3>` + this.conjuntos.map((c, i) => `<div class="camada"><input type="checkbox" data-vis="${i}" ${c.visivel ? 'checked' : ''}>
      ${this.amostra(c)}<span class="nome">${App.esc(c.nome)} <span class="dica">${desc[c.tipo]}</span></span>
      <button class="mini${this._aberto === c.uid ? ' aberto' : ''}" data-estilo="${i}">Estilo</button><button class="mini perigo" data-rm="${i}">Apagar</button></div>
      <div class="ed-caixa" data-dp-editor="${c.uid}"></div>`).join('');
    el.querySelectorAll('[data-vis]').forEach(i => i.addEventListener('change', () => { const c = this.conjuntos[+i.dataset.vis]; c.visivel = i.checked; if (c.visivel && (c.tipo === 'distrito' || c.tipo === 'setor')) this.conjuntos.forEach(x => { if (x !== c && (x.tipo === 'distrito' || x.tipo === 'setor')) x.visivel = false; }); this.renderLista(); this.desenhar(); }));
    el.querySelectorAll('[data-estilo]').forEach(b => b.addEventListener('click', () => { const c = this.conjuntos[+b.dataset.estilo]; this._aberto = this._aberto === c.uid ? null : c.uid; this.renderLista(); }));
    el.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', async () => { const c = this.conjuntos[+b.dataset.rm]; if (!confirm(`Apagar "${c.nome}" deste navegador?`)) return; this.conjuntos.splice(+b.dataset.rm, 1); this._cache.delete(c.uid); await App.db.apagar(c.nome).catch(() => {}); this.renderLista(); this.desenhar(); App.modulos.calor.preencherFontes(); }));
    const c = this.conjuntos.find(x => x.uid === this._aberto);
    if (c) {
      const caixa = el.querySelector(`[data-dp-editor="${CSS.escape(c.uid)}"]`);
      if (this.geometrico(c)) {
        App.simbolos.editor(caixa, this.geomsDe(c), this.estiloDe(c), (e) => {
          c.cor = e.cor; this.salvarDepois(c);
          if (c.visivel) this.estilizar(c);
          const img = el.querySelector(`[data-dp-amostra="${CSS.escape(c.uid)}"]`); if (img) img.src = App.simbolos.amostraURL(this.geomsDe(c), c.estilo, 16);
          this.atualizarLegenda();
        });
      } else {
        caixa.innerHTML = `<div class="ed"><div class="ed-linha"><label>Cores <select data-k="paleta">${Object.entries(App.nomesPaletas).map(([k, n]) => `<option value="${k}" ${c.paleta === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="ed-cresce">Opacidade <input type="range" min="10" max="100" data-k="opacidade" value="${Math.round((c.opacidade || 0.78) * 100)}"></label></div></div>`;
        caixa.querySelector('[data-k="paleta"]').addEventListener('change', e => { c.paleta = e.target.value; this.salvarDepois(c); this.renderLista(); if (c.visivel) this.desenhar(); });
        caixa.querySelector('[data-k="opacidade"]').addEventListener('input', e => { c.opacidade = e.target.value / 100; this.salvarDepois(c); if (c.visivel && App.mapa.getLayer('dados-coropletico')) App.mapa.setPaintProperty('dados-coropletico', 'fill-opacity', c.opacidade); });
      }
    }
  },

  pontosDe(nome) {
    const c = this.conjuntos.find(x => x.nome === nome); if (!c) return [];
    if (c.tipo === 'geojson') return c.geojson.features.filter(f => f.geometry && f.geometry.type === 'Point').map(f => f.geometry.coordinates);
    return c.linhas.map(l => [this.num(l[c.lonCol]), this.num(l[c.latCol])]).filter(p => !isNaN(p[0]) && !isNaN(p[1]));
  },
  conjuntosPontos() { return this.conjuntos.filter(c => c.tipo === 'pontos' || (c.tipo === 'geojson' && c.geojson.features.some(f => f.geometry && f.geometry.type === 'Point'))).map(c => c.nome); },

  limparCoropletico() {
    const m = App.mapa;
    if (m.getLayer('dados-coropletico')) m.removeLayer('dados-coropletico');
    (this._fs || []).forEach(k => m.removeFeatureState(k));
    this._fs = [];
  },

  // Pontos e GeoJSON viram camadas do próprio mapa (mesmos símbolos das Camadas); distrito e setor viram mapa colorido
  desenhar() {
    this.limparCoropletico();
    this._itensCoro = [];
    const m = App.mapa, vivos = new Set();
    for (const c of this.conjuntos) {
      if (!c.visivel) continue;
      if (!this.geometrico(c)) { this.desenharCoropletico(c); continue; }
      const src = 'dados_' + c.uid;
      if (!m.getSource(src)) m.addSource(src, { type: 'geojson', data: this.geojsonDe(c) });
      this.estilizar(c); vivos.add(c.uid);
    }
    for (const [uid, ids] of [...this._ids]) {
      if (vivos.has(uid)) continue;
      ids.forEach(l => { if (m.getLayer(l)) m.removeLayer(l); });
      if (m.getSource('dados_' + uid)) m.removeSource('dados_' + uid);
      this._ids.delete(uid);
    }
    App.deckLayers.dados = [];
    App.atualizarDeck();
    this.atualizarLegenda();
  },
  estilizar(c) {
    this._ids.set(c.uid, App.simbolos.aplicar(App.mapa, 'dp_' + c.uid, { source: 'dados_' + c.uid }, this.geomsDe(c), this.estiloDe(c), 'marcador-camadas'));
  },
  atualizarLegenda() {
    const itens = this.conjuntos.filter(c => c.visivel && this.geometrico(c)).map(c => ({ cor: c.estilo.cor, rotulo: c.nome, geoms: this.geomsDe(c), estilo: { ...c.estilo } }));
    const coro = this.conjuntos.find(x => x.visivel && (x.tipo === 'distrito' || x.tipo === 'setor'));
    if (!itens.length && !coro) App.legenda.definir('dados', null);
    else App.legenda.definir('dados', { titulo: coro ? `${coro.nome}: ${coro.valorCol}` : 'Dados enviados', itens: (this._itensCoro || []).concat(itens) });
  },
  idsMapa() { return [...this._ids.values()].flat().filter(l => App.mapa.getLayer(l)); },
  feicaoEm(ponto) {
    const ids = this.idsMapa(); if (!ids.length) return null;
    const fs = App.mapa.queryRenderedFeatures([[ponto.x - 4, ponto.y - 4], [ponto.x + 4, ponto.y + 4]], { layers: ids });
    if (!fs.length) return null;
    const c = this.conjuntos.find(x => 'dados_' + x.uid === fs[0].source);
    return { c, f: fs[0], n: fs.length };
  },
  aoClicar(e) {
    const r = this.feicaoEm(e.point); if (!r) return false;
    App.detalhes.mostrar(r.c ? r.c.nome : 'Dados enviados', App.detalhes.tabelaPropriedades(r.f.properties || {}) + (r.n > 1 ? `<p class="dica">Mais ${r.n - 1} item(ns) neste ponto.</p>` : ''));
    return true;
  },
  // Dica ao passar o mouse: as primeiras colunas do item
  dica(e) {
    const r = this.feicaoEm(e.point);
    if (!r) return null;
    return Object.entries(r.f.properties || {}).filter(([, v]) => v !== '' && v != null).slice(0, 4).map(([k, v]) => `<b>${App.esc(k)}</b>: ${App.esc(v)}`).join('<br>');
  },

  desenharCoropletico(c) {
    const m = App.mapa, camada = c.tipo === 'distrito' ? 'distrito_municipal_v2' : 'setores_censo_2022';
    const vals = {};
    c.linhas.forEach(l => {
      let k = c.tipo === 'distrito' ? this.norm(l[c.chaveCol]) : String(l[c.chaveCol]).replace(/\D/g, '');
      const v = this.num(l[c.valorCol]); if (k && !isNaN(v)) vals[k] = (vals[k] || 0) + v;
    });
    if (!Object.keys(vals).length) { App.aviso('Nenhum valor numérico encontrado para colorir. Confira a coluna de valor.', 5000); this._itensCoro = []; return; }
    const q = App.quantis(Object.values(vals), 5);
    const pal = App.paletas[c.paleta] || App.paletas.laranja, usa = q.length - 1 < pal.length ? pal.slice(pal.length - (q.length - 1)) : pal;
    m.addLayer({ id: 'dados-coropletico', type: 'fill', source: App.fonte(camada), 'source-layer': camada,
      paint: { 'fill-color': ['coalesce', ['feature-state', 'dcor'], 'rgba(0,0,0,0)'], 'fill-opacity': c.opacidade || 0.78 } }, 'marcador-preenchimentos');
    let achou = 0;
    for (const [k, v] of Object.entries(vals)) {
      const ref = { source: App.fonte(camada), sourceLayer: camada, id: k };
      m.setFeatureState(ref, { dcor: usa[Math.max(0, App.classe(v, q))] }); this._fs.push(ref); achou++;
    }
    this._itensCoro = App.legenda.rotulosClasses(q, x => App.fmt.d(x, Number.isInteger(x) ? 0 : 1)).map((r, i) => ({ cor: usa[i], rotulo: r })).reverse();
    if (c.tipo === 'distrito') {
      const conhecidos = new Set(App.dados.rotulos.filter(r => r[0] === 'distrito').map(r => r[4]));
      const fora = Object.keys(vals).filter(k => !conhecidos.has(k));
      if (fora.length) App.aviso(`${fora.length} nome(s) de distrito não reconhecido(s): ${fora.slice(0, 4).join(', ')}${fora.length > 4 ? '…' : ''}`, 5000);
    }
  },

  estado() {
    return this.conjuntos.filter(c => c.visivel).map(c => this.geometrico(c) ? { nome: c.nome, ...this.estiloDe(c) } : { nome: c.nome, paleta: c.paleta || 'laranja', opacidade: c.opacidade || 0.78 });
  },
  aplicar(lista) {
    const faltam = [];
    this.conjuntos.forEach(c => { c.visivel = false; });
    (lista || []).forEach(x => {
      const c = this.conjuntos.find(y => y.nome === x.nome);
      if (!c) { faltam.push(x.nome); return; }
      c.visivel = true;
      if (this.geometrico(c)) { c.estilo = App.simbolos.completar(this.geomsDe(c), x.cor || c.cor || '#e65100', { ...(c.estilo || {}), ...x }); c.cor = c.estilo.cor; }
      else { if (App.paletas[x.paleta]) c.paleta = x.paleta; if (typeof x.opacidade === 'number') c.opacidade = x.opacidade; }
    });
    if (faltam.length) App.aviso(`Dados não encontrados neste navegador: ${faltam.join(', ')}. Envie o arquivo de novo na aba Dados.`, 6000);
    this._aberto = null;
    this.renderLista(); this.desenhar();
  },
};
