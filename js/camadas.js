// Painel de camadas: catálogo por tema, liga/desliga e estilo (símbolo, cor, tamanho, contorno, padrão).
App.modulos.camadas = {
  ativas: new Map(), // id -> estilo (ver App.simbolos.padrao)
  porId: {},

  iniciar() {
    App.dados.camadas.forEach(c => { this.porId[c.id] = c; });
    const p = document.getElementById('painel-camadas');
    p.innerHTML = `
      <input id="busca-camadas" type="text" placeholder="Buscar camada (ex.: UBS, metrô, favela)">
      <label class="check"><input type="checkbox" id="chk-tecnicas"> Mostrar camadas técnicas</label>
      <div id="camadas-ativas"></div>
      <div id="arvore-camadas"></div>
      <p class="dica">Clique numa camada ligada no mapa para ver os detalhes do ponto ou da área.</p>`;
    document.getElementById('busca-camadas').addEventListener('input', () => this.renderArvore());
    document.getElementById('chk-tecnicas').addEventListener('change', () => this.renderArvore());
    this.renderArvore();
    this.renderAtivas();
  },

  renderArvore() {
    const busca = document.getElementById('busca-camadas').value.trim().toLowerCase();
    const tecnicas = document.getElementById('chk-tecnicas').checked;
    const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const b = norm(busca);
    const temas = {};
    for (const c of App.dados.camadas) {
      if (c.tecnica && !tecnicas) continue;
      if (b && !norm(c.nome + ' ' + c.subtema + ' ' + c.tema).includes(b)) continue;
      (temas[c.tema] = temas[c.tema] || {});
      (temas[c.tema][c.subtema] = temas[c.tema][c.subtema] || []).push(c);
    }
    const ordemTemas = ['Equipamentos e serviços', 'Limites e territórios', 'Transporte', 'Urbanismo e habitação', 'Meio ambiente e risco', 'SP156 2026', 'SP156 até 2020 (GeoSampa)'];
    const html = ordemTemas.filter(t => temas[t]).map(t => {
      const subs = temas[t];
      const total = Object.values(subs).reduce((a, l) => a + l.length, 0);
      const corpo = Object.keys(subs).sort((a, b2) => a.localeCompare(b2, 'pt-BR')).map(s => `
        <div class="subtema-nome">${App.esc(s)}</div>
        ${subs[s].sort((a, b2) => a.nome.localeCompare(b2.nome, 'pt-BR')).map(c => this.htmlCamada(c)).join('')}`).join('');
      const aberto = b || (this._temasAbertos && this._temasAbertos.has(t));
      return `<details class="tema" data-tema="${App.esc(t)}" ${aberto ? 'open' : ''}><summary>${App.esc(t)} <span class="tema-conta">${total}</span></summary><div class="subtema">${corpo}</div></details>`;
    }).join('');
    const arv = document.getElementById('arvore-camadas');
    arv.innerHTML = html || '<p class="dica">Nenhuma camada encontrada.</p>';
    // lembra quais grupos estão abertos, para não fecharem quando a lista é redesenhada
    this._temasAbertos = this._temasAbertos || new Set();
    arv.querySelectorAll('details.tema').forEach(d => d.addEventListener('toggle', () => { if (!b) { if (d.open) this._temasAbertos.add(d.dataset.tema); else this._temasAbertos.delete(d.dataset.tema); } }));
    arv.querySelectorAll('input[data-camada]').forEach(i => i.addEventListener('change', e => this.alternarNoLugar(e.target.dataset.camada, e.target.checked)));
    arv.querySelectorAll('.camada .nome').forEach(n => n.addEventListener('click', () => { const i = n.parentElement.querySelector('input'); i.checked = !i.checked; this.alternarNoLugar(i.dataset.camada, i.checked); }));
  },

  // Liga ou desliga pela lista sem perder o lugar: a camada aparece lá em cima, em "Camadas ligadas",
  // e a lista fica parada onde estava, para continuar escolhendo no mesmo grupo.
  alternarNoLugar(id, ligar) {
    const painel = document.getElementById('painel-camadas');
    const linha = () => document.querySelector(`#arvore-camadas input[data-camada="${CSS.escape(id)}"]`);
    const antes = linha() ? linha().getBoundingClientRect().top : null;
    this.alternar(id, ligar, null, true);
    const agora = linha();
    if (antes != null && agora) painel.scrollTop += agora.getBoundingClientRect().top - antes;
  },

  geom(c) { return c.tipo === 'ponto' ? 'ponto' : c.tipo === 'linha' ? 'linha' : 'area'; },
  amostra(id, tam) { const c = this.porId[id]; return App.simbolos.amostraURL([this.geom(c)], this.ativas.get(id), tam || 16); },

  htmlCamada(c) {
    const on = this.ativas.has(c.id);
    const am = on ? `<img class="amostra-img" data-arv-amostra="${c.id}" src="${this.amostra(c.id)}" alt="">`
      : `<span class="amostra ${c.tipo === 'ponto' ? 'ponto' : c.tipo === 'linha' ? 'linha' : ''}" style="background:${c.cor}"></span>`;
    return `<div class="camada" title="${App.esc(c.descricao || '')}"><input type="checkbox" data-camada="${c.id}" ${on ? 'checked' : ''}>${am}
      <span class="nome">${App.esc(c.nome)}</span><span class="qtd">${App.fmt.n(c.registros)}</span></div>`;
  },

  renderAtivas() {
    const el = document.getElementById('camadas-ativas');
    if (!this.ativas.size) { el.innerHTML = ''; this._aberto = null; this.atualizarLegenda(); return; }
    if (this._aberto && !this.ativas.has(this._aberto)) this._aberto = null;
    el.innerHTML = `<h3>Camadas ligadas</h3><div class="ativas-lista">${[...this.ativas.keys()].map(id => {
      const c = this.porId[id], aberto = this._aberto === id;
      return `<div class="camada" title="${App.esc(c.descricao || '')}"><input type="checkbox" checked data-desligar="${id}"><img class="amostra-img" data-amostra="${id}" src="${this.amostra(id)}" alt="">
        <span class="nome">${App.esc(c.nome)}</span><button class="mini${aberto ? ' aberto' : ''}" data-estilo="${id}" aria-expanded="${aberto}">Estilo</button></div>
        <div class="ed-caixa" data-editor="${id}"></div>`;
    }).join('')}</div><h3>Todas as camadas</h3>`;
    el.querySelectorAll('[data-desligar]').forEach(i => i.addEventListener('change', e => this.alternar(e.target.dataset.desligar, false)));
    el.querySelectorAll('[data-estilo]').forEach(b => b.addEventListener('click', () => { this._aberto = this._aberto === b.dataset.estilo ? null : b.dataset.estilo; this.renderAtivas(); }));
    if (this._aberto) {
      const id = this._aberto, caixa = el.querySelector(`[data-editor="${CSS.escape(id)}"]`);
      App.simbolos.editor(caixa, [this.geom(this.porId[id])], this.ativas.get(id), () => {
        this.estilizar(id);
        const url = this.amostra(id);
        document.querySelectorAll(`[data-amostra="${CSS.escape(id)}"], [data-arv-amostra="${CSS.escape(id)}"]`).forEach(i => { i.src = url; });
        this.atualizarLegenda();
      });
    }
    this.atualizarLegenda();
  },

  idsMapa(id) { return (this._ids && this._ids[id]) || []; },

  // opcoes: estilo salvo (receita), com cor, opacidade, simbolo, tamanho, contorno etc.
  alternar(id, ligar, opcoes, daLista) {
    const c = this.porId[id]; if (!c) return;
    const m = App.mapa;
    this._ids = this._ids || {};
    if (ligar) {
      if (!this.ativas.has(id)) this.ativas.set(id, App.simbolos.completar([this.geom(c)], c.cor, opcoes));
      this.estilizar(id);
      if (!opcoes && !daLista) this._aberto = id;
    } else {
      this.ativas.delete(id);
      this.idsMapa(id).forEach(l => { if (m.getLayer(l)) m.removeLayer(l); });
      delete this._ids[id];
    }
    this.renderAtivas();
    this.renderArvore();
  },

  estilizar(id) {
    const c = this.porId[id];
    this._ids[id] = App.simbolos.aplicar(App.mapa, 'cam_' + id, { source: App.fonte(c.id), 'source-layer': c.id }, [this.geom(c)], this.ativas.get(id), 'marcador-camadas');
  },

  atualizarLegenda() {
    if (!this.ativas.size) { App.legenda.definir('camadas', null); return; }
    App.legenda.definir('camadas', {
      titulo: 'Camadas',
      itens: [...this.ativas.entries()].map(([id, a]) => ({ cor: a.cor, rotulo: this.porId[id].nome, geoms: [this.geom(this.porId[id])], estilo: { ...a } })),
    });
  },

  // Clique no mapa: mostra os atributos da feição mais acima
  aoClicar(e) {
    const ids = [...this.ativas.keys()].flatMap(id => this.idsMapa(id)).filter(l => App.mapa.getLayer(l));
    if (!ids.length) return false;
    const fs = App.mapa.queryRenderedFeatures([[e.point.x - 4, e.point.y - 4], [e.point.x + 4, e.point.y + 4]], { layers: ids });
    if (!fs.length) return false;
    const f = fs[0], c = this.porId[f.sourceLayer];
    // título: o nome do item (campo_nome do catálogo); embaixo, de que camada ele é
    const nomeItem = c && c.campo_nome && f.properties[c.campo_nome] ? String(f.properties[c.campo_nome]) : '';
    const cab = c ? `<p class="dica">${App.esc(c.nome)}${c.descricao ? ' · ' + App.esc(c.descricao) : ''}</p>` : '';
    App.detalhes.mostrar(nomeItem || (c ? c.nome : 'Detalhes'), cab + App.detalhes.tabelaPropriedades(f.properties) + (fs.length > 1 ? `<p class="dica">Mais ${fs.length - 1} item(ns) neste ponto.</p>` : ''));
    return true;
  },

  estado() { return [...this.ativas.entries()].map(([id, a]) => ({ id, ...a })); },
  aplicar(lista) {
    [...this.ativas.keys()].forEach(id => this.alternar(id, false));
    (lista || []).forEach(c => this.alternar(c.id, true, c));
    this._aberto = null; this.renderAtivas();
  },
};
