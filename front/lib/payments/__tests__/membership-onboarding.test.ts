import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildAdminMembershipAlertEmail } from "@/lib/email-templates/admin-membership-alert";
import {
  evaluateWhatsAppInvitePreconditions,
  triggerMembershipOnboarding,
} from "../membership-onboarding";
import type { createServiceRoleClient } from "@/lib/supabase/service-role";

function createInMemoryDeliveryDb() {
  const rows = new Map<string, Record<string, unknown>>();

  const from = vi.fn(() => {
    let filterKey = "";
    let filterChannel = "";
    return {
      select: () => ({
        eq: (col1: string, val1: string) => {
          if (col1 === "activation_key") filterKey = val1;
          return {
            eq: (col2: string, val2: string) => {
              if (col2 === "channel") filterChannel = val2;
              return {
                maybeSingle: async () => ({
                  data: rows.get(`${filterKey}::${filterChannel}`) || null,
                  error: null,
                }),
              };
            },
          };
        },
      }),
      upsert: async (row: Record<string, unknown>) => {
        rows.set(`${row.activation_key}::${row.channel}`, row);
        return { data: row, error: null };
      },
    };
  });

  return {
    supabaseAdmin: { from } as unknown as ReturnType<typeof createServiceRoleClient>,
    rows,
  };
}

describe("Fase 2 (WA-01 & WA-02) membership WhatsApp onboarding", () => {
  beforeEach(() => {
    vi.stubEnv("WHATSAPP_MEMBERSHIP_INVITE_URL", "https://chat.whatsapp.com/AbCdEf123456");
    vi.stubEnv("ADMIN_ONBOARDING_NOTIFY_EMAILS", "ops@panggungkreator.web.id");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("handles missing opt-in, invalid phone, revoked invite link, and unconfigured provider without falsely claiming sent", () => {
    expect(
      evaluateWhatsAppInvitePreconditions({
        whatsappNumber: "081234567890",
        waOptIn: false,
        inviteUrl: "https://chat.whatsapp.com/ValidCode123",
        hasOfficialProvider: true,
      }).status
    ).toBe("skipped_no_opt_in");

    expect(
      evaluateWhatsAppInvitePreconditions({
        whatsappNumber: "12345",
        waOptIn: true,
        inviteUrl: "https://chat.whatsapp.com/ValidCode123",
        hasOfficialProvider: true,
      }).status
    ).toBe("needs_followup");

    expect(
      evaluateWhatsAppInvitePreconditions({
        whatsappNumber: "081234567890",
        waOptIn: true,
        inviteUrl: null,
        hasOfficialProvider: true,
      }).status
    ).toBe("needs_followup");

    expect(
      evaluateWhatsAppInvitePreconditions({
        whatsappNumber: "081234567890",
        waOptIn: true,
        inviteUrl: "https://chat.whatsapp.com/ValidCode123",
        hasOfficialProvider: false,
      }).status
    ).toBe("not_configured");
  });

  it("records failed WA delivery when provider is down while still sending admin internal alert once", async () => {
    const db = createInMemoryDeliveryDb();
    const sendWa = vi.fn().mockResolvedValue({
      ok: false,
      status: "failed",
      messageId: null,
      error: "Provider timeout",
    });
    const sendAdminEmail = vi.fn().mockResolvedValue({ ok: true, messageId: "msg-1" });

    const res = await triggerMembershipOnboarding({
      activationKey: "tx:tx-1",
      sourceType: "membership_checkout",
      sourceReference: "ORD-123",
      memberId: "mem-1",
      memberName: "Budi Santoso",
      whatsappNumber: "081234567890",
      amount: 99000,
      waOptIn: true,
      supabaseAdmin: db.supabaseAdmin,
      sendWaImpl: sendWa,
      sendAdminEmailImpl: sendAdminEmail,
    });

    expect(res.waStatus).toBe("failed");
    expect(res.adminEmailStatus).toBe("sent");
    expect(sendWa).toHaveBeenCalledTimes(1);
    expect(sendAdminEmail).toHaveBeenCalledTimes(1);
    expect(db.rows.get("tx:tx-1::member_whatsapp")?.next_retry_at).toBeTruthy();
  });

  it("is idempotent on webhook replay: does not send duplicate WA or duplicate admin email", async () => {
    const db = createInMemoryDeliveryDb();
    const sendWa = vi.fn().mockResolvedValue({
      ok: true,
      status: "sent",
      messageId: "wa-99",
      error: null,
    });
    const sendAdminEmail = vi.fn().mockResolvedValue({ ok: true, messageId: "em-99" });

    const payload = {
      activationKey: "event:evt-ord-1",
      sourceType: "event_bundle" as const,
      sourceReference: "EVT-20261224-ABC123",
      memberId: "mem-2",
      memberName: "Siti Rahma",
      whatsappNumber: "081299998888",
      amount: 0,
      waOptIn: true,
      supabaseAdmin: db.supabaseAdmin,
      sendWaImpl: sendWa,
      sendAdminEmailImpl: sendAdminEmail,
    };

    const first = await triggerMembershipOnboarding(payload);
    const second = await triggerMembershipOnboarding(payload);

    expect(first.waStatus).toBe("sent");
    expect(first.adminEmailStatus).toBe("sent");
    expect(second.replayed).toBe(true);
    expect(sendWa).toHaveBeenCalledTimes(1);
    expect(sendAdminEmail).toHaveBeenCalledTimes(1);
  });

  it("builds internal admin email with wa.me link, origin, ref, amount, and NEVER exposes credentials or raw group invite URL", () => {
    const email = buildAdminMembershipAlertEmail({
      memberName: "Rina Kartika",
      whatsappNormalized: "6281234567890",
      sourceType: "event_bundle",
      sourceReference: "EVT-20261224-XYZ789",
      amount: 0,
      activatedAtWib: "24 Des 2026 20.00 WIB",
      waInviteStatus: "not_configured",
      waInviteError: "Kanal WA resmi belum dikonfigurasi",
      adminDashboardUrl: "https://admin.panggungkreator.web.id/payment?order=EVT-20261224-XYZ789",
    });

    expect(email.html).toContain("Rina Kartika");
    expect(email.html).toContain("https://wa.me/6281234567890");
    expect(email.html).toContain("Bundel Kelas / Workshop");
    expect(email.html).toContain("EVT-20261224-XYZ789");
    expect(email.html).toContain("Gratis (Bundel)");
    expect(email.html).not.toContain("chat.whatsapp.com");
    expect(email.html).not.toContain("Password:");
  });
});
