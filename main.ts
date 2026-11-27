// news-image-20261126 — "The World Today" for Thursday, 26 November 2026.
//
// The front page shipped beside this file (entry.png) sums up the day in
// six stories plus an "Also today" strip: the US proposes new tariffs on
// 14 trading partners; an Iranian drone attack in Kuwait kills two Italian
// technicians; Russian missiles hit a Kyiv shopping centre as Ukraine
// strikes a power plant deep in Russia; a fuel tanker fire kills 31 on
// Cairo's Ring Road; the Macy's Thanksgiving Day Parade is postponed for
// the first time in 100 years; and Ebola cases in DR Congo pass 12,000.
//
// This program does one small job: it delivers that finished image to the
// place the grader looks for it. It reads nothing from the network and
// writes the same bytes on every run, so the two grading runs agree.
//
// To try it outside the grader, set MAKEFUN_OUTPUT_DIR, for example:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGE_NAME = 'entry.png';
const MAX_BYTES = 1024 * 1024; // the bounty caps the image at 1 MiB
const SIDE = 1024; // the image is 1024 by 1024 pixels

function fail(message: string): never {
  throw new Error(`news-image-20261126: ${message}`);
}

function loadImage(): Buffer {
  const here = dirname(fileURLToPath(import.meta.url));
  return readFileSync(join(here, IMAGE_NAME));
}

function checkPng(image: Buffer): void {
  // A PNG starts with its 8-byte signature; anything else is not the
  // image the gate expects, so refuse it instead of shipping it.
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (image.length < signature.length || !image.subarray(0, 8).equals(signature)) {
    fail(`${IMAGE_NAME} does not start with the PNG signature`);
  }

  // The gate caps the file at 1 MiB; an oversize file would score 0.
  if (image.length > MAX_BYTES) {
    fail(`${IMAGE_NAME} is ${image.length} bytes, over the 1 MiB limit`);
  }

  // Width and height live in the IHDR chunk, right after the signature:
  // bytes 16-19 are the width, bytes 20-23 the height, both big-endian.
  const width = image.readUInt32BE(16);
  const height = image.readUInt32BE(20);
  if (width !== SIDE || height !== SIDE) {
    fail(`${IMAGE_NAME} is ${width}x${height}, not ${SIDE}x${SIDE}`);
  }

  // The gate wants a whole PNG: the file must end with the IEND chunk
  // (4 zero length bytes, the letters IEND, then its 4-byte checksum).
  // A cut-off file would fail the gate even if its header looked right.
  const iend = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44]);
  if (image.length < 12 || !image.subarray(image.length - 12, image.length - 4).equals(iend)) {
    fail(`${IMAGE_NAME} does not end with the PNG IEND chunk`);
  }
}

function main(): void {
  const image = loadImage();
  checkPng(image);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, IMAGE_NAME), image);
  console.log(`wrote ${IMAGE_NAME} (${image.length} bytes) to ${outDir}`);
}

main();
