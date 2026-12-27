import React from 'react';
import { Info, Lightbulb, CircleAlert, TriangleAlert, OctagonAlert } from 'lucide-react';

const alerts = {
  note: { label: 'Note', icon: Info },
  tip: { label: 'Tip', icon: Lightbulb },
  important: { label: 'Important', icon: CircleAlert },
  warning: { label: 'Warning', icon: TriangleAlert },
  caution: { label: 'Caution', icon: OctagonAlert },
};

// Attribution is optional and must be the final line, starting with a dash.
// Split only top-level inline text so Markdown emphasis/links stay intact.
function takeQuoteAuthor(blocks) {
  const paragraph = blocks.at(-1);
  if (paragraph?.type !== 'paragraph') return null;
  const inline = paragraph.children;
  let start = 0;
  let offset = 0;
  for (let i = inline.length - 1; i >= 0; i--) {
    const child = inline[i];
    if (child.type === 'break') {
      start = i + 1;
      break;
    }
    if (child.type === 'text') {
      const newline = child.value.lastIndexOf('\n');
      if (newline !== -1) {
        start = i;
        offset = newline + 1;
        break;
      }
    }
  }
  const first = inline[start];
  if (first?.type !== 'text') return null;
  const prefix = /^(?:—|–|--)[ \t]+/.exec(first.value.slice(offset));
  if (!prefix) return null;
  const author = [
    { ...first, value: first.value.slice(offset + prefix[0].length) },
    ...inline.slice(start + 1),
  ].filter(child => child.type !== 'text' || child.value);
  if (!author.some(child => child.type !== 'text' || child.value.trim())) return null;

  const body = inline.slice(0, start);
  if (offset > 0) {
    const value = first.value.slice(0, offset - 1).replace(/\r$/, '');
    if (value) body.push({ ...first, value });
  }
  if (body.at(-1)?.type === 'break') body.pop();
  // Keep the text as a quote if the apparent attribution is the only content.
  if (blocks.length === 1 && !body.some(child => child.type !== 'text' || child.value.trim())) return null;
  if (body.length) paragraph.children = body;
  else blocks.pop();
  return author;
}

function renderQuote(node) {
  const body = node.children;
  const author = takeQuoteAuthor(body);
  node.data = {
    ...node.data,
    hName: 'figure',
    hProperties: { ...node.data?.hProperties, className: ['markdown-quote'] },
  };
  node.children = [
    {
      type: 'blockquote',
      children: body,
      data: { hProperties: { className: ['markdown-quote-text'] } },
    },
    ...(author ? [{
      type: 'paragraph',
      children: author,
      data: { hName: 'figcaption', hProperties: { className: ['markdown-quote-author'] } },
    }] : []),
  ];
}

// Recognize the marker only at the beginning of a blockquote, on its own
// line. Preserve the existing Markdown AST for everything after the marker.
function visit(node) {
  for (const child of node.children || []) visit(child);
  if (node.type !== 'blockquote') return;

  const paragraph = node.children[0];
  const first = paragraph?.children?.[0];
  if (paragraph?.type !== 'paragraph' || first?.type !== 'text') return;
  const marker = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|QUOTE)\][ \t]*(?:\r?\n|$)/i.exec(first.value);
  if (!marker) return;

  const next = paragraph.children[1];
  if (!marker[0].endsWith('\n') && next && next.type !== 'break') return;

  const type = marker[1].toLowerCase();
  first.value = first.value.slice(marker[0].length);
  if (!first.value) {
    paragraph.children.shift();
    if (paragraph.children[0]?.type === 'break') paragraph.children.shift();
  }
  if (!paragraph.children.length) node.children.shift();

  if (type === 'quote') {
    renderQuote(node);
    return;
  }

  node.data = {
    ...node.data,
    hProperties: { ...node.data?.hProperties, className: ['markdown-alert-marker', 'markdown-alert-' + type] },
  };
}

export default function remarkMarkdownAlerts() {
  return visit;
}

export function MarkdownBlockquote({ node, children, ...props }) {
  const classNames = node?.properties?.className || [];
  const marker = classNames.find(name => name.startsWith('markdown-alert-') && name !== 'markdown-alert-marker');
  const type = marker?.slice('markdown-alert-'.length);
  const alert = type && Object.hasOwn(alerts, type) ? alerts[type] : null;
  if (!alert) return React.createElement('blockquote', props, children);

  const hasContent = React.Children.toArray(children).some(child => typeof child !== 'string' || child.trim());
  return React.createElement('aside', { className: 'markdown-alert markdown-alert-' + type, role: 'note' },
    React.createElement('p', { className: 'markdown-alert-title' },
      React.createElement(alert.icon, { size: 17, strokeWidth: 2, 'aria-hidden': true }),
      alert.label),
    hasContent ? React.createElement('div', { className: 'markdown-alert-content' }, children) : null);
}
