// Desenho livre no mapa: caneta, linha, seta, retângulo, círculo, polígono, texto, spray e borracha.
// Os desenhos vão para a receita do mapa ("desenhos") e saem na exportação.
App.modulos.desenho = {
  itens: [], historico: [], refazer: [],
  ativo: false, ferramenta: 'caneta', seq: 1,
  temp: null, poli: null, ponteiros: new Set(),
  op: { cor: '#e53935', esp: 4, opac: 0.9, preench: 0.15, tamTexto: 18, spray: 22 },
  CORES: ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#3b4cca', '#8e24aa', '#1d2330', '#ffffff'],
  FERRAMENTAS: [['mover', 'Mover o mapa'], ['caneta', 'Caneta'], ['linha', 'Linha reta'], ['seta', 'Seta'], ['retangulo', 'Retângulo'],
    ['circulo', 'Círculo'], ['poligono', 'Polígono'], ['texto', 'Texto'], ['spray', 'Spray'], ['borracha', 'Borracha']],
  CAMADAS: ['desenho-preench', 'desenho-linha', 'desenho-spray'],

  iniciar() {
    const salvo = App.lsGet('sampa.desenho.op', null);
    if (salvo) Object.assign(this.op, salvo);
    document.getElementById('painel-desenho').innerHTML = `
      <p class="dica">Escolha uma ferramenta na barra que aparece sobre o mapa e desenhe com o dedo ou o mouse. Para mexer no mapa enquanto desenha: no computador, segure a barra de espaço e arraste (ou arraste com o botão direito) e use a roda do mouse para o zoom; no celular, use dois dedos. A ferramenta de mover (a primeira da barra) também deixa o mapa livre.</p>
      <div class="linha-botoes"><button id="de-comecar" class="primario" type="button">Começar a desenhar</button>
        <button id="de-limpar" type="button" class="perigo">Apagar todos</button></div>
      <div class="ed-linha"><label class="ed-cresce">Espessura <input type="range" id="de-esp" min="1" max="16" step="1"></label><span class="pop-valor" id="de-esp-v"></span></div>
      <div class="ed-linha"><label class="ed-cresce">Opacidade <input type="range" id="de-opac" min="10" max="100" step="5"></label><span class="pop-valor" id="de-opac-v"></span></div>
      <div class="ed-linha"><label class="ed-cresce">Preenchimento das formas <input type="range" id="de-pre" min="0" max="80" step="5"></label><span class="pop-valor" id="de-pre-v"></span></div>
      <div class="ed-linha"><label class="ed-cresce">Tamanho do texto <input type="range" id="de-tt" min="10" max="48" step="1"></label><span class="pop-valor" id="de-tt-v"></span></div>
      <div class="ed-linha"><label class="ed-cresce">Área do spray <input type="range" id="de-sp" min="8" max="60" step="2"></label><span class="pop-valor" id="de-sp-v"></span></div>
      <p class="dica" id="de-conta"></p>`;
    const liga = (id, k, fator, fmt) => {
      const el = document.getElementById(id), v = document.getElementById(id + '-v');
      const mostrar = () => { v.textContent = fmt(this.op[k]); };
      el.value = Math.round(this.op[k] * fator); mostrar();
      el.addEventListener('input', () => { this.op[k] = +el.value / fator; mostrar(); App.lsSet('sampa.desenho.op', this.op); this.sincronizarBarra(); });
    };
    liga('de-esp', 'esp', 1, v => v + ' px'); liga('de-opac', 'opac', 100, v => Math.round(v * 100) + '%');
    liga('de-pre', 'preench', 100, v => Math.round(v * 100) + '%'); liga('de-tt', 'tamTexto', 1, v => v + ' px'); liga('de-sp', 'spray', 1, v => v + ' px');
    document.getElementById('de-comecar').addEventListener('click', () => { this.comecar(); App.recolherPainel(); });
    document.getElementById('de-limpar').addEventListener('click', () => {
      if (!this.itens.length || !confirm('Apagar todos os desenhos deste mapa?')) return;
      this.guardar(); this.itens = []; this.atualizar();
    });

    // barra flutuante sobre o mapa
    const b = document.createElement('div');
    b.id = 'barra-desenho'; b.className = 'cartao oculto'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'Ferramentas de desenho');
    b.innerHTML = `<div class="bd-grupo">${this.FERRAMENTAS.map(([f, n]) => `<button type="button" class="bd-btn" data-f="${f}" title="${n}" aria-label="${n}"><span data-ico="d-${f}"></span></button>`).join('')}</div>
      <div class="bd-grupo bd-cores">${this.CORES.map(c => `<button type="button" class="bd-cor" data-cor="${c}" style="background:${c}" title="Cor ${c}" aria-label="Cor ${c}"></button>`).join('')}
        <label class="bd-cor bd-cor-livre" title="Outra cor"><input type="color" aria-label="Outra cor"></label></div>
      <div class="bd-grupo"><label class="bd-esp" title="Espessura"><input type="range" min="1" max="16" step="1" aria-label="Espessura"></label>
        <button type="button" class="bd-btn" data-acao="desfazer" title="Desfazer" aria-label="Desfazer"><span data-ico="d-desfazer"></span></button>
        <button type="button" class="bd-btn" data-acao="refazer" title="Refazer" aria-label="Refazer"><span data-ico="d-refazer"></span></button>
        <button type="button" class="bd-texto oculto" data-acao="fechar-poligono">Fechar polígono</button>
        <button type="button" class="bd-texto primario" data-acao="sair"><span data-ico="d-ok"></span> Pronto</button></div>`;
    document.getElementById('mapa-wrap').appendChild(b);
    App.preencherIcones(b);
    b.querySelectorAll('[data-f]').forEach(x => x.addEventListener('click', () => this.escolher(x.dataset.f)));
    b.querySelectorAll('[data-cor]').forEach(x => x.addEventListener('click', () => { this.op.cor = x.dataset.cor; this.salvarOp(); }));
    b.querySelector('input[type=color]').addEventListener('input', (e) => { this.op.cor = e.target.value; this.salvarOp(); });
    b.querySelector('.bd-esp input').addEventListener('input', (e) => { this.op.esp = +e.target.value; this.salvarOp(); const el = document.getElementById('de-esp'); el.value = this.op.esp; el.dispatchEvent(new Event('input')); });
    b.querySelector('[data-acao=desfazer]').addEventListener('click', () => this.desfazer());
    b.querySelector('[data-acao=refazer]').addEventListener('click', () => this.refazerUm());
    b.querySelector('[data-acao=fechar-poligono]').addEventListener('click', () => this.fecharPoligono());
    b.querySelector('[data-acao=sair]').addEventListener('click', () => this.parar());
    this.barra = b;
    this.sincronizarBarra();

    // eventos de ponteiro no mapa (mouse, dedo e caneta)
    const cont = App.mapa.getCanvasContainer();
    cont.addEventListener('pointerdown', (e) => this.aoBaixar(e));
    window.addEventListener('pointermove', (e) => this.aoMover(e));
    window.addEventListener('pointerup', (e) => this.aoSoltar(e));
    window.addEventListener('pointercancel', (e) => { this.ponteiros.delete(e.pointerId); this.cancelarTraco(); });
    cont.addEventListener('dblclick', (e) => { if (this.ativo && this.ferramenta === 'poligono') { e.preventDefault(); e.stopPropagation(); this.fecharPoligono(); } }, true);
    // Mover o mapa sem sair do desenho: espaço + arrastar, botão direito, roda do mouse ou dois dedos.
    // O arrasto do mapa com o botão esquerdo (e com um dedo) só é bloqueado enquanto uma ferramenta de desenho está ativa.
    const mapaEl = document.getElementById('mapa');
    mapaEl.addEventListener('mousedown', (e) => { if (this.ocupado() && e.button === 0 && !this.espaco && !(e.target.closest && e.target.closest('.maplibregl-ctrl'))) e.stopPropagation(); }, true);
    ['touchstart', 'touchmove'].forEach(ev => mapaEl.addEventListener(ev, (e) => { if (this.ocupado() && e.touches.length === 1 && !(e.target.closest && e.target.closest('.maplibregl-ctrl'))) e.stopPropagation(); }, { capture: true, passive: true }));
    cont.addEventListener('contextmenu', (e) => { if (this.ativo) e.preventDefault(); });
    const campo = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName);
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && this.ocupado() && !campo()) { e.preventDefault(); if (!this.espaco) { this.espaco = true; this.cursor(); } }
    });
    document.addEventListener('keyup', (e) => { if (e.code === 'Space' && this.espaco) { e.preventDefault(); this.espaco = false; this.cursor(); } });
    window.addEventListener('blur', () => { if (this.espaco) { this.espaco = false; this.cursor(); } });
    document.addEventListener('keydown', (e) => {
      if (!this.ativo || campo()) return;
      if (e.key === 'Escape') { if (this.poli) { this.poli = null; this.desenharTemp(); } else this.parar(); }
      else if (e.key === 'Enter' && this.poli) this.fecharPoligono();
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? this.refazerUm() : this.desfazer(); }
    });
  },

  salvarOp() { App.lsSet('sampa.desenho.op', this.op); this.sincronizarBarra(); },
  sincronizarBarra() {
    const b = this.barra; if (!b) return;
    b.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('sel', x.dataset.f === this.ferramenta));
    b.querySelectorAll('[data-cor]').forEach(x => x.classList.toggle('sel', x.dataset.cor.toLowerCase() === this.op.cor.toLowerCase()));
    const livre = b.querySelector('.bd-cor-livre'); livre.classList.toggle('sel', !this.CORES.includes(this.op.cor.toLowerCase()));
    livre.querySelector('input').value = this.op.cor; livre.style.background = this.CORES.includes(this.op.cor.toLowerCase()) ? '' : this.op.cor;
    b.querySelector('.bd-esp input').value = this.op.esp;
    b.querySelector('[data-acao=desfazer]').disabled = !this.historico.length;
    b.querySelector('[data-acao=refazer]').disabled = !this.refazer.length;
    b.querySelector('[data-acao=fechar-poligono]').classList.toggle('oculto', !(this.poli && this.poli.ll.length >= 3));
  },

  // ---------- modo de desenho ----------
  comecar() {
    if (this.ativo) return;
    this.ativo = true;
    App.modulos.raio.modoAdicionar && App.modulos.raio.adicionando && App.modulos.raio.modoAdicionar(false);
    this.barra.classList.remove('oculto');
    document.body.classList.add('desenhando');
    this.escolher(this.ferramenta === 'mover' ? 'caneta' : this.ferramenta);
    const bt = document.getElementById('de-comecar'); bt.textContent = 'Desenhando… (parar)';
    App.aviso(App.ehCelular() || matchMedia('(hover: none)').matches ? 'Para mexer no mapa enquanto desenha, use dois dedos.' : 'Para mexer no mapa enquanto desenha: segure a barra de espaço e arraste, ou arraste com o botão direito. A roda do mouse dá zoom.', 5000);
  },
  parar() {
    if (!this.ativo) return;
    if (this.poli && this.poli.ll.length >= 3) this.fecharPoligono();
    this.poli = null; this.temp = null; this.fecharTexto(true);
    this.ativo = false;
    this.barra.classList.add('oculto');
    document.body.classList.remove('desenhando');
    const m = App.mapa; m.dragPan.enable(); m.doubleClickZoom.enable(); m.boxZoom.enable();
    this.espaco = false; this.panManual = null; this.cursor();
    document.getElementById('de-comecar').textContent = 'Começar a desenhar';
    this.desenharTemp();
  },
  ocupado() { return this.ativo && this.ferramenta !== 'mover'; },
  escolher(f) {
    if (this.poli && f !== 'poligono') { if (this.poli.ll.length >= 3) this.fecharPoligono(); else this.poli = null; }
    this.ferramenta = f;
    const m = App.mapa, mover = f === 'mover';
    m.dragPan.enable();
    if (mover) m.doubleClickZoom.enable(); else m.doubleClickZoom.disable();
    m.boxZoom.disable();
    this.cursor(); this.sincronizarBarra(); this.desenharTemp();
  },
  // cursor do mouse conforme a ferramenta (por classe, para não ser trocado pela mãozinha do mapa)
  cursor() {
    const el = document.getElementById('mapa'); if (!el) return;
    el.classList.remove('cur-mira', 'cur-borracha', 'cur-texto', 'cur-mao', 'cur-mao-arrasta');
    if (!this.ativo || this.ferramenta === 'mover') return;
    if (this.panManual) el.classList.add('cur-mao-arrasta');
    else if (this.espaco) el.classList.add('cur-mao');
    else el.classList.add(this.ferramenta === 'borracha' ? 'cur-borracha' : this.ferramenta === 'texto' ? 'cur-texto' : 'cur-mira');
  },

  ponto(e) {
    const r = App.mapa.getCanvasContainer().getBoundingClientRect();
    const p = [e.clientX - r.left, e.clientY - r.top], ll = App.mapa.unproject(p);
    return { p, ll: [+ll.lng.toFixed(6), +ll.lat.toFixed(6)] };
  },

  aoBaixar(e) {
    if (!this.ocupado()) return;
    if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) { e.preventDefault(); this.panManual = { x: e.clientX, y: e.clientY, id: e.pointerId }; this.cursor(); return; }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.espaco) return; // espaço segurado: o próprio mapa arrasta
    if (e.target.closest && e.target.closest('.maplibregl-ctrl')) return;
    this.ponteiros.add(e.pointerId);
    if (this.ponteiros.size > 1) { this.cancelarTraco(); return; } // dois dedos: zoom do mapa
    e.preventDefault();
    const { p, ll } = this.ponto(e), f = this.ferramenta;
    this.fecharTexto(true);
    if (f === 'borracha') { this.temp = { tipo: 'borracha' }; this.apagarEm(p); return; }
    if (f === 'texto') { this.abrirTexto(p, ll); return; }
    if (f === 'poligono') { this.temp = { tipo: 'poligono-toque', p0: p }; return; }
    this.temp = { tipo: f, p0: p, ll0: ll, pts: [p], ll: [ll], p1: p, ll1: ll };
    if (f === 'spray') { this.borrifar(p); this.temp.timer = setInterval(() => this.borrifar(this.temp && this.temp.p1), 40); }
    this.desenharTemp();
  },

  aoMover(e) {
    if (this.panManual && e.pointerId === this.panManual.id) {
      App.mapa.panBy([this.panManual.x - e.clientX, this.panManual.y - e.clientY], { duration: 0 });
      this.panManual.x = e.clientX; this.panManual.y = e.clientY; return;
    }
    if (!this.ocupado()) return;
    if (this.ferramenta === 'poligono' && this.poli && e.pointerType === 'mouse' && !this.temp) { this.poli.cursor = this.ponto(e).ll; this.desenharTemp(); return; }
    const t = this.temp; if (!t || !this.ponteiros.has(e.pointerId)) return;
    const { p, ll } = this.ponto(e);
    if (t.tipo === 'borracha') { this.apagarEm(p); return; }
    if (t.tipo === 'poligono-toque') return;
    t.p1 = p; t.ll1 = ll;
    if (t.tipo === 'caneta') {
      const u = t.pts[t.pts.length - 1];
      if (Math.hypot(p[0] - u[0], p[1] - u[1]) >= 2.5) { t.pts.push(p); t.ll.push(ll); }
    }
    this.desenharTemp();
  },

  aoSoltar(e) {
    if (this.panManual && e.pointerId === this.panManual.id) { this.panManual = null; this.cursor(); return; }
    if (!this.ponteiros.has(e.pointerId)) return;
    this.ponteiros.delete(e.pointerId);
    const t = this.temp; this.temp = null;
    if (!t || !this.ocupado()) return;
    if (t.timer) clearInterval(t.timer);
    if (t.tipo === 'borracha') return;
    if (t.tipo === 'poligono-toque') { const q = this.ponto(e); if (Math.hypot(q.p[0] - t.p0[0], q.p[1] - t.p0[1]) < 12) this.addVertice(q); return; }
    const d = Math.hypot(t.p1[0] - t.p0[0], t.p1[1] - t.p0[1]);
    const base = { cor: this.op.cor, esp: this.op.esp, opac: this.op.opac };
    let item = null;
    if (t.tipo === 'caneta' && t.pts.length >= 2) {
      const idx = this.simplificar(t.pts, 0.8);
      item = this.feicao('caneta', { type: 'LineString', coordinates: idx.map(i => t.ll[i]) }, base);
    } else if ((t.tipo === 'linha' || t.tipo === 'seta') && d > 4) {
      item = this.feicao(t.tipo, { type: 'LineString', coordinates: [t.ll0, t.ll1] }, base);
    } else if (t.tipo === 'retangulo' && d > 4) {
      item = this.feicao('retangulo', { type: 'Polygon', coordinates: [this.cantos(t.p0, t.p1)] }, { ...base, preench: this.op.preench });
    } else if (t.tipo === 'circulo' && d > 4) {
      const raio = App.distM(t.ll0[0], t.ll0[1], t.ll1[0], t.ll1[1]);
      item = this.feicao('circulo', this.circulo(t.ll0, raio), { ...base, preench: this.op.preench, centro: t.ll0, raio_m: Math.round(raio) });
    } else if (t.tipo === 'spray' && t.ll.length > 1) {
      item = this.feicao('spray', { type: 'MultiPoint', coordinates: t.ll.slice(1) }, { ...base, r: Math.max(1.2, Math.round(this.op.esp * 0.45 * 10) / 10) });
    }
    if (item) this.adicionar(item); else this.desenharTemp();
  },

  cancelarTraco() { if (this.temp && this.temp.timer) clearInterval(this.temp.timer); this.temp = null; this.desenharTemp(); },

  borrifar(p) {
    const t = this.temp; if (!t || !p) return;
    const R = this.op.spray, n = Math.max(6, Math.round(R / 2.5));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 2 * Math.PI, r = R * Math.sqrt(Math.random());
      const ll = App.mapa.unproject([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]);
      t.ll.push([+ll.lng.toFixed(6), +ll.lat.toFixed(6)]);
    }
    this.desenharTemp();
  },

  addVertice({ p, ll }) {
    if (!this.poli) this.poli = { pts: [], ll: [] };
    const P = this.poli;
    if (P.pts.length >= 3) { const a = App.mapa.project(P.ll[0]); if (Math.hypot(p[0] - a.x, p[1] - a.y) < 14) { this.fecharPoligono(); return; } }
    P.pts.push(p); P.ll.push(ll);
    this.sincronizarBarra(); this.desenharTemp();
  },
  fecharPoligono() {
    const P = this.poli; this.poli = null;
    if (P) { const pr = P.ll.map(c => App.mapa.project(c)); P.ll = P.ll.filter((c, i) => i === 0 || Math.hypot(pr[i].x - pr[i - 1].x, pr[i].y - pr[i - 1].y) > 4); }
    if (P && P.ll.length >= 3) this.adicionar(this.feicao('poligono', { type: 'Polygon', coordinates: [[...P.ll, P.ll[0]]] }, { cor: this.op.cor, esp: this.op.esp, opac: this.op.opac, preench: this.op.preench }));
    else this.desenharTemp();
    this.sincronizarBarra();
  },

  abrirTexto(p, ll) {
    const caixa = document.createElement('div');
    caixa.className = 'cartao de-texto';
    caixa.innerHTML = `<input type="text" maxlength="80" placeholder="Escreva e aperte Enter" aria-label="Texto do desenho"><button type="button" class="mini primario">OK</button>`;
    const wrap = document.getElementById('mapa-wrap');
    caixa.style.left = Math.min(p[0], wrap.clientWidth - 230) + 'px'; caixa.style.top = Math.max(4, p[1] - 18) + 'px';
    wrap.appendChild(caixa);
    const inp = caixa.querySelector('input');
    this.textoAberto = { caixa, inp, ll };
    caixa.querySelector('button').addEventListener('click', () => this.fecharTexto(true));
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.fecharTexto(true); } else if (e.key === 'Escape') { inp.value = ''; this.fecharTexto(false); } e.stopPropagation(); });
    setTimeout(() => inp.focus(), 30);
  },
  fecharTexto(salvar) {
    const T = this.textoAberto; if (!T) return;
    this.textoAberto = null;
    const txt = T.inp.value.trim(); T.caixa.remove();
    if (txt && salvar) this.adicionar(this.feicao('texto', { type: 'Point', coordinates: T.ll }, { cor: this.op.cor, opac: this.op.opac, texto: txt, tam: this.op.tamTexto }));
  },

  apagarEm(p) {
    const m = App.mapa, ids = new Set(), tol = 8;
    const camadas = this.CAMADAS.filter(l => m.getLayer(l));
    if (camadas.length) m.queryRenderedFeatures([[p[0] - tol, p[1] - tol], [p[0] + tol, p[1] + tol]], { layers: camadas }).forEach(f => ids.add(f.properties.id));
    const pk = App.overlay.pickObject({ x: p[0], y: p[1], radius: 6, layerIds: ['desenho-textos'] });
    if (pk && pk.object) ids.add(pk.object.properties.id);
    if (!ids.size) return;
    this.guardar(); this.itens = this.itens.filter(it => !ids.has(it.properties.id)); this.atualizar();
  },

  // ---------- geometria ----------
  feicao(tipo, geometry, props) { return { type: 'Feature', geometry, properties: { id: 'd' + Date.now().toString(36) + (this.seq++), tipo, ...props } }; },
  cantos(a, b) {
    const pts = [[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]], [a[0], a[1]]];
    return pts.map(q => { const ll = App.mapa.unproject(q); return [+ll.lng.toFixed(6), +ll.lat.toFixed(6)]; });
  },
  circulo(c, raio) {
    const n = 72, R = 6371008.8, la = c[1] * Math.PI / 180, out = [];
    for (let i = 0; i <= n; i++) {
      const a = 2 * Math.PI * i / n, dy = raio * Math.cos(a), dx = raio * Math.sin(a);
      out.push([+(c[0] + (dx / (R * Math.cos(la))) * 180 / Math.PI).toFixed(6), +(c[1] + (dy / R) * 180 / Math.PI).toFixed(6)]);
    }
    return { type: 'Polygon', coordinates: [out] };
  },
  // Ramer-Douglas-Peucker em pixels; devolve os índices mantidos
  simplificar(pts, tol) {
    if (pts.length < 3) return pts.map((_, i) => i);
    const manter = new Uint8Array(pts.length); manter[0] = manter[pts.length - 1] = 1;
    const pilha = [[0, pts.length - 1]];
    while (pilha.length) {
      const [a, b] = pilha.pop(); let dm = 0, im = -1;
      const [x1, y1] = pts[a], [x2, y2] = pts[b], L = Math.hypot(x2 - x1, y2 - y1) || 1e-9;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((x2 - x1) * (y1 - pts[i][1]) - (x1 - pts[i][0]) * (y2 - y1)) / L; if (d > dm) { dm = d; im = i; } }
      if (dm > tol) { manter[im] = 1; pilha.push([a, im], [im, b]); }
    }
    return [...manter.keys()].filter(i => manter[i]);
  },
  // ponta da seta: triângulo em coordenadas do mapa, proporcional ao comprimento (limitado em pixels)
  pontaSeta(f) {
    const [a, b] = f.geometry.coordinates, m = App.mapa;
    const pa = m.project(a), pb = m.project(b), L = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    if (L < 1) return null;
    const tam = Math.min(Math.max(10, f.properties.esp * 3.2), L * 0.45), ux = (pb.x - pa.x) / L, uy = (pb.y - pa.y) / L;
    const base = [pb.x - ux * tam, pb.y - uy * tam], larg = tam * 0.55;
    const q = [[pb.x, pb.y], [base[0] - uy * larg, base[1] + ux * larg], [base[0] + uy * larg, base[1] - ux * larg], [pb.x, pb.y]]
      .map(p => { const ll = m.unproject(p); return [ll.lng, ll.lat]; });
    return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [q] }, properties: { id: f.properties.id, tipo: 'ponta', cor: f.properties.cor, preench: f.properties.opac, opac: 0, esp: 0 } };
  },

  // ---------- histórico ----------
  guardar() { this.historico.push(this.itens.slice()); if (this.historico.length > 60) this.historico.shift(); this.refazer = []; },
  adicionar(item) {
    if (item.properties.tipo === 'seta') item.properties.ponta = this.pontaSeta(item).geometry.coordinates;
    this.guardar(); this.itens.push(item); this.atualizar();
  },
  desfazer() { if (!this.historico.length) return; this.refazer.push(this.itens); this.itens = this.historico.pop(); this.atualizar(); },
  refazerUm() { if (!this.refazer.length) return; this.historico.push(this.itens); this.itens = this.refazer.pop(); this.atualizar(); },

  // ---------- desenho no mapa ----------
  colecao(extra) {
    const fs = [];
    for (const f of this.itens) {
      fs.push(f);
      if (f.properties.tipo === 'seta' && f.properties.ponta) fs.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: f.properties.ponta }, properties: { id: f.properties.id, tipo: 'ponta', cor: f.properties.cor, preench: f.properties.opac, opac: 0, esp: 0 } });
    }
    return { type: 'FeatureCollection', features: fs.filter(f => f.properties.tipo !== 'texto').concat(extra || []) };
  },
  garantirCamadas() {
    const m = App.mapa;
    if (m.getSource('desenho-src')) return;
    m.addSource('desenho-src', { type: 'geojson', data: this.colecao() });
    m.addLayer({ id: 'desenho-preench', type: 'fill', source: 'desenho-src', filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['>', ['coalesce', ['get', 'preench'], 0], 0]],
      paint: { 'fill-color': ['get', 'cor'], 'fill-opacity': ['coalesce', ['get', 'preench'], 0] } });
    m.addLayer({ id: 'desenho-linha', type: 'line', source: 'desenho-src', filter: ['all', ['in', ['geometry-type'], ['literal', ['LineString', 'Polygon']]], ['!=', ['get', 'tipo'], 'ponta']],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': ['get', 'cor'], 'line-width': ['get', 'esp'], 'line-opacity': ['get', 'opac'] } });
    m.addLayer({ id: 'desenho-spray', type: 'circle', source: 'desenho-src', filter: ['==', ['get', 'tipo'], 'spray'],
      paint: { 'circle-color': ['get', 'cor'], 'circle-radius': ['get', 'r'], 'circle-opacity': ['get', 'opac'] } });
  },
  desenharTemp() {
    if (!App.mapa) return;
    this.garantirCamadas();
    const extra = [], t = this.temp, base = { cor: this.op.cor, esp: this.op.esp, opac: this.op.opac, id: '_temp' };
    if (t && t.ll) {
      if (t.tipo === 'caneta' && t.ll.length > 1) extra.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: t.ll }, properties: { ...base, tipo: 'caneta' } });
      else if ((t.tipo === 'linha' || t.tipo === 'seta') && t.ll1) {
        const f = { type: 'Feature', geometry: { type: 'LineString', coordinates: [t.ll0, t.ll1] }, properties: { ...base, tipo: t.tipo } };
        extra.push(f); if (t.tipo === 'seta') { const pt = this.pontaSeta(f); if (pt) extra.push(pt); }
      } else if (t.tipo === 'retangulo') extra.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [this.cantos(t.p0, t.p1)] }, properties: { ...base, tipo: 'retangulo', preench: this.op.preench } });
      else if (t.tipo === 'circulo') extra.push({ type: 'Feature', geometry: this.circulo(t.ll0, App.distM(t.ll0[0], t.ll0[1], t.ll1[0], t.ll1[1])), properties: { ...base, tipo: 'circulo', preench: this.op.preench } });
      else if (t.tipo === 'spray' && t.ll.length > 1) extra.push({ type: 'Feature', geometry: { type: 'MultiPoint', coordinates: t.ll.slice(1) }, properties: { ...base, tipo: 'spray', r: Math.max(1.2, this.op.esp * 0.45) } });
    }
    if (this.poli && this.poli.ll.length) {
      const cs = this.poli.cursor ? [...this.poli.ll, this.poli.cursor] : this.poli.ll;
      if (cs.length > 1) extra.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: cs }, properties: { ...base, tipo: 'poligono' } });
      extra.push({ type: 'Feature', geometry: { type: 'MultiPoint', coordinates: this.poli.ll }, properties: { ...base, tipo: 'spray', r: Math.max(3, this.op.esp * 0.9) } });
    }
    App.mapa.getSource('desenho-src').setData(this.colecao(extra));
  },
  atualizar() {
    this.desenharTemp();
    const textos = this.itens.filter(f => f.properties.tipo === 'texto');
    const rgb = (h) => App.hexParaRgb(h).slice(0, 3), claro = (h) => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 160; };
    App.deckLayers.desenho = textos.length ? [new deck.TextLayer({
      id: 'desenho-textos', data: textos, pickable: true,
      getPosition: f => f.geometry.coordinates, getText: f => f.properties.texto,
      getSize: f => f.properties.tam || 18, sizeUnits: 'pixels', characterSet: 'auto', fontWeight: 700,
      getColor: f => [...rgb(f.properties.cor), Math.round(255 * (f.properties.opac == null ? 1 : f.properties.opac))],
      outlineWidth: 4, outlineColor: textos.every(f => claro(f.properties.cor)) ? [29, 35, 48, 230] : [255, 255, 255, 235],
      fontSettings: { sdf: true }, fontFamily: 'system-ui, Segoe UI, Arial, sans-serif',
      updateTriggers: { getColor: textos.map(f => f.properties.cor + f.properties.opac).join(), getSize: textos.map(f => f.properties.tam).join() },
    })] : [];
    App.atualizarDeck();
    const n = this.itens.length, el = document.getElementById('de-conta');
    if (el) el.textContent = n ? `${n} desenho${n > 1 ? 's' : ''} neste mapa. Eles são salvos junto com o mapa e saem na imagem exportada.` : '';
    this.sincronizarBarra();
  },

  // ---------- receita ----------
  estado() { return this.itens.map(f => JSON.parse(JSON.stringify(f))); },
  aplicar(lista) {
    this.parar();
    const ok = (f) => f && f.type === 'Feature' && f.geometry && f.properties && typeof f.properties.tipo === 'string';
    this.itens = (Array.isArray(lista) ? lista : []).filter(ok).map(f => {
      const p = f.properties, hex = /^#[0-9a-f]{6}$/i.test(p.cor) ? p.cor : '#e53935';
      return { type: 'Feature', geometry: f.geometry, properties: { ...p, id: p.id || 'd' + (this.seq++), cor: hex, esp: +p.esp || 4, opac: p.opac == null ? 0.9 : +p.opac } };
    });
    this.itens.forEach(f => { if (f.properties.tipo === 'seta' && !f.properties.ponta && f.geometry.type === 'LineString') { const pt = this.pontaSeta({ geometry: { coordinates: f.geometry.coordinates.slice(-2) }, properties: f.properties }); if (pt) f.properties.ponta = pt.geometry.coordinates; } });
    this.historico = []; this.refazer = [];
    if (App.mapa) this.atualizar();
  },
};
