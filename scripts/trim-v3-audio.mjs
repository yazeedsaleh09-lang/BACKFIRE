import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const input = new globalThis.URL('../public/v3-media/av/a002.ogg', import.meta.url);
const output = new globalThis.URL('../public/v3-media/av/a002.wav', import.meta.url);
const source = (await readFile(input)).toString('base64');
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage();
  const wavBase64 = await page.evaluate(async ({ encoded, durationSeconds }) => {
    const bytes = Uint8Array.from(globalThis.atob(encoded), (character) => character.charCodeAt(0));
    const context = new globalThis.AudioContext();
    const decoded = await context.decodeAudioData(bytes.buffer.slice(0));
    const frameCount = Math.min(decoded.length, Math.floor(decoded.sampleRate * durationSeconds));
    const channels = Math.min(decoded.numberOfChannels, 2);
    const dataSize = frameCount * channels * 2;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);
    const writeAscii = (offset, value) => [...value].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, decoded.sampleRate, true);
    view.setUint32(28, decoded.sampleRate * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    writeAscii(36, 'data');
    view.setUint32(40, dataSize, true);
    let offset = 44;
    for (let frame = 0; frame < frameCount; frame += 1) {
      for (let channel = 0; channel < channels; channel += 1) {
        const sample = Math.max(-1, Math.min(1, decoded.getChannelData(channel)[frame]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    await context.close();
    const wavBytes = new Uint8Array(buffer);
    let binary = '';
    for (let index = 0; index < wavBytes.length; index += 0x8000) {
      binary += String.fromCharCode(...wavBytes.subarray(index, index + 0x8000));
    }
    return globalThis.btoa(binary);
  }, { encoded: source, durationSeconds: 7 });
  await writeFile(output, globalThis.Buffer.from(wavBase64, 'base64'));
  process.stdout.write(JSON.stringify({ output: output.pathname, durationMs: 7000, bytes: (await readFile(output)).byteLength }));
} finally {
  await browser.close();
}
