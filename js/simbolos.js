// Símbolos de ponto, padrões de preenchimento e o editor de estilo.
// Usado pelas abas Camadas e Dados, pela legenda e pela exportação em JPG.
App.simbolos = {
  FORMAS: [
    { id: 'circulo', nome: 'Círculo' }, { id: 'quadrado', nome: 'Quadrado' }, { id: 'triangulo', nome: 'Triângulo' },
    { id: 'losango', nome: 'Losango' }, { id: 'estrela', nome: 'Estrela' }, { id: 'hexagono', nome: 'Hexágono' }, { id: 'pino', nome: 'Alfinete' },
  ],
  // Ícones por grupo (o grupo só organiza o editor; na receita vale o id)
  GRUPOS_ICONES: [
    { id: 'saude', nome: 'Saúde e cuidado' }, { id: 'educacao', nome: 'Educação, cultura e esporte' }, { id: 'transporte', nome: 'Transporte' },
    { id: 'cidade', nome: 'Cidade e serviços' }, { id: 'trabalho', nome: 'Trabalho e economia' }, { id: 'pessoas', nome: 'Pessoas e campanha' }, { id: 'sinais', nome: 'Sinais e texto' },
  ],
  ICONES: [
    { id: 'saude', nome: 'Saúde', g: 'saude' }, { id: 'hospital', nome: 'Hospital', g: 'saude' }, { id: 'farmacia', nome: 'Farmácia e remédio', g: 'saude' },
    { id: 'coracao', nome: 'Cuidado e assistência', g: 'saude' }, { id: 'bebe', nome: 'Criança e creche', g: 'saude' }, { id: 'acessibilidade', nome: 'Acessibilidade', g: 'saude' },
    { id: 'alimentacao', nome: 'Alimentação e restaurante', g: 'saude' },
    { id: 'escola', nome: 'Educação', g: 'educacao' }, { id: 'capelo', nome: 'Faculdade e formatura', g: 'educacao' }, { id: 'biblioteca', nome: 'Biblioteca', g: 'educacao' },
    { id: 'musica', nome: 'Cultura e música', g: 'educacao' }, { id: 'esporte', nome: 'Esporte', g: 'educacao' }, { id: 'igreja', nome: 'Templo e religião', g: 'educacao' },
    { id: 'onibus', nome: 'Ônibus', g: 'transporte' }, { id: 'trem', nome: 'Trem', g: 'transporte' }, { id: 'metro', nome: 'Metrô', g: 'transporte', txt: 'M' },
    { id: 'bicicleta', nome: 'Bicicleta', g: 'transporte' }, { id: 'carro', nome: 'Carro e trânsito', g: 'transporte' }, { id: 'estacionamento', nome: 'Estacionamento', g: 'transporte', txt: 'P' },
    { id: 'casa', nome: 'Moradia', g: 'cidade' }, { id: 'predio', nome: 'Prédio e condomínio', g: 'cidade' }, { id: 'arvore', nome: 'Árvore e parque', g: 'cidade' },
    { id: 'agua', nome: 'Água e enchente', g: 'cidade' }, { id: 'lixo', nome: 'Lixo e limpeza', g: 'cidade' }, { id: 'lampada', nome: 'Iluminação', g: 'cidade' },
    { id: 'wifi', nome: 'Internet e wi-fi', g: 'cidade' }, { id: 'energia', nome: 'Energia', g: 'cidade' }, { id: 'obra', nome: 'Obra', g: 'cidade' },
    { id: 'fogo', nome: 'Fogo e bombeiros', g: 'cidade' }, { id: 'escudo', nome: 'Segurança', g: 'cidade' }, { id: 'alerta', nome: 'Alerta e risco', g: 'cidade' },
    { id: 'trabalho', nome: 'Trabalho e emprego', g: 'trabalho' }, { id: 'comercio', nome: 'Comércio e compras', g: 'trabalho' }, { id: 'fabrica', nome: 'Indústria', g: 'trabalho' },
    { id: 'dinheiro', nome: 'Dinheiro e renda', g: 'trabalho', txt: '$' },
    { id: 'pessoa', nome: 'Pessoa', g: 'pessoas' }, { id: 'grupo', nome: 'Grupo e comunidade', g: 'pessoas' }, { id: 'balao', nome: 'Conversa e escuta', g: 'pessoas' },
    { id: 'megafone', nome: 'Ação de rua', g: 'pessoas' }, { id: 'urna', nome: 'Voto', g: 'pessoas' }, { id: 'bandeira', nome: 'Bandeira', g: 'pessoas' },
    { id: 'alvo', nome: 'Prioridade', g: 'pessoas' }, { id: 'destaque', nome: 'Destaque', g: 'pessoas' },
    { id: 'info', nome: 'Informação', g: 'sinais' }, { id: 'check', nome: 'Feito', g: 'sinais' }, { id: 'xis', nome: 'Problema', g: 'sinais' },
    { id: 'interrogacao', nome: 'Dúvida', g: 'sinais', txt: '?' }, { id: 'texto', nome: 'Letra ou número (você escreve)', g: 'sinais' },
  ],
  FUNDOS: { circulo: 'Círculo', quadrado: 'Quadrado', nenhum: 'Sem fundo' },
  PADROES: [
    { id: 'liso', nome: 'Liso' }, { id: 'hachura', nome: 'Hachurado' }, { id: 'cruzada', nome: 'Quadriculado' },
    { id: 'pontos', nome: 'Pontilhado' }, { id: 'vazio', nome: 'Só contorno' },
  ],
  TRACOS: { continua: 'Contínua', tracejada: 'Tracejada', pontilhada: 'Pontilhada' },

  ehIcone(id) { return this.ICONES.some(i => i.id === id); },

  // Estilo padrão de cada tipo de geometria
  padrao(geom, cor) {
    if (geom === 'linha') return { cor, opacidade: 0.9, largura: 2, traco: 'continua' };
    if (geom === 'area') return { cor, opacidade: 0.45, padrao: 'liso', contorno: cor, contorno_largura: 1 };
    return { cor, opacidade: 0.9, simbolo: 'circulo', tamanho: 9, contorno: '#ffffff', contorno_largura: 1, fundo: 'circulo', texto: 'A' };
  },

  // Junta o padrão das geometrias presentes com o que veio salvo (receita, banco do navegador), validando cada campo
  completar(geoms, cor, salvo) {
    const e = {}, s = salvo || {}, hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    // a cor salva vale também para o contorno das áreas, quando o contorno não foi salvo
    const base = hex(s.cor) ? s.cor : cor;
    for (const g of geoms) for (const [k, v] of Object.entries(this.padrao(g, base))) if (!(k in e)) e[k] = v;
    const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : undefined;
    const ok = {
      cor: hex(s.cor) ? s.cor : undefined,
      opacidade: num(s.opacidade, 0.05, 1),
      simbolo: [...this.FORMAS, ...this.ICONES].some(x => x.id === s.simbolo) ? s.simbolo : undefined,
      tamanho: num(s.tamanho, 3, 40),
      contorno: hex(s.contorno) ? s.contorno : undefined,
      contorno_largura: num(s.contorno_largura, 0, 6),
      largura: num(s.largura, 0.3, 12),
      traco: this.TRACOS[s.traco] ? s.traco : undefined,
      padrao: this.PADROES.some(x => x.id === s.padrao) ? s.padrao : undefined,
      fundo: this.FUNDOS[s.fundo] ? s.fundo : undefined,
      texto: typeof s.texto === 'string' && s.texto.trim() ? s.texto.trim().slice(0, 3) : undefined,
    };
    for (const [k, v] of Object.entries(ok)) if (v !== undefined && k in e) e[k] = v;
    return e;
  },

  // Cor do pictograma: branco sobre cores escuras, grafite sobre cores claras
  contraste(cor) {
    const [r, g, b] = App.hexParaRgb(cor);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.66 ? '#1d2330' : '#ffffff';
  },

  // Caminho das formas, centradas em (cx, cy), cabendo num círculo de raio r
  caminho(ctx, forma, cx, cy, r) {
    const poli = (pts) => { pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); };
    const reg = (n, R, a0, dy = 0) => poli([...Array(n)].map((_, i) => { const a = a0 + i * 2 * Math.PI / n; return [cx + R * Math.cos(a), cy + dy + R * Math.sin(a)]; }));
    switch (forma) {
      case 'quadrado': { const s = r * 0.88; ctx.rect(cx - s, cy - s, 2 * s, 2 * s); break; }
      case 'triangulo': { const R = r * 1.15; reg(3, R, -Math.PI / 2, R * 0.25); break; }
      case 'losango': poli([[cx, cy - r], [cx + r * 0.8, cy], [cx, cy + r], [cx - r * 0.8, cy]]); break;
      case 'estrela': {
        const R = r * 1.08, ri = R * 0.45, pts = [];
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : R; pts.push([cx + rr * Math.cos(a), cy + R * 0.1 + rr * Math.sin(a)]); }
        poli(pts); break;
      }
      case 'hexagono': reg(6, r, 0); break;
      case 'pino': {
        // cabeça redonda com a ponta embaixo, ligadas pelas tangentes ao círculo
        const hy = cy - r * 0.3, h = r * 0.66, a = Math.asin(h / (r * 1.3));
        ctx.arc(cx, hy, h, Math.PI - a, a + 2 * Math.PI, false);
        ctx.lineTo(cx, cy + r);
        ctx.closePath();
        break;
      }
      default: ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
  },

  // Pictogramas num quadrado de -1 a 1, desenhados num canvas à parte (os recortes ficam transparentes)
  // e depois colados no contexto. Assim o mesmo desenho serve com fundo redondo, quadrado ou sem fundo.
  pictograma(ctx, id, cx, cy, s, cor, halo, haloLarg, texto) {
    const t = ctx.getTransform(), k = Math.hypot(t.a, t.b) || 1;
    const extra = halo ? haloLarg : 0, lado = Math.max(4, Math.ceil((2 * s + 2 * extra) * k) + 2);
    const cv = document.createElement('canvas'); cv.width = cv.height = lado;
    const c = cv.getContext('2d');
    c.setTransform(k * s, 0, 0, k * s, lado / 2, lado / 2);
    c.fillStyle = cor; c.strokeStyle = cor; c.lineJoin = 'round'; c.lineCap = 'round';
    this.desenharIcone(c, id, texto, k * s);
    const x0 = cx - lado / 2 / k, y0 = cy - lado / 2 / k;
    if (halo && haloLarg > 0) {
      const h = document.createElement('canvas'); h.width = h.height = lado;
      const hc = h.getContext('2d'); hc.drawImage(cv, 0, 0); hc.globalCompositeOperation = 'source-in'; hc.fillStyle = halo; hc.fillRect(0, 0, lado, lado);
      const passos = 16;
      for (let i = 0; i < passos; i++) { const a = i * 2 * Math.PI / passos; ctx.drawImage(h, x0 + Math.cos(a) * haloLarg, y0 + Math.sin(a) * haloLarg, lado / k, lado / k); }
    }
    ctx.drawImage(cv, x0, y0, lado / k, lado / k);
  },

  desenharIcone(c, id, texto, escalaPx) {
    const P = (pts) => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
    const C = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
    const R = (x, y, w, h, rr = 0) => { c.beginPath(); if (rr && c.roundRect) c.roundRect(x, y, w, h, rr); else c.rect(x, y, w, h); c.fill(); };
    const L = (lw, pts) => { c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
    const X = (f) => { c.save(); c.globalCompositeOperation = 'destination-out'; f(); c.restore(); };
    const pessoa = (x, y, k) => { C(x, y - 0.55 * k, 0.33 * k); c.beginPath(); c.arc(x, y + 0.38 * k, 0.62 * k, Math.PI, 2 * Math.PI); c.lineTo(x + 0.62 * k, y + 0.92 * k); c.lineTo(x - 0.62 * k, y + 0.92 * k); c.closePath(); c.fill(); };
    const letra = (txt) => {
      // texto em pixels reais, para sair nítido em qualquer escala
      const n = String(txt || '').length || 1, tam = n === 1 ? 1.9 : n === 2 ? 1.42 : 1.06;
      c.save(); c.scale(1 / escalaPx, 1 / escalaPx);
      c.font = `800 ${tam * escalaPx}px system-ui, "Segoe UI", Roboto, Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(txt || '?'), 0, 0.1 * escalaPx); c.restore();
    };
    const def = this.ICONES.find(i => i.id === id);
    if (def && def.txt) { letra(def.txt); return; }
    switch (id) {
      case 'saude': R(-0.27, -0.85, 0.54, 1.7); R(-0.85, -0.27, 1.7, 0.54); break;
      case 'hospital': R(-0.72, -0.82, 0.38, 1.64, 0.04); R(0.34, -0.82, 0.38, 1.64, 0.04); R(-0.4, -0.18, 0.8, 0.36); break;
      case 'farmacia':
        c.save(); c.rotate(-Math.PI / 4); R(-0.38, -0.95, 0.76, 1.9, 0.38); X(() => R(-0.5, -0.05, 1, 0.1)); X(() => R(-0.22, 0.12, 0.44, 0.62, 0.2)); c.restore(); break;
      case 'coracao':
        c.beginPath(); c.moveTo(0, 0.88); c.bezierCurveTo(-0.22, 0.66, -0.96, 0.2, -0.96, -0.3); c.bezierCurveTo(-0.96, -0.78, -0.4, -0.98, 0, -0.5);
        c.bezierCurveTo(0.4, -0.98, 0.96, -0.78, 0.96, -0.3); c.bezierCurveTo(0.96, 0.2, 0.22, 0.66, 0, 0.88); c.closePath(); c.fill(); break;
      case 'bebe':
        c.beginPath(); c.moveTo(-0.05, -0.05); c.arc(-0.05, -0.05, 0.66, Math.PI, 1.5 * Math.PI); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-0.74, 0.02); c.lineTo(0.74, 0.02); c.arc(0, 0.02, 0.74, 0, Math.PI); c.closePath(); c.fill();
        L(0.13, [[0.72, 0.02], [0.95, -0.42]]); C(-0.42, 0.86, 0.15); C(0.42, 0.86, 0.15); break;
      case 'acessibilidade':
        C(-0.12, -0.76, 0.18); L(0.17, [[-0.2, -0.45], [-0.14, 0.1], [0.38, 0.1], [0.62, 0.66], [0.82, 0.6]]); L(0.15, [[-0.17, -0.18], [0.28, -0.18]]);
        c.lineWidth = 0.14; c.beginPath(); c.arc(-0.14, 0.38, 0.52, -0.55 * Math.PI, 0.28 * Math.PI, true); c.stroke(); break;
      case 'alimentacao':
        R(-0.66, -0.92, 0.1, 0.55); R(-0.44, -0.92, 0.1, 0.55); R(-0.22, -0.92, 0.1, 0.55); R(-0.66, -0.42, 0.54, 0.18, 0.08); R(-0.46, -0.3, 0.14, 1.22, 0.05);
        c.beginPath(); c.moveTo(0.3, -0.92); c.quadraticCurveTo(0.72, -0.62, 0.62, -0.05); c.lineTo(0.3, -0.05); c.closePath(); c.fill(); R(0.3, -0.12, 0.14, 1.04, 0.05); break;
      case 'escola':
        P([[-0.92, -0.62], [-0.07, -0.45], [-0.07, 0.8], [-0.92, 0.62]]); P([[0.92, -0.62], [0.07, -0.45], [0.07, 0.8], [0.92, 0.62]]); break;
      case 'capelo':
        P([[-1, -0.32], [0, -0.78], [1, -0.32], [0, 0.14]]);
        c.beginPath(); c.moveTo(-0.56, -0.02); c.lineTo(-0.56, 0.42); c.quadraticCurveTo(0, 0.78, 0.56, 0.42); c.lineTo(0.56, -0.02); c.closePath(); c.fill();
        X(() => L(0.12, [[-0.62, -0.14], [0, 0.16], [0.62, -0.14]])); L(0.08, [[0.78, -0.36], [0.78, 0.3]]); C(0.78, 0.36, 0.11); break;
      case 'biblioteca':
        R(-0.88, -0.72, 0.42, 1.6, 0.05); R(-0.38, -0.92, 0.42, 1.8, 0.05);
        c.save(); c.translate(0.5, 0.88); c.rotate(-0.33); R(-0.21, -1.7, 0.42, 1.7, 0.05); c.restore();
        X(() => { R(-0.88, -0.45, 0.42, 0.08); R(-0.38, -0.62, 0.42, 0.08); R(-0.88, 0.55, 0.42, 0.08); R(-0.38, 0.55, 0.42, 0.08); }); break;
      case 'musica':
        c.save(); c.translate(-0.3, 0.55); c.rotate(-0.4); c.scale(1.25, 0.9); C(0, 0, 0.32); c.restore();
        R(-0.02, -0.9, 0.14, 1.42);
        c.beginPath(); c.moveTo(0.1, -0.9); c.bezierCurveTo(0.2, -0.45, 0.82, -0.45, 0.6, 0.1); c.bezierCurveTo(0.62, -0.28, 0.32, -0.38, 0.1, -0.48); c.closePath(); c.fill(); break;
      case 'esporte': {
        C(0, 0, 0.92);
        const pts = [...Array(5)].map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; return [Math.cos(a), Math.sin(a)]; });
        X(() => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x * 0.34, y * 0.34) : c.moveTo(x * 0.34, y * 0.34)); c.closePath(); c.fill(); pts.forEach(([x, y]) => L(0.1, [[x * 0.34, y * 0.34], [x * 0.95, y * 0.95]])); });
        break;
      }
      case 'igreja':
        R(-0.56, -0.1, 1.12, 1.0); P([[-0.72, -0.04], [0, -0.6], [0.72, -0.04]]); R(-0.07, -1.0, 0.14, 0.48); R(-0.22, -0.86, 0.44, 0.12);
        X(() => { c.beginPath(); c.moveTo(-0.19, 0.92); c.lineTo(-0.19, 0.46); c.arc(0, 0.46, 0.19, Math.PI, 2 * Math.PI); c.lineTo(0.19, 0.92); c.closePath(); c.fill(); }); break;
      case 'onibus':
        R(-0.72, -0.88, 1.44, 1.56, 0.22);
        X(() => { R(-0.54, -0.62, 1.08, 0.56, 0.06); C(-0.38, 0.36, 0.11); C(0.38, 0.36, 0.11); });
        R(-0.6, 0.62, 0.3, 0.3, 0.06); R(0.3, 0.62, 0.3, 0.3, 0.06); break;
      case 'trem':
        R(-0.62, -0.92, 1.24, 1.5, 0.38);
        X(() => { R(-0.44, -0.58, 0.88, 0.48, 0.08); C(-0.3, 0.26, 0.11); C(0.3, 0.26, 0.11); });
        L(0.17, [[-0.32, 0.62], [-0.58, 0.95]]); L(0.17, [[0.32, 0.62], [0.58, 0.95]]); break;
      case 'bicicleta':
        c.lineWidth = 0.13; c.beginPath(); c.arc(-0.52, 0.3, 0.38, 0, 7); c.stroke(); c.beginPath(); c.arc(0.52, 0.3, 0.38, 0, 7); c.stroke();
        L(0.13, [[-0.52, 0.3], [-0.12, -0.32], [0.36, -0.32], [0.52, 0.3]]); L(0.13, [[-0.52, 0.3], [0.06, 0.3], [0.36, -0.32]]);
        L(0.13, [[-0.12, -0.32], [-0.18, -0.55]]); L(0.15, [[-0.34, -0.56], [-0.02, -0.56]]); L(0.13, [[0.36, -0.32], [0.3, -0.6], [0.48, -0.6]]); break;
      case 'carro':
        R(-0.96, -0.16, 1.92, 0.62, 0.16); P([[-0.62, -0.14], [-0.36, -0.66], [0.36, -0.66], [0.66, -0.14]]);
        X(() => { P([[-0.46, -0.2], [-0.27, -0.54], [-0.04, -0.54], [-0.04, -0.2]]); P([[0.04, -0.2], [0.04, -0.54], [0.28, -0.54], [0.49, -0.2]]); C(-0.5, 0.46, 0.29); C(0.5, 0.46, 0.29); });
        C(-0.5, 0.46, 0.2); C(0.5, 0.46, 0.2); break;
      case 'casa':
        P([[-1, -0.02], [0, -0.95], [1, -0.02]]); R(-0.68, -0.1, 1.36, 0.98);
        X(() => R(-0.19, 0.32, 0.38, 0.56)); break;
      case 'predio':
        R(-0.58, -0.95, 1.16, 1.9, 0.05);
        X(() => { for (const y of [-0.74, -0.4, -0.06, 0.28]) { R(-0.38, y, 0.26, 0.2); R(0.12, y, 0.26, 0.2); } R(-0.13, 0.6, 0.26, 0.36); }); break;
      case 'arvore':
        C(0, -0.32, 0.6); C(-0.42, -0.02, 0.4); C(0.42, -0.02, 0.4); R(-0.13, 0.15, 0.26, 0.8); break;
      case 'agua':
        c.beginPath(); c.moveTo(0, -0.95); c.bezierCurveTo(0.18, -0.58, 0.68, -0.12, 0.68, 0.3); c.arc(0, 0.3, 0.68, 0, Math.PI, false);
        c.bezierCurveTo(-0.68, -0.12, -0.18, -0.58, 0, -0.95); c.closePath(); c.fill(); break;
      case 'lixo':
        R(-0.72, -0.74, 1.44, 0.18, 0.05); R(-0.2, -0.92, 0.4, 0.16, 0.05); P([[-0.6, -0.5], [0.6, -0.5], [0.48, 0.94], [-0.48, 0.94]]);
        X(() => { R(-0.32, -0.3, 0.1, 1.02); R(-0.05, -0.3, 0.1, 1.02); R(0.22, -0.3, 0.1, 1.02); }); break;
      case 'lampada':
        C(0, -0.28, 0.62); P([[-0.34, 0.12], [0.34, 0.12], [0.26, 0.5], [-0.26, 0.5]]); R(-0.26, 0.56, 0.52, 0.14, 0.04); R(-0.18, 0.75, 0.36, 0.16, 0.07); break;
      case 'wifi':
        c.lineWidth = 0.17; for (const r of [0.34, 0.68, 1.0]) { c.beginPath(); c.arc(0, 0.6, r, 1.24 * Math.PI, 1.76 * Math.PI); c.stroke(); } C(0, 0.6, 0.14); break;
      case 'energia': P([[0.18, -0.96], [-0.62, 0.12], [-0.06, 0.12], [-0.22, 0.96], [0.62, -0.16], [0.06, -0.16]]); break;
      case 'obra':
        P([[-0.16, -0.92], [0.16, -0.92], [0.6, 0.68], [-0.6, 0.68]]); R(-0.88, 0.68, 1.76, 0.22, 0.05);
        X(() => { R(-1, -0.42, 2, 0.17); R(-1, 0.1, 2, 0.17); }); break;
      case 'fogo':
        c.beginPath(); c.moveTo(0.05, -0.96); c.bezierCurveTo(0.2, -0.5, 0.74, -0.32, 0.7, 0.26); c.bezierCurveTo(0.67, 0.72, 0.35, 0.96, 0, 0.96);
        c.bezierCurveTo(-0.38, 0.96, -0.72, 0.68, -0.7, 0.22); c.bezierCurveTo(-0.68, -0.12, -0.45, -0.28, -0.36, -0.56); c.bezierCurveTo(-0.18, -0.3, -0.06, -0.3, 0.05, -0.96); c.closePath(); c.fill();
        X(() => { c.beginPath(); c.moveTo(0, 0.1); c.bezierCurveTo(0.12, 0.3, 0.34, 0.42, 0.3, 0.62); c.bezierCurveTo(0.27, 0.8, 0.12, 0.86, 0, 0.86); c.bezierCurveTo(-0.14, 0.86, -0.3, 0.78, -0.3, 0.6); c.bezierCurveTo(-0.3, 0.42, -0.1, 0.32, 0, 0.1); c.closePath(); c.fill(); }); break;
      case 'escudo':
        c.beginPath(); c.moveTo(0, -0.92); c.lineTo(0.76, -0.62); c.lineTo(0.76, -0.02); c.quadraticCurveTo(0.7, 0.66, 0, 0.96); c.quadraticCurveTo(-0.7, 0.66, -0.76, -0.02); c.lineTo(-0.76, -0.62); c.closePath(); c.fill(); break;
      case 'alerta':
        P([[0, -0.92], [0.98, 0.78], [-0.98, 0.78]]); X(() => { R(-0.09, -0.36, 0.18, 0.66, 0.06); C(0, 0.52, 0.11); }); break;
      case 'trabalho':
        L(0.15, [[-0.3, -0.44], [-0.3, -0.76], [0.3, -0.76], [0.3, -0.44]]); R(-0.92, -0.46, 1.84, 1.28, 0.16);
        X(() => R(-0.92, 0.04, 1.84, 0.09)); R(-0.13, -0.04, 0.26, 0.24, 0.04); break;
      case 'comercio':
        P([[-0.7, -0.34], [0.7, -0.34], [0.82, 0.92], [-0.82, 0.92]]); c.lineWidth = 0.14; c.beginPath(); c.arc(0, -0.34, 0.36, Math.PI, 2 * Math.PI); c.stroke(); break;
      case 'fabrica':
        P([[-0.96, 0.92], [-0.96, -0.12], [-0.46, 0.22], [-0.46, -0.12], [0.04, 0.22], [0.04, -0.12], [0.54, 0.22], [0.96, 0.22], [0.96, 0.92]]); R(0.56, -0.92, 0.32, 1.3);
        X(() => { R(-0.76, 0.46, 0.26, 0.2); R(-0.26, 0.46, 0.26, 0.2); R(0.24, 0.46, 0.26, 0.2); }); break;
      case 'pessoa': pessoa(0, 0, 1); break;
      case 'grupo': pessoa(-0.44, 0.08, 0.6); pessoa(0.44, 0.08, 0.6); X(() => C(0, -0.1, 0.42)); pessoa(0, -0.08, 0.72); break;
      case 'balao':
        R(-0.92, -0.82, 1.84, 1.26, 0.3); P([[-0.46, 0.38], [-0.04, 0.38], [-0.62, 0.96]]);
        X(() => { C(-0.42, -0.19, 0.12); C(0, -0.19, 0.12); C(0.42, -0.19, 0.12); }); break;
      case 'megafone':
        P([[-0.52, -0.26], [0.78, -0.86], [0.78, 0.86], [-0.52, 0.26]]); R(-0.86, -0.27, 0.3, 0.54, 0.06); P([[-0.38, 0.26], [-0.12, 0.26], [-0.02, 0.78], [-0.28, 0.78]]); break;
      case 'urna':
        R(-0.36, -0.96, 0.72, 0.78, 0.04); R(-0.82, -0.12, 1.64, 1.02, 0.1); X(() => R(-0.5, -0.12, 1.0, 0.13)); break;
      case 'bandeira':
        R(-0.68, -0.92, 0.15, 1.86, 0.05); P([[-0.53, -0.86], [0.84, -0.86], [0.52, -0.46], [0.84, -0.06], [-0.53, -0.06]]); break;
      case 'alvo': C(0, 0, 0.94); X(() => C(0, 0, 0.72)); C(0, 0, 0.5); X(() => C(0, 0, 0.28)); C(0, 0, 0.14); break;
      case 'destaque': {
        const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1.0; pts.push([r * Math.cos(a), 0.08 + r * Math.sin(a)]); } P(pts); break;
      }
      case 'info': C(0, -0.62, 0.17); R(-0.13, -0.3, 0.26, 1.12, 0.05); break;
      case 'check': L(0.3, [[-0.66, 0.04], [-0.2, 0.5], [0.7, -0.46]]); break;
      case 'xis': L(0.3, [[-0.56, -0.56], [0.56, 0.56]]); L(0.3, [[0.56, -0.56], [-0.56, 0.56]]); break;
      case 'texto': letra(texto); break;
    }
  },

  // Desenha um símbolo de ponto com diâmetro t
  desenharPonto(ctx, cx, cy, t, e, lw) {
    const r = t / 2, icone = this.ehIcone(e.simbolo), fundo = icone ? (e.fundo || 'circulo') : null;
    lw = lw == null ? (e.contorno_largura || 0) : lw;
    ctx.save(); ctx.lineJoin = 'round'; ctx.globalAlpha = 1;
    if (fundo === 'nenhum') {
      // só o desenho, na cor escolhida, com o contorno fazendo um halo em volta
      this.pictograma(ctx, e.simbolo, cx, cy, r * 0.92, e.cor, lw > 0 ? (e.contorno || '#ffffff') : null, lw, e.texto);
      ctx.restore(); return;
    }
    ctx.beginPath();
    if (fundo === 'quadrado') { const q = r * 0.9; if (ctx.roundRect) ctx.roundRect(cx - q, cy - q, 2 * q, 2 * q, r * 0.28); else ctx.rect(cx - q, cy - q, 2 * q, 2 * q); }
    else this.caminho(ctx, icone ? 'circulo' : e.simbolo, cx, cy, r);
    ctx.fillStyle = e.cor; ctx.fill();
    if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = e.contorno || '#ffffff'; ctx.stroke(); }
    if (icone) this.pictograma(ctx, e.simbolo, cx, cy, r * (fundo === 'quadrado' ? 0.64 : 0.6), this.contraste(e.cor), null, 0, e.texto);
    else if (e.simbolo === 'pino') { ctx.beginPath(); ctx.arc(cx, cy - r * 0.3, r * 0.26, 0, Math.PI * 2); ctx.fillStyle = this.contraste(e.cor); ctx.fill(); }
    ctx.restore();
  },

  // Ladrilho do padrão de preenchimento (lado L, em unidades do contexto, vezes a escala pr)
  canvasPadrao(padrao, cor, pr) {
    const L = 9, cv = document.createElement('canvas'); cv.width = cv.height = Math.max(4, Math.round(L * pr));
    const ctx = cv.getContext('2d'), k = cv.width / L; ctx.scale(k, k);
    ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = 1.5; ctx.lineCap = 'square';
    const linha = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
    if (padrao === 'hachura' || padrao === 'cruzada') for (const o of [-L, 0, L]) linha(o, L, o + L, 0);
    if (padrao === 'cruzada') for (const o of [-L, 0, L]) linha(o, 0, o + L, L);
    if (padrao === 'pontos') { ctx.beginPath(); ctx.arc(L / 4, L / 4, 1.3, 0, 7); ctx.arc(3 * L / 4, 3 * L / 4, 1.3, 0, 7); ctx.fill(); }
    if (padrao === 'liso') ctx.fillRect(0, 0, L, L);
    return cv;
  },

  // Imagens registradas no MapLibre (geradas em alta resolução para a exportação)
  imagemPonto(m, e) {
    const k = ['sim', e.simbolo, e.cor, e.contorno, e.contorno_largura, e.tamanho, e.fundo || '', e.simbolo === 'texto' ? e.texto : ''].join('|');
    if (!m.hasImage(k)) {
      const pr = 4, lw = e.contorno_largura || 0, lado = Math.ceil(e.tamanho * 1.25 + lw + 2);
      const cv = document.createElement('canvas'); cv.width = cv.height = lado * pr;
      const ctx = cv.getContext('2d'); ctx.scale(pr, pr);
      const cy = e.simbolo === 'pino' ? lado - e.tamanho / 2 - lw / 2 - 1 : lado / 2;
      this.desenharPonto(ctx, lado / 2, cy, e.tamanho, e);
      m.addImage(k, ctx.getImageData(0, 0, cv.width, cv.height), { pixelRatio: pr });
    }
    return k;
  },
  imagemPadrao(m, padrao, cor) {
    const k = 'pad|' + padrao + '|' + cor;
    if (!m.hasImage(k)) { const cv = this.canvasPadrao(padrao, cor, 4); m.addImage(k, cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), { pixelRatio: 4 }); }
    return k;
  },

  // Cria ou atualiza as camadas MapLibre de um conjunto de feições com o estilo dado.
  // fonte: { source, 'source-layer'? }; geoms: lista de 'ponto' | 'linha' | 'area'; antes: camada marcadora.
  aplicar(m, base, fonte, geoms, e, antes) {
    const misto = geoms.length > 1, ids = [];
    const filtro = { ponto: ['==', '$type', 'Point'], linha: ['==', '$type', 'LineString'], area: ['==', '$type', 'Polygon'] };
    const z = v => ['interpolate', ['linear'], ['zoom'], 9, v * 0.5, 13, v, 16, v * 1.4];
    const proxima = (id) => { const ls = m.getStyle().layers, i = ls.findIndex(l => l.id === id); return i >= 0 && ls[i + 1] ? ls[i + 1].id : antes; };
    // as camadas ficam agrupadas: áreas embaixo, linhas no meio, pontos em cima
    const marcador = { area: 'marcador-areas', linha: 'marcador-linhas', ponto: antes };
    const garantir = (id, tipo, g, layout) => {
      const l = m.getLayer(id);
      let pos = m.getLayer(marcador[g]) ? marcador[g] : antes;
      if (l && l.type !== tipo) { pos = proxima(id); m.removeLayer(id); }
      if (!m.getLayer(id)) {
        const def = { id, type: tipo, ...fonte, layout: layout || {}, paint: {} };
        if (misto) def.filter = filtro[g];
        m.addLayer(def, pos);
      }
      ids.push(id);
    };
    const P = (id, k, v) => m.setPaintProperty(id, k, v), L = (id, k, v) => m.setLayoutProperty(id, k, v);
    // num GeoJSON com áreas, linhas e pontos juntos, a opacidade vale para as áreas; linhas e pontos ficam mais fortes
    const opLP = misto && geoms.includes('area') ? Math.min(1, e.opacidade + 0.45) : e.opacidade;
    for (const g of ['area', 'linha', 'ponto']) {
      if (!geoms.includes(g)) { [base + '_' + g, base + '_' + g + '_borda'].forEach(id => { if (m.getLayer(id)) m.removeLayer(id); }); continue; }
      if (g === 'area') {
        const id = base + '_area', idb = id + '_borda', vazio = e.padrao === 'vazio';
        garantir(id, 'fill', g); garantir(idb, 'line', g, { 'line-join': 'round' });
        P(id, 'fill-color', e.cor);
        P(id, 'fill-pattern', e.padrao === 'liso' || vazio ? undefined : this.imagemPadrao(m, e.padrao, e.cor));
        P(id, 'fill-opacity', vazio ? 0 : e.opacidade);
        P(idb, 'line-color', e.contorno);
        P(idb, 'line-width', z(e.contorno_largura));
        P(idb, 'line-opacity', Math.min(1, e.opacidade + (vazio ? 0.5 : 0.3)));
      } else if (g === 'linha') {
        const id = base + '_linha';
        garantir(id, 'line', g, { 'line-join': 'round' });
        P(id, 'line-color', e.cor); P(id, 'line-width', z(e.largura)); P(id, 'line-opacity', opLP);
        P(id, 'line-dasharray', e.traco === 'tracejada' ? [3, 2] : e.traco === 'pontilhada' ? [0.1, 2] : undefined);
        L(id, 'line-cap', e.traco === 'pontilhada' ? 'round' : 'butt');
      } else {
        const id = base + '_ponto', circ = e.simbolo === 'circulo';
        garantir(id, circ ? 'circle' : 'symbol', g, circ ? {} : { 'icon-allow-overlap': true, 'icon-ignore-placement': true });
        if (circ) {
          P(id, 'circle-color', e.cor); P(id, 'circle-radius', z(e.tamanho / 2)); P(id, 'circle-opacity', opLP);
          P(id, 'circle-stroke-color', e.contorno); P(id, 'circle-stroke-width', z(e.contorno_largura)); P(id, 'circle-stroke-opacity', opLP);
        } else {
          L(id, 'icon-image', this.imagemPonto(m, e));
          L(id, 'icon-size', ['interpolate', ['linear'], ['zoom'], 9, 0.5, 13, 1, 16, 1.4]);
          L(id, 'icon-anchor', e.simbolo === 'pino' ? 'bottom' : 'center');
          P(id, 'icon-opacity', opLP);
        }
      }
    }
    return ids;
  },

  // Amostra para legenda, lista e exportação. esc = pixels por unidade (para o padrão de preenchimento).
  desenharAmostra(ctx, x, y, w, h, geoms, e, esc = 1) {
    const g = geoms[0];
    ctx.save();
    if (g === 'ponto') {
      const d = Math.min(w, h) * (e.simbolo === 'pino' ? 0.82 : 0.9);
      const lw = Math.min(d * 0.14, (e.contorno_largura || 0) * d / Math.max(e.tamanho, 6));
      this.desenharPonto(ctx, x + w / 2, y + h / 2 + (e.simbolo === 'pino' ? -h * 0.04 : 0), d, e, lw);
    } else if (g === 'linha') {
      const lw = Math.max(h * 0.1, Math.min(h * 0.24, e.largura * h / 16));
      ctx.globalAlpha = Math.max(0.35, e.opacidade); ctx.strokeStyle = e.cor; ctx.lineWidth = lw;
      ctx.lineCap = e.traco === 'pontilhada' ? 'round' : 'butt';
      if (e.traco === 'tracejada') ctx.setLineDash([w * 0.3, w * 0.12]);
      if (e.traco === 'pontilhada') ctx.setLineDash([0.01, lw * 2]);
      ctx.beginPath(); ctx.moveTo(x + (e.traco === 'pontilhada' ? lw : 0), y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
    } else {
      const b = Math.max(1, (e.contorno_largura || 0) * esc), vazio = e.padrao === 'vazio';
      if (!vazio) {
        ctx.globalAlpha = Math.max(0.3, e.opacidade);
        // ladrilho menor que o do mapa, para o padrão aparecer numa amostra pequena
        ctx.fillStyle = e.padrao === 'liso' ? e.cor : ctx.createPattern(this.canvasPadrao(e.padrao, e.cor, esc * Math.min(0.6, h / esc / 24)), 'repeat');
        ctx.fillRect(x + b / 2, y + b / 2, w - b, h - b);
      }
      if (e.contorno_largura > 0 || vazio) {
        ctx.globalAlpha = Math.min(1, e.opacidade + (vazio ? 0.5 : 0.3)); ctx.strokeStyle = e.contorno; ctx.lineWidth = b;
        ctx.strokeRect(x + b / 2, y + b / 2, w - b, h - b);
      }
    }
    ctx.restore();
  },
  _cacheURL: new Map(),
  amostraURL(geoms, e, tam = 16) {
    const k = JSON.stringify([geoms, e, tam]);
    if (this._cacheURL.has(k)) return this._cacheURL.get(k);
    const pr = 2, cv = document.createElement('canvas'); cv.width = cv.height = tam * pr;
    const ctx = cv.getContext('2d'); ctx.scale(pr, pr);
    this.desenharAmostra(ctx, 0, 0, tam, tam, geoms, e, pr);
    const url = cv.toDataURL();
    if (this._cacheURL.size > 400) this._cacheURL.clear();
    this._cacheURL.set(k, url);
    return url;
  },

  // Editor de estilo. geoms: geometrias presentes; e: objeto de estilo (alterado no lugar); aoMudar(e) a cada mudança.
  editor(el, geoms, e, aoMudar) {
    const temP = geoms.includes('ponto'), temL = geoms.includes('linha'), temA = geoms.includes('area');
    const botoes = (lista, campo) => lista.map(s => `<button type="button" class="ed-sim${e[campo] === s.id ? ' sel' : ''}" data-campo="${campo}" data-v="${s.id}" title="${s.nome}" aria-label="${s.nome}"><canvas width="44" height="44"></canvas></button>`).join('');
    const curto = { saude: 'Saúde', educacao: 'Educação', transporte: 'Transporte', cidade: 'Cidade', trabalho: 'Trabalho', pessoas: 'Pessoas', sinais: 'Sinais' };
    const grupoAtual = this.ehIcone(e.simbolo) ? this.ICONES.find(i => i.id === e.simbolo).g : 'formas';
    const abas = [{ id: 'formas', nome: 'Formas simples' }, ...this.GRUPOS_ICONES];
    el.innerHTML = `<div class="ed">
      <div class="ed-linha"><label>Cor <input type="color" data-k="cor" value="${e.cor}"></label>
        <label class="ed-cresce">Opacidade <input type="range" min="5" max="100" data-k="opacidade" value="${Math.round(e.opacidade * 100)}"></label></div>
      ${temP ? `<div class="ed-rot">Símbolo</div>
        <div class="ed-abas">${abas.map(g => `<button type="button" class="ed-aba${g.id === grupoAtual ? ' sel' : ''}" data-aba="${g.id}" title="${g.nome}">${g.id === 'formas' ? 'Formas' : curto[g.id]}</button>`).join('')}</div>
        <div class="ed-grade" data-grupo="formas"${grupoAtual === 'formas' ? '' : ' hidden'}>${botoes(this.FORMAS, 'simbolo')}</div>
        ${this.GRUPOS_ICONES.map(g => `<div class="ed-grade" data-grupo="${g.id}"${grupoAtual === g.id ? '' : ' hidden'}>${botoes(this.ICONES.filter(i => i.g === g.id), 'simbolo')}</div>`).join('')}
        <div class="ed-linha" data-so-icone><span>Fundo</span><div class="ed-seg">${Object.entries(this.FUNDOS).map(([k, n]) => `<button type="button" data-fundo="${k}" class="${(e.fundo || 'circulo') === k ? 'sel' : ''}">${n}</button>`).join('')}</div></div>
        <div class="ed-linha" data-so-texto><label>Texto no ícone <input type="text" maxlength="3" data-k="texto" value="${App.esc(e.texto || 'A')}" style="width:56px"></label><span class="dica">até 3 letras ou números</span></div>
        <div class="ed-linha"><label class="ed-cresce">Tamanho <input type="range" min="3" max="40" step="1" data-k="tamanho" value="${e.tamanho}"></label></div>` : ''}
      ${temL ? `<div class="ed-linha"><label class="ed-cresce">Largura <input type="range" min="0.5" max="10" step="0.5" data-k="largura" value="${e.largura}"></label>
        <label>Traço <select data-k="traco">${Object.entries(this.TRACOS).map(([k, n]) => `<option value="${k}" ${e.traco === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>` : ''}
      ${temA ? `<div class="ed-rot">Preenchimento</div><div class="ed-grade">${botoes(this.PADROES, 'padrao')}</div>` : ''}
      ${temP || temA ? `<div class="ed-linha"><label>Contorno <input type="color" data-k="contorno" value="${e.contorno}"></label>
        <label class="ed-cresce">Espessura <input type="range" min="0" max="5" step="0.5" data-k="contorno_largura" value="${e.contorno_largura}"></label></div>` : ''}
    </div>`;
    let pendente = false;
    const mudar = () => { if (pendente) return; pendente = true; requestAnimationFrame(() => { pendente = false; aoMudar(e); }); };
    const previas = () => el.querySelectorAll('.ed-grade:not([hidden]) .ed-sim').forEach(b => {
      const cv = b.querySelector('canvas'), ctx = cv.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.scale(2, 2);
      if (b.dataset.campo === 'simbolo') this.desenharPonto(ctx, 11, 11, 19, { ...e, simbolo: b.dataset.v, opacidade: 1 }, Math.min(1.5, e.contorno_largura || 0));
      else this.desenharAmostra(ctx, 2, 2, 18, 18, ['area'], { ...e, padrao: b.dataset.v, opacidade: Math.max(0.6, e.opacidade), contorno_largura: Math.max(1, e.contorno_largura) }, 2);
    });
    const campo = k => el.querySelector(`[data-k="${k}"]`);
    const mostrarExtras = () => {
      const fi = el.querySelector('[data-so-icone]'), ft = el.querySelector('[data-so-texto]');
      if (fi) fi.hidden = !this.ehIcone(e.simbolo);
      if (ft) ft.hidden = e.simbolo !== 'texto';
    };
    el.querySelectorAll('[data-k]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      const k = inp.dataset.k;
      if (k === 'texto') { if (!inp.value.trim()) return; e.texto = inp.value.trim().slice(0, 3); }
      else e[k] = inp.type === 'range' ? (k === 'opacidade' ? inp.value / 100 : Number(inp.value)) : inp.value;
      if (k === 'cor' || k === 'contorno' || k === 'contorno_largura' || k === 'texto') previas();
      mudar();
    }));
    el.querySelectorAll('.ed-aba').forEach(b => b.addEventListener('click', () => {
      el.querySelectorAll('.ed-aba').forEach(x => x.classList.toggle('sel', x === b));
      el.querySelectorAll('.ed-grade[data-grupo]').forEach(g => { g.hidden = g.dataset.grupo !== b.dataset.aba; });
      previas();
    }));
    el.querySelectorAll('[data-fundo]').forEach(b => b.addEventListener('click', () => {
      e.fundo = b.dataset.fundo;
      el.querySelectorAll('[data-fundo]').forEach(x => x.classList.toggle('sel', x === b));
      previas(); mudar();
    }));
    el.querySelectorAll('.ed-sim').forEach(b => b.addEventListener('click', () => {
      const c = b.dataset.campo, v = b.dataset.v;
      e[c] = v;
      el.querySelectorAll(`.ed-sim[data-campo="${c}"]`).forEach(x => x.classList.toggle('sel', x === b));
      if (c === 'simbolo' && (this.ehIcone(v) || v === 'pino') && e.tamanho < 14) { e.tamanho = 16; campo('tamanho').value = 16; }
      if (c === 'padrao' && v !== 'liso' && v !== 'vazio' && e.opacidade < 0.7) { e.opacidade = 0.85; campo('opacidade').value = 85; }
      mostrarExtras(); mudar();
    }));
    mostrarExtras(); previas();
  },
};
