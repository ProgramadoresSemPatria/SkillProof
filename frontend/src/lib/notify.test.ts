import { describe, expect, it } from 'vitest';
import { splitMessage } from './notify';

describe('splitMessage', () => {
  it('separa a 1ª frase (título) do resto (descrição)', () => {
    expect(splitMessage('Não foi possível iniciar a trilha. Tente novamente.')).toEqual({
      title: 'Não foi possível iniciar a trilha.',
      description: 'Tente novamente.',
    });
  });

  it('mantém todo o resto na descrição, mesmo com mais de duas frases', () => {
    expect(splitMessage('Falhou. Tente de novo. Se persistir, fale com o suporte.')).toEqual({
      title: 'Falhou.',
      description: 'Tente de novo. Se persistir, fale com o suporte.',
    });
  });

  it('sem 2ª frase, devolve só o título', () => {
    expect(splitMessage('E-mail ou senha incorretos')).toEqual({ title: 'E-mail ou senha incorretos' });
    expect(splitMessage('GitHub conectado.')).toEqual({ title: 'GitHub conectado.' });
  });
});
