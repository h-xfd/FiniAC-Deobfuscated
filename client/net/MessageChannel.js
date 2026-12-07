"use strict";

/** Holder for a send function and a message handler. */
class MessageChannel {
  constructor(sendMessage, onMessage) {
    this.sendMessage = sendMessage;
    this.onMessage = onMessage;
  }
}

exports.default = MessageChannel;
