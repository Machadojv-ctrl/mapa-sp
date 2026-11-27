// Mapa: MapLibre + PMTiles + deck.gl, mapas base, fronteiras e painel de detalhes.
// Mapas base sem chave de acesso (testados em 13/11/2026). A CARTO passou a exigir chave e foi retirada.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
App.MAPAS_BASE = {
  claro: { nome: 'Claro', tiles: [ESRI + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'], ref: [ESRI + 'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}'], max: 16, attr: 'Mapa base © Esri, HERE, Garmin, colaboradores do OpenStreetMap' },
  ruas: { nome: 'Ruas', tiles: [ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}'], max: 19, attr: 'Mapa base © Esri, HERE, Garmin, USGS, colaboradores do OpenStreetMap' },
  escuro: { nome: 'Escuro', tiles: [ESRI + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'], ref: [ESRI + 'Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'], max: 16, attr: 'Mapa base © Esri, HERE, Garmin, colaboradores do OpenStreetMap' },
  osm: { nome: 'OpenStreetMap', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], max: 19, attr: '© colaboradores do OpenStreetMap' },
  satelite: { nome: 'Satélite', tiles: [ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}'], max: 19, attr: 'Imagens © Esri, Maxar, Earthstar Geographics' },
  nenhum: { nome: 'Sem mapa base (funciona sem internet)', tiles: null, attr: '' },
};

App.FRONTEIRAS = {
  distrito: { nome: 'Distritos', camada: 'distrito_municipal_v2', campo: 'nm_distrito_municipal', rotulo: 'distrito' },
  subprefeitura: { nome: 'Subprefeituras', camada: 'subprefeitura_v2', campo: 'nm_subprefeitura', rotulo: 'subprefeitura' },
  setor: { nome: 'Setores censitários', camada: 'setores_censo_2022', campo: 'cd_setor' },
  ubs: { nome: 'Áreas das UBS', camada: 'equipamento_saude_abrangencia_ubs', campo: 'nm_unidade_basica_saude' },
  dre: { nome: 'Diretorias de Educação', camada: 'diretoria_regional_educacao', campo: 'nm_diretoria_rotulo' },
  od: { nome: 'Zonas Origem-Destino', camada: 'zona_origem_destino', campo: 'nm_zona' },
  ponderacao: { nome: 'Áreas de ponderação (IBGE)', camada: 'area_ponderacao_2022', campo: 'nm_area_ponderacao' },
  nenhuma: { nome: 'Nenhuma' },
};

App.urlDados = (arq) => new URL('dados/' + arq, location.href).href;

App.iniciarMapa = () => {
  const protocolo = new pmtiles.Protocol();
  maplibregl.addProtocol('pmtiles', protocolo.tile);
  App.mapa = new maplibregl.Map({
    container: 'mapa',
    style: {
      version: 8,
      sources: {},
      layers: [
        { id: 'fundo', type: 'background', paint: { 'background-color': '#eef0f3' } },
        { id: 'marcador-base', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-preenchimentos', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-analise', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-areas', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-linhas', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-camadas', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-mascara', type: 'background', paint: { 'background-opacity': 0 } },
        { id: 'marcador-fronteira', type: 'background', paint: { 'background-opacity': 0 } },
      ],
    },
    center: [-46.63, -23.65], zoom: 9.7, minZoom: 8, maxZoom: 18,
    preserveDrawingBuffer: true, dragRotate: false, pitchWithRotate: false, attributionControl: false,
  });
  App.mapa.touchZoomRotate.disableRotation();
  App.mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  App.mapa.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-right');
  App.mapa.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Dados: GeoSampa, IBGE, TSE, INEP, CNES, SP156' }), 'bottom-right');
  App.overlay = new deck.MapboxOverlay({
    interleaved: true, layers: [],
    getTooltip: (info) => info.object && info.layer && info.layer.props.tooltip ? info.layer.props.tooltip(info) : null,
  });
  App.mapa.addControl(App.overlay);
  App.estadoMapa = { base: 'claro', fronteira: 'distrito', rotulos: true, fronteiraEstilo: { ...App.FRONTEIRA_PADRAO }, mascara: { ...App.MASCARA_PADRAO } };
  return new Promise(res => App.mapa.on('load', res));
};

// Cada camada tem seu próprio arquivo .pmtiles; a fonte é criada quando a camada é usada pela primeira vez.
App.PROMOTE = { distrito_municipal_v2: 'nm_distrito_municipal', setores_censo_2022: 'cd_setor', subprefeitura_v2: 'nm_subprefeitura' };
App.fonte = (id) => {
  const src = 'src_' + id;
  if (!App.mapa.getSource(src)) {
    const op = { type: 'vector', url: 'pmtiles://' + App.urlDados('camadas/' + id + '.pmtiles') };
    if (App.PROMOTE[id]) op.promoteId = App.PROMOTE[id];
    App.mapa.addSource(src, op);
  }
  return src;
};
App.adicionarFontes = () => { App.fonte('distrito_municipal_v2'); App.fonte('setores_censo_2022'); };

App.definirMapaBase = (chave) => {
  const m = App.mapa, b = App.MAPAS_BASE[chave] || App.MAPAS_BASE.claro;
  App.estadoMapa.base = App.MAPAS_BASE[chave] ? chave : 'claro';
  ['base', 'base-ref'].forEach(id => { if (m.getLayer(id)) m.removeLayer(id); });
  if (b.tiles) {
    const k = App.estadoMapa.base;
    if (!m.getSource('base_' + k)) m.addSource('base_' + k, { type: 'raster', tiles: b.tiles, tileSize: 256, maxzoom: b.max, attribution: b.attr });
    m.addLayer({ id: 'base', type: 'raster', source: 'base_' + k }, 'marcador-base');
    if (b.ref) {
      if (!m.getSource('ref_' + k)) m.addSource('ref_' + k, { type: 'raster', tiles: b.ref, tileSize: 256, maxzoom: b.max });
      m.addLayer({ id: 'base-ref', type: 'raster', source: 'ref_' + k, paint: { 'raster-opacity': 0.9 } }, 'marcador-base');
    }
  }
  document.getElementById('sel-base').value = App.estadoMapa.base;
  m.setPaintProperty('fundo', 'background-color', App.estadoMapa.base === 'escuro' ? '#1b1e24' : '#eef0f3');
  App.atualizarFronteira();
};

// Estilo das linhas de fronteira e o que fazer com a área fora da cidade
App.FRONTEIRA_PADRAO = { cor: null, espessura: 1, opacidade: 0.85, halo: true, traco: 'continua' };
App.MASCARA_PADRAO = { modo: 'mostrar', cor: null, intensidade: 0.6 };
App.corFronteiraAuto = () => (App.estadoMapa.base === 'escuro' || App.estadoMapa.base === 'satelite') ? '#f2f2f2' : '#3a3f4b';
App.corMascaraAuto = () => App.estadoMapa.base === 'escuro' ? '#1b1e24' : '#ffffff';
App.definirEstiloFronteira = (est, masc) => {
  const lim = (v, a, b, p) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : p;
  const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null;
  const F = App.FRONTEIRA_PADRAO, M = App.MASCARA_PADRAO, e = est || {}, k = masc || {};
  App.estadoMapa.fronteiraEstilo = { cor: hex(e.cor), espessura: lim(e.espessura, 0.25, 5, F.espessura), opacidade: lim(e.opacidade, 0.05, 1, F.opacidade),
    halo: e.halo !== false, traco: ['continua', 'tracejada', 'pontilhada'].includes(e.traco) ? e.traco : F.traco };
  App.estadoMapa.mascara = { modo: ['mostrar', 'esmaecer', 'apagar'].includes(k.modo) ? k.modo : M.modo, cor: hex(k.cor), intensidade: lim(k.intensidade, 0.1, 0.95, M.intensidade) };
  App.atualizarFronteira();
  if (App.painelFronteira) App.painelFronteira.sincronizar();
};

App.atualizarMascara = () => {
  const m = App.mapa, s = App.estadoMapa.mascara, est = App.estadoMapa.fronteiraEstilo;
  ['mascara-contorno', 'mascara-fundo'].forEach(id => { if (m.getLayer(id)) m.removeLayer(id); });
  if (s.modo === 'mostrar' || !App.dados.mascara) return;
  if (!m.getSource('mascara')) m.addSource('mascara', { type: 'geojson', data: App.dados.mascara });
  m.addLayer({ id: 'mascara-fundo', type: 'fill', source: 'mascara', filter: ['==', ['get', 'tipo'], 'mascara'],
    paint: { 'fill-color': s.cor || App.corMascaraAuto(), 'fill-opacity': s.modo === 'apagar' ? 1 : s.intensidade } }, 'marcador-mascara');
  m.addLayer({ id: 'mascara-contorno', type: 'line', source: 'mascara', filter: ['==', ['get', 'tipo'], 'contorno'], layout: { 'line-join': 'round' },
    paint: { 'line-color': est.cor || App.corFronteiraAuto(), 'line-opacity': Math.min(1, est.opacidade + 0.1),
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.3 * est.espessura, 14, 2.6 * est.espessura] } }, 'marcador-mascara');
};

App.atualizarFronteira = () => {
  const m = App.mapa, f = App.FRONTEIRAS[App.estadoMapa.fronteira], s = App.estadoMapa.fronteiraEstilo, k = s.espessura;
  ['fronteira-linha', 'fronteira-halo'].forEach(id => { if (m.getLayer(id)) m.removeLayer(id); });
  const escuro = App.estadoMapa.base === 'escuro' || App.estadoMapa.base === 'satelite';
  if (f && f.camada) {
    const fino = App.estadoMapa.fronteira === 'setor';
    const src = App.fonte(f.camada);
    const larg = fino ? [10, 0.2 * k, 14, 0.8 * k] : [9, 0.7 * k, 14, 1.6 * k];
    const traco = s.traco === 'tracejada' ? [3, 2] : s.traco === 'pontilhada' ? [0.1, 2] : null;
    if (s.halo) m.addLayer({ id: 'fronteira-halo', type: 'line', source: src, 'source-layer': f.camada, layout: { 'line-join': 'round' },
      paint: { 'line-color': escuro ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.8)', 'line-opacity': Math.min(1, s.opacidade + 0.1),
        'line-width': ['interpolate', ['linear'], ['zoom'], larg[0], larg[1] + (fino ? 1.2 : 2), larg[2], larg[3] + (fino ? 1.4 : 2.4)] } }, 'marcador-fronteira');
    const pintura = { 'line-color': s.cor || App.corFronteiraAuto(), 'line-opacity': s.opacidade, 'line-width': ['interpolate', ['linear'], ['zoom'], ...larg] };
    if (traco) pintura['line-dasharray'] = traco;
    m.addLayer({ id: 'fronteira-linha', type: 'line', source: src, 'source-layer': f.camada,
      layout: { 'line-join': 'round', 'line-cap': s.traco === 'pontilhada' ? 'round' : 'butt' }, paint: pintura }, 'marcador-fronteira');
  }
  App.atualizarMascara();
  App.atualizarRotulos();
};

// Painel (no topo) para o estilo da fronteira e a área fora da cidade
App.painelFronteira = {
  iniciar() {
    const g = id => document.getElementById(id), pop = g('pop-fronteira'), btn = g('btn-fronteira-estilo');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const abrir = pop.classList.contains('oculto');
      pop.classList.toggle('oculto', !abrir); btn.setAttribute('aria-expanded', abrir);
      if (abrir) {
        const r = btn.getBoundingClientRect(), a = g('area-mapa').getBoundingClientRect();
        pop.style.top = (r.bottom - a.top + 6) + 'px';
        pop.style.left = Math.max(8, Math.min(r.left - a.left - 120, a.width - 300)) + 'px';
        this.sincronizar();
      }
    });
    document.addEventListener('mousedown', (e) => { if (!pop.contains(e.target) && e.target !== btn) { pop.classList.add('oculto'); btn.setAttribute('aria-expanded', false); } });
    const est = () => App.estadoMapa.fronteiraEstilo, masc = () => App.estadoMapa.mascara;
    g('fr-cor').addEventListener('input', e => { est().cor = e.target.value; App.atualizarFronteira(); });
    g('fr-auto').addEventListener('click', () => { est().cor = null; App.atualizarFronteira(); this.sincronizar(); });
    g('fr-esp').addEventListener('input', e => { est().espessura = +e.target.value; this.sincronizar(); App.atualizarFronteira(); });
    g('fr-opac').addEventListener('input', e => { est().opacidade = e.target.value / 100; App.atualizarFronteira(); });
    g('fr-traco').addEventListener('change', e => { est().traco = e.target.value; App.atualizarFronteira(); });
    g('fr-halo').addEventListener('change', e => { est().halo = e.target.checked; App.atualizarFronteira(); });
    pop.querySelectorAll('input[name="fr-modo"]').forEach(r => r.addEventListener('change', () => { masc().modo = r.value; this.sincronizar(); App.atualizarMascara(); }));
    g('fr-int').addEventListener('input', e => { masc().intensidade = e.target.value / 100; App.atualizarMascara(); });
    g('fr-mcor').addEventListener('input', e => { masc().cor = e.target.value; App.atualizarMascara(); });
    g('fr-mauto').addEventListener('click', () => { masc().cor = null; App.atualizarMascara(); this.sincronizar(); });
    g('fr-padrao').addEventListener('click', () => App.definirEstiloFronteira(null, null));
  },
  sincronizar() {
    const g = id => document.getElementById(id), s = App.estadoMapa.fronteiraEstilo, k = App.estadoMapa.mascara;
    if (!g('fr-cor')) return;
    g('fr-cor').value = s.cor || App.corFronteiraAuto(); g('fr-auto').disabled = !s.cor;
    g('fr-esp').value = s.espessura; g('fr-esp-v').textContent = s.espessura.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + '×';
    g('fr-opac').value = Math.round(s.opacidade * 100); g('fr-traco').value = s.traco; g('fr-halo').checked = s.halo;
    document.querySelectorAll('input[name="fr-modo"]').forEach(r => { r.checked = r.value === k.modo; });
    g('fr-int').value = Math.round(k.intensidade * 100); g('fr-int-l').classList.toggle('oculto', k.modo !== 'esmaecer');
    g('fr-mcor-l').classList.toggle('oculto', k.modo === 'mostrar');
    g('fr-mcor').value = k.cor || App.corMascaraAuto(); g('fr-mauto').disabled = !k.cor;
  },
};

App.atualizarRotulos = () => {
  const f = App.FRONTEIRAS[App.estadoMapa.fronteira];
  if (!App.estadoMapa.rotulos || !f || !f.rotulo || !App.dados.rotulos) { App.deckLayers.rotulos = []; App.atualizarDeck(); return; }
  const escuro = App.estadoMapa.base === 'escuro' || App.estadoMapa.base === 'satelite';
  const tam = f.rotulo === 'subprefeitura' ? 13 : 11.5;
  // Evita sobreposição: aceita os rótulos em ordem e descarta os que batem em um já aceito
  const m = App.mapa, b = m.getBounds(), caixas = [], dados = [];
  for (const d of App.dados.rotulos.filter(r => r[0] === f.rotulo)) {
    if (!b.contains([d[2], d[3]])) continue;
    const p = m.project([d[2], d[3]]), w = d[1].length * tam * 0.6 + 8, h = tam + 6;
    const cx = [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2];
    if (caixas.some(c => !(cx[2] < c[0] || cx[0] > c[2] || cx[3] < c[1] || cx[1] > c[3]))) continue;
    caixas.push(cx); dados.push(d);
  }
  App.deckLayers.rotulos = [new deck.TextLayer({
    id: 'rotulos-fronteira', data: dados, getPosition: d => [d[2], d[3]], getText: d => d[1],
    getSize: tam, sizeUnits: 'pixels', characterSet: 'auto', fontFamily: 'system-ui, Segoe UI, Arial, sans-serif',
    fontWeight: 600, getColor: escuro ? [245, 245, 245, 235] : [40, 44, 55, 230], outlineWidth: 3,
    outlineColor: escuro ? [0, 0, 0, 200] : [255, 255, 255, 230], fontSettings: { sdf: true }, billboard: true,
    updateTriggers: { getColor: [escuro] },
  })];
  App.atualizarDeck();
};

// Painel de detalhes
App.detalhes = {
  mostrar(titulo, html) {
    document.getElementById('detalhes-titulo').textContent = titulo;
    document.getElementById('detalhes-corpo').innerHTML = html;
    document.getElementById('detalhes').classList.remove('oculto');
    if (App.recolherPainel) App.recolherPainel();
  },
  fechar() { document.getElementById('detalhes').classList.add('oculto'); },
  tabelaPropriedades(props) {
    const ign = /^(id|fid|ogc_fid|geom|geometry|tx_escala|sg_fonte_original|cd_usuario_atualizacao|cd_tipo_discrepancia)$/i;
    const linhas = Object.entries(props).filter(([k, v]) => !ign.test(k) && v !== null && v !== '' && v !== 'None' && v !== 'NaT')
      .map(([k, v]) => `<tr><td>${App.esc(App.rotuloCampo(k))}</td><td>${App.esc(typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('pt-BR') : v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })) : v)}</td></tr>`);
    return `<table class="tab">${linhas.join('')}</table>`;
  },
};
App.CAMPOS = {
  nm_equipamento: 'Nome', tx_endereco_equipamento: 'Endereço', nm_distrito_municipal: 'Distrito', nm_subprefeitura: 'Subprefeitura', nm_bairro: 'Bairro',
  cd_cep_equipamento: 'CEP', nm_tipo_equipamento: 'Tipo', pessoas: 'Pessoas', domicilios: 'Domicílios', cd_setor: 'Setor censitário', ipvs_grupo: 'IPVS (grupo)',
  hab_por_ha: 'Habitantes por hectare', pct_preta_parda: '% pretas e pardas', taxa_analfabetismo: '% analfabetismo (15+)', pct_60mais: '% 60 anos ou mais', pct_0a14: '% 0 a 14 anos',
  media_moradores: 'Moradores por domicílio', pct_apartamento: '% em apartamento', pct_esgoto_rede: '% com esgoto na rede', pct_sem_banheiro_exclusivo: '% sem banheiro exclusivo',
  nm_fcu: 'Favela ou comunidade urbana', nm_dist: 'Distrito (IBGE)', situacao: 'Situação', no_fantasia: 'Nome', tipo_unidade: 'Tipo de unidade', rede_publica: 'Rede pública', ativo: 'Ativo',
  escola: 'Escola', dependencia_administrativa: 'Rede', etapas_e_modalidade_de_ensino_oferecidas: 'Etapas', mes: 'Mês', tema: 'Tema', status: 'Status', distrito: 'Distrito', subprefeitura: 'Subprefeitura',
};
App.rotuloCampo = (k) => App.CAMPOS[k] || k.replace(/^(nm|tx|cd|qt|dt|sg|an|nr|ds|no|co|nu|st)_/, '').replace(/_/g, ' ');
