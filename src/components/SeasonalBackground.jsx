import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { fitSnowpack, depositSnow, snowLands, visibleSnowSurface, drawSnowpack } from '../snowAccumulation.js';

// A single decorative canvas, with no external scripts or additional packages.
export default function SeasonalBackground({ theme, mode, footerRef }) {

  const canvasRef = useRef(null);
  const snowpackRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !['christmas', 'newyear'].includes(theme)) 
      return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (!ctx) 
      return;

    let width, height, snow = [], rockets = [], sparks = [], frame, last = 0, nextLaunch = 0, previousSurface = null;
    const random = (a, b) => a + Math.random() * (b - a);

    function resize() {
      width = window.innerWidth; height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      snow = Array.from({ length: Math.min(140, Math.max(28, Math.round(width / 11))) }, () => ({ x: random(0, width), y: random(0, height), size: random(.7, 2.4), speed: random(15, 55), phase: random(0, 6.28), opacity: random(.22, .62) }));
      rockets = []; sparks = [];
      previousSurface = null;
    }

    function draw(time) {
      const dt = last ? Math.min((time - last) / 1000, .04) : 0;

      last = time;
      
      ctx.clearRect(0, 0, width, height);
      const footer = footerRef?.current;
      const surface = footer?.parentElement
        ? visibleSnowSurface(footer.getBoundingClientRect(), footer.parentElement.getBoundingClientRect(), width, height)
        : null;
      if (surface) snowpackRef.current = fitSnowpack(snowpackRef.current, surface.width);
      // Don't let a moving footer sweep up flakes as the slides scroll.
      const canAccumulate = surface && previousSurface &&
        Math.abs(surface.top - previousSurface.top) < 1 &&
        Math.abs(surface.left - previousSurface.left) < 1 &&
        Math.abs(surface.width - previousSurface.width) < 1;
      previousSurface = surface;

      if (theme === 'newyear') {
        if (time >= nextLaunch) {
          rockets.push({ x: random(width * .15, width * .85), y: height + 5, target: random(height * .12, height * .48), hue: random(0, 360), speed: random(300, 480) });

          nextLaunch = time + random(1250, 2300);
        }

        rockets = rockets.filter(r => {
          const oldY = r.y; r.y -= r.speed * dt;

          ctx.strokeStyle = `hsla(${r.hue}, 95%, 80%, .65)`; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(r.x, oldY + 10); ctx.lineTo(r.x, r.y); ctx.stroke();

          if (r.y > r.target) 
            return true;

          for (let i = 0; i < 75; i++) {
            const angle = random(0, Math.PI * 2), speed = random(35, 155);
            sparks.push({ x: r.x, y: r.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: random(.8, 1.8), age: 0, hue: r.hue + random(-18, 18) });
          }
          return false;
        });

        sparks = sparks.filter(s => {
          s.age += dt;

          if (s.age >= s.life)
            return false;

          const x = s.x, y = s.y;

          s.vx *= Math.pow(.72, dt); s.vy += 55 * dt; s.x += s.vx * dt; s.y += s.vy * dt;

          ctx.strokeStyle = `hsla(${s.hue}, 95%, 72%, ${.75 * (1 - s.age / s.life)})`;
          ctx.lineWidth = 1.6; 
          ctx.beginPath(); 
          ctx.moveTo(x, y); 
          ctx.lineTo(s.x, s.y); 
          ctx.stroke();

          return true;
        });
      }

      for (const f of snow) {
        const previousY = f.y;
        f.y += f.speed * dt; 
        f.x += Math.sin(time / 1600 + f.phase) * 12 * dt;

        if (canAccumulate && snowLands(snowpackRef.current, surface, f, previousY)) {
          depositSnow(snowpackRef.current, f.x - surface.left, f.size);
          f.y = -4; f.x = random(0, width);
        }

        if (f.y > height + 4) { 
          f.y = -4; f.x = random(0, width); 
        }

        if (f.x > width + 4) 
          f.x = -4; 

        if (f.x < -4) 
          f.x = width + 4;

        ctx.fillStyle = mode === 'light' ? `rgba(75,65,95,${f.opacity})` : `rgba(255,255,255,${f.opacity})`; 
        ctx.beginPath(); 
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2); 
        ctx.fill();
      }
      if (surface) 
        drawSnowpack(ctx, snowpackRef.current, surface, mode === 'light');

      frame = requestAnimationFrame(draw);
    }

    resize(); 

    frame = requestAnimationFrame(draw);

    window.addEventListener('resize', resize);

    return () => { 
      cancelAnimationFrame(frame); 
      window.removeEventListener('resize', resize); 
    };

  }, [theme, reduced, mode, footerRef]);

  if (reduced) 
    return null;

  if (theme === 'easter') 
    return <div className="seasonal-easter" aria-hidden="true" />;

  return <canvas ref={canvasRef} className="seasonal-canvas" aria-hidden="true" />;
}
