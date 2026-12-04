import React from "react";
import { useEffect, useState, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Keyboard, Github, Linkedin, Mail, Terminal,
  Server, Code2, Menu, X, Braces, Workflow, MessageCircle
} from "lucide-react";

import { seasonalTheme } from "./seasonal.js";
import SeasonalBackground from "./components/SeasonalBackground.jsx";
import MatrixBackground from "./components/MatrixBackground.jsx";
import { getProjectPage } from "./projectPagination.js";
import SnakeGame from "./components/SnakeGame.jsx";
import { parseThemeCommand, normalizeCssColor, readTheme, storeTheme, applyTheme, resolveMode, THEME_HELP } from "./portfolioTheme.js";

const EMAIL = "luqasward@protonmail.com";
const LINKS = { github: "https://github.com/Wardiusz", linkedin: "https://www.linkedin.com/in/luqasward", discord: "https://discord.com/users/307942044855304193" };
const SECTIONS = ["home", "terminal", "about", "stack", "projects", "contact"];
const PAGES = [{ id: "tulip", label: "/tulip", href: "/tulip/" }];
const stack = [
  { group: "LANGUAGES", items: ["Java", "SQL", "C/C++", "C#", "Python", "JavaScript", "TypeScript"] },
  { group: "BACKEND", items: ["Spring Boot", "Spring Security", "Hibernate", "JPA", "REST API", ".NET"] },
  { group: "DATABASES", items: ["PostgreSQL", "MongoDB", "MySQL", "SQLite"] },
  { group: "TOOLING", items: ["Gradle", "Docker", "Kubernetes", "Git", "Linux"] },
  { group: "FRONTEND", items: ["React", "Angular", "HTML", "CSS"] }
];
const projects = [
  {name:"Job Application Tracker",type:"JAVA / SPRING BOOT",status:"PERSONAL PROJECT",description:"Full-stack application for tracking job applications. Stateless JWT authentication, OTP email verification, PostgreSQL, Flyway migrations and JPA/Hibernate.",tags:["Java","Spring Boot","Spring Security","JWT","PostgreSQL","Flyway"],icon:Workflow,github:"https://github.com/Wardiusz/JobApplicationTracker"},
  {name:"Pandus",type:"JAVA / DISCORD",status:"PERSONAL PROJECT",description:"Discord bot built with Java and JDA for server management, custom commands and music.",tags:["Java","JDA","Discord"],icon:Braces,github:"https://github.com/Wardiusz/Pandus"},
  {name:"Discord Quest Completer",type:"C++ / QT",status:"PERSONAL PROJECT",description:"Desktop GUI application for managing Discord game quests without installing the games.",tags:["C++","Qt"],icon:Code2,github:"https://github.com/Wardiusz/DCQuestCompleter"},
  {name:"Battleships",type:"JAVA / SPRING",status:"PERSONAL PROJECT",description:"A classic Battleships game with player-versus-player and player-versus-bot modes.",tags:["Java","Spring"],icon:Server,github:"https://github.com/Wardiusz/Battleships"}
];
const ASCII = String.raw`    /\_/\
   ( o.o )   W A R D I U S Z
    > ^ <    backend / java / poland
   /     \   system ready`;
const CONTACTS = [
  { name: "LinkedIn", detail: "Professional network", url: LINKS.linkedin, icon: Linkedin },
  { name: "GitHub", detail: "Repositories & code", url: LINKS.github, icon: Github },
  { name: "Mail", detail: EMAIL, url: `mailto:${EMAIL}`, icon: Mail },
  { name: "Discord", detail: "Send a message", url: LINKS.discord, icon: MessageCircle },
];

function Reveal({ children, className = "", delay = 0, as = "div" }) {
  const reduce = useReducedMotion();
  const Element = motion[as];
  return <Element className={className}
    initial={reduce ? false : { opacity: 0, y: 24 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.16 }}
    transition={{ duration: reduce ? 0 : 0.65, delay: reduce ? 0 : delay, ease: [0.22, 1, 0.36, 1] }}>
    {children}
  </Element>;
}

function TerminalWindow({ theme, onThemeChange, resolvedMode }) {
  const reduce = useReducedMotion();
  const [history, setHistory] = useState([{type:"ascii",text:ASCII},{type:"system",text:'Interactive shell — type help to get started.'}]);
  const [value,setValue] = useState("");
  const [past,setPast] = useState([]);
  const [position,setPosition] = useState(0);
  const [draft,setDraft] = useState("");
  const [pending,setPending] = useState([]);
  const [playingSnake,setPlayingSnake]=useState(false);
  const restoreInput=useRef(false);
  const outputRef = useRef(null);
  const inputRef = useRef(null);
  const commandNames = ["help","whoami","about","stack","projects","education","contact","github","linkedin","discord","neofetch","banner","ls","pwd","cd","clear","snake","color"];
  
  useEffect(() => {
    if (!pending.length)
      return;

    if (reduce) { 
      setHistory(h =>[...h,...pending]);
      setPending([]);
      return;
    }

    const timer=setTimeout(() => {
      setHistory(h => [...h,pending[0]]);
      setPending(q => q.slice(1));
    }, 65);

    return ()=>clearTimeout(timer);

  },[pending,reduce]);

  useEffect(()=>{
    const el = outputRef.current;
    if(el)
      el.scrollTop = el.scrollHeight;
    }, [history]);

  useEffect(()=>{
    if (!playingSnake && restoreInput.current) { 
      restoreInput.current = false;
      inputRef.current?.focus({preventScroll:true});
    }}, [playingSnake]);

  function exitSnake(score){
    restoreInput.current=true;

    setPlayingSnake(false);
    setHistory(h => [...h,{type:"system",text:`[ GAME ] Snake exited — score: ${score}. Back to shell.`}]);
  }
  function runCommand(raw){
    const command = raw.trim(); 

    if(!command)
      return;

    const [name,...args]=command.toLowerCase().split(/\s+/);
    setPast(p => [...p,command]);setPosition(past.length+1);setValue("");setDraft("");

    if(name === "clear"){
      setPending([]);
      setHistory([]);
      return;
    }

    if(name === "snake") {
      setHistory(h => [...h,...pending,{type:"input",text:`visitor@wardiusz:~$ ${command}`}]);
      setPending([]);setPlayingSnake(true);return;
    }
    const responses={
      help:["Available commands:","whoami / about — profile", "stack / projects — skills and repositories", "education / contact — details", "github / linkedin / discord — open links", "neofetch / banner — ASCII art", "ls / pwd / cd <section> — navigation", "snake — play ASCII Snake", "color --help — customize appearance", "clear — reset screen", "↑ ↓ history · Tab autocomplete · Ctrl+L clear"],
      whoami:["Łukasz Wardecki (Luke) — Wardiusz", "Fullstack developer based in Poland.", "Java · C++ · Spring Boot · APIs · databases", "I use Arch, btw."],
      about:["Passionate programmer who wants to build useful, secure and enjoyable software.", "Interested in music, games, cars and technology."],
      stack:stack.map(g=>`${g.group}: ${g.items.join(", ")}`),
      projects:projects.map(p=>`${p.name} — ${p.tags.join(", ")}`),
      education:["Polish-Japanese Academy of Information Technology — Computer Science, engineering studies", "Lodz University of Technology — master's studies (in progress)"],
      contact:[`Email: ${EMAIL}`,`LinkedIn: ${LINKS.linkedin}`,`GitHub: ${LINKS.github}`,`Discord: ${LINKS.discord}`],
      neofetch:[ASCII,"Developer OS: Arch Linux (btw)","Role: Backend Developer", "Stack: Java / Spring / PostgreSQL"],
      banner:[ASCII],ls:[SECTIONS.join("  ")],pwd:["/home/visitor/portfolio"],
      github:["Opening GitHub..."],linkedin:["Opening LinkedIn..."],discord:["Opening Discord..."]
    };
    let lines = Object.hasOwn(responses,name) ? responses[name] : [`command not found: ${name}. Type help.`];

    if(name === "color") {
      try {
        const result = parseThemeCommand(command, theme, normalizeCssColor);
        if (result.action === "help") 
          lines=THEME_HELP;
        else if (result.action==="show") 
          lines = [`Color: ${theme.color || "default purple"}`, `Mode: ${theme.mode} (${resolvedMode})`];
        else {
          const saved=onThemeChange(result.theme);
          lines = [`[ OK ] Color: ${result.theme.color || "default purple"}`, `Mode: ${result.theme.mode}`, ...(saved ? [] : ["Settings applied for this session; local storage unavailable."])];
        }
      } catch(error) {lines=[`[ ERROR ] ${error.message}`];}
    }
    if (name === "cd") {
      const target = (args[0]||"home").replace(/^\//,"");

      if (SECTIONS.includes(target)) {
        lines = [`Navigating to /${target}`];
        document.getElementById(target)?.scrollIntoView({ behavior:reduce ? "auto" : "smooth", block:"start"}); 
      } else 
        lines=[`cd: no such section: ${target}`];
    }

    setHistory(h => [...h,...pending,{type:"input", text:`visitor@wardiusz:~$ ${command}`}]);
    setPending(lines.map(text => ({type:text===ASCII?"ascii":"output",text})));

    if (Object.hasOwn(LINKS,name))
      window.open(LINKS[name],"_blank","noopener,noreferrer");
  }
  function onKey(e){
    if (e.nativeEvent.isComposing)
      return;
    if (e.key==="ArrowUp"||e.key==="ArrowDown") {
      e.preventDefault();
      if (!past.length)
        return;
      if (position === past.length&&e.key === "ArrowUp")
        setDraft(value);
      const next = Math.max(0,Math.min(past.length,position + (e.key==="ArrowUp"?-1:1)));
      setPosition(next);
      setValue(next === past.length ? draft : past[next]);
    }

    if (e.key === "Tab" && value.trim()) {
      const hits = commandNames.filter(c => c.startsWith(value.toLowerCase()));
      if (hits.length === 1) {
        e.preventDefault();
        setValue(hits[0]);
      }
    }

    if (e.ctrlKey&&e.key.toLowerCase() === "l") {
      e.preventDefault();
      setPending([]);
      setHistory([]);
      setValue("");
    }
  }
  return <div className="terminal-window">
    <div className="terminal-top"><div className="traffic"><i/><i/><i/></div><span><Terminal size={12}/> visitor@wardiusz: ~/portfolio</span><span className="terminal-live"><b/> {playingSnake?"GAME":"INTERACTIVE"}</span></div>
    <div className="terminal-body">
      <div className="terminal-surface">
      <div className="terminal-shell" aria-hidden={playingSnake || undefined} inert={playingSnake ? "" : undefined}>
      <div className="terminal-path">guest session <span>— your commands run locally</span></div>
      <div ref={outputRef} className="terminal-output terminal-history" role="log" aria-label="Terminal output">{history.map((line,i)=><div key={i} className={`log ${line.type}`}>{line.text}</div>)}{pending.length>0&&<div className="log system" aria-hidden="true">▌</div>}</div>
      <form className="terminal-command" onSubmit={e=>{e.preventDefault();runCommand(value);}}><label htmlFor="terminal-input">visitor@wardiusz:~$</label><input ref={inputRef} id="terminal-input" value={value} onChange={e=>setValue(e.target.value)} onKeyDown={onKey} placeholder="try whoami" autoComplete="off" spellCheck={false} aria-label="Enter terminal command"/><button type="submit" aria-label="Run command"><ArrowUpRight size={15}/></button></form>
      <div className="terminal-hints"><span>TRY:</span>{["whoami","help","neofetch","snake"].map(cmd=><button type="button" key={cmd} onClick={()=>{runCommand(cmd);inputRef.current?.focus();}}>{cmd}</button>)}</div>
      </div>
      {playingSnake && <SnakeGame onExit={exitSnake}/>}
      </div>
    </div>
  </div>;
}

function SectionNavigator(){
  const [active,setActive]=useState("home");
  const reduce=useReducedMotion();
  useEffect(() => {
    const deck = document.getElementById("slide-deck");

    if (!deck)
      return;

    function update(){
      const top = deck.getBoundingClientRect().top;
      const closest = SECTIONS.reduce((best,id) => {
        const distance = Math.abs(document.getElementById(id).getBoundingClientRect().top-top);

        return distance<best.distance ? {id,distance} : best;
      }, {id:"home",distance:Infinity});

      setActive(closest.id);
    }
    function key(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.("input,textarea,button,a,[contenteditable=true]"))
        return;

      if (!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","PageUp","PageDown","Home","End"].includes(e.key))
        return;

      const current=SECTIONS.findIndex(id => id === active);
      const step=["ArrowLeft","ArrowUp","PageUp"].includes(e.key)?-1:1;
      const index = e.key === "Home" ? 0 : e.key === "End" ? SECTIONS.length-1:Math.max(0,Math.min(SECTIONS.length-1,current+step));
      e.preventDefault();document.getElementById(SECTIONS[index])?.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"});
    }

    deck.addEventListener("scroll",update,{passive:true});
    window.addEventListener("keydown",key);
    window.addEventListener("resize",update);update();

    return()=>{
      deck.removeEventListener("scroll",update);
      window.removeEventListener("keydown",key);
      window.removeEventListener("resize",update);
    };
  }, [active,reduce]);
  return <nav className="section-navigator" aria-label="Slide navigation">{SECTIONS.map(id=><a key={id} href={`#${id}`} aria-label={id === "stack" ? "Technologies" : id} aria-current={active===id?"location":undefined}><i/><span>{id === "stack" ? "Technologies" : id.charAt(0).toUpperCase()+id.slice(1)}</span></a>)}</nav>;
}

function TypingLine({ phrases }) {
  const reduce = useReducedMotion();
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [text, setText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduce) 
      return;

    const phrase = phrases[phraseIndex];
    const delay = !deleting && text === phrase ? 5000 : deleting ? 130 : 150;
    const timeout = window.setTimeout(() => {
      if (!deleting && text === phrase) 
        setDeleting(true);
      else if (deleting && text === "") { 
        setDeleting(false); 
        setPhraseIndex((i) => (i + 1) % phrases.length);
      } else setText(phrase.slice(0, text.length + (deleting ? -1 : 1)));
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [text, deleting, phraseIndex, reduce, phrases]);
  return <span className="typing-line" aria-label={reduce ? phrases[0] : phrases[phraseIndex]}>{reduce ? phrases[0] : text}<i aria-hidden="true"/></span>;
}

function ShellPrompt({ command, className = "" }) {
  return <div className={`shell-prompt ${className}`}><span className="contact-prompt">root@wardiusz:~$</span>{" "}<span className="contact-command">{command}</span></div>;
}

function SlideIndex({ section, className = "" }) {
  const number = SECTIONS.indexOf(section);
  const total = SECTIONS.length - 1;

  if (number < 1) 
    return null;

  return <span className={`section-index ${className}`} aria-label={`Slide ${number} of ${total}`}>
    {String(number).padStart(2, "0")} <span>/ {String(total).padStart(2, "0")}</span>
  </span>;
}

function SectionHead({ command, title, section, reveal = false }) {
  const Head = reveal ? Reveal : "div";

  return <Head className="section-head">
    <div><ShellPrompt command={command}/><h2>{title}</h2></div>
    <SlideIndex section={section}/>
  </Head>;
}

function ProjectCarousel({ items }) {
  const reduce = useReducedMotion();
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 900px)").matches);
  const [firstIndex, setFirstIndex] = useState(0);
  const [direction, setDirection] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 900px)");
    const sync = () => { setCompact(media.matches); setDirection(0); };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const size = compact ? 2 : 4;
  const { page, pageCount, start, end } = getProjectPage(items.length, size, firstIndex);
  const visible = items.slice(start, end);

  function go(step) {
    const next = Math.max(0, Math.min(pageCount - 1, page + step));

    if (next === page) 
      return;

    setDirection(step);
    setFirstIndex(next * size);
  }

  function onKeyDown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) 
      return;

    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      e.stopPropagation();
      go(e.key === "ArrowLeft" ? -1 : 1);
    }
  }

  return <div className="project-carousel" role="region" aria-roledescription="carousel" aria-label="Projects" onKeyDown={onKeyDown}>
    <Reveal className="project-carousel-controls" delay={0.10}>
      <span className="project-page-info" role="status" aria-live="polite" aria-atomic="true">
        <span className="project-page-number">{String(page + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}</span>
        <span>{items.length ? `SHOWING ${start + 1}–${end} OF ${items.length}` : "NO PROJECTS"}</span>
      </span>
      <div className="project-carousel-buttons">
        <button type="button" className="project-arrow" aria-label="Previous projects" aria-controls="project-cards" disabled={page === 0} onClick={() => go(-1)}><ChevronLeft size={21} aria-hidden="true"/></button>
        <button type="button" className="project-arrow" aria-label="Next projects" aria-controls="project-cards" disabled={page + 1 >= pageCount} onClick={() => go(1)}><ChevronRight size={21} aria-hidden="true"/></button>
      </div>
    </Reveal>
    <div className="project-carousel-viewport" id="project-cards">
      <motion.div key={`${size}-${page}`} className="project-list project-page"
        initial={reduce || direction === 0 ? false : { opacity: 0.25, x: direction * 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: reduce ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}>
        {visible.map((project, i) => {
          const Icon = project.icon;
          return <Reveal as="article" className="project-card" key={project.name} delay={0.07 * i}>
            <div className="project-icon"><Icon size={22}/></div>
            <div className="project-main"><div className="project-meta"><span>{project.type}</span><span className="project-status"><i/>{project.status}</span></div><h3>{project.name}</h3><p>{project.description}</p><div className="tag-list">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div>
            <a className="project-link" href={project.github} target="_blank" rel="noreferrer" aria-label={`View ${project.name} on GitHub`}><ArrowUpRight/></a>
          </Reveal>;
        })}
        {!items.length && <p className="project-empty">No projects to display yet.</p>}
      </motion.div>
    </div>
  </div>;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    try {return readTheme(window.localStorage);} catch {return readTheme(null);}
  });
  const [prefersLight, setPrefersLight] = useState(() => window.matchMedia("(prefers-color-scheme: light)").matches);
  const resolvedMode=resolveMode(theme.mode,prefersLight);

  React.useLayoutEffect(() => {applyTheme(theme,prefersLight);}, [theme,prefersLight]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const sync = () => setPrefersLight(media.matches);

    media.addEventListener("change",sync);sync();

    return ()=>media.removeEventListener("change",sync);
  }, []);

  function changeTheme(next) {
    setTheme(next);
    try {
      return storeTheme(next,window.localStorage);
    } catch { return false; }
  }

  const [season] = useState(() => seasonalTheme());
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const email = EMAIL;
  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(email); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    catch { window.location.href = `mailto:${email}`; }
  };
  const closeMenu = () => setMenuOpen(false);

  return <div className="site-shell">
    {season.theme === "default" ? <MatrixBackground color={theme.color || (resolvedMode === "light" ? "#8670f5" : null)} mode={resolvedMode} /> : <SeasonalBackground theme={season.theme} mode={resolvedMode} />}
    <SectionNavigator />
    <header className="nav">
      <a className="brand" href="#home" onClick={closeMenu}><span className="brand-mark">W.</span><span>wardiusz<span className="dim">.dev</span></span></a>
      <button className="mobile-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle pages menu" aria-expanded={menuOpen} aria-controls="page-navigation">{menuOpen ? <X/> : <Menu/>}</button>
      <nav id="page-navigation" aria-label="Pages" className={menuOpen ? "nav-links open" : "nav-links"}>
        {PAGES.map(({id, label, href}) => <a key={id} href={href} onClick={closeMenu}>{label}</a>)}
      </nav>
    </header>

    <main className="slide-deck" id="slide-deck" aria-label="Portfolio slides">
      <section className="welcome-screen" id="home" aria-label="Welcome">
        <h1 className="welcome-heading"><TypingLine phrases={season.words}/></h1>
        <a className="welcome-next" href="#terminal" aria-label="Go to the interactive terminal"><Keyboard size={24} aria-hidden="true"/><span>Use keyboard / scroll</span><ArrowDown size={16} aria-hidden="true"/></a>
      </section>
      <section className="hero section-wrap" id="terminal">
        <div className="hero-copy">
          <div className="availability"><span className="pulse"/> AVAILABLE FOR OPPORTUNITIES <span className="availability-line"/></div>
          <ShellPrompt className="hero-kicker" command="./init.sh"/>
          <h1>Engineering<br/><em>solutions</em> beyond the interface<span className="green-dot">.</span></h1>
          <p className="hero-description">Backend-focused. Full-stack minded. Designing and building reliable applications from the ground up.</p>
          <div className="hero-actions">
            <a className="button-primary" href="#projects">Explore projects <ArrowUpRight size={16}/></a>
            <a className="button-quiet" href="#about">Who am I? <ArrowDown size={15}/></a>
          </div>
          <div className="hero-meta"><span>INTRODUCTION</span><span>SCROLL TO EXPLORE <span className="scroll-line"/></span></div>
        </div>
        <div className="hero-visual">
          <div className="visual-label"><span>FIG. 001</span><div className="terminal-label-end"><span>LOCAL ENVIRONMENT</span><SlideIndex section="terminal" className="terminal-slide-index"/></div></div>
          <TerminalWindow theme={theme} onThemeChange={changeTheme} resolvedMode={resolvedMode}/>
          <div className="orbit orbit-one"/><div className="orbit orbit-two"/>
          <div className="visual-caption">A glimpse into my world — where requests become results.</div>
        </div>
        <div className="hero-bottom"><span>SCROLL DOWN</span><div className="scroll-track"><i/></div><span>↑ ↓ NAVIGATE SLIDES</span></div>
      </section>

      <section className="about section-wrap section-block" id="about">
        <SectionHead command="whoami" title={<>Behind the <em>requests.</em></>} section="about"/>
        <div className="about-grid">
          <Reveal><div className="about-lead"><span className="code-label">about.md</span><pre className="ascii-about" aria-hidden="true">{ASCII}</pre><p>I’m Łukasz — an fullstack developer with a focus on building things that are <strong>structured, maintainable and useful.</strong></p></div></Reveal>
          <Reveal delay={0.12}><div className="about-detail"><p>My main ecosystem is Java with Spring Boot and C++. I enjoy understanding what happens behind an API endpoint: how data moves, how services communicate and how to keep an application predictable as it grows.</p><p>Computer Science engineering graduate with cybersecurity specialization from <a href="https://pja.edu.pl/en/">PJAIT</a> and currently pursuing a master’s degree at <a href="https://p.lodz.pl/en">TUL</a>. I use Arch, btw.</p><div className="about-facts"><div><span>FOCUS</span><b>Fullstack developer</b></div><div><span>BASED IN</span><b>Poland, EU</b></div><div><span>EDUCATION</span><b>Computer Science</b></div></div></div></Reveal>
        </div>
      </section>

      <section className="stack section-wrap section-block" id="stack">
        <SectionHead command="cat ./stack.txt" title={<>My technical <em>stack.</em></>} section="stack"/>
        <div className="stack-intro"><p>Every tool has its place. These are the technologies I use, study and build with.</p><span className="mono-note">DEPENDENCIES // CURRENTLY LOADED</span></div>
        <div className="stack-grid">{stack.map((group, i) =>
          <Reveal key={group.group} delay={i * 0.07}><div className="stack-card"><div className="stack-card-top"><span>{group.group}</span><span className="stack-count">0{i + 1}</span></div><div className="stack-items">{group.items.map(item => <span key={item} className="stack-chip"><i/>{item}</span>)}</div></div></Reveal>
        )}</div>
      </section>

      <section className="projects section-wrap section-block" id="projects">
        <SectionHead command="./selected-work-showoff.sh" title={<>Things I’ve <em>built.</em></>} section="projects" reveal/>
        <Reveal className="projects-intro" delay={0.07}><p>Small systems, practical experiments and ideas turned into code.</p><span className="mono-note">{projects.length} REPOSITORIES FOUND</span></Reveal>
        <ProjectCarousel items={projects}/>
        <a className="all-projects" href="https://github.com/Wardiusz" target="_blank" rel="noreferrer"><Github size={16}/> MORE ON GITHUB <ArrowUpRight size={14}/></a>
      </section>

      <section className="contact section-wrap section-block" id="contact">
        <div className="contact-content">
          <SectionHead command="./connect.sh" title={<>Have a problem worth <em>solving?</em></>} section="contact" reveal/>
          <Reveal as="p" className="contact-description" delay={0.07}>I'm always open to interesting projects, conversations and opportunities to grow as an engineer.</Reveal>
          <div className="contact-links">{CONTACTS.map(({name, detail, url, icon: Icon}, i) => <Reveal key={name} className="contact-reveal" delay={0.14 + i * 0.07}><a className="contact-link" href={url} target={name === "Mail" ? undefined : "_blank"} rel={name === "Mail" ? undefined : "noopener noreferrer"}>
            <Icon size={22} aria-hidden="true"/><span><strong>{name}</strong><small>{detail}</small></span><ArrowUpRight size={16} aria-hidden="true"/>
          </a></Reveal>)}</div>
          <Reveal className="contact-actions" delay={0.42}><button className="copy-button" onClick={copyEmail}>{copied ? "COPIED TO CLIPBOARD" : "COPY EMAIL ADDRESS"} <span>{copied ? "✓" : "↗"}</span></button></Reveal>
          <div className="contact-bottom"><span>EXIT STATUS: 0</span><span>THANKS FOR STOPPING BY <span className="green-dot">✳</span></span></div>
        </div>
        <footer className="footer slide-footer"><a className="brand" href="#home"><span className="brand-mark">W.</span><span>wardiusz<span className="dim">.dev</span></span></a><span>DESIGNED & BUILT WITH INTENTION · 2026</span><div className="socials">{CONTACTS.map(({name,url,icon:Icon})=><a key={name} href={url} aria-label={name} target={name === "Mail" ? undefined : "_blank"} rel="noopener noreferrer"><Icon/></a>)}</div></footer>
      </section>
    </main>


  </div>;
}
