export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

interface Options {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
}

export async function api<T = void>(path: string, { method = "GET", body }: Options = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message ?? "Erro inesperado. Tente novamente.", data?.issues);
  return data as T;
}

// Texto único para exibir em formulários: junta a mensagem com os erros de cada campo.
export function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    return err.issues?.length ? err.issues.map((i) => i.message).join(" ") : err.message;
  }
  return "Não foi possível conectar ao servidor.";
}

// Erros por campo (ex.: { fullName: "Informe o nome completo" }) para mostrar abaixo de cada input.
export function fieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiError && err.issues) {
    return Object.fromEntries(err.issues.map((i) => [i.field, i.message]));
  }
  return {};
}

// Baixa um PDF protegido por login (o cookie vai junto) e dispara o download no navegador.
export async function downloadPdf(path: string): Promise<void> {
  const res = await fetch(`/api${path}`, { credentials: "include" });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.message ?? "Não foi possível gerar o certificado.");
  }
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "certificado.pdf";
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Envia a foto de perfil (imagem crua) para a API.
export async function uploadPhoto(blob: Blob): Promise<void> {
  const res = await fetch("/api/account/photo", {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": blob.type },
    body: blob,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.message ?? "Não foi possível enviar a foto.");
  }
}
