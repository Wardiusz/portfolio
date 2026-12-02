import React, { useEffect, useRef, useState } from 'react';
import { createGame, tick, turn, toggleGame, WIDTH, HEIGHT } from '../snake.js';

const BEST_KEY='wardiusz:snake:best';
const keyDirections={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'};
function readBest(){try {const n=Number(localStorage.getItem(BEST_KEY));return Number.isFinite(n)&&n>=0?n:0;}catch{return 0;}}

export default function SnakeGame({onExit}) {
  const [game,setGame]=useState(createGame);
  const [best,setBest]=useState(readBest);
  const panel=useRef(null);
  const scoreRef=useRef(0);
  const pause=()=>setGame(g => g.status==='running' ? {...g,status:'paused'} : g);

  useEffect(()=>{ panel.current?.focus({preventScroll:true}); }, []);
  useEffect(()=>{
    if (game.status!=='running')
      return;

    const timer=setInterval(()=>{const random=Math.random();setGame(g=>tick(g,random));},Math.max(85,180-Math.floor(game.score/10)*5));

    return ()=>clearInterval(timer);
  },[game.status, game.score]);

  useEffect(()=>{
    scoreRef.current=game.score;
    if (game.score>best) { 
      setBest(game.score);
      try {
        localStorage.setItem(BEST_KEY,String(game.score));
      } catch {}
    }
  },[game.score,best]);

  useEffect(()=>{
    const visibility=()=>{
      if (document.hidden)pause();
    };

    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('blur',pause);

    const observer=typeof IntersectionObserver==='undefined'? null:new IntersectionObserver(entries=>{ if (entries.some(e=>!e.isIntersecting)) pause();},{ threshold:0 });
    if (panel.current)
      observer?.observe(panel.current);

    return ()=>{ document.removeEventListener('visibilitychange',visibility); window.removeEventListener('blur',pause);observer?.disconnect(); };
  },[]);

  function toggle() { 
    const random=Math.random();
    setGame(g=>toggleGame(g,random));
  }
  
  function steer(direction){ setGame(g => turn(g,direction)); }
  function onKey(e) {
    if (e.altKey||e.ctrlKey||e.metaKey||e.nativeEvent.isComposing) 
      return;

    const key=e.key.length === 1 ? e.key.toLowerCase() : e.key;

    if (Object.hasOwn(keyDirections,key)) { 
      e.preventDefault();e.stopPropagation();steer(keyDirections[key]);
    } else if(key==='Escape') {
      e.preventDefault();
      e.stopPropagation();
      onExit(scoreRef.current);
    } else if ((key === ' '||key === 'Enter') && e.target === panel.current) { 
      e.preventDefault();
      e.stopPropagation();

      if (!e.repeat)
        toggle();
    }
  }

  const status={ 
    ready:'READY — press Start', 
    running:'RUNNING — collect the bits', 
    paused:'PAUSED — press Resume', 
    lost:'SEGMENTATION FAULT: snake crashed', 
    won:'BUFFER FULL — you win!'
  } [game.status];

  const cells=Array.from({length:HEIGHT},(_,y)=>Array.from({length:WIDTH},(_,x)=>{
    const index = game.snake.findIndex(p => p[0]===x && p[1] === y);
    const food = game.food?.[0] === x && game.food?.[1] === y;
    
    return <span key={x} className={index === 0 ? 'snake-head' : index > 0 ? 'snake-body' : food ? 'snake-food' : 'snake-empty' } > { index === 0 ? '@' : index > 0 ? '#' : food ? '*' : '.' }</span>;
  }));

  return <div ref={panel} tabIndex={0} role="group" aria-label="Snake terminal game" className="snake-game" onKeyDown={onKey} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))pause();}}>
    <div className="snake-command">visitor@wardiusz:~$ <span>./snake --ascii</span></div>
    <div className="snake-meta"><span>[ SNAKE ]</span><span>SCORE: {String(game.score).padStart(3,'0')}</span><span>BEST: {String(best).padStart(3,'0')}</span></div>
    <div className="snake-board" aria-label="ASCII game board" aria-hidden="true">{cells.map((row,y)=><div className="snake-row" key={y}>{row}</div>)}</div>
    <div className={`snake-status ${game.status==='lost'?'snake-error':''}`} role="status">{status}</div>
    <div className="snake-actions"><button type="button" onClick={toggle}>{({ready:'Start',running:'Pause',paused:'Resume',lost:'Restart',won:'Restart'})[game.status]}</button><button type="button" onClick={()=>onExit(game.score)}>Exit [Esc]</button><span>WASD / ↑↓←→ · Space</span></div>
    <div className="snake-dpad" aria-label="Directional controls">{[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([d,label])=><button type="button" key={d} aria-label={`Move ${d}`} onClick={()=>steer(d)} disabled={game.status!=='running'}>{label}</button>)}</div>
  </div>;
}
