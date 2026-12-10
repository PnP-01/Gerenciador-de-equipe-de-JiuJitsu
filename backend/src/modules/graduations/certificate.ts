import PDFDocument from "pdfkit";
import type { Writable } from "stream";
import { TEAM_AFFILIATION, TEAM_NAME } from "../../config/team";

export interface CertificateData {
  studentName: string;
  belt: string;
  degrees: number;
  stripe: string; // NENHUMA, BRANCA ou PRETA
  date: Date;
  professor: string | null;
}

const BELT_LABEL: Record<string, string> = {
  BRANCA: "Branca",
  CINZA: "Cinza",
  AMARELA: "Amarela",
  LARANJA: "Laranja",
  VERDE: "Verde",
  AZUL: "Azul",
  ROXA: "Roxa",
  MARROM: "Marrom",
  PRETA: "Preta",
};

const BELT_COLOR: Record<string, string> = {
  BRANCA: "#FFFFFF",
  CINZA: "#9CA3AF",
  AMARELA: "#FACC15",
  LARANJA: "#FB923C",
  VERDE: "#16A34A",
  AZUL: "#1D4ED8",
  ROXA: "#7E22CE",
  MARROM: "#78350F",
  PRETA: "#0B0B0C",
};

const BLACK = "#0B0B0C";
const RED = "#C8102E";

const longDate = (d: Date, timeZone = "UTC") =>
  d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone });

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const certificateFilename = (d: CertificateData) =>
  `certificado-faixa-${slug(BELT_LABEL[d.belt] ?? d.belt)}${d.stripe !== "NENHUMA" ? `-listra-${d.stripe.toLowerCase()}` : ""}-${slug(d.studentName)}.pdf`;

// Gera o certificado (A4 paisagem) e envia direto para o stream de saída.
export function streamCertificate(data: CertificateData, out: Writable) {
  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margin: 0,
    info: { Title: `Certificado de graduação - ${data.studentName}`, Author: TEAM_NAME },
  });
  doc.pipe(out);

  const W = doc.page.width;
  const H = doc.page.height;
  const center = { width: W, align: "center" as const };

  // Molduras: preta grossa por fora, vermelha fina por dentro.
  doc.rect(24, 24, W - 48, H - 48).lineWidth(6).stroke(BLACK);
  doc.rect(38, 38, W - 76, H - 76).lineWidth(1.5).stroke(RED);

  doc.fillColor(BLACK).font("Helvetica-Bold").fontSize(20).text(TEAM_NAME.toUpperCase(), 0, 68, center);
  doc.fillColor("#525252").font("Helvetica").fontSize(11).text(TEAM_AFFILIATION, 0, 94, center);

  doc.fillColor(BLACK).font("Helvetica-Bold").fontSize(32).text("CERTIFICADO DE GRADUAÇÃO", 0, 128, center);
  doc
    .moveTo(W / 2 - 60, 176)
    .lineTo(W / 2 + 60, 176)
    .lineWidth(3)
    .strokeColor(RED)
    .stroke();

  doc.fillColor("#404040").font("Helvetica").fontSize(14).text("Certificamos que", 0, 204, center);
  doc
    .fillColor(BLACK)
    .font("Helvetica-Bold")
    .fontSize(data.studentName.length > 34 ? 24 : 32)
    .text(data.studentName, 60, 228, { width: W - 120, align: "center" });

  const grau = data.degrees > 0 ? `, ${data.degrees}º grau` : "";
  const listra = data.stripe === "BRANCA" ? " com listra branca" : data.stripe === "PRETA" ? " com listra preta" : "";
  doc
    .fillColor("#404040")
    .font("Helvetica")
    .fontSize(14)
    .text(`foi graduado(a) à faixa ${BELT_LABEL[data.belt] ?? data.belt}${listra}${grau}`, 0, 288, center);
  doc.text(`em ${longDate(data.date)}.`, 0, 308, center);

  // Faixa desenhada: cor da faixa, ponteira preta (vermelha na faixa preta) e um risco branco por grau.
  const barW = 240;
  const barH = 22;
  const x = (W - barW) / 2;
  const y = 346;
  doc.rect(x, y, barW, barH).fillAndStroke(BELT_COLOR[data.belt] ?? "#FFFFFF", BLACK);
  if (data.stripe === "BRANCA" || data.stripe === "PRETA") {
    doc.rect(x + 2, y + barH / 2 - 2, 172, 4).fill(data.stripe === "BRANCA" ? "#FFFFFF" : BLACK);
  }
  doc.rect(x + 176, y, 50, barH).fillAndStroke(data.belt === "PRETA" ? RED : BLACK, BLACK);
  for (let i = 0; i < Math.min(data.degrees, 6); i++) {
    doc.rect(x + 181 + i * 7, y, 3.5, barH).fill("#FFFFFF");
  }

  // Assinaturas.
  const lineY = 462;
  doc.lineWidth(1).strokeColor(BLACK);
  doc.moveTo(110, lineY).lineTo(330, lineY).stroke();
  doc.moveTo(W - 330, lineY).lineTo(W - 110, lineY).stroke();
  doc.fillColor(BLACK).font("Helvetica-Bold").fontSize(11);
  if (data.professor) doc.text(data.professor, 110, lineY + 6, { width: 220, align: "center" });
  doc.font("Helvetica").fontSize(10).fillColor("#525252");
  doc.text("Professor responsável", 110, lineY + (data.professor ? 22 : 6), { width: 220, align: "center" });
  doc.text("Direção da equipe", W - 330, lineY + 6, { width: 220, align: "center" });

  doc
    .fillColor("#737373")
    .fontSize(9)
    .text(`Emitido em ${longDate(new Date(), "America/Sao_Paulo")}`, 0, H - 64, center);

  doc.end();
}
