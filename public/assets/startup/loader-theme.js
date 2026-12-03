// Classic, blocking script: the loader must know its colors before React loads.
(() => {
  const root = document.documentElement;
  let theme;
  try { theme = JSON.parse(window.localStorage.getItem('wardiusz:portfolio-theme:v1')); } catch {}
  if (!theme || !['dark', 'light', 'auto'].includes(theme.mode) ||
      !(theme.color === null || (typeof theme.color === 'string' && /^#[0-9a-f]{6}$/i.test(theme.color)))) {
    theme = { color: null, mode: 'dark' };
  }
  const light = theme.mode === 'light' ||
    (theme.mode === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
  root.style.colorScheme = light ? 'light' : 'dark';
  root.dataset.portfolioMode = root.style.colorScheme;
  if (!theme.color && !light) return; // Keep original purple loader after --reset.

  // Match the shared portfolio palette until portfolioTheme.js initializes.
  const rgb = color => color.slice(1).match(/../g).map(c => parseInt(c, 16));
  const hex = channels => '#' + channels.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => hex(rgb(a).map((c, i) => c + (rgb(b)[i] - c) * t));
  const luminance = color => rgb(color).map(c => c / 255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    .reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => {
    const x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  };
  const color = theme.color || '#8670f5';
  const bg = mix(light ? '#ffffff' : '#09090e', color, light ? .035 : .055);
  const panel = mix(light ? '#ffffff' : '#111118', color, light ? .065 : .095);
  const panel2 = mix(light ? '#ffffff' : '#181820', color, light ? .11 : .14);
  const target = light ? '#000000' : '#ffffff';
  let accent = target;
  for (let i = 0; i <= 100; i++) {
    const candidate = mix(color, target, i / 100);
    if ([bg, panel, panel2].every(surface => contrast(candidate, surface) >= 4.5)) {
      accent = candidate;
      break;
    }
  }
  root.style.setProperty('--startup-bg', bg);
  root.style.setProperty('--startup-text', light ? '#1e2130' : '#f0edf5');
  root.style.setProperty('--startup-accent', accent);
  root.style.setProperty('--startup-dots', accent);
})();
