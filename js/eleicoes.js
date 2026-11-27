// Resultados eleitorais por local de votação ou por distrito.
App.modulos.eleicoes = {
  cfg: { ativo: false, ano: 2024, turno: 2, cargo: 'PREF', modo: 'pct', a: null, b: null, agregacao: 'local', tamanho: 'eleitores', paleta: 'roxo' },
  locais: {}, resultados: {},

  async iniciar() {
    this.indice = App.dados.eleicoesIndice;
    const p = document.getElementById('painel-eleicoes');
    p.innerHTML = `
      <label class="check"><input type="checkbox" id="el-ativo"> Mostrar resultados no mapa</label>
      <label>Eleição <select id="el-ano"></select></label>
      <label>Cargo e turno <select id="el-cargo"></select></label>
      <h3>O que mostrar</h3>
      <div class="radio-grupo" id="el-modo">
        <label><input type="radio" name="el-modo" value="pct" checked> % dos votos válidos de um candidato</label>
        <label><input type="radio" name="el-modo" value="votos"> Votos de um candidato (quantidade)</label>
        <label><input type="radio" name="el-modo" value="vencedor"> Quem venceu em cada lugar</label>
        <label><input type="radio" name="el-modo" value="margem"> Diferença entre dois candidatos</label>
        <label><input type="radio" name="el-modo" value="abstencao"> Abstenção</label>
      </div>
      <label id="el-busca-rot" class="oculto">Procurar candidato <input type="search" id="el-busca" placeholder="Digite parte do nome ou o número"></label>
      <label id="el-a-rot">Candidato <select id="el-a"></select></label>
      <label id="el-b-rot">Comparar com <select id="el-b"></select></label>
      <label>Ver por <select id="el-agreg"><option value="local">Local de votação</option><option value="distrito">Distrito</option></select></label>
      <label id="el-tam-rot">Tamanho do círculo <select id="el-tam"><option value="eleitores">Eleitores do local</option><option value="votos">Votos do candidato</option><option value="fixo">Fixo</option></select></label>
      <label id="el-pal-rot">Cores <select id="el-pal">${Object.entries(App.nomesPaletas).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
      <div id="el-resumo"></div>
      <p class="dica">Fonte: TSE, votação por seção somada por local de votação. % calculado sobre os votos válidos (sem brancos e nulos).</p>`;
    const anos = this.indice.anos.slice().sort((a, b) => b - a);
    document.getElementById('el-ano').innerHTML = anos.map(a => `<option value="${a}">${a}</option>`).join('');
    document.getElementById('el-ano').value = this.cfg.ano;
    this.preencherCargos();
    p.querySelectorAll('select, input:not([type=search])').forEach(el => el.addEventListener('change', (e) => this.aoMudar(e)));
    document.getElementById('el-busca').addEventListener('input', () => this.filtrarCandidatos());
    await this.carregarAtual();
    this.preencherCandidatos();
    this.atualizarVisibilidadeCampos();
    this.renderResumo();
  },

  preencherCargos() {
    const ano = +document.getElementById('el-ano').value;
    const lista = (this.indice.cargos[ano] || []).slice().sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.turno - b.turno);
    const sel = document.getElementById('el-cargo');
    sel.innerHTML = lista.map(c => `<option value="${c.turno}_${c.cargo}">${c.nome}, ${c.turno}º turno</option>`).join('');
    const atual = `${this.cfg.turno}_${this.cfg.cargo}`;
    if (lista.some(c => `${c.turno}_${c.cargo}` === atual)) sel.value = atual;
    else {
      const pref = lista.find(c => c.cargo === 'PREF' && c.turno === 2) || lista.find(c => c.cargo === 'PRES' && c.turno === 2) || lista[0];
      sel.value = `${pref.turno}_${pref.cargo}`;
    }
  },

  async aoMudar(e) {
    const id = e.target.id || e.target.name;
    if (id === 'el-ano') { this.preencherCargos(); }
    this.lerCampos();
    if (id === 'el-ano' || id === 'el-cargo') { await this.carregarAtual(); this.preencherCandidatos(); this.lerCampos(); }
    this.atualizarVisibilidadeCampos();
    this.renderResumo();
    this.desenhar();
  },

  lerCampos() {
    const c = this.cfg;
    c.ativo = document.getElementById('el-ativo').checked;
    c.ano = +document.getElementById('el-ano').value;
    const [t, cg] = document.getElementById('el-cargo').value.split('_'); c.turno = +t; c.cargo = cg;
    c.modo = document.querySelector('input[name=el-modo]:checked').value;
    c.a = document.getElementById('el-a').value || null;
    c.b = document.getElementById('el-b').value || null;
    c.agregacao = document.getElementById('el-agreg').value;
    c.tamanho = document.getElementById('el-tam').value;
    c.paleta = document.getElementById('el-pal').value;
  },

  escreverCampos() {
    const c = this.cfg;
    document.getElementById('el-ativo').checked = c.ativo;
    document.getElementById('el-ano').value = c.ano;
    this.preencherCargos();
    document.getElementById('el-cargo').value = `${c.turno}_${c.cargo}`;
    document.querySelector(`input[name=el-modo][value=${c.modo}]`).checked = true;
    document.getElementById('el-agreg').value = c.agregacao;
    document.getElementById('el-tam').value = c.tamanho;
    document.getElementById('el-pal').value = c.paleta;
  },

  atualizarVisibilidadeCampos() {
    const m = this.cfg.modo;
    document.getElementById('el-a-rot').classList.toggle('oculto', m === 'abstencao' || m === 'vencedor');
    document.getElementById('el-b-rot').classList.toggle('oculto', m !== 'margem');
    document.getElementById('el-tam-rot').classList.toggle('oculto', this.cfg.agregacao !== 'local');
    document.getElementById('el-pal-rot').classList.toggle('oculto', m === 'vencedor' || m === 'margem');
  },

  infoArquivo() { return (this.indice.cargos[this.cfg.ano] || []).find(c => c.turno === this.cfg.turno && c.cargo === this.cfg.cargo); },

  async carregarAtual() {
    const ano = this.cfg.ano;
    if (!this.locais[ano]) this.locais[ano] = await App.carregarJSON(App.urlDados(`eleicoes/locais_${ano}.json`));
    const info = this.infoArquivo(); if (!info) return;
    if (!this.resultados[info.arquivo]) {
      App.aviso('Carregando resultados…', 1500);
      this.resultados[info.arquivo] = await App.carregarJSON(App.urlDados(info.arquivo));
    }
    this.res = this.resultados[info.arquivo];
    this.loc = this.locais[ano];
  },

  preencherCandidatos() {
    const r = this.res; if (!r) return;
    const cands = r.candidatos.filter(c => c[0] !== '95' && c[0] !== '96');
    // lista em ordem alfabética; o padrão continua sendo o mais votado
    const alfa = cands.slice().sort((x, y) => App.fmt.titulo(x[1]).localeCompare(App.fmt.titulo(y[1]), 'pt-BR'));
    const op = alfa.map(c => `<option value="${c[0]}">${App.esc(App.fmt.titulo(c[1]))} (${c[0]}) · ${App.fmt.pct(c[4])}</option>`).join('');
    const sa = document.getElementById('el-a'), sb = document.getElementById('el-b');
    sa.innerHTML = op; sb.innerHTML = op;
    this._opcoes = alfa.map(c => [c[0], `${App.fmt.titulo(c[1])} (${c[0]}) · ${App.fmt.pct(c[4])}`]);
    document.getElementById('el-busca').value = '';
    document.getElementById('el-busca-rot').classList.toggle('oculto', cands.length <= 30);
    if (this.cfg.a && cands.some(c => c[0] === this.cfg.a)) sa.value = this.cfg.a; else sa.value = cands[0] ? cands[0][0] : '';
    if (this.cfg.b && cands.some(c => c[0] === this.cfg.b) && this.cfg.b !== sa.value) sb.value = this.cfg.b; else sb.value = cands[1] ? cands[1][0] : sa.value;
  },

  // Filtra as listas de candidatos pelo texto digitado (útil para vereador e deputado)
  filtrarCandidatos() {
    const q = document.getElementById('el-busca').value.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const id of ['el-a', 'el-b']) {
      const sel = document.getElementById(id), atual = sel.value;
      const lista = this._opcoes.filter(([nr, t]) => nr === atual || !q || t.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
      sel.innerHTML = lista.map(([nr, t]) => `<option value="${nr}">${App.esc(t)}</option>`).join('');
      sel.value = atual;
    }
  },

  votosDe(nr) {
    const r = this.res, n = r.validos.length, v = r.votos[nr];
    if (!v) return new Array(n).fill(0);
    if (r.denso || typeof v[0] === 'number') return v;
    const arr = new Array(n).fill(0); v.forEach(([i, x]) => { arr[i] = x; }); return arr;
  },
  nomeCand(nr) { const c = this.res.candidatos.find(x => x[0] === nr); return c ? App.fmt.titulo(c[1]) : nr; },

  // Calcula o valor por local (ou por distrito) conforme o modo
  calcular() {
    const r = this.res, c = this.cfg, n = r.validos.length;
    const A = c.a ? this.votosDe(c.a) : null, B = c.b ? this.votosDe(c.b) : null;
    const grupos = c.agregacao === 'distrito' ? this.loc.locais.map(l => l[8] || '') : null;
    const somar = (arr) => { const s = {}; arr.forEach((v, i) => { const g = grupos[i]; if (!g) return; s[g] = (s[g] || 0) + v; }); return s; };
    let valores, rotulo;
    if (c.modo === 'vencedor') {
      const cands = r.candidatos.filter(x => x[0] !== '95' && x[0] !== '96').map(x => x[0]);
      const lista = cands.slice(0, r.denso ? cands.length : 400);
      if (grupos) {
        const tot = {}; lista.forEach(nr => { const s = somar(this.votosDe(nr)); for (const g in s) { if (!tot[g] || s[g] > tot[g].v) tot[g] = { v: s[g], nr }; } });
        valores = Object.fromEntries(Object.entries(tot).map(([g, o]) => [g, o.nr]));
      } else {
        const best = new Array(n).fill(-1), who = new Array(n).fill(null);
        lista.forEach(nr => { this.votosDe(nr).forEach((v, i) => { if (v > best[i]) { best[i] = v; who[i] = nr; } }); });
        valores = who;
      }
      rotulo = 'Vencedor';
    } else if (c.modo === 'abstencao') {
      const ap = r.aptos, cp = r.comparecimento;
      if (grupos) { const sa = somar(ap), sc = somar(cp); valores = Object.fromEntries(Object.keys(sa).map(g => [g, sa[g] ? (sa[g] - sc[g]) / sa[g] * 100 : null])); }
      else valores = ap.map((a, i) => a ? (a - cp[i]) / a * 100 : null);
      rotulo = '% de abstenção';
    } else if (c.modo === 'votos') {
      valores = grupos ? somar(A) : A; rotulo = `Votos de ${this.nomeCand(c.a)}`;
    } else if (c.modo === 'margem') {
      if (grupos) { const sa = somar(A), sb = somar(B), sv = somar(r.validos); valores = Object.fromEntries(Object.keys(sv).map(g => [g, sv[g] ? ((sa[g] || 0) - (sb[g] || 0)) / sv[g] * 100 : null])); }
      else valores = A.map((v, i) => r.validos[i] ? (v - B[i]) / r.validos[i] * 100 : null);
      rotulo = `${this.nomeCand(c.a)} menos ${this.nomeCand(c.b)} (pontos percentuais)`;
    } else {
      if (grupos) { const sa = somar(A), sv = somar(r.validos); valores = Object.fromEntries(Object.keys(sv).map(g => [g, sv[g] ? (sa[g] || 0) / sv[g] * 100 : null])); }
      else valores = A.map((v, i) => r.validos[i] ? v / r.validos[i] * 100 : null);
      rotulo = `% de ${this.nomeCand(c.a)} nos votos válidos`;
    }
    return { valores, rotulo };
  },

  escalaCores(valores) {
    const c = this.cfg;
    const lista = Array.isArray(valores) ? valores : Object.values(valores);
    if (c.modo === 'vencedor') {
      const ordem = this.res.candidatos.filter(x => x[0] !== '95' && x[0] !== '96').map(x => x[0]);
      const venc = [...new Set(lista.filter(Boolean))].sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
      const cores = {}, usadas = new Set(); let k = 0;
      venc.forEach(nr => {
        let cor = App.CORES_PARTIDO[nr.slice(0, 2)];
        if (!cor || usadas.has(cor)) { while (k < App.paletas.categorias.length && usadas.has(App.paletas.categorias[k])) k++; cor = App.paletas.categorias[k] || '#9e9e9e'; }
        cores[nr] = cor; usadas.add(cor);
      });
      return { cor: v => cores[v] || '#bdbdbd', itens: venc.slice(0, 12).map(nr => ({ cor: cores[nr], rotulo: `${this.nomeCand(nr)} (${nr})` })) };
    }
    if (c.modo === 'margem') {
      const q = [-1e9, -30, -15, -5, 5, 15, 30, 1e9], pal = App.paletas.divergente;
      const nA = this.nomeCand(c.a), nB = this.nomeCand(c.b);
      const rot = [`${nB} +30 ou mais`, `${nB} +15 a 30`, `${nB} +5 a 15`, 'Empate técnico (até 5)', `${nA} +5 a 15`, `${nA} +15 a 30`, `${nA} +30 ou mais`];
      return { cor: v => v == null ? '#bdbdbd' : pal[App.classe(v, q)], itens: pal.map((cor, i) => ({ cor, rotulo: rot[i] })).reverse() };
    }
    const pal = App.paletas[c.paleta] || App.paletas.roxo;
    const q = App.quantis(lista, 5);
    const casas = c.modo === 'votos' ? 0 : 1;
    const f = c.modo === 'votos' ? (x) => App.fmt.n(x) : (x) => App.fmt.d(x, casas);
    const usaPal = q.length - 1 < pal.length ? pal.slice(pal.length - (q.length - 1)) : pal;
    return { cor: v => (v == null || isNaN(v)) ? '#bdbdbd' : usaPal[Math.max(0, App.classe(v, q))], itens: App.legenda.rotulosClasses(q, f).map((r, i) => ({ cor: usaPal[i], rotulo: r + (c.modo === 'votos' ? '' : '%') })).reverse() };
  },

  desenhar() {
    this.limparDistritos();
    const c = this.cfg;
    this._camada = null;
    if (!c.ativo || !this.res) { App.deckLayers.eleicao = []; App.atualizarDeck(); App.legenda.definir('eleicao', null); return; }
    const { valores, rotulo } = this.calcular();
    const esc = this.escalaCores(valores);
    const info = this.infoArquivo();
    App.legenda.definir('eleicao', {
      titulo: `${info.nome} ${c.ano}, ${c.turno}º turno: ${rotulo}`,
      itens: esc.itens,
      nota: c.agregacao === 'local' && c.tamanho !== 'fixo' ? `Tamanho do círculo: ${c.tamanho === 'votos' ? 'votos do candidato' : 'eleitores do local'}` : '',
    });
    if (c.agregacao === 'distrito') {
      this.desenharDistritos(valores, esc);
      App.deckLayers.eleicao = [];
      App.atualizarDeck();
      return;
    }
    const L = this.loc.locais, A = c.a ? this.votosDe(c.a) : null;
    const idx = L.map((_, i) => i);
    const raio = i => c.tamanho === 'fixo' ? 4.5 : c.tamanho === 'votos' && A ? 1.5 + Math.sqrt(A[i]) / 7 : 1.5 + Math.sqrt(L[i][6]) / 12;
    const self = this;
    App.deckLayers.eleicao = [this._camada = new deck.ScatterplotLayer({
      id: 'eleicao-locais', data: idx, pickable: true,
      getPosition: i => [L[i][4], L[i][5]], getRadius: raio, radiusUnits: 'pixels', radiusScale: this.escalaZoom(), radiusMinPixels: 2,
      getFillColor: i => App.hexParaRgb(esc.cor(valores[i]), 225), stroked: true, getLineColor: [255, 255, 255, 200], lineWidthMinPixels: 0.6,
      updateTriggers: { getFillColor: [JSON.stringify(c), Date.now()], getRadius: [c.tamanho, c.a, c.ano] },
      tooltip: ({ object: i }) => ({ html: `<b>${App.esc(L[i][1])}</b><br>${App.esc(App.fmt.titulo(L[i][8]))}<br>${self.textoValor(valores[i])}`, style: { fontSize: '12px', maxWidth: '260px' } }),
      onClick: ({ object: i }) => { if (i != null) self.detalharLocal(i); return true; },
    })];
    App.atualizarDeck();
  },

  escalaZoom() { return Math.max(0.7, Math.min(1.8, (App.mapa.getZoom() - 8) / 3)); },
  ajustarZoom() {
    if (!this.cfg.ativo || this.cfg.agregacao !== 'local' || !this._camada) return;
    this._camada = this._camada.clone({ radiusScale: this.escalaZoom() });
    App.deckLayers.eleicao = [this._camada]; App.atualizarDeck();
  },

  textoValor(v) {
    const m = this.cfg.modo;
    if (m === 'vencedor') return `Venceu: ${App.esc(this.nomeCand(v))}`;
    if (m === 'votos') return `${App.fmt.n(v)} votos`;
    if (m === 'margem') return `${v > 0 ? '+' : ''}${App.fmt.d(v)} p.p.`;
    return App.fmt.pct(v);
  },

  desenharDistritos(valores, esc) {
    const m = App.mapa;
    if (!m.getLayer('eleicao-distritos')) {
      m.addLayer({ id: 'eleicao-distritos', type: 'fill', source: App.fonte('distrito_municipal_v2'), 'source-layer': 'distrito_municipal_v2',
        paint: { 'fill-color': ['coalesce', ['feature-state', 'cor'], 'rgba(0,0,0,0)'], 'fill-opacity': 0.8 } }, 'marcador-preenchimentos');
    }
    this._distritos = Object.keys(valores);
    for (const [nome, v] of Object.entries(valores)) m.setFeatureState({ source: App.fonte('distrito_municipal_v2'), sourceLayer: 'distrito_municipal_v2', id: nome }, { cor: esc.cor(v), valor: v });
    this._valoresDistrito = valores;
  },
  limparDistritos() {
    const m = App.mapa;
    if (m.getLayer('eleicao-distritos')) m.removeLayer('eleicao-distritos');
    (this._distritos || []).forEach(nome => m.removeFeatureState({ source: App.fonte('distrito_municipal_v2'), sourceLayer: 'distrito_municipal_v2', id: nome }));
    this._distritos = []; this._valoresDistrito = null;
  },
  aoClicarMapa(e) {
    if (!this.cfg.ativo || this.cfg.agregacao !== 'distrito' || !App.mapa.getLayer('eleicao-distritos')) return false;
    const f = App.mapa.queryRenderedFeatures(e.point, { layers: ['eleicao-distritos'] })[0];
    if (!f) return false;
    const nome = f.properties.nm_distrito_municipal;
    const idx = this.loc.locais.map((l, i) => l[8] === nome ? i : -1).filter(i => i >= 0);
    this.detalharConjunto(App.fmt.titulo(nome), idx);
    return true;
  },

  detalharLocal(i) {
    const l = this.loc.locais[i];
    let html = `<div class="dica">${App.esc(l[2])}${l[3] ? ', ' + App.esc(App.fmt.titulo(l[3])) : ''}<br>Distrito ${App.esc(App.fmt.titulo(l[8]))}, subprefeitura ${App.esc(App.fmt.titulo(l[9]))}</div>`;
    html += `<p>${App.fmt.n(l[6])} eleitores em ${l[7]} seções.</p>`;
    html += this.tabelaVotos([i]);
    const p = this.loc.perfil && this.loc.perfil[l[0]];
    if (p) html += `<h4 style="margin:10px 0 4px">Perfil do eleitorado (TSE, 2026)</h4><table class="tab">${this.loc.perfil_campos.map((n, k) => `<tr><td>${n}</td><td class="num">${App.fmt.pct(p[k])}</td></tr>`).join('')}</table>`;
    App.detalhes.mostrar(l[1], html);
  },
  detalharConjunto(titulo, idx) {
    const el = idx.reduce((a, i) => a + this.loc.locais[i][6], 0);
    App.detalhes.mostrar(titulo, `<p>${idx.length} locais de votação, ${App.fmt.n(el)} eleitores.</p>` + this.tabelaVotos(idx));
  },
  tabelaVotos(idx) {
    const r = this.res;
    const soma = arr => idx.reduce((a, i) => a + (arr[i] || 0), 0);
    const val = soma(r.validos), ap = soma(r.aptos), cp = soma(r.comparecimento);
    const linhas = r.candidatos.filter(c => c[0] !== '95' && c[0] !== '96').map(c => [c, soma(this.votosDe(c[0]))]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 12);
    const info = this.infoArquivo();
    return `<h4 style="margin:10px 0 4px">${info.nome} ${this.cfg.ano}, ${this.cfg.turno}º turno</h4><table class="tab"><tr><th>Candidato</th><th class="num">Votos</th><th class="num">% válidos</th></tr>
      ${linhas.map(([c, v]) => `<tr><td>${App.esc(App.fmt.titulo(c[1]))} (${c[0]})</td><td class="num">${App.fmt.n(v)}</td><td class="num">${App.fmt.pct(val ? v / val * 100 : null)}</td></tr>`).join('')}</table>
      <p class="dica">Comparecimento ${App.fmt.n(cp)} de ${App.fmt.n(ap)} aptos (abstenção ${App.fmt.pct(ap ? (ap - cp) / ap * 100 : null)}).</p>`;
  },

  renderResumo() {
    const r = this.res, el = document.getElementById('el-resumo'); if (!r) { el.innerHTML = ''; return; }
    const linhas = r.candidatos.filter(c => c[0] !== '95' && c[0] !== '96').slice(0, 8);
    el.innerHTML = `<div class="caixa"><strong>Resultado na capital</strong><table class="tab" style="margin-top:6px">${linhas.map(c => `<tr><td>${App.esc(App.fmt.titulo(c[1]))} (${c[0]})</td><td class="num">${App.fmt.n(c[3])}</td><td class="num">${App.fmt.pct(c[4])}</td></tr>`).join('')}</table></div>`;
  },

  // Usado pela ferramenta de raio
  dadosParaRaio() {
    if (!this.res || !this.loc) return null;
    return { locais: this.loc.locais, validos: this.res.validos, A: this.cfg.a ? this.votosDe(this.cfg.a) : null, nomeA: this.cfg.a ? this.nomeCand(this.cfg.a) : null,
      titulo: `${this.infoArquivo().nome} ${this.cfg.ano}, ${this.cfg.turno}º turno`, ano: this.cfg.ano, ativo: this.cfg.ativo };
  },

  estado() { return this.cfg.ativo ? { ...this.cfg } : null; },
  async aplicar(e) {
    if (!e) { this.cfg.ativo = false; document.getElementById('el-ativo').checked = false; this.desenhar(); return; }
    Object.assign(this.cfg, e, { ativo: true });
    this.escreverCampos();
    await this.carregarAtual();
    this.preencherCandidatos();
    if (e.a) document.getElementById('el-a').value = e.a;
    if (e.b) document.getElementById('el-b').value = e.b;
    this.lerCampos(); this.atualizarVisibilidadeCampos(); this.renderResumo(); this.desenhar();
  },
};
