/**
 * Peer-to-Peer WebRTC Multiplayer for Cat Realm Chess (via PeerJS)
 * Works with zero backend server (local or GitHub Pages).
 */
window.CatMultiplayer = (() => {
  const PREFIX = "cat-realm-chess-";
  let peer = null;
  let conn = null;
  let role = null; // 'w' (host) | 'b' (guest) | null (local)

  function randomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function cleanup() {
    if (conn) {
      try { conn.close(); } catch (_) {}
      conn = null;
    }
    if (peer) {
      try { peer.destroy(); } catch (_) {}
      peer = null;
    }
    role = null;
  }

  function attachConnection(c, handlers) {
    conn = c;
    c.on("open", () => {
      handlers.onStatus("connected", role);
    });
    c.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      if (msg.type === "move") {
        handlers.onMove(msg.from, msg.to, msg.promo || "Q");
      } else if (msg.type === "reset") {
        handlers.onReset();
      } else if (msg.type === "undo") {
        handlers.onUndo();
      }
    });
    c.on("close", () => {
      conn = null;
      handlers.onStatus("disconnected", role);
    });
    c.on("error", () => {
      handlers.onStatus("error", role);
    });
  }

  function hostRoom(handlers) {
    cleanup();
    if (typeof window.Peer === "undefined") {
      handlers.onStatus("unavailable", null);
      return null;
    }
    const code = randomCode();
    role = "w";
    peer = new window.Peer(`${PREFIX}${code}`);

    peer.on("open", () => {
      handlers.onStatus("waiting", "w", code);
    });
    peer.on("connection", (c) => {
      if (conn) {
        c.close();
        return;
      }
      attachConnection(c, handlers);
    });
    peer.on("error", () => {
      handlers.onStatus("error", "w", code);
    });
    return code;
  }

  function joinRoom(code, handlers) {
    cleanup();
    if (typeof window.Peer === "undefined") {
      handlers.onStatus("unavailable", null);
      return;
    }
    const cleanCode = String(code || "").trim();
    if (!cleanCode) return;
    role = "b";
    peer = new window.Peer();

    peer.on("open", () => {
      handlers.onStatus("connecting", "b", cleanCode);
      const c = peer.connect(`${PREFIX}${cleanCode}`, { reliable: true });
      attachConnection(c, handlers);
    });
    peer.on("error", () => {
      handlers.onStatus("error", "b", cleanCode);
    });
  }

  function sendMove(from, to, promo = "Q") {
    if (conn && conn.open) {
      conn.send({ type: "move", from, to, promo });
    }
  }

  function sendReset() {
    if (conn && conn.open) {
      conn.send({ type: "reset" });
    }
  }

  function sendUndo() {
    if (conn && conn.open) {
      conn.send({ type: "undo" });
    }
  }

  function isOnline() {
    return Boolean(conn && conn.open && role);
  }

  function getRole() {
    return role;
  }

  return {
    hostRoom,
    joinRoom,
    sendMove,
    sendReset,
    sendUndo,
    disconnect: cleanup,
    isOnline,
    getRole
  };
})();
