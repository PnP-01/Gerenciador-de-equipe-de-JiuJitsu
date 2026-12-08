// Marca provisória (iniciais da equipe). Troque por frontend/public/logo.png quando tiver o arquivo limpo.
export function Logo({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="Logo da equipe">
      <circle cx="32" cy="32" r="31" fill="#0B0B0C" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="32" cy="32" r="25" fill="#FFFFFF" />
      <text
        x="32"
        y="40"
        textAnchor="middle"
        fontSize="24"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
        fill="#0B0B0C"
      >
        BR
      </text>
      <path d="M47 44 A19 19 0 0 1 36 51" stroke="#C8102E" strokeWidth="5" fill="none" />
    </svg>
  );
}
