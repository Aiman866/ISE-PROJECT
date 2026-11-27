import { useEffect, useRef } from 'react';

// Interactive line field behind the hero (adapted from the team's 3D playbook, §4.10; plain 2D canvas,
// no library). A grid of short lines drifts at rest, turns away from the cursor and grows near it;
// pressing sends out a ripple ring. Runs only while visible; off for reduced motion.
const LERP_ANGLE = 0.18;
const LERP_LEN = 0.12;

export default function LineField() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = canvas.getContext('2d');
    const pointer = { x: -9999, y: -9999 };
    const rings = [];
    let points = [];
    let spacing = 46;
    let width = 0;
    let height = 0;
    let raf = 0;
    let running = false;

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spacing = width < 700 ? 32 : 46;
      points = [];
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) points.push({ x, y, a: 0, len: spacing * 0.3, alpha: 0.16, w: 0.8 });
      }
    };

    const draw = (t) => {
      ctx.clearRect(0, 0, width, height);
      for (const r of rings) r.r += 16;
      while (rings.length && rings[0].r > Math.max(width, height) * 1.2) rings.shift();

      for (const p of points) {
        let angle = Math.sin((p.x + p.y) * 0.004 + t * 0.0004) * 0.6;
        let len = spacing * 0.3;
        let alpha = 0.16;
        let w = 0.8;
        const dx = p.x - pointer.x;
        const dy = p.y - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d < 175) {
          const f = 1 - d / 175;
          angle = Math.atan2(dy, dx);
          len = spacing * (0.3 + f * 0.55);
          alpha = 0.1 + f * 0.7;
          w = 0.8 + f * 1.5;
        }
        for (const r of rings) {
          const band = Math.abs(Math.hypot(p.x - r.x, p.y - r.y) - r.r);
          if (band < 64) {
            const f = 1 - band / 64;
            angle = Math.atan2(p.y - r.y, p.x - r.x);
            len = Math.max(len, spacing * (0.3 + f * 0.5));
            alpha = Math.max(alpha, 0.15 + f * 0.6);
          }
        }
        p.a += (angle - p.a) * LERP_ANGLE;
        p.len += (len - p.len) * LERP_LEN;
        p.alpha += (alpha - p.alpha) * LERP_LEN;
        p.w += (w - p.w) * LERP_LEN;
        const hx = (Math.cos(p.a) * p.len) / 2;
        const hy = (Math.sin(p.a) * p.len) / 2;
        ctx.strokeStyle = `rgba(94, 234, 212, ${p.alpha.toFixed(3)})`;
        ctx.lineWidth = p.w;
        ctx.beginPath();
        ctx.moveTo(p.x - hx, p.y - hy);
        ctx.lineTo(p.x + hx, p.y + hy);
        ctx.stroke();
      }
      if (running) raf = requestAnimationFrame(draw);
    };

    const start = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const toLocal = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e) => {
      const p = toLocal(e);
      Object.assign(pointer, p.y >= 0 && p.y <= height ? p : { x: -9999, y: -9999 });
    };
    const onLeave = () => Object.assign(pointer, { x: -9999, y: -9999 });
    const onDown = (e) => rings.push({ ...toLocal(e), r: 0 });

    build();
    const host = canvas.parentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerleave', onLeave);
    host.addEventListener('pointerdown', onDown);
    window.addEventListener('resize', build);
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(canvas);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown);
      window.removeEventListener('resize', build);
    };
  }, []);

  return <canvas ref={canvasRef} className="lp-linefield" aria-hidden="true" />;
}
