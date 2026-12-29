
const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require("@whiskeysockets/baileys");

const pino = require("pino");

const BOT_NUMBER = process.env.BOT_NUMBER || "";
const OWNER_NUMBER = process.env.OWNER_NUMBER || "";

async function startBot() {
  const { state, saveCreds } =
    await useMultiFileAuthState("./session");

  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "silent" }),
    printQRInTerminal: false
  });

  sock.ev.on("creds.update", saveCreds);

  let pairing = false;

  sock.ev.on("connection.update", async (update) => {
    const { connection, lastDisconnect } = update;

    if (
      !state.creds.registered &&
      !pairing &&
      connection === "connecting"
    ) {
      pairing = true;

      try {
        const code = await sock.requestPairingCode(
          BOT_NUMBER.replace(/\D/g, "")
        );

        console.log("KODE PAIRING:", code);
      } catch (err) {
        pairing = false;
        console.log("Pairing error:", err.message);
      }
    }

    if (connection === "open") {
      console.log("ALEX VIP BOT AKTIF!");
    }

    if (connection === "close") {
      const status =
        lastDisconnect?.error?.output?.statusCode;

      if (status !== DisconnectReason.loggedOut) {
        setTimeout(startBot, 5000);
      } else {
        console.log("Sesi WhatsApp logout.");
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;

    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue;

      const jid = msg.key.remoteJid;

      const text =
        msg.message.conversation ||
        msg.message.extendedTextMessage?.text ||
        "";

      const cmd = text.trim().toLowerCase();

      if (cmd === ".menu") {
        await sock.sendMessage(jid, {
          text: `╭━━「 ALEX VIP BOT 」━━╮
┃ .menu
┃ .ping
┃ .owner
┃ .info
┃ .jam
╰━━━━━━━━━━━━━━━━━━╯`
        });
      }

      if (cmd === ".ping") {
        await sock.sendMessage(jid, {
          text: "PONG! BOT AKTIF ✅"
        });
      }

      if (cmd === ".owner") {
        await sock.sendMessage(jid, {
          text: OWNER_NUMBER
            ? `Owner: wa.me/${OWNER_NUMBER.replace(/\D/g, "")}`
            : "Owner belum diatur."
        });
      }

      if (cmd === ".info") {
        await sock.sendMessage(jid, {
          text: "AlexVipBot | Baileys | Node.js"
        });
      }

      if (cmd === ".jam") {
        await sock.sendMessage(jid, {
          text: new Date().toLocaleString("id-ID", {
            timeZone: "Asia/Jakarta"
          })
        });
      }
    }
  });
}

startBot().catch(console.error);
