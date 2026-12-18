import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  createBooking,
  getAvailability,
  type BookingResult,
  type ShopIdentity,
} from "@/lib/booking.functions";
import {
  addDays,
  formatDayLong,
  formatDayParts,
  formatDuration,
  formatPrice,
  formatTime,
  maskPhone,
  normalizeWhatsapp,
  shopToday,
  weekdayOf,
} from "@/lib/schedule";
import { BARBER_PHOTOS } from "@/lib/shop";
import { cn } from "@/lib/utils";

export type ShopData = {
  services: { id: string; name: string; description: string; duration_min: number; price_cents: number }[];
  barbers: { id: string; name: string; note: string }[];
  hours: { weekday: number; opens: string; closes: string }[];
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shop: ShopData;
  shopIdentity: ShopIdentity;
  initialServiceId: string | null;
};

export function BookingFlow({ open, onOpenChange, shop, shopIdentity, initialServiceId }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto flex h-[92dvh] max-w-xl flex-col gap-0 rounded-t-3xl p-0"
      >
        {open ? (
          <Steps
            shop={shop}
            shopIdentity={shopIdentity}
            initialServiceId={initialServiceId}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const STEP_TITLES = ["O que vai ser hoje?", "Com quem?", "Que dia e que horas?", "Seu nome e WhatsApp"];
type Booked = Extract<BookingResult, { ok: true }>["booking"];

function Steps({
  shop,
  shopIdentity,
  initialServiceId,
  onClose,
}: {
  shop: ShopData;
  shopIdentity: ShopIdentity;
  initialServiceId: string | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [step, setStep] = useState(initialServiceId ? 1 : 0);
  const [serviceId, setServiceId] = useState<string | null>(initialServiceId);
  const [barberId, setBarberId] = useState<string | null>(null);
  const days = useMemo(() => {
    const today = shopToday(Date.now());
    const openWeekdays = new Set(shop.hours.map((h) => h.weekday));
    return Array.from({ length: 14 }, (_, i) => addDays(today, i)).map((date) => ({
      date,
      closed: !openWeekdays.has(weekdayOf(date)),
    }));
  }, [shop.hours]);
  const [date, setDate] = useState(() => days.find((d) => !d.closed)?.date ?? days[0]?.date ?? "");
  const [time, setTime] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [booked, setBooked] = useState<Booked | null>(null);

  const service = shop.services.find((s) => s.id === serviceId) ?? null;
  const barber = shop.barbers.find((b) => b.id === barberId) ?? null;

  const fetchSlots = useServerFn(getAvailability);
  const slotsQuery = useQuery({
    queryKey: ["availability", serviceId, barberId, date],
    queryFn: () => fetchSlots({ data: { serviceId: serviceId ?? "", barberId, date } }),
    enabled: step === 2 && serviceId !== null && date !== "",
  });

  const book = useServerFn(createBooking);
  const mutation = useMutation({
    mutationFn: () =>
      book({
        data: {
          serviceId: serviceId ?? "",
          barberId,
          date,
          time: time ?? "",
          name: name.trim(),
          whatsapp: phone,
          consent: true as const,
          ...(website ? { website } : {}),
        },
      }),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ["availability"] });
      if (result.ok) {
        setBooked(result.booking);
        return;
      }
      if (result.reason === "taken") {
        toast.error("Esse horário acabou de ser ocupado. Escolha outro.");
        setTime(null);
        setStep(2);
      } else if (result.reason === "invalid_phone") {
        toast.error("Confira o WhatsApp: precisa do DDD e do número completo.");
      } else {
        toast.error("Não deu para agendar com esses dados. Tente de novo.");
      }
    },
    onError: () => toast.error("Não consegui salvar agora. Tente de novo em instantes."),
  });

  const phoneOk = normalizeWhatsapp(phone) !== null;
  const canSubmit = name.trim().length >= 2 && phoneOk && consent && !mutation.isPending;

  if (booked) {
    const when = `${formatDayLong(date)} às ${formatTime(booked.startsAt)}`;
    const message = `Oi! Marquei pelo site: ${booked.serviceName} com ${booked.barberName}, ${when}. Meu nome é ${name.trim()}.`;
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <SheetHeader className="px-5 pt-8 text-left">
          <div className="mb-3 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-5" aria-hidden="true" />
          </div>
          <SheetTitle className="font-display text-2xl">Horário reservado</SheetTitle>
          <SheetDescription>Ele já está na agenda da barbearia. Guarde o resumo:</SheetDescription>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <dl className="divide-y divide-border rounded-2xl border border-border bg-card text-sm">
            <Row label="Serviço" value={`${booked.serviceName} · ${formatDuration(booked.durationMin)}`} />
            <Row label="Barbeiro" value={booked.barberName} />
            <Row label="Quando" value={when} />
            <Row label="Valor" value={`${formatPrice(booked.priceCents)} (paga na hora)`} />
            <Row label="Onde" value={shopIdentity.address_line} />
          </dl>
          <p className="mt-4 text-sm text-muted-foreground">
            Mande a mensagem abaixo pra gente no WhatsApp. Assim você fica com o combinado salvo na
            conversa e, se precisar desmarcar, é só avisar por lá.
          </p>
        </div>
        <div className="grid gap-2 border-t border-border p-4">
          <Button asChild variant="brand" className="h-12 text-base">
            <a
              href={`https://wa.me/${shopIdentity.whatsapp}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle aria-hidden="true" />
              Enviar confirmação no WhatsApp
            </a>
          </Button>
          <Button variant="ghost" className="h-11" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <SheetHeader className="px-5 pt-6 text-left">
        <div className="flex h-8 items-center gap-2 text-sm text-muted-foreground">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="-ml-2 inline-flex items-center gap-1 rounded-md px-2 py-1 hover:bg-secondary"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Voltar
            </button>
          ) : null}
          <span className={cn(step > 0 && "ml-auto mr-8")}>Passo {step + 1} de 4</span>
        </div>
        <SheetTitle className="font-display text-2xl">{STEP_TITLES[step]}</SheetTitle>
        <SheetDescription className={cn(step === 0 && "sr-only")}>
          {step === 0
            ? "Escolha o serviço"
            : [service?.name, step > 1 ? (barber?.name ?? "Qualquer barbeiro") : null]
                .filter(Boolean)
                .join(" · ")}
        </SheetDescription>
      </SheetHeader>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {step === 0 ? (
          <ul className="grid gap-2">
            {shop.services.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    setServiceId(s.id);
                    setTime(null);
                    setStep(1);
                  }}
                  className={cn(
                    "grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary",
                    serviceId === s.id && "border-primary bg-accent",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{s.name}</span>
                    <span className="block text-sm text-muted-foreground">
                      {formatDuration(s.duration_min)} · {s.description}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold">{formatPrice(s.price_cents)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {step === 1 ? (
          <ul className="grid gap-2">
            <li>
              <BarberOption
                selected={barberId === null}
                title="Tanto faz"
                note="Pego o primeiro horário livre da casa."
                onClick={() => {
                  setBarberId(null);
                  setTime(null);
                  setStep(2);
                }}
              />
            </li>
            {shop.barbers.map((b) => (
              <li key={b.id}>
                <BarberOption
                  selected={barberId === b.id}
                  title={b.name}
                  note={b.note}
                  photo={BARBER_PHOTOS[b.id]}
                  onClick={() => {
                    setBarberId(b.id);
                    setTime(null);
                    setStep(2);
                  }}
                />
              </li>
            ))}
          </ul>
        ) : null}

        {step === 2 ? (
          <div>
            <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2" role="group" aria-label="Dia">
              {days.map((d) => {
                const parts = formatDayParts(d.date);
                return (
                  <button
                    key={d.date}
                    type="button"
                    disabled={d.closed}
                    aria-pressed={date === d.date}
                    aria-label={`${formatDayLong(d.date)}${d.closed ? " (fechado)" : ""}`}
                    onClick={() => {
                      setDate(d.date);
                      setTime(null);
                    }}
                    className={cn(
                      "flex w-16 shrink-0 flex-col items-center rounded-2xl border border-border bg-card py-2 text-sm transition-colors",
                      date === d.date && "border-primary bg-primary text-primary-foreground",
                      d.closed && "opacity-40",
                    )}
                  >
                    <span className="text-xs capitalize">{parts.weekday}</span>
                    <span className="font-semibold">{parts.day}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-sm text-muted-foreground first-letter:uppercase">{formatDayLong(date)}</p>
            <div className="mt-3">
              {slotsQuery.isPending ? (
                <p className="text-sm text-muted-foreground">Olhando a agenda…</p>
              ) : slotsQuery.isError ? (
                <p className="text-sm text-destructive">
                  Não consegui abrir a agenda.{" "}
                  <button type="button" className="underline" onClick={() => void slotsQuery.refetch()}>
                    Tentar de novo
                  </button>
                </p>
              ) : slotsQuery.data.slots.length === 0 ? (
                <p className="rounded-2xl bg-secondary p-4 text-sm">
                  Sem horário livre nesse dia. Tenta outro dia
                  {barberId ? " ou escolha “Tanto faz” no barbeiro" : ""}.
                </p>
              ) : (
                <div className="grid grid-cols-4 gap-2" role="group" aria-label="Horário">
                  {slotsQuery.data.slots.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={time === t}
                      onClick={() => setTime(t)}
                      className={cn(
                        "h-11 rounded-xl border border-border bg-card text-sm font-medium tabular-nums transition-colors hover:border-primary",
                        time === t && "border-brand bg-brand text-brand-foreground",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <form
            id="booking-form"
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (canSubmit) mutation.mutate();
            }}
          >
            <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
              <label htmlFor="bk-website">Site</label>
              <input
                id="bk-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <div className="rounded-2xl bg-secondary p-4 text-sm">
              <p className="font-semibold">
                {service?.name} · {service ? formatPrice(service.price_cents) : ""}
              </p>
              <p className="text-muted-foreground">
                <span className="inline-block first-letter:uppercase">{formatDayLong(date)}</span> às {time} ·{" "}
                {barber?.name ?? "primeiro barbeiro livre"}
              </p>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bk-name">Nome</Label>
              <Input
                id="bk-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                autoComplete="name"
                className="h-12 bg-card text-base"
                required
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="bk-phone">WhatsApp (com DDD)</Label>
              <Input
                id="bk-phone"
                value={phone}
                onChange={(e) => setPhone(maskPhone(e.target.value))}
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="(42) 9 0000-0000"
                className="h-12 bg-card text-base"
                required
              />
            </div>
            <div className="flex items-start gap-3">
              <Checkbox
                id="bk-consent"
                checked={consent}
                onCheckedChange={(v) => setConsent(v === true)}
                className="mt-0.5 size-5"
              />
              <Label htmlFor="bk-consent" className="text-sm font-normal leading-snug text-muted-foreground">
                Pode usar meu nome e WhatsApp para confirmar e avisar sobre este horário. Não entra em
                lista de promoção e não é repassado a ninguém.
              </Label>
            </div>
          </form>
        ) : null}
      </div>

      {step === 2 ? (
        <div className="border-t border-border p-4">
          <Button variant="brand" className="h-12 w-full text-base" disabled={!time} onClick={() => setStep(3)}>
            {time ? `Continuar com ${time}` : "Escolha um horário"}
          </Button>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="border-t border-border p-4">
          <Button
            type="submit"
            form="booking-form"
            variant="brand"
            className="h-12 w-full text-base"
            disabled={!canSubmit}
          >
            {mutation.isPending ? "Reservando…" : "Confirmar agendamento"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 px-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium first-letter:uppercase">{value}</dd>
    </div>
  );
}

function BarberOption({
  selected,
  title,
  note,
  photo,
  onClick,
}: {
  selected: boolean;
  title: string;
  note: string;
  photo?: string | undefined;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:border-primary",
        selected && "border-primary bg-accent",
      )}
    >
      {photo ? (
        <img src={photo} alt="" width={56} height={56} className="size-14 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-brand-soft font-display text-lg">
          ?
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{note}</span>
      </span>
    </button>
  );
}
