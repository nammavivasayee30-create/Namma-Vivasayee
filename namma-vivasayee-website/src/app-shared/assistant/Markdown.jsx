// A small, safe Markdown renderer for assistant replies: paragraphs, bullet and numbered lists,
// headings (shown as bold lines), **bold**, *italic* and knowledge-base citations [K1] (shown as small chips). No HTML from the reply is ever inserted.
function inline(text, keyBase) {
  const out = [];
  const re = /(\[K\d+\]|\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("[K")) out.push(<sup key={`${keyBase}-${i++}`} className="md__cite">{tok.slice(1, -1)}</sup>);
    else if (tok.startsWith("**") || tok.startsWith("__")) out.push(<strong key={`${keyBase}-${i++}`}>{tok.slice(2, -2)}</strong>);
    else out.push(<em key={`${keyBase}-${i++}`}>{tok.slice(1, -1)}</em>);
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export default function Markdown({ text }) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const blocks = [];
  let list = null;
  const flush = () => { if (list) { blocks.push(list); list = null; } };
  for (const raw of lines) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const num = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
    const head = line.match(/^\s*#{1,6}\s+(.*)$/);
    if (bullet || num) {
      const kind = bullet ? "ul" : "ol";
      if (!list || list.kind !== kind) { flush(); list = { kind, items: [] }; }
      list.items.push(bullet ? bullet[1] : num[2]);
      continue;
    }
    flush();
    if (!line.trim()) { blocks.push({ kind: "gap" }); continue; }
    blocks.push({ kind: head ? "h" : "p", text: head ? head[1] : line });
  }
  flush();
  return (
    <div className="md">
      {blocks.map((b, i) => {
        if (b.kind === "gap") return null;
        if (b.kind === "ul" || b.kind === "ol") {
          const Tag = b.kind;
          return <Tag key={i}>{b.items.map((it, j) => <li key={j}>{inline(it, `${i}-${j}`)}</li>)}</Tag>;
        }
        if (b.kind === "h") return <p key={i} className="md__h">{inline(b.text.replace(/\*\*/g, ""), i)}</p>;
        return <p key={i}>{inline(b.text, i)}</p>;
      })}
    </div>
  );
}
