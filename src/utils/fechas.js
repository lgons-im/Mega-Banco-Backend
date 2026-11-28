// Render corre en UTC: fecha y turno se calculan SIEMPRE en hora de Lima
export const hoyISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
export function turnoActual() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Lima' }).format(new Date()));
  return h >= 6 && h < 14 ? 'manana' : h >= 14 && h < 22 ? 'tarde' : 'noche';
}
