/** Texto de um PDF do pdfkit sem compressão: junta as strings hexadecimais dos operadores TJ/Tj (WinAnsi, igual a latin1 nas letras usadas). */
export function pdfTextLines(pdf: Buffer): string[] {
  const source = pdf.toString('latin1');
  const hex = (chunk: string) => [...chunk.matchAll(/<([0-9a-f]*)>/gi)].map(([, h]) => Buffer.from(h!, 'hex').toString('latin1')).join('');
  return [...source.matchAll(/\[([^\]]*)\]\s*TJ|(<[0-9a-f]*>)\s*Tj/g)].map((m) => hex(m[1] ?? m[2]!));
}

export const pdfPageCount = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;
export const pdfImageCount = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Subtype \/Image/g) ?? []).length;
