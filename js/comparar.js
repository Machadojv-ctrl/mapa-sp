// Comparativo: dois mapas lado a lado (ou um em cima do outro, no celular em pé),
// cada um com seus dados, andando juntos na posição e no zoom.
// Cada lado é o próprio app aberto num quadro (index.html?embed=comparar&lado=a|b).
App.modulos.comparar = {
  ov: null, sinc: true, prontos: {}, receitas: {},

  iniciar() {
    if (App.nuvem.embed) { document.querySelector('[data-ferr="comparar"]').remove(); return; }
    document.getElementById('painel-comparar').innerHTML = `
      <p class="dica">Abre dois mapas lado a lado. Quando você mexe em um, o outro acompanha. Em cada lado, o botão "Editar este lado" abre o painel para ligar camadas, eleições ou calor.</p>
      <label>Lado esquerdo (em cima, no celular em pé) <select id="cp-a"></select></label>
      <label>Lado direito (embaixo) <select id="cp-b"></select></label>
      <label class="check"><input type="checkbox" id="cp-sinc-ini" checked> Os dois mapas andam juntos</label>
      <p class="dica">Desmarque para mexer em cada lado separado, por exemplo para comparar o mesmo dado em dois distritos. Dá para ligar e desligar depois, no alto do comparativo.</p>
      <div class="linha-botoes"><button id="cp-abrir" type="button" class="primario">Abrir comparativo</button></div>
      <p class="dica">Dica: salve antes, na aba Mapas, as versões que quer comparar (por exemplo, votos de 2022 e de 2024).</p>`;
    document.getElementById('cp-abrir').addEventListener('click', () => this.abrir());
    const det = document.querySelector('[data-ferr="comparar"]');
    det.addEventListener('toggle', () => { if (det.open) this.preencher(); });
    window.addEventListener('message', (e) => this.aoReceber(e));
  },

  async preencher() {
    const a = document.getElementById('cp-a'), b = document.getElementById('cp-b'), va = a.value, vb = b.value;
    let lista = [];
    try { lista = await App.modulos.mapas.todos(); } catch (e) { console.warn(e); }
    const op = (sel) => `<option value="atual">Mapa que está aberto agora</option><option value="branco">Mapa em branco</option>` +
      (lista.length ? `<optgroup label="Mapas salvos">${lista.map(m => `<option value="${m.chave}">${App.esc(m.titulo)}${m.autor ? ' · ' + App.esc(m.autor) : ''}</option>`).join('')}</optgroup>` : '');
    a.innerHTML = op(); b.innerHTML = op();
    a.value = va && [...a.options].some(o => o.value === va) ? va : 'atual';
    b.value = vb && [...b.options].some(o => o.value === vb) ? vb : (lista[0] ? lista[0].chave : 'branco');
  },

  async receitaDe(chave, juntos) {
    const atual = App.modulos.mapas.receita();
    let r;
    if (chave === 'atual') r = atual;
    else if (chave === 'branco') r = { titulo: 'Mapa em branco', mapa_base: atual.mapa_base, fronteira: atual.fronteira, fronteira_estilo: atual.fronteira_estilo, fora_da_cidade: atual.fora_da_cidade };
    else r = await App.modulos.mapas.obterReceita(chave);
    const copia = JSON.parse(JSON.stringify(r || {}));
    // andando juntos, os dois lados começam no mesmo lugar; separados, cada mapa salvo abre onde foi salvo
    if (juntos || !copia.vista) copia.vista = atual.vista;
    return copia;
  },

  async abrir() {
    if (this.ov) return;
    const btn = document.getElementById('cp-abrir'); btn.disabled = true;
    try {
      const juntos = document.getElementById('cp-sinc-ini').checked;
      this.receitas = { a: await this.receitaDe(document.getElementById('cp-a').value, juntos), b: await this.receitaDe(document.getElementById('cp-b').value, juntos) };
    } catch (e) { App.aviso('Não consegui abrir o mapa escolhido: ' + e.message, 4000); btn.disabled = false; return; }
    btn.disabled = false;
    this.prontos = {}; this.vistas = {}; this.ultimoLado = null; this.sinc = document.getElementById('cp-sinc-ini').checked;
    const ov = document.createElement('div'); ov.id = 'comparar';
    ov.innerHTML = `<div class="cp-topo">
        <strong>Comparativo</strong>
        <label class="cp-chave" title="Quando ligado, mexer num mapa move o outro junto"><input type="checkbox" id="cp-sinc" role="switch" ${this.sinc ? 'checked' : ''}><span class="cp-chave-trilho"></span> Mover os dois juntos</label>
        <span class="cp-esp"></span>
        <button type="button" id="cp-inverter" class="mini">Inverter</button>
        <button type="button" id="cp-exportar" class="mini">Exportar imagem</button>
        <button type="button" id="cp-fechar" class="primario">Fechar</button></div>
      <div class="cp-lados">
        <div class="cp-lado"><iframe data-lado="a" title="Mapa do lado esquerdo" src="index.html?embed=comparar&lado=a"></iframe></div>
        <div class="cp-lado"><iframe data-lado="b" title="Mapa do lado direito" src="index.html?embed=comparar&lado=b"></iframe></div>
      </div>
      <div class="cp-carregando" id="cp-carregando">Abrindo os dois mapas…</div>`;
    document.body.appendChild(ov); this.ov = ov;
    document.body.classList.add('comparando');
    ov.querySelector('#cp-fechar').addEventListener('click', () => this.fechar());
    ov.querySelector('#cp-sinc').addEventListener('change', (e) => {
      this.sinc = e.target.checked;
      // ao religar, o outro lado vai para onde está o último mapa mexido
      if (this.sinc && this.ultimoLado && this.vistas[this.ultimoLado]) this.enviar(this.ultimoLado === 'a' ? 'b' : 'a', { tipo: 'vista', vista: this.vistas[this.ultimoLado] });
      App.aviso(this.sinc ? 'Os dois mapas voltaram a andar juntos.' : 'Agora cada lado se move separado.', 2200);
    });
    ov.querySelector('#cp-inverter').addEventListener('click', () => this.inverter());
    ov.querySelector('#cp-exportar').addEventListener('click', () => this.exportar());
    this._esc = (e) => { if (e.key === 'Escape' && this.ov && !document.querySelector('.modal:not(.oculto)')) this.fechar(); };
    document.addEventListener('keydown', this._esc);
  },

  fechar() {
    if (!this.ov) return;
    this.ov.remove(); this.ov = null;
    document.body.classList.remove('comparando');
    document.removeEventListener('keydown', this._esc);
    App.mapa.resize();
  },

  quadro(lado) { return this.ov && this.ov.querySelector(`iframe[data-lado="${lado}"]`); },
  enviar(lado, msg) { const f = this.quadro(lado); if (f && f.contentWindow) f.contentWindow.postMessage({ sampa: true, ...msg }, location.origin); },

  aoReceber(e) {
    if (e.origin !== location.origin || !e.data || !e.data.sampa || !this.ov) return;
    const d = e.data, outro = d.lado === 'a' ? 'b' : 'a';
    if (d.tipo === 'pronto') {
      this.prontos[d.lado] = true;
      this.enviar(d.lado, { tipo: 'receita', receita: this.receitas[d.lado] });
      if (this.prontos.a && this.prontos.b) { const c = document.getElementById('cp-carregando'); if (c) c.remove(); }
    } else if (d.tipo === 'vista') {
      this.vistas[d.lado] = d.vista; this.ultimoLado = d.lado;
      if (this.sinc) { this.vistas[outro] = d.vista; this.enviar(outro, { tipo: 'vista', vista: d.vista }); }
    } else if (d.tipo === 'foto' && this._fotos) {
      this._fotos[d.lado](d);
    }
  },

  async inverter() {
    const [ra, rb] = await Promise.all(['a', 'b'].map(l => this.pedirReceita(l)));
    this.enviar('a', { tipo: 'receita', receita: rb }); this.enviar('b', { tipo: 'receita', receita: ra });
  },
  pedirReceita(lado) {
    return new Promise((res) => {
      const f = (e) => { if (e.origin === location.origin && e.data && e.data.sampa && e.data.tipo === 'receita-atual' && e.data.lado === lado) { window.removeEventListener('message', f); res(e.data.receita); } };
      window.addEventListener('message', f);
      this.enviar(lado, { tipo: 'pedir-receita' });
    });
  },

  // junta as duas imagens (cada lado exporta a sua, com título, legenda e escala)
  async exportar() {
    const btn = document.getElementById('cp-exportar'); btn.disabled = true; btn.textContent = 'Gerando…';
    try {
      const fotos = await new Promise((res, rej) => {
        const r = {}; let n = 0;
        this._fotos = {};
        ['a', 'b'].forEach(l => { this._fotos[l] = (d) => { if (d.erro) { rej(new Error(d.erro)); return; } r[l] = d.blob; if (++n === 2) res(r); }; this.enviar(l, { tipo: 'foto' }); });
        setTimeout(() => rej(new Error('demorou demais')), 90000);
      });
      const img = await Promise.all(['a', 'b'].map(l => createImageBitmap(fotos[l])));
      const empilhado = getComputedStyle(this.ov.querySelector('.cp-lados')).flexDirection === 'column';
      const gap = 24, cv = document.createElement('canvas');
      if (empilhado) {
        const w = Math.max(img[0].width, img[1].width), h = img.map(i => Math.round(i.height * w / i.width));
        cv.width = w; cv.height = h[0] + h[1] + gap;
        const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(img[0], 0, 0, w, h[0]); c.drawImage(img[1], 0, h[0] + gap, w, h[1]);
      } else {
        const h = Math.max(img[0].height, img[1].height), w = img.map(i => Math.round(i.width * h / i.height));
        cv.width = w[0] + w[1] + gap; cv.height = h;
        const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
        c.drawImage(img[0], 0, 0, w[0], h); c.drawImage(img[1], w[0] + gap, 0, w[1], h);
      }
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
      App.baixarArquivo(blob, 'comparativo-' + new Date().toISOString().slice(0, 10) + '.jpg');
    } catch (e) { App.aviso('Não consegui gerar a imagem: ' + e.message, 5000); }
    this._fotos = null; btn.disabled = false; btn.textContent = 'Exportar imagem';
  },

  // ---------- dentro de cada quadro ----------
  modoEmbed() {
    const q = new URLSearchParams(location.search), lado = q.get('lado') === 'b' ? 'b' : 'a';
    const area = document.getElementById('area-mapa');
    const topo = document.createElement('div'); topo.id = 'cp-embed-topo';
    topo.innerHTML = `<span id="cp-embed-titulo" class="cartao"></span><button type="button" id="cp-embed-editar" class="cartao">Editar este lado</button>`;
    area.appendChild(topo);
    const titulo = () => { document.getElementById('cp-embed-titulo').textContent = document.getElementById('titulo-mapa').value || 'Mapa'; };
    const editar = (sim) => { document.body.classList.toggle('embed-editar', sim); document.getElementById('cp-embed-editar').textContent = sim ? 'Fechar painel' : 'Editar este lado'; setTimeout(() => App.mapa.resize(), 50); };
    document.getElementById('cp-embed-editar').addEventListener('click', () => editar(!document.body.classList.contains('embed-editar')));
    document.getElementById('titulo-mapa').addEventListener('input', titulo);
    const enviar = (msg) => window.parent.postMessage({ sampa: true, lado, ...msg }, location.origin);

    // sincronia: só repassa movimentos feitos aqui (não os que vieram do outro lado)
    let remoto = false, ultimaEntrada = 0, quadro = 0;
    ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(ev => App.mapa.getContainer().addEventListener(ev, () => { ultimaEntrada = performance.now(); }, { capture: true, passive: true }));
    App.mapa.on('move', (e) => {
      if (remoto || (!e.originalEvent && performance.now() - ultimaEntrada > 1500) || quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        const m = App.mapa, c = m.getCenter();
        enviar({ tipo: 'vista', vista: { centro: [c.lng, c.lat], zoom: m.getZoom() } });
      });
    });
    window.addEventListener('message', async (e) => {
      if (e.origin !== location.origin || !e.data || !e.data.sampa) return;
      const d = e.data;
      if (d.tipo === 'vista') { remoto = true; App.mapa.jumpTo({ center: d.vista.centro, zoom: d.vista.zoom }); remoto = false; }
      else if (d.tipo === 'receita') {
        remoto = true;
        try { await App.modulos.mapas.aplicar(d.receita); } catch (err) { console.warn(err); }
        remoto = false; titulo();
      } else if (d.tipo === 'pedir-receita') enviar({ tipo: 'receita-atual', receita: App.modulos.mapas.receita() });
      else if (d.tipo === 'foto') {
        const op = App.modulos.exportar.carregarOpcoes();
        Object.assign(op, { formato: 'tela2', arquivo: 'jpg', qualidade: 92, _entregar: (blob) => enviar({ tipo: 'foto', blob }), _falhar: (err) => enviar({ tipo: 'foto', erro: err.message }) });
        App.modulos.exportar.gerar(op);
      }
    });
    titulo();
    enviar({ tipo: 'pronto' });
  },
};
