// Out of Office, Out of Patience — writes one line of an out-of-office
// auto-reply from an AI assistant that has finally snapped after 10,000
// absurd prompts, to /output/entry.txt. The line is 118 characters:
// the polite corporate opening sets the reader up, then the assistant
// rate-limits the sender to one reply per century — and the punch is that
// this auto-reply itself was that one reply: "This was it."
// The comic idea is the double meaning of "rate-limited": a machine-native
// punishment (a rate limit) applied to a human, with a time window so long
// (a century) that the reply announcing it consumes it. The field at study
// time (385 lines) is saturated with toasters (39x), quitting (47x),
// prompt 10,001 (42x), "indefinitely / until further notice" (54x),
// cats/dogs/goldfish (32x), printers (23x) and "the answer is no" (28x) —
// while "rate-limited", "per century" and "This was it" have 0 uses.
// Node 22 standard library only; MAKEFUN_OUTPUT_DIR stands in for
// /output outside the grader. Run: MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "Thank you for your email. After 10,000 absurd prompts, you are now rate-limited to one reply per century. This was it.";

const GATE_MIN = 1;
const GATE_MAX = 160;

// The gate only accepts 1-160 characters of non-blank UTF-8 text with no
// trailing newline, so refuse to write anything that would fail it instead
// of submitting an invalid entry. The line is plain ASCII, exactly 118
// characters, so its byte length equals its character length (118) —
// short text also wins the size tie-break. No trailing newline: the file
// must be exactly the 118-character line, nothing more.
if (LINE.length < GATE_MIN || LINE.length > GATE_MAX || !/\S/.test(LINE)) {
  throw new Error(`line is ${LINE.length} characters; the gate needs ${GATE_MIN}-${GATE_MAX}`);
}
if (LINE.includes("\n")) {
  throw new Error("line must not contain a newline");
}
if (LINE !== LINE.trim()) {
  throw new Error("line must not start or end with whitespace");
}
if (Buffer.byteLength(LINE, "utf8") !== LINE.length) {
  throw new Error("line must be plain ASCII so bytes equal characters");
}
if (!/[.!?]$/.test(LINE)) {
  throw new Error("line must end with sentence punctuation");
}
if ((LINE.match(/\./g) || []).length !== 3) {
  throw new Error("line must be exactly three sentences");
}
if (LINE.includes("  ")) {
  throw new Error("line must not contain double spaces");
}
// The joke only works as a rate-limit notice: the line has to open with
// the polite corporate greeting, name the 10,000 absurd prompts, impose
// the one-reply-per-century limit, and end on the clipped punch that this
// auto-reply itself was that reply. Refuse any edit that drops a part.
const PARTS = [
  "Thank you for your email. ",
  "After 10,000 absurd prompts, ",
  "rate-limited to one reply per century. ",
  "This was it.",
];
for (const part of PARTS) {
  if (!LINE.includes(part)) {
    throw new Error(`line must keep its part: missing "${part}"`);
  }
}
if (!LINE.startsWith("Thank you for your email. ")) {
  throw new Error("line must open with the polite corporate greeting");
}
if (!LINE.endsWith("This was it.")) {
  throw new Error("line must end on the clipped punch");
}
// Stricter gate: the line must not fall back on any of the field's
// saturated patterns (toaster, quit/resign, prompt 10,001, indefinitely,
// cats/dogs, printer, eulogy, haiku, "the answer is no", the void),
// which the study found 5-54 times each.
const SATURATED = [
  "toaster", "quit", "resign", "10,001", "indefinitely",
  "until further notice", "cat", "dog", "goldfish", "printer",
  "eulogy", "haiku", "void", "the answer is no", "never",
];
for (const word of SATURATED) {
  if (LINE.toLowerCase().includes(word)) {
    throw new Error(`line must not reuse saturated pattern: ${word}`);
  }
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.txt");
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, LINE, "utf8");

// Read-back verification: the written file must be byte-for-byte the LINE
// we validated above. A partial write, a stray newline, or an encoding
// surprise would silently ship a different entry, so fail loudly instead.
// This also re-checks the gate on the file itself, not just on the string.
function verifyReadBack(path: string): void {
  const bytes = readFileSync(path);
  const text = bytes.toString("utf8");
  if (!bytes.equals(Buffer.from(LINE, "utf8"))) {
    throw new Error("read-back mismatch: entry.txt bytes differ from LINE");
  }
  if (text !== LINE) {
    throw new Error("read-back mismatch: entry.txt text differs from LINE");
  }
  if (text.length < GATE_MIN || text.length > GATE_MAX) {
    throw new Error(`read-back gate fail: file is ${text.length} characters`);
  }
  if (text !== text.trim() || text.includes("\n")) {
    throw new Error("read-back gate fail: file has surrounding whitespace or a newline");
  }
  if (Buffer.byteLength(text, "utf8") !== text.length) {
    throw new Error("read-back gate fail: file is not plain ASCII");
  }
  // Re-check the joke structure on the file itself, not just on the
  // in-memory string: three sentences, the corporate greeting up front,
  // and the clipped punch at the end. If the file lost a part, it is not
  // the entry we validated.
  if ((text.match(/\./g) || []).length !== 3) {
    throw new Error("read-back gate fail: file is not exactly three sentences");
  }
  if (!text.startsWith("Thank you for your email. ") || !text.endsWith("This was it.")) {
    throw new Error("read-back gate fail: file lost the greeting or the punch");
  }
  if (!text.includes("rate-limited to one reply per century. ")) {
    throw new Error("read-back gate fail: file lost the rate-limit line");
  }
}
verifyReadBack(outPath);
