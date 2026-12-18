import { useState } from "react";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowDown, Clock, MapPin, MessageCircle, Navigation } from "lucide-react";

import { BookingFlow } from "@/components/booking-flow";
import { Button } from "@/components/ui/button";
import { getShopData } from "@/lib/booking.functions";
import { formatDuration, formatHour, formatPrice } from "@/lib/schedule";
import heroFallback from "@/assets/hero-barbearia.jpg";
import teamFallback from "@/assets/fundo-equipe.jpg";
import { BARBER_PHOTOS } from "@/lib/shop";
import { shopIdentityQuery } from "@/lib/shop-queries";
import { cn } from "@/lib/utils";

const shopQuery = queryOptions({ queryKey: ["shop"], queryFn: () => getShopData() });
const titleFor = (name: string) => `${name} — Guarapuava | Agende seu horário`;
const DESCRIPTION =
  "Barbearia no Centro de Guarapuava. Veja serviços, preços e horários e marque seu corte pelo celular, sem fila.";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    const [identity] = await Promise.all([
      context.queryClient.ensureQueryData(shopIdentityQuery),
      context.queryClient.ensureQueryData(shopQuery),
    ]);
    return { identity };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: titleFor(loaderData?.identity.name ?? "Barbearia") },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: titleFor(loaderData?.identity.name ?? "Barbearia") },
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

const CONTACT_BUTTON =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium transition-colors duration-200 hover:border-primary/40 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden";
const FOOTER_LABEL = "text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase";
const FOOTER_LINK =
  "underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-brand";

function Index() {
  const { data: shop } = useSuspenseQuery(shopQuery);
  const { data: identity } = useSuspenseQuery(shopIdentityQuery);
  const mapEmbedUrl =
    identity.map_lat !== null && identity.map_lng !== null
      ? `https://www.openstreetmap.org/export/embed.html?bbox=${identity.map_lng - 0.006}%2C${identity.map_lat - 0.004}%2C${identity.map_lng + 0.006}%2C${identity.map_lat + 0.004}&layer=mapnik&marker=${identity.map_lat}%2C${identity.map_lng}`
      : null;
  const [open, setOpen] = useState(false);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const startBooking = (id: string | null) => {
    setServiceId(id);
    setOpen(true);
  };
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(identity.map_query)}`;

  return (
    <div className="min-h-screen pb-28">
      <header className="mx-auto max-w-5xl px-5">
        <div className="flex items-baseline justify-between gap-4 border-b border-border py-5 md:grid md:grid-cols-[1fr_auto_1fr]">
          <p className="font-display text-xl font-semibold tracking-tight">{identity.name}</p>
          <nav aria-label="Principal" className="hidden items-baseline gap-8 text-sm md:flex">
            <a href="#servicos" className="text-muted-foreground transition-colors hover:text-foreground">
              Serviços
            </a>
            <a href="#quem" className="text-muted-foreground transition-colors hover:text-foreground">
              Equipe
            </a>
            <button
              type="button"
              onClick={() => startBooking(null)}
              className="font-medium underline decoration-brand decoration-2 underline-offset-[6px] transition-colors hover:text-primary"
            >
              Agendar
            </button>
          </nav>
          <p className="text-sm text-muted-foreground md:text-right">{identity.city}</p>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5">
        <section className="grid gap-8 pt-6 md:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] md:items-center md:gap-14 md:pt-12">
          <figure className="md:order-2">
            <img
              src={identity.hero_photo_url ?? heroFallback}
              alt={`Interior da ${identity.name}`}
              width={1152}
              height={1440}
              fetchPriority="high"
              className="aspect-[5/4] w-full rounded-3xl object-cover md:aspect-[4/5]"
            />
            <figcaption className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px w-8 shrink-0 bg-border" aria-hidden="true" />
              Atendimento com hora marcada · Centro, Guarapuava
            </figcaption>
          </figure>
          <div>
            <h1>
              <span className="flex items-center gap-2.5 font-sans text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
                <span className="size-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                Barbearia em Guarapuava · Sem fila
              </span>
              <span className="mt-5 block max-w-[13ch] font-display text-[2.75rem] font-semibold leading-[1.04] tracking-tight text-balance md:text-[4rem]">
                Marca o horário, chega e senta.
              </span>
            </h1>
            <p className="mt-5 max-w-[26rem] text-lg leading-relaxed text-muted-foreground">
              Escolhe o serviço, o barbeiro e a hora pelo celular, em poucos toques. A confirmação
              sai na hora e a cadeira fica guardada no seu nome.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Button
                variant="brand"
                className="hidden h-12 rounded-full px-8 text-base shadow-none md:inline-flex"
                onClick={() => startBooking(null)}
              >
                Agendar horário
              </Button>
              <a
                href="#servicos"
                className="group inline-flex items-center gap-2 text-sm font-medium underline decoration-border underline-offset-[6px] transition-colors hover:decoration-foreground"
              >
                Ver serviços e valores
                <ArrowDown
                  className="size-4 text-muted-foreground transition-transform group-hover:translate-y-0.5"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </a>
            </div>
            <p className="mt-9 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 border-t border-border pt-5 text-sm">
              <MapPin className="mt-0.5 size-4 text-brand" strokeWidth={1.5} aria-hidden="true" />
              <span className="min-w-0">
                {identity.address_line}
                <br />
                <a
                  href="#onde"
                  className="text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground"
                >
                  Ver no mapa
                </a>
              </span>
            </p>
          </div>
        </section>

        <section className="mt-14" aria-labelledby="servicos">
          <h2 id="servicos" className="scroll-mt-8 font-display text-2xl font-semibold">
            Serviços e preços
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Toque num serviço para já escolher o horário.</p>
          <ul className="mt-5 grid gap-2.5 md:grid-cols-2">
            {shop.services.map((s) => {
              const selected = serviceId === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => startBooking(s.id)}
                    className={cn(
                      "grid h-full w-full grid-cols-[minmax(0,1fr)_auto] content-start items-baseline gap-x-4 rounded-xl border px-4 py-3.5 text-left transition-colors active:bg-secondary",
                      selected
                        ? "border-primary bg-brand-soft/45"
                        : "border-border bg-card hover:border-primary/50",
                    )}
                  >
                    <span className="min-w-0 text-[1.0625rem] font-semibold leading-snug">{s.name}</span>
                    <span className="shrink-0 font-display text-lg font-semibold tabular-nums">
                      {formatPrice(s.price_cents)}
                    </span>
                    <span className="col-span-2 mt-1 text-sm leading-snug text-muted-foreground">
                      {s.description}
                    </span>
                    <span className="col-span-2 mt-2.5 flex items-center justify-between gap-3 text-[0.8125rem] text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
                        {formatDuration(s.duration_min)}
                      </span>
                      {selected ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                          <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                          Escolhido
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="relative isolate mt-14 overflow-clip rounded-3xl px-5 py-9 md:px-12 md:py-14"
          aria-labelledby="quem"
        >
          <img
            src={identity.team_backdrop_url ?? teamFallback}
            alt=""
            width={1600}
            height={900}
            loading="lazy"
            className="parallax-drift absolute inset-x-0 -top-[12%] -z-20 h-[124%] w-full object-cover"
          />
          <div
            className="absolute inset-0 -z-10 bg-linear-to-b from-primary/80 via-primary/60 to-primary/85"
            aria-hidden="true"
          />
          <div className="grid gap-7 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:items-end md:gap-12">
            <div className="text-primary-foreground">
              <h2 id="quem" className="scroll-mt-8 font-display text-2xl font-semibold md:text-4xl">
                Quem corta
              </h2>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-primary-foreground/80 md:text-base">
                Tem preferência? Escolhe na hora de marcar. Se não tiver, a gente te encaixa com
                quem estiver livre.
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 md:gap-4">
              {shop.barbers.map((b) => (
                <li key={b.id} className="overflow-hidden rounded-2xl bg-card">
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
                  <div className="px-3.5 py-3">
                    <p className="font-semibold leading-snug">{b.name}</p>
                    <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{b.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mt-16 grid gap-14 md:grid-cols-2 md:gap-12">
          <section aria-labelledby="horarios">
            <h2 id="horarios" className="font-display text-2xl font-semibold">
              Horários
            </h2>
            <dl className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card px-5">
              {WEEK.map(([weekday, label]) => {
                const windows = shop.hours.filter((h) => h.weekday === weekday);
                const isOpen = windows.length > 0;
                return (
                  <div
                    key={weekday}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 py-3.5 text-[0.9375rem]"
                  >
                    <dt
                      className={cn(
                        "flex items-center gap-2.5",
                        isOpen ? "font-medium" : "text-muted-foreground",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("size-1.5 shrink-0 rounded-full", isOpen ? "bg-brand" : "bg-border")}
                      />
                      {label}
                    </dt>
                    <dd className={cn("text-right tabular-nums", !isOpen && "text-muted-foreground")}>
                      {isOpen
                        ? windows.map((w) => (
                            <span key={w.opens} className="block">
                              {formatHour(w.opens)} às {formatHour(w.closes)}
                            </span>
                          ))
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
            <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
              {mapEmbedUrl ? (
                <iframe
                  title={`Mapa: ${identity.address_line}`}
                  src={mapEmbedUrl}
                  loading="lazy"
                  className="block aspect-[4/3] w-full border-0"
                />
              ) : null}
              <p className="flex items-start gap-2.5 border-t border-border px-5 py-4 text-[0.9375rem] leading-snug">
                <MapPin aria-hidden="true" strokeWidth={1.5} className="mt-0.5 size-4 shrink-0 text-brand" />
                <span>
                  {identity.address_line}
                  <span className="block text-muted-foreground">{identity.address_city}</span>
                </span>
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <a href={mapUrl} target="_blank" rel="noreferrer" className={CONTACT_BUTTON}>
                <Navigation aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0" />
                Como chegar
              </a>
              <a
                href={`https://wa.me/${identity.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className={CONTACT_BUTTON}
              >
                <MessageCircle aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0" />
                WhatsApp
              </a>
            </div>
          </section>
        </div>
      </main>

      <footer className="mx-auto mt-20 max-w-5xl px-5">
        <div className="grid gap-10 border-t border-border py-10 text-sm md:grid-cols-[1.2fr_1fr_1fr] md:gap-12">
          <div>
            <p className="font-display text-xl font-semibold tracking-tight">{identity.name}</p>
            <p className="mt-2 leading-relaxed text-muted-foreground">
              {identity.address_line}
              <br />
              {identity.address_city}
            </p>
          </div>
          <div>
            <h2 className={FOOTER_LABEL}>Contato</h2>
            <ul className="mt-3 space-y-2">
              <li>
                <a
                  href={`https://wa.me/${identity.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className={FOOTER_LINK}
                >
                  WhatsApp {identity.whatsapp_display}
                </a>
              </li>
              <li>
                <a href={identity.instagram_url} target="_blank" rel="noreferrer" className={FOOTER_LINK}>
                  Instagram {identity.instagram}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h2 className={FOOTER_LABEL}>Site de demonstração</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Nome, endereço, fotos, serviços e preços desta página são de exemplo.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-t border-border py-5 text-xs text-muted-foreground">
          <p>
            {identity.name} · {identity.city}
          </p>
          <Link to="/painel" className={FOOTER_LINK}>
            Painel da barbearia
          </Link>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
        <Button variant="brand" className="h-13 w-full text-base" onClick={() => startBooking(null)}>
          Agendar horário
        </Button>
      </div>

      <BookingFlow
        open={open}
        onOpenChange={setOpen}
        shop={shop}
        shopIdentity={identity}
        initialServiceId={serviceId}
      />
    </div>
  );
}
