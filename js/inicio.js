// Página inicial: aparece ao abrir o app, com "Criar novo mapa", "Continuar de onde parei"
// e os mapas já salvos (da equipe, na versão online, e os guardados no aparelho).
App.modulos.inicio = {
  el: null,

  iniciar() {
    if (App.nuvem.embed) return;
    const el = document.createElement('div');
    el.id = 'inicio'; el.className = 'oculto';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Página inicial');
    document.body.appendChild(el); this.el = el;
    document.getElementById('btn-inicio').addEventListener('click', () => this.abrir());
    const cab = document.querySelector('#lateral .marca');
    cab.addEventListener('click', () => this.abrir());
    cab.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.abrir(); } });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.aberto() && !document.getElementById('auth')) this.fechar(); });
  },

  aberto() { return this.el && !this.el.classList.contains('oculto'); },

  abrir(naAbertura) {
    if (!this.el) return;
    this.render();
    this.el.classList.remove('oculto'); this.el.scrollTop = 0;
    document.body.classList.add('na-inicial');
    if (App.nuvem.ativo) App.modulos.mapas.carregarNuvem(true).then(() => this.renderListas());
    if (!naAbertura && !App.ehCelular()) setTimeout(() => { const i = document.getElementById('in-nome'); if (i) i.focus(); }, 50);
  },

  fechar() {
    if (!this.el) return;
    this.el.classList.add('oculto');
    document.body.classList.remove('na-inicial');
    App.mapa.resize();
  },

  // antes de trocar de mapa, avisa se o aberto tem mudanças não salvas
  podeTrocar() {
    const mp = App.modulos.mapas;
    if (!mp.temAlteracoes()) return true;
    const t = document.getElementById('titulo-mapa').value || 'aberto';
    return confirm(`O mapa "${t}" tem mudanças que ainda não foram salvas. Abrir outro mesmo assim?\n\nPara não perder, clique em Cancelar, volte ao mapa e salve na aba Mapas.`);
  },

  render() {
    const M = App.marca, mp = App.modulos.mapas, r = mp.receita(), esc = App.esc;
    const nome = App.nuvem.perfil && App.nuvem.perfil.nome ? App.nuvem.perfil.nome.trim().split(/\s+/)[0] : '';
    const temMapa = !mp.vazio(r) || mp.salvo();
    const situacao = mp.salvo() ? (mp.temAlteracoes() ? 'Salvo, com mudanças ainda não salvas' : 'Salvo') : 'Ainda não salvo';
    this.el.innerHTML = `
      <div class="in-topo">
        <div class="in-marca">${App.marcaHTML()}<span>${esc(M.subtitulo)}</span></div>
        <button type="button" class="in-voltar" id="in-voltar">Ir para o mapa</button>
      </div>
      <main class="in-corpo">
        <h1>${nome ? 'Olá, ' + esc(nome) : 'Bem-vindo'}</h1>
        <p class="in-sub">Comece um mapa novo ou abra um que já foi feito.</p>
        <div class="in-acoes">
          <form class="in-cartao in-novo" id="in-novo" novalidate>
            <span class="in-ico">${App.icone('novo')}</span>
            <h2>Criar novo mapa</h2>
            <label>Nome do mapa <input type="text" id="in-nome" maxlength="80" placeholder="Ex.: Saúde na Zona Sul" autocomplete="off"></label>
            <button type="submit" class="primario largo">Criar mapa</button>
          </form>
          ${temMapa ? `<div class="in-cartao in-continuar">
            <img class="in-mini-grande" id="in-mini-atual" alt="">
            <h2>Continuar de onde parei</h2>
            <p><strong>${esc(r.titulo)}</strong><span>${situacao}</span></p>
            <button type="button" class="largo" id="in-continuar">Continuar</button>
          </div>` : ''}
        </div>
        ${App.nuvem.ativo ? `<section class="in-secao">
          <div class="in-cab"><h2>Mapas da equipe</h2><input type="search" id="in-busca" placeholder="Procurar pelo nome ou autor" aria-label="Procurar mapas da equipe"></div>
          <div class="in-grade" id="in-equipe"><p class="dica">Carregando…</p></div>
        </section>` : ''}
        <section class="in-secao" id="in-local-sec">
          <div class="in-cab"><h2>${App.nuvem.ativo ? 'Guardados só neste aparelho' : 'Meus mapas'}</h2></div>
          <div class="in-grade" id="in-local"></div>
        </section>
        <p class="in-rodape"><button type="button" class="link" id="in-receita">Abrir uma receita (.json)</button>${M.laboratorio ? ' · ' + esc(M.laboratorio) : ''}</p>
      </main>`;
    const q = (id) => document.getElementById(id);
    q('in-voltar').addEventListener('click', () => this.fechar());
    q('in-novo').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.podeTrocar()) return;
      await mp.novo(q('in-nome').value.trim());
      this.fechar();
      App.abrirAba('camadas');
    });
    if (q('in-continuar')) {
      q('in-continuar').addEventListener('click', () => this.fechar());
      const mini = () => { const im = q('in-mini-atual'); if (im) { const src = mp.miniatura(); if (src) im.src = src; } };
      mini(); App.mapa.once('idle', mini);
    }
    if (q('in-busca')) q('in-busca').addEventListener('input', () => this.renderListas());
    q('in-receita').addEventListener('click', () => {
      const inp = document.getElementById('mp-arquivo');
      inp.addEventListener('change', () => setTimeout(() => this.fechar(), 300), { once: true });
      inp.click();
    });
    this.renderListas();
  },

  renderListas() {
    const mp = App.modulos.mapas, esc = App.esc, eu = App.nuvem.usuario && App.nuvem.usuario.id;
    const data = (d) => d ? new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
    const cartao = (chave, m, sub, aberto) => `<button type="button" class="in-mapa${aberto ? ' aberto' : ''}" data-chave="${chave}">
        <span class="in-mini">${m.miniatura ? `<img src="${m.miniatura}" alt="">` : App.icone('mapas')}</span>
        <span class="in-mapa-txt"><strong>${esc(m.titulo)}</strong><small>${sub}</small></span></button>`;
    const eq = document.getElementById('in-equipe');
    if (eq) {
      const busca = (document.getElementById('in-busca').value || '').trim().toLowerCase();
      const lista = mp.nuvemLista.filter(m => !busca || (m.titulo + ' ' + m.autor).toLowerCase().includes(busca));
      eq.innerHTML = lista.length
        ? lista.map(m => cartao('n:' + m.id, m, `${m.dono === eu ? 'Você' : esc(m.autor || 'Equipe')} · ${data(m.atualizado_em)}${m.equipe ? '' : ' · só você'}`, m.id === mp.atualNuvem)).join('')
        : `<p class="dica">${busca ? 'Nenhum mapa com esse nome.' : 'Nenhum mapa salvo ainda. Crie um mapa e clique em Salvar, na aba Mapas.'}</p>`;
    }
    const loc = document.getElementById('in-local'), lista = mp.lista();
    if (App.nuvem.ativo) document.getElementById('in-local-sec').classList.toggle('oculto', !lista.length);
    loc.innerHTML = lista.length
      ? lista.map(m => cartao('l:' + m.id, m, data(m.atualizado), m.id === mp.atualId && !mp.atualNuvem)).join('')
      : '<p class="dica">Nenhum mapa salvo ainda. Crie um mapa e clique em Salvar, na aba Mapas.</p>';
    this.el.querySelectorAll('.in-mapa').forEach(b => b.addEventListener('click', () => this.abrirChave(b.dataset.chave, b.classList.contains('aberto'))));
  },

  async abrirChave(chave, jaAberto) {
    const mp = App.modulos.mapas;
    if (jaAberto) { this.fechar(); return; }
    if (!this.podeTrocar()) return;
    if (chave.startsWith('n:')) { await mp.abrirNuvem(chave.slice(2)); }
    else {
      const m = mp.lista().find(x => 'l:' + x.id === chave); if (!m) return;
      await mp.aplicar(m.receita); mp.atualId = m.id; mp.atualNuvem = null; mp.marcarAberto();
    }
    this.fechar();
  },
};
