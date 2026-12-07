"use strict";

/**
 * In-memory ring of recent detections shown in the admin menu, plus a short
 * history of which name/license occupied each server id (to resolve entity owners).
 */
class DetectionFeed {
  static subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  static record(player, file, detection) {
    if (!player || !detection || detection.secret || this.seen.has(detection)) {
      return;
    }
    this.seen.add(detection);
    const identifiers = player.Identifiers;
    this.remember(player);
    const entry = {
      seq: ++this.seq,
      at: Date.now(),
      type: detection.type,
      name: detection.typeName ?? String(detection.type),
      file: file,
      player: {
        id: Number(player.Id),
        name: identifiers?.name ?? `ID ${player.Id}`,
        license: identifiers?.license,
        discord: identifiers?.discord
      }
    };
    if (detection.data?.length) {
      entry.data = detection.data.slice(0, this.DATA_ITEMS).map(item => "string" == typeof item ? item.slice(0, this.DATA_CHARS) : item);
    }
    if (detection.screenshot && new RegExp("^https?:\/\/", "").test(detection.screenshot)) {
      entry.screenshot = detection.screenshot;
    }
    this.entries.unshift(entry);
    if (this.entries.length > this.MAX) {
      this.entries.length = this.MAX;
    }
    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch {}
    }
  }

  static remember(player) {
    const id = Number(player.Id);
    const identifiers = player.Identifiers;
    if (!id || !identifiers?.name) {
      return;
    }
    const history = this.directory.get(id) ?? [];
    const last = history[history.length - 1];
    if (last && last.license === identifiers.license && last.name === identifiers.name) {
      return;
    }
    if (last && last.license === identifiers.license) {
      last.name = identifiers.name;
    } else {
      history.push({
        name: identifiers.name,
        license: identifiers.license,
        since: player.TimeInitialised || Date.now()
      });
      if (history.length > this.DIRECTORY_DEPTH) {
        history.shift();
      }
      this.directory.set(id, history);
    }
  }

  /** Who held server id `id` at time `at` (with 5s tolerance), or the latest holder. */
  static resolve(id, at) {
    const history = this.directory.get(id);
    if (!history?.length) {
      return null;
    }
    let best = null;
    for (const record of history) {
      if (record.since <= at + 5000 && (!best || record.since > best.since)) {
        best = record;
      }
    }
    return best ?? history[history.length - 1];
  }

  static since(afterSeq, limit) {
    const result = [];
    for (const entry of this.entries) {
      if (entry.seq <= afterSeq || result.length >= limit) {
        break;
      }
      result.push(entry);
    }
    return {
      entries: result,
      latest: this.seq
    };
  }

  static forPlayer(player, limit = 30) {
    const license = player.Identifiers?.license;
    const id = Number(player.Id);
    const result = [];
    for (const entry of this.entries) {
      if (result.length >= limit) {
        break;
      }
      if (license && entry.player.license === license || entry.player.id === id) {
        result.push(entry);
      }
    }
    return result;
  }

  static countForPlayer(player) {
    const license = player.Identifiers?.license;
    const id = Number(player.Id);
    let count = 0;
    for (const entry of this.entries) {
      if (license && entry.player.license === license || entry.player.id === id) {
        count++;
      }
    }
    return count;
  }
}

DetectionFeed.MAX = 500;
DetectionFeed.DATA_ITEMS = 8;
DetectionFeed.DATA_CHARS = 160;
DetectionFeed.entries = [];
DetectionFeed.seq = 0;
DetectionFeed.seen = new WeakSet();
DetectionFeed.directory = new Map();
DetectionFeed.DIRECTORY_DEPTH = 4;
DetectionFeed.listeners = new Set();
exports.default = DetectionFeed;
