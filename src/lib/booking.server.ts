import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { computeSlots, dayStartMs, weekdayOf, type Busy } from "./schedule";

export function publicDb() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export async function loadShopData() {
  const db = publicDb();
  const [services, barbers, hours] = await Promise.all([
    db
      .from("services")
      .select("id, name, description, duration_min, price_cents")
      .eq("active", true)
      .order("sort_order"),
    db.from("barbers").select("id, name, note").eq("active", true).order("sort_order"),
    db.from("business_hours").select("weekday, opens, closes").order("weekday").order("opens"),
  ]);
  if (services.error) throw services.error;
  if (barbers.error) throw barbers.error;
  if (hours.error) throw hours.error;
  return { services: services.data, barbers: barbers.data, hours: hours.data };
}

/** Serviço, barbeiros possíveis e horários livres de um dia. null se o serviço/barbeiro não existe. */
export async function loadDay(input: { serviceId: string; barberId: string | null; date: string }) {
  const db = publicDb();
  const from = dayStartMs(input.date);
  const to = from + 86_400_000;
  const [service, barbers, hours, busy] = await Promise.all([
    db
      .from("services")
      .select("id, name, duration_min, price_cents")
      .eq("id", input.serviceId)
      .eq("active", true)
      .maybeSingle(),
    db.from("barbers").select("id, name").eq("active", true).order("sort_order"),
    db.from("business_hours").select("weekday, opens, closes").eq("weekday", weekdayOf(input.date)),
    db.rpc("busy_intervals", { _from: new Date(from).toISOString(), _to: new Date(to).toISOString() }),
  ]);
  if (service.error) throw service.error;
  if (barbers.error) throw barbers.error;
  if (hours.error) throw hours.error;
  if (busy.error) throw busy.error;
  if (!service.data) return null;
  const candidates = input.barberId
    ? barbers.data.filter((b) => b.id === input.barberId)
    : barbers.data;
  if (candidates.length === 0) return null;
  const busyList: Busy[] = busy.data.map((b) => ({
    barberId: b.barber_id,
    start: Date.parse(b.starts_at),
    end: Date.parse(b.ends_at),
  }));
  const slots = computeSlots({
    date: input.date,
    durationMin: service.data.duration_min,
    hours: hours.data,
    barberIds: candidates.map((b) => b.id),
    busy: busyList,
    now: Date.now(),
  });
  return { service: service.data, barbers: candidates, slots };
}
