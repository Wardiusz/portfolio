import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

export default function MatrixBackground({ color, mode }) {
  const canvasRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) 
      return;
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (!ctx) 
      return;

    const letters = 'ABCDEFGHIJKLMNOPQRSTUVXYZ'.repeat(6).split('');
    const fontSize = 10;
    let drops = [];

    function handleResize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;

      const columns = Math.floor(canvas.width / fontSize);
      drops = Array.from({ length: columns }, (_, i) => drops[i] ?? 1);
    }

    handleResize();
  
    window.addEventListener('resize', handleResize);

    const bg = getComputedStyle(document.documentElement).getPropertyValue('--portfolio-bg').trim();
    const interval = window.setInterval(() => {
      ctx.fillStyle = color && /^#[0-9a-f]{6}$/i.test(bg) ? `${bg}1a` : 'rgba(0, 0, 0, .1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = color || '#8670f5';
      ctx.font = `${fontSize}px monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = letters[Math.floor(Math.random() * letters.length)];

        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        drops[i]++;

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.95) {
          drops[i] = 0;
        }
      }
    }, 24);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', handleResize);
    };
  }, [reduced, color, mode]);

  if (reduced) 
    return null;

  return <canvas ref={canvasRef} className="matrix" aria-hidden="true" />;
}
