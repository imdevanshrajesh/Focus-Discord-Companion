import { describe, expect, it } from "vitest";
import { formatDiscordValidationErrors } from "./client";
import {
  cleanPayloadForDiscord,
  countEmbedChars,
  countTotalEmbedChars,
  decimalToHexColor,
  hexToDecimalColor,
  isValidWebhookUrl,
  validateWebhookPayload,
} from "./validation";

describe("webhook validation & helpers", () => {
  it("validates Discord webhook URLs across stable, ptb, and canary", () => {
    expect(
      isValidWebhookUrl("https://discord.com/api/webhooks/123456789012345678/AbC_dEf-1234567890"),
    ).toBe(true);
    expect(
      isValidWebhookUrl("https://ptb.discord.com/api/webhooks/9876543210/token_1234567890"),
    ).toBe(true);
    expect(
      isValidWebhookUrl("https://canary.discord.com/api/webhooks/9876543210/token-1234567890"),
    ).toBe(true);
    expect(isValidWebhookUrl("http://discord.com/api/webhooks/123/token1234567890")).toBe(false);
    expect(isValidWebhookUrl("https://evil.com/api/webhooks/123/token1234567890")).toBe(false);
  });

  it("converts hex colors to and from Discord 24-bit decimal integers", () => {
    expect(hexToDecimalColor("#5865f2")).toBe(5793266);
    expect(hexToDecimalColor("ff00aa")).toBe(0xff00aa);
    expect(hexToDecimalColor("invalid")).toBeUndefined();
    expect(decimalToHexColor(5793266)).toBe("#5865f2");
    expect(decimalToHexColor(0)).toBe("#000000");
  });

  it("counts embed characters and flags limits over 6000", () => {
    const bigEmbed = {
      title: "A".repeat(200),
      description: "B".repeat(3500),
      footer: { text: "C".repeat(500) },
      fields: [{ name: "D".repeat(100), value: "E".repeat(900) }],
    };
    expect(countEmbedChars(bigEmbed)).toBe(5200);
    expect(countTotalEmbedChars([bigEmbed, { description: "F".repeat(900) }])).toBe(6100);

    const summary = validateWebhookPayload({
      content: "x".repeat(2001),
      embeds: [bigEmbed, { description: "F".repeat(900) }],
    });
    expect(summary.errors.some((e) => e.includes("2000"))).toBe(true);
    expect(summary.errors.some((e) => e.includes("6000"))).toBe(true);
  });

  it("strips empty optional strings when cleaning payload for Discord", () => {
    const cleaned = cleanPayloadForDiscord({
      username: "   ",
      avatar_url: "",
      content: "Hello",
      embeds: [
        {
          title: "Card",
          url: "",
          author: { name: "", url: "https://example.com" },
          footer: { text: "" },
          image: { url: "" },
        },
      ],
    });
    expect(cleaned).toEqual({
      content: "Hello",
      embeds: [{ title: "Card" }],
    });
  });

  it("flattens nested Discord field validation errors", () => {
    const lines = formatDiscordValidationErrors({
      embeds: {
        "0": {
          url: {
            _errors: [{ code: "URL_TYPE_INVALID_URL", message: "Not a well formed URL." }],
          },
        },
      },
    });
    expect(lines).toEqual(["embeds.0.url: Not a well formed URL."]);
  });
});
