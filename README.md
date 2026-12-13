# Barbearia Modelo

Construir o conjunto mínimo de uma landing page com agendamento integrado para uma barbearia exemplo em Guarapuava (use dados e horários fictícios realistas por enquanto, com espaços claros para trocar por fotos e dados reais depois).

Siga estas regras:
1) Página única pensada para mobile, sem clichê de preto/dourado ou ícones óbvios de navalha/tesoura;
2) Fluxo de agendamento em poucos passos (serviço com duração, barbeiro opcional, data/horário bloqueando conflitos, nome e WhatsApp com aviso simples de privacidade/consentimento);
3) Painel simples para visualizar/cancelar/bloquear horários;
4) Confirmação prática inicial (ex.: resumo + link wa.me pré-preenchido) e estrutura de dados limpa para futuras integrações (Google Agenda/automação).

Gere a primeira versão agora.

Contexto combinado antes (conjunto mínimo):
- Uma página só, mobile-first: nome, foto, endereço com mapa, horários e botão fixo "Agendar".
- Agendamento próprio: serviço → barbeiro (opcional) → data e horário livre → nome e WhatsApp. Horários respeitam a duração do serviço e bloqueiam os já reservados.
- Painel mínimo para o dono: ver agendamentos do dia, cancelar, bloquear horários.
- Confirmação sem API no início: resumo + link wa.me pré-preenchido. API oficial do WhatsApp, lembretes automáticos e Google Agenda ficam para uma segunda etapa.
- Identidade própria leve: cor de destaque própria (não dourado), boa fonte de título, textos com voz de dono de barbearia, nada de frases genéricas de IA nem depoimentos inventados.
- O banco de dados do app deve ser a fonte principal da agenda, preparado para sincronizar com o Google Agenda depois.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://barbeariadalagoa.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d7d9edb8-cf6b-4a07-abbe-f16bf9dcd2f0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
