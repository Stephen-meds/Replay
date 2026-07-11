/* player/index.js
   Player facade: chooses backend (worker-backed preferred).
*/
import WorkerBackend from './backend-worker.js';
import LegacyBackend from './backend-legacy.js';

class PlayerFacade {
  constructor() {
    this.backend = null;
    this.useNewBackend = true;
    this.listeners = new Map();
  }

  async init(opts = {}) {
    this.useNewBackend = opts.useNewBackend !== undefined ? !!opts.useNewBackend : true;
    if (this.useNewBackend) {
      this.backend = new WorkerBackend();
    } else {
      this.backend = new LegacyBackend();
    }
    if (this.backend.init) await this.backend.init(opts);
    // forward common backend events
    if (this.backend.on) {
      ['play','stop','tempo','recordstart','recordstop'].forEach(ev=>{
        this.backend.on(ev, (p)=> this._emit(ev, p));
      });
    }
    return this;
  }

  async loadMIDI(file) {
    if (!this.backend || !this.backend.loadMIDI) throw new Error('backend not initialized');
    return this.backend.loadMIDI(file);
  }

  async loadSoundfont(file) {
    if (!this.backend || !this.backend.loadSoundfont) throw new Error('backend not initialized');
    return this.backend.loadSoundfont(file);
  }

  play() { if(this.backend && this.backend.play) return this.backend.play(); }
  stop() { if(this.backend && this.backend.stop) return this.backend.stop(); }
  startRecord() { if(this.backend && this.backend.startRecord) return this.backend.startRecord(); }
  stopRecord() { if(this.backend && this.backend.stopRecord) return this.backend.stopRecord(); }
  setTempo(bpm) { if(this.backend && this.backend.setTempo) return this.backend.setTempo(bpm); }

  on(event, cb) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(cb);
    if (this.backend && this.backend.on) this.backend.on(event, cb);
  }

  off(event, cb) {
    if (!this.listeners.has(event)) return;
    this.listeners.get(event).delete(cb);
    if (this.backend && this.backend.off) this.backend.off(event, cb);
  }

  _emit(event, payload) {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const cb of set) try { cb(payload); } catch (e) { console.error(e); }
  }
}

const Player = new PlayerFacade();
export default Player;
