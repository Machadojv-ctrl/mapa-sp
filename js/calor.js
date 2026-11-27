// Zonas de calor: indicador do Censo por setor ou densidade de pontos (SP156, equipamentos, dados próprios).
App.modulos.calor = {
  cfg: { tipo: 'nenhum', indicador: 'pct_preta_parda', paleta: 'magma', opacidade: 0.75, semMoradores: true, favelas: false,
         fonte: 'sp156', temas: [], mesDe: null, mesAte: null, estilo: 'hexagono', raio: 400, intensidade: 1 },
  IPVS: ['Baixíssima', 'Muito baixa', 'Baixa', 'Média', 'Alta', 'Muito alta (aglomerados)'],
  CORES_IPVS: ['#1a9850', '#91cf60', '#d9ef8b', '#fee08b', '#fc8d59', '#d73027'],

  iniciar() {
    const p = document.getElementById('painel-calor');
    const ind = App.dados.indicadores;
    const meta = App.dados.sp156meta;
    p.innerHTML = `
      <label>Tipo de zona de calor
        <select id="ca-tipo"><option value="nenhum">Nenhuma</option><option value="indicador">Indicador do Censo por setor</option><option value="pontos">Concentração de pontos</option></select>
      </label>
      <div id="ca-ind">
        <label>Indicador <select id="ca-indicador">${ind.map(i => `<option value="${i.id}">${App.esc(i.nome)}</option>`).join('')}</select></label>
        <label>Cores <select id="ca-paleta">${Object.entries(App.nomesPaletas).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <label>Opacidade <input type="range" id="ca-opac" min="20" max="100" value="75"></label>
        <label class="check"><input type="checkbox" id="ca-semmor" checked> Esconder setores sem moradores</label>
        <label class="check"><input type="checkbox" id="ca-favelas"> Contornar favelas e comunidades urbanas (IBGE)</label>
        <p class="dica">Classes por quintil: cada cor reúne cerca de 20% dos setores com moradores. Fonte: IBGE, Censo 2022; IPVS da Fundação Seade via GeoSampa.</p>
      </div>
      <div id="ca-pts">
        <label>Pontos <select id="ca-fonte"></select></label>
        <div id="ca-sp156">
          <label>Temas do SP156 <span class="dica">(nenhum marcado = todos)</span></label>
          <div id="ca-temas" style="max-height:180px;overflow-y:auto;border:1px solid var(--linha);border-radius:6px;padding:4px 8px">
            ${meta.temas.map((t, i) => `<label class="check" style="margin:2px 0"><input type="checkbox" value="${i}" class="ca-tema"> ${App.esc(t)} <span class="dica">${App.fmt.n(meta.contagem_temas[i])}</span></label>`).join('')}
          </div>
          <label>De <select id="ca-mes-de">${meta.meses.map(m => `<option>${m}</option>`).join('')}</select></label>
          <label>Até <select id="ca-mes-ate">${meta.meses.map(m => `<option>${m}</option>`).join('')}</select></label>
        </div>
        <label>Estilo <select id="ca-estilo"><option value="hexagono">Hexágonos (contagem por área)</option><option value="suave">Mancha de calor suave</option></select></label>
        <label><span id="ca-raio-rot">Tamanho do hexágono</span>: <span id="ca-raio-v"></span> <input type="range" id="ca-raio" min="100" max="2000" step="50" value="400"></label>
        <div id="ca-total" class="caixa"></div>
      </div>`;
    document.getElementById('ca-mes-ate').value = meta.meses[meta.meses.length - 1];
    this.preencherFontes();
    p.querySelectorAll('select, input').forEach(el => el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { this.ler(); this.desenhar(); }));
    this.ler(); this.mostrarCampos();
  },

  preencherFontes() {
    const sel = document.getElementById('ca-fonte'), atual = sel.value || this.cfg.fonte;
    const cats = App.dados.pontosRaio.map((c, i) => `<option value="cat:${i}">${App.esc(c.nome)}</option>`).join('');
    const meus = (App.modulos.dados ? App.modulos.dados.conjuntosPontos() : []).map(n => `<option value="dados:${App.esc(n)}">Meus dados: ${App.esc(n)}</option>`).join('');
    sel.innerHTML = `<option value="sp156">Solicitações SP156 2026</option><optgroup label="Equipamentos">${cats}</optgroup>${meus ? `<optgroup label="Dados enviados">${meus}</optgroup>` : ''}`;
    if ([...sel.options].some(o => o.value === atual)) sel.value = atual;
  },

  ler() {
    const c = this.cfg, g = id => document.getElementById(id);
    c.tipo = g('ca-tipo').value; c.indicador = g('ca-indicador').value; c.paleta = g('ca-paleta').value; c.opacidade = g('ca-opac').value / 100;
    c.semMoradores = g('ca-semmor').checked; c.favelas = g('ca-favelas').checked;
    c.fonte = g('ca-fonte').value; c.temas = [...document.querySelectorAll('.ca-tema:checked')].map(i => +i.value);
    c.mesDe = g('ca-mes-de').value; c.mesAte = g('ca-mes-ate').value; c.estilo = g('ca-estilo').value; c.raio = +g('ca-raio').value;
    this.mostrarCampos();
  },
  escrever() {
    const c = this.cfg, g = id => document.getElementById(id);
    g('ca-tipo').value = c.tipo; g('ca-indicador').value = c.indicador; g('ca-paleta').value = c.paleta; g('ca-opac').value = Math.round(c.opacidade * 100);
    g('ca-semmor').checked = c.semMoradores; g('ca-favelas').checked = c.favelas;
    this.preencherFontes(); g('ca-fonte').value = c.fonte;
    document.querySelectorAll('.ca-tema').forEach(i => { i.checked = c.temas.includes(+i.value); });
    if (c.mesDe) g('ca-mes-de').value = c.mesDe; if (c.mesAte) g('ca-mes-ate').value = c.mesAte;
    g('ca-estilo').value = c.estilo; g('ca-raio').value = c.raio;
    this.mostrarCampos();
  },
  mostrarCampos() {
    const c = this.cfg;
    document.getElementById('ca-ind').classList.toggle('oculto', c.tipo !== 'indicador');
    document.getElementById('ca-pts').classList.toggle('oculto', c.tipo !== 'pontos');
    document.getElementById('ca-sp156').classList.toggle('oculto', c.fonte !== 'sp156');
    document.getElementById('ca-raio-rot').textContent = c.estilo === 'hexagono' ? 'Tamanho do hexágono' : 'Raio da mancha';
    document.getElementById('ca-raio-v').textContent = c.estilo === 'hexagono' ? `${c.raio} m` : `${Math.round(c.raio / 20)} px`;
    document.getElementById('ca-paleta').disabled = c.indicador === 'ipvs_grupo';
  },

  limparSetores() {
    ['calor-setores', 'calor-favelas'].forEach(id => { if (App.mapa.getLayer(id)) App.mapa.removeLayer(id); });
  },

  desenhar() {
    const c = this.cfg;
    this.limparSetores();
    App.deckLayers.calor = [];
    if (c.tipo === 'indicador') this.desenharIndicador();
    else if (c.tipo === 'pontos') this.desenharPontos();
    else App.legenda.definir('calor', null);
    App.atualizarDeck();
  },

  desenharIndicador() {
    const c = this.cfg, m = App.mapa, ind = App.dados.indicadores.find(i => i.id === c.indicador);
    let cor, itens;
    if (ind.id === 'ipvs_grupo') {
      cor = ['match', ['get', 'ipvs_grupo'], 1, this.CORES_IPVS[0], 2, this.CORES_IPVS[1], 3, this.CORES_IPVS[2], 4, this.CORES_IPVS[3], 5, this.CORES_IPVS[4], 6, this.CORES_IPVS[5], 'rgba(0,0,0,0)'];
      itens = this.IPVS.map((n, i) => ({ cor: this.CORES_IPVS[i], rotulo: `${i + 1}. ${n}` })).reverse();
    } else {
      const q = ind.quebras, pal = App.paletas[c.paleta];
      const usa = q.length - 1 < pal.length ? pal.slice(pal.length - (q.length - 1)) : pal;
      cor = ['step', ['coalesce', ['get', ind.id], -1e9], 'rgba(0,0,0,0)', q[0], usa[0]];
      for (let i = 1; i < q.length - 1; i++) cor.push(q[i] + 1e-9, usa[i]);
      const f = v => App.fmt.d(v, ind.unidade === 'pessoas' ? 0 : 1);
      itens = App.legenda.rotulosClasses(q, f, { minimo: !!ind.classe_minimo, maximo: !!ind.classe_maximo }).map((r, i) => ({ cor: usa[i], rotulo: `${r}${ind.unidade === '%' ? '%' : ''}` })).reverse();
    }
    const filtro = c.semMoradores ? ['>', ['coalesce', ['get', 'pessoas'], 0], 0] : ['all'];
    m.addLayer({ id: 'calor-setores', type: 'fill', source: App.fonte('setores_censo_2022'), 'source-layer': 'setores_censo_2022', filter: filtro,
      paint: { 'fill-color': cor, 'fill-opacity': c.opacidade, 'fill-outline-color': 'rgba(255,255,255,0.15)' } }, 'marcador-preenchimentos');
    if (c.favelas) m.addLayer({ id: 'calor-favelas', type: 'line', source: App.fonte('setores_censo_2022'), 'source-layer': 'setores_censo_2022',
      filter: ['has', 'nm_fcu'], paint: { 'line-color': '#111', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.6, 14, 1.6] } }, 'marcador-preenchimentos');
    App.legenda.definir('calor', { titulo: `${ind.nome}${ind.unidade && ind.unidade !== 'grupo' && ind.unidade !== 'pessoas' ? ' (' + ind.unidade + ')' : ''} por setor censitário`, itens: itens.concat(c.favelas ? [{ cor: '#111', rotulo: 'Favela ou comunidade urbana (contorno)', forma: 'linha' }] : []), nota: 'IBGE, Censo 2022' });
  },

  async pontosSP156() {
    if (!this.sp) {
      App.aviso('Carregando SP156…', 2000);
      const [xy, at] = await Promise.all([App.carregarBin(App.urlDados('sp156_xy.bin')), App.carregarBin(App.urlDados('sp156_attr.bin'))]);
      this.sp = { xy: new Float32Array(xy), at: new Uint8Array(at) };
    }
    const meta = App.dados.sp156meta, c = this.cfg;
    const mDe = meta.meses.indexOf(c.mesDe), mAte = meta.meses.indexOf(c.mesAte);
    const temas = new Set(c.temas);
    const n = this.sp.xy.length / 2, sel = [];
    for (let i = 0; i < n; i++) {
      const t = this.sp.at[2 * i], m = this.sp.at[2 * i + 1];
      if (m < mDe || m > mAte) continue;
      if (temas.size && !temas.has(t)) continue;
      sel.push(i);
    }
    const xy = this.sp.xy;
    return { n: sel.length, data: Uint32Array.from(sel), pos: i => [xy[2 * i], xy[2 * i + 1]] };
  },

  async desenharPontos() {
    const c = this.cfg; let fonte, rotulo;
    if (c.fonte === 'sp156') {
      fonte = await this.pontosSP156();
      const meta = App.dados.sp156meta;
      rotulo = `SP156 ${c.mesDe} a ${c.mesAte}` + (c.temas.length ? `: ${c.temas.map(i => meta.temas[i]).join(', ')}` : ', todos os temas');
    } else if (c.fonte.startsWith('cat:')) {
      const cat = App.dados.pontosRaio[+c.fonte.slice(4)];
      fonte = { n: cat.pontos.length, data: cat.pontos, pos: p => [p[0], p[1]] }; rotulo = cat.nome;
    } else {
      const nome = c.fonte.slice(6), pts = App.modulos.dados.pontosDe(nome);
      fonte = { n: pts.length, data: pts, pos: p => p }; rotulo = nome;
    }
    document.getElementById('ca-total').innerHTML = `<strong>${App.fmt.n(fonte.n)}</strong> pontos no filtro.`;
    const cores = App.paletas.magma.slice().reverse().map(h => App.hexParaRgb(h).slice(0, 3));
    const range = [[255, 255, 204], [255, 237, 160], [254, 178, 76], [253, 141, 60], [240, 59, 32], [189, 0, 38]];
    if (c.estilo === 'hexagono') {
      App.deckLayers.calor = [new deck.HexagonLayer({
        id: 'calor-hex', data: fonte.data, getPosition: fonte.pos, radius: c.raio, coverage: 0.92, extruded: false,
        colorRange: range, opacity: 0.72, pickable: true, colorScaleType: 'quantile',
        updateTriggers: { getPosition: [JSON.stringify(c)] },
        tooltip: ({ object }) => object ? { html: `<b>${App.fmt.n(object.count != null ? object.count : (object.points || []).length)}</b> pontos`, style: { fontSize: '12px' } } : null,
      })];
    } else {
      App.deckLayers.calor = [new deck.HeatmapLayer({
        id: 'calor-mancha', data: fonte.data, getPosition: fonte.pos, radiusPixels: Math.max(5, c.raio / 20), intensity: c.intensidade,
        threshold: 0.04, colorRange: range, opacity: 0.8, updateTriggers: { getPosition: [JSON.stringify(c)] },
      })];
    }
    App.legenda.definir('calor', { titulo: `Concentração: ${rotulo}`, gradiente: { cores: range.map(r => `rgb(${r.join(',')})`), min: 'menos', max: 'mais' },
      nota: c.estilo === 'hexagono' ? `Hexágonos de ${c.raio} m; cores por quantil da contagem` : 'Mancha de densidade' });
    App.atualizarDeck();
  },

  estado() { return this.cfg.tipo === 'nenhum' ? null : { ...this.cfg }; },
  aplicar(e) {
    if (!e) { this.cfg.tipo = 'nenhum'; } else Object.assign(this.cfg, e);
    this.escrever(); this.desenhar();
  },
};
