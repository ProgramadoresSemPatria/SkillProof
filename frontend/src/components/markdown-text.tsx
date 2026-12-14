import type { ReactNode } from 'react';

const INLINE = /(`[^`]+`|\*\*[^*]+\*\*)/g;
const ITEM = /^(?:(-)|\d+\.)\s+(.*)$/;

function inline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="rounded bg-option px-1 py-0.5 font-mono text-code text-fg">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-bold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

type Block = { kind: 'p' | 'ul' | 'ol'; items: string[] };

/**
 * Por linha: `- ` e `1. ` abrem itens; a linha seguinte continua o item se for indentada (o YAML quebra
 * linhas longas) e, num parágrafo, se vier sem linha em branco. Texto sem indentação depois de uma lista
 * abre um parágrafo novo.
 */
function parse(source: string): Block[] {
  const blocks: Block[] = [];
  let open = false;
  for (const line of source.trim().split('\n')) {
    if (line.trim() === '') {
      open = false;
      continue;
    }
    const item = ITEM.exec(line);
    const last = blocks.at(-1);
    if (item) {
      const kind = item[1] ? 'ul' : 'ol';
      if (open && last?.kind === kind) {
        last.items.push(item[2]!);
      } else {
        blocks.push({ kind, items: [item[2]!] });
      }
    } else if (open && last && (last.kind === 'p' || /^\s/.test(line))) {
      last.items[last.items.length - 1] += ` ${line.trim()}`;
    } else {
      blocks.push({ kind: 'p', items: [line.trim()] });
    }
    open = true;
  }
  return blocks;
}

/**
 * Enunciado das etapas e do projeto (`content/*\/challenge.yaml`), que é markdown: parágrafos, listas
 * (`- ` e `1. `), `código` e **negrito**. Só gera elementos React, nunca HTML cru.
 * shortcut: nada além disso (títulos, links, listas aninhadas), e uma linha de parágrafo que comece com
 * `1. ` vira lista; trocar por uma biblioteca de markdown se o conteúdo passar a precisar.
 */
export function MarkdownText({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-3 text-small leading-relaxed text-fg-muted">
      {parse(children).map((block, index) => {
        if (block.kind === 'p') {
          return <p key={index}>{inline(block.items[0]!)}</p>;
        }
        const List = block.kind;
        return (
          <List key={index} className={`grid gap-1.5 pl-5 ${block.kind === 'ul' ? 'list-disc' : 'list-decimal'}`}>
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex}>{inline(item)}</li>
            ))}
          </List>
        );
      })}
    </div>
  );
}
