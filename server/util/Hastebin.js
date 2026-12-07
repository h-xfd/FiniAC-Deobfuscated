"use strict";

const fetch = require("node-fetch");

/** Uploads text to the Fini paste service and returns the resulting URL. */
exports.Hastebin = class Hastebin {
  constructor(text, type) {
    this.text = text;
    this.type = type;
    this.apiBase = "https://paste.fini.dev/";
  }

  async save() {
    const response = await fetch(`${this.apiBase}documents`, {
      method: "POST",
      body: this.text
    });
    const result = await response.json();
    return `${this.apiBase}${result.key}${this.type ? `.${this.type}` : ""}`;
  }
};
