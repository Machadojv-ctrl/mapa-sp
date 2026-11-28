// Versão online: login, perfis de acesso e leitura dos dados guardados no Supabase.
// No modo local (config.js em branco) nada disto roda e o app lê a pasta "dados".
App.nuvem = {
  ativo: false, pronto: false, cliente: null, usuario: null, perfil: null, urls: null, manifesto: null, expira: 0,
  CHAVE_URLS: 'sampa.urls',
  VALIDADE: 48 * 3600, // validade dos links dos arquivos, em segundos
  embed: new URLSearchParams(location.search).get('embed'),

  async iniciar() {
    const C = window.SAMPA_CONFIG || {};
    if (!C.supabaseUrl || !C.supabaseAnonKey) return true;
    if (!window.supabase || !window.supabase.createClient) throw new Error('A biblioteca de login não carregou. Verifique a internet e recarregue a página.');
    this.ativo = true; this.bucket = C.bucket || 'dados';
    document.body.classList.add('online');
    this.cliente = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'sampa.auth' },
    });
    this.cliente.auth.onAuthStateChange((ev) => {
      if (ev === 'PASSWORD_RECOVERY') this.recuperando = true;
      if (ev === 'SIGNED_OUT' && this.pronto) location.reload();
    });
    for (;;) {
      try {
        const { data } = await this.cliente.auth.getSession();
        const sessao = data && data.session;
        if (!sessao) { await this.tela('entrar'); continue; }
        this.usuario = sessao.user;
        if (this.recuperando) { await this.tela('nova-senha'); this.recuperando = false; continue; }
        this.perfil = await this.carregarPerfil();
        if (!this.perfil) { await this.tela('sem-perfil'); continue; }
        if (this.perfil.status === 'bloqueado') { await this.tela('bloqueado'); continue; }
        if (this.perfil.status !== 'aprovado') { await this.tela('espera'); continue; }
        if (await this.prepararUrls()) break;
        await this.tela(this.perfil.papel === 'admin' ? 'sem-dados-admin' : 'sem-dados');
      } catch (e) {
        console.error(e);
        await this.tela('erro', e.message || String(e));
      }
    }
    this.fecharTela();
    this.pronto = true;
    if (!this.embed) this.cliente.rpc('registrar_acesso').then(() => {}, () => {});
    App.urlDados = (arq) => this.urls[arq] || this.urlFaltando(arq);
    setInterval(() => this.renovarSePreciso(), 30 * 60 * 1000);
    return true;
  },

  eAdmin() { return !!(this.ativo && this.perfil && this.perfil.papel === 'admin' && this.perfil.status === 'aprovado'); },

  async carregarPerfil() {
    const { data, error } = await this.cliente.from('perfis').select('*').eq('id', this.usuario.id).maybeSingle();
    if (error) throw new Error('Não foi possível ler o seu perfil (' + this.traduzir(error.message) + ').');
    return data;
  },

  // Os arquivos ficam num armazenamento privado. O app pede links temporários de uma vez só
  // (com base na lista "_manifesto.json") e guarda no navegador para abrir rápido da próxima vez.
  async prepararUrls(forcar) {
    const st = this.cliente.storage.from(this.bucket);
    const { data: blob, error } = await st.download('_manifesto.json');
    if (error) {
      if (/fetch|network|rede/i.test(String(error.message || error))) throw new Error('Sem conexão com o servidor de dados.');
      return false;
    }
    let man = null;
    try { man = JSON.parse(await blob.text()); } catch (e) { return false; }
    if (!man || !Array.isArray(man.arquivos) || !man.arquivos.length) return false;
    this.manifesto = man;
    const agora = Date.now(), c = App.lsGet(this.CHAVE_URLS, null);
    if (!forcar && c && c.urls && c.uid === this.usuario.id && c.versao === man.versao && c.expira - agora > 24 * 3600e3) {
      this.urls = c.urls; this.expira = c.expira; return true;
    }
    const urls = {};
    for (let i = 0; i < man.arquivos.length; i += 400) {
      const { data, error: e2 } = await st.createSignedUrls(man.arquivos.slice(i, i + 400), this.VALIDADE);
      if (e2) throw new Error('Não foi possível liberar os dados (' + this.traduzir(e2.message) + ').');
      for (const d of data || []) if (d && d.signedUrl && !d.error) urls[d.path] = d.signedUrl;
    }
    this.urls = urls; this.expira = agora + this.VALIDADE * 1000;
    App.lsSet(this.CHAVE_URLS, { uid: this.usuario.id, versao: man.versao, expira: this.expira, urls });
    return true;
  },
  urlFaltando(arq) { console.warn('Arquivo fora da lista de dados:', arq); return this.cliente.storage.from(this.bucket).getPublicUrl(arq).data.publicUrl; },
  async renovarSePreciso() {
    if (this.expira - Date.now() > 6 * 3600e3) return;
    try { await this.prepararUrls(true); } catch (e) { console.warn(e); }
  },
  esquecerUrls() { try { localStorage.removeItem(this.CHAVE_URLS); } catch (e) { /* sem armazenamento */ } },

  traduzir(m) {
    const s = String(m || '');
    if (/invalid login credentials/i.test(s)) return 'E-mail ou senha incorretos.';
    if (/already registered|already been registered/i.test(s)) return 'Este e-mail já tem cadastro. Use "Entrar".';
    if (/at least (6|8)|password should/i.test(s)) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (/email not confirmed/i.test(s)) return 'O e-mail ainda não foi confirmado. Peça ao administrador para liberar.';
    if (/rate limit|too many|security purposes/i.test(s)) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.';
    if (/invalid.*email|unable to validate email|email address .* is invalid/i.test(s)) return 'Confira o e-mail digitado.';
    if (/signups not allowed|signup is disabled/i.test(s)) return 'Novos cadastros estão desligados no servidor.';
    if (/same password|different from the old/i.test(s)) return 'A nova senha precisa ser diferente da atual.';
    if (/failed to fetch|network|load failed/i.test(s)) return 'Sem conexão com o servidor. Verifique a internet.';
    return s;
  },

  // ---------- Telas de entrada ----------
  fecharTela() { const el = document.getElementById('auth'); if (el) el.remove(); },

  tela(nome, extra) {
    return new Promise((resolve) => {
      let el = document.getElementById('auth');
      if (!el) {
        el = document.createElement('div'); el.id = 'auth';
        el.innerHTML = `<div class="auth-caixa" role="dialog" aria-modal="true" aria-labelledby="auth-tit">
          <div class="auth-marca">${App.marcaHTML()}<div class="marca-sub">${App.esc(App.marca.subtitulo)}</div></div>
          <div id="auth-corpo"></div></div>`;
        document.body.appendChild(el);
      }
      const corpo = document.getElementById('auth-corpo');
      const ir = (n, x) => this.tela(n, x).then(resolve);
      const nomePessoa = this.perfil && this.perfil.nome ? ', ' + App.esc(this.perfil.nome.split(' ')[0]) : '';
      const sair = async () => { try { await this.cliente.auth.signOut(); } catch (e) { /* segue */ } this.perfil = null; resolve(); };
      const msg = (t, ok) => { const m = corpo.querySelector('.au-msg'); if (m) { m.textContent = t; m.classList.toggle('ok', !!ok); } };
      const ocupado = (form, sim) => form.querySelectorAll('button, input').forEach(x => { x.disabled = sim; });

      if (nome === 'entrar') {
        corpo.innerHTML = `<h1 id="auth-tit">Entrar</h1>
          <form id="au-form" novalidate>
            <label>E-mail <input type="email" id="au-email" autocomplete="username" inputmode="email" required></label>
            <label>Senha <input type="password" id="au-senha" autocomplete="current-password" required></label>
            <button class="primario largo" type="submit">Entrar</button>
            <p class="au-msg" role="status"></p>
          </form>
          <div class="au-links"><button class="link" type="button" data-ir="pedir">Pedir acesso</button><button class="link" type="button" data-ir="esqueci">Esqueci a senha</button></div>`;
        const f = corpo.querySelector('#au-form');
        setTimeout(() => corpo.querySelector('#au-email').focus(), 50);
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const email = f.querySelector('#au-email').value.trim(), password = f.querySelector('#au-senha').value;
          if (!email || !password) { msg('Preencha o e-mail e a senha.'); return; }
          ocupado(f, true); msg('Entrando…', true);
          const { error } = await this.cliente.auth.signInWithPassword({ email, password }).catch(e => ({ error: e }));
          ocupado(f, false);
          if (error) { msg(this.traduzir(error.message)); return; }
          resolve();
        });
      } else if (nome === 'pedir') {
        corpo.innerHTML = `<h1 id="auth-tit">Pedir acesso</h1>
          <p class="dica">Preencha seus dados. O administrador recebe o pedido e libera o seu acesso.</p>
          <form id="au-form" novalidate>
            <label>Nome <input type="text" id="au-nome" autocomplete="name" maxlength="120" required></label>
            <label>Função ou organização <input type="text" id="au-funcao" maxlength="160" placeholder="Ex.: coordenação de território"></label>
            <label>E-mail <input type="email" id="au-email" autocomplete="username" inputmode="email" required></label>
            <label>Crie uma senha <input type="password" id="au-senha" autocomplete="new-password" minlength="8" required></label>
            <label>Repita a senha <input type="password" id="au-senha2" autocomplete="new-password" minlength="8" required></label>
            <button class="primario largo" type="submit">Enviar pedido</button>
            <p class="au-msg" role="status"></p>
          </form>
          <div class="au-links"><button class="link" type="button" data-ir="entrar">Já tenho acesso</button></div>`;
        const f = corpo.querySelector('#au-form');
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const v = (id) => f.querySelector(id).value.trim();
          const nomeP = v('#au-nome'), funcao = v('#au-funcao'), email = v('#au-email'), s1 = f.querySelector('#au-senha').value, s2 = f.querySelector('#au-senha2').value;
          if (!nomeP || !email) { msg('Preencha o nome e o e-mail.'); return; }
          if (s1.length < 8) { msg('A senha precisa ter pelo menos 8 caracteres.'); return; }
          if (s1 !== s2) { msg('As duas senhas não são iguais.'); return; }
          ocupado(f, true); msg('Enviando…', true);
          const { data, error } = await this.cliente.auth.signUp({ email, password: s1, options: { data: { nome: nomeP, funcao } } }).catch(e => ({ error: e }));
          ocupado(f, false);
          if (error) { msg(this.traduzir(error.message)); return; }
          if (data && data.session) { resolve(); return; }
          corpo.innerHTML = `<h1 id="auth-tit">Pedido registrado</h1>
            <p>Se chegar um e-mail de confirmação, clique no link. Depois volte aqui e entre com o seu e-mail e a senha que você criou.</p>
            <button class="primario largo" type="button" data-ir="entrar">Voltar para entrar</button>`;
          corpo.querySelector('[data-ir]').addEventListener('click', () => ir('entrar'));
        });
      } else if (nome === 'esqueci') {
        corpo.innerHTML = `<h1 id="auth-tit">Esqueci a senha</h1>
          <p>Fale com o administrador do ${App.esc(App.marca.nome)}. Ele cria uma senha provisória para você na área de administração.</p>
          <p class="dica">Depois de entrar com a senha provisória, troque por uma sua no botão da sua conta, no alto da tela.</p>
          <button class="largo" type="button" data-ir="entrar">Voltar</button>`;
      } else if (nome === 'espera') {
        corpo.innerHTML = `<h1 id="auth-tit">Pedido em análise</h1>
          <p>Olá${nomePessoa}. Seu pedido de acesso foi recebido e está esperando a aprovação do administrador.</p>
          <p class="dica">Quando for aprovado, toque em "Verificar de novo".</p>
          <button class="primario largo" type="button" id="au-de-novo">Verificar de novo</button>
          <div class="au-links"><span class="dica">${App.esc(this.usuario && this.usuario.email || '')}</span><button class="link" type="button" id="au-sair">Sair</button></div>`;
        corpo.querySelector('#au-de-novo').addEventListener('click', () => resolve());
      } else if (nome === 'bloqueado' || nome === 'sem-perfil') {
        corpo.innerHTML = nome === 'bloqueado'
          ? `<h1 id="auth-tit">Acesso suspenso</h1><p>Seu acesso ao ${App.esc(App.marca.nome)} está suspenso. Fale com o administrador.</p>`
          : `<h1 id="auth-tit">Conta não encontrada</h1><p>Não encontramos o seu perfil. A conta pode ter sido removida. Peça acesso de novo ou fale com o administrador.</p>`;
        corpo.insertAdjacentHTML('beforeend', `<button class="largo" type="button" id="au-sair">Sair</button>`);
      } else if (nome === 'sem-dados') {
        corpo.innerHTML = `<h1 id="auth-tit">Quase lá</h1><p>Os dados do app ainda não foram publicados. Fale com o administrador.</p>
          <button class="primario largo" type="button" id="au-de-novo">Verificar de novo</button>
          <div class="au-links"><span></span><button class="link" type="button" id="au-sair">Sair</button></div>`;
        corpo.querySelector('#au-de-novo').addEventListener('click', () => resolve());
      } else if (nome === 'sem-dados-admin') {
        corpo.innerHTML = `<h1 id="auth-tit">Falta enviar os dados</h1>
          <p>Você é o administrador. Para o app funcionar online, envie a pasta <b>dados</b> do app (a que fica dentro da pasta <b>app</b> no seu computador). Isso é feito uma vez; depois, só quando os dados mudarem.</p>
          <div id="au-envio"></div>
          <div class="au-links"><span></span><button class="link" type="button" id="au-sair">Sair</button></div>`;
        App.modulos.admin.montarEnvio(corpo.querySelector('#au-envio'), () => resolve());
      } else if (nome === 'nova-senha') {
        corpo.innerHTML = `<h1 id="auth-tit">Nova senha</h1>
          <form id="au-form" novalidate>
            <label>Nova senha <input type="password" id="au-senha" autocomplete="new-password" minlength="8" required></label>
            <label>Repita a senha <input type="password" id="au-senha2" autocomplete="new-password" minlength="8" required></label>
            <button class="primario largo" type="submit">Salvar senha</button>
            <p class="au-msg" role="status"></p>
          </form>`;
        const f = corpo.querySelector('#au-form');
        f.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const s1 = f.querySelector('#au-senha').value, s2 = f.querySelector('#au-senha2').value;
          if (s1.length < 8) { msg('A senha precisa ter pelo menos 8 caracteres.'); return; }
          if (s1 !== s2) { msg('As duas senhas não são iguais.'); return; }
          ocupado(f, true);
          const { error } = await this.cliente.auth.updateUser({ password: s1 }).catch(e => ({ error: e }));
          ocupado(f, false);
          if (error) { msg(this.traduzir(error.message)); return; }
          resolve();
        });
      } else {
        corpo.innerHTML = `<h1 id="auth-tit">Algo deu errado</h1><p>${App.esc(extra || 'Erro desconhecido.')}</p>
          <button class="primario largo" type="button" id="au-de-novo">Tentar de novo</button>
          <div class="au-links"><span></span><button class="link" type="button" id="au-sair">Sair</button></div>`;
        corpo.querySelector('#au-de-novo').addEventListener('click', () => resolve());
      }
      corpo.querySelectorAll('[data-ir]').forEach(b => b.addEventListener('click', () => ir(b.dataset.ir)));
      const bs = corpo.querySelector('#au-sair'); if (bs) bs.addEventListener('click', sair);
    });
  },

  // ---------- Botão da conta (no alto da tela) ----------
  montarConta() {
    if (!this.ativo || this.embed) return;
    const barra = document.querySelector('#barra');
    const p = this.perfil || {}, nome = p.nome || (this.usuario && this.usuario.email) || 'Conta';
    const ini = nome.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
    const btn = document.createElement('button');
    btn.id = 'btn-conta'; btn.type = 'button'; btn.className = 'conta-bola'; btn.textContent = ini;
    btn.title = nome; btn.setAttribute('aria-label', 'Sua conta: ' + nome); btn.setAttribute('aria-expanded', 'false');
    barra.appendChild(btn);
    const pop = document.createElement('div');
    pop.id = 'pop-conta'; pop.className = 'cartao pop oculto'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Sua conta');
    document.getElementById('area-mapa').appendChild(pop);
    const render = () => {
      pop.innerHTML = `<div class="pop-tit">${App.esc(nome)}</div>
        <div class="dica">${App.esc(this.usuario.email || '')}<br>${p.papel === 'admin' ? 'Administrador' : 'Acesso aos mapas'}</div>
        <div class="linha-botoes"><button type="button" id="ct-senha">Trocar senha</button><button type="button" id="ct-sair" class="perigo">Sair</button></div>
        <form id="ct-form" class="oculto" novalidate>
          <label>Nova senha <input type="password" id="ct-s1" autocomplete="new-password" minlength="8"></label>
          <label>Repita a senha <input type="password" id="ct-s2" autocomplete="new-password" minlength="8"></label>
          <div class="linha-botoes"><button type="submit" class="primario">Salvar</button><button type="button" id="ct-cancelar">Cancelar</button></div>
          <p class="au-msg" role="status"></p>
        </form>`;
      const f = pop.querySelector('#ct-form'), m = pop.querySelector('.au-msg');
      pop.querySelector('#ct-sair').addEventListener('click', async () => { this.esquecerUrls(); await this.cliente.auth.signOut().catch(() => {}); location.reload(); });
      pop.querySelector('#ct-senha').addEventListener('click', () => { f.classList.remove('oculto'); f.querySelector('#ct-s1').focus(); });
      pop.querySelector('#ct-cancelar').addEventListener('click', () => f.classList.add('oculto'));
      f.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const s1 = f.querySelector('#ct-s1').value, s2 = f.querySelector('#ct-s2').value;
        m.classList.remove('ok');
        if (s1.length < 8) { m.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
        if (s1 !== s2) { m.textContent = 'As duas senhas não são iguais.'; return; }
        const { error } = await this.cliente.auth.updateUser({ password: s1 }).catch(e => ({ error: e }));
        if (error) { m.textContent = this.traduzir(error.message); return; }
        m.textContent = 'Senha trocada.'; m.classList.add('ok'); f.reset();
      });
    };
    const abrir = (sim) => {
      pop.classList.toggle('oculto', !sim); btn.setAttribute('aria-expanded', String(sim));
      if (sim) { render(); const r = btn.getBoundingClientRect(), a = document.getElementById('area-mapa').getBoundingClientRect(); pop.style.top = (r.bottom - a.top + 6) + 'px'; pop.style.right = Math.max(8, a.right - r.right) + 'px'; pop.style.left = 'auto'; }
    };
    btn.addEventListener('click', (e) => { e.stopPropagation(); abrir(pop.classList.contains('oculto')); });
    document.addEventListener('pointerdown', (e) => { if (!pop.classList.contains('oculto') && !pop.contains(e.target) && e.target !== btn) abrir(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
  },
};
