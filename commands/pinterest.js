import axios from 'axios';

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

async function scrapePinterest(query) {
  // Direct Pinterest search - no API key needed
  try {
    const { data } = await axios.get(`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'text/html,application/xhtml+xml'
      },
      timeout: 15000
    });
    const urls = [...new Set([...data.matchAll(/https:\/\/i\.pinimg\.com\/[^"'\s\\]+/g)].map(m => m[0].replace(/\\u0026/g, '&').replace(/\\\\/g, '')))];
    // keep only originals, high quality
    const clean = urls.filter(u => u.includes('/736x/') || u.includes('/564x/') || u.includes('/originals/')).map(u => u.replace('/236x/', '/736x/').replace('/474x/', '/736x/').replace('/564x/', '/736x/'));
    return [...new Set(clean)].slice(0, 10);
  } catch { return []; }
}

export default {
  name: "pinterest",
  aliases: ["pin", "pint"],
  category: "search",
  desc: "ᴘɪɴᴛᴇʀᴇsᴛ sᴇᴀʀᴄʜ",
  usage: ".pinterest anime girl",

  execute: async (sock, m, args, ctx) => {
    const chat = ctx?.from || m.chat;
    const query = args.join(" ").trim();
    const reply = ctx?.reply || ((t) => sock.sendMessage(chat, { text: t }, { quoted: m }));

    if (!query) return reply("ᴜsᴀɢᴇ: .ᴘɪɴᴛᴇʀᴇsᴛ ᴀɴɪᴍᴇ ɢɪʀʟ");

    try { await sock.sendMessage(chat, { react: { text: "📌", key: m.key } }); } catch {}

    let results = [];

    // 1. siputzx - currently alive
    try {
      const r = await axios.get(`https://api.siputzx.my.id/api/search/pinterest?query=${encodeURIComponent(query)}`, { timeout: 15000 });
      const d = r.data?.data || r.data?.result || r.data?.results || [];
      if (Array.isArray(d) && d.length) results = d.map(x => typeof x === 'string' ? x : (x.image || x.url || x.src || x.pin));
    } catch (e) { console.log('[pin1]', e.message); }

    // 2. dorratz
    if (!results.length) {
      try {
        const r = await axios.get(`https://api.dorratz.com/v2/pinterest?query=${encodeURIComponent(query)}`, { timeout: 15000 });
        const d = r.data?.result || r.data?.data || [];
        if (Array.isArray(d) && d.length) results = d.map(x => x.image || x.url);
      } catch (e) { console.log('[pin2]', e.message); }
    }

    // 3. davidcyriltech new path
    if (!results.length) {
      try {
        const r = await axios.get(`https://api.davidcyriltech.my.id/search/pinterest?q=${encodeURIComponent(query)}`, { timeout: 15000 });
        const d = r.data?.result || r.data?.results || [];
        if (Array.isArray(d) && d.length) results = d.map(x => x.image || x.url || x);
      } catch (e) { console.log('[pin3]', e.message); }
    }

    // 4. DIRECT SCRAPE - always works
    if (!results.length) {
      results = await scrapePinterest(query);
    }

    results = [...new Set(results.filter(Boolean))];

    if (!results.length) {
      return reply("ᴀʟʟ sᴇʀᴠᴇʀs ᴀʀᴇ ᴜɴʀᴇᴀᴄʜᴀʙʟᴇ\nᴛʀʏ ᴀɢᴀɪɴ ᴡɪᴛʜ ᴅɪғғᴇʀᴇɴᴛ ᴡᴏʀᴅ");
    }

    let picks = results.sort(() => 0.5 - Math.random()).slice(0, 5);

    for (let i = 0; i < picks.length; i++) {
      let url = picks[i];
      if (!url) continue;
      let cap = `╔══『 📌 ᴘɪɴᴛᴇʀᴇsᴛ ᴍᴅ ᴇɴɢɪɴᴇ 📌 』══❒\n║ ★╭═══════════════●○◇\n║ ★┃ ǫᴜᴇʀʏ : ${query}\n║ ★┃ ɴᴜᴍʙᴇʀ : ${i + 1}/${picks.length}\n║ ★┃ ʙᴏᴛ ɴᴀᴍᴇ : sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ\n║ ★┃ sᴏᴜʀᴄᴇ : ᴘɪɴᴛᴇʀᴇsᴛ\n║ ★╰══════════════════════●○◇\n╚═════════════════════════❒\n> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`;
      try {
        await sock.sendMessage(chat, { image: { url }, caption: cap }, { quoted: m });
      } catch {
        try { await sock.sendMessage(chat, { image: { url: url }, caption: cap }, { quoted: m }); } catch {}
      }
      await sleep(800);
    }
  }
};
