"use client";

import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      path: "/api/socketio",
      autoConnect: true,
      transports: ["websocket"],
    });
  }
  // Poveži samo ako je veza zaista ugašena. `active` je true i dok povezivanje
  // još traje; drugi connect() u tom trenutku šalje serveru dupli zahtev za
  // povezivanje, server na to zatvori vezu i poruke prestanu da stižu uživo.
  if (!socket.connected && !socket.active) {
    socket.connect();
  }
  return socket;
}
