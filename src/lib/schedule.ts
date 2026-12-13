// Regras de horário da agenda. Tudo em horário de Brasília (sem horário de verão).
export const SHOP_UTC_OFFSET = "-03:00";
const OFFSET_MS = 3 * 60 * 60 * 1000;
export const SLOT_STEP_MIN = 30;
export const BOOKING_WINDOW_DAYS = 21;
/** Antecedência mínima para agendar pelo site. */
export const MIN_LEAD_MIN = 60;

export type HoursRow = { weekday: number; opens: string; closes: string };
/** barberId null = bloqueio da barbearia inteira. */
export type Busy = { barberId: string | null; start: number; end: number };
export type Slot = { time: string; start: number; end: number; barberIds: string[] };

export function dayStartMs(date: string): number {
  return Date.parse(`${date}T00:00:00${SHOP_UTC_OFFSET}`);
}
export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00Z`).getUTCDay();
}
export function shopToday(now: number): string {
  return new Date(now - OFFSET_MS).toISOString().slice(0, 10);
}
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
export function timeToMin(time: string): number {
  const [h, m] = time.split(":");
  return Number(h ?? 0) * 60 + Number(m ?? 0);
}
export function minToTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}
export function isBookableDate(date: string, now: number): boolean {
  const today = shopToday(now);
  return date >= today && date <= addDays(today, BOOKING_WINDOW_DAYS);
}

/** Horários livres de um dia: cabem inteiros no expediente e não batem com nada já ocupado. */
export function computeSlots(input: {
  date: string;
  durationMin: number;
  hours: HoursRow[];
  barberIds: string[];
  busy: Busy[];
  now: number;
}): Slot[] {
  const { date, durationMin, hours, barberIds, busy, now } = input;
  const weekday = weekdayOf(date);
  const base = dayStartMs(date);
  const earliest = now + MIN_LEAD_MIN * 60_000;
  const slots: Slot[] = [];
  const windows = hours
    .filter((h) => h.weekday === weekday)
    .map((h) => ({ opens: timeToMin(h.opens), closes: timeToMin(h.closes) }))
    .sort((a, b) => a.opens - b.opens);
  for (const w of windows) {
    for (let t = w.opens; t + durationMin <= w.closes; t += SLOT_STEP_MIN) {
      const start = base + t * 60_000;
      const end = start + durationMin * 60_000;
      if (start < earliest) continue;
      const free = barberIds.filter(
        (id) =>
          !busy.some(
            (b) => (b.barberId === null || b.barberId === id) && b.start < end && b.end > start,
          ),
      );
      if (free.length > 0) slots.push({ time: minToTime(t), start, end, barberIds: free });
    }
  }
  return slots;
}

// ---- Formatação ----
const TZ = "America/Sao_Paulo";
export function formatDayLong(date: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}
export function formatDayParts(date: string): { weekday: string; day: string } {
  const d = new Date(`${date}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: "UTC" })
    .format(d)
    .replace(".", "");
  const day = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(d);
  return { weekday, day };
}
export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(
    new Date(iso),
  );
}
export function formatPrice(cents: number): string {
  const v = (cents / 100).toFixed(2).replace(".", ",");
  return `R$ ${v.endsWith(",00") ? v.slice(0, -3) : v}`;
}
export function formatDuration(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}
/** "09:00:00" -> "9h", "13:30" -> "13h30" */
export function formatHour(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h ?? 0)}h${m && m !== "00" ? m : ""}`;
}
/** Só números, com 55 na frente. Devolve null se não parecer um celular/fixo brasileiro com DDD. */
export function normalizeWhatsapp(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.length >= 12 && digits.startsWith("55")) digits = digits.slice(2);
  if (digits.length !== 10 && digits.length !== 11) return null;
  return `55${digits}`;
}
export function maskPhone(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
