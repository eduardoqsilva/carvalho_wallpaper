// The hero tree's props: surface roots gripping the knoll (the trunk's girth flare does the rest).
// (A rope swing on an overhanging limb was tried and removed by the user, 2026-12-07.)
import {HTree} from './trees';

type C2 = CanvasRenderingContext2D;
const TB = {x: 337, y: 1066};
// brown bark (matches the hero's 'brown' ramp): lit, light, mid, shade, deep
const BK = ['#b89e84', '#9c826a', '#6e5a4c', '#4a3636', '#2e2228'];

export function attachHero(T: HTree, snowy = false) {
  T.extra = (g: C2, x: number) => {
    const m = T.m, X = (u: number) => x + (u - TB.x) * m, Y = (v: number) => T.base + (v - TB.y) * m;
    // roots gripping the knoll: flared, lit on the sun (left) side
    const roots: [number, number, number, number][] = [[-1, 150, 1074, 26], [-1, 104, 1082, 22], [1, 92, 1082, 22], [1, 128, 1074, 18]];
    for (const [sd, reach, vy, w] of roots) {
      const sx0 = TB.x + sd * 40, ex = TB.x + sd * reach, cx = TB.x + sd * reach * 0.62, cy = 1068;
      const N = 14, up: [number, number][] = [], dn: [number, number][] = [];
      for (let k = 0; k <= N; k++) {
        const s = k / N, a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
        const px = a * sx0 + b * cx + c * ex, py = a * 1050 + b * cy + c * vy, ww = w * Math.pow(1 - s, 1.2) + 1.5;
        up.push([X(px), Y(py - ww * 0.55)]); dn.push([X(px), Y(py + ww * 0.45)]);
      }
      g.fillStyle = BK[3]; g.beginPath(); up.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); [...dn].reverse().forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fill();
      g.strokeStyle = BK[4]; g.lineWidth = Math.max(1, 2.4 * m); g.beginPath(); dn.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke();
      g.strokeStyle = sd < 0 ? BK[1] : BK[2]; g.lineWidth = Math.max(1, 4 * m); g.lineCap = 'round';
      g.beginPath(); up.forEach(([a, b], i) => i ? g.lineTo(a, b + 1.2 * m) : g.moveTo(a, b + 1.2 * m)); g.stroke();
      if (snowy) {
        g.strokeStyle = 'rgba(168,194,220,0.85)'; g.lineWidth = Math.max(1.5, 5.2 * m); g.lineCap = 'round';
        g.beginPath(); up.forEach(([a, b], i) => i ? g.lineTo(a, b - 0.6 * m) : g.moveTo(a, b - 0.6 * m)); g.stroke();
        g.strokeStyle = 'rgba(244,249,255,0.95)'; g.lineWidth = Math.max(1.2, 3.6 * m);
        g.beginPath(); up.forEach(([a, b], i) => i ? g.lineTo(a, b - 1.6 * m) : g.moveTo(a, b - 1.6 * m)); g.stroke();
      }
    }
    if (snowy) {
      const sg = g.createRadialGradient(X(TB.x + 4), Y(TB.y + 4), 0, X(TB.x + 4), Y(TB.y + 4), 105 * m);
      sg.addColorStop(0, 'rgba(244,249,255,0.55)'); sg.addColorStop(0.65, 'rgba(220,234,246,0.28)'); sg.addColorStop(1, 'rgba(220,234,246,0)');
      g.save(); g.translate(X(TB.x + 4), Y(TB.y + 4)); g.scale(1.4, 0.26); g.fillStyle = sg; g.fillRect(-105 * m, -105 * m, 210 * m, 210 * m); g.restore();
    }
  };
}
