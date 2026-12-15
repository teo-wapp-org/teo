import { describe, expect, it } from "vitest";
import {
  WhatsappTemplateSchema,
  buildTemplatePayload,
  extractTemplateVarCount,
  renderTemplateBody,
} from "./templates";

describe("whatsapp templates (#97)", () => {
  it("detecta variables {{1}}..{{n}} e interpola el texto", () => {
    const body = "Hola {{1}}, tu pedido #{{2}} está listo.";
    expect(extractTemplateVarCount(body)).toBe(2);
    expect(extractTemplateVarCount("Hola, gracias por escribirnos")).toBe(0);
    expect(renderTemplateBody(body, ["Ana", "104"])).toBe("Hola Ana, tu pedido #104 está listo.");
    expect(renderTemplateBody(body, ["Ana"])).toBe("Hola Ana, tu pedido #{{2}} está listo.");
  });

  it("construye payload compatible con whatsapp-send (outbound.ts)", () => {
    expect(buildTemplatePayload({ name: "seguimiento_pedido", language: "es" }, ["Ana", "104"])).toEqual({
      template: {
        name: "seguimiento_pedido",
        language: "es",
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: "Ana" },
              { type: "text", text: "104" },
            ],
          },
        ],
      },
    });
    expect(buildTemplatePayload({ name: "saludo_general", language: "es" }, [])).toEqual({
      template: { name: "saludo_general", language: "es" },
    });
  });

  it("valida nombres snake_case y longitudes", () => {
    const ok = WhatsappTemplateSchema.parse({
      name: "Seguimiento_Pedido",
      language: "es",
      category: "UTILITY",
      status: "APPROVED",
      body_text: "Hola {{1}}, seguimos atentos a tu consulta.",
    });
    expect(ok.name).toBe("seguimiento_pedido");
    expect(
      WhatsappTemplateSchema.safeParse({
        name: "Con Espacios",
        language: "es",
        category: "UTILITY",
        body_text: "Texto válido",
      }).success,
    ).toBe(false);
  });
});
