import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";

export type AppointmentFacts = {
  serviceName: string;
  durationMin: number;
  barberName: string;
  barberChosenByCustomer: boolean;
  day: string;
  startTime: string;
  endTime: string;
  price: string;
};

const INSTRUCTIONS = [
  "Você escreve o resumo de um agendamento para o dono de uma barbearia ler no painel.",
  "Escreva uma única frase curta em português do Brasil, em tom direto, sem saudação e sem emoji.",
  "A frase precisa dizer o serviço, o barbeiro e o dia com o horário.",
  "Use só os dados recebidos; não invente nada e não cite dados do cliente.",
].join(" ");

/** Resumo de um agendamento (serviço, barbeiro, horário). null quando a IA não respondeu. */
export async function summarizeAppointment(facts: AppointmentFacts): Promise<string | null> {
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6.1-sol",
      instructions: INSTRUCTIONS,
      reasoning: { effort: "low" },
      input: [
        `Serviço: ${facts.serviceName} (${facts.durationMin} min, ${facts.price})`,
        `Barbeiro: ${facts.barberName}${facts.barberChosenByCustomer ? " (escolhido pelo cliente)" : " (encaixe, cliente sem preferência)"}`,
        `Dia: ${facts.day}`,
        `Horário: das ${facts.startTime} às ${facts.endTime}`,
      ].join("\n"),
    });
    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }
    const summary = text.replace(/\s+/g, " ").trim().slice(0, 280);
    return summary === "" ? null : summary;
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("appointment summary failed", JSON.stringify(error.toJSON()));
      return null;
    }
    throw error;
  }
}
