import { Fragment, type ReactNode } from 'react';

// A small, safe subset of HTML for text the admin edits under Website Text, such as the hero description:
//   <br> (or pressing Enter)  a new line
//   <b> / <strong>            bold
//   <i> / <em>                italic
//   <u>                       underline
//   <small>                   smaller text
//   <span style="color:#8224E3">  a colour, written as a hex code
// The text is never inserted as HTML. It is read tag by tag and turned into React elements, so anything else, such as
// <script> or an onclick, cannot run: an unknown tag is dropped and only the words inside it are shown.

type Tag = 'strong' | 'em' | 'u' | 'small' | 'span';
type Node = string | { tag: 'br' } | { tag: Tag; color?: string; children: Node[] };

const ALIASES: Record<string, Tag> = { b: 'strong', strong: 'strong', i: 'em', em: 'em', u: 'u', small: 'small', span: 'span' };
const TOKEN = /<\s*(\/?)\s*([a-z]+)([^>]*)>|\r?\n/gi;
// &nbsp; keeps two words together on one line
const ENTITIES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': '\u00a0' };
const decode = (text: string) => text.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity);

// Only a plain hex colour is taken from a style attribute; everything else in it is ignored
const colorOf = (attributes: string) => attributes.match(/color\s*:\s*(#[0-9a-f]{3}(?:[0-9a-f]{3})?(?:[0-9a-f]{2})?)\b/i)?.[1];

export const parseRichText = (source: string): Node[] => {
  // Script and style blocks are dropped whole, their contents too
  const text = source.replace(/<\s*(script|style)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '');
  const root: { children: Node[] } = { children: [] };
  const open: { tag: Tag | 'root'; children: Node[] }[] = [{ tag: 'root', children: root.children }];
  const top = () => open[open.length - 1]!;
  let last = 0;

  for (const match of text.matchAll(TOKEN)) {
    if (match.index > last) top().children.push(decode(text.slice(last, match.index)));
    last = match.index + match[0].length;
    const [token, closing, rawName = '', attributes = ''] = match;
    const name = rawName.toLowerCase();

    if (token.includes('\n') || name === 'br') {
      top().children.push({ tag: 'br' });
      continue;
    }
    const tag = ALIASES[name];
    if (!tag) continue;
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

const render = (nodes: Node[]): ReactNode[] =>
  nodes.map((node, index) => {
    if (typeof node === 'string') return <Fragment key={index}>{node}</Fragment>;
    if (node.tag === 'br') return <br key={index} />;
    const children = render(node.children);
    if (node.tag === 'span') return <span key={index} style={node.color ? { color: node.color } : undefined}>{children}</span>;
    const Element = node.tag;
    return <Element key={index}>{children}</Element>;
  });

export const RichText = ({ text }: { text: string }) => <>{render(parseRichText(text))}</>;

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
