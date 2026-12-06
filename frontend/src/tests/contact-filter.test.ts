import { describe, expect, it } from "vitest";
import { redactContactDetails } from "../lib/contact-filter";

describe("redactContactDetails", () => {
  it("masks phone numbers, e-mail addresses and links before a message is shown", () => {
    const result = redactContactDetails(
      "Écris à akouvi@example.com, https://example.test ou appelle le 90 12 34 56",
    );

    expect(result.detected).toBe(true);
    expect(result.text).not.toContain("akouvi@example.com");
    expect(result.text).not.toContain("https://example.test");
    expect(result.text).not.toContain("90 12 34 56");
    expect(result.text.match(/\[contact masqué\]/g)).toHaveLength(3);
  });

  it("leaves an ordinary message unchanged", () => {
    const message = "Je serai au marché à huit heures.";
    expect(redactContactDetails(message)).toEqual({ text: message, detected: false });
  });
});
