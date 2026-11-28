// Exportação do mapa em imagem de alta resolução (JPG ou PNG), com título, legenda, escala,
// norte, fontes e, opcionalmente, a ficha dos raios na lateral ou embaixo do mapa.
App.modulos.exportar = {
  FORMATOS: {
    tela2: { nome: 'Tela atual, 2x', tela: 2 },
    tela3: { nome: 'Tela atual, 3x (alta qualidade)', tela: 3 },
    a4p: { nome: 'A4 deitado, 300 dpi (3508 × 2480)', w: 3508, h: 2480 },
    a4r: { nome: 'A4 em pé, 300 dpi (2480 × 3508)', w: 2480, h: 3508 },
    a3p: { nome: 'A3 deitado, 300 dpi (4961 × 3508)', w: 4961, h: 3508 },
    a3r: { nome: 'A3 em pé, 300 dpi (3508 × 4961)', w: 3508, h: 4961 },
    slide: { nome: 'Slide 16:9 (3840 × 2160)', w: 3840, h: 2160 },
    quadrado: { nome: 'Quadrado para redes (2160 × 2160)', w: 2160, h: 2160 },
    story: { nome: 'Story vertical (2160 × 3840)', w: 2160, h: 3840 },
  },
  ITENS_FICHA: [
    ['pes', 'População'], ['dom', 'Domicílios'], ['ido', '60 anos ou mais'], ['jov', '15 a 24 anos'],
    ['pp', 'Pretas e pardas'], ['eleitores', 'Eleitores'], ['votos', 'Votos do candidato'],
  ],
  PADRAO: {
    formato: 'tela3', arquivo: 'jpg', qualidade: 92, titulo: true, fontes: true, escala: true, norte: false, nota: '',
    legenda: true, legPos: 'ie', blocosFora: [],
    ficha: { ativa: true, pos: 'auto', itens: { pes: true, dom: true, ido: true, jov: true, pp: true, eleitores: false, votos: true },
      equipCont: true, equipNomes: true, nomesMax: 8, catsFora: [], raiosFora: [] },
  },
  FONTE: 'system-ui, "Segoe UI", Roboto, Arial, sans-serif',

  carregarOpcoes() {
    const s = App.lsGet('sampa.exportar', null) || {}, P = JSON.parse(JSON.stringify(this.PADRAO));
    const op = { ...P, ...s, ficha: { ...P.ficha, ...(s.ficha || {}), itens: { ...P.ficha.itens, ...((s.ficha || {}).itens || {}) } } };
    if (!this.FORMATOS[op.formato]) op.formato = P.formato;
    return op;
  },

  iniciar() {
    const g = id => document.getElementById(id);
    this.op = this.carregarOpcoes();
    g('exp-formato').innerHTML = Object.entries(this.FORMATOS).map(([k, f]) => `<option value="${k}">${f.nome}</option>`).join('');
    g('btn-exportar').addEventListener('click', () => this.abrir());
    g('exp-cancelar').addEventListener('click', () => g('modal-exportar').classList.add('oculto'));
    g('modal-exportar').addEventListener('keydown', e => { if (e.key === 'Escape') g('modal-exportar').classList.add('oculto'); });
    g('exp-qualidade').addEventListener('input', e => { g('exp-qualidade-v').textContent = e.target.value + '%'; });
    g('exp-arquivo').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.op.arquivo = b.dataset.v; this.sincronizarArquivo(); }));
    g('exp-legenda').addEventListener('change', () => this.sincronizarVisiveis());
    g('exp-ficha').addEventListener('change', () => this.sincronizarVisiveis());
    g('exp-equip-nomes').addEventListener('change', () => this.sincronizarVisiveis());
    g('exp-gerar').addEventListener('click', async () => {
      this.ler(); App.lsSet('sampa.exportar', this.op);
      g('modal-exportar').classList.add('oculto');
      await this.gerar(this.op);
    });
  },

  sincronizarArquivo() {
    const g = id => document.getElementById(id);
    g('exp-arquivo').querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.v === this.op.arquivo));
    g('exp-qualidade-l').classList.toggle('oculto', this.op.arquivo !== 'jpg');
    g('exp-gerar').textContent = this.op.arquivo === 'png' ? 'Gerar PNG' : 'Gerar JPG';
  },
  sincronizarVisiveis() {
    const g = id => document.getElementById(id);
    g('exp-legenda-opcoes').classList.toggle('oculto', !g('exp-legenda').checked);
    g('exp-ficha-opcoes').classList.toggle('oculto', !g('exp-ficha').checked);
    g('exp-nomes-max-l').classList.toggle('oculto', !g('exp-equip-nomes').checked);
  },

  // Monta as partes do formulário que dependem do mapa aberto (blocos da legenda, raios, tipos de equipamento)
  abrir() {
    const g = id => document.getElementById(id), op = this.op = this.carregarOpcoes();
    g('exp-formato').value = op.formato;
    g('exp-qualidade').value = op.qualidade; g('exp-qualidade-v').textContent = op.qualidade + '%';
    g('exp-titulo').checked = op.titulo; g('exp-fontes').checked = op.fontes; g('exp-escala').checked = op.escala; g('exp-norte').checked = op.norte;
    g('exp-nota').value = op.nota || '';
    g('exp-legenda').checked = op.legenda; g('exp-legpos').value = op.legPos;
    const blocos = App.legenda.chaves().filter(k => k !== 'raio');
    g('exp-blocos').innerHTML = blocos.length ? blocos.map(k => `<label class="check"><input type="checkbox" data-bloco="${k}" ${op.blocosFora.includes(k) ? '' : 'checked'}> ${App.esc(App.legenda.blocos[k].titulo)}</label>`).join('')
      : '<p class="dica">Nada ligado no mapa por enquanto.</p>';
    const raios = App.modulos.raio.raios, f = op.ficha;
    g('exp-ficha-vazio').classList.toggle('oculto', raios.length > 0);
    g('exp-ficha-tudo').classList.toggle('oculto', !raios.length);
    if (raios.length) {
      g('exp-ficha').checked = f.ativa; g('exp-ficha-pos').value = f.pos;
      g('exp-raios').innerHTML = raios.length > 1 ? `<div class="exp-sub">Quais raios</div>` + raios.map((r, k) => `<label class="check"><input type="checkbox" data-raio="${k}" ${f.raiosFora.includes(this.nomeRaio(r, k)) ? '' : 'checked'}> ${App.esc(this.nomeRaio(r, k))}</label>`).join('') : '';
      const temVotos = raios.some(r => r._s && r._s.votos);
      g('exp-itens').innerHTML = this.ITENS_FICHA.filter(([k]) => k !== 'votos' || temVotos).map(([k, n]) => `<label class="check"><input type="checkbox" data-item="${k}" ${f.itens[k] ? 'checked' : ''}> ${n}</label>`).join('');
      g('exp-equip-cont').checked = f.equipCont; g('exp-equip-nomes').checked = f.equipNomes; g('exp-nomes-max').value = String(f.nomesMax);
      const cont = {};
      raios.forEach(r => (r._s ? r._s.equip : []).forEach(e => { cont[e.nome] = (cont[e.nome] || 0) + e.itens.length; }));
      const cats = App.dados.pontosRaio.map(c => c.nome).filter(n => cont[n]);
      g('exp-cats').innerHTML = cats.length ? cats.map(n => `<label class="check"><input type="checkbox" data-cat="${App.esc(n)}" ${f.catsFora.includes(n) ? '' : 'checked'}> ${App.esc(n)} <span class="dica">${cont[n]}</span></label>`).join('')
        : '<p class="dica">Nenhum equipamento dentro dos raios.</p>';
    }
    this.sincronizarArquivo(); this.sincronizarVisiveis();
    g('modal-exportar').classList.remove('oculto');
    g('exp-formato').focus();
  },

  ler() {
    const g = id => document.getElementById(id), op = this.op, q = s => [...document.querySelectorAll(s)];
    Object.assign(op, {
      formato: g('exp-formato').value, qualidade: +g('exp-qualidade').value, titulo: g('exp-titulo').checked, fontes: g('exp-fontes').checked,
      escala: g('exp-escala').checked, norte: g('exp-norte').checked, nota: g('exp-nota').value.trim(), legenda: g('exp-legenda').checked, legPos: g('exp-legpos').value,
      blocosFora: q('[data-bloco]').filter(i => !i.checked).map(i => i.dataset.bloco),
    });
    const raios = App.modulos.raio.raios;
    if (raios.length) {
      const f = op.ficha;
      f.ativa = g('exp-ficha').checked; f.pos = g('exp-ficha-pos').value;
      q('[data-item]').forEach(i => { f.itens[i.dataset.item] = i.checked; });
      f.equipCont = g('exp-equip-cont').checked; f.equipNomes = g('exp-equip-nomes').checked;
      f.nomesMax = g('exp-nomes-max').value === 'todos' ? 'todos' : +g('exp-nomes-max').value;
      f.catsFora = q('[data-cat]').filter(i => !i.checked).map(i => i.dataset.cat);
      f.raiosFora = q('[data-raio]').filter(i => !i.checked).map(i => this.nomeRaio(raios[+i.dataset.raio], +i.dataset.raio));
    }
  },

  nomeRaio(r, k) { return r.rotulo || 'Raio ' + (k + 1); },

  fontes(op) {
    const f = new Set();
    App.modulos.camadas.ativas.forEach((_, id) => { const c = App.modulos.camadas.porId[id]; if (c) f.add(/CNES|Saúde/.test(c.fonte) ? 'CNES/Ministério da Saúde' : /INEP/.test(c.fonte) ? 'INEP' : /SP156/.test(c.fonte) ? 'SP156/Prefeitura de SP' : 'GeoSampa'); });
    if (App.modulos.eleicoes.cfg.ativo) f.add('TSE');
    const ca = App.modulos.calor.cfg;
    if (ca.tipo === 'indicador') f.add(ca.indicador === 'ipvs_grupo' ? 'Fundação Seade (IPVS) via GeoSampa' : 'IBGE, Censo 2022');
    if (ca.tipo === 'pontos') f.add(ca.fonte === 'sp156' ? 'SP156/Prefeitura de SP' : ca.fonte.startsWith('cat:') ? 'CNES, INEP e GeoSampa' : 'dados próprios');
    const raio = App.modulos.raio.raios.length, fi = op && op.ficha;
    if (raio && fi && fi.ativa) {
      const it = fi.itens;
      if (it.pes || it.dom || it.ido || it.jov || it.pp) f.add('IBGE, Censo 2022');
      if (it.eleitores || (it.votos && App.modulos.raio.raios.some(r => r._s && r._s.votos))) f.add('TSE');
      if (fi.equipCont || fi.equipNomes) { f.add('GeoSampa'); f.add('CNES/Ministério da Saúde'); f.add('INEP'); }
    } else if (raio) f.add('IBGE, Censo 2022');
    if (App.modulos.dados.conjuntos.some(c => c.visivel)) f.add('dados próprios');
    const base = App.MAPAS_BASE[App.estadoMapa.base];
    let txt = f.size ? 'Fontes: ' + [...f].join('; ') : '';
    if (base && base.attr) txt += (txt ? '  ·  ' : '') + 'Mapa base ' + base.attr;
    return txt;
  },

  // Espera os tiles carregarem e o mapa ficar parado por um instante
  async esperarMapa() {
    const m = App.mapa, t0 = Date.now(); let estavel = 0;
    await new Promise(r => setTimeout(r, 300));
    while (Date.now() - t0 < 25000) {
      m.triggerRepaint();
      await new Promise(r => setTimeout(r, 200));
      if (m.loaded() && m.areTilesLoaded()) { if (++estavel >= 4) break; } else estavel = 0;
    }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  },

  quebra(ctx, texto, larg, tam, peso) {
    ctx.font = `${peso} ${tam}px ${this.FONTE}`;
    const pal = String(texto).split(/\s+/), linhas = []; let l = '';
    for (const p of pal) { const t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > larg && l) { linhas.push(l); l = p; } else l = t; }
    if (l) linhas.push(l); return linhas;
  },

  // ---------- Ficha dos raios ----------
  // Linhas da ficha para uma largura de coluna; s = escala do texto, nmax = nomes por tipo de equipamento
  linhasFicha(ctx, op, u, larg, s, nmax) {
    const f = op.ficha, raios = App.modulos.raio.raios, out = [], fmt = App.fmt;
    const tT = 19 * u * s, tD = 14.5 * u * s, tN = 13 * u * s;
    const dado = (rot, val, sub) => {
      ctx.font = `600 ${tD}px ${this.FONTE}`; const wv = val ? ctx.measureText(val).width : 0;
      const ls = this.quebra(ctx, rot, Math.max(larg * 0.4, larg - wv - 12 * u), tD, 400);
      ls.forEach((t, i) => out.push({ tipo: 'dado', t, val: i ? '' : val, tam: tD, h: tD * 1.5 }));
      if (sub) this.quebra(ctx, sub, larg, tN * 0.95, 400).forEach(t => out.push({ tipo: 'nota', t, tam: tN * 0.95, h: tN * 1.4 }));
    };
    raios.forEach((r, k) => {
      const nome = this.nomeRaio(r, k);
      if (f.raiosFora.includes(nome) || !r._s) return;
      const st = r._s, pes = st.pes;
      if (out.length) out.push({ tipo: 'sep', h: 22 * u * s });
      this.quebra(ctx, nome, larg, tT, 700).forEach(t => out.push({ tipo: 'tit', t, tam: tT, h: tT * 1.3 }));
      out.push({ tipo: 'nota', t: `Raio de ${fmt.d(r.km)} km`, tam: tN, h: tN * 1.8 });
      const mun = st.mun || [], porMun = (k) => mun.map(x => `${x.nome.replace(' (capital)', '')}: ${fmt.n(x[k])}`).join(' · ');
      if (f.itens.pes) dado(mun.length ? 'População total (Censo 2022)' : 'População (Censo 2022)', fmt.n(pes), mun.length ? porMun('pes') : '');
      if (f.itens.dom) dado(mun.length ? 'Domicílios no total' : 'Domicílios', fmt.n(st.dom), mun.length ? porMun('dom') : '');
      if (f.itens.ido) dado('Pessoas de 60 anos ou mais', fmt.pct(pes ? st.ido / pes * 100 : null));
      if (f.itens.jov) dado('Pessoas de 15 a 24 anos', fmt.pct(pes ? st.jov / pes * 100 : null));
      if (f.itens.pp) dado('Pessoas pretas e pardas', fmt.pct(pes ? st.pp / pes * 100 : null));
      if (f.itens.eleitores) dado(`Eleitores em 2026${mun.length ? ' na capital' : ''} (${st.nloc} locais de votação)`, fmt.n(st.eleitores));
      if (f.itens.votos && st.votos) dado(`${st.votos.nome}, ${st.votos.titulo}`, fmt.pct(st.votos.pct), `${fmt.n(st.votos.va)} votos dentro do raio; na cidade toda, ${fmt.pct(st.votos.pctCidade)}`);
      const equip = st.equip.filter(e => !f.catsFora.includes(e.nome));
      const mostraNomes = f.equipNomes && nmax !== 0;
      if ((f.equipCont || mostraNomes) && equip.length) {
        out.push({ tipo: 'sec', t: 'Equipamentos dentro do raio', tam: tD * 0.92, h: tD * 2.2 });
        for (const e of equip) {
          dado(e.nome, f.equipCont ? fmt.n(e.itens.length) : '');
          if (mostraNomes) {
            const cont = new Map(); e.itens.forEach(n => cont.set(n, (cont.get(n) || 0) + 1));
            const nomes = [...cont.keys()].sort((a, b) => a.localeCompare(b, 'pt-BR')).map(n => cont.get(n) > 1 ? `${n} (${cont.get(n)})` : n);
            const lim = nmax === 'todos' ? nomes.length : nmax;
            nomes.slice(0, lim).forEach(n => this.quebra(ctx, n, larg - 14 * u, tN, 400).forEach((t, i) => out.push({ tipo: 'nome', t, marca: i === 0, tam: tN, h: tN * 1.38 })));
            if (nomes.length > lim) out.push({ tipo: 'nome', t: `e mais ${nomes.length - lim}`, cinza: true, tam: tN, h: tN * 1.38 });
            out.push({ tipo: 'esp', h: tN * 0.5 });
          }
        }
      }
    });
    return out;
  },
  altura(linhas) { return linhas.reduce((a, l) => a + l.h, 0); },
  // Distribui as linhas em colunas de altura colH; devolve null se não couber em ncol colunas
  colunas(linhas, colH, ncol) {
    const cols = [[]]; let y = 0;
    for (const l of linhas) {
      if (y + l.h > colH && cols[cols.length - 1].length) {
        if (cols.length >= ncol) return null;
        cols.push([]); y = 0;
        if (l.tipo === 'sep' || l.tipo === 'esp') continue;
      }
      cols[cols.length - 1].push(l); y += l.h;
    }
    return cols;
  },
  // Procura a maior letra e o maior número de nomes que cabem no espaço
  ajustarFicha(ctx, op, u, larg, maxH, ncol) {
    const n0 = op.ficha.nomesMax;
    const limites = n0 === 'todos' ? ['todos', 20, 8, 5, 3, 2, 1, 0] : [n0, 5, 3, 2, 1, 0].filter((v, i, a) => (i === 0 || v < n0) && a.indexOf(v) === i);
    for (const nmax of limites) for (const s of [1, 0.92, 0.84, 0.76, 0.68]) {
      const linhas = this.linhasFicha(ctx, op, u, larg, s, nmax), total = this.altura(linhas);
      if (ncol === 1) { if (total <= maxH) return { cols: [linhas], h: total, nmax, s }; continue; }
      let colH = Math.max(total / ncol, ...linhas.map(l => l.h));
      while (colH <= maxH) { const cols = this.colunas(linhas, colH, ncol); if (cols) return { cols, h: colH, nmax, s }; colH += 12 * u; }
    }
    // não coube nem com letra pequena e sem nomes: corta o fim
    const linhas = this.linhasFicha(ctx, op, u, larg, 0.68, 0), cols = []; let atual = [], y = 0;
    for (const l of linhas) { if (y + l.h > maxH - 24 * u) { cols.push(atual); atual = []; y = 0; if (cols.length >= ncol) break; } atual.push(l); y += l.h; }
    if (cols.length < ncol && atual.length) cols.push(atual);
    cols[cols.length - 1].push({ tipo: 'nota', t: 'Ficha cortada para caber. Use um formato maior ou desmarque itens.', tam: 12 * u, h: 18 * u });
    return { cols, h: maxH, nmax: -1, s: 0.68 };
  },
  desenharFicha(ctx, x, y, w, h, ajuste, larg, gap, u) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, h);
    const pad = 28 * u;
    ajuste.cols.forEach((col, ci) => {
      const x0 = x + pad + ci * (larg + gap); let yy = y + pad;
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      for (const l of col) {
        const meio = yy + l.h / 2;
        if (l.tipo === 'tit') { ctx.fillStyle = '#1d2330'; ctx.font = `700 ${l.tam}px ${this.FONTE}`; ctx.fillText(l.t, x0, meio); }
        else if (l.tipo === 'nota') { ctx.fillStyle = '#5b6474'; ctx.font = `400 ${l.tam}px ${this.FONTE}`; ctx.fillText(l.t, x0, meio); }
        else if (l.tipo === 'sec') { ctx.fillStyle = '#3b4cca'; ctx.font = `700 ${l.tam}px ${this.FONTE}`; ctx.fillText(l.t.toUpperCase(), x0, yy + l.h * 0.62); }
        else if (l.tipo === 'sep') { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x0, meio, larg, Math.max(1, u)); }
        else if (l.tipo === 'dado') {
          ctx.fillStyle = '#2b3242'; ctx.font = `400 ${l.tam}px ${this.FONTE}`; ctx.fillText(l.t, x0, meio);
          if (l.val) { ctx.font = `600 ${l.tam}px ${this.FONTE}`; ctx.fillStyle = '#1d2330'; const wv = ctx.measureText(l.val).width; ctx.fillText(l.val, x0 + larg - wv, meio); }
        } else if (l.tipo === 'nome') {
          ctx.fillStyle = l.cinza ? '#7a8292' : '#3d4555'; ctx.font = `400 ${l.tam}px ${this.FONTE}`;
          if (l.marca) { ctx.beginPath(); ctx.arc(x0 + 4 * u, meio, 2.2 * u, 0, 7); ctx.fill(); }
          ctx.fillText(l.t, x0 + 14 * u, meio);
        }
        yy += l.h;
      }
    });
  },

  // ---------- Geração ----------
  async gerar(op) {
    const g = id => document.getElementById(id), m = App.mapa;
    const F = this.FORMATOS[op.formato], wrap = g('mapa-wrap'), rect = wrap.getBoundingClientRect();
    const raio = App.modulos.raio;
    for (const r of raio.raios) if (!r._s) r._s = await raio.estatisticas(r);
    const comFicha = op.ficha.ativa && raio.raios.some((r, k) => !op.ficha.raiosFora.includes(this.nomeRaio(r, k)));
    // 1) tamanho final e lugar do mapa, da ficha e do rodapé
    const medir = document.createElement('canvas').getContext('2d');
    const fixo = !F.tela;
    let tw, th, mw, mh, W, H;
    if (F.tela) { W = Math.round(rect.width); H = Math.round(rect.height); mw = W * F.tela; mh = H * F.tela; tw = mw; th = mh; }
    else { tw = F.w; th = F.h; mw = tw; mh = th; }
    const deitado = F.tela ? rect.width >= rect.height : tw >= th;
    const pos = !comFicha ? null : op.ficha.pos === 'auto' ? (deitado ? 'lateral' : 'embaixo') : op.ficha.pos;
    let u = Math.min(tw, th) / 1000, ficha = null;
    const rodapeTxt = this.textoRodape(op);
    const rodape = () => rodapeTxt ? 24 * u + this.quebra(medir, rodapeTxt, tw - 24 * u, 13.5 * u, 400).length * 13.5 * u * 1.35 : 0;
    if (pos === 'lateral') {
      let pw = Math.round(Math.max(330 * u, Math.min(fixo ? tw * 0.36 : Infinity, 400 * u)));
      const topo = this.alturaTitulo(medir, op, tw, u), altF = th - topo - rodape();
      let larg = pw - 56 * u, gap = 0, aj = this.ajustarFicha(medir, op, u, larg, altF - 56 * u, 1);
      // se os nomes não couberem numa coluna, a ficha ganha uma segunda coluna
      const quer = op.ficha.equipNomes ? (op.ficha.nomesMax === 'todos' ? 3 : Math.min(3, op.ficha.nomesMax)) : 0;
      if (aj.nmax !== 'todos' && aj.nmax < quer) {
        const pw2 = Math.round(Math.min(fixo ? tw * 0.5 : Infinity, 780 * u)), gap2 = 36 * u, larg2 = (pw2 - 56 * u - gap2) / 2;
        const aj2 = this.ajustarFicha(medir, op, u, larg2, altF - 56 * u, 2);
        if (aj2.nmax === 'todos' || aj2.nmax > aj.nmax) { pw = pw2; larg = larg2; gap = gap2; aj = aj2; }
      }
      if (fixo) mw = tw - pw; else tw += pw;
      ficha = { x: tw - pw, y: topo, w: pw, h: altF, larg, gap, ajuste: aj };
    } else if (pos === 'embaixo') {
      const ncol = Math.max(1, Math.min(4, Math.floor(tw / (380 * u)))), gap = 40 * u;
      const larg = (tw - 56 * u - gap * (ncol - 1)) / ncol;
      const maxH = (fixo ? th * 0.48 : th * 0.8) - rodape();
      const aj = this.ajustarFicha(medir, op, u, larg, maxH - 56 * u, ncol);
      const ph = Math.round(aj.h + 56 * u + rodape());
      if (fixo) mh = th - ph; else th += ph;
      ficha = { x: 0, y: mh, w: tw, h: ph - rodape(), larg, gap, ajuste: aj };
    }
    if (fixo) { const area = rect.width * rect.height, asp = mw / mh; H = Math.round(Math.sqrt(area / asp)); W = Math.round(H * asp); }
    // 2) renderiza o mapa em blocos e junta tudo (a imagem pode passar do limite do WebGL)
    const BLOCO = 1600;
    const nx = Math.ceil(mw / BLOCO), ny = Math.ceil(mh / BLOCO);
    const bw = Math.max(50, Math.floor(W / nx)), bh = Math.max(50, Math.floor(H / ny));
    W = bw * nx; H = bh * ny;
    const pr = Math.max(mw / W, mh / H);
    const cobre = g('cobertura'); cobre.classList.remove('oculto');
    const antes = wrap.getAttribute('style') || '';
    const centro = m.getCenter(), zoom = m.getZoom();
    // guarda o devicePixelRatio original da janela para devolvê-lo exatamente como era
    const descDPR = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio');
    try {
      wrap.setAttribute('style', `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:25;flex:none`);
      m.resize(); m.jumpTo({ center: centro, zoom });
      App.atualizarRotulos(); App._exportando = true;
      const out = document.createElement('canvas'); out.width = tw; out.height = th;
      const ctx = out.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, tw, th);
      wrap.setAttribute('style', `position:fixed;left:0;top:0;width:${bw}px;height:${bh}px;z-index:25;flex:none`);
      m._maxCanvasSize = [4096, 4096];
      // o deck.gl divide o canvas com o MapLibre e segue o devicePixelRatio da janela: os dois precisam da mesma escala
      Object.defineProperty(window, 'devicePixelRatio', { get: () => pr, configurable: true });
      m.setPixelRatio(pr); m.resize();
      await new Promise(r => setTimeout(r, 400));
      if (m.getCanvas().width < Math.floor(bw * pr) - 2) throw new Error('o navegador não aceitou a resolução pedida; tente um formato menor');
      const mundo = 512 * Math.pow(2, zoom), mc = maplibregl.MercatorCoordinate.fromLngLat(centro);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const dx = (i + 0.5) * bw - W / 2, dy = (j + 0.5) * bh - H / 2;
        const c = new maplibregl.MercatorCoordinate(mc.x + dx / mundo, mc.y + dy / mundo).toLngLat();
        m.jumpTo({ center: c, zoom });
        await this.esperarMapa();
        const cv = m.getCanvas();
        const x1 = Math.round(i * mw / nx), x2 = Math.round((i + 1) * mw / nx), y1 = Math.round(j * mh / ny), y2 = Math.round((j + 1) * mh / ny);
        ctx.drawImage(cv, 0, 0, cv.width, cv.height, x1, y1, x2 - x1, y2 - y1);
      }
      // 3) molduras
      const mapa = { x: 0, y: 0, w: mw, h: mh, pr, zoom, lat: centro.lat, bearing: m.getBearing() };
      this.desenharMolduras(ctx, tw, th, u, op, mapa, ficha, pos);
      const png = op.arquivo === 'png';
      const blob = await new Promise(res => out.toBlob(res, png ? 'image/png' : 'image/jpeg', op.qualidade / 100));
      if (!blob) throw new Error('a imagem ficou grande demais para o navegador; tente um formato menor');
      if (op._entregar) op._entregar(blob); else App.baixarArquivo(blob, App.nomeArquivo(g('titulo-mapa').value) + (png ? '.png' : '.jpg'));
    } catch (e) {
      if (op._falhar) op._falhar(e); else App.aviso('Não consegui gerar a imagem: ' + e.message, 5000);
    } finally {
      App._exportando = false;
      wrap.setAttribute('style', antes);
      m._maxCanvasSize = [4096, 4096];
      if (descDPR) Object.defineProperty(window, 'devicePixelRatio', descDPR); else { try { delete window.devicePixelRatio; } catch (e) { /* ok */ } }
      // volta a seguir a escala da tela (sem valor fixo), para o MapLibre e o deck.gl usarem a mesma
      m._overridePixelRatio = null;
      m.resize(); m.jumpTo({ center: centro, zoom });
      App.atualizarRotulos();
      m.triggerRepaint();
      cobre.classList.add('oculto');
    }
  },

  textoRodape(op) {
    const partes = [];
    if (op.nota) partes.push(op.nota);
    if (op.fontes) { const f = this.fontes(op); if (f) partes.push(f); partes.push(`${App.marca.laboratorio ? App.marca.laboratorio + ' · ' : ''}${App.marca.nome}, ${new Date().toLocaleDateString('pt-BR')}`); }
    return partes.join('  ·  ');
  },
  alturaTitulo(ctx, op, tw, u) {
    const g = id => document.getElementById(id);
    const titulo = g('titulo-mapa').value.trim(), sub = g('exp-subtitulo').value.trim();
    if (!op.titulo || (!titulo && !sub)) return 0;
    const pad = 28 * u, tT = 38 * u, tS = 21 * u, larg = tw - 2 * pad;
    const lt = titulo ? this.quebra(ctx, titulo, larg, tT, 700) : [], ls = sub ? this.quebra(ctx, sub, larg, tS, 400) : [];
    return pad * 2 + lt.length * tT * 1.2 + (ls.length ? 6 * u + ls.length * tS * 1.3 : 0);
  },

  desenharMolduras(ctx, tw, th, u, op, mapa, ficha, pos) {
    const g = id => document.getElementById(id), FONTE = this.FONTE;
    const titulo = g('titulo-mapa').value.trim(), sub = g('exp-subtitulo').value.trim();
    if (ficha) {
      this.desenharFicha(ctx, ficha.x, ficha.y, ficha.w, ficha.h, ficha.ajuste, ficha.larg, ficha.gap, u);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      if (pos === 'lateral') ctx.fillRect(ficha.x, 0, Math.max(1, u * 1.2), th); else ctx.fillRect(0, ficha.y, tw, Math.max(1, u * 1.2));
    }
    const altT = this.alturaTitulo(ctx, op, tw, u);
    if (altT) {
      const pad = 28 * u, tT = 38 * u, tS = 21 * u, larg = tw - 2 * pad;
      const lt = titulo ? this.quebra(ctx, titulo, larg, tT, 700) : [], ls = sub ? this.quebra(ctx, sub, larg, tS, 400) : [];
      ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fillRect(0, 0, tw, altT);
      ctx.fillStyle = '#1d2330'; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; let y = pad;
      ctx.font = `700 ${tT}px ${FONTE}`; lt.forEach(l => { ctx.fillText(l, pad, y); y += tT * 1.2; });
      y += 6 * u; ctx.fillStyle = '#4a5262'; ctx.font = `400 ${tS}px ${FONTE}`; ls.forEach(l => { ctx.fillText(l, pad, y); y += tS * 1.3; });
    }
    const txt = this.textoRodape(op);
    let rodape = 0;
    if (txt) {
      const tF = 13.5 * u, pad = 12 * u, linhas = this.quebra(ctx, txt, tw - 2 * pad, tF, 400);
      rodape = pad * 2 + linhas.length * tF * 1.35;
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(0, th - rodape, tw, rodape);
      ctx.fillStyle = '#4a5262'; ctx.font = `400 ${tF}px ${FONTE}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
      linhas.forEach((l, i) => ctx.fillText(l, pad, th - rodape + pad + i * tF * 1.35));
    }
    // área útil do mapa para legenda, escala e norte
    const mg = 24 * u;
    const topo = mapa.y + altT + mg, baixo = Math.min(mapa.y + mapa.h, th - rodape) - mg;
    const esq = mapa.x + mg, dir = mapa.x + mapa.w - mg;
    const lp = op.legenda ? op.legPos : null, canto = lp === 'id' ? 'ie' : 'id';
    let altEscala = 0;
    if (op.escala) altEscala = this.desenharEscala(ctx, u, mapa, canto, esq, dir, baixo);
    if (op.norte) this.desenharNorte(ctx, u, mapa, canto, esq, dir, baixo - (altEscala ? altEscala + 10 * u : 0));
    if (lp) this.desenharLegenda(ctx, u, op, pos, lp, esq, dir, topo, baixo, mapa.w);
  },

  desenharEscala(ctx, u, mapa, canto, esq, dir, baixo) {
    const mpp = 40075016.686 * Math.cos(mapa.lat * Math.PI / 180) / (512 * Math.pow(2, mapa.zoom)) / mapa.pr;
    const alvo = mapa.w * 0.16 * mpp, p = Math.pow(10, Math.floor(Math.log10(alvo)));
    const metros = [1, 2, 5, 10].map(k => k * p).filter(v => v <= alvo).pop() || p;
    const comp = metros / mpp, rot = metros >= 1000 ? `${App.fmt.d(metros / 1000)} km` : `${Math.round(metros)} m`;
    const tF = 14 * u, padX = 12 * u, alt = 50 * u, larg = comp + 2 * padX;
    const x = canto === 'ie' ? esq : dir - larg, y = baixo - alt;
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, larg, alt, 6 * u); else ctx.rect(x, y, larg, alt); ctx.fill();
    ctx.fillStyle = '#1d2330'; ctx.font = `600 ${tF}px ${this.FONTE}`; ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(rot, x + padX, y + 8 * u);
    const by = y + alt - 17 * u, bh = 7 * u;
    ctx.fillStyle = '#1d2330'; ctx.fillRect(x + padX, by, comp / 2, bh);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + padX + comp / 2, by, comp / 2, bh);
    ctx.strokeStyle = '#1d2330'; ctx.lineWidth = Math.max(1, 1.4 * u); ctx.strokeRect(x + padX, by, comp, bh);
    return alt;
  },
  desenharNorte(ctx, u, mapa, canto, esq, dir, baixo) {
    const s = 46 * u, x = canto === 'ie' ? esq + s / 2 : dir - s / 2, y = baixo - s / 2;
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, 7); ctx.fill();
    ctx.rotate(-mapa.bearing * Math.PI / 180);
    ctx.fillStyle = '#1d2330'; ctx.beginPath(); ctx.moveTo(0, -s * 0.38); ctx.lineTo(s * 0.16, s * 0.02); ctx.lineTo(0, -s * 0.06); ctx.lineTo(-s * 0.16, s * 0.02); ctx.closePath(); ctx.fill();
    ctx.font = `700 ${13 * u}px ${this.FONTE}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('N', 0, s * 0.24);
    ctx.restore();
  },

  desenharLegenda(ctx, u, op, pos, lp, esq, dir, topo, baixo, mapaW) {
    const FONTE = this.FONTE;
    const blocos = App.legenda.chaves().filter(k => !op.blocosFora.includes(k) && !(k === 'raio' && pos)).map(k => App.legenda.blocos[k]);
    if (!blocos.length) return;
    const pad = 16 * u, tT = 16.5 * u, tI = 15 * u, sw = 17 * u, lin = tI * 1.55;
    // largura: a do texto mais comprido, entre 220 e 460 (ou 42% do mapa)
    let natural = 0;
    blocos.forEach(b => {
      ctx.font = `700 ${tT}px ${FONTE}`; natural = Math.max(natural, ctx.measureText(b.titulo).width + 2 * pad);
      ctx.font = `400 ${tI}px ${FONTE}`; (b.itens || []).forEach(i => { natural = Math.max(natural, ctx.measureText(i.rotulo).width + 2 * pad + sw + 10 * u); });
      if (b.gradiente) natural = Math.max(natural, 300 * u);
    });
    const larg = Math.min(Math.max(220 * u, natural + 4 * u), 460 * u, mapaW * 0.42);
    const conteudo = [];
    blocos.forEach((b, k) => {
      if (k) conteudo.push({ tipo: 'sep' });
      this.quebra(ctx, b.titulo, larg - 2 * pad, tT, 700).forEach(t => conteudo.push({ tipo: 'tit', t }));
      (b.itens || []).forEach(i => this.quebra(ctx, i.rotulo, larg - 2 * pad - sw - 10 * u, tI, 400).forEach((t, j) => conteudo.push({ tipo: 'item', t, cor: j ? null : i.cor, forma: i.forma, estilo: j ? null : i.estilo, geoms: i.geoms })));
      if (b.gradiente) conteudo.push({ tipo: 'grad', g: b.gradiente });
      if (b.nota) this.quebra(ctx, b.nota, larg - 2 * pad, tI * 0.9, 400).forEach(t => conteudo.push({ tipo: 'nota', t }));
    });
    const altura = conteudo.reduce((a, c) => a + (c.tipo === 'sep' ? 14 * u : c.tipo === 'tit' ? tT * 1.4 : c.tipo === 'grad' ? 34 * u : c.tipo === 'nota' ? tI * 1.3 : lin), 0) + 2 * pad;
    const x0 = lp === 'ie' || lp === 'se' ? esq : dir - larg;
    const y0 = lp === 'se' || lp === 'sd' ? topo : baixo - altura;
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = Math.max(1, u);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x0, y0, larg, altura, 10 * u); else ctx.rect(x0, y0, larg, altura); ctx.fill(); ctx.stroke();
    let y = y0 + pad; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    for (const c of conteudo) {
      if (c.tipo === 'sep') { ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(x0 + pad, y + 6 * u, larg - 2 * pad, Math.max(1, u)); y += 14 * u; continue; }
      if (c.tipo === 'tit') { ctx.fillStyle = '#1d2330'; ctx.font = `700 ${tT}px ${FONTE}`; ctx.fillText(c.t, x0 + pad, y + tT * 0.7); y += tT * 1.4; continue; }
      if (c.tipo === 'nota') { ctx.fillStyle = '#5b6474'; ctx.font = `400 ${tI * 0.9}px ${FONTE}`; ctx.fillText(c.t, x0 + pad, y + tI * 0.65); y += tI * 1.3; continue; }
      if (c.tipo === 'grad') {
        const gr = ctx.createLinearGradient(x0 + pad, 0, x0 + larg - pad, 0);
        c.g.cores.forEach((cor, i) => gr.addColorStop(i / (c.g.cores.length - 1), cor));
        ctx.fillStyle = gr; ctx.fillRect(x0 + pad, y + 2 * u, larg - 2 * pad, 12 * u);
        ctx.fillStyle = '#5b6474'; ctx.font = `400 ${tI * 0.9}px ${FONTE}`;
        ctx.fillText(c.g.min, x0 + pad, y + 24 * u); const w = ctx.measureText(c.g.max).width; ctx.fillText(c.g.max, x0 + larg - pad - w, y + 24 * u);
        y += 34 * u; continue;
      }
      if (c.estilo) App.simbolos.desenharAmostra(ctx, x0 + pad, y + lin / 2 - sw / 2, sw, sw, c.geoms, c.estilo, u * 1.6);
      else if (c.cor) {
        ctx.fillStyle = c.cor;
        if (c.forma === 'ponto') { ctx.beginPath(); ctx.arc(x0 + pad + sw / 2, y + lin / 2, sw / 2, 0, Math.PI * 2); ctx.fill(); }
        else if (c.forma === 'linha') ctx.fillRect(x0 + pad, y + lin / 2 - 2.5 * u, sw, 5 * u);
        else ctx.fillRect(x0 + pad, y + lin / 2 - sw / 2, sw, sw);
      }
      ctx.fillStyle = '#1d2330'; ctx.font = `400 ${tI}px ${FONTE}`; ctx.fillText(c.t, x0 + pad + sw + 10 * u, y + lin / 2);
      y += lin;
    }
  },
};
