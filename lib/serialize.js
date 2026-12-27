function normalizeContent(msg) {
  let m = msg.message || {};
  if (m.ephemeralMessage) m = m.ephemeralMessage.message || {};
  if (m.viewOnceMessageV2) m = m.viewOnceMessageV2.message || {};
  if (m.viewOnceMessage) m = m.viewOnceMessage.message || {};
  if (m.documentWithCaptionMessage) m = m.documentWithCaptionMessage.message || {};
  if (m.editedMessage) m = m.editedMessage.message || {};
  return m;
}
function getText(m) {
  return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || "";
}
function cleanJid(jid="") {
  return jid.split(":")[0] + "@" + (jid.includes("@lid") ? "lid" : "s.whatsapp.net");
}
function serialize(sock, msg) {
  if (!msg.message) return null;
  const m = normalizeContent(msg);
  const key = msg.key || {};
  const obj = {
    sock, key, msg,
    fromMe: key.fromMe || false,
    isGroup: (key.remoteJid || "").endsWith("@g.us"),
    chat: key.remoteJid,
    sender: cleanJid(key.participant || key.remoteJid),
    senderPn: key.participantAlt || key.remoteJidAlt || key.participant || key.remoteJid,
    text: getText(m).trim(),
    mtype: Object.keys(m)[0] || "",
    quoted: m.extendedTextMessage?.contextInfo?.quotedMessage || null,
    mentions: m.extendedTextMessage?.contextInfo?.mentionedJid || [],
    reply: (text) => sock.sendMessage(key.remoteJid, { text }, { quoted: msg }),
  };
  obj.isOwner = obj.sender.includes("923109506687") || (obj.senderPn||"").includes("923109506687");
  obj.body = obj.text;
  obj.command = obj.text.startsWith(".") ? obj.text.slice(1).trim().split(" ")[0].toLowerCase() : null;
  obj.args = obj.text.slice(1).trim().split(" ").slice(1);
  return obj;
}
module.exports = { serialize };
