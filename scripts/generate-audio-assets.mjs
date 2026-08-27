import { mkdir, writeFile } from 'node:fs/promises';
import { Buffer } from 'node:buffer';
import { URL } from 'node:url';

const sampleRate = 22_050;
const cues = {
  reveal: [[0, 240], [75, 360]],
  bid: [[0, 180], [70, 225]],
  lock: [[0, 145], [85, 110]],
  urgent: [[0, 520], [95, 470]],
  cut: [[0, 105], [55, 82]],
  correct: [[0, 520], [70, 660], [145, 880]],
  wrong: [[0, 180], [90, 120]],
  steal: [[0, 280], [65, 390]],
  score: [[0, 440], [65, 590]],
  results: [[0, 392], [85, 523], [170, 659], [255, 784]],
};

function wavFor(notes) {
  const durationMs = notes.at(-1)[0] + 180;
  const sampleCount = Math.ceil(sampleRate * durationMs / 1000);
  const pcm = Buffer.alloc(sampleCount * 2);
  for (let index = 0; index < sampleCount; index += 1) {
    const timeMs = index * 1000 / sampleRate;
    const noteIndex = Math.max(0, notes.findLastIndex(([start]) => start <= timeMs));
    const [start, frequency] = notes[noteIndex];
    const localSeconds = Math.max(0, timeMs - start) / 1000;
    const tail = Math.max(0, Math.min(1, (durationMs - timeMs) / 95));
    const attack = Math.min(1, localSeconds / 0.012);
    const envelope = attack * tail * Math.exp(-localSeconds * 5.6);
    const fundamental = Math.sin(2 * Math.PI * frequency * localSeconds);
    const harmonic = Math.sin(2 * Math.PI * frequency * 2 * localSeconds) * 0.18;
    pcm.writeInt16LE(Math.round((fundamental + harmonic) * envelope * 7_200), index * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

await mkdir(new URL('../public/audio/', import.meta.url), { recursive: true });
await Promise.all(Object.entries(cues).map(([name, notes]) => writeFile(new URL(`../public/audio/${name}.wav`, import.meta.url), wavFor(notes))));
process.stdout.write(`Generated ${Object.keys(cues).length} local Ajeebha cues.\n`);
