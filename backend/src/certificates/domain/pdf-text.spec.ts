import { describe, expect, it } from 'vitest';
import { pdfDate, pdfText, trackName } from './pdf-text';

describe('textos do PDF', () => {
  it('I18N-01 pt tem o mesmo conjunto de textos do en, todos preenchidos', () => {
    expect(Object.keys(pdfText('pt')).sort()).toEqual(Object.keys(pdfText('en')).sort());
    expect(Object.values(pdfText('pt')).every(Boolean)).toBe(true);
    expect(pdfText('pt').title).toBe('Certificado de Competência');
  });

  it('I18N-02 qualquer outro idioma cai no inglês e a data segue o idioma', () => {
    expect(pdfText('en').title).toBe('Certificate of Competence');
    expect(pdfDate('2026-12-12T23:44:00.000Z', 'pt')).toBe('12 de dezembro de 2026');
    expect(pdfDate('2026-12-12T23:44:00.000Z', 'en')).toBe('December 12, 2026');
  });

  it('CERT-04 mostra o nome legível da trilha', () => {
    expect(trackName('AI_ENGINEER')).toBe('AI Engineer');
  });
});
