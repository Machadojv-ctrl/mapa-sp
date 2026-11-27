// Administração (só na versão online, só para administradores):
// aprovar pedidos de acesso, bloquear, remover, definir senha provisória e enviar os dados do app.
App.modulos.admin = {
  perfis: [],

  iniciar() {
    if (!App.nuvem.eAdmin() || App.nuvem.embed) return;
    const abas = document.getElementById('abas');
    const b = document.createElement('button');
    b.dataset.aba = 'admin'; b.innerHTML = '<span class="aba-ico" data-ico="admin"></span><span class="aba-txt">Admin</span><span class="selo oculto" id="ad-selo"></span>';
    App.preencherIcones(b);
    abas.appendChild(b);
    const p = document.createElement('section'); p.className = 'painel'; p.id = 'painel-admin';
    document.getElementById('lateral').appendChild(p);
    p.innerHTML = `
      <div class="ad-cab"><h3>Pedidos de acesso</h3><button class="mini" id="ad-atualizar" type="button">Atualizar</button></div>
      <div id="ad-pendentes"></div>
      <h3>Pessoas com acesso</h3>
      <div id="ad-aprovados"></div>
      <div id="ad-bloq-bloco" class="oculto"><h3>Acesso suspenso</h3><div id="ad-bloqueados"></div></div>
      <h3>Dados do app</h3>
      <div id="ad-dados-info" class="dica"></div>
      <div id="ad-envio"></div>
      <p class="dica">Para atualizar os dados: rode os scripts da base no seu computador, gere a pasta <b>dados</b> do app e envie aqui. Os mapas abertos passam a usar os dados novos quando a página for recarregada.</p>`;
    document.getElementById('ad-atualizar').addEventListener('click', () => this.carregar());
    this.montarEnvio(document.getElementById('ad-envio'), () => { this.infoDados(); App.aviso('Dados enviados. Recarregue a página para usar a versão nova.', 6000); });
    this.carregar();
    this.infoDados();
    setInterval(() => this.carregar(true), 5 * 60 * 1000);
  },

  infoDados() {
    const el = document.getElementById('ad-dados-info'), m = App.nuvem.manifesto;
    if (!el) return;
    el.textContent = m ? `Versão no servidor: ${new Date(m.versao).toLocaleString('pt-BR')} · ${App.fmt.n(m.arquivos.length)} arquivos${m.enviado_por ? ' · enviada por ' + m.enviado_por : ''}.` : 'Nenhum dado no servidor ainda.';
  },

  async carregar(silencioso) {
    const { data, error } = await App.nuvem.cliente.from('perfis').select('*').order('criado_em', { ascending: false });
    if (error) { if (!silencioso) App.aviso('Não foi possível ler os perfis: ' + App.nuvem.traduzir(error.message), 5000); return; }
    this.perfis = data || [];
    this.render();
  },

  render() {
    const eu = App.nuvem.usuario.id, quando = (d) => d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'nunca';
    const grupo = (st) => this.perfis.filter(p => p.status === st);
    const pend = grupo('pendente'), apr = grupo('aprovado'), bloq = grupo('bloqueado');
    const selo = document.getElementById('ad-selo');
    selo.textContent = pend.length; selo.classList.toggle('oculto', !pend.length);
    const linha = (p, botoes) => `<div class="pessoa" data-id="${p.id}">
        <div class="pessoa-info"><strong>${App.esc(p.nome || p.email)}</strong>${p.papel === 'admin' ? ' <span class="etiqueta">admin</span>' : ''}${p.id === eu ? ' <span class="etiqueta clara">você</span>' : ''}
          <span>${App.esc(p.email || '')}${p.funcao ? ' · ' + App.esc(p.funcao) : ''}</span>
          <span>${p.status === 'pendente' ? 'Pediu em ' + quando(p.criado_em) : 'Último acesso: ' + quando(p.ultimo_acesso)}</span></div>
        ${p.id === eu ? '' : `<div class="pessoa-acoes">${botoes}</div>`}</div>`;
    const B = (acao, txt, cls = '') => `<button type="button" class="mini ${cls}" data-acao="${acao}">${txt}</button>`;
    document.getElementById('ad-pendentes').innerHTML = pend.length
      ? pend.map(p => linha(p, B('aprovar', 'Aprovar', 'primario') + B('recusar', 'Recusar', 'perigo'))).join('')
      : '<p class="dica">Nenhum pedido esperando.</p>';
    document.getElementById('ad-aprovados').innerHTML = apr.map(p => linha(p,
      B(p.papel === 'admin' ? 'tirar-admin' : 'dar-admin', p.papel === 'admin' ? 'Tirar admin' : 'Tornar admin') + B('senha', 'Senha provisória') + B('bloquear', 'Suspender') + B('remover', 'Remover', 'perigo'))).join('');
    document.getElementById('ad-bloq-bloco').classList.toggle('oculto', !bloq.length);
    document.getElementById('ad-bloqueados').innerHTML = bloq.map(p => linha(p, B('aprovar', 'Reativar') + B('remover', 'Remover', 'perigo'))).join('');
    document.querySelectorAll('#painel-admin [data-acao]').forEach(b => b.addEventListener('click', () => this.agir(b.closest('.pessoa').dataset.id, b.dataset.acao, b)));
  },

  async agir(id, acao, botao) {
    const p = this.perfis.find(x => x.id === id); if (!p) return;
    const quem = p.nome || p.email, rpc = (fn, args) => App.nuvem.cliente.rpc(fn, args);
    let r = null;
    if (acao === 'aprovar') r = await rpc('admin_status', { alvo: id, novo: 'aprovado' });
    else if (acao === 'bloquear') { if (!confirm(`Suspender o acesso de ${quem}? A pessoa deixa de abrir o app até você reativar.`)) return; r = await rpc('admin_status', { alvo: id, novo: 'bloqueado' }); }
    else if (acao === 'dar-admin') { if (!confirm(`Tornar ${quem} administrador? A pessoa poderá aprovar e remover acessos e trocar os dados do app.`)) return; r = await rpc('admin_papel', { alvo: id, novo: 'admin' }); }
    else if (acao === 'tirar-admin') r = await rpc('admin_papel', { alvo: id, novo: 'usuario' });
    else if (acao === 'recusar' || acao === 'remover') {
      if (!confirm(acao === 'recusar' ? `Recusar o pedido de ${quem}? O cadastro é apagado.` : `Remover ${quem} de vez? A conta e os mapas salvos por essa pessoa são apagados. Não dá para desfazer.`)) return;
      r = await rpc('admin_remover', { alvo: id });
    } else if (acao === 'senha') { this.formSenha(p, botao); return; }
    if (r && r.error) { App.aviso('Não deu certo: ' + App.nuvem.traduzir(r.error.message), 5000); return; }
    await this.carregar();
  },

  formSenha(p, botao) {
    const box = botao.closest('.pessoa');
    if (box.querySelector('.form-senha')) return;
    const sugestao = this.senhaAleatoria();
    box.insertAdjacentHTML('beforeend', `<form class="form-senha" novalidate>
      <label>Senha provisória para ${App.esc(p.nome || p.email)} <input type="text" value="${sugestao}" minlength="8" autocomplete="off" spellcheck="false"></label>
      <div class="linha-botoes"><button type="submit" class="mini primario">Definir</button><button type="button" class="mini" data-cancelar>Cancelar</button></div>
      <p class="dica">Passe a senha para a pessoa por um canal seguro e peça que troque depois de entrar.</p></form>`);
    const f = box.querySelector('.form-senha');
    f.querySelector('[data-cancelar]').addEventListener('click', () => f.remove());
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const senha = f.querySelector('input').value.trim();
      if (senha.length < 8) { App.aviso('A senha precisa ter pelo menos 8 caracteres.'); return; }
      const { error } = await App.nuvem.cliente.rpc('admin_senha', { alvo: p.id, senha });
      if (error) { App.aviso('Não deu certo: ' + App.nuvem.traduzir(error.message), 5000); return; }
      f.innerHTML = `<p class="dica"><b>Senha definida.</b> Copie e passe para a pessoa: <code>${App.esc(senha)}</code></p>`;
    });
  },
  senhaAleatoria() {
    const L = 'abcdefghjkmnpqrstuvwxyz', N = '23456789', a = new Uint32Array(10); crypto.getRandomValues(a);
    const s = [...a].map((v, i) => (i % 5 === 4 ? N : L)[v % (i % 5 === 4 ? N.length : L.length)]);
    return 'Sampa-' + s.slice(0, 5).join('') + '-' + s.slice(5).join('');
  },

  // ---------- Envio da pasta "dados" ----------
  EXT: /\.(json|pmtiles|bin)$/i,
  LIMITE: 50 * 1024 * 1024,

  montarEnvio(el, aoTerminar) {
    el.innerHTML = `<div class="envio">
      <input type="file" class="oculto" data-pasta webkitdirectory directory multiple>
      <button type="button" data-escolher>Escolher a pasta "dados"</button>
      <label class="check"><input type="checkbox" data-so-novos checked> Pular arquivos que já estão iguais no servidor</label>
      <div class="dica" data-resumo></div>
      <button type="button" class="primario oculto" data-enviar>Enviar</button>
      <progress class="oculto" max="100" value="0"></progress>
      <div class="dica" data-log></div></div>`;
    const q = (s) => el.querySelector(s), inp = q('[data-pasta]');
    let itens = [];
    q('[data-escolher]').addEventListener('click', () => inp.click());
    inp.addEventListener('change', () => {
      itens = this.lerPasta([...inp.files]);
      const res = q('[data-resumo]'), env = q('[data-enviar]');
      if (itens.erro) { res.innerHTML = `<span class="erro">${App.esc(itens.erro)}</span>`; env.classList.add('oculto'); return; }
      const tot = itens.reduce((s, x) => s + x.arquivo.size, 0), grandes = itens.filter(x => x.arquivo.size > this.LIMITE);
      res.innerHTML = `${App.fmt.n(itens.length)} arquivos, ${App.fmt.d(tot / 1048576, 0)} MB.` + (grandes.length ? ` <span class="erro">${grandes.length} acima de 50 MB serão pulados: ${grandes.map(x => App.esc(x.caminho)).join(', ')}.</span>` : '');
      env.classList.remove('oculto');
    });
    q('[data-enviar]').addEventListener('click', async () => {
      const btns = el.querySelectorAll('button, input'); btns.forEach(b => { b.disabled = true; });
      try { await this.enviar(itens, q('[data-so-novos]').checked, q('progress'), q('[data-log]')); if (aoTerminar) aoTerminar(); }
      catch (e) { q('[data-log]').innerHTML = `<span class="erro">${App.esc(e.message || String(e))}</span>`; }
      btns.forEach(b => { b.disabled = false; });
    });
  },

  // Aceita a própria pasta "dados" ou a pasta "app" inteira (pega só o que está dentro de "dados")
  lerPasta(files) {
    const itens = [], partesDe = (f) => (f.webkitRelativePath || f.name).split('/');
    const temDados = files.some(f => partesDe(f).slice(0, -1).includes('dados'));
    for (const f of files) {
      const partes = partesDe(f), i = partes.slice(0, -1).indexOf('dados');
      if (temDados && i < 0) continue;
      const resto = i >= 0 ? partes.slice(i + 1) : partes.slice(1);
      const caminho = resto.join('/');
      if (!caminho || !this.EXT.test(caminho) || resto.some(x => x.startsWith('.') || x.startsWith('_'))) continue;
      itens.push({ caminho, arquivo: f });
    }
    if (!itens.length) return Object.assign([], { erro: 'Não achei arquivos de dados nessa pasta.' });
    if (!itens.some(x => x.caminho === 'camadas.json')) return Object.assign([], { erro: 'Essa pasta não parece ser a pasta "dados" do app (não achei o arquivo camadas.json).' });
    return itens;
  },

  async enviar(itens, soNovos, prog, log) {
    const st = App.nuvem.cliente.storage.from(App.nuvem.bucket);
    const validos = itens.filter(x => x.arquivo.size <= this.LIMITE);
    // tamanhos do que já está no servidor, por pasta
    const remoto = new Map();
    if (soNovos) {
      const pastas = [...new Set(validos.map(x => x.caminho.includes('/') ? x.caminho.slice(0, x.caminho.lastIndexOf('/')) : ''))];
      for (const pasta of pastas) {
        for (let off = 0; ; off += 1000) {
          const { data, error } = await st.list(pasta, { limit: 1000, offset: off });
          if (error || !data) break;
          data.forEach(o => { if (o.metadata && o.metadata.size != null) remoto.set((pasta ? pasta + '/' : '') + o.name, o.metadata.size); });
          if (data.length < 1000) break;
        }
      }
    }
    const fila = validos.filter(x => !soNovos || remoto.get(x.caminho) !== x.arquivo.size);
    const total = fila.reduce((s, x) => s + x.arquivo.size, 0) || 1;
    let feito = 0, n = 0, falhas = [];
    prog.classList.remove('oculto'); prog.value = 0;
    log.textContent = fila.length ? `Enviando ${fila.length} de ${validos.length} arquivos…` : 'Tudo já está igual no servidor.';
    const tipo = (c) => /\.json$/i.test(c) ? 'application/json' : 'application/octet-stream';
    const um = async (x) => {
      for (let t = 0; t < 3; t++) {
        const { error } = await st.upload(x.caminho, x.arquivo, { upsert: true, cacheControl: '3600', contentType: tipo(x.caminho) });
        if (!error) return true;
        if (t === 2) { falhas.push(x.caminho + ' (' + App.nuvem.traduzir(error.message) + ')'); return false; }
        await new Promise(r => setTimeout(r, 1500 * (t + 1)));
      }
    };
    const filaTrab = fila.slice();
    const trabalhador = async () => {
      while (filaTrab.length) {
        const x = filaTrab.shift();
        await um(x);
        feito += x.arquivo.size; n++;
        prog.value = Math.round(100 * feito / total);
        log.textContent = `Enviados ${n} de ${fila.length} (${App.fmt.d(feito / 1048576, 0)} de ${App.fmt.d(total / 1048576, 0)} MB)…`;
      }
    };
    await Promise.all([trabalhador(), trabalhador(), trabalhador()]);
    if (falhas.length) throw new Error(`${falhas.length} arquivo(s) não foram enviados: ${falhas.slice(0, 5).join('; ')}${falhas.length > 5 ? '…' : ''}. Tente de novo; os que já foram não serão reenviados.`);
    // lista de arquivos (manifesto): junta a anterior com a nova
    const ant = App.nuvem.manifesto && Array.isArray(App.nuvem.manifesto.arquivos) ? App.nuvem.manifesto.arquivos : [];
    const arquivos = [...new Set([...ant, ...validos.map(x => x.caminho)])].sort();
    const man = { versao: Date.now(), arquivos, enviado_por: (App.nuvem.perfil && (App.nuvem.perfil.nome || App.nuvem.perfil.email)) || '' };
    const { error } = await st.upload('_manifesto.json', new Blob([JSON.stringify(man)], { type: 'application/json' }), { upsert: true, cacheControl: '0', contentType: 'application/json' });
    if (error) throw new Error('Os arquivos foram enviados, mas a lista final não: ' + App.nuvem.traduzir(error.message) + '. Clique em Enviar de novo.');
    App.nuvem.manifesto = man; App.nuvem.esquecerUrls();
    prog.value = 100;
    log.innerHTML = `<b>Pronto.</b> ${fila.length} arquivo(s) enviados, ${validos.length - fila.length} já estavam iguais.`;
  },
};
