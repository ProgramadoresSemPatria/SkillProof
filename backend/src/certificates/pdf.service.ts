import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import type { Locale } from '../review/domain/review';
import type { CertificatePayload } from './domain/payload';
import { pdfDate, pdfText, trackName } from './domain/pdf-text';

const MARGIN = 56;
const QR_SIZE = 110;

/** PDF de uma página do certificado (CERT-04), com QR code para a página pública de verificação. */
@Injectable()
export class PdfService {
  async render(payload: CertificatePayload, locale: Locale, verifyUrl: string): Promise<Buffer> {
    const t = pdfText(locale);
    const qr = await QRCode.toBuffer(verifyUrl, { type: 'png', margin: 1, width: 330 });
    // Sem compressão: a página é pequena e o texto fica legível para quem inspeciona o arquivo (e para os testes).
    const doc = new PDFDocument({ size: 'A4', margin: MARGIN, compress: false, info: { Title: `SkillProof ${payload.code}`, Author: 'SkillProof' } });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    const done = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
    });
    const width = doc.page.width - 2 * MARGIN;
    const line = (label: string, value: string) => doc.font('Helvetica').fontSize(11).fillColor('#111111').text(`${label}: ${value}`);

    doc.font('Helvetica-Bold').fontSize(14).fillColor('#555555').text('SKILLPROOF', { align: 'center' });
    doc.moveDown(0.5).fontSize(26).fillColor('#111111').text(t.title, { align: 'center', width });
    doc.moveDown(2).font('Helvetica').fontSize(12).fillColor('#444444').text(t.certifies, { align: 'center' });
    doc.moveDown(0.5).font('Helvetica-Bold').fontSize(24).fillColor('#111111').text(payload.name, { align: 'center' });
    doc.moveDown(0.5).font('Helvetica').fontSize(12).fillColor('#444444').text(t.passed, { align: 'center' });
    doc.moveDown(0.3).font('Helvetica-Bold').fontSize(18).fillColor('#111111').text(trackName(payload.track), { align: 'center' });
    doc.moveDown(1.5).fontSize(30).text(`${t.finalScore}: ${payload.scores.final}`, { align: 'center' });

    doc.moveDown(2).fillColor('#111111').font('Helvetica-Bold').fontSize(12).text(t.stages);
    doc.moveDown(0.3);
    line(t.theory, String(payload.scores.theory));
    line(t.challenge, String(payload.scores.challenge));
    line(t.defense, String(payload.scores.defense));

    doc.moveDown(1);
    line(t.issuedAt, pdfDate(payload.issuedAt, locale));
    line(t.validUntil, pdfDate(payload.expiresAt, locale));
    line(t.finalSha, payload.finalSha);
    line(t.code, payload.code);

    doc.moveDown(2);
    const top = doc.y;
    doc.image(qr, MARGIN, top, { width: QR_SIZE, height: QR_SIZE });
    doc.font('Helvetica').fontSize(10).fillColor('#444444').text(t.verify, MARGIN + QR_SIZE + 16, top + 30, { width: width - QR_SIZE - 16 });
    doc.font('Helvetica-Bold').fillColor('#111111').text(verifyUrl, { width: width - QR_SIZE - 16 });

    doc.end();
    return done;
  }
}
