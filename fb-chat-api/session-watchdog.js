//siyam
'use strict';

class SessionWatchdog {
  constructor(options = {}) {
    this.interval = options.interval || 30000;
    this.maxRetries = options.maxRetries || 5;
    this.retries = 0;
    this.connected = false;
    this.timer = null;
    this.onReconnect = options.onReconnect || (() => {});
    this.onStatus = options.onStatus || console.log;
  }

  setConnected(status) {
    this.connected = Boolean(status);
    if (this.connected) this.retries = 0;
  }

  start() {
    if (this.timer) return;

    this.timer = setInterval(async () => {
      if (this.connected) return;

      if (this.retries >= this.maxRetries) {
        this.onStatus('Reconnect limit reached.');
        return;
      }

      this.retries++;

      try {
        this.onStatus(`Reconnect attempt ${this.retries}`);
        await this.onReconnect(this.retries);
      } catch (error) {
        this.onStatus(error.message);
      }
    }, this.interval);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}

module.exports = SessionWatchdog;
