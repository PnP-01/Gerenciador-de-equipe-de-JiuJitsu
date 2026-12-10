import { beltLabel, type Belt, type Stripe } from "../api/types";
import { BELT_STYLE } from "./StudentBadges";

// Desenho da faixa: listra central (faixas infantis), ponteira preta (vermelha na faixa preta)
// e um risco branco por grau (até 6 na faixa preta).
export function BeltBar({
  belt,
  degrees,
  stripe = "NENHUMA",
  width = 96,
}: {
  belt: Belt;
  degrees: number;
  stripe?: Stripe;
  width?: number;
}) {
  const tip = belt === "PRETA" ? "#C8102E" : "#0B0B0C";
  const label = `Faixa ${beltLabel(belt, stripe).toLowerCase()}, ${degrees} ${degrees === 1 ? "grau" : "graus"}`;
  return (
    <svg width={width} height={(width * 16) / 120} viewBox="0 0 120 16" role="img" aria-label={label}>
      <rect x="1" y="2" width="118" height="12" rx="1.5" fill={BELT_STYLE[belt].bg} stroke="#0B0B0C" strokeWidth="1" />
      {stripe !== "NENHUMA" && (
        <rect x="3" y="7" width="77" height="2" fill={stripe === "BRANCA" ? "#FFFFFF" : "#0B0B0C"} stroke="#0B0B0C" strokeWidth="0.3" />
      )}
      <rect x="82" y="2" width="32" height="12" fill={tip} />
      {Array.from({ length: Math.min(degrees, 6) }, (_, i) => (
        <rect key={i} x={85 + i * 4.6} y="2" width="2.6" height="12" fill="#FFFFFF" />
      ))}
    </svg>
  );
}
