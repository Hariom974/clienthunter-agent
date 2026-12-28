import { useEffect, useRef } from 'react';

/**
 * Interactive 3D territory globe (pure canvas, zero dependencies).
 * Adapted from "Interactive Globe" by dev.yadhakim on 21st.dev
 * (https://21st.dev/@dev.yadhakim/components/interactive-globe) —
 * re-coloured to the ClientHunter design system, markers set to the
 * agent's scanned markets, drag-to-rotate, idle auto-rotate,
 * pauses off-screen and respects prefers-reduced-motion.
 */

export interface GlobeMarker { lat: number; lng: number; label: string; hot?: boolean; dx?: number; dy?: number }

const MARKERS: GlobeMarker[] = [
  { lat: 18.52, lng: 73.86, label: 'Pune', hot: true, dx: -34, dy: 4 },
  { lat: 26.91, lng: 75.79, label: 'Jaipur', hot: true, dx: 9, dy: -6 },
  { lat: 12.97, lng: 77.59, label: 'Bengaluru', hot: true, dx: 9, dy: 12 },
  { lat: 28.61, lng: 77.21, label: 'Delhi' },
  { lat: 19.08, lng: 72.88, label: 'Mumbai' },
  { lat: 13.08, lng: 80.27, label: 'Chennai' },
  { lat: 22.57, lng: 88.36, label: 'Kolkata' },
  { lat: 17.39, lng: 78.49, label: 'Hyderabad' },
  { lat: 23.03, lng: 72.58, label: 'Ahmedabad' },
  { lat: 51.51, lng: -0.13, label: 'London' },
  { lat: 25.2, lng: 55.27, label: 'Dubai' },
  { lat: 1.35, lng: 103.82, label: 'Singapore' },
];
const ARCS: [number, number][] = [[0, 1], [1, 2], [0, 2], [3, 0], [4, 0], [2, 11], [3, 9], [4, 10]];

function latLng(lat: number, lng: number, r: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;
  return [-r * Math.sin(phi) * Math.cos(theta), -r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta)];
}
const rotX = (x: number, y: number, z: number, a: number): [number, number, number] =>
  [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const rotY = (x: number, y: number, z: number, a: number): [number, number, number] =>
  [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];

export default function Globe({ scanning = false }: { scanning?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ ry: -1.52, rx: 0.02, drag: false, lx: 0, ly: 0, visible: true, t: 0 });
  const scanRef = useRef(scanning);
  scanRef.current = scanning;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Fibonacci sphere dots
    const dots: [number, number, number][] = [];
    const N = 1100, golden = (1 + Math.sqrt(5)) / 2;
    for (let i = 0; i < N; i++) {
      const theta = (2 * Math.PI * i) / golden;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / N);
      dots.push([Math.cos(theta) * Math.sin(phi), Math.cos(phi), Math.sin(theta) * Math.sin(phi)]);
    }

    const io = new IntersectionObserver(([e]) => { state.current.visible = e.isIntersecting; }, { threshold: 0.05 });
    io.observe(canvas);

    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const s = state.current;
      if (!s.visible) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42, fov = 620;
      if (!s.drag && !reduced) s.ry += scanRef.current ? 0.006 : 0.0016;
      s.t += 0.016;

      const proj = (x: number, y: number, z: number): [number, number] => {
        const k = fov / (fov + z);
        return [x * k + cx, y * k + cy];
      };
      const place = (lat: number, lng: number, r: number) => {
        let [x, y, z] = latLng(lat, lng, r);
        [x, y, z] = rotX(x, y, z, s.rx);
        [x, y, z] = rotY(x, y, z, s.ry);
        return { x, y, z, p: proj(x, y, z) };
      };

      // sphere body + rim
      const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, '#fdfcf9');
      body.addColorStop(0.75, '#f1eee5');
      body.addColorStop(1, '#e4dfd0');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = body; ctx.fill();
      ctx.strokeStyle = 'rgba(22,24,29,0.14)'; ctx.lineWidth = 1; ctx.stroke();

      // graticule
      ctx.strokeStyle = 'rgba(20,97,74,0.10)';
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        for (let lng = -180; lng <= 180; lng += 4) {
          const q = place(lat, lng, R);
          if (q.z > 0) { ctx.moveTo(q.p[0], q.p[1]); continue; }
          ctx.lineTo(q.p[0], q.p[1]);
        }
        ctx.stroke();
      }

      // dots
      for (const [dx, dy, dz] of dots) {
        let [x, y, z] = [dx * R, dy * R, dz * R];
        [x, y, z] = rotX(x, y, z, s.rx);
        [x, y, z] = rotY(x, y, z, s.ry);
        if (z > 0) continue;
        const [sx, sy] = proj(x, y, z);
        const depth = 1 - (z + R) / (2 * R);
        ctx.beginPath();
        ctx.arc(sx, sy, 0.7 + depth * 0.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(20,97,74,${(0.12 + depth * 0.5).toFixed(2)})`;
        ctx.fill();
      }

      // arcs with travelling pulse
      for (const [ai, bi] of ARCS) {
        const a = MARKERS[ai], b = MARKERS[bi];
        const A = place(a.lat, a.lng, R), B = place(b.lat, b.lng, R);
        if (A.z > R * 0.25 && B.z > R * 0.25) continue;
        const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2;
        const len = Math.hypot(mx, my, mz) || 1;
        const lift = R * 1.22;
        const C = proj((mx / len) * lift, (my / len) * lift, (mz / len) * lift);
        ctx.beginPath();
        ctx.moveTo(A.p[0], A.p[1]);
        ctx.quadraticCurveTo(C[0], C[1], B.p[0], B.p[1]);
        ctx.strokeStyle = 'rgba(194,65,12,0.38)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        const t = (Math.sin(s.t * 1.4 + ai) + 1) / 2;
        const px = (1 - t) ** 2 * A.p[0] + 2 * (1 - t) * t * C[0] + t ** 2 * B.p[0];
        const py = (1 - t) ** 2 * A.p[1] + 2 * (1 - t) * t * C[1] + t ** 2 * B.p[1];
        ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#c2410c'; ctx.fill();
      }

      // markers + labels
      ctx.font = '600 10px Inter, system-ui, sans-serif';
      for (const m of MARKERS) {
        const q = place(m.lat, m.lng, R);
        if (q.z > 0) continue;
        const pulse = 3 + Math.sin(s.t * 2.4 + m.lat) * 1.1;
        ctx.beginPath(); ctx.arc(q.p[0], q.p[1], pulse + 3.5, 0, Math.PI * 2);
        ctx.fillStyle = m.hot ? 'rgba(194,65,12,0.16)' : 'rgba(20,97,74,0.14)';
        ctx.fill();
        ctx.beginPath(); ctx.arc(q.p[0], q.p[1], m.hot ? 3 : 2.2, 0, Math.PI * 2);
        ctx.fillStyle = m.hot ? '#c2410c' : '#14614a';
        ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
        if (m.hot) {
          ctx.fillStyle = '#16181d';
          ctx.fillText(m.label, q.p[0] + (m.dx ?? 8), q.p[1] + (m.dy ?? 3));
        }
      }
    };
    draw();

    const down = (e: PointerEvent) => {
      state.current.drag = true; state.current.lx = e.clientX; state.current.ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      const s = state.current;
      if (!s.drag) return;
      s.ry += (e.clientX - s.lx) * 0.006;
      s.rx = Math.max(-0.9, Math.min(0.9, s.rx + (e.clientY - s.ly) * 0.004));
      s.lx = e.clientX; s.ly = e.clientY;
    };
    const up = () => { state.current.drag = false; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(raf); io.disconnect();
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="globe-canvas"
      role="img"
      aria-label="Interactive 3D globe showing scanned markets: Pune, Jaipur and Bengaluru"
    />
  );
}
