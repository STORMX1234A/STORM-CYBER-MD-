import fs from 'fs';
import config from '../config.js';

const langs = {
  af:"Afrikaans", sq:"Albanian", am:"Amharic", ar:"Arabic", hy:"Armenian", az:"Azerbaijani",
  eu:"Basque", be:"Belarusian", bn:"Bengali", bs:"Bosnian", bg:"Bulgarian", ca:"Catalan",
  ceb:"Cebuano", zh:"Chinese", co:"Corsican", hr:"Croatian", cs:"Czech", da:"Danish",
  nl:"Dutch", en:"English", eo:"Esperanto", et:"Estonian", fi:"Finnish", fr:"French",
  fy:"Frisian", gl:"Galician", ka:"Georgian", de:"German", el:"Greek", gu:"Gujarati",
  ht:"Haitian", ha:"Hausa", haw:"Hawaiian", he:"Hebrew", hi:"Hindi", hmn:"Hmong",
  hu:"Hungarian", is:"Icelandic", ig:"Igbo", id:"Indonesian", ga:"Irish", it:"Italian",
  ja:"Japanese", jw:"Javanese", kn:"Kannada", kk:"Kazakh", km:"Khmer", ko:"Korean",
  ku:"Kurdish", ky:"Kyrgyz", lo:"Lao", la:"Latin", lv:"Latvian", lt:"Lithuanian",
  lb:"Luxembourgish", mk:"Macedonian", mg:"Malagasy", ms:"Malay", ml:"Malayalam",
  mt:"Maltese", mi:"Maori", mr:"Marathi", mn:"Mongolian", my:"Myanmar", ne:"Nepali",
  no:"Norwegian", ny:"Nyanja", ps:"Pashto", fa:"Persian", pl:"Polish", pt:"Portuguese",
  pa:"Punjabi", ro:"Romanian", ru:"Russian", sm:"Samoan", gd:"Scots Gaelic", sr:"Serbian",
  st:"Sesotho", sn:"Shona", sd:"Sindhi", si:"Sinhala", sk:"Slovak", sl:"Slovenian",
  so:"Somali", es:"Spanish", su:"Sundanese", sw:"Swahili", sv:"Swedish", tl:"Tagalog",
  tg:"Tajik", ta:"Tamil", te:"Telugu", th:"Thai", tr:"Turkish", uk:"Ukrainian",
  ur:"Urdu", uz:"Uzbek", vi:"Vietnamese", cy:"Welsh", xh:"Xhosa", yi:"Yiddish",
  yo:"Yoruba", zu:"Zulu"
};

export default{
name:"setlanguage",
aliases:[],
execute: async(sock,m,args)=>{
 const toSC = (s)=>{ const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}; return s.toLowerCase().split('').map(c=>mp[c]||c).join('') };
 try{
   let botId=(sock.user?.id||sock.user?.jid||"").split(":")[0].split("@")[0].replace(/\D/g,"")
   let sender=m.sender.split("@")[0]
   let isOwner = sender===botId
   let isSudo = config.SUDO? config.SUDO.includes(sender) || config.SUDO.includes(m.sender) : false
   let isSubBot = m.isSubBot || false

   if(!isOwner &&!isSudo &&!isSubBot){
     await sock.sendMessage(m.chat,{react:{text:"❌",key:m.key}});
     return await sock.sendMessage(m.chat,{text:`${toSC("quantum clearance required")}\n${toSC("owner or sudo or subbot only")}\n\n> ${toSC("powered by storm")} 𝐗`},{quoted:m})
   }

   if(!fs.existsSync('./database')) fs.mkdirSync('./database',{recursive:true});
   const languageFile=`./database/lang_${botId}.json`;
   let db={lang:'en'};
   try{db=JSON.parse(fs.readFileSync(languageFile,'utf8'))}catch{}
   let code=(args[0]||"").toLowerCase();

   if(!code){
     let list=Object.entries(langs).map(([c,n])=>`${c} - ${n}`).join("\n");
     return await sock.sendMessage(m.chat,{text:`${toSC("set language for this subbot only")}\n\n${toSC("usage")}:.setlanguage fr\n${toSC("current")}: ${db.lang||"en"} (${langs[db.lang]||"English"})\n\n${toSC("supported all languages")}:\n${list}\n\n> ${toSC("powered by storm")} 𝐗`},{quoted:m})
   }

   if(!langs[code]) return await sock.sendMessage(m.chat,{text:`${toSC("invalid code")}. ${toSC("try")}.setlanguage list`},{quoted:m});

   fs.writeFileSync(languageFile,JSON.stringify({lang:code,updated:Date.now()},null,2));

   let confirm=`Language set to ${langs[code]} (${code}) for this subbot only. Everything will now respond in ${langs[code]}`;
   await sock.sendMessage(m.chat,{text:`${confirm}\n\n> ${toSC("powered by storm")} 𝐗`},{quoted:m});

 }catch(e){ await sock.sendMessage(m.chat,{text:`ᴇʀʀ: ${e.message}`},{quoted:m}) }
}
}
