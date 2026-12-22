'use strict'
import fs from 'fs';
import { downloadContentFromMessage } from '@whiskeysockets/baileys';
import { editVideo, downloadUrl, tmpFile, cleanup, DEFAULT_PHONKS, getDuration } from '../capcuthelper.js';
import { styleListText } from './corrector.js';

export async function handleCapcut(sock, m, args, opts = {}) {
  const { chatId, react, footer, toSC } = opts;
  let videoFile = '', audioFile = '', outFile = '';
  try {
    if (args[0] && args[0].toLowerCase() === 'list') {
      await sock.sendMessage(chatId, { text: `${toSC("capcut styles")}\n${styleListText(toSC)}\n${toSC("usage: .capcut shake")}\n${footer}` }, { quoted: m });
      return;
    }
    await react("✂️");
    const quoted = m.quoted || m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const qMsg = quoted?.videoMessage || quoted?.imageMessage;
    const ownVideo = m.message?.videoMessage || m.message?.imageMessage;
    let videoMsg = null;
    if (ownVideo) videoMsg = m.message;
    else if (qMsg) videoMsg = quoted;
    if (!videoMsg) {
      await sock.sendMessage(chatId, { text: `${toSC("reply to a video with .capcut")}\n${toSC("example: reply video + .capcut shake")}\n${footer}` }, { quoted: m });
      return;
    }
    const stream = await downloadContentFromMessage(videoMsg.videoMessage || videoMsg.imageMessage, videoMsg.videoMessage ? 'video' : 'image');
    let buf = Buffer.from([]);
    for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
    videoFile = tmpFile('mp4');
    fs.writeFileSync(videoFile, buf);

    const link = args.find(a => a.includes('http'));
    const quotedAudio = quoted?.audioMessage || quoted?.documentMessage;
    if (link) {
      await react("🎵");
      audioFile = await downloadUrl(link, 'mp3');
    } else if (quotedAudio) {
      const aStream = await downloadContentFromMessage(quotedAudio, 'audio');
      let aBuf = Buffer.from([]);
      for await (const chunk of aStream) aBuf = Buffer.concat([aBuf, chunk]);
      audioFile = tmpFile('mp3');
      fs.writeFileSync(audioFile, aBuf);
    } else {
      const pick = DEFAULT_PHONKS[Math.floor(Math.random() * DEFAULT_PHONKS.length)];
      audioFile = await downloadUrl(pick, 'mp3');
    }

    await react("🎬");
    outFile = tmpFile('mp4');
    const dur = Math.min(await getDuration(videoFile), 30);
    // style = first arg if it's a style name: .capcut shake
    const styleArg = args.find(a => ['slow','shake','fast','flash','smooth','vintage','dark'].includes(a.toLowerCase()));
    await editVideo(videoFile, audioFile, outFile, { duration: dur, maxDuration: 30, style: styleArg || 'slow' });
    const outBuf = fs.readFileSync(outFile);
    await sock.sendMessage(chatId, {
      video: outBuf,
      mimetype: 'video/mp4',
      caption: `${toSC("capcut edit done")} - ${toSC(styleArg || 'slow')}\n${toSC("slow zoom + shake + phonk")}\n${footer}`
    }, { quoted: m });
    await react("✔️");
    cleanup(videoFile, audioFile, outFile);
  } catch (e) {
    console.log('[capcut handler]', e.message);
    cleanup(videoFile, audioFile, outFile);
    throw e;
  }
}
