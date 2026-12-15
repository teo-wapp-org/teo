import { describe, expect, it } from "vitest";
import { QUALITY_LABEL, formatMessagingLimitTier } from "./constants";

describe("whatsapp constants (#15)", () => {
  it("traduce tiers de límite de mensajería de Meta", () => {
    expect(formatMessagingLimitTier("TIER_250")).toBe("250 clientes/día");
    expect(formatMessagingLimitTier("tier_1k")).toBe("1.000 clientes/día");
    expect(formatMessagingLimitTier("TIER_10K")).toBe("10.000 clientes/día");
    expect(formatMessagingLimitTier("TIER_100K")).toBe("100.000 clientes/día");
    expect(formatMessagingLimitTier("TIER_UNLIMITED")).toBe("Ilimitado");
    expect(formatMessagingLimitTier(null)).toBe("Sin datos");
    expect(formatMessagingLimitTier("CUSTOM_TIER")).toBe("CUSTOM_TIER");
  });

  it("expone etiquetas claras de calidad del número", () => {
    expect(QUALITY_LABEL.GREEN).toBe("Alta");
    expect(QUALITY_LABEL.YELLOW).toBe("Media");
    expect(QUALITY_LABEL.RED).toBe("Baja");
  });
});
