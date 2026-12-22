'use strict'
import { exec } from 'child_process';
import { promisify } from 'util';
const execAsync = promisify(exec);

export const STYLES = {
  slow: 'slow zoom + smooth',
  shake: 'hard shake + flash on beat',
  fast: 'fast zoom + speed ramp',
  flash: 'flash + punch zoom',
  smooth: 'smooth cinematic zoom',
  vintage: 'vintage + warm + grain',
  dark: 'dark moody + phonk hard',
};

export function getStyle(name = 'slow') {
  const key = String(name || 'slow').toLowerCase().replace(/[^a-z]/g, '');
  return STYLES[key] ? key : 'slow';
}

export function getFilter(style = 'slow', cut = 15) {
  const base = `scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280`;
  const frames = Math.floor(cut * 25);
  const filters = {
    slow: `${base},zoompan=z='min(zoom+0.0015,1.3)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,eq=contrast=1.15:saturation=1.25:brightness=0.02,vignette=PI/4`,
    shake: `${base},crop=iw-20:ih-20:10*sin(2*PI*t*6):10*cos(2*PI*t*6),scale=720:1280,eq=contrast=1.25:saturation=1.35,eq=brightness='0.08*sin(2*PI*t*4)',vignette=PI/3`,
    fast: `${base},zoompan=z='min(zoom+0.006,1.6)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,setpts=0.85*PTS,eq=contrast=1.2:saturation=1.3`,
    flash: `${base},zoompan=z='1+0.25*abs(sin(PI*t*2))':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,eq=contrast=1.2:saturation=1.3:brightness='0.1*sin(PI*t*2)'`,
    smooth: `${base},zoompan=z='min(zoom+0.0008,1.15)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,eq=contrast=1.08:saturation=1.15,vignette=PI/5`,
    vintage: `${base},zoompan=z='min(zoom+0.0012,1.2)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,colorbalance=rs=0.08:gs=-0.02:bs=-0.08,noise=alls=8:allf=t+u,eq=contrast=1.1:saturation=1.1`,
    dark: `${base},zoompan=z='min(zoom+0.002,1.35)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=720x1280:fps=25,eq=contrast=1.35:brightness=-0.08:saturation=1.1,vignette=PI/2.5`,
  };
  return filters[style] || filters.slow;
}

export async function correctAndEdit(inputVideo, phonkAudio, outputVideo, opts = {}) {
  const style = getStyle(opts.style);
  const cut = Math.min(opts.duration || 15, opts.maxDuration || 30);
  const filter = getFilter(style, cut);
  const speed = style === 'fast' ? 'atempo=1.15' : 'atempo=1.0';
  const cmd = `ffmpeg -y -i "${inputVideo}" -i "${phonkAudio}" -filter_complex "[0:v]${filter},format=yuv420p[v];[1:a]volume=1.0,${speed}[phonk];[0:a]volume=0.12[orig];[phonk][orig]amix=inputs=2:duration=first[a]" -map "[v]" -map "[a]" -t ${cut} -c:v libx264 -preset veryfast -crf 23 -c:a aac -b:a 192k "${outputVideo}"`;
  await execAsync(cmd);
  return { output: outputVideo, style, cut };
}

export function styleListText(toSC) {
  return Object.keys(STYLES).map(s => `• ${toSC(s)} - ${toSC(STYLES[s])}`).join('\n');
}
