// Onde estou: mostra a posição do aparelho (GPS) e permite criar um raio a partir dela.
// O navegador só libera a localização em endereço seguro (https) ou no próprio computador.
App.modulos.local = {
  vigia: null, pos: null, primeira: true,

  iniciar() {
    document.getElementById('painel-local').innerHTML = `
      <p class="dica">Mostra no mapa onde você está agora. O navegador vai pedir permissão para usar a localização.</p>
      <div class="linha-botoes">
        <button id="lo-ligar" type="button" class="primario">Mostrar onde estou</button>
        <button id="lo-centro" type="button" disabled>Centralizar</button>
        <button id="lo-raio" type="button" disabled>Criar raio aqui</button>
      </div>
      <p class="dica" id="lo-info" role="status"></p>`;
    document.getElementById('lo-ligar').addEventListener('click', () => (this.vigia == null ? this.ligar() : this.desligar()));
    document.getElementById('lo-centro').addEventListener('click', () => { if (this.pos) { App.mapa.flyTo({ center: [this.pos.lon, this.pos.lat], zoom: Math.max(App.mapa.getZoom(), 15) }); App.recolherPainel(); } });
    document.getElementById('lo-raio').addEventListener('click', () => this.raioAqui());
  },

  info(t) { document.getElementById('lo-info').textContent = t; },

  ligar() {
    if (!('geolocation' in navigator)) { this.info('Este navegador não informa a localização.'); return; }
    if (!window.isSecureContext) { this.info('A localização só funciona no endereço seguro do app (que começa com https).'); return; }
    this.primeira = true;
    this.info('Procurando a sua posição…');
    document.getElementById('lo-ligar').textContent = 'Parar de mostrar';
    this.vigia = navigator.geolocation.watchPosition((p) => this.aoAchar(p), (e) => this.aoFalhar(e), { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
  },

  desligar() {
    if (this.vigia != null) navigator.geolocation.clearWatch(this.vigia);
    this.vigia = null; this.pos = null;
    App.deckLayers.local = []; App.atualizarDeck();
    document.getElementById('lo-ligar').textContent = 'Mostrar onde estou';
    document.getElementById('lo-centro').disabled = true; document.getElementById('lo-raio').disabled = true;
    this.info('');
  },

  aoAchar(p) {
    const c = p.coords;
    this.pos = { lon: c.longitude, lat: c.latitude, prec: Math.round(c.accuracy || 0) };
    document.getElementById('lo-centro').disabled = false; document.getElementById('lo-raio').disabled = false;
    this.info(`Você está aqui (precisão de cerca de ${App.fmt.n(this.pos.prec)} m).`);
    this.desenhar();
    if (this.primeira) { this.primeira = false; App.mapa.flyTo({ center: [this.pos.lon, this.pos.lat], zoom: Math.max(App.mapa.getZoom(), 15) }); App.recolherPainel(); }
  },

  aoFalhar(e) {
    const t = e.code === 1 ? 'A permissão de localização foi negada. Libere nas configurações do navegador para este site.'
      : e.code === 3 ? 'O GPS demorou para responder. Tente num lugar aberto ou com o Wi-Fi ligado.' : 'Não foi possível saber a sua posição agora.';
    if (e.code === 1) this.desligar();
    this.info(t);
  },

  desenhar() {
    const p = this.pos; if (!p) return;
    App.deckLayers.local = [
      new deck.ScatterplotLayer({ id: 'local-precisao', data: [p], getPosition: d => [d.lon, d.lat], getRadius: d => Math.max(d.prec, 5), radiusUnits: 'meters',
        getFillColor: [30, 136, 229, 40], getLineColor: [30, 136, 229, 120], stroked: true, lineWidthUnits: 'pixels', getLineWidth: 1, updateTriggers: { getRadius: p.prec } }),
      new deck.ScatterplotLayer({ id: 'local-ponto', data: [p], getPosition: d => [d.lon, d.lat], getRadius: 7, radiusUnits: 'pixels',
        getFillColor: [30, 136, 229, 255], getLineColor: [255, 255, 255, 255], stroked: true, lineWidthUnits: 'pixels', getLineWidth: 3 }),
    ];
    App.atualizarDeck();
  },

  raioAqui() {
    if (!this.pos) return;
    const R = App.modulos.raio;
    R.adicionando = true;
    R.aoClicar({ lngLat: { lng: this.pos.lon, lat: this.pos.lat } });
    App.abrirFerramenta('raio');
  },
};
