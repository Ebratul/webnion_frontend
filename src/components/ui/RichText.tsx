import { Fragment, type ReactNode } from 'react';

// A small, safe subset of HTML for text the admin edits under Website Text, such as the hero description:
//   <br> (or pressing Enter)  a new line
//   <b> / <strong>            bold
//   <i> / <em>                italic
//   <u>                       underline
//   <small>                   smaller text
//   <span style="color:#8224E3">  a colour, written as a hex code
// The text is never inserted as HTML. It is read tag by tag and turned into React elements, so nothing in it can run.
// Any other tag, such as <script> or <div>, is shown exactly as it was typed, as plain text: an article that mentions
// the <title> tag keeps its words, and an admin sees at once that a tag is not supported.

type Tag = 'strong' | 'em' | 'u' | 'small' | 'span';
type Node = string | { tag: 'br' } | { tag: Tag; color?: string; children: Node[] };

const ALIASES: Record<string, Tag> = { b: 'strong', strong: 'strong', i: 'em', em: 'em', u: 'u', small: 'small', span: 'span' };
const TOKEN = /<\s*(\/?)\s*([a-z]+)([^>]*)>|\r?\n/gi;
// &nbsp; keeps two words together on one line
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': '\u00a0' };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity);

// Only a plain hex colour is taken from a style attribute; everything else in it is ignored
const colorOf = (attributes: string) => attributes.match(/color\s*:\s*(#[0-9a-f]{3}(?:[0-9a-f]{3})?(?:[0-9a-f]{2})?)\b/i)?.[1];

export const parseRichText = (text: string): Node[] => {
  const root: { children: Node[] } = { children: [] };
  const open: { tag: Tag | 'root'; children: Node[] }[] = [{ tag: 'root', children: root.children }];
  const top = () => open[open.length - 1]!;
  let last = 0;

  for (const match of text.matchAll(TOKEN)) {
    if (match.index > last) top().children.push(decode(text.slice(last, match.index)));
    last = match.index + match[0].length;
    const [token, closing, rawName = '', attributes = ''] = match;
    const name = rawName.toLowerCase();

    if (!rawName || name === 'br') {
      top().children.push({ tag: 'br' });
      continue;
    }
    const tag = ALIASES[name];
    if (!tag) {
      top().children.push(token);
      continue;
    }
    if (closing) {
      // Close the nearest matching tag, and anything left open inside it
      const at = open.map((item) => item.tag).lastIndexOf(tag);
      if (at > 0) open.length = at;
      continue;
    }
    const node: Node = { tag, children: [], ...(tag === 'span' && colorOf(attributes) ? { color: colorOf(attributes) } : {}) };
    top().children.push(node);
    open.push(node);
  }
  if (last < text.length) top().children.push(decode(text.slice(last)));
  return root.children;
};

// `word` lets a caller wrap each word, as LineText does for its line-by-line reveal
const render = (nodes: Node[], word?: (text: string, key: string) => ReactNode, prefix = ''): ReactNode[] =>
  nodes.map((node, index) => {
    const key = `${prefix}${index}`;
    if (typeof node === 'string') {
      if (!word) return <Fragment key={key}>{node}</Fragment>;
      return <Fragment key={key}>{node.split(/(\s+)/).map((part, at) => (part === '' ? null : /^\s+$/.test(part) ? ' ' : word(part, `${key}.${at}`)))}</Fragment>;
    }
    if (node.tag === 'br') return <br key={key} />;
    const children = render(node.children, word, `${key}.`);
    if (node.tag === 'span') return <span key={key} style={node.color ? { color: node.color } : undefined}>{children}</span>;
    const Element = node.tag;
    return <Element key={key}>{children}</Element>;
  });

// Every piece of text the admin can edit is shown through this, so a few tags work anywhere. Plain text comes out as it went in.
export const RichText = ({ text }: { text: string | null | undefined }) => (text ? <>{render(parseRichText(text))}</> : null);

// The same, with each word in its own element
export const RichWords = ({ text, word }: { text: string; word: (text: string, key: string) => ReactNode }) => <>{render(parseRichText(text), word)}</>;

// The words alone, for places that need plain text such as a search engine description
export const richTextToPlain = (text: string) =>
  parseRichText(text)
    .flatMap(function flat(node): string[] {
      if (typeof node === 'string') return [node];
      if (node.tag === 'br') return [' '];
      return node.children.flatMap(flat);
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim();

// For attributes and page metadata (alt, aria-label, placeholder, description), which cannot hold formatting.
// Text without any tag is returned untouched.
export function plainText(text: string): string;
export function plainText(text: string | null | undefined): string | undefined;
export function plainText(text: string | null | undefined) {
  if (text == null) return undefined;
  return /[<&\n]/.test(text) ? richTextToPlain(text) : text;
}
