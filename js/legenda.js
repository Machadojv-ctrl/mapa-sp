// Legenda: cada módulo publica seu bloco; a legenda junta tudo (também usada na exportação).
App.legenda = {
  blocos: {},
  ordem: ['eleicao', 'calor', 'dados', 'camadas', 'raio'],
  definir(chave, bloco) { if (bloco) this.blocos[chave] = bloco; else delete this.blocos[chave]; this.render(); },
  lista() { return this.ordem.filter(k => this.blocos[k]).map(k => this.blocos[k]); },
  chaves() { return this.ordem.filter(k => this.blocos[k]); },
  render() {
    const el = document.getElementById('legenda');
    el.innerHTML = this.lista().map(b => {
      let corpo = '';
      if (b.itens) corpo = b.itens.map(i => `<div class="leg-item">${i.estilo ? `<img class="amostra-img" src="${App.simbolos.amostraURL(i.geoms, i.estilo, 16)}" alt="">` : `<span class="amostra ${i.forma || ''}" style="background:${i.cor}"></span>`}<span>${App.esc(i.rotulo)}</span></div>`).join('');
      if (b.gradiente) corpo += `<div class="leg-grad" style="background:linear-gradient(90deg,${b.gradiente.cores.join(',')})"></div><div class="leg-grad-rotulos"><span>${App.esc(b.gradiente.min)}</span><span>${App.esc(b.gradiente.max)}</span></div>`;
      if (b.nota) corpo += `<div class="dica" style="margin-top:4px">${App.esc(b.nota)}</div>`;
      return `<div class="leg-bloco"><div class="leg-titulo">${App.esc(b.titulo)}</div>${corpo}</div>`;
    }).join('');
  },
  // Rótulos de classes a partir de quebras
  // op.minimo: a 1ª classe é só o valor mínimo (ex.: 0%); op.maximo: a última é só o máximo (ex.: 100%)
  rotulosClasses(quebras, fmt, op = {}) {
    const r = [], n = quebras.length - 1;
    for (let i = 0; i < n; i++) {
      const a = quebras[i], b = quebras[i + 1];
      if (a === b || (op.minimo && i === 0)) r.push(fmt(a));
      else if (op.maximo && i === n - 1) r.push(fmt(b));
      else if (op.minimo && i === 1) r.push(`mais de ${fmt(a)} a ${fmt(b)}`);
      else r.push(`${fmt(a)} a ${fmt(b)}`);
    }
    return r;
  },
};
