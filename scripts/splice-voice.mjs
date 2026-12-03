// Splice one take into another at a time point, matching speech loudness.
// Usage: node scripts/splice-voice.mjs <base.wav> <insert.wav> <atSeconds> <insertEndSeconds> <out.wav>
// Both inputs: mono 16-bit PCM WAV at the same rate (decode with `npx remotion ffmpeg -ac 1 -ar 44100 -c:a pcm_s16le`).
// Puts 0.25 s of silence before the insert and 0.3 s after it; prints the insert's start and the shift of everything later.
import { readFileSync, writeFileSync } from "node:fs";

const [base, insert, atArg, endArg, out] = process.argv.slice(2);
if (!out) throw new Error("usage: splice-voice.mjs <base.wav> <insert.wav> <at> <insertEnd> <out.wav>");
const read = (file) => {
  const buf = readFileSync(file);
  const rate = buf.readUInt32LE(24);
  const ch = buf.readUInt16LE(22);
  if (ch !== 1) throw new Error(`${file}: expected mono`);
  const data = buf.indexOf("data");
  return { rate, pcm: new Int16Array(buf.buffer.slice(buf.byteOffset + data + 8, buf.byteOffset + buf.length - ((buf.length - data - 8) % 2))) };
};
const a = read(base);
const b = read(insert);
if (a.rate !== b.rate) throw new Error("sample rates differ");
const rate = a.rate;
// Loudness of speech only: RMS over 30 ms windows louder than -40 dBFS.
const speechRms = (pcm) => {
  const win = Math.round(rate * 0.03);
  let sum = 0;
  let n = 0;
  for (let i = 0; i + win <= pcm.length; i += win) {
    let s = 0;
    for (let j = i; j < i + win; j++) s += (pcm[j] / 32768) ** 2;
    if (10 * Math.log10(s / win + 1e-12) > -40) {
      sum += s;
      n += win;
    }
  }
  return Math.sqrt(sum / Math.max(n, 1));
};
const gain = speechRms(a.pcm) / speechRms(b.pcm);
const at = Math.round(Number(atArg) * rate);
const end = Math.round(Number(endArg) * rate);
const pre = Math.round(0.25 * rate);
const post = Math.round(0.3 * rate);
const total = a.pcm.length + pre + end + post;
const outPcm = new Int16Array(total);
outPcm.set(a.pcm.subarray(0, at), 0);
let peak = 0;
for (let i = 0; i < end; i++) {
  // 10 ms fade at both ends of the insert, so the cut never clicks.
  const fade = Math.min(1, i / (rate * 0.01), (end - i) / (rate * 0.01));
  const v = Math.max(-32768, Math.min(32767, Math.round(b.pcm[i] * gain * fade)));
  peak = Math.max(peak, Math.abs(v));
  outPcm[at + pre + i] = v;
}
outPcm.set(a.pcm.subarray(at), at + pre + end + post);
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + total * 2, 4);
header.write("WAVEfmt ", 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(rate, 24);
header.writeUInt32LE(rate * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(total * 2, 40);
writeFileSync(out, Buffer.concat([header, Buffer.from(outPcm.buffer)]));
// Self-check: the output is exactly as long as both parts plus the two pauses.
if (outPcm.length !== a.pcm.length + b.pcm.subarray(0, end).length + pre + post) throw new Error("length mismatch");
console.log(
  `gain ${(20 * Math.log10(gain)).toFixed(2)} dB, insert peak ${(20 * Math.log10(peak / 32768)).toFixed(1)} dBFS, insert starts ${((at + pre) / rate).toFixed(3)} s, later lines shift +${((pre + end + post) / rate).toFixed(3)} s, total ${(total / rate).toFixed(2)} s`,
);
