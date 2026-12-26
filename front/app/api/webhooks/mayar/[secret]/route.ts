import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { checkAndSettleMayarOrder } from "@/lib/payments/settle";
import {
  checkEventPayment,
  findEventOrderIdByMayarTransactionId,
} from "@/lib/payments/event-orders";

const MAX_BODY_BYTES = 16 * 1024; // 16 KB
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 60;

// Best-effort in-memory rate limit per serverless instance
const ipHits = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT_MAX_REQUESTS;
}

function isValidSecret(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.byteLength !== b.byteLength) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ secret: string }> },
) {
  const expectedSecret = process.env.MAYAR_WEBHOOK_SECRET?.trim() || "";
  const { secret } = await context.params;

  if (!isValidSecret(secret, expectedSecret)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (isRateLimited(clientIp)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const byteLength = Buffer.byteLength(rawText, "utf8");
  if (byteLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = rawText ? JSON.parse(rawText) : {};
    payload =
      parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  // Webhook payload is treated ONLY as a hint (TR-21).
  // Never log raw payload, secret, or PII.
  const eventName =
    typeof payload.event === "string" ? payload.event : "unknown";
  if (eventName.toLowerCase() !== "payment.received") {
    return NextResponse.json({ received: true });
  }

  const data =
    payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)
      ? (payload.data as Record<string, unknown>)
      : {};
  const customerObj =
    data.customer && typeof data.customer === "object" && !Array.isArray(data.customer)
      ? (data.customer as Record<string, unknown>)
      : null;

  const hintEmail =
    typeof data.customerEmail === "string"
      ? data.customerEmail.trim().toLowerCase()
      : typeof customerObj?.email === "string"
        ? customerObj.email.trim().toLowerCase()
        : null;

  const hintAmount =
    typeof data.amount === "number" && Number.isFinite(data.amount)
      ? Math.round(data.amount)
      : typeof data.amount === "string" && /^\d+$/.test(data.amount.trim())
        ? Number.parseInt(data.amount.trim(), 10)
        : null;

  console.log(`[mayar-webhook] Received event="${eventName}"`);

  try {
    const supabaseAdmin = createServiceRoleClient();

    if (typeof data.transactionId === "string" && data.transactionId.trim()) {
      const vendorTxId = data.transactionId.trim();

      // AC-03.4: Cocokkan ID vendor pada jalur tiket acara SEBELUM early-return jalur membership
      const eventOrderId = await findEventOrderIdByMayarTransactionId(vendorTxId);
      if (eventOrderId) {
        const evtResult = await checkEventPayment(eventOrderId, "webhook");
        return evtResult.status === "paid" ||
          evtResult.status === "free" ||
          evtResult.status === "review"
          ? NextResponse.json({ received: true })
          : NextResponse.json({ received: false }, { status: 503 });
      }

      const { data: transaction, error } = await supabaseAdmin
        .from("transactions")
        .select("id")
        .eq("mayar_transaction_id", vendorTxId)
        .maybeSingle();

      if (error) {
        console.error("[mayar-webhook] DB lookup error:", error.message);
        return NextResponse.json({ received: false }, { status: 503 });
      }

      if (!transaction) return NextResponse.json({ received: true });

      const result = await checkAndSettleMayarOrder({
        orderIdOrTxId: transaction.id,
        source: "webhook",
        minGapSeconds: 0,
      });

      return result.status === "paid"
        ? NextResponse.json({ received: true })
        : NextResponse.json({ received: false }, { status: 503 });
    }

    let query = supabaseAdmin
      .from("transactions")
      .select("id, final_amount, mayar_transaction_id, members:member_id(email)")
      .eq("status", "pending")
      .not("mayar_transaction_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(10);

    if (hintAmount !== null && hintAmount > 0) {
      query = query.eq("final_amount", hintAmount);
    }

    const { data: rows, error } = await query;
    if (error) {
      console.error("[mayar-webhook] DB lookup error:", error.message);
      return NextResponse.json({ received: true }, { status: 200 });
    }

    type CandidateRow = {
      id: string;
      members?: { email?: string | null } | { email?: string | null }[] | null;
    };

    const candidates = ((rows || []) as unknown as CandidateRow[])
      .filter((row) => {
        if (!hintEmail) return true;
        const memberObj = Array.isArray(row.members) ? row.members[0] : row.members;
        const memberEmail = String(memberObj?.email || "").trim().toLowerCase();
        return memberEmail === hintEmail;
      })
      .slice(0, 5);

    for (const candidate of candidates) {
      const res = await checkAndSettleMayarOrder({
        orderIdOrTxId: candidate.id,
        source: "webhook",
        minGapSeconds: 10,
      });

      if (res.rateLimited) {
        console.warn("[mayar-webhook] Stopping candidate scan due to Mayar 429.");
        break;
      }

      if (res.status === "paid" && res.settled) {
        console.log(`[mayar-webhook] Settled tx=${candidate.id}`);
        break;
      }
    }
  } catch (err) {
    console.error("[mayar-webhook] Unexpected processing error:", err);
    return NextResponse.json({ received: false }, { status: 503 });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
