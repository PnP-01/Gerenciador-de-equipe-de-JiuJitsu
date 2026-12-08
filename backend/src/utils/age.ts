// Idade em anos completos. A data de nascimento é guardada como data pura (meia-noite UTC).
export function calcAge(birth: Date, today: Date = new Date()): number {
  const y = today.getFullYear();
  const m = today.getMonth() + 1;
  const d = today.getDate();
  const by = birth.getUTCFullYear();
  const bm = birth.getUTCMonth() + 1;
  const bd = birth.getUTCDate();
  let age = y - by;
  if (m < bm || (m === bm && d < bd)) age--;
  return age;
}
