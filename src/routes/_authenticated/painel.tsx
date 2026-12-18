import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { summarizeDay } from "@/lib/panel.functions";
import {
  addDays,
  dayStartMs,
  formatDayLong,
  formatPrice,
  formatTime,
  SHOP_UTC_OFFSET,
  shopToday,
} from "@/lib/schedule";
import { shopIdentityQuery } from "@/lib/shop-queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/painel")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shopIdentityQuery),
  head: ({ loaderData }) => ({
    meta: [
      { title: `Painel — ${loaderData?.name ?? "Barbearia"}` },
      { name: "description", content: "Agenda do dia, cancelamentos e bloqueios de horário." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: `Painel — ${loaderData?.name ?? "Barbearia"}` },
      { property: "og:description", content: "Agenda do dia, cancelamentos e bloqueios de horário." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Painel,
  errorComponent: ({ reset }: ErrorComponentProps) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p>O painel não carregou. Tenta de novo?</p>
      <Button onClick={reset}>Recarregar</Button>
    </div>
  ),
  notFoundComponent: () => <p className="p-6">Página não encontrada.</p>,
});

function Painel() {
  const { userEmail } = Route.useRouteContext();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const { data: shopIdentity } = useSuspenseQuery(shopIdentityQuery);

  const owner = useQuery({
    queryKey: ["panel", "owner"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("claim_owner");
      if (error) throw error;
      return data;
    },
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="mx-auto min-h-screen max-w-2xl px-4 pb-16">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-4">
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-semibold">Painel · {shopIdentity.name}</p>
          <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/">Ver site</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            Sair
          </Button>
        </div>
      </header>

      {owner.isPending ? (
        <p className="py-10 text-muted-foreground">Abrindo a agenda…</p>
      ) : owner.isError ? (
        <p className="py-10 text-destructive">Não consegui verificar o acesso. Recarregue a página.</p>
      ) : owner.data ? (
        <Agenda />
      ) : (
        <div className="mt-10 rounded-2xl border border-border bg-card p-6">
          <h1 className="font-display text-2xl font-semibold">Esta conta não tem acesso</h1>
          <p className="mt-2 text-muted-foreground">
            O painel é liberado só para o e-mail do dono. Saia e entre com a conta certa.
          </p>
          <Button className="mt-4" onClick={() => void signOut()}>
            Sair e trocar de conta
          </Button>
        </div>
      )}
    </div>
  );
}

function Agenda() {
  const queryClient = useQueryClient();
  const { data: shopIdentity } = useSuspenseQuery(shopIdentityQuery);
  const [date, setDate] = useState(() => shopToday(Date.now()));
  const from = new Date(dayStartMs(date)).toISOString();
  const to = new Date(dayStartMs(date) + 86_400_000).toISOString();

  const barbers = useQuery({
    queryKey: ["panel", "barbers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("barbers").select("id, name").order("sort_order");
      if (error) throw error;
      return data;
    },
  });
  const barberName = (id: string | null) =>
    id === null ? "Barbearia inteira" : (barbers.data?.find((b) => b.id === id)?.name ?? "—");

  const day = useQuery({
    queryKey: ["panel", "day", date],
    queryFn: async () => {
      const [appointments, blocks] = await Promise.all([
        supabase
          .from("appointments")
          .select(
            "id, starts_at, ends_at, service_name, price_cents, customer_name, customer_whatsapp, status, barber_id, ai_summary",
          )
          .gte("starts_at", from)
          .lt("starts_at", to)
          .order("starts_at"),
        supabase
          .from("time_blocks")
          .select("id, starts_at, ends_at, reason, barber_id")
          .lt("starts_at", to)
          .gt("ends_at", from)
          .order("starts_at"),
      ]);
      if (appointments.error) throw appointments.error;
      if (blocks.error) throw blocks.error;
      return { appointments: appointments.data, blocks: blocks.data };
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["panel", "day"] });

  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("appointments")
        .update({ status: "cancelled", cancelled_at: now, updated_at: now })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Agendamento cancelado. O horário voltou a ficar livre.");
      void refresh();
    },
    onError: () => toast.error("Não consegui cancelar. Tente de novo."),
  });

  const removeBlock = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("time_blocks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Bloqueio removido.");
      void refresh();
    },
    onError: () => toast.error("Não consegui remover. Tente de novo."),
  });

  const confirmed = day.data?.appointments.filter((a) => a.status === "confirmed") ?? [];

  // Resumo por IA: pede só para agendamentos sem resumo, e cada um no máximo uma vez por visita.
  const runSummaries = useServerFn(summarizeDay);
  const summarize = useMutation({
    mutationFn: (d: string) => runSummaries({ data: { date: d } }),
    onSuccess: (result) => {
      if (result.written > 0) void refresh();
    },
  });
  const askedIds = useRef(new Set<string>());
  const missingIds = confirmed.filter((a) => a.ai_summary === null).map((a) => a.id);
  const toAsk = missingIds.filter((id) => !askedIds.current.has(id));
  const toAskKey = toAsk.join(",");
  const startSummaries = summarize.mutate;
  const summarizing = summarize.isPending;
  useEffect(() => {
    if (toAskKey === "" || summarizing) return;
    for (const id of toAskKey.split(",").slice(0, 6)) askedIds.current.add(id);
    startSummaries(date);
  }, [toAskKey, summarizing, date, startSummaries]);

  return (
    <main>
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-secondary p-2">
        <Button variant="ghost" size="icon" aria-label="Dia anterior" onClick={() => setDate(addDays(date, -1))}>
          <ChevronLeft />
        </Button>
        <div className="min-w-0 text-center">
          <h1 className="truncate font-display text-lg font-semibold first-letter:uppercase">{formatDayLong(date)}</h1>
          <button
            type="button"
            className="text-xs text-muted-foreground underline underline-offset-4"
            onClick={() => setDate(shopToday(Date.now()))}
          >
            Ir para hoje
          </button>
        </div>
        <Button variant="ghost" size="icon" aria-label="Próximo dia" onClick={() => setDate(addDays(date, 1))}>
          <ChevronRight />
        </Button>
      </div>

      <section className="mt-6" aria-labelledby="ag-titulo">
        <h2 id="ag-titulo" className="font-display text-xl font-semibold">
          Agendamentos{day.data ? ` (${confirmed.length})` : ""}
        </h2>
        {day.isPending ? (
          <p className="mt-3 text-sm text-muted-foreground">Carregando…</p>
        ) : day.isError ? (
          <p className="mt-3 text-sm text-destructive">Não consegui carregar a agenda deste dia.</p>
        ) : day.data.appointments.length === 0 ? (
          <p className="mt-3 rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Nada marcado neste dia.
          </p>
        ) : (
          <ul className="mt-3 grid gap-2">
            {day.data.appointments.map((a) => {
              const cancelled = a.status === "cancelled";
              const msg = `Oi, ${a.customer_name}! Aqui é da ${shopIdentity.name}. Confirmando: ${a.service_name} com ${barberName(a.barber_id)}, ${formatDayLong(date)} às ${formatTime(a.starts_at)}.`;
              return (
                <li
                  key={a.id}
                  className={cn(
                    "grid grid-cols-[4rem_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4",
                    cancelled && "opacity-60",
                  )}
                >
                  <div className="tabular-nums">
                    <p className="font-display text-lg font-semibold">{formatTime(a.starts_at)}</p>
                    <p className="text-xs text-muted-foreground">até {formatTime(a.ends_at)}</p>
                  </div>
                  <div className="min-w-0">
                    <p className={cn("truncate font-semibold", cancelled && "line-through")}>
                      {a.customer_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {a.service_name} · {barberName(a.barber_id)} · {formatPrice(a.price_cents)}
                    </p>
                    {cancelled ? null : a.ai_summary ? (
                      <p className="mt-2 border-l-2 border-brand pl-3 text-sm leading-snug">
                        <span className="sr-only">Resumo: </span>
                        {a.ai_summary}
                      </p>
                    ) : summarizing && askedIds.current.has(a.id) ? (
                      <p className="mt-2 text-sm text-muted-foreground">Escrevendo o resumo…</p>
                    ) : null}
                    {cancelled ? (
                      <p className="mt-2 text-sm font-medium text-destructive">Cancelado</p>
                    ) : (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={`https://wa.me/${a.customer_whatsapp}?text=${encodeURIComponent(msg)}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <MessageCircle aria-hidden="true" />
                            WhatsApp
                          </a>
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                              Cancelar
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Cancelar este agendamento?</AlertDialogTitle>
                              <AlertDialogDescription>
                                {a.customer_name}, {formatTime(a.starts_at)}. O horário volta a aparecer
                                livre no site. O cliente não é avisado automaticamente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Manter</AlertDialogCancel>
                              <AlertDialogAction onClick={() => cancel.mutate(a.id)}>
                                Cancelar agendamento
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="bl-titulo">
        <h2 id="bl-titulo" className="font-display text-xl font-semibold">
          Horários bloqueados
        </h2>
        {day.data && day.data.blocks.length > 0 ? (
          <ul className="mt-3 grid gap-2">
            {day.data.blocks.map((b) => (
              <li
                key={b.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-brand-soft p-4"
              >
                <div className="min-w-0">
                  <p className="font-semibold tabular-nums">
                    {formatTime(b.starts_at)} às {formatTime(b.ends_at)}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {barberName(b.barber_id)}
                    {b.reason ? ` · ${b.reason}` : ""}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => removeBlock.mutate(b.id)}>
                  Liberar
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Nenhum bloqueio neste dia.</p>
        )}
        <BlockForm date={date} barbers={barbers.data ?? []} onSaved={() => void refresh()} />
      </section>
    </main>
  );
}

function BlockForm({
  date,
  barbers,
  onSaved,
}: {
  date: string;
  barbers: { id: string; name: string }[];
  onSaved: () => void;
}) {
  const [barberId, setBarberId] = useState("");
  const [start, setStart] = useState("12:00");
  const [end, setEnd] = useState("13:30");
  const [reason, setReason] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("time_blocks").insert({
        barber_id: barberId === "" ? null : barberId,
        starts_at: new Date(`${date}T${start}:00${SHOP_UTC_OFFSET}`).toISOString(),
        ends_at: new Date(`${date}T${end}:00${SHOP_UTC_OFFSET}`).toISOString(),
        reason: reason.trim().slice(0, 120),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Horário bloqueado. Ele some do site.");
      setReason("");
      onSaved();
    },
    onError: () => toast.error("Não consegui bloquear. Confira os horários."),
  });
  const valid = start !== "" && end !== "" && end > start;

  return (
    <form
      className="mt-4 grid gap-3 rounded-2xl border border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) save.mutate();
      }}
    >
      <p className="font-semibold">Bloquear horário neste dia</p>
      <div className="grid gap-1.5">
        <Label htmlFor="bl-barber">Para quem</Label>
        <select
          id="bl-barber"
          value={barberId}
          onChange={(e) => setBarberId(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Barbearia inteira</option>
          {barbers.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="bl-start">Das</Label>
          <Input id="bl-start" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="bl-end">Até</Label>
          <Input id="bl-end" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
        </div>
      </div>
      <button
        type="button"
        className="justify-self-start text-sm text-muted-foreground underline underline-offset-4"
        onClick={() => {
          setStart("00:00");
          setEnd("23:59");
        }}
      >
        Marcar o dia inteiro
      </button>
      <div className="grid gap-1.5">
        <Label htmlFor="bl-reason">Motivo (opcional)</Label>
        <Input
          id="bl-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={120}
          placeholder="Ex.: médico, feriado, curso"
        />
      </div>
      {!valid ? <p className="text-sm text-destructive">O fim precisa ser depois do início.</p> : null}
      <Button type="submit" disabled={!valid || save.isPending}>
        {save.isPending ? "Bloqueando…" : "Bloquear"}
      </Button>
    </form>
  );
}
