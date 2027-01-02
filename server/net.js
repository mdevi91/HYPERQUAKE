// Shares each player's state through server.py, in place of Firebase. The game does not notice the difference:
// every page sends only its own state, and hears the others of its room.
globalThis.openArena = async arena => {
  const part = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => (b % 36).toString(36)).join('');
  const id = 'p-' + part(12) + '-' + part(5), key = part(24), version = '__VERSION__', PACKED = ['q', 's', 'p', 'g', 'h'], others = new Map(), sent = {};
  const self = { peer: id, sameTab: true, kind: 'viewer', presence: {}, updatedAt: 0 };
  let list = [self], up = false, logs = false, beat = 0, ws = null, tell = null, games = null;
  const relist = () => { list = [self, ...others.values()]; };
  const heard = (who, diff) => {
    if (who === id) return;
    const old = others.get(who), presence = { ...old?.presence };
    for (const k in diff) {
      if (diff[k] === null) { delete presence[k]; continue; }
      if (!PACKED.includes(k)) { presence[k] = diff[k]; continue; }
      try { presence[k] = JSON.parse(diff[k]); } catch { /* ignore a broken field */ }
    }
    others.set(who, { peer: who, sameTab: false, kind: 'viewer', presence, updatedAt: Date.now() });
  };
  const ended = L => { games = Array.isArray(L) ? L.map(g => ({ ...g, at: Date.now() - g.ago * 1000 })) : null; };
  // A new version is on the server: loads it as soon as the player is in the menu, never in the middle of a match.
  let waiting = 0;
  const renew = to => {
    if (waiting || sessionStorage.getItem('hq.new') === to) return; // once for each version, whatever happens
    waiting = setInterval(() => {
      if (document.getElementById('menu')?.hidden || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) return;
      clearInterval(waiting); sessionStorage.setItem('hq.new', to); location.reload();
    }, 1000);
  };
  const dial = () => {
    const mine = ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/play');
    ws.onopen = () => mine.send(JSON.stringify({ join: arena, id, key, v: version }));
    ws.onmessage = e => {
      const m = JSON.parse(e.data);
      if (m.all) { // everyone already here is known before we count as connected
        others.clear(); for (const k in m.all) heard(k, m.all[k]); relist();
        for (const k in sent) delete sent[k]; // the server has nothing of us yet, so send everything again
        beat = 0; up = true; logs = !!m.log; ended(m.games); tell(true); // an older server does not know what to do with statistics
      } else if (m.new) renew(m.new); else if (m.games) ended(m.games); else if (m.gone) { others.delete(m.gone); relist(); } else if (m.id) { heard(m.id, m.set); relist(); }
    };
    ws.onclose = () => { if (ws !== mine) return; if (up) { up = false; tell(false); } setTimeout(dial, 1500); }; // tries again until the server is back
  };
  return {
    peers: () => list,
    // Sends only the fields that changed, plus a heartbeat every second.
    presence(state) {
      if (!up || ws.readyState !== 1) return Promise.resolve();
      const diff = {};
      for (const k in state) {
        const v = state[k] == null ? null : PACKED.includes(k) ? JSON.stringify(state[k]) : state[k];
        if (k !== 't' && sent[k] !== v) diff[k] = sent[k] = v;
      }
      if (state.on && Date.now() - beat > 1000) { beat = Date.now(); diff.t = beat; }
      if (!state.on) diff.t = null;
      if (Object.keys(diff).length) ws.send(JSON.stringify({ set: diff }));
      return Promise.resolve();
    },
    // Statistics for balancing, see stats.py. Lost if the server is away just then, nobody waits for them.
    log(entry) { if (up && logs && ws.readyState === 1) ws.send(JSON.stringify({ log: entry })); },
    // The last games of this room, newest first. null: this server does not keep them.
    games: () => games,
    game(entry) { if (up && ws.readyState === 1) ws.send(JSON.stringify({ game: entry })); },
    onConnection(change) { tell = change; dial(); }
  };
};
