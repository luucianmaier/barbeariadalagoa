import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { Clock, MapPin, MessageCircle } from "lucide-react";

import { BookingFlow } from "@/components/booking-flow";
import { Button } from "@/components/ui/button";
import { getShopData } from "@/lib/booking.functions";
import { formatDuration, formatHour, formatPrice } from "@/lib/schedule";
import { BARBER_PHOTOS, SHOP } from "@/lib/shop";

const shopQuery = queryOptions({ queryKey: ["shop"], queryFn: () => getShopData() });
const TITLE = `${SHOP.name} — Guarapuava | Agende seu horário`;
const DESCRIPTION =
  "Barbearia no Centro de Guarapuava. Veja serviços, preços e horários e marque seu corte pelo celular, sem fila.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shopQuery),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
  errorComponent: ({ reset }: ErrorComponentProps) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p>A página não carregou. Tenta de novo?</p>
      <Button onClick={reset}>Recarregar</Button>
    </div>
  ),
  notFoundComponent: () => <p className="p-6">Página não encontrada.</p>,
});

const WEEK = [
  [1, "Segunda"],
  [2, "Terça"],
  [3, "Quarta"],
  [4, "Quinta"],
  [5, "Sexta"],
  [6, "Sábado"],
  [0, "Domingo"],
] as const;

function Index() {
  const { data: shop } = useSuspenseQuery(shopQuery);
  const [open, setOpen] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const startBooking = (id: string | null) => {
    setServiceId(id);
    setOpen(true);
  };
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(SHOP.mapQuery)}`;

  return (
    <div className="min-h-screen pb-28">
      <header className="mx-auto flex max-w-5xl items-baseline justify-between px-5 py-4">
        <p className="font-display text-xl font-semibold tracking-tight">{SHOP.name}</p>
        <p className="text-sm text-muted-foreground">{SHOP.city}</p>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        <section className="grid gap-6 md:grid-cols-2 md:items-center md:gap-10">
          <img
            src={SHOP.heroPhoto}
            alt={`Interior da ${SHOP.name}`}
            width={1152}
            height={1440}
            fetchPriority="high"
            className="aspect-[5/4] w-full rounded-3xl object-cover md:order-2 md:aspect-[4/5]"
          />
          <div>
            <h1 className="font-display text-4xl font-semibold leading-[1.05] tracking-tight text-balance md:text-6xl">
              Marca o horário, chega e senta.
            </h1>
            <p className="mt-4 max-w-md text-lg text-muted-foreground">
              Aqui ninguém fica esperando no banco. Você escolhe o serviço e a hora pelo celular e a
              cadeira fica guardada no seu nome.
            </p>
            <div className="mt-6 hidden gap-3 md:flex">
              <Button variant="brand" className="h-12 px-8 text-base" onClick={() => startBooking(null)}>
                Agendar horário
              </Button>
            </div>
            <p className="mt-5 flex items-start gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
              <span>
                {SHOP.addressLine}
                <br />
                <a href="#onde" className="text-muted-foreground underline underline-offset-4">
                  Ver no mapa
                </a>
              </span>
            </p>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="servicos">
          <h2 id="servicos" className="font-display text-2xl font-semibold">
            Serviços e preços
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Toque num serviço para já escolher o horário.</p>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {shop.services.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => startBooking(s.id)}
                  className="grid h-full w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{s.name}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{s.description}</span>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {formatDuration(s.duration_min)}
                    </span>
                  </span>
                  <span className="shrink-0 font-display text-lg font-semibold">
                    {formatPrice(s.price_cents)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="quem">
          <h2 id="quem" className="font-display text-2xl font-semibold">
            Quem corta
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 md:max-w-xl">
            {shop.barbers.map((b) => (
              <li key={b.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                {BARBER_PHOTOS[b.id] ? (
                  <img
                    src={BARBER_PHOTOS[b.id]}
                    alt={b.name}
                    width={560}
                    height={560}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                ) : (
                  <div className="aspect-square w-full bg-brand-soft" />
                )}
                <div className="p-3">
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-sm text-muted-foreground">{b.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-14 grid gap-12 md:grid-cols-2">
          <section aria-labelledby="horarios">
            <h2 id="horarios" className="font-display text-2xl font-semibold">
              Horários
            </h2>
            <dl className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
              {WEEK.map(([weekday, label]) => {
                const windows = shop.hours.filter((h) => h.weekday === weekday);
                return (
                  <div key={weekday} className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm">
                    <dt className="font-medium">{label}</dt>
                    <dd className={windows.length ? "tabular-nums" : "text-muted-foreground"}>
                      {windows.length
                        ? windows.map((w) => `${formatHour(w.opens)} às ${formatHour(w.closes)}`).join(" · ")
                        : "Fechado"}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>

          <section id="onde" aria-labelledby="onde-titulo" className="scroll-mt-6">
            <h2 id="onde-titulo" className="font-display text-2xl font-semibold">
              Onde fica
            </h2>
            <p className="mt-4">
              {SHOP.addressLine}
              <br />
              <span className="text-muted-foreground">{SHOP.addressCity}</span>
            </p>
            <iframe
              title={`Mapa: ${SHOP.addressLine}`}
              src={`https://www.google.com/maps?q=${encodeURIComponent(SHOP.mapQuery)}&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="mt-4 aspect-[4/3] w-full rounded-2xl border border-border"
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button asChild variant="outline" className="h-11">
                <a href={mapUrl} target="_blank" rel="noreferrer">
                  <MapPin aria-hidden="true" />
                  Como chegar
                </a>
              </Button>
              <Button asChild variant="outline" className="h-11">
                <a href={`https://wa.me/${SHOP.whatsapp}`} target="_blank" rel="noreferrer">
                  <MessageCircle aria-hidden="true" />
                  WhatsApp
                </a>
              </Button>
            </div>
          </section>
        </div>
      </main>

      <footer className="mx-auto mt-16 max-w-5xl border-t border-border px-5 py-6 text-sm text-muted-foreground">
        <p>
          {SHOP.name} · {SHOP.whatsappDisplay} · {SHOP.instagram}
        </p>
        <p className="mt-1">Site de demonstração: nome, endereço, fotos e preços são de exemplo.</p>
        <Link to="/painel" className="mt-3 inline-block underline underline-offset-4">
          Painel da barbearia
        </Link>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <Button variant="brand" className="h-13 w-full text-base" onClick={() => startBooking(null)}>
          Agendar horário
        </Button>
      </div>

      <BookingFlow open={open} onOpenChange={setOpen} shop={shop} initialServiceId={serviceId} />
    </div>
  );
}
