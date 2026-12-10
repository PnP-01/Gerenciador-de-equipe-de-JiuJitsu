import type { Belt, Stripe } from "@prisma/client";

export const BELT_NAME: Record<Belt, string> = {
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

// Faixas infantis coloridas, que podem ter listra branca ou preta (ex.: cinza com listra branca).
export const STRIPED_BELTS: Belt[] = ["CINZA", "AMARELA", "LARANJA", "VERDE"];

// A faixa preta vai até o 6º grau; as demais, até o 4º.
export const maxDegrees = (belt: Belt) => (belt === "PRETA" ? 6 : 4);

// Regras que combinam faixa, grau e listra. Devolve o erro (campo + mensagem) ou null se estiver tudo certo.
export function beltRuleError(
  belt: Belt,
  degrees: number,
  stripe: Stripe,
): { path: "degrees" | "beltStripe"; message: string } | null {
  if (degrees > maxDegrees(belt)) {
    return { path: "degrees", message: `A faixa ${BELT_NAME[belt].toLowerCase()} vai até ${maxDegrees(belt)} graus` };
  }
  if (stripe !== "NENHUMA" && !STRIPED_BELTS.includes(belt)) {
    return { path: "beltStripe", message: "A listra só pode ser usada nas faixas cinza, amarela, laranja e verde" };
  }
  return null;
}
