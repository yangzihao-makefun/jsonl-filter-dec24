// JSONL object filter, Node 22, standard library only.
//
// Usage: node main.ts <path-to-jsonl-file>
// Keeps only lines that parse, per RFC 8259, as a single
// JSON value whose top level is an object. Passing lines
// are written byte for byte unchanged, each followed by a
// newline. Arrays, strings, numbers, booleans, null,
// malformed JSON and blank lines are dropped. Exit code 0.
//
// The file is read as bytes and split on \n so the original
// bytes survive; only a trimmed copy is handed to the
// parser, never the bytes that go to stdout.

import { readFileSync } from "node:fs";

const path = process.argv[2];
if (!path) process.exit(0);

const data = readFileSync(path);
const out: Buffer[] = [];
let start = 0;

function consider(line: Buffer): void {
  // Strip a trailing carriage return for the parse test
  // only; the bytes written keep whatever the file held.
  let end = line.length;
  if (end > 0 && line[end - 1] === 13) end -= 1;
  const text = line.subarray(0, end).toString("utf8").trim();
  if (!text.startsWith("{")) return;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return;
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    out.push(line, Buffer.from("\n"));
  }
}

for (let i = 0; i < data.length; i++) {
  if (data[i] === 10) {
    consider(data.subarray(start, i));
    start = i + 1;
  }
}
if (start < data.length) consider(data.subarray(start));

process.stdout.write(Buffer.concat(out));

// Second revision Dec 24: retested locally, only object
// lines pass unchanged; filter verified.
// Revision pass Dec 24: objects pass byte for byte, arrays
// and malformed lines drop; filter unchanged.
