// Ferramenta de raio: clique no mapa, defina a distância e veja o que há dentro.
App.modulos.raio = {
  raios: [], sel: null, adicionando: false, kmPadrao: 1, seq: 1,
  // aparência de cada raio (vai para a receita)
  ESTILO: { cor: '#3b4cca', preenchimento: 0.08, espessura: 2, traco: 'continua', mostrar_nome: true, mostrar_centro: true },
  estiloDe(r) {
    const E = this.ESTILO, hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    const num = (v, a, b, p) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : p;
    return { cor: hex(r.cor) ? r.cor : E.cor, preenchimento: num(r.preenchimento, 0, 0.8, E.preenchimento), espessura: num(r.espessura, 0, 8, E.espessura),
      traco: ['continua', 'tracejada', 'pontilhada'].includes(r.traco) ? r.traco : E.traco,
      mostrar_nome: r.mostrar_nome !== false, mostrar_centro: r.mostrar_centro !== false };
  },

  // distância: aceita "5", "5,0" ou "5.25"; limite de 0,1 a 50 km
  lerKm(v) { const n = parseFloat(String(v).replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(n) && n > 0 ? Math.min(50, Math.max(0.1, Math.round(n * 100) / 100)) : null; },
  fmtKm(v) { return App.fmt.d(v, Math.round(v * 10) === v * 10 ? 1 : 2); },
  nomeDe(r) { const k = this.raios.indexOf(r); return r.rotulo || 'Raio ' + (k + 1); },

  iniciar() {
    const p = document.getElementById('painel-raio');
    p.innerHTML = `
      <p class="dica">Dê um nome (se quiser), escolha a distância, clique em "Adicionar raio" e depois no ponto do mapa. O app conta população, eleitores, votos e equipamentos dentro do círculo (a população inclui as cidades vizinhas quando o círculo passa da divisa).</p>
      <label>Nome do novo raio <input type="text" id="ra-nome" maxlength="60" placeholder="Ex.: Capão Redondo (opcional)"></label>
      <div class="ra-km-linha"><span>Distância</span><input type="range" id="ra-km" min="0.2" max="10" step="0.1" value="1" aria-label="Distância do novo raio">
        <input type="text" id="ra-km-txt" class="km-txt" inputmode="decimal" value="1,0" aria-label="Distância do novo raio, em km"><span>km</span></div>
      <div class="linha-botoes"><button id="ra-add" type="button" class="primario">Adicionar raio</button><button id="ra-limpar" type="button">Apagar todos</button></div>
      <div id="ra-lista"></div>
      <p class="dica">População: soma dos setores do Censo 2022 cujo centro fica dentro do círculo (aproximado). Eleitores: locais de votação de 2026. Votos: eleição escolhida na aba Eleições.</p>`;
    const sl = document.getElementById('ra-km'), tx = document.getElementById('ra-km-txt');
    sl.addEventListener('input', () => { this.kmPadrao = +sl.value; tx.value = this.fmtKm(this.kmPadrao); });
    const doTexto = () => { const v = this.lerKm(tx.value); if (v) { this.kmPadrao = v; sl.value = Math.min(10, v); } tx.value = this.fmtKm(this.kmPadrao); };
    tx.addEventListener('change', doTexto);
    tx.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doTexto(); tx.blur(); } });
    document.getElementById('ra-nome').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.modoAdicionar(true); } });
    document.getElementById('ra-add').addEventListener('click', () => this.modoAdicionar(!this.adicionando));
    document.getElementById('ra-limpar').addEventListener('click', () => {
      if (this.raios.length > 1 && !confirm(`Apagar os ${this.raios.length} raios?`)) return;
      this.raios = []; this.sel = null; this.atualizar();
    });
  },

  modoAdicionar(on) {
    this.adicionando = on;
    document.getElementById('ra-add').textContent = on ? 'Clique no mapa… (cancelar)' : 'Adicionar raio';
    document.getElementById('mapa').classList.toggle('cursor-mira', on);
    if (on && App.ehCelular()) { App.recolherPainel(); App.aviso('Toque no mapa onde fica o centro do raio.', 3500); }
  },

  aoClicar(e) {
    if (!this.adicionando) return false;
    this.modoAdicionar(false);
    // o raio novo herda a aparência do último, para não precisar ajustar de novo
    const ult = this.raios[this.raios.length - 1], est = ult ? this.estiloDe(ult) : { ...this.ESTILO };
    const campoNome = document.getElementById('ra-nome'), nome = campoNome ? campoNome.value.trim() : '';
    const r = { id: this.seq++, lon: +e.lngLat.lng.toFixed(6), lat: +e.lngLat.lat.toFixed(6), km: this.kmPadrao, rotulo: nome, ...est,
      _ui: { aberto: true, numeros: true } };
    if (campoNome) campoNome.value = '';
    this.raios.forEach(x => { if (x._ui) x._ui.aberto = false; }); // fecha os outros para o novo aparecer inteiro
    this.raios.push(r); this.sel = r.id;
    if (App.ehCelular()) App.abrirFerramenta('raio');
    this.atualizar().then(() => {
      const el = document.querySelector(`.raio-item[data-id="${r.id}"]`);
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      if (!nome) { const inp = document.querySelector(`[data-rot="${r.id}"]`); if (inp) { inp.focus(); inp.select(); } }
    });
    return true;
  },

  async estatisticas(r) {
    const m = r.km * 1000, d = App.distM;
    const S = App.dados.setores.dados;
    let pes = 0, dom = 0, ido = 0, jov = 0, pp = 0;
    for (const s of S) { if (d(r.lon, r.lat, s[1], s[2]) <= m) { pes += s[3]; dom += s[4]; ido += s[5]; jov += s[6]; pp += s[7] + s[8]; } }
    // cidades vizinhas: quando o círculo passa da divisa, soma os setores de fora e separa por município
    const mun = [], V = App.dados.vizinhos;
    if (V && V.dados) {
      const por = {}, pesSP = pes, domSP = dom;
      for (const s of V.dados) {
        if (d(r.lon, r.lat, s[1], s[2]) > m) continue;
        const c = String(s[0]).slice(0, 7), o = por[c] || (por[c] = { pes: 0, dom: 0 });
        o.pes += s[3]; o.dom += s[4]; pes += s[3]; dom += s[4]; ido += s[5]; jov += s[6]; pp += s[7] + s[8];
      }
      const cods = Object.keys(por).filter(c => por[c].pes > 0 || por[c].dom > 0).sort((a, b) => por[b].pes - por[a].pes);
      if (cods.length) {
        if (pesSP > 0 || domSP > 0) mun.push({ nome: 'São Paulo (capital)', pes: pesSP, dom: domSP });
        cods.forEach(c => mun.push({ nome: (V.municipios && V.municipios[c]) || c, ...por[c] }));
      }
    }
    const el = App.modulos.eleicoes;
    if (!el.locais[2026]) el.locais[2026] = await App.carregarJSON(App.urlDados('eleicoes/locais_2026.json'));
    let eleitores = 0, nloc = 0;
    el.locais[2026].locais.forEach(l => { if (d(r.lon, r.lat, l[4], l[5]) <= m) { eleitores += l[6]; nloc++; } });
    let votos = null;
    const ev = el.dadosParaRaio();
    if (ev && ev.ativo && ev.A) {
      let va = 0, vv = 0, tA = 0, tV = 0;
      ev.locais.forEach((l, i) => { tA += ev.A[i]; tV += ev.validos[i]; if (d(r.lon, r.lat, l[4], l[5]) <= m) { va += ev.A[i]; vv += ev.validos[i]; } });
      votos = { titulo: ev.titulo, nome: ev.nomeA, va, vv, pct: vv ? va / vv * 100 : null, pctCidade: tV ? tA / tV * 100 : null };
    }
    const equip = App.dados.pontosRaio.map(c => ({ nome: c.nome, itens: c.pontos.filter(p => d(r.lon, r.lat, p[0], p[1]) <= m).map(p => p[2]) })).filter(x => x.itens.length);
    return { pes, dom, ido, jov, pp, eleitores, nloc, votos, equip, mun };
  },

  async atualizar() {
    this.desenhar();
    const lista = document.getElementById('ra-lista');
    if (!this.raios.length) { lista.innerHTML = ''; App.legenda.definir('raio', null); return; }
    const blocos = [], fmt = App.fmt;
    for (const [k, r] of this.raios.entries()) {
      const s = await this.estatisticas(r);
      r._s = s;
      const ui = r._ui || (r._ui = { aberto: false, numeros: true }), e = this.estiloDe(r);
      const nEquip = s.equip.reduce((a, x) => a + x.itens.length, 0);
      blocos.push(`<details class="raio-item ${r.id === this.sel ? 'selecionado' : ''}" data-id="${r.id}" data-sec="aberto" ${ui.aberto ? 'open' : ''}>
        <summary class="raio-cab"><span class="raio-bolinha" style="background:${e.cor}"></span>
          <span class="raio-tit"><strong>${App.esc(r.rotulo || 'Raio ' + (k + 1))}</strong><small>${this.fmtKm(r.km)} km · ${fmt.n(s.pes)} pessoas${s.mun.length ? ' (com vizinhas)' : ''}</small></span></summary>
        <div class="raio-corpo">
          <label>Nome <input type="text" data-rot="${r.id}" value="${App.esc(r.rotulo)}" placeholder="Raio ${k + 1}" maxlength="60"></label>
          <div class="ra-km-linha"><span>Distância</span><input type="range" data-km="${r.id}" min="0.2" max="10" step="0.1" value="${Math.min(10, r.km)}" aria-label="Distância">
            <input type="text" class="km-txt" data-km-txt="${r.id}" inputmode="decimal" value="${this.fmtKm(r.km)}" aria-label="Distância em km"><span>km</span></div>
          <details class="raio-sec" data-sec="numeros" ${ui.numeros ? 'open' : ''}><summary>População e eleitores</summary>
            <table class="tab">
              <tr><td>${s.mun.length ? 'População total' : 'População'} (Censo 2022)</td><td class="num">${fmt.n(s.pes)}</td></tr>
              ${s.mun.map(x => `<tr class="sub"><td>${App.esc(x.nome)}</td><td class="num">${fmt.n(x.pes)}</td></tr>`).join('')}
              <tr><td>${s.mun.length ? 'Domicílios no total' : 'Domicílios'}</td><td class="num">${fmt.n(s.dom)}</td></tr>
              ${s.mun.map(x => `<tr class="sub"><td>${App.esc(x.nome)}</td><td class="num">${fmt.n(x.dom)}</td></tr>`).join('')}
              <tr><td>Pessoas de 60 anos ou mais</td><td class="num">${fmt.pct(s.pes ? s.ido / s.pes * 100 : null)}</td></tr>
              <tr><td>Pessoas de 15 a 24 anos</td><td class="num">${fmt.pct(s.pes ? s.jov / s.pes * 100 : null)}</td></tr>
              <tr><td>Pessoas pretas e pardas</td><td class="num">${fmt.pct(s.pes ? s.pp / s.pes * 100 : null)}</td></tr>
              <tr><td>Eleitores${s.mun.length ? ' na capital' : ''} (${s.nloc} locais de votação)</td><td class="num">${fmt.n(s.eleitores)}</td></tr>
              ${s.votos ? `<tr><td>${App.esc(s.votos.nome)}, ${App.esc(s.votos.titulo)}</td><td class="num">${fmt.n(s.votos.va)} votos<br>${fmt.pct(s.votos.pct)} (cidade: ${fmt.pct(s.votos.pctCidade)})</td></tr>` : ''}
            </table>
            ${s.mun.length ? '<p class="dica">O círculo passa da divisa da cidade: população, domicílios e percentuais incluem as cidades vizinhas. Eleitores, votos e equipamentos contam só a capital.</p>' : ''}
          </details>
          <details class="raio-sec" data-sec="equip" ${ui.equip ? 'open' : ''}><summary>Equipamentos dentro do raio (${fmt.n(nEquip)})</summary>
            ${s.equip.length ? `<table class="tab">${s.equip.map(x => `<tr><td>${App.esc(x.nome)}</td><td class="num">${x.itens.length}</td></tr>`).join('')}</table>
              <details class="lista-nomes" data-sec="nomes" ${ui.nomes ? 'open' : ''}><summary>Ver nomes</summary>${s.equip.map(x => `<div class="dica" style="margin-top:6px"><strong>${App.esc(x.nome)}</strong></div><ul>${x.itens.slice(0, 60).map(n => `<li>${App.esc(n)}</li>`).join('')}${x.itens.length > 60 ? `<li>e mais ${x.itens.length - 60}</li>` : ''}</ul>`).join('')}</details>`
              : '<p class="dica">Nenhum dos equipamentos principais dentro do raio.</p>'}
          </details>
          <details class="raio-sec" data-sec="aparencia" ${ui.aparencia ? 'open' : ''}><summary>Aparência no mapa</summary><div class="ed">
            <div class="ed-linha"><label>Cor <input type="color" data-est="cor" data-id="${r.id}" value="${e.cor}"></label>
              <label class="ed-cresce">Preenchimento <input type="range" data-est="preenchimento" data-id="${r.id}" min="0" max="60" value="${Math.round(e.preenchimento * 100)}"></label></div>
            <div class="ed-linha"><label class="ed-cresce">Borda <input type="range" data-est="espessura" data-id="${r.id}" min="0" max="8" step="0.5" value="${e.espessura}"></label>
              <label>Traço <select data-est="traco" data-id="${r.id}">${[['continua', 'Contínuo'], ['tracejada', 'Tracejado'], ['pontilhada', 'Pontilhado']].map(([t, n]) => `<option value="${t}" ${e.traco === t ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
            <div class="ed-linha"><label><input type="checkbox" data-est="mostrar_nome" data-id="${r.id}" ${e.mostrar_nome ? 'checked' : ''}> Nome e distância</label>
              <label><input type="checkbox" data-est="mostrar_centro" data-id="${r.id}" ${e.mostrar_centro ? 'checked' : ''}> Ponto central</label></div>
            <div class="ed-linha"><button type="button" class="mini" data-est-todos="${r.id}">Usar esta aparência em todos os raios</button></div>
          </div></details>
          <div class="linha-botoes raio-rodape"><button type="button" class="mini" data-centrar="${r.id}">Ver no mapa</button><button type="button" class="mini perigo" data-rm="${r.id}">Apagar este raio</button></div>
        </div>
      </details>`);
    }
    const n = this.raios.length;
    lista.innerHTML = (n > 1 ? `<div class="ra-lista-cab"><span>${n} raios</span><span><button type="button" class="mini" data-todos="1">Abrir todos</button> <button type="button" class="mini" data-todos="0">Recolher todos</button></span></div>` : '') + blocos.join('');
    const achar = (id) => this.raios.find(x => x.id === +id);
    // guarda o que está aberto ou fechado, para continuar assim quando o painel for redesenhado
    lista.querySelectorAll('details[data-sec]').forEach(d => d.addEventListener('toggle', () => {
      const r = achar(d.closest('.raio-item').dataset.id); if (!r) return;
      r._ui = r._ui || {}; r._ui[d.dataset.sec] = d.open;
    }));
    lista.querySelectorAll('[data-todos]').forEach(b => b.addEventListener('click', () => {
      const abrir = b.dataset.todos === '1';
      lista.querySelectorAll('.raio-item').forEach(d => { d.open = abrir; });
    }));
    lista.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => { this.raios = this.raios.filter(r => r.id !== +b.dataset.rm); this.atualizar(); }));
    lista.querySelectorAll('[data-centrar]').forEach(b => b.addEventListener('click', () => {
      const r = achar(b.dataset.centrar), g = r.km / 111.2, gx = g / Math.cos(r.lat * Math.PI / 180);
      App.mapa.fitBounds([[r.lon - gx, r.lat - g], [r.lon + gx, r.lat + g]], { padding: 50, duration: 600 });
      App.recolherPainel();
    }));
    lista.querySelectorAll('[data-km]').forEach(i => {
      const r = achar(i.dataset.km), tx = lista.querySelector(`[data-km-txt="${r.id}"]`);
      i.addEventListener('input', () => { r.km = +i.value; tx.value = this.fmtKm(r.km); this.desenhar(); });
      i.addEventListener('change', () => { r.km = +i.value; this.sel = r.id; this.atualizar(); });
    });
    lista.querySelectorAll('[data-km-txt]').forEach(i => {
      const r = achar(i.dataset.kmTxt);
      const aplicar = () => { const v = this.lerKm(i.value); if (!v) { i.value = this.fmtKm(r.km); return; } if (v === r.km) return; r.km = v; this.sel = r.id; this.atualizar(); };
      i.addEventListener('change', aplicar);
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    });
    lista.querySelectorAll('[data-rot]').forEach(i => {
      const r = achar(i.dataset.rot);
      i.addEventListener('input', () => { r.rotulo = i.value; const t = i.closest('.raio-item').querySelector('.raio-tit strong'); t.textContent = i.value.trim() || 'Raio ' + (this.raios.indexOf(r) + 1); });
      i.addEventListener('change', () => { r.rotulo = i.value.trim(); this.desenhar(); this.legenda(); });
      i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
    });
    lista.querySelectorAll('[data-est]').forEach(i => i.addEventListener(i.type === 'checkbox' || i.tagName === 'SELECT' ? 'change' : 'input', () => {
      const r = achar(i.dataset.id), k = i.dataset.est;
      r[k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? (k === 'preenchimento' ? i.value / 100 : +i.value) : i.value;
      if (k === 'cor') i.closest('.raio-item').querySelector('.raio-bolinha').style.background = i.value;
      this.desenhar(); this.legenda();
    }));
    lista.querySelectorAll('[data-est-todos]').forEach(b => b.addEventListener('click', () => {
      const e = this.estiloDe(achar(b.dataset.estTodos));
      this.raios.forEach(x => Object.assign(x, e)); this.atualizar();
    }));
    lista.querySelectorAll('.raio-item').forEach(d => d.addEventListener('click', (ev) => {
      if (/INPUT|BUTTON|SELECT/.test(ev.target.tagName) || +d.dataset.id === this.sel) return;
      this.sel = +d.dataset.id; lista.querySelectorAll('.raio-item').forEach(x => x.classList.toggle('selecionado', +x.dataset.id === this.sel)); this.desenhar();
    }));
    this.legenda();
  },
  legenda() {
    if (!this.raios.length) { App.legenda.definir('raio', null); return; }
    App.legenda.definir('raio', { titulo: 'Raios', itens: this.raios.map((r, k) => {
      const e = this.estiloDe(r);
      return { cor: e.cor, rotulo: `${r.rotulo || 'Raio ' + (k + 1)}: raio de ${App.fmt.d(r.km)} km`, geoms: ['area'],
        estilo: { cor: e.cor, opacidade: Math.max(e.preenchimento, 0.02), padrao: e.preenchimento > 0 ? 'liso' : 'vazio', contorno: e.cor, contorno_largura: Math.max(1, e.espessura / 1.5) } };
    }) });
  },

  desenhar() {
    const m = App.mapa, rgb = h => App.hexParaRgb(h).slice(0, 3), escuro = h => rgb(h).map(v => Math.round(v * 0.55));
    const polys = this.raios.map((r, k) => ({ r, k, e: this.estiloDe(r), poly: turf.circle([r.lon, r.lat], r.km, { steps: 128, units: 'kilometers' }).geometry.coordinates }));
    // círculo e borda no próprio MapLibre (aceita traço tracejado e pontilhado); centro e nome no deck.gl, por cima
    const fc = { type: 'FeatureCollection', features: polys.map(d => ({ type: 'Feature', properties: { cor: d.e.cor, pre: d.e.preenchimento, esp: d.e.espessura, traco: d.e.traco }, geometry: { type: 'Polygon', coordinates: d.poly } })) };
    if (!m.getSource('raio-src')) {
      m.addSource('raio-src', { type: 'geojson', data: fc });
      m.addLayer({ id: 'raio-fundo', type: 'fill', source: 'raio-src', paint: { 'fill-color': ['get', 'cor'], 'fill-opacity': ['get', 'pre'] } });
      for (const [t, dash] of [['continua', null], ['tracejada', [3, 2]], ['pontilhada', [0.1, 2]]]) {
        const def = { id: 'raio-borda-' + t, type: 'line', source: 'raio-src', filter: ['==', ['get', 'traco'], t],
          layout: { 'line-join': 'round', 'line-cap': t === 'pontilhada' ? 'round' : 'butt' },
          paint: { 'line-color': ['get', 'cor'], 'line-width': ['get', 'esp'], 'line-opacity': 0.92 } };
        if (dash) def.paint['line-dasharray'] = dash;
        m.addLayer(def);
      }
    } else m.getSource('raio-src').setData(fc);
    const comNome = polys.filter(d => d.e.mostrar_nome), comCentro = polys.filter(d => d.e.mostrar_centro);
    App.deckLayers.raio = this.raios.length ? [
      new deck.ScatterplotLayer({ id: 'raio-centros', data: comCentro, getPosition: d => [d.r.lon, d.r.lat], getRadius: 5, radiusUnits: 'pixels', getFillColor: d => [...rgb(d.e.cor), 255],
        stroked: true, getLineColor: [255, 255, 255], lineWidthMinPixels: 1.5, updateTriggers: { getFillColor: [comCentro.map(d => d.e.cor).join()] } }),
      new deck.TextLayer({ id: 'raio-rotulos', data: comNome, getPosition: d => [d.r.lon, d.r.lat + d.r.km / 111.2], getText: d => `${d.r.rotulo || 'Raio ' + (d.k + 1)} · ${App.fmt.d(d.r.km)} km`,
        getSize: 12, getColor: d => [...escuro(d.e.cor), 255], getPixelOffset: [0, -10], characterSet: 'auto', fontWeight: 600, outlineWidth: 3, outlineColor: [255, 255, 255, 230], fontSettings: { sdf: true },
        fontFamily: 'system-ui, Segoe UI, Arial, sans-serif', updateTriggers: { getColor: [comNome.map(d => d.e.cor).join()], getText: [comNome.map(d => d.r.rotulo + d.r.km).join()] } }),
    ] : [];
    App.atualizarDeck();
  },

  estado() { return this.raios.map(r => ({ lon: r.lon, lat: r.lat, km: r.km, rotulo: r.rotulo, ...this.estiloDe(r) })); },
  aplicar(lista) { this.raios = (lista || []).map(r => ({ ...r, id: this.seq++, _ui: { aberto: false, numeros: true } })); this.sel = null; this.atualizar(); },
};
