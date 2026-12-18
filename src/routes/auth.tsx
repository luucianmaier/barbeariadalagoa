import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, type ErrorComponentProps } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { shopIdentityQuery } from "@/lib/shop-queries";

export const Route = createFileRoute("/auth")({
  beforeLoad: async () => {
    if (typeof window === "undefined") return;
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/painel" });
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(shopIdentityQuery),
  head: ({ loaderData }) => ({
    meta: [
      { title: `Entrar no painel — ${loaderData?.name ?? "Barbearia"}` },
      { name: "description", content: "Acesso do dono à agenda da barbearia." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: `Entrar no painel — ${loaderData?.name ?? "Barbearia"}` },
      { property: "og:description", content: "Acesso do dono à agenda da barbearia." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
  errorComponent: ({ reset }: ErrorComponentProps) => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <p>A página não carregou. Tenta de novo?</p>
      <Button onClick={reset}>Recarregar</Button>
    </div>
  ),
  notFoundComponent: () => <p className="p-6">Página não encontrada.</p>,
});

function AuthPage() {
  const navigate = Route.useNavigate();
  const { data: shopIdentity } = useSuspenseQuery(shopIdentityQuery);
  const [busy, setBusy] = useState(false);

  async function signIn(provider: "google" | "lovable") {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.redirected) return;
    setBusy(false);
    if (result.error) {
      toast.error("Não foi possível entrar. Tente de novo.");
      return;
    }
    void navigate({ to: "/painel" });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6">
      <p className="font-display text-xl font-semibold">{shopIdentity.name}</p>
      <h1 className="mt-6 font-display text-3xl font-semibold">Painel da barbearia</h1>
      <p className="mt-2 text-muted-foreground">
        Área do dono para ver a agenda, cancelar e bloquear horários. Só o e-mail liberado entra.
      </p>
      <div className="mt-8 grid gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signIn("google")}
          className="h-11 gap-2.5 border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F] hover:bg-[#F2F2F2] hover:text-[#1F1F1F] [&_svg]:size-[18px]"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          Continuar com Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void signIn("lovable")}
          className="h-11 gap-2.5 px-3 text-sm font-medium"
        >
          <LovableMark className="size-[18px]" />
          Continuar com Lovable
        </Button>
      </div>
      <Link to="/" className="mt-8 text-sm text-muted-foreground underline underline-offset-4">
        Voltar para o site
      </Link>
    </main>
  );
}
