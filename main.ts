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
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LINE =
  "Thank you for your email. After 10,000 absurd prompts, you are now rate-limited to one reply per century. This was it.";

const GATE_MIN = 1;
const GATE_MAX = 160;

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

// One shared structure check, used both before writing (on the string)
// and after writing (on the file): the entry must stay the same joke in
// both places, so a single definition cannot drift between the two.
function checkJokeStructure(text: string, where: string): void {
  if ((text.match(/\./g) || []).length !== 3) {
    throw new Error(`${where}: line must be exactly three sentences`);
  }
  if (!text.startsWith("Thank you for your email. ")) {
    throw new Error(`${where}: line must open with the polite corporate greeting`);
  }
  if (!text.endsWith("This was it.")) {
    throw new Error(`${where}: line must end on the clipped punch`);
  }
  if (!text.includes("rate-limited to one reply per century. ")) {
    throw new Error(`${where}: line must keep the rate-limit sentence`);
  }
  for (const part of PARTS) {
    if (!text.includes(part)) {
      throw new Error(`${where}: line must keep its part: missing "${part}"`);
    }
  }
}

// The gate only accepts 1-160 characters of non-blank UTF-8 text with no
// trailing newline, so refuse to write anything that would fail it instead
// of submitting an invalid entry. The line is plain ASCII, exactly 118
// characters, so its byte length equals its character length (118) —
// short text also wins the size tie-break. No trailing newline: the file
// must be exactly the 118-character line, nothing more.
function validateLine(line: string): void {
  if (line.length < GATE_MIN || line.length > GATE_MAX || !/\S/.test(line)) {
    throw new Error(`line is ${line.length} characters; the gate needs ${GATE_MIN}-${GATE_MAX}`);
  }
  if (line.includes("\n")) {
    throw new Error("line must not contain a newline");
  }
  if (line !== line.trim()) {
    throw new Error("line must not start or end with whitespace");
  }
  if (Buffer.byteLength(line, "utf8") !== line.length) {
    throw new Error("line must be plain ASCII so bytes equal characters");
  }
  if (!/[.!?]$/.test(line)) {
    throw new Error("line must end with sentence punctuation");
  }
  if (line.includes("  ")) {
    throw new Error("line must not contain double spaces");
  }
  checkJokeStructure(line, "validate");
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
    if (line.toLowerCase().includes(word)) {
      throw new Error(`line must not reuse saturated pattern: ${word}`);
    }
  }
}
validateLine(LINE);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const outPath = join(outDir, "entry.txt");
mkdirSync(outDir, { recursive: true });
writeFileSync(outPath, LINE, "utf8");

// Read-back verification: the written file must be byte-for-byte the LINE
// we validated above. A partial write, a stray newline, or an encoding
// surprise would silently ship a different entry, so fail loudly instead.
// This re-runs the whole gate on the file itself, not just on the string,
// and also checks the file's byte size on disk — a file that is longer
// than the line (extra bytes, BOM, newline) fails even if its text looks
// right when read back as a string.
function verifyReadBack(path: string): void {
  const bytes = readFileSync(path);
  const text = bytes.toString("utf8");
  // A UTF-8 BOM or a stray carriage return would pass a naive string
  // comparison in some readers yet change the byte count and the artifact,
  // so reject both explicitly instead of relying on the size check below.
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    throw new Error("read-back fail: file starts with a UTF-8 BOM");
  }
  if (text.includes("\r")) {
    throw new Error("read-back fail: file contains a carriage return");
  }
  if (bytes.length !== Buffer.byteLength(LINE, "utf8")) {
    throw new Error(`read-back size fail: file is ${bytes.length} bytes, LINE is ${Buffer.byteLength(LINE, "utf8")}`);
  }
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
  if (statSync(path).size !== LINE.length) {
    throw new Error(`read-back size fail: stat size ${statSync(path).size} != ${LINE.length}`);
  }
  checkJokeStructure(text, "read-back");
  validateLine(text);
}
verifyReadBack(outPath);
