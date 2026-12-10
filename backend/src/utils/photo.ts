export type ImageMime = "image/png" | "image/jpeg" | "image/webp";

// Descobre o tipo real pelos primeiros bytes (não confia no que o navegador informou).
export function detectImageType(buf: Uint8Array): ImageMime | null {
  if (buf.length < 12) return null;
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (png.every((b, i) => buf[i] === b)) return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  const ascii = (from: number, to: number) => String.fromCharCode(...buf.slice(from, to));
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

// Endereço da foto; o "?v=" muda quando a foto muda, para o navegador não mostrar a antiga.
export const photoUrlFor = (userId: string, photo?: { updatedAt: Date } | null): string | null =>
  photo ? `/api/account/photo/${userId}?v=${photo.updatedAt.getTime()}` : null;
