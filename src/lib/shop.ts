// FALLBACK DE DESENVOLVIMENTO — não usar em produção. Os dados reais vêm da tabela public.shops via shop_for_host.
// DADOS DE EXEMPLO — troque tudo aqui pelos dados reais da barbearia.
// Serviços, barbeiros e horários de funcionamento ficam no banco de dados.
import heroPhoto from "@/assets/hero-barbearia.jpg";
import teamBackdrop from "@/assets/fundo-equipe.jpg";
import marceloPhoto from "@/assets/barbeiro-marcelo.jpg";
import duduPhoto from "@/assets/barbeiro-dudu.jpg";

export const SHOP = {
  name: "Barbearia da Lagoa",
  city: "Guarapuava · PR",
  addressLine: "Rua Saldanha Marinho, 1480 — Centro",
  addressCity: "Guarapuava, PR · 85010-290",
  /** Texto usado para localizar o endereço no mapa. */
  mapQuery: "Rua Saldanha Marinho, 1480, Centro, Guarapuava, PR",
  /** Ponto do alfinete no mapa da página (latitude e longitude do endereço). */
  mapLat: -25.3945238,
  mapLng: -51.4699484,
  /** WhatsApp da barbearia, só números, com 55 + DDD. */
  whatsapp: "5542984217498",
  whatsappDisplay: "(42) 98421-7498",
  instagram: "@barbeariadalagoa",
  instagramUrl: "https://www.instagram.com/barbeariadalagoa",
  /** Foto principal (fachada ou interior). */
  heroPhoto,
  /** Foto de fundo da seção "Quem corta" (detalhe do espaço, sem pessoas). */
  teamBackdrop,
} as const;

/** Foto de cada barbeiro, pelo id do barbeiro no banco. */
export const BARBER_PHOTOS: Record<string, string> = {
  "11111111-1111-4111-8111-111111111111": marceloPhoto,
  "22222222-2222-4222-8222-222222222222": duduPhoto,
};
