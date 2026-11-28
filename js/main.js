// Inicialização do app.
(async function () {
  const sel = (id) => document.getElementById(id);
  const embed = new URLSearchParams(location.search).get('embed');
  if (embed) document.body.classList.add('embed');
  App.aplicarMarca();
  App.preencherIcones();
  if (App.ehCelular()) document.body.classList.add('folha-fechada');

  // Abas. No celular, tocar de novo na aba aberta recolhe o painel.
  App.abrirAba = (nome, alternar) => {
    const atual = document.querySelector('#abas button.ativa');
    if (alternar && App.ehCelular() && atual && atual.dataset.aba === nome && !document.body.classList.contains('folha-fechada')) {
      document.body.classList.add('folha-fechada'); return;
    }
    document.body.classList.remove('folha-fechada');
    document.querySelectorAll('#abas button').forEach(x => { x.classList.toggle('ativa', x.dataset.aba === nome); x.setAttribute('aria-selected', String(x.dataset.aba === nome)); });
    document.querySelectorAll('#lateral > .painel').forEach(p => p.classList.toggle('ativo', p.id === 'painel-' + nome));
  };
  App.recolherPainel = () => { if (App.ehCelular()) document.body.classList.add('folha-fechada'); };
  App.abrirFerramenta = (nome) => {
    App.abrirAba('ferramentas');
    const d = document.querySelector(`#painel-ferramentas details[data-ferr="${nome}"]`); if (d) d.open = true;
  };
  sel('abas').addEventListener('click', (e) => { const b = e.target.closest('button[data-aba]'); if (b) App.abrirAba(b.dataset.aba, true); });
  sel('puxador').addEventListener('click', () => document.body.classList.toggle('folha-alta'));
  sel('detalhes-fechar').addEventListener('click', () => App.detalhes.fechar());

  // Barra do mapa no celular: os controles ficam num menu
  const barra = sel('barra'), btnMenu = sel('btn-menu-barra');
  const menuBarra = (sim) => { barra.classList.toggle('aberta', sim); btnMenu.setAttribute('aria-expanded', String(sim)); };
  btnMenu.addEventListener('click', () => menuBarra(!barra.classList.contains('aberta')));
  sel('btn-exportar').addEventListener('click', () => menuBarra(false));
  // Legenda recolhível no celular
  const leg = sel('legenda'), btnLeg = sel('btn-legenda');
  new MutationObserver(() => btnLeg.classList.toggle('oculto', !leg.innerHTML.trim())).observe(leg, { childList: true, subtree: true });
  btnLeg.addEventListener('click', () => { const ab = document.body.classList.toggle('legenda-aberta'); btnLeg.setAttribute('aria-expanded', String(ab)); });

  // Ferramentas: um item aberto por vez
  const itensFerr = [...document.querySelectorAll('#painel-ferramentas details.ferr')];
  itensFerr.forEach(d => d.addEventListener('toggle', () => {
    if (d.open) itensFerr.forEach(o => { if (o !== d) o.open = false; });
    if (!d.open && d.dataset.ferr === 'desenho' && App.modulos.desenho.ativo) App.modulos.desenho.parar();
  }));

  try {
    await App.nuvem.iniciar();
    const U = (a) => App.urlDados(a);
    const [camadas, indicadores, pontosRaio, setores, sp156meta, eleicoesIndice, rotulos] = await Promise.all([
      App.carregarJSON(U('camadas.json')), App.carregarJSON(U('indicadores.json')), App.carregarJSON(U('pontos_raio.json')),
      App.carregarJSON(U('setores_centroides.json')), App.carregarJSON(U('sp156_meta.json')), App.carregarJSON(U('eleicoes/indice.json')),
      App.carregarJSON(U('fronteiras_rotulos.json')),
    ]);
    Object.assign(App.dados, { camadas, indicadores, pontosRaio, setores, sp156meta, eleicoesIndice, rotulos: rotulos.dados });
    App.dados.mascara = await App.carregarJSON(U('mascara.json')).catch(() => null);
    if (!App.nuvem.ativo || App.nuvem.urls['setores_vizinhos.json']) App.dados.vizinhos = await App.carregarJSON(U('setores_vizinhos.json')).catch(() => null);
  } catch (e) {
    const online = App.nuvem.ativo;
    document.body.innerHTML = `<div style="padding:40px 20px;font-family:system-ui;max-width:640px"><h2>Não foi possível carregar os dados do app.</h2>` +
      (online ? `<p>Verifique a internet e recarregue a página. Se continuar, fale com o administrador.</p><p><button onclick="location.reload()">Recarregar</button></p>`
        : `<p>Abra o app pelo arquivo <b>abrir_app.bat</b> (ele liga um pequeno servidor local). Abrir o index.html direto não funciona.</p>`) +
      `<p style="color:#888">${App.esc(e.message)}</p></div>`;
    return;
  }

  await App.iniciarMapa();
  App.adicionarFontes();

  sel('sel-base').innerHTML = Object.entries(App.MAPAS_BASE).map(([k, b]) => `<option value="${k}">${b.nome}</option>`).join('');
  sel('sel-fronteira').innerHTML = Object.entries(App.FRONTEIRAS).map(([k, f]) => `<option value="${k}">${f.nome}</option>`).join('');
  sel('sel-fronteira').value = 'distrito';
  sel('sel-base').addEventListener('change', e => App.definirMapaBase(e.target.value));
  sel('sel-fronteira').addEventListener('change', e => { App.estadoMapa.fronteira = e.target.value; App.atualizarFronteira(); });
  sel('chk-rotulos').addEventListener('change', e => { App.estadoMapa.rotulos = e.target.checked; App.atualizarRotulos(); });
  App.painelFronteira.iniciar();

  App.modulos.camadas.iniciar();
  await App.modulos.eleicoes.iniciar();
  await App.modulos.dados.iniciar();
  App.modulos.calor.iniciar();
  App.modulos.raio.iniciar();
  App.modulos.desenho.iniciar();
  App.modulos.comparar.iniciar();
  App.modulos.local.iniciar();
  App.modulos.mapas.iniciar();
  App.modulos.inicio.iniciar();
  App.modulos.exportar.iniciar();
  App.nuvem.montarConta();
  App.modulos.admin.iniciar();
  App.preencherIcones();
  App.definirMapaBase('claro');

  // Cliques: desenho > raio (se adicionando) > objetos deck.gl > dados próprios > distritos da eleição > camadas
  App.mapa.on('click', (e) => {
    menuBarra(false);
    if (App.modulos.desenho.ocupado()) return;
    if (App.modulos.raio.aoClicar(e)) return;
    const pick = App.overlay.pickObject({ x: e.point.x, y: e.point.y, radius: 3 });
    if (pick && pick.object && pick.layer && pick.layer.props.onClick) return;
    if (App.modulos.dados.aoClicar(e)) return;
    if (App.modulos.eleicoes.aoClicarMapa(e)) return;
    if (App.modulos.camadas.aoClicar(e)) return;
  });
  App.mapa.on('moveend', () => { if (App._exportando) return; App.atualizarRotulos(); App.modulos.eleicoes.ajustarZoom(); });
  const dica = sel('dica-mapa');
  App.mapa.on('mousemove', (e) => {
    if (App.modulos.desenho.ocupado()) { dica.classList.add('oculto'); return; }
    const ids = [...App.modulos.camadas.ativas.keys()].flatMap(id => App.modulos.camadas.idsMapa(id)).filter(l => App.mapa.getLayer(l));
    const n = ids.length ? App.mapa.queryRenderedFeatures(e.point, { layers: ids }).length : 0;
    const txt = App.modulos.dados.dica(e);
    if (txt) { dica.innerHTML = txt; dica.style.left = (e.point.x + 14) + 'px'; dica.style.top = (e.point.y + sel('barra').offsetHeight + 12) + 'px'; dica.classList.remove('oculto'); }
    else dica.classList.add('oculto');
    if (!App.modulos.raio.adicionando) App.mapa.getCanvas().style.cursor = n || txt ? 'pointer' : '';
  });
  App.mapa.on('mouseout', () => dica.classList.add('oculto'));

  if (embed === 'comparar') {
    App.modulos.comparar.modoEmbed();
  } else {
    // Sessão: guarda o mapa aberto para reabrir onde parou
    // na versão online, cada pessoa tem a sua sessão (útil quando o mesmo aparelho é usado por mais de uma)
    const CHAVE_SESSAO = App.nuvem.ativo ? 'sampa.sessao.' + App.nuvem.usuario.id : 'sampa.sessao';
    const sessao = App.lsGet(CHAVE_SESSAO, null);
    if (sessao) {
      try {
        await App.modulos.mapas.aplicar(sessao.receita); App.modulos.mapas.atualId = sessao.id || null; App.modulos.mapas.atualNuvem = sessao.nuvem || null;
        if ('base' in sessao) App.modulos.mapas.base = sessao.base;
      }
      catch (e) { console.warn(e); }
    }
    // link direto para um mapa da equipe (?mapa=...)
    const linkMapa = new URLSearchParams(location.search).get('mapa');
    if (linkMapa && App.nuvem.ativo) { await App.modulos.mapas.abrirNuvem(linkMapa); history.replaceState(null, '', location.pathname); }
    else App.modulos.inicio.abrir(true);
    const guardar = () => App.lsSet(CHAVE_SESSAO, { id: App.modulos.mapas.atualId, nuvem: App.modulos.mapas.atualNuvem || null, base: App.modulos.mapas.base, receita: App.modulos.mapas.receita() });
    setInterval(guardar, 15000);
    window.addEventListener('beforeunload', guardar);
    window.addEventListener('pagehide', guardar);
  }

  // Ponte para a IA local (futuro): aplicar e ler receitas por código
  window.saMPa = {
    receita: () => App.modulos.mapas.receita(),
    aplicarReceita: (r) => App.modulos.mapas.aplicar(r),
    camadas: () => App.dados.camadas.map(c => ({ id: c.id, nome: c.nome, tema: c.tema, subtema: c.subtema, tipo: c.tipo })),
    indicadores: () => App.dados.indicadores,
    eleicoes: () => App.dados.eleicoesIndice,
  };
  window.__appPronto = true;
})();
