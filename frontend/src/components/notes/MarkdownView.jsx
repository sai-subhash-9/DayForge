import { Fragment } from 'react';

const renderInline = (text) => {
  const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={idx}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx} className="font-semibold text-df-text">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={idx} className="italic">{part.slice(1, -1)}</em>;
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
};

export const MarkdownView = ({ content = '' }) => {
  const lines = String(content || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trim().startsWith('```')) {
      const lang = line.trim().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push(
        <pre key={`code-${i}`} data-lang={lang || 'text'}>
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Table
    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
      const parseRow = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={`tbl-${i}`} className="overflow-x-auto">
          <table>
            <thead>
              <tr>{headers.map((h, idx) => <th key={idx}>{renderInline(h)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={rIdx}>{row.map((cell, cIdx) => <td key={cIdx}>{renderInline(cell)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    if (/^###\s+/.test(line)) {
      blocks.push(<h3 key={`h3-${i}`}>{renderInline(line.replace(/^###\s+/, ''))}</h3>);
      i++;
      continue;
    }
    if (/^##\s+/.test(line)) {
      blocks.push(<h2 key={`h2-${i}`}>{renderInline(line.replace(/^##\s+/, ''))}</h2>);
      i++;
      continue;
    }
    if (/^#\s+/.test(line)) {
      blocks.push(<h1 key={`h1-${i}`}>{renderInline(line.replace(/^#\s+/, ''))}</h1>);
      i++;
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={`hr-${i}`} />);
      i++;
      continue;
    }

    // Blockquote
    if (line.trim().startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(<blockquote key={`q-${i}`}>{renderInline(quoteLines.join(' '))}</blockquote>);
      continue;
    }

    // Unordered / checklist
    if (/^[-*•]\s+/.test(line.trim())) {
      const items = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        const raw = lines[i].trim().replace(/^[-*•]\s+/, '');
        const check = raw.match(/^\[([ xX])\]\s+(.*)$/);
        if (check) {
          items.push(
            <li key={`li-${i}`} className="list-none -ml-4 flex items-start gap-2">
              <input type="checkbox" readOnly checked={check[1].toLowerCase() === 'x'} className="mt-1 accent-df-accent" />
              <span>{renderInline(check[2])}</span>
            </li>
          );
        } else {
          items.push(<li key={`li-${i}`}>{renderInline(raw)}</li>);
        }
        i++;
      }
      blocks.push(<ul key={`ul-${i}`}>{items}</ul>);
      continue;
    }

    // Ordered list
    if (/^\d+[.)]\s+/.test(line.trim())) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(<li key={`oli-${i}`}>{renderInline(lines[i].trim().replace(/^\d+[.)]\s+/, ''))}</li>);
        i++;
      }
      blocks.push(<ol key={`ol-${i}`}>{items}</ol>);
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    blocks.push(<p key={`p-${i}`}>{renderInline(line)}</p>);
    i++;
  }

  return <div className="df-prose">{blocks}</div>;
};
