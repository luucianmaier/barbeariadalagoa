import { createClient } from "@supabase/supabase-js";
import { getRequestHost } from "@tanstack/react-start/server";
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

/** Endereço usado quando o pedido não informa o host (só em desenvolvimento). */
const DEV_FALLBACK_HOST = "barbeariadalagoa.lovable.app";

/** Host do pedido atual, sem porta e sem "www.". */
export function requestHost(): string {
  let host = "";
  try {
    host = getRequestHost();
  } catch {
    host = "";
  }
  const clean = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  return clean === "" ? DEV_FALLBACK_HOST : clean;
}

export type ShopIdentity = {
  id: string;
  slug: string;
  name: string;
  city: string;
  address_line: string;
  address_city: string;
  map_query: string;
  map_lat: number | null;
  map_lng: number | null;
  whatsapp: string;
  whatsapp_display: string;
  instagram: string;
  instagram_url: string;
  hero_photo_url: string | null;
  team_backdrop_url: string | null;
};

/** Dados públicos da barbearia que atende no host informado. */
export async function loadShopIdentity(host: string): Promise<ShopIdentity> {
  const { data, error } = await publicDb().rpc("shop_for_host", { _host: host });
  const row = data?.[0];
  if (error || !row) {
    if (error) console.error("shop_for_host failed", error.code, error.message);
    throw new Error("Não foi possível carregar os dados da barbearia.");
  }
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    city: row.city,
    address_line: row.address_line,
    address_city: row.address_city,
    map_query: row.map_query,
    map_lat: row.map_lat,
    map_lng: row.map_lng,
    whatsapp: row.whatsapp,
    whatsapp_display: row.whatsapp_display,
    instagram: row.instagram,
    instagram_url: row.instagram_url,
    hero_photo_url: row.hero_photo_url,
    team_backdrop_url: row.team_backdrop_url,
  };
}

export async function loadShopDataByShopId(shopId: string) {
  const db = publicDb();
  const [services, barbers, hours] = await Promise.all([
    db
      .from("services")
      .select("id, name, description, duration_min, price_cents")
      .eq("shop_id", shopId)
      .eq("active", true)
      .order("sort_order"),
    db.from("barbers").select("id, name, note").eq("shop_id", shopId).eq("active", true).order("sort_order"),
    db
      .from("business_hours")
      .select("weekday, opens, closes")
      .eq("shop_id", shopId)
      .order("weekday")
      .order("opens"),
  ]);
  if (services.error) throw services.error;
  if (barbers.error) throw barbers.error;
  if (hours.error) throw hours.error;
  return { services: services.data, barbers: barbers.data, hours: hours.data };
}

export async function loadShopData(host: string) {
  const identity = await loadShopIdentity(host);
  return loadShopDataByShopId(identity.id);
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
