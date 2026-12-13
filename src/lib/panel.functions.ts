import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { dayStartMs, formatDayLong, formatPrice, formatTime } from "./schedule";
import { summarizeAppointment } from "./summary.server";

/** Quantos resumos são gerados por chamada; o painel chama de novo enquanto faltar. */
const SUMMARY_BATCH = 6;

/** Gera e salva o resumo dos agendamentos do dia que ainda não têm um. Só para o dono. */
export const summarizeDay = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const role = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (role.error) throw new Error("Não foi possível verificar o acesso.");
    if (!role.data) throw new Error("Sem acesso ao painel.");

    const from = dayStartMs(data.date);
    const [pending, barbers] = await Promise.all([
      supabase
        .from("appointments")
        .select("id, service_name, price_cents, starts_at, ends_at, barber_id, barber_chosen_by_customer")
        .gte("starts_at", new Date(from).toISOString())
        .lt("starts_at", new Date(from + 86_400_000).toISOString())
        .eq("status", "confirmed")
        .is("ai_summary", null)
        .order("starts_at")
        .limit(SUMMARY_BATCH),
      supabase.from("barbers").select("id, name"),
    ]);
    if (pending.error) throw new Error("Não foi possível ler os agendamentos.");
    if (barbers.error) throw new Error("Não foi possível ler os barbeiros.");

    const results = await Promise.all(
      pending.data.map(async (a) => {
        const summary = await summarizeAppointment({
          serviceName: a.service_name,
          durationMin: Math.round((Date.parse(a.ends_at) - Date.parse(a.starts_at)) / 60_000),
          barberName: barbers.data.find((b) => b.id === a.barber_id)?.name ?? "barbeiro não informado",
          barberChosenByCustomer: a.barber_chosen_by_customer,
          day: formatDayLong(data.date),
          startTime: formatTime(a.starts_at),
          endTime: formatTime(a.ends_at),
          price: formatPrice(a.price_cents),
        });
        if (summary === null) return false;
        const { error } = await supabase.from("appointments").update({ ai_summary: summary }).eq("id", a.id);
        if (error) console.error("saving appointment summary failed", error.code, error.message);
        return !error;
      }),
    );
    return { written: results.filter(Boolean).length, failed: results.filter((r) => !r).length };
  });
