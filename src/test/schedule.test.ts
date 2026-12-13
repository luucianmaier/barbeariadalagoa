import { describe, expect, it } from "vitest";
import { computeSlots, dayStartMs, normalizeWhatsapp, type Busy } from "@/lib/schedule";

const date = "2027-01-05"; // terça
const hours = [
  { weekday: 2, opens: "09:00:00", closes: "12:00:00" },
  { weekday: 2, opens: "13:30:00", closes: "19:00:00" },
];
const now = dayStartMs("2027-01-01");
const at = (time: string) => Date.parse(`${date}T${time}:00-03:00`);
const times = (durationMin: number, barberIds: string[], busy: Busy[] = [], d = date) =>
  computeSlots({ date: d, durationMin, hours, barberIds, busy, now }).map((s) => s.time);

describe("horários livres", () => {
  it("respeita a duração do serviço dentro do expediente", () => {
    const t30 = times(30, ["a"]);
    expect(t30[0]).toBe("09:00");
    expect(t30).toContain("11:30");
    expect(t30).not.toContain("12:00");
    const t60 = times(60, ["a"]);
    expect(t60).toContain("11:00");
    expect(t60).not.toContain("11:30"); // passaria do almoço
    expect(t60.at(-1)).toBe("18:00");
  });

  it("bloqueia horários que batem com um agendamento do mesmo barbeiro", () => {
    const busy = [{ barberId: "a", start: at("10:00"), end: at("10:30") }];
    expect(times(30, ["a"], busy)).not.toContain("10:00");
    expect(times(30, ["a"], busy)).toContain("10:30");
    expect(times(60, ["a"], busy)).not.toContain("09:30");
    expect(times(60, ["a"], busy)).not.toContain("10:00");
  });

  it("sem preferência de barbeiro, o horário continua livre se outro barbeiro pode", () => {
    const busy = [{ barberId: "a", start: at("10:00"), end: at("10:30") }];
    const slot = computeSlots({ date, durationMin: 30, hours, barberIds: ["a", "b"], busy, now }).find(
      (s) => s.time === "10:00",
    );
    expect(slot?.barberIds).toEqual(["b"]);
  });

  it("bloqueio da barbearia inteira tira o horário de todos", () => {
    const busy = [{ barberId: null, start: at("13:30"), end: at("15:00") }];
    const t = times(30, ["a", "b"], busy);
    expect(t).not.toContain("13:30");
    expect(t).not.toContain("14:30");
    expect(t).toContain("15:00");
  });

  it("não oferece horário em dia fechado nem no passado", () => {
    expect(times(30, ["a"], [], "2027-01-04")).toEqual([]); // segunda
    const late = computeSlots({ date, durationMin: 30, hours, barberIds: ["a"], busy: [], now: at("10:10") });
    expect(late[0]?.time).toBe("11:30"); // 1h de antecedência
  });
});

describe("WhatsApp", () => {
  it("aceita celular com DDD e recusa número incompleto", () => {
    expect(normalizeWhatsapp("(42) 99912-3456")).toBe("5542999123456");
    expect(normalizeWhatsapp("+55 42 99912-3456")).toBe("5542999123456");
    expect(normalizeWhatsapp("99912-3456")).toBeNull();
  });
});
