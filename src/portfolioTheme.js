// Shared portfolio and TULIP theme and storage.
export const THEME_KEY = 'wardiusz:portfolio-theme:v1';
export const DEFAULT_THEME = Object.freeze({color: null, mode: 'dark'});
export const THEME_HELP = [
  'portfolio-color --change <HEX | RGB | CSS name> [--mode dark|light|auto]',
  'portfolio-color --mode dark|light|auto',
  'portfolio-color --reset | --help',
  'portfolio-color — show current settings',
];
const MODES = ['dark', 'light', 'auto'];
const HEX = /^#[0-9a-f]{6}$/i;

export function parseThemeCommand(raw, current, normalizeColor) {
  const args = raw.trim().replace(/^portfolio-color\b/i, '').trim();
  if (!args) return {theme: current, action: 'show'};
  if (args === '--help') return {theme: current, action: 'help'};
  if (args === '--reset') return {theme: {...DEFAULT_THEME}, action: 'apply'};
  const tokens = args.match(/"[^"\n]*"|'[^'\n]*'|[^\s"']+/g) || [];
  if (tokens.join(' ').replace(/\s+/g,' ') !== args.replace(/\s+/g,' ')) throw Error('Invalid quoting. Type portfolio-color --help.');
  const next = {...current};
  const seen = new Set();
  for (let i = 0; i < tokens.length;) {
    const flag = tokens[i++];
    if (!['--change','--mode'].includes(flag) || seen.has(flag)) throw Error(`Invalid or duplicate option: ${flag}`);
    seen.add(flag);
    const parts = [];
    while (i < tokens.length && !tokens[i].startsWith('--')) parts.push(tokens[i++]);
    const value = parts.join(' ').trim().replace(/^("|')(.*)\1$/, '$2').trim();
    if (!value) throw Error(`Missing value for ${flag}`);
    if (flag === '--mode') {
      const mode = value.toLowerCase();
      if (!MODES.includes(mode)) throw Error('Mode must be dark, light or auto.');
      next.mode = mode;
    } else {
      const color = normalizeColor(value);
      if (!color || !HEX.test(color)) throw Error('Invalid color. Use an opaque HEX, RGB or CSS color name.');
      next.color = color.toLowerCase();
    }
  }
  return {theme: next, action: 'apply'};
}

// Browser parses standard color syntax; computed pixels reject alpha/transparency.
export function normalizeCssColor(value) {
  if (!/^(?:#[\da-f]{3,8}|rgba?\([\d.,%+\-\s/]+\)|[a-z]+)$/i.test(value)) return null;
  if (/^(inherit|initial|unset|revert|currentcolor|transparent)$/i.test(value) || !CSS.supports('color', value)) return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', {willReadFrequently: true});
  if (!ctx) return null;
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r,g,b,a] = ctx.getImageData(0,0,1,1).data;
  return a === 255 ? hex([r,g,b]) : null;
}
const hex = rgb => '#' + rgb.map(c => Math.round(c).toString(16).padStart(2,'0')).join('');
const rgb = color => color.slice(1).match(/../g).map(c=>parseInt(c,16));
const mix = (a,b,t) => hex(rgb(a).map((c,i)=>c+(rgb(b)[i]-c)*t));
export function luminance(color) {
  return rgb(color).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0);
}
export function contrast(a,b) {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function readable(color, surfaces, light) {
  const target=light?'#000000':'#ffffff';
  for(let i=0;i<=100;i++) {
    const candidate=mix(color,target,i/100);
    if(surfaces.every(surface=>contrast(candidate,surface)>=4.5)) return candidate;
  }
  return target;
}
export function resolveMode(mode, prefersLight) {return mode==='auto'?(prefersLight?'light':'dark'):mode;}
export function makePalette(theme, mode) {
  if (!theme.color && mode === 'dark') return null; // Exact original portfolio colors.
  const light=mode==='light', color=theme.color || '#8670f5';
  const bg=mix(light?'#ffffff':'#09090e',color,light?.035:.055);
  const panel=mix(light?'#ffffff':'#111118',color,light?.065:.095);
  const panel2=mix(light?'#ffffff':'#181820',color,light?.11:.14);
  const accent=readable(color,[bg,panel,panel2],light);
  const onAccent=contrast(accent,'#000000')>=contrast(accent,'#ffffff')?'#000000':'#ffffff';
  return {bg,panel,panel2,accent,onAccent,raw:color,
    text:light?'#1e2130':'#f0edf5',muted:readable(light?'#53596b':'#a7a4b4',[bg,panel,panel2],light),
    matrix:color,success:light?'#21643c':'#91d9a6',error:light?'#a21b3c':'#f299ad',food:light?'#805000':'#e6be77'};
}
export function readTheme(storage) {
  try {const saved=JSON.parse(storage.getItem(THEME_KEY));if(saved&&MODES.includes(saved.mode)&&(saved.color===null||HEX.test(saved.color)))return {color:saved.color,mode:saved.mode};}catch{}
  return {...DEFAULT_THEME};
}
export function storeTheme(theme,storage) {
  try {storage.setItem(THEME_KEY,JSON.stringify(theme));return true;}catch{return false;}
}
export function applyTheme(theme, prefersLight, root=document.documentElement) {
  const mode=resolveMode(theme.mode,prefersLight), palette=makePalette(theme,mode);
  root.dataset.portfolioMode=mode;
  root.style.colorScheme=mode;
  for(const name of ['bg','panel','panel2','accent','onAccent','raw','text','muted','matrix','success','error','food']) {
    const variable='--portfolio-'+name.replace(/[A-Z]/g,c=>'-'+c.toLowerCase());
    if(palette)root.style.setProperty(variable,palette[name]);else root.style.removeProperty(variable);
  }
  root.toggleAttribute('data-portfolio-themed',!!palette);
  return palette;
}

// Separate Vite pages share localStorage on the same origin.
export function watchTheme(browser, root) {
  const media = browser.matchMedia('(prefers-color-scheme: light)');
  const sync = () => {
    let theme;
    try { theme = readTheme(browser.localStorage); } catch { theme = readTheme(null); }
    applyTheme(theme, media.matches, root);
  };
  const onStorage = event => {
    if (event.key === THEME_KEY || event.key === null) sync();
  };
  media.addEventListener('change', sync);
  browser.addEventListener('storage', onStorage);
  browser.addEventListener('pageshow', sync);
  sync();
  return () => {
    media.removeEventListener('change', sync);
    browser.removeEventListener('storage', onStorage);
    browser.removeEventListener('pageshow', sync);
  };
}
