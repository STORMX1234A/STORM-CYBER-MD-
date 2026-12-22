import fs from "fs";
import path from "path";

function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'ꜱ',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}

const DB_DIR = path.resolve("database");
const BACKUP_ROOT = path.join(DB_DIR, "resetmain-backups");

const pending = new Map();
const CONFIRM_WINDOW = 90 * 1000;

// Only these exact per-bot filename prefixes are eligible.
// sudo and vip are intentionally excluded.
const FILE_PREFIXES = [
  "ai_history",
  "ai_settings",
  "antibot",
  "antibug",
  "antidelete",
  "antidemote",
  "antigroupmention",
  "antilink",
  "antipromote",
  "autokickbot",
  "autostatus",
  "autotyping",
  "callblock",
  "config",
  "grouplock",
  "lang",
  "lastmark",
  "mode",
  "presence",
  "prefix",
  "warnlimit",
  "warns"
];

function digits(value) {
  return String(value || "")
    .split("@")[0]
    .split(":")[0]
    .replace(/\D/g, "");
}

function send(sock, m, text) {
  return sock.sendMessage(m.chat, { text }, { quoted: m });
}

function getRequester(m) {
  return m.sender || m.key?.participant || m.key?.remoteJid || m.chat;
}

function getResetFiles(botId) {
  const files = [];

  for (const prefix of FILE_PREFIXES) {
    const name = `${prefix}_${botId}.json`;
    const file = path.join(DB_DIR, name);

    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      files.push(file);
    }
  }

  // The main bot's custom menu image is also bot-specific.
  const menuImage = path.join(DB_DIR, `menu_${botId}.jpg`);

  if (fs.existsSync(menuImage) && fs.statSync(menuImage).isFile()) {
    files.push(menuImage);
  }

  return files;
}

export default {
  name: "resetmain",
  alias: ["mainreset"],

  execute: async (sock, m, args) => {
    try {
      const mainNumber = digits(process.env.MAIN_NUMBER);
      const connectedNumber = digits(sock.user?.id);
      const botId = connectedNumber;

      // Require the real main bot connection and its owner.
      if (
        !mainNumber ||
        !botId ||
        botId !== mainNumber ||
        m.isOwner !== true
      ) {
        return send(sock, m, `❌ ${toSC("this command is only for the main bot owner.")}`);
      }

      // Never allow this reset in a group.
      if (m.isGroup || String(m.chat || "").endsWith("@g.us")) {
        return send(sock, m, `❌ ${toSC("use this command in the main bot's private chat.")}`);
      }

      const requester = getRequester(m);

      if (!requester) {
        return send(sock, m, `❌ ${toSC("could not verify the requester.")}`);
      }

      const action = String(args?.[0] || "").toLowerCase();

      if (action === "cancel") {
        pending.delete(requester);
        return send(sock, m, `✅ ${toSC("main bot reset cancelled. no data was changed.")}`);
      }

      if (action !== "confirm") {
        pending.set(requester, {
          botId,
          requester,
          expiresAt: Date.now() + CONFIRM_WINDOW
        });

        return send(
          sock,
          m,
          [
            `⚠️ ${toSC("main bot reset warning")}`,
            "",
            toSC("this will reset the main bot's selected settings and data:"),
            `• ${toSC("ai history and ai settings")}`,
            `• ${toSC("anti-link and other selected protection settings")}`,
            `• ${toSC("warning records and warning limits")}`,
            `• ${toSC("main bot prefix and selected preferences")}`,
            `• ${toSC("main bot custom menu image, if present")}`,
            `• ${toSC("main bot's entry in welcome.json")}`,
            "",
            toSC("a timestamped backup will be created before changes."),
            "",
            toSC("the main whatsapp connection will not be disconnected."),
            toSC("sub-bot sessions and other bots' data will not be reset."),
            toSC("sudo, vip, goodbye.json, .env and server data will be preserved."),
            "",
            toSC("to proceed, send: .resetmain confirm"),
            toSC("to cancel, send: .resetmain cancel"),
            "",
            toSC("⏳ confirmation expires in 90 seconds.")
          ].join("\n")
        );
      }

      const request = pending.get(requester);

      if (
        !request ||
        request.botId !== botId ||
        request.requester !== requester ||
        Date.now() > request.expiresAt
      ) {
        pending.delete(requester);
        return send(
          sock,
          m,
          `❌ ${toSC("confirmation expired. send .resetmain again to start a new request.")}`
        );
      }

      pending.delete(requester);

      // Recheck the live main connection immediately before reset.
      if (
        m.isOwner !== true ||
        digits(sock.user?.id) !== digits(process.env.MAIN_NUMBER)
      ) {
        return send(sock, m, `❌ ${toSC("main bot owner check failed. reset stopped.")}`);
      }

      const files = getResetFiles(botId);
      const welcomeFile = path.join(DB_DIR, "welcome.json");

      let welcomeData = null;

      if (fs.existsSync(welcomeFile)) {
        welcomeData = JSON.parse(fs.readFileSync(welcomeFile, "utf8"));
      }

      await send(
        sock,
        m,
        `⏳ ${toSC("reset started. creating a backup before changing anything...")}`
      );

      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupDir = path.join(BACKUP_ROOT, stamp);

      fs.mkdirSync(backupDir, { recursive: true });

      // Back up every file that will be changed or deleted.
      for (const file of files) {
        fs.copyFileSync(file, path.join(backupDir, path.basename(file)));
      }

      if (welcomeData !== null) {
        fs.copyFileSync(
          welcomeFile,
          path.join(backupDir, "welcome.json")
        );
      }

      // Record exactly what was backed up.
      fs.writeFileSync(
        path.join(backupDir, "manifest.json"),
        JSON.stringify(
          {
            botId,
            createdAt: new Date().toISOString(),
            files: files.map(file => path.basename(file)),
            welcomeBackedUp: welcomeData !== null
          },
          null,
          2
        )
      );

      // Delete only the selected main-bot files.
      for (const file of files) {
        fs.unlinkSync(file);
      }

      // Remove only this bot's welcome settings.
      // Preserve legacy group entries and every other bot's settings.
      if (welcomeData !== null) {
        if (
          welcomeData.bots &&
          Object.prototype.hasOwnProperty.call(welcomeData.bots, botId)
        ) {
          delete welcomeData.bots[botId];

          if (Object.keys(welcomeData.bots).length === 0) {
            delete welcomeData.bots;
          }

          const tempFile = `${welcomeFile}.reset-tmp`;
          fs.writeFileSync(
            tempFile,
            JSON.stringify(welcomeData, null, 2)
          );
          fs.renameSync(tempFile, welcomeFile);
        }
      }

      return send(
        sock,
        m,
        [
          `✅ ${toSC("main bot reset completed")}`,
          "",
          `${toSC("main bot")}: ${botId}`,
          `${toSC("per-bot files reset")}: ${files.length}`,
          `${toSC("welcome settings")}: ${welcomeData === null ? toSC("not found") : toSC("main bot entry checked")}`,
          "",
          toSC("whatsapp connection was left untouched."),
          toSC("other bots and protected data were preserved."),
          "",
          `${toSC("backup location")}: ${path.relative(process.cwd(), backupDir)}`,
          "",
          toSC("restart the bot only if a setting does not refresh automatically."),
          "",
          `> ${toSC("powered by storm cyber md")}`
        ].join("\n")
      );

    } catch (error) {
      console.error("[RESETMAIN ERROR]", error);

      return send(
        sock,
        m,
        `❌ ${toSC("reset failed. check the termux error output. any backup created is preserved; inspect it before trying again.")}`
      );
    }
  }
};
