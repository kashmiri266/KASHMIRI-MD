const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require("@whiskeysockets/baileys");
const pino = require("pino");
const fs = require("fs");
const path = require("path");
const config = require("./config");
const { serialize } = require("./lib/serialize");
async function start() {
  const { state, saveCreds } = await useMultiFileAuthState("session");
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({ version, auth: state, logger: pino({ level: "silent" }), printQRInTerminal: false, markOnlineOnConnect: false, syncFullHistory: true, browser: ["LEGEND-A1", "Chrome", "1.0.0"], getMessage: async () => undefined });
  sock.ev.on("creds.update", saveCreds);
  if (!sock.authState.creds.registered) {
    await new Promise(r => setTimeout(r, 2000));
    const code = await sock.requestPairingCode("LEGEND");
    console.log("\n⚡ ZORAIB-MD PAIR CODE: " + code + "\n");
  }
  sock.ev.on("connection.update", (u) => {
    const { connection, lastDisconnect } = u;
    if (connection === "open") console.log("⚡ ZORAIB-MD CONNECTED");
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      if (code !== DisconnectReason.loggedOut) start();
      else console.log("Logged Out - Delete session/ and Re-Pair");
    }
  });
  sock.ev.on("messages.upsert", async ({ messages }) => {
    for (const msg of messages) {
      if (!msg.message) continue;
      try {
        const m = serialize(sock, msg);
        if (!m || !m.text.startsWith(".")) continue;
        let found = false;
        for (const folder of ["info", "group", "fun"]) {
          const f = path.join(__dirname, "commands", folder, m.command + ".js");
          if (fs.existsSync(f)) { await require(f)(m, sock); found = true; break; }
        }
        if (!found && m.command) await m.reply("❌ Command nahi mila! .menu likho");
      } catch (e) { console.log("Error:", e.message); }
    }
  });
}
start();
