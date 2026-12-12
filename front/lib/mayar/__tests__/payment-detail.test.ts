import { describe, it, expect } from "vitest";
import { parsePaymentDetail } from "../payment-detail";

describe("parsePaymentDetail (QRIS-only)", () => {
  it("parses valid raw Mayar QR_CODE payload without expires_at", () => {
    const raw = {
      type: "QR_CODE",
      qr_code: {
        channel_properties: {
          qr_string: "00020101021226610016ID.CO.SHOPEE.WWW...",
        },
      },
    };

    expect(parsePaymentDetail(raw)).toEqual({
      type: "QR_CODE",
      qrString: "00020101021226610016ID.CO.SHOPEE.WWW...",
    });
  });

  it("parses valid raw Mayar QR_CODE payload with expires_at", () => {
    const raw = {
      type: "qr_code",
      qr_code: {
        channel_properties: {
          qr_string: "00020101021226610016ID.CO.MAYAR...",
          expires_at: "2026-12-12T10:00:00.000Z",
        },
      },
    };

    expect(parsePaymentDetail(raw)).toEqual({
      type: "QR_CODE",
      qrString: "00020101021226610016ID.CO.MAYAR...",
      expiresAt: "2026-12-12T10:00:00.000Z",
    });
  });

  it("re-parses already normalized object stored in DB", () => {
    const normalized = {
      type: "QR_CODE",
      qrString: "00020101021226610016ID.CO.STORED...",
      expiresAt: "2026-12-12T11:30:00.000Z",
    };

    expect(parsePaymentDetail(normalized)).toEqual(normalized);
  });

  it("returns null for empty, null, undefined, or primitive inputs", () => {
    expect(parsePaymentDetail(null)).toBeNull();
    expect(parsePaymentDetail(undefined)).toBeNull();
    expect(parsePaymentDetail({})).toBeNull();
    expect(parsePaymentDetail("QR_CODE")).toBeNull();
    expect(parsePaymentDetail([])).toBeNull();
  });

  it("returns null for non-QR_CODE payment types", () => {
    expect(
      parsePaymentDetail({
        type: "VIRTUAL_ACCOUNT",
        virtual_account: {
          channel_code: "BNI",
          channel_properties: { virtual_account_number: "123456" },
        },
      }),
    ).toBeNull();

    expect(
      parsePaymentDetail({
        type: "EWALLET",
        ewallet: { channel_code: "DANA" },
      }),
    ).toBeNull();
  });

  it("returns null when qr_string is missing, empty, or not a string", () => {
    expect(
      parsePaymentDetail({
        type: "QR_CODE",
        qr_code: { channel_properties: { qr_string: 12345 } },
      }),
    ).toBeNull();

    expect(
      parsePaymentDetail({
        type: "QR_CODE",
        qr_code: { channel_properties: { qr_string: "   " } },
      }),
    ).toBeNull();

    expect(
      parsePaymentDetail({
        type: "QR_CODE",
        qr_code: {},
      }),
    ).toBeNull();
  });
});
