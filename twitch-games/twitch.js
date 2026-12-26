// Lecture anonyme du chat Twitch (aucun compte, aucun jeton : lecture seule).
class TwitchChat {
  constructor({ onMessage, onStatus }) { this.onMessage = onMessage; this.onStatus = onStatus; this.tries = 0; }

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
    if (command === '366') {
      clearTimeout(this.joinTimer); this.tries = 0;
      this.onStatus('ok', 'Connecté à ' + this.channel);
    } else if (command === 'RECONNECT') {
      ws.close();
    } else if (command === 'PRIVMSG') {
      const tags = Object.fromEntries(tagText.split(';').map(t => { const i = t.indexOf('='); return [t.slice(0, i), t.slice(i + 1)]; }));
      const login = prefix.split('!')[0];
      this.onMessage({
        login,
        name: (tags['display-name'] || login).replace(/\\s/g, ' ').trim(),
        color: tags.color,
        text: rest.slice(rest.indexOf(' :') + 2),
      });
    }
  }
}
