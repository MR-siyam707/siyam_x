//𝐎𝐖𝐍𝐄𝐑 ➾ 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍
'use strict';

class SessionStore {
  constructor() {
    this.state = null;
    this.updatedAt = null;
  }

  save(state) {
    if (!Array.isArray(state)) {
      throw new TypeError('Session state must be an array.');
    }

    this.state = structuredClone(state);
    this.updatedAt = Date.now();
  }

  load() {
    return this.state
      ? structuredClone(this.state)
      : null;
  }

  clear() {
    this.state = null;
    this.updatedAt = null;
  }

  getStatus() {
    return {
      available: Array.isArray(this.state),
      updatedAt: this.updatedAt
    };
  }
}

module.exports = SessionStore;
