// Formats JSON from its own text instead of from parsed values, so long numbers keep every digit
// and repeated keys are not lost. The input must already be valid JSON (checked with JSON.parse).

type Node = string | { items: Node[] } | { entries: [key: string, value: Node][] };

const TOKEN = /"[^"\\]*(?:\\.[^"\\]*)*"|[{}[\],:]|[^\s{}[\],:"]+/g;

function parse(text: string, duplicates: Set<string>): Node {
  const tokens = text.match(TOKEN) ?? [];
  let i = 0;
  const value = (): Node => {
    const token = tokens[i++];
    if (token === '[') {
      const items: Node[] = [];
      while (tokens[i] !== ']') {
        items.push(value());
        if (tokens[i] === ',') i++;
      }
      i++;
      return { items };
    }
    if (token === '{') {
      const entries: [string, Node][] = [];
      const seen = new Set<string>();
      while (tokens[i] !== '}') {
        const key = JSON.parse(tokens[i]) as string;
        i += 2; // key and ':'
        if (seen.has(key)) duplicates.add(key);
        seen.add(key);
        entries.push([key, value()]);
        if (tokens[i] === ',') i++;
      }
      i++;
      return { entries };
    }
    return token[0] === '"' ? JSON.stringify(JSON.parse(token)) : token;
  };
  return value();
}

function print(node: Node, unit: string, sort: boolean, pad: string): string {
  if (typeof node === 'string') return node;
  const inner = pad + unit;
  const isArray = 'items' in node;
  const entries = isArray ? [] : sort ? [...node.entries].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)) : node.entries;
  const parts = isArray
    ? node.items.map((n) => print(n, unit, sort, inner))
    : entries.map(([k, v]) => `${JSON.stringify(k)}:${unit ? ' ' : ''}${print(v, unit, sort, inner)}`);
  const [open, close] = isArray ? '[]' : '{}';
  if (!parts.length) return open + close;
  return unit ? `${open}\n${inner}${parts.join(`,\n${inner}`)}\n${pad}${close}` : `${open}${parts.join(',')}${close}`;
}

/** `unit` is the indent of one level; an empty string writes everything on one line. */
export function formatJson(text: string, unit: string, sort: boolean) {
  const duplicates = new Set<string>();
  const output = print(parse(text, duplicates), unit, sort, '');
  return { output, duplicates: [...duplicates] };
}
