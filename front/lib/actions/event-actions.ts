"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { checkPermission } from "@/lib/check-permission";
import { getDevClient, syncDualOperation } from "@/lib/supabase/dual-sync";
import { revalidatePath } from "next/cache";
import { getPaymentFeeSettingsAction } from "@/lib/actions/settings-actions";
import { googleMapsUrl } from "@/lib/events/workshop-details";
import {
  normalizeItemFeeOverride,
} from "@/lib/payments/fee-config";
import {
  writeEventCreate,
  writeEventDelete,
  writeEventUpdate,
  hasEventRegistrationSettings,
} from "@/lib/events/event-write";
import {
  readWorkshopImageUrls,
  removeUnreferencedWorkshopImages,
} from "@/lib/events/workshop-images";
import {
  DEFAULT_OPERATIONAL_OPTIONS,
  generateEventSlug,
  getTicketPriceError,
  validatePublication,
  type DeliveryMode,
  type EventCustomQuestion,
  type EventRegistrationOptions,
  type EventPrivateAccessInput,
  type EventRegistrationStatus,
  type EventSpeaker,
  type TicketTypeInput,
} from "@/lib/events/catalog";

export interface EventRegistrationPayload {
  slug?: string;
  delivery_mode: DeliveryMode;
  poster_url?: string | null;
  poster_alt?: string | null;
  summary?: string | null;
  benefits?: string[];
  full_description?: string | null;
  speakers?: EventSpeaker[];
  location_instructions?: string | null;
  support_contact?: string | null;
  refund_policy?: string | null;
  custom_questions?: EventCustomQuestion[];
  registration_opens_at?: string | null;
  registration_closes_at?: string | null;
  includes_membership?: boolean;
  terms_version?: string;
  options?: Partial<EventRegistrationOptions>;
  ticket_types: TicketTypeInput[];
  private_access?: EventPrivateAccessInput | null;
}

export interface EventFormData {
  title: string;
  description?: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time?: string | null;
  location: string;
  capacity?: number;
  is_published?: boolean;
  registration_enabled?: boolean;
  registration?: EventRegistrationPayload | null;
}

export interface EventTypeItem {
  id: string;
  name: string;
  value: string;
  color?: string;
}

async function getSessionClient() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
      },
    }
  );
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return { supabase, session };
}

async function resolveUniqueSlug(
  desired: string,
  excludeEventId?: string
): Promise<string> {
  const client = getDevClient();
  const base = generateEventSlug(desired) || "acara";
  let candidate = base;
  let counter = 1;

  while (counter <= 20) {
    let query = client
      .from("event_registration_settings")
      .select("event_id")
      .eq("slug", candidate);

    if (excludeEventId) {
      query = query.neq("event_id", excludeEventId);
    }

    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    counter += 1;
    candidate = `${base}-${counter}`;
  }

  return `${base}-${Date.now().toString(36).slice(-4)}`;
}

async function validateRegistrationConfig(reg?: EventRegistrationPayload | null) {
  const point = reg?.options?.workshop?.coordinates;
  if (reg?.delivery_mode !== "online" && point != null && !googleMapsUrl(point)) {
    return "Koordinat Google Maps tidak valid.";
  }
  if (!reg?.ticket_types?.length) return null;
  const settings = await getPaymentFeeSettingsAction();
  for (const [index, ticket] of reg.ticket_types.entries()) {
    const error = getTicketPriceError(ticket, settings);
    if (error) return `Tiket "${ticket.name || index + 1}": ${error}`;
  }
  return null;
}

async function upsertLocalRegistrationConfig(
  eventId: string,
  title: string,
  capacity: number,
  reg: EventRegistrationPayload
) {
  const client = getDevClient();
  const slug = await resolveUniqueSlug(reg.slug?.trim() || title, eventId);

  const settingsPayload = {
    event_id: eventId,
    slug,
    delivery_mode: reg.delivery_mode || "offline",
    poster_url: reg.poster_url?.trim() || null,
    poster_alt: reg.poster_alt?.trim() || null,
    summary: reg.summary?.trim() || null,
    benefits: (reg.benefits || []).map((b) => b.trim()).filter(Boolean),
    full_description: reg.full_description?.trim() || null,
    speakers: (reg.speakers || [])
      .map((s) => ({
        name: s.name?.trim() || "",
        role: s.role?.trim() || "",
        bio: s.bio?.trim() || "",
        photo_url: s.photo_url?.trim() || "",
      }))
      .filter((s) => s.name || s.role),
    location_instructions: reg.location_instructions?.trim() || null,
    support_contact: reg.support_contact?.trim() || null,
    refund_policy: reg.refund_policy?.trim() || null,
    custom_questions: reg.custom_questions || [],
    registration_opens_at: reg.registration_opens_at || null,
    registration_closes_at: reg.registration_closes_at || null,
    includes_membership: Boolean(reg.includes_membership),
    terms_version: reg.terms_version || "v1",
    options: {
      ...DEFAULT_OPERATIONAL_OPTIONS,
      ...(reg.options || {}),
      ...(reg.options?.workshop && {
        workshop: {
          ...reg.options.workshop,
          coordinates:
            reg.delivery_mode === "online" || reg.options.workshop.locationTbd
              ? null
              : reg.options.workshop.coordinates ?? null,
        },
      }),
    },
    updated_at: new Date().toISOString(),
  };

  // Simpan private_access terpisah (hanya dapat diakses admin & service_role)
  if (reg.private_access) {
    const privatePayload = {
      event_id: eventId,
      meeting_url: reg.private_access.meeting_url?.trim() || null,
      access_instructions: reg.private_access.access_instructions?.trim() || null,
      valid_from: reg.private_access.valid_from || null,
      valid_until: reg.private_access.valid_until || null,
      updated_at: new Date().toISOString(),
    };
    const { error: paErr } = await client
      .from("event_private_access")
      .upsert(privatePayload, { onConflict: "event_id" });
    if (paErr) throw paErr;
  }

  // Sinkronisasi kategori tiket: update yang ada, insert yang baru, arsipkan yang dihapus
  const ticketList =
    reg.ticket_types && reg.ticket_types.length > 0
      ? reg.ticket_types
      : [
          {
            name: "Umum",
            price: 0,
            quota: Math.max(1, capacity || 50),
            audience: "public" as const,
            sort_order: 0,
          },
        ];

  const { data: existingTickets } = await client
    .from("event_ticket_types")
    .select("id")
    .eq("event_id", eventId)
    .is("archived_at", null);

  const existingIds = new Set((existingTickets || []).map((t) => t.id as string));
  const keptIds = new Set<string>();

  for (let i = 0; i < ticketList.length; i++) {
    const t = ticketList[i];
    const normalizedFee = normalizeItemFeeOverride({
      fee_mode: t.fee_mode,
      fee_type: t.fee_type,
      fee_value: t.fee_value,
    });
    const row = {
      event_id: eventId,
      name: t.name.trim() || "Umum",
      price: t.price,
      quota: Math.max(1, Math.round(Number(t.quota) || 1)),
      sales_start_at: t.sales_start_at || null,
      sales_end_at: t.sales_end_at || null,
      audience: t.audience || "public",
      sort_order: t.sort_order ?? i,
      archived_at: t.archived_at || null,
      fee_mode: normalizedFee.fee_mode,
      fee_type: normalizedFee.fee_type,
      fee_value: normalizedFee.fee_value,
      updated_at: new Date().toISOString(),
    };

    if (t.id && existingIds.has(t.id)) {
      keptIds.add(t.id);
      const { error: updErr } = await client
        .from("event_ticket_types")
        .update(row)
        .eq("id", t.id)
        .eq("event_id", eventId);
      if (updErr) throw updErr;
    } else {
      const { error: insErr } = await client
        .from("event_ticket_types")
        .insert([row]);
      if (insErr) throw insErr;
    }
  }

  // Arsipkan kategori yang tidak lagi ada di form (jangan hapus permanen)
  for (const oldId of existingIds) {
    if (!keptIds.has(oldId)) {
      await client
        .from("event_ticket_types")
        .update({ archived_at: new Date().toISOString() })
        .eq("id", oldId)
        .eq("event_id", eventId);
    }
  }

  const previousImages = await readWorkshopImageUrls(client, eventId);
  const { error: settingsErr } = await client
    .from("event_registration_settings")
    .upsert(settingsPayload, { onConflict: "event_id" });
  if (settingsErr) throw settingsErr;
  await removeUnreferencedWorkshopImages(client, previousImages);

  return slug;
}

/**
 * Memastikan tipe acara / tag tersimpan di tabel `event_types`.
 * Jika belum ada, otomatis menyimpannya ke kedua database (Dev & Prod) untuk event lama.
 */
export async function ensureEventTypeExistsAction(nameOrValue: string) {
  if (!nameOrValue || !nameOrValue.trim()) {
    return { success: false, error: "Tipe acara tidak boleh kosong." };
  }

  const raw = nameOrValue.trim();

  const value =
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "lainnya";

  const name = raw.includes("_")
    ? raw
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : raw.charAt(0).toUpperCase() + raw.slice(1);

  const colors = [
    "bg-amber-500",
    "bg-blue-500",
    "bg-purple-500",
    "bg-emerald-500",
    "bg-rose-500",
    "bg-indigo-500",
    "bg-sky-500",
    "bg-orange-500",
    "bg-teal-500",
    "bg-violet-500",
    "bg-pink-500",
    "bg-cyan-500",
  ];
  const randomColor = colors[Math.floor(Math.random() * colors.length)];

  const { devResult, error } = await syncDualOperation(async (client) => {
    const { data: existing } = await client
      .from("event_types")
      .select("id, name, value, color")
      .or(`value.eq.${value},name.ilike.${name}`)
      .limit(1)
      .maybeSingle();

    if (existing) {
      return existing;
    }

    const { data: inserted, error: insErr } = await client
      .from("event_types")
      .insert([{ name, value, color: randomColor }])
      .select("id, name, value, color")
      .single();

    if (insErr) throw insErr;
    return inserted;
  });

  if (error) {
    console.warn("Notice: ensureEventTypeExistsAction warning:", error);
  }

  revalidatePath("/admin/acara/create");
  revalidatePath("/admin/acara");
  return { success: true, eventType: devResult };
}

export async function createEventAction(data: EventFormData) {
  const { session } = await getSessionClient();
  if (!session) {
    return { success: false, error: "Sesi tidak ditemukan atau kedaluwarsa." };
  }

  const hasAccess = await checkPermission("acara", "create");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk membuat acara.",
    };
  }

  const trimmedTitle = data.title?.trim();
  const trimmedLocation = data.location?.trim();
  const trimmedType = data.event_type?.trim();

  if (
    !trimmedTitle ||
    !trimmedType ||
    !data.event_date ||
    !data.start_time ||
    !trimmedLocation
  ) {
    return { success: false, error: "Mohon lengkapi semua kolom wajib." };
  }

  const isTicketed = Boolean(data.registration_enabled);
  const configError = isTicketed ? await validateRegistrationConfig(data.registration) : null;
  if (configError) return { success: false, error: configError };

  try {
    const { eventId, payload } = await writeEventCreate({
      title: trimmedTitle,
      description: data.description,
      event_type: trimmedType,
      event_date: data.event_date,
      start_time: data.start_time,
      end_time: data.end_time,
      location: trimmedLocation,
      capacity: data.capacity || 50,
      // Acara bertiket selalu disimpan sebagai draf dulu (is_published = false)
      is_published: isTicketed ? false : (data.is_published ?? true),
      created_by: session.user.id,
      registration_enabled: isTicketed,
      skipVenueAutoSave:
        data.registration?.delivery_mode === "online" ||
        Boolean(data.registration?.options?.workshop?.locationTbd),
    });

    let savedSlug: string | null = null;
    if (isTicketed && data.registration) {
      savedSlug = await upsertLocalRegistrationConfig(
        eventId,
        trimmedTitle,
        data.capacity || 50,
        data.registration
      );
    }

    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: session.user.id,
        action: "CREATE",
        module: "Acara",
        targetId: eventId,
        description: `Membuat acara baru${isTicketed ? " (draf bertiket)" : ""}: "${trimmedTitle}" (${data.event_date})`,
        oldData: null,
        newData: { ...payload, registration_enabled: isTicketed, slug: savedSlug },
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log acara:", logErr);
    }

    revalidatePath("/admin/acara");
    revalidatePath("/admin/workshop");
    revalidatePath("/admin/galeri");
    revalidatePath("/galeri");
    revalidatePath("/myprofile");
    if (isTicketed) {
      revalidatePath("/acara");
    }

    return { success: true, eventId, slug: savedSlug };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal membuat acara di database.";
    console.error("[createEventAction]", err);
    return { success: false, error: msg };
  }
}

export async function updateEventAction(id: string, data: EventFormData) {
  if (!id) {
    return { success: false, error: "ID acara tidak valid." };
  }

  const { session } = await getSessionClient();
  if (!session) {
    return { success: false, error: "Sesi tidak ditemukan atau kedaluwarsa." };
  }

  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk mengedit acara.",
    };
  }

  const trimmedTitle = data.title?.trim();
  const trimmedLocation = data.location?.trim();
  const trimmedType = data.event_type?.trim();

  if (
    !trimmedTitle ||
    !trimmedType ||
    !data.event_date ||
    !data.start_time ||
    !trimmedLocation
  ) {
    return { success: false, error: "Mohon lengkapi semua kolom wajib." };
  }

  const existingTicketed = await hasEventRegistrationSettings(getDevClient(), id);
  const isTicketed = Boolean(data.registration_enabled) || existingTicketed;
  const configError = isTicketed ? await validateRegistrationConfig(data.registration) : null;
  if (configError) return { success: false, error: configError };

  try {
    const { payload } = await writeEventUpdate(id, {
      title: trimmedTitle,
      description: data.description,
      event_type: trimmedType,
      event_date: data.event_date,
      start_time: data.start_time,
      end_time: data.end_time,
      location: trimmedLocation,
      capacity: data.capacity || 50,
      is_published: data.is_published ?? false,
      registration_enabled: isTicketed,
      skipVenueAutoSave:
        data.registration?.delivery_mode === "online" ||
        Boolean(data.registration?.options?.workshop?.locationTbd),
    });

    let savedSlug: string | null = null;
    if (isTicketed && data.registration) {
      savedSlug = await upsertLocalRegistrationConfig(
        id,
        trimmedTitle,
        data.capacity || 50,
        data.registration
      );
    }

    try {
      const { logAdminActivity } = await import("@/lib/actions/log-actions");
      await logAdminActivity({
        adminId: session.user.id,
        action: "UPDATE",
        module: "Acara",
        targetId: id,
        description: `Memperbarui acara: "${trimmedTitle}" (${data.event_date})`,
        oldData: null,
        newData: { ...payload, registration_enabled: isTicketed, slug: savedSlug },
      });
    } catch (logErr) {
      console.warn("Notice: Gagal mencatat log update acara:", logErr);
    }

    revalidatePath("/admin/acara");
    revalidatePath(`/admin/acara/${id}`);
    revalidatePath("/admin/workshop");
    revalidatePath(`/admin/workshop/${id}`);
    revalidatePath(`/absensi/${id}`);
    revalidatePath("/admin/galeri");
    revalidatePath("/galeri");
    revalidatePath("/myprofile");
    revalidatePath("/acara");
    if (savedSlug) {
      revalidatePath(`/acara/${savedSlug}`);
    }

    return { success: true, slug: savedSlug };
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Gagal memperbarui acara di database.";
    console.error("[updateEventAction]", err);
    return { success: false, error: msg };
  }
}

export async function publishTicketedEventAction(eventId: string) {
  if (!eventId) {
    return { success: false, error: "ID acara tidak valid." };
  }

  const { session } = await getSessionClient();
  if (!session) {
    return { success: false, error: "Sesi tidak ditemukan atau kedaluwarsa." };
  }

  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk menerbitkan acara.",
    };
  }

  const client = getDevClient();

  const [eventRes, settingsRes, ticketsRes, privateRes] = await Promise.all([
    client.from("events").select("*").eq("id", eventId).maybeSingle(),
    client
      .from("event_registration_settings")
      .select("*")
      .eq("event_id", eventId)
      .maybeSingle(),
    client
      .from("event_ticket_types")
      .select("*")
      .eq("event_id", eventId)
      .is("archived_at", null)
      .order("sort_order", { ascending: true }),
    client
      .from("event_private_access")
      .select("*")
      .eq("event_id", eventId)
      .maybeSingle(),
  ]);

  if (!eventRes.data || !settingsRes.data) {
    return {
      success: false,
      error: "Data acara atau pengaturan pendaftaran tidak ditemukan.",
    };
  }

  const ev = eventRes.data;
  const st = settingsRes.data;

  const validationErrors = validatePublication({
    title: ev.title,
    slug: st.slug,
    delivery_mode: st.delivery_mode,
    event_date: ev.event_date,
    start_time: ev.start_time,
    end_time: ev.end_time,
    location: ev.location,
    location_instructions: st.location_instructions,
    capacity: ev.capacity,
    poster_url: st.poster_url,
    poster_alt: st.poster_alt,
    summary: st.summary,
    benefits: st.benefits || [],
    full_description: st.full_description,
    speakers: st.speakers || [],
    support_contact: st.support_contact,
    refund_policy: st.refund_policy,
    registration_opens_at: st.registration_opens_at,
    registration_closes_at: st.registration_closes_at,
    includes_membership: st.includes_membership,
    ticket_types: (ticketsRes.data || []).map((t) => ({
      id: t.id,
      name: t.name,
      price: t.price,
      quota: t.quota,
      sales_start_at: t.sales_start_at,
      sales_end_at: t.sales_end_at,
      audience: t.audience,
      sort_order: t.sort_order,
      archived_at: t.archived_at,
      fee_mode: t.fee_mode === "custom" ? "custom" : "global",
      fee_type: t.fee_type === "percentage" ? "percentage" : t.fee_type === "flat" ? "flat" : null,
      fee_value: t.fee_value !== undefined && t.fee_value !== null ? Number(t.fee_value) : null,
    })),
    private_access: privateRes.data
      ? {
          meeting_url: privateRes.data.meeting_url,
          access_instructions: privateRes.data.access_instructions,
          valid_from: privateRes.data.valid_from,
          valid_until: privateRes.data.valid_until,
        }
      : null,
  }, new Date(), await getPaymentFeeSettingsAction());

  if (validationErrors.length > 0) {
    return {
      success: false,
      error: validationErrors.map((e) => e.message).join(" "),
      validationErrors,
    };
  }

  const { error: rpcError } = await client.rpc("publish_ticketed_event", {
    p_event_id: eventId,
  });

  if (rpcError) {
    console.error("[publishTicketedEventAction]", rpcError);
    return {
      success: false,
      error: rpcError.message || "Gagal menerbitkan acara.",
    };
  }

  // Otomatis buka pendaftaran publik saat workshop diterbitkan (tetap bisa dikunci kapan saja dari modal detail)
  await client
    .from("event_registration_settings")
    .update({ allow_public_checkout: true, updated_at: new Date().toISOString() })
    .eq("event_id", eventId);

  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: "UPDATE",
      module: "Acara",
      targetId: eventId,
      description: `Menerbitkan kelas/workshop: "${ev.title}" (/acara/${st.slug})`,
      oldData: { status: st.status, is_published: ev.is_published },
      newData: { status: "published", is_published: true },
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log publikasi acara:", logErr);
  }

  revalidatePath("/admin/acara");
  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath("/admin/workshop");
  revalidatePath(`/admin/workshop/${eventId}`);
  revalidatePath("/acara");
  revalidatePath(`/acara/${st.slug}`);

  return { success: true, slug: st.slug as string };
}

export async function updateTicketedEventStatusAction(
  eventId: string,
  nextStatus: Extract<EventRegistrationStatus, "closed" | "completed" | "cancelled">,
  reason?: string
) {
  if (!eventId) {
    return { success: false, error: "ID acara tidak valid." };
  }

  const { session } = await getSessionClient();
  if (!session) {
    return { success: false, error: "Sesi tidak ditemukan atau kedaluwarsa." };
  }

  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk mengubah status acara.",
    };
  }

  if (nextStatus === "cancelled" && !reason?.trim()) {
    return {
      success: false,
      error: "Alasan pembatalan wajib diisi sebelum membatalkan acara.",
    };
  }

  const client = getDevClient();
  const { data: current } = await client
    .from("event_registration_settings")
    .select("slug, status")
    .eq("event_id", eventId)
    .maybeSingle();

  if (!current) {
    return {
      success: false,
      error: "Pengaturan pendaftaran acara tidak ditemukan.",
    };
  }

  const { error: updErr } = await client
    .from("event_registration_settings")
    .update({
      status: nextStatus,
      cancel_reason: nextStatus === "cancelled" ? reason?.trim() || null : null,
      updated_at: new Date().toISOString(),
    })
    .eq("event_id", eventId);

  if (updErr) {
    console.error("[updateTicketedEventStatusAction]", updErr);
    return {
      success: false,
      error: updErr.message || "Gagal memperbarui status acara.",
    };
  }

  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: "UPDATE",
      module: "Acara",
      targetId: eventId,
      description: `Mengubah status acara (/acara/${current.slug}) dari ${current.status} ke ${nextStatus}${reason ? `: ${reason.trim()}` : ""}`,
      oldData: { status: current.status },
      newData: { status: nextStatus, cancel_reason: reason?.trim() || null },
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log ubah status acara:", logErr);
  }

  revalidatePath("/admin/acara");
  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath("/admin/workshop");
  revalidatePath(`/admin/workshop/${eventId}`);
  revalidatePath("/acara");
  revalidatePath(`/acara/${current.slug}`);

  return { success: true };
}

export async function toggleEventPublicCheckoutAction(
  eventId: string,
  allowPublicCheckout: boolean
) {
  if (!eventId) {
    return { success: false, error: "ID acara tidak valid." };
  }

  const { session } = await getSessionClient();
  if (!session) {
    return { success: false, error: "Sesi tidak ditemukan atau kedaluwarsa." };
  }

  const hasAccess = await checkPermission("acara", "edit");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk mengubah akses pendaftaran.",
    };
  }

  const client = getDevClient();
  const { data: current } = await client
    .from("event_registration_settings")
    .select("slug, status, allow_public_checkout")
    .eq("event_id", eventId)
    .maybeSingle();

  if (!current) {
    return {
      success: false,
      error: "Pengaturan pendaftaran acara tidak ditemukan.",
    };
  }

  if (allowPublicCheckout && current.status !== "published") {
    return {
      success: false,
      error: "Terbitkan kelas terlebih dahulu sebelum membuka pendaftaran publik.",
    };
  }

  const { error: updErr } = await client
    .from("event_registration_settings")
    .update({
      allow_public_checkout: allowPublicCheckout,
      updated_at: new Date().toISOString(),
    })
    .eq("event_id", eventId);

  if (updErr) {
    console.error("[toggleEventPublicCheckoutAction]", updErr);
    return {
      success: false,
      error: updErr.message || "Gagal memperbarui status pendaftaran publik.",
    };
  }

  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: "UPDATE",
      module: "Acara",
      targetId: eventId,
      description: `${allowPublicCheckout ? "Membuka" : "Mengunci"} tombol pendaftaran publik (/acara/${current.slug})`,
      oldData: { allow_public_checkout: current.allow_public_checkout },
      newData: { allow_public_checkout: allowPublicCheckout },
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log toggle pendaftaran publik:", logErr);
  }

  revalidatePath("/admin/acara");
  revalidatePath(`/admin/acara/${eventId}`);
  revalidatePath("/admin/workshop");
  revalidatePath(`/admin/workshop/${eventId}`);
  revalidatePath("/acara");
  revalidatePath(`/acara/${current.slug}`);

  return { success: true, allowPublicCheckout };
}

export async function deleteEventAction(id: string) {
  if (!id) return { success: false, error: "ID acara tidak valid." };

  const { supabase, session } = await getSessionClient();
  if (!session) return { success: false, error: "Tidak diotorisasi." };

  const hasAccess = await checkPermission("acara", "delete");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk menghapus acara.",
    };
  }

  const { data: eventToDelete } = await supabase
    .from("events")
    .select("id, title, event_date")
    .eq("id", id)
    .maybeSingle();

  try {
    const client = getDevClient();
    const previousImages = await readWorkshopImageUrls(client, id).catch((error) => {
      console.warn("[deleteEventAction] Gagal membaca gambar acara:", error);
      return [];
    });
    await writeEventDelete(id);
    await removeUnreferencedWorkshopImages(client, previousImages);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus acara.";
    console.error("[deleteEventAction]", err);
    return { success: false, error: msg };
  }

  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: "DELETE",
      module: "Acara",
      targetId: id,
      description: `Menghapus acara: "${eventToDelete?.title || id}" (${eventToDelete?.event_date || "-"})`,
      oldData: eventToDelete,
      newData: null,
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log hapus acara:", logErr);
  }

  revalidatePath("/admin/acara");
  revalidatePath("/acara");
  return { success: true };
}
