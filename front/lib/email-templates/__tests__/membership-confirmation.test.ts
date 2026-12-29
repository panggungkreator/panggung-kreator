import { describe, expect, it } from "vitest";
import { buildMembershipConfirmationEmail } from "../membership-confirmation";

describe("membership confirmation email", () => {
  const baseInput = {
    memberName: "bakwandev",
    email: "bakwandev@gmail.com",
    username: "bakwandev463",
    password: "Panggung7978!",
    loginUrl: "https://panggungkreator.web.id/login",
    whatsappGroupUrl: "https://chat.whatsapp.com/exampleInviteCode",
  };

  it("places the WhatsApp group CTA before login credentials", () => {
    const email = buildMembershipConfirmationEmail({
      ...baseInput,
      variant: "free_registration",
    });

    const whatsappIndex = email.html.indexOf("Gabung ke Grup WhatsApp");
    const credentialsIndex = email.html.indexOf("Kredensial Login Platform");
    const loginButtonIndex = email.html.indexOf("Masuk ke Akun Saya");

    expect(whatsappIndex).toBeGreaterThan(-1);
    expect(credentialsIndex).toBeGreaterThan(-1);
    expect(loginButtonIndex).toBeGreaterThan(-1);
    expect(whatsappIndex).toBeLessThan(credentialsIndex);
    expect(credentialsIndex).toBeLessThan(loginButtonIndex);

    expect(email.html).toContain(baseInput.whatsappGroupUrl);
    expect(email.html).toContain(baseInput.email);
    expect(email.html).toContain(baseInput.username);
    expect(email.html).toContain(baseInput.password);
    expect(email.text).toContain(baseInput.whatsappGroupUrl);
  });

  it("falls back to loginUrl when WhatsApp invite URL is not configured", () => {
    const email = buildMembershipConfirmationEmail({
      ...baseInput,
      whatsappGroupUrl: null,
      variant: "manual_confirmed",
    });

    expect(email.html).toContain("Buka Akun Membership");
    expect(email.html).not.toContain("Gabung ke Grup WhatsApp");
  });

  it("escapes HTML in user-provided values", () => {
    const email = buildMembershipConfirmationEmail({
      ...baseInput,
      memberName: "<script>alert(1)</script>",
      username: "user<b>name</b>",
      variant: "auto_verified",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(email.html).toContain("user&lt;b&gt;name&lt;/b&gt;");
  });
});
