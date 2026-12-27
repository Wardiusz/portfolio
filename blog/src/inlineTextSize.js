// Small, deliberately narrow Markdown extension. Convert only paired <small>
// and <span style="font-size:…"> tags into safe Markdown AST elements.
// All other raw HTML continues to be skipped by react-markdown.
const spanStart = /^<span\s+style\s*=\s*(["'])\s*font-size\s*:\s*((?:\d+(?:\.\d+)?|\.\d+))(px|em|rem|%)\s*;?\s*\1\s*>$/i;
const limit = { px: [4, 64], em: [0.25, 4], rem: [0.25, 4], '%': [25, 400] };

function opening(value) {
  if (/^<small\s*>$/i.test(value)) return { tag: 'small' };
  const match = spanStart.exec(value);
  if (!match) return null;
  const amount = Number(match[2]);
  const unit = match[3].toLowerCase();
  const [min, max] = limit[unit];
  if (!Number.isFinite(amount) || amount < min || amount > max) return null;
  return { tag: 'span', size: amount + unit };
}

function rewrite(parent) {
  if (!Array.isArray(parent.children)) return;
  const output = [];
  const stack = [];
  const append = node => (stack.at(-1)?.children || output).push(node);

  for (const child of parent.children) {
    rewrite(child);
    if (child.type === 'html') {
      const start = opening(child.value);
      if (start) {
        stack.push({ ...start, original: child, children: [] });
        continue;
      }
      const close = /^<\/(small|span)\s*>$/i.exec(child.value);
      if (close && stack.at(-1)?.tag === close[1].toLowerCase()) {
        const frame = stack.pop();
        append({
          type: 'blogInlineTextSize',
          children: frame.children,
          data: {
            hName: frame.tag,
            ...(frame.size ? { hProperties: { style: 'font-size: ' + frame.size } } : {}),
          },
        });
        continue;
      }
    }
    append(child);
  }

  // An unmatched opening tag must not swallow the rest of the paragraph.
  while (stack.length) {
    const frame = stack.pop();
    append(frame.original);
    for (const child of frame.children) append(child);
  }
  parent.children = output;
}

export default function remarkInlineTextSize() {
  return rewrite;
}
