// Shares each player's state through Firebase Realtime Database.
// Every page writes only its own node, arenas/<arena>/<player>, and listens to the others.
globalThis.openArena = async arena => {
  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  const { user } = await firebase.auth().signInAnonymously();
  const db = firebase.database(), all = db.ref('arenas/' + arena);
  const id = 'p-' + user.uid + '-' + Math.random().toString(36).slice(2, 7), mine = all.child(id);
  const PACKED = ['q', 's', 'p', 'g', 'h']; // nested lists travel as JSON text
  const others = new Map(), sent = {};
  const self = { peer: id, sameTab: true, kind: 'viewer', presence: {}, updatedAt: 0 };
  let list = [self], up = false, beat = 0, fail = null, left = false, link = null;
  const relist = () => { list = [self, ...others.values()]; };

  const heard = snap => {
    if (snap.key === id) return;
    const v = snap.val(), old = others.get(snap.key), presence = {}, raw = {};
    if (!v || typeof v !== 'object') return;
    for (const k in v) {
      raw[k] = v[k];
      if (!PACKED.includes(k)) { presence[k] = v[k]; continue; }
      if (old && old.raw[k] === v[k]) { presence[k] = old.presence[k]; continue; }
      try { presence[k] = JSON.parse(v[k]); } catch { /* ignore a broken field */ }
    }
    others.set(snap.key, { peer: snap.key, sameTab: false, kind: 'viewer', presence, raw, updatedAt: Date.now() });
    relist();
  };
  const lost = e => { up = false; fail?.(e); };
  all.on('child_added', heard, lost);
  all.on('child_changed', heard, lost);
  all.on('child_removed', snap => { others.delete(snap.key); relist(); }, lost);

  return {
    peers: () => list,
    // Sends only the fields that changed, plus a heartbeat every second.
    presence(state) {
      if (!up) return Promise.resolve();
      const diff = {};
      for (const k in state) {
        const v = state[k] == null ? null : PACKED.includes(k) ? JSON.stringify(state[k]) : state[k];
        if (k !== 't' && sent[k] !== v) diff[k] = sent[k] = v;
      }
      if (state.on && Date.now() - beat > 1000) { beat = Date.now(); diff.t = beat; }
      if (!state.on) diff.t = null;
      return Object.keys(diff).length ? mine.update(diff) : Promise.resolve();
    },
    onConnection(change, failed) {
      fail = failed;
      link = async s => {
        if (left) return;
        if (!s.val()) { up = false; change(false); return; }
        await mine.onDisconnect().remove();
        if (left) return;
        for (const k in sent) delete sent[k]; // the server dropped our node, so send everything again
        up = true; change(true);
      };
      db.ref('.info/connected').on('value', link);
    },
    // Used when a vote moves everyone to another map, which is another arena.
    leave() {
      left = true; up = false; fail = null;
      all.off();
      if (link) db.ref('.info/connected').off('value', link);
      mine.remove().catch(() => {});
      mine.onDisconnect().cancel().catch(() => {});
    }
  };
};
