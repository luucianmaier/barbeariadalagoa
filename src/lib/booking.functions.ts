import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadDay, loadShopData, loadShopIdentity, requestHost, type ShopIdentity } from "./booking.server";
import { notifyOwner } from "@lovable.dev/email-js";
import { formatDayLong, formatPrice, isBookableDate, normalizeWhatsapp } from "./schedule";

const dayInput = z.object({
  serviceId: z.string().uuid(),
  barberId: z.string().uuid().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type { ShopIdentity };

/** Dados públicos da barbearia servida no endereço do pedido. */
export const getShopIdentity = createServerFn({ method: "GET" }).handler(async () =>
  loadShopIdentity(requestHost()),
);

export const getShopData = createServerFn({ method: "GET" }).handler(async () => loadShopData(requestHost()));

export const getAvailability = createServerFn({ method: "GET" })
  .inputValidator((d) => dayInput.parse(d))
  .handler(async ({ data }) => {
    if (!isBookableDate(data.date, Date.now())) return { slots: [] as string[] };
    const day = await loadDay(data);
    return { slots: day ? day.slots.map((s) => s.time) : [] };
  });

const bookingInput = dayInput.extend({
  time: z.string().regex(/^\d{2}:\d{2}$/),
  name: z.string().trim().min(2).max(80),
  whatsapp: z.string().trim().max(25),
  consent: z.literal(true),
  /** Campo escondido: gente deixa vazio, robô preenche. */
  website: z.string().max(200).optional(),
});

export type BookingResult =
  | {
      ok: true;
      booking: {
        id: string;
        serviceName: string;
        barberName: string;
        startsAt: string;
        priceCents: number;
        durationMin: number;
      };
    }
  | { ok: false; reason: "taken" | "invalid_phone" | "invalid" };

export const createBooking = createServerFn({ method: "POST" })
  .inputValidator((d) => bookingInput.parse(d))
  .handler(async ({ data }): Promise<BookingResult> => {
    const whatsapp = normalizeWhatsapp(data.whatsapp);
    if (!whatsapp) return { ok: false, reason: "invalid_phone" };
    if (!isBookableDate(data.date, Date.now())) return { ok: false, reason: "invalid" };
    const day = await loadDay(data);
    if (!day) return { ok: false, reason: "invalid" };
    const slot = day.slots.find((s) => s.time === data.time);
    if (!slot) return { ok: false, reason: "taken" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    for (const barberId of slot.barberIds) {
      const startsAt = new Date(slot.start).toISOString();
      const { data: row, error } = await supabaseAdmin
        .from("appointments")
        .insert({
          service_id: day.service.id,
          barber_id: barberId,
          service_name: day.service.name,
          price_cents: day.service.price_cents,
          starts_at: startsAt,
          ends_at: new Date(slot.end).toISOString(),
          customer_name: data.name,
          customer_whatsapp: whatsapp,
          barber_chosen_by_customer: data.barberId !== null,
          consent_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (error) {
        if (error.code === "23P01") continue; // alguém pegou esse horário agora mesmo
        console.error("createBooking failed", error.code, error.message);
        throw new Error("Não foi possível salvar o agendamento.");
      }
      const barberName = day.barbers.find((b) => b.id === barberId)?.name ?? "";
      if (!data.website) {
        // O agendamento já está salvo; uma falha no aviso por e-mail não deve desfazer o agendamento.
        try {
          await notifyOwner(
            {
              subject: "Novo agendamento na barbearia",
              text: [
                `Serviço: ${day.service.name} (${formatPrice(day.service.price_cents)})`,
                `Barbeiro: ${barberName}${data.barberId === null ? " (cliente sem preferência)" : ""}`,
                `Quando: ${formatDayLong(data.date)} às ${data.time}`,
                `Cliente: ${data.name}`,
                `WhatsApp: +${whatsapp}`,
              ].join("\n"),
            },
            { apiKey: process.env["LOVABLE_API_KEY"], idempotencyKey: `booking-${row.id}` },
          );
        } catch (error) {
          console.error("notifyOwner failed", error);
        }
      }
      return {
        ok: true,
        booking: {
          id: row.id,
          serviceName: day.service.name,
          barberName,
          startsAt,
          priceCents: day.service.price_cents,
          durationMin: day.service.duration_min,
        },
      };
    }
    return { ok: false, reason: "taken" };
  });
