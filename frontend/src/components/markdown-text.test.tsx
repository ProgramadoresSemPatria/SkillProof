import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MarkdownText } from './markdown-text';

// Trecho real da etapa 1 da AI Engineer: o YAML quebra a última linha da lista.
const STEP = `Implemente \`VectorIndex\` em \`src/index.py\`.

- Gere os vetores com \`embed()\`.
- Devolva no máximo **2** trechos, do maior score para o menor.
- Leia esses valores de \`skillproof.config.json\`: os testes geram dados
  novos a cada execução.`;

describe('MarkdownText', () => {
  it('separa parágrafo e itens, e troca crases e negrito por elementos', () => {
    const { container } = render(<MarkdownText>{STEP}</MarkdownText>);

    expect(container.querySelectorAll('p')).toHaveLength(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('VectorIndex').tagName).toBe('CODE');
    expect(screen.getByText('2').tagName).toBe('STRONG');
    expect(container.textContent).not.toMatch(/[`*]/);
  });

  it('une a linha de continuação ao item anterior', () => {
    render(<MarkdownText>{STEP}</MarkdownText>);

    expect(screen.getAllByRole('listitem')[2]).toHaveTextContent(
      'Leia esses valores de skillproof.config.json: os testes geram dados novos a cada execução.',
    );
  });

  it('aceita uma lista logo no começo, sem parágrafo antes', () => {
    render(<MarkdownText>{'- um\n- dois'}</MarkdownText>);

    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  it('lê o enunciado do projeto: parágrafo, lista numerada com continuação e parágrafo final sem linha em branco', () => {
    const statement = [
      'Construa um assistente de perguntas, em 3 etapas:',
      '1. Busca nos documentos: indexar os trechos e devolver os mais parecidos,',
      '   acima de um limiar.',
      '2. Resposta com citações: gerar a resposta e citar os ids.',
      'Os valores da variante estão em `skillproof.config.json`.',
    ].join('\n');

    const { container } = render(<MarkdownText>{statement}</MarkdownText>);

    expect(container.querySelectorAll('p')).toHaveLength(2);
    expect(container.querySelectorAll('ol > li')).toHaveLength(2);
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent(
      'Busca nos documentos: indexar os trechos e devolver os mais parecidos, acima de um limiar.',
    );
    expect(container.querySelectorAll('p')[1]).toHaveTextContent('Os valores da variante estão em skillproof.config.json.');
  });

  it('nunca interpreta HTML do texto', () => {
    const { container } = render(<MarkdownText>{'<img src=x onerror=alert(1)> **ok**'}</MarkdownText>);

    expect(container.querySelector('img')).toBeNull();
  });
});
