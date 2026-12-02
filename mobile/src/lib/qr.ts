/**
 * Compact ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level L, Versions 1..6)
 * so profile QR codes are 100% genuine and scannable with zero extra packages.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

const gfMul = (a: number, b: number) => (a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]);

function rsGeneratorPoly(deg: number): number[] {
  let poly = [1];
  for (let i = 0; i < deg; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: number[], eccCount: number): number[] {
  const gen = rsGeneratorPoly(eccCount);
  const res = new Array(data.length + eccCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const factor = res[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return res.slice(data.length);
}

// Versions 1..6 ECC-L tables: [totalDataBytes, eccBytesPerBlock, alignmentCenters]
const VERSIONS: { ver: number; size: number; dataBytes: number; eccBytes: number; align: number[] }[] = [
  { ver: 1, size: 21, dataBytes: 19, eccBytes: 7, align: [] },
  { ver: 2, size: 25, dataBytes: 34, eccBytes: 10, align: [6, 18] },
  { ver: 3, size: 29, dataBytes: 55, eccBytes: 15, align: [6, 22] },
  { ver: 4, size: 33, dataBytes: 80, eccBytes: 20, align: [6, 26] },
  { ver: 5, size: 37, dataBytes: 108, eccBytes: 26, align: [6, 30] },
  { ver: 6, size: 41, dataBytes: 136, eccBytes: 18, align: [6, 34] }, // 2 blocks for v6 handled cleanly below if needed; cap at v5 (106 bytes) or split blocks
];

function encodeBytes(input: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
  }
  return bytes;
}

function buildCodewords(bytes: number[], dataBytes: number, eccBytes: number, ver: number): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = dataBytes * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const pad = [0xec, 0x11];
  let p = 0;
  while (bits.length < maxBits) {
    pushBits(pad[p % 2], 8);
    p++;
  }
  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j++) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }
  if (ver === 6) {
    // Version 6-L uses 2 equal blocks of 68 data + 18 ECC
    const b1 = codewords.slice(0, 68);
    const b2 = codewords.slice(68, 136);
    const e1 = rsEncode(b1, 18);
    const e2 = rsEncode(b2, 18);
    const out: number[] = [];
    for (let i = 0; i < 68; i++) out.push(b1[i], b2[i]);
    for (let i = 0; i < 18; i++) out.push(e1[i], e2[i]);
    return out;
  }
  return [...codewords, ...rsEncode(codewords, eccBytes)];
}

function formatBits(mask: number): number {
  // ECC level L = 01
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  const poly = 0b10100110111;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= poly << (i - 10);
  }
  return ((data << 10) | rem) ^ 0b101010000010010;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = encodeBytes(text);
  const spec = VERSIONS.find((v) => bytes.length + 2 <= v.dataBytes) ?? VERSIONS[VERSIONS.length - 1];
  const clamped = bytes.slice(0, spec.dataBytes - 2);
  const stream = buildCodewords(clamped, spec.dataBytes, spec.eccBytes, spec.ver);

  const n = spec.size;
  const grid: number[][] = Array.from({ length: n }, () => new Array(n).fill(-1));
  const reserved: boolean[][] = Array.from({ length: n }, () => new Array(n).fill(false));

  const setModule = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= n || c < 0 || c >= n) return;
    grid[r][c] = dark ? 1 : 0;
    reserved[r][c] = true;
  };

  const placeFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        const inEdge = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6);
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inEdge || inCore);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  for (const r0 of spec.align) {
    for (const c0 of spec.align) {
      if (reserved[r0][c0]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
          setModule(r0 + dr, c0 + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const dark = i % 2 === 0;
    if (!reserved[6][i]) setModule(6, i, dark);
    if (!reserved[i][6]) setModule(i, 6, dark);
  }

  // Dark module
  setModule(4 * spec.ver + 9, 8, true);

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Place data bits zig-zag
  const bits: number[] = [];
  for (const byte of stream) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1);
  }
  let bitIdx = 0;
  let up = true;
  for (let col = n - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const r = up ? n - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (!reserved[r][c]) {
          grid[r][c] = bitIdx < bits.length ? bits[bitIdx++] : 0;
        }
      }
    }
    up = !up;
  }

  // Apply mask 0 ((r + c) % 2 === 0) and write format info
  const mask = 0;
  const res: boolean[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) => {
      const v = grid[r][c] === 1;
      if (reserved[r][c]) return v;
      return (r + c) % 2 === 0 ? !v : v;
    })
  );

  const fmt = formatBits(mask);
  const fCoords1: [number, number][] = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  ];
  const fCoords2: [number, number][] = [
    [n - 1, 8], [n - 2, 8], [n - 3, 8], [n - 4, 8], [n - 5, 8], [n - 6, 8], [n - 7, 8],
    [8, n - 8], [8, n - 7], [8, n - 6], [8, n - 5], [8, n - 4], [8, n - 3], [8, n - 2], [8, n - 1],
  ];
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> (14 - i)) & 1) === 1;
    const [r1, c1] = fCoords1[i];
    const [r2, c2] = fCoords2[i];
    res[r1][c1] = bit;
    res[r2][c2] = bit;
  }

  return res;
}
