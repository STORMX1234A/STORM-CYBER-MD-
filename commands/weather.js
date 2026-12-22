'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function wmo(code){
  const map={0:['☀️','Clear Sky'],1:['🌤️','Mainly Clear'],2:['⛅','Partly Cloudy'],3:['☁️','Overcast'],45:['🌫️','Fog'],48:['🌫️','Depositing Fog'],51:['🌦️','Light Drizzle'],53:['🌦️','Drizzle'],55:['🌦️','Dense Drizzle'],56:['🌧️','Freezing Drizzle'],57:['🌧️','Dense Freezing Drizzle'],61:['🌧️','Slight Rain'],63:['🌧️','Moderate Rain'],65:['🌧️','Heavy Rain'],66:['🌧️','Freezing Rain'],67:['🌧️','Heavy Freezing Rain'],71:['🌨️','Slight Snow'],73:['🌨️','Moderate Snow'],75:['🌨️','Heavy Snow'],77:['🌨️','Snow Grains'],80:['🌧️','Slight Showers'],81:['🌧️','Moderate Showers'],82:['🌧️','Violent Showers'],85:['🌨️','Snow Showers'],86:['🌨️','Heavy Snow Showers'],95:['⛈️','Thunderstorm'],96:['⛈️','Thunderstorm + Hail'],99:['⛈️','Thunderstorm + Heavy Hail']};
  return map[code] || ['🌡️','Unknown'];
}
function windDir(d){
  const dirs=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return dirs[Math.round(d/22.5)%16];
}
export default {
  name: "weather",
  description: "Real weather for any city - no API key needed",
  aliases: ["whether", "wthr", "forecast"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    const react = async (e) => { try { await sock.sendMessage(chatId, { react: { text: e, key: m.key } }); } catch(_){} };
    try {
      // 1. If user sent location with command, or replied to a location, use those coords
      let lat = null, lon = null, placeName = null;
      const ctx = m.message?.extendedTextMessage?.contextInfo;
      const quoted = ctx?.quotedMessage?.locationMessage;
      const ownLoc = m.message?.locationMessage;
      if(ownLoc?.degreesLatitude) { lat = ownLoc.degreesLatitude; lon = ownLoc.degreesLongitude; placeName = ownLoc.comment || 'Your Location'; }
      else if(quoted?.degreesLatitude) { lat = quoted.degreesLatitude; lon = quoted.degreesLongitude; placeName = quoted.comment || 'Shared Location'; }

      // 2. Else city name from args
      let city = args.join(' ').trim();
      if(!lat && !city){
        await react('❌');
        return await sock.sendMessage(chatId, { text: `❌ ${toSC("usage")}: .weather <city>\n${toSC("example")}: .weather Kasese\n${toSC("example")}: .weather Kampala\n${toSC("or")}: ${toSC("send location with caption")} .weather\n${footer}` }, { quoted: m });
      }
      await react('🌦️');
      if(!lat){
        // Geocode city -> real lat/lon (Open-Meteo, free, no key)
        const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const gj = await g.json();
        if(!gj.results?.length){
          await react('❌');
          return await sock.sendMessage(chatId, { text: `❌ ${toSC("city not found")}: ${city}\n${footer}` }, { quoted: m });
        }
        const r = gj.results[0];
        lat = r.latitude; lon = r.longitude;
        placeName = `${r.name}, ${r.admin1 || ''} ${r.country || ''}`.trim();
      }
      // Real weather (Open-Meteo)
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&timezone=auto&forecast_days=3`;
      const r = await fetch(url);
      const j = await r.json();
      const c = j.current;
      const [emoji, cond] = wmo(c.weather_code);
      const today = j.daily;
      const nowHour = new Date(c.time).getHours();
      const rainChance = j.hourly?.precipitation_probability?.[nowHour] ?? today.precipitation_probability_max?.[0] ?? 0;
      const text = `${emoji} ${toSC("weather")} - ${placeName}\n\n` +
        `${emoji} ${toSC("now")}: ${cond}\n` +
        `🌡️ ${toSC("temp")}: ${c.temperature_2m}°C | ${toSC("feels like")} ${c.apparent_temperature}°C\n` +
        `💧 ${toSC("humidity")}: ${c.relative_humidity_2m}%\n` +
        `🌧️ ${toSC("rain")}: ${c.precipitation}mm | ${toSC("chance")}: ${rainChance}%\n` +
        `☁️ ${toSC("cloud")}: ${c.cloud_cover}%\n` +
        `💨 ${toSC("wind")}: ${c.wind_speed_10m} km/h ${windDir(c.wind_direction_10m)} (${c.wind_direction_10m}°) | ${toSC("gusts")} ${c.wind_gusts_10m} km/h\n` +
        `🔽 ${toSC("pressure")}: ${c.pressure_msl} hPa\n` +
        `📍 ${toSC("coords")}: ${lat.toFixed(4)}, ${lon.toFixed(4)}\n` +
        `🕐 ${toSC("timezone")}: ${j.timezone} | ${toSC("local time")}: ${c.time.replace('T',' ')}\n\n` +
        `📅 ${toSC("forecast")}\n` +
        `▸ ${toSC("today")}: ${wmo(today.weather_code[0])[1]} ${today.temperature_2m_min[0]}°C - ${today.temperature_2m_max[0]}°C | 🌧️ ${today.precipitation_probability_max[0]}% | 🌅 ${today.sunrise[0].split('T')[1]} 🌇 ${today.sunset[0].split('T')[1]}\n` +
        `▸ ${toSC("tomorrow")}: ${wmo(today.weather_code[1])[1]} ${today.temperature_2m_min[1]}°C - ${today.temperature_2m_max[1]}°C | 🌧️ ${today.precipitation_probability_max[1]}%\n` +
        `▸ ${toSC("day 3")}: ${wmo(today.weather_code[2])[1]} ${today.temperature_2m_min[2]}°C - ${today.temperature_2m_max[2]}°C | 🌧️ ${today.precipitation_probability_max[2]}%\n\n` +
        `${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react('✅');
    } catch(e){
      console.log('[weather]', e);
      await react('❌');
      await sock.sendMessage(chatId, { text: `❌ ${toSC("failed")} ${String(e.message||e).slice(0,100)}\n${footer}` }, { quoted: m });
    }
  }
};
