// 2D drawings for the hero's exploded layers, the project screens and the
// keycap legends. Pure canvas, no three.js: the 3D scenes turn them into
// textures (three/textures.ts), and the static version shows them directly.
import { C, FONT } from "../three/palette";

type Ctx = CanvasRenderingContext2D;

function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}
const fillRR = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string) => {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
};
const strokeRR = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, color: string, lw = 2) => {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
};
const text = (
  ctx: Ctx,
  str: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight = 500,
  stretch = 100,
  align: CanvasTextAlign = "left"
) => {
  // `font-stretch` in the canvas font shorthand only accepts keywords, so the
  // width axis is mapped to the nearest keyword.
  const kw: CanvasFontStretch =
    stretch >= 125
      ? "ultra-expanded"
      : stretch >= 112
        ? "expanded"
        : stretch <= 75
          ? "condensed"
          : stretch <= 87
            ? "semi-condensed"
            : "normal";
  ctx.font = `${weight} ${size}px ${FONT}`;
  try {
    ctx.fontStretch = kw;
  } catch {
    /* older browsers ignore the width axis */
  }
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
  try {
    ctx.fontStretch = "normal";
  } catch {
    /* noop */
  }
};
const bar = (ctx: Ctx, x: number, y: number, w: number, h: number, color: string) => fillRR(ctx, x, y, w, h, h / 2, color);

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas is not available");
  return [c, ctx];
}


/* ------------------------------------------------------------------ */
/* Hero layers                                                         */
/* ------------------------------------------------------------------ */

// Each layer is drawn on a transparent canvas so the layers below show
// through, the way they would in a design tool's exploded view.
const LAYER_W = 1024;
const LAYER_H = 640;

function layerFrame(ctx: Ctx, label: string, tint: string) {
  ctx.clearRect(0, 0, LAYER_W, LAYER_H);
  strokeRR(ctx, 6, 6, LAYER_W - 12, LAYER_H - 12, 28, tint, 4);
  // Name tab on the layer's top edge, like a frame label in a design tool.
  ctx.font = `700 30px ${FONT}`;
  const tw = ctx.measureText(label).width;
  fillRR(ctx, 28, 24, tw + 40, 48, 24, tint);
  text(ctx, label, 48, 58, 30, tint === C.yellow ? C.ink : C.paperHi, 700);
}

const drawers: Record<string, (ctx: Ctx) => void> = {
  data(ctx) {
    layerFrame(ctx, "Data", C.ink);
    ctx.fillStyle = "rgba(21,18,58,0.10)";
    rr(ctx, 6, 6, LAYER_W - 12, LAYER_H - 12, 28);
    ctx.fill();
    // A table of records with an index column highlighted.
    const x0 = 70;
    const y0 = 130;
    const cols = [150, 260, 220, 200];
    for (let r = 0; r < 7; r++) {
      let x = x0;
      const y = y0 + r * 62;
      cols.forEach((cw, ci) => {
        const isIndex = ci === 0;
        const color = r === 0 ? C.ink : isIndex ? C.cobalt : "rgba(21,18,58,0.35)";
        bar(ctx, x, y + 18, cw * (r === 0 ? 0.55 : 0.4 + ((r * 7 + ci * 3) % 5) * 0.11), 16, color);
        x += cw + 20;
      });
      if (r > 0) {
        ctx.fillStyle = "rgba(21,18,58,0.18)";
        ctx.fillRect(x0, y + 56, 880, 2);
      }
    }
    text(ctx, "p95 −25%", LAYER_W - 70, LAYER_H - 50, 34, C.cobalt, 800, 125, "right");
  },
  logic(ctx) {
    layerFrame(ctx, "Logic", C.cobalt);
    ctx.fillStyle = "rgba(43,58,245,0.10)";
    rr(ctx, 6, 6, LAYER_W - 12, LAYER_H - 12, 28);
    ctx.fill();
    // Request flow: client → auth → role check → API
    const nodes = [
      { x: 90, y: 260, w: 180, label: "Request" },
      { x: 330, y: 160, w: 170, label: "JWT" },
      { x: 330, y: 360, w: 170, label: "Refresh" },
      { x: 560, y: 260, w: 170, label: "Role" },
      { x: 790, y: 260, w: 150, label: "API" },
    ];
    ctx.strokeStyle = C.cobalt;
    ctx.lineWidth = 5;
    type Node = { x: number; y: number; w: number; label: string };
    const link = (a: Node, b: Node) => {
      ctx.beginPath();
      ctx.moveTo(a.x + a.w, a.y + 40);
      const mx = (a.x + a.w + b.x) / 2;
      ctx.bezierCurveTo(mx, a.y + 40, mx, b.y + 40, b.x, b.y + 40);
      ctx.stroke();
    };
    link(nodes[0], nodes[1]);
    link(nodes[0], nodes[2]);
    link(nodes[1], nodes[3]);
    link(nodes[2], nodes[3]);
    link(nodes[3], nodes[4]);
    nodes.forEach((n, i) => {
      fillRR(ctx, n.x, n.y, n.w, 80, 20, i === 3 ? C.cobalt : C.paperHi);
      strokeRR(ctx, n.x, n.y, n.w, 80, 20, C.cobalt, 4);
      text(ctx, n.label, n.x + n.w / 2, n.y + 52, 30, i === 3 ? C.paperHi : C.ink, 700, 100, "center");
    });
  },
  layout(ctx) {
    layerFrame(ctx, "Layout", C.inkSoft);
    ctx.setLineDash([14, 10]);
    const s = (x: number, y: number, w: number, h: number) => strokeRR(ctx, x, y, w, h, 14, C.inkSoft, 3);
    s(60, 100, 904, 70); // nav
    s(60, 200, 560, 230); // hero
    s(650, 200, 314, 230); // aside
    s(60, 460, 280, 130);
    s(372, 460, 280, 130);
    s(684, 460, 280, 130);
    ctx.setLineDash([]);
    // grid columns
    ctx.fillStyle = "rgba(74,70,114,0.08)";
    for (let i = 0; i < 12; i++) ctx.fillRect(60 + i * 77, 100, 60, 490);
  },
  style(ctx) {
    layerFrame(ctx, "Style", C.yellow);
    // Colour swatches, a type sample and a couple of buttons.
    [C.ink, C.cobalt, C.yellow, C.paperHi].forEach((c, i) => {
      fillRR(ctx, 70 + i * 104, 110, 88, 88, 44, c);
      if (c === C.paperHi) strokeRR(ctx, 70 + i * 104, 110, 88, 88, 44, C.mist, 3);
    });
    text(ctx, "Aa", 520, 205, 120, C.ink, 800, 125);
    text(ctx, "Archivo 125 / 800", 700, 190, 26, C.inkSoft, 600);
    fillRR(ctx, 70, 270, 300, 86, 43, C.cobalt);
    text(ctx, "Save changes", 220, 324, 32, C.paperHi, 700, 100, "center");
    strokeRR(ctx, 396, 270, 260, 86, 43, C.ink, 4);
    text(ctx, "Cancel", 526, 324, 32, C.ink, 700, 100, "center");
    // A card
    fillRR(ctx, 70, 390, 586, 190, 24, C.paperHi);
    strokeRR(ctx, 70, 390, 586, 190, 24, C.mist, 3);
    bar(ctx, 100, 425, 300, 22, C.ink);
    bar(ctx, 100, 470, 480, 14, "rgba(21,18,58,0.35)");
    bar(ctx, 100, 500, 420, 14, "rgba(21,18,58,0.35)");
    fillRR(ctx, 100, 532, 110, 30, 15, C.yellow);
    // toggle
    fillRR(ctx, 700, 280, 140, 70, 35, C.cobalt);
    fillRR(ctx, 776, 288, 56, 54, 27, C.paperHi);
    fillRR(ctx, 700, 390, 260, 190, 24, C.ink);
    text(ctx, "4.5:1", 830, 510, 64, C.yellow, 800, 125, "center");
  },
  motion(ctx) {
    layerFrame(ctx, "Motion", C.cobalt);
    // Easing curve with keyframes, and a cursor.
    ctx.strokeStyle = "rgba(21,18,58,0.2)";
    ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(80, 140 + i * 100);
      ctx.lineTo(940, 140 + i * 100);
      ctx.stroke();
    }
    ctx.strokeStyle = C.cobalt;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(80, 540);
    ctx.bezierCurveTo(420, 540, 420, 140, 940, 140);
    ctx.stroke();
    [
      [80, 540],
      [940, 140],
    ].forEach(([x, y]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = C.yellow;
      ctx.fillRect(-18, -18, 36, 36);
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 4;
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();
    });
    // cursor arrow
    ctx.save();
    ctx.translate(560, 300);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 74);
    ctx.lineTo(20, 56);
    ctx.lineTo(34, 86);
    ctx.lineTo(46, 80);
    ctx.lineTo(32, 52);
    ctx.lineTo(58, 52);
    ctx.closePath();
    ctx.fillStyle = C.ink;
    ctx.fill();
    ctx.strokeStyle = C.paperHi;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
    text(ctx, "cubic-bezier(.6, 0, .2, 1)", 940, 600, 28, C.inkSoft, 600, 100, "right");
  },
};

/** Layer keys the hero can draw; content.layers must use these. */
export const LAYER_KEYS = Object.keys(drawers);

export function drawLayer(key: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(LAYER_W, LAYER_H);
  (drawers[key] ?? drawers.data)(ctx);
  return c;
}
export const LAYER_ASPECT = LAYER_W / LAYER_H;

/* ------------------------------------------------------------------ */
/* Finished screen (shown on the laptop once the layers collapse)       */
/* ------------------------------------------------------------------ */

export function drawScreen(): HTMLCanvasElement {
  const W = 1024;
  const H = 640;
  const [c, ctx] = makeCanvas(W, H);
  ctx.fillStyle = C.paperHi;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, 80);
  bar(ctx, 40, 32, 140, 18, C.ink);
  [600, 700, 800].forEach((x) => bar(ctx, x, 34, 70, 14, C.inkSoft));
  fillRR(ctx, 880, 22, 110, 38, 19, C.cobalt);
  text(ctx, "Nirbyoleek", 40, 225, 84, C.ink, 800, 100);
  text(ctx, "Das", 40, 315, 84, C.cobalt, 800, 100);
  bar(ctx, 40, 380, 420, 16, "rgba(21,18,58,0.4)");
  bar(ctx, 40, 410, 360, 16, "rgba(21,18,58,0.4)");
  fillRR(ctx, 40, 460, 220, 64, 32, C.cobalt);
  strokeRR(ctx, 280, 460, 200, 64, 32, C.ink, 4);
  fillRR(ctx, 600, 140, 380, 400, 28, C.ink);
  fillRR(ctx, 640, 180, 300, 200, 18, C.cobalt);
  fillRR(ctx, 640, 400, 140, 100, 18, C.yellow);
  fillRR(ctx, 800, 400, 140, 100, 18, C.paperHi);
  return c;
}

/* ------------------------------------------------------------------ */
/* Project screens                                                     */
/* ------------------------------------------------------------------ */

const PW = 1024;
const PH = 720;

function browserChrome(ctx: Ctx, title: string) {
  fillRR(ctx, 0, 0, PW, PH, 34, C.paperHi);
  ctx.save();
  rr(ctx, 0, 0, PW, PH, 34);
  ctx.clip();
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, PW, 64);
  [C.red, C.yellow, C.green].forEach((col, i) => fillRR(ctx, 30 + i * 30, 24, 16, 16, 8, col));
  fillRR(ctx, 150, 16, 520, 32, 16, C.paperHi);
  text(ctx, title, 172, 40, 18, C.inkSoft, 500);
  ctx.restore();
}

const projectMocks: Record<string, (ctx: Ctx) => void> = {
  expensly(ctx) {
    browserChrome(ctx, "expensly / home");
    // Safe-to-spend gauge
    fillRR(ctx, 40, 96, 440, 380, 26, C.ink);
    text(ctx, "Safe to spend today", 76, 146, 22, C.mist, 600);
    ctx.lineCap = "round";
    ctx.lineWidth = 26;
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.arc(260, 330, 130, Math.PI, 2 * Math.PI);
    ctx.stroke();
    ctx.strokeStyle = C.yellow;
    ctx.beginPath();
    ctx.arc(260, 330, 130, Math.PI, Math.PI * 1.62);
    ctx.stroke();
    text(ctx, "₹1,240", 260, 318, 64, C.paperHi, 800, 112, "center");
    text(ctx, "per day · 19 days left", 260, 360, 20, C.mist, 600, 100, "center");
    fillRR(ctx, 76, 404, 368, 44, 22, "rgba(255,255,255,0.08)");
    text(ctx, "3 bills due this month", 260, 433, 19, C.paperHi, 600, 100, "center");
    // Budgets with a pace marker
    text(ctx, "Budgets", 520, 140, 26, C.ink, 800, 112);
    [
      ["Food & dining", 0.82, C.red],
      ["Travel", 0.46, C.cobalt],
      ["Shopping", 0.64, C.cobalt],
      ["Bills", 0.38, C.green],
    ].forEach(([label, v, col], i) => {
      const y = 176 + i * 74;
      text(ctx, label as string, 520, y, 20, C.ink, 600);
      fillRR(ctx, 520, y + 14, 440, 18, 9, C.paper);
      fillRR(ctx, 520, y + 14, 440 * (v as number), 18, 9, col as string);
      fillRR(ctx, 520 + 440 * 0.6 - 2, y + 8, 4, 30, 2, C.ink);
    });
    // Recent activity
    fillRR(ctx, 40, 500, 944, 180, 22, C.paper);
    [
      ["Swiggy", "Food", "−₹340"],
      ["Rapido", "Travel", "−₹86"],
      ["Salary", "Income", "+₹82,000"],
    ].forEach(([m, c, a2], i) => {
      const y = 548 + i * 50;
      fillRR(ctx, 64, y - 26, 36, 36, 10, i === 2 ? C.green : C.cobalt);
      text(ctx, m, 120, y, 22, C.ink, 700);
      text(ctx, c, 300, y, 20, C.inkSoft, 500);
      text(ctx, a2, 960, y, 22, i === 2 ? C.green : C.ink, 700, 100, "right");
    });
  },
  book(ctx) {
    browserChrome(ctx, "matching-engine / book");
    // Ladder
    fillRR(ctx, 40, 96, 520, 584, 20, C.paper);
    text(ctx, "Price", 70, 136, 20, C.inkSoft, 700);
    text(ctx, "Qty", 520, 136, 20, C.inkSoft, 700, 100, "right");
    const asks = [
      [102.5, 120],
      [102.0, 300],
      [101.5, 150],
    ];
    const bids = [
      [101.0, 50],
      [100.5, 250],
      [100.0, 400],
      [99.5, 100],
    ];
    const maxQ = 400;
    asks.forEach(([p, q], i) => {
      const y = 160 + i * 58;
      ctx.fillStyle = "rgba(240,82,77,0.16)";
      ctx.fillRect(540 - (q / maxQ) * 460, y, (q / maxQ) * 460, 44);
      text(ctx, p.toFixed(2), 70, y + 31, 26, C.red, 700);
      text(ctx, String(q), 520, y + 31, 26, C.ink, 600, 100, "right");
    });
    fillRR(ctx, 60, 342, 480, 40, 10, C.ink);
    text(ctx, "spread 0.50", 300, 369, 20, C.yellow, 700, 100, "center");
    bids.forEach(([p, q], i) => {
      const y = 396 + i * 58;
      ctx.fillStyle = "rgba(31,157,98,0.18)";
      ctx.fillRect(540 - (q / maxQ) * 460, y, (q / maxQ) * 460, 44);
      text(ctx, p.toFixed(2), 70, y + 31, 26, C.green, 700);
      text(ctx, String(q), 520, y + 31, 26, C.ink, 600, 100, "right");
    });
    // Engine internals
    fillRR(ctx, 584, 96, 400, 200, 20, C.ink);
    text(ctx, "p99", 614, 146, 22, C.mist, 600);
    text(ctx, "352 µs", 614, 210, 64, C.yellow, 800, 112);
    text(ctx, "20,000 orders/s", 614, 260, 24, C.paperHi, 600);
    // Tape
    fillRR(ctx, 584, 316, 400, 364, 20, C.paperHi);
    strokeRR(ctx, 584, 316, 400, 364, 20, C.mist, 2);
    text(ctx, "Tape", 612, 356, 22, C.inkSoft, 700);
    [
      ["101.00", "200", C.green],
      ["101.50", "150", C.green],
      ["101.00", "75", C.red],
      ["100.50", "40", C.red],
      ["101.00", "120", C.green],
    ].forEach(([p, q, col], i) => {
      const y = 396 + i * 54;
      fillRR(ctx, 608, y, 352, 42, 10, i === 0 ? C.paper : C.paperHi);
      text(ctx, p, 628, y + 29, 22, col, 700);
      text(ctx, "x " + q, 940, y + 29, 22, C.ink, 600, 100, "right");
    });
  },
};

/** Screen drawings a project can use as its `mock`. */
export const PROJECT_MOCKS = Object.keys(projectMocks);

export function drawProject(mock: string): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(PW, PH);
  (projectMocks[mock] ?? projectMocks.book)(ctx);
  return c;
}
export const PROJECT_ASPECT = PW / PH;

/* ------------------------------------------------------------------ */
/* Keycap legends                                                      */
/* ------------------------------------------------------------------ */

export function drawKeyLegend(label: string, w: number, color: string): HTMLCanvasElement {
  const H = 160;
  const W = Math.round(H * w);
  const [c, ctx] = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);
  let size = 50;
  ctx.font = `700 ${size}px ${FONT}`;
  while (ctx.measureText(label).width > W - 36 && size > 20) {
    size -= 2;
    ctx.font = `700 ${size}px ${FONT}`;
  }
  text(ctx, label, 20, 30 + size, size, color, 700);
  return c;
}
