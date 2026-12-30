// Lecture anonyme du chat Twitch (aucun compte, aucun jeton : lecture seule).
class TwitchChat {
  constructor({ onMessage, onStatus, onSub }) { this.onMessage = onMessage; this.onSub = onSub; this.onStatus = onStatus; this.tries = 0; }

  connect(channel) {
    this.disconnect();
    this.channel = channel;
    this.tries = 0;
    this.open();
  }

  disconnect() {
    clearTimeout(this.retry); clearTimeout(this.joinTimer);
    const old = this.ws;
    this.ws = null; // les événements de l'ancienne connexion sont ignorés
    if (old) old.close();
  }

  open() {
    this.onStatus('wait', 'Connexion…');
    const ws = this.ws = new WebSocket('wss://irc-ws.chat.twitch.tv:443');
    ws.onopen = () => {
      if (ws !== this.ws) return;
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      ws.send('NICK justinfan' + (10000 + Math.floor(Math.random() * 80000)));
      ws.send('JOIN #' + this.channel);
      // Twitch ne répond rien quand la chaîne n'existe pas.
      this.joinTimer = setTimeout(() => this.onStatus('bad', `Chaîne « ${this.channel} » introuvable`), 10000);
    };
    ws.onmessage = e => {
      if (ws !== this.ws) return;
      for (const line of String(e.data).split('\r\n')) if (line) this.line(line, ws);
    };
    ws.onclose = () => {
      if (ws !== this.ws) return;
      clearTimeout(this.joinTimer);
      this.onStatus('bad', 'Connexion perdue, nouvel essai…');
      this.retry = setTimeout(() => this.open(), Math.min(30000, 1000 * 2 ** this.tries++));
    };
  }

  line(raw, ws) {
    if (raw.startsWith('PING')) return ws.send('PONG' + raw.slice(4));
    const m = raw.match(/^(?:@(\S+) )?(?::(\S+) )?(\S+)(?: (.*))?$/);
    if (!m) return;
    const [, tagText = '', prefix = '', command, rest = ''] = m;
    const tags = Object.fromEntries(tagText.split(';').map(t => { const i = t.indexOf('='); return [t.slice(0, i), t.slice(i + 1)]; }));
    const ailleurs = tags['source-room-id'] && tags['source-room-id'] !== tags['room-id'];
    if (command === '366') {
      clearTimeout(this.joinTimer); this.tries = 0;
      this.onStatus('ok', 'Connecté à ' + this.channel);
    } else if (command === 'RECONNECT') {
      ws.close();
    } else if (command === 'PRIVMSG') { // chat partagé entre deux chaînes : les bits envoyés à l'autre chaîne ne comptent pas ici
      const login = prefix.split('!')[0];
      this.onMessage({
        login,
        name: (tags['display-name'] || login).replace(/\\s/g, ' ').trim(),
        id: tags['user-id'], // ce numéro ne change jamais, même si la personne change de pseudo
        color: tags.color,
        bits: ailleurs ? 0 : +tags.bits || 0,
        text: rest.slice(rest.indexOf(' :') + 2),
      });
    } else if (command === 'USERNOTICE' && this.onSub && !ailleurs) {
      const kind = tags['msg-id'], login = tags.login;
      const base = { login, name: (tags['display-name'] || login || '').replace(/\\s/g, ' ').trim() };
      if (['sub', 'resub', 'giftpaidupgrade', 'anongiftpaidupgrade', 'primepaidupgrade'].includes(kind)) this.onSub({ ...base, gifts: 0 });
      else if (kind === 'submysterygift') { this.massGift = { login, until: Date.now() + 60000 }; this.onSub({ ...base, gifts: +tags['msg-param-mass-gift-count'] || 1 }); }
      // Un don groupé est suivi d'un message par bénéficiaire : on ne le compte qu'une fois.
      else if (kind === 'subgift' && !tags['msg-param-community-gift-id'] && !(this.massGift?.login === login && Date.now() < this.massGift.until)) this.onSub({ ...base, gifts: 1 });
    }
  }
}
