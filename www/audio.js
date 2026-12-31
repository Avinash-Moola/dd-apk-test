'use strict';
/* Music and effects are audio files in sounds/, mixed with the Web Audio API (GDD section 10). */
const store = { get(k, d) { try { const v = localStorage.getItem('dune_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('dune_' + k, JSON.stringify(v)); } catch (e) {} } };
const CLIPS = 'alarm bear blip boom buffalo chime coin crash dog eagle enemy engine fall foot0 foot1 foot2 gallop gun hawk horn horn2 hurt jump lane launch lion longhorn music neigh prairie rabbit rev rocket sheep slide smash snake splash step throw thud train vulture whip wind wolf yeehaw yeehaw_f'.split(' ');
/* loop start and length in seconds; the files carry a little wrapped audio on both sides */
const LOOPS = { music: [.5, 58.1818], engine: [.25, 1.7159], rocket: [.25, 2.0], wind: [.25, 9.0], train: [.25, 2.0] };
const VOLUME = { foot: .32, lane: .5, jump: .55, coin: .32, chime: .6, gallop: .65, neigh: .8, sheep: .6, train: .75, horn: .85, horn2: .7, wind: .22, engine: .6, rev: .8, blip: .65, whip: .75, rocket: .5, yeehaw: 1, yeehaw_f: 1, gun: 1, boom: 1 };
const Sound = {
  ac: null, music: store.get('music', true), sfx: store.get('sfx', true), files: {}, buf: {}, held: {}, loops: {}, played: {},
  /* downloading is silent; decoding and playing wait for the first tap */
  preload() { for (const n of CLIPS) this.files[n] = fetch('sounds/' + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); },
  start() {
    try {
      if (!this.ac) {
        const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
        this.mbus = ac.createGain(); this.sbus = ac.createGain(); this.mbus.connect(comp); this.sbus.connect(comp);
        for (const n of CLIPS) this.files[n].then(a => a && ac.decodeAudioData(a, b => this.buf[n] = b, () => {}));
      }
      this.ac.resume(); this.gains();
    } catch (e) {}
  },
  gains() { if (!this.ac) return; this.mbus.gain.value = this.music ? .55 : 0; this.sbus.gain.value = this.sfx ? .85 : 0; },
  pause(p) { if (this.ac) p ? this.ac.suspend() : this.ac.resume(); },
  source(name, bus, vol, rate = 1, when = 0) {
    const ac = this.ac, b = this.buf[name]; if (!ac || !b) return null;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(bus);
    const l = LOOPS[name]; if (l) { s.loop = true; s.loopStart = l[0]; s.loopEnd = l[0] + l[1]; }
    s.start(ac.currentTime + when, l ? l[0] : 0); return { s, g };
  },
  play(n, when = 0) {
    if (!this.ac || !this.sfx) return;
    const foot = n === 'foot'; if (n === 'horse') n = 'neigh'; if (foot) n += Math.random() * 3 | 0;
    this.played[n] = (this.played[n] || 0) + 1;
    this.source(n, this.sbus, VOLUME[foot ? 'foot' : n] ?? .8, .95 + Math.random() * .1, when);
  },
  /* a continuous sound that fades in and out */
  hold(name, on, rate = 1, level = 1) {
    let h = this.held[name];
    if (on && !h) h = this.held[name] = this.source(name, name === 'music' ? this.mbus : this.sbus, 0, 1);
    if (!h) return;
    h.s.playbackRate.value = rate; h.g.gain.setTargetAtTime(on ? (VOLUME[name] ?? 1) * level : 0, this.ac.currentTime, .08);
    if (!on) { h.s.stop(this.ac.currentTime + .4); this.held[name] = null; }
  },
  /* repeated sounds: call every frame with the ones that are active */
  loop(name, on, period, fn, dt) { if (!on) { this.loops[name] = 0; return; } this.loops[name] = (this.loops[name] || 0) - dt; if (this.loops[name] <= 0) { this.loops[name] = period; if (this.sfx) fn(); } },
  tick(running) { if (this.ac) this.hold('music', running && this.music); }
};
Sound.preload();
