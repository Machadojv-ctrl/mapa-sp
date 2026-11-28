// Mapas salvos ("receitas"): o estado completo de um mapa num JSON simples.
// Este mesmo formato é o que a IA local vai gerar para montar mapas pelo chat.
// No modo local, os mapas ficam no navegador. Na versão online, ficam na nuvem e a equipe pode abrir.
App.modulos.mapas = {
  CHAVE: 'sampa.mapas',
  atualId: null,     // mapa local aberto
  atualNuvem: null,  // mapa da nuvem aberto
  nuvemLista: [],
  base: null,        // "assinatura" do mapa como estava ao abrir ou salvar (para saber se há mudanças não salvas)

  iniciar() {
    const p = document.getElementById('painel-mapas'), online = App.nuvem.ativo;
    p.innerHTML = `
      <div class="linha-botoes">
        <button id="mp-novo" type="button">Novo mapa</button>
        <button id="mp-salvar" type="button" class="primario">Salvar</button>
        <button id="mp-copia" type="button">Salvar como cópia</button>
      </div>
      ${online ? '<label class="check"><input type="checkbox" id="mp-equipe" checked> A equipe pode ver este mapa</label>' : ''}
      <label>Notas do mapa <textarea id="mp-notas" rows="3"></textarea></label>
      ${online ? `<div class="ad-cab"><h3>Mapas da equipe</h3><button class="mini" id="mp-atualizar" type="button">Atualizar</button></div>
        <input type="search" id="mp-busca" placeholder="Procurar pelo nome ou autor" aria-label="Procurar mapas">
        <div id="mp-nuvem"><p class="dica">Carregando…</p></div>
        <details class="mp-local"><summary>Mapas guardados só neste aparelho</summary><div id="mp-lista"></div></details>`
        : '<h3>Meus mapas</h3><div id="mp-lista"></div>'}
      <h3>Arquivo da receita</h3>
      <p class="dica">A receita é um arquivo .json com tudo o que está no mapa. Serve para guardar, mandar para outra pessoa do laboratório e, depois, para a IA montar mapas.</p>
      <div class="linha-botoes"><button id="mp-exportar" type="button">Baixar receita (.json)</button><button id="mp-importar" type="button">Abrir receita</button></div>
      <input type="file" id="mp-arquivo" accept=".json" class="oculto">`;
    document.getElementById('mp-novo').addEventListener('click', () => { if (App.modulos.inicio.podeTrocar()) this.novo(); });
    document.getElementById('mp-salvar').addEventListener('click', () => this.salvar(false));
    document.getElementById('mp-copia').addEventListener('click', () => this.salvar(true));
    document.getElementById('mp-exportar').addEventListener('click', () => {
      const r = this.receita();
      App.baixarArquivo(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }), App.nomeArquivo(r.titulo) + '.receita.json');
    });
    const inp = document.getElementById('mp-arquivo');
    document.getElementById('mp-importar').addEventListener('click', () => inp.click());
    inp.addEventListener('change', async () => {
      if (!inp.files[0]) return;
      try { const r = JSON.parse(await inp.files[0].text()); this.atualId = null; this.atualNuvem = null; await this.aplicar(r); this.base = null; App.aviso('Receita aberta. Clique em Salvar para guardar.'); }
      catch (e) { App.aviso('Arquivo de receita inválido: ' + e.message, 4000); }
      inp.value = '';
    });
    this.renderLista();
    if (online) {
      document.getElementById('mp-atualizar').addEventListener('click', () => this.carregarNuvem());
      document.getElementById('mp-busca').addEventListener('input', () => this.renderNuvem());
      document.querySelector('#abas [data-aba="mapas"]').addEventListener('click', () => this.carregarNuvem(true));
      this.carregarNuvem();
    }
  },

  receita() {
    const m = App.mapa, c = m.getCenter();
    return {
      versao: App.versaoReceita,
      titulo: document.getElementById('titulo-mapa').value.trim() || 'Mapa sem título',
      subtitulo: document.getElementById('exp-subtitulo').value.trim(),
      notas: document.getElementById('mp-notas').value,
      vista: { centro: [+c.lng.toFixed(5), +c.lat.toFixed(5)], zoom: +m.getZoom().toFixed(2) },
      mapa_base: App.estadoMapa.base,
      fronteira: App.estadoMapa.fronteira,
      fronteira_estilo: { ...App.estadoMapa.fronteiraEstilo },
      fora_da_cidade: { ...App.estadoMapa.mascara },
      rotulos: App.estadoMapa.rotulos,
      camadas: App.modulos.camadas.estado(),
      eleicao: App.modulos.eleicoes.estado(),
      calor: App.modulos.calor.estado(),
      raios: App.modulos.raio.estado(),
      desenhos: App.modulos.desenho.estado(),
      dados_proprios: App.modulos.dados.estado(),
    };
  },

  async aplicar(r) {
    if (!r || typeof r !== 'object') throw new Error('receita vazia');
    document.getElementById('titulo-mapa').value = r.titulo || 'Novo mapa';
    document.getElementById('exp-subtitulo').value = r.subtitulo || '';
    document.getElementById('mp-notas').value = r.notas || '';
    if (r.vista) App.mapa.jumpTo({ center: r.vista.centro, zoom: r.vista.zoom });
    App.estadoMapa.fronteira = r.fronteira || 'distrito';
    App.estadoMapa.rotulos = r.rotulos !== false;
    document.getElementById('sel-fronteira').value = App.estadoMapa.fronteira;
    document.getElementById('chk-rotulos').checked = App.estadoMapa.rotulos;
    App.estadoMapa.base = App.MAPAS_BASE[r.mapa_base] ? r.mapa_base : 'claro';
    App.definirEstiloFronteira(r.fronteira_estilo, r.fora_da_cidade);
    App.definirMapaBase(r.mapa_base || 'claro');
    App.modulos.camadas.aplicar(r.camadas || []);
    await App.modulos.eleicoes.aplicar(r.eleicao || null);
    App.modulos.calor.aplicar(r.calor || null);
    App.modulos.raio.aplicar(r.raios || []);
    App.modulos.desenho.aplicar(r.desenhos || []);
    App.modulos.dados.aplicar(r.dados_proprios || []);
    this.base = this.assinatura(this.receita());
    this.marcarAberto();
  },

  // mudanças não salvas: compara o mapa de agora com o de quando foi aberto ou salvo (a posição do mapa não conta)
  assinatura(r) { const x = { ...r }; delete x.vista; delete x.versao; return JSON.stringify(x); },
  vazio(r) { return !(r.camadas || []).length && !r.eleicao && !r.calor && !(r.raios || []).length && !(r.desenhos || []).length && !(r.dados_proprios || []).length; },
  temAlteracoes() { const r = this.receita(); return !this.vazio(r) && this.assinatura(r) !== this.base; },
  salvo() { return !!(this.atualId || this.atualNuvem); },

  miniatura() {
    try {
      const src = App.mapa.getCanvas(), w = 200, h = Math.round(w * src.height / src.width);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(src, 0, 0, w, h);
      return cv.toDataURL('image/jpeg', 0.65);
    } catch (e) { return ''; }
  },

  salvar(copia) {
    if (App.nuvem.ativo) return this.salvarNuvem(copia);
    const r = this.receita(), lista = this.lista(), agora = new Date().toISOString();
    let item = !copia && this.atualId ? lista.find(x => x.id === this.atualId) : null;
    if (!item) { item = { id: 'm' + Date.now(), criado: agora }; lista.unshift(item); if (copia) r.titulo += ' (cópia)'; }
    Object.assign(item, { titulo: r.titulo, atualizado: agora, receita: r, miniatura: this.miniatura() });
    this.atualId = item.id;
    if (!App.lsSet(this.CHAVE, lista)) { item.miniatura = ''; App.lsSet(this.CHAVE, lista); }
    if (copia) document.getElementById('titulo-mapa').value = r.titulo;
    this.base = this.assinatura(this.receita());
    this.renderLista(); App.aviso('Mapa salvo.');
  },

  async novo(titulo) {
    this.atualId = null; this.atualNuvem = null;
    await this.aplicar({ titulo: titulo || 'Novo mapa', vista: { centro: [-46.63, -23.65], zoom: 9.7 }, mapa_base: App.estadoMapa.base, fronteira: 'distrito' });
  },

  // ---------- mapas guardados no aparelho ----------
  lista() { return App.lsGet(this.CHAVE, []); },
  renderLista() {
    const el = document.getElementById('mp-lista'), lista = this.lista();
    if (!lista.length) { el.innerHTML = '<p class="dica">Nenhum mapa salvo ainda.</p>'; return; }
    el.innerHTML = lista.map(m => `<div class="mapa-salvo" data-local="${m.id}">${m.miniatura ? `<img src="${m.miniatura}" alt="">` : '<img alt="">'}
      <div class="info"><strong>${App.esc(m.titulo)}</strong><span>${new Date(m.atualizado).toLocaleString('pt-BR')}</span></div>
      <div class="acoes"><button class="mini" type="button" data-abrir="${m.id}">Abrir</button><button class="mini perigo" type="button" data-apagar="${m.id}">Apagar</button></div></div>`).join('');
    el.querySelectorAll('[data-abrir]').forEach(b => b.addEventListener('click', async () => {
      const m = this.lista().find(x => x.id === b.dataset.abrir);
      if (!(m.id === this.atualId && !this.atualNuvem) && !App.modulos.inicio.podeTrocar()) return;
      this.atualId = m.id; this.atualNuvem = null; await this.aplicar(m.receita); App.recolherPainel();
    }));
    el.querySelectorAll('[data-apagar]').forEach(b => b.addEventListener('click', () => {
      const lista2 = this.lista(), m = lista2.find(x => x.id === b.dataset.apagar);
      if (!confirm(`Apagar o mapa "${m.titulo}"?`)) return;
      App.lsSet(this.CHAVE, lista2.filter(x => x.id !== m.id)); if (this.atualId === m.id) this.atualId = null; this.renderLista();
    }));
    this.marcarAberto();
  },

  // ---------- mapas na nuvem ----------
  async carregarNuvem(silencioso) {
    if (!App.nuvem.ativo) return;
    const { data, error } = await App.nuvem.cliente.from('mapas').select('id,dono,autor,titulo,miniatura,equipe,atualizado_em').order('atualizado_em', { ascending: false }).limit(300);
    if (error) { if (!silencioso) document.getElementById('mp-nuvem').innerHTML = `<p class="dica">Não foi possível carregar: ${App.esc(App.nuvem.traduzir(error.message))}</p>`; return; }
    this.nuvemLista = data || [];
    this.renderNuvem();
  },
  podeAlterar(m) { return !!m && (m.dono === App.nuvem.usuario.id || App.nuvem.eAdmin()); },
  renderNuvem() {
    const el = document.getElementById('mp-nuvem'); if (!el) return;
    const q = (document.getElementById('mp-busca').value || '').trim().toLowerCase();
    const lista = this.nuvemLista.filter(m => !q || (m.titulo + ' ' + m.autor).toLowerCase().includes(q));
    if (!lista.length) { el.innerHTML = `<p class="dica">${q ? 'Nenhum mapa com esse nome.' : 'Nenhum mapa salvo ainda. Monte um mapa e clique em Salvar.'}</p>`; return; }
    const eu = App.nuvem.usuario.id;
    el.innerHTML = lista.map(m => `<div class="mapa-salvo" data-nuvem="${m.id}">${m.miniatura ? `<img src="${m.miniatura}" alt="">` : '<img alt="">'}
      <div class="info"><strong>${App.esc(m.titulo)}</strong>
        <span>${m.dono === eu ? 'Você' : App.esc(m.autor || 'Equipe')} · ${new Date(m.atualizado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}${m.equipe ? '' : ' · só você'}</span></div>
      <div class="acoes"><button class="mini" type="button" data-abrir="${m.id}">Abrir</button><button class="mini" type="button" data-link="${m.id}" title="Copiar o link deste mapa">Link</button>
        ${this.podeAlterar(m) ? `<button class="mini perigo" type="button" data-apagar="${m.id}">Apagar</button>` : ''}</div></div>`).join('');
    el.querySelectorAll('[data-abrir]').forEach(b => b.addEventListener('click', () => { if (b.dataset.abrir === this.atualNuvem || App.modulos.inicio.podeTrocar()) this.abrirNuvem(b.dataset.abrir); }));
    el.querySelectorAll('[data-link]').forEach(b => b.addEventListener('click', () => this.copiarLink(b.dataset.link)));
    el.querySelectorAll('[data-apagar]').forEach(b => b.addEventListener('click', async () => {
      const m = this.nuvemLista.find(x => x.id === b.dataset.apagar);
      if (!confirm(`Apagar o mapa "${m.titulo}" da nuvem? A equipe deixa de ver. Não dá para desfazer.`)) return;
      const { error } = await App.nuvem.cliente.from('mapas').delete().eq('id', m.id);
      if (error) { App.aviso('Não deu certo: ' + App.nuvem.traduzir(error.message), 4000); return; }
      if (this.atualNuvem === m.id) this.atualNuvem = null;
      this.carregarNuvem();
    }));
    this.marcarAberto();
  },
  marcarAberto() {
    document.querySelectorAll('.mapa-salvo').forEach(d => d.classList.toggle('aberto',
      (!!d.dataset.nuvem && d.dataset.nuvem === this.atualNuvem) || (!!d.dataset.local && d.dataset.local === this.atualId && !this.atualNuvem)));
  },
  async receitaNuvem(id) {
    const { data, error } = await App.nuvem.cliente.from('mapas').select('id,titulo,receita,dono,equipe').eq('id', id).maybeSingle();
    if (error) throw new Error(App.nuvem.traduzir(error.message));
    if (!data) throw new Error('mapa não encontrado (pode ter sido apagado ou não estar visível para você)');
    return data;
  },
  async abrirNuvem(id) {
    try {
      const d = await this.receitaNuvem(id);
      this.atualNuvem = d.id; this.atualId = null;
      const eq = document.getElementById('mp-equipe'); if (eq) eq.checked = d.equipe !== false;
      await this.aplicar(d.receita);
      App.recolherPainel();
    } catch (e) { App.aviso('Não consegui abrir o mapa: ' + e.message, 5000); }
  },
  copiarLink(id) {
    const url = location.origin + location.pathname + '?mapa=' + id;
    const ok = () => App.aviso('Link copiado. Quem tiver acesso ao ' + App.marca.nome + ' abre este mapa direto.', 3500);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, () => prompt('Copie o link:', url));
    else prompt('Copie o link:', url);
  },
  async salvarNuvem(copia) {
    const r = this.receita(), cli = App.nuvem.cliente;
    const eq = document.getElementById('mp-equipe'), equipe = !eq || eq.checked;
    const atual = this.nuvemLista.find(m => m.id === this.atualNuvem);
    const btn = document.getElementById('mp-salvar'); btn.disabled = true;
    try {
      let res = null;
      if (!copia && this.atualNuvem && (!atual || this.podeAlterar(atual))) {
        res = await cli.from('mapas').update({ titulo: r.titulo, receita: r, miniatura: this.miniatura(), equipe }).eq('id', this.atualNuvem).select('id');
        if (!res.error && (!res.data || !res.data.length)) res = null; // não dava para alterar: salva como novo
      }
      if (!res) {
        if (copia) { r.titulo += ' (cópia)'; document.getElementById('titulo-mapa').value = r.titulo; }
        res = await cli.from('mapas').insert({ titulo: r.titulo, receita: r, miniatura: this.miniatura(), equipe }).select('id').single();
        if (!res.error) this.atualNuvem = res.data.id;
      }
      if (res.error) throw new Error(App.nuvem.traduzir(res.error.message));
      this.base = this.assinatura(this.receita());
      App.aviso(equipe ? 'Mapa salvo. A equipe já pode abrir.' : 'Mapa salvo (só você vê).');
      await this.carregarNuvem();
    } catch (e) { App.aviso('Não consegui salvar: ' + e.message, 5000); }
    btn.disabled = false;
  },

  // ---------- lista única (usada pelo comparativo) ----------
  async todos() {
    if (App.nuvem.ativo && !this.nuvemLista.length) await this.carregarNuvem(true);
    const eu = App.nuvem.usuario && App.nuvem.usuario.id;
    return [
      ...this.nuvemLista.map(m => ({ chave: 'n:' + m.id, titulo: m.titulo, autor: m.dono === eu ? '' : m.autor })),
      ...this.lista().map(m => ({ chave: 'l:' + m.id, titulo: m.titulo + (App.nuvem.ativo ? ' (neste aparelho)' : ''), autor: '' })),
    ];
  },
  async obterReceita(chave) {
    if (chave.startsWith('n:')) return (await this.receitaNuvem(chave.slice(2))).receita;
    const m = this.lista().find(x => 'l:' + x.id === chave);
    if (!m) throw new Error('mapa não encontrado');
    return m.receita;
  },
};
