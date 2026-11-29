import { useEffect, useRef } from 'react';

/**
 * Glowing particle network, the reference's hero motif. Nodes drift and link when close; a few glow.
 * Drawn on a canvas that follows its container; static under reduced motion.
 */
export function ParticleNetwork({ color = '#6d4aff', glow = '#6d4aff', nodes = 46, className = '' }: { color?: string; glow?: string; nodes?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    const host = canvas?.parentElement;
    if (!canvas || !ctx || !host) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let w = 1;
    let h = 1;
    let dpr = 1;
    let raf = 0;
    let visible = true;
    const pts = Array.from({ length: nodes }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00012,
      vy: (Math.random() - 0.5) * 0.00012,
      r: i % 9 === 0 ? 2.2 : 1 + Math.random() * 0.8,
      glow: i % 9 === 0,
    }));

    const resize = () => {
      const rect = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      draw(false);
    };

    const draw = (animate: boolean) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const reach = Math.max(90, Math.min(w, h) * 0.42);
      if (animate) {
        for (const p of pts) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > 1) p.vx *= -1;
          if (p.y < 0 || p.y > 1) p.vy *= -1;
        }
      }
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const a = pts[i];
          const b = pts[j];
          const dx = (a.x - b.x) * w;
          const dy = (a.y - b.y) * h;
          const d = Math.hypot(dx, dy);
          if (d > reach) continue;
          ctx.globalAlpha = (1 - d / reach) * 0.32;
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x * w, a.y * h);
          ctx.lineTo(b.x * w, b.y * h);
          ctx.stroke();
        }
      }
      for (const p of pts) {
        ctx.globalAlpha = p.glow ? 0.95 : 0.55;
        if (p.glow) {
          const g = ctx.createRadialGradient(p.x * w, p.y * h, 0, p.x * w, p.y * h, 14);
          g.addColorStop(0, glow);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = 0.5;
          ctx.fillStyle = g;
          ctx.fillRect(p.x * w - 14, p.y * h - 14, 28, 28);
        }
        ctx.globalAlpha = p.glow ? 0.95 : 0.55;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const loop = () => {
      raf = 0;
      if (!visible) return;
      draw(true);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(host);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(loop);
    });
    io.observe(host);
    resize();
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [color, glow, nodes]);

  return <canvas ref={ref} aria-hidden="true" className={className} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />;
}
