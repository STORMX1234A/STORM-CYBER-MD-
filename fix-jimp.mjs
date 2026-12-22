import fs from 'fs';
const files = ['anime.js','cartoon.js','colorize.js','hdr.js','imagemaker.js','noise.js','oilpaint.js','qrscan.js','retouch.js','sketch.js','upscale.js'];
for(const f of files){
  const p = `./commands/${f}`;
  if(!fs.existsSync(p)){ console.log('skip', f); continue; }
  let c = fs.readFileSync(p,'utf8');
  const before = c;
  // Fix imports - all variants
  c = c.replace(/import\s+Jimp\s+from\s+['"]jimp['"]/g, `import { Jimp } from 'jimp'`);
  c = c.replace(/import\s+Jimp\s*,\s*\{[^}]+\}\s+from\s+['"]jimp['"]/g, `import { Jimp } from 'jimp'`);
  c = c.replace(/const\s+Jimp\s*=\s*require\(['"]jimp['"]\)/g, `import { Jimp } from 'jimp'`);
  c = c.replace(/require\(['"]jimp['"]\)\.default/g, `require('jimp').Jimp`);
  // New Jimp: Jimp.read still works, but new Jimp(w,h) changed - fix common pattern
  c = c.replace(/new\s+Jimp\(/g, `await Jimp.create(`);
  // Jimp.create returns promise, ensure await handled - if line already has await, don't double
  c = c.replace(/await\s+await\s+Jimp\.create/g, `await Jimp.create`);
  if(c !== before){ fs.writeFileSync(p, c); console.log('✅ fixed', f); }
  else console.log('⚠️ no change', f);
}
console.log('Done');
