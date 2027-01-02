import type { SupabaseClient } from "@supabase/supabase-js";
import { getDevClient, getProdClient } from "@/lib/supabase/dual-sync";

export interface EventWriteClients {
  primary: SupabaseClient;
  secondary?: SupabaseClient | null;
}

export interface EventWriteInput {
  title: string;
  description?: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time?: string | null;
  location: string;
  capacity?: number;
  is_published?: boolean;
  created_by?: string;
  registration_enabled?: boolean;
  skipVenueAutoSave?: boolean;
}

export type EventWriteMode = "local" | "dual";

const EVENT_TYPE_COLORS = [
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

export function normalizeEventTypeSlug(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "lainnya"
  );
}

export function formatEventTypeName(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.includes("_")) {
    return trimmed
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function getDefaultEventWriteClients(): EventWriteClients {
  return {
    primary: getDevClient(),
    secondary: getProdClient(),
  };
}

export async function ensureEventTypeOnClient(
  client: SupabaseClient,
  nameOrValue: string
) {
  const raw = nameOrValue?.trim();
  if (!raw) return null;

  const value = normalizeEventTypeSlug(raw);
  const name = formatEventTypeName(raw);

  const { data: existing } = await client
    .from("event_types")
    .select("id, name, value, color")
    .or(`value.eq.${value},name.ilike.${name}`)
    .limit(1)
    .maybeSingle();

  if (existing) {
    return existing;
  }

  const randomColor =
    EVENT_TYPE_COLORS[Math.floor(Math.random() * EVENT_TYPE_COLORS.length)];

  const { data: inserted, error: insErr } = await client
    .from("event_types")
    .insert([{ name, value, color: randomColor }])
    .select("id, name, value, color")
    .single();

  if (insErr) throw insErr;
  return inserted;
}

export async function ensureVenueOnClient(
  client: SupabaseClient,
  locationStr: string
) {
  const trimmed = locationStr?.trim();
  if (!trimmed) return null;

  let name = trimmed;
  let address = "";

  if (trimmed.includes(" - ")) {
    const parts = trimmed.split(" - ");
    name = parts[0].trim();
    address = parts.slice(1).join(" - ").trim();
  } else if (trimmed.includes(", ")) {
    const parts = trimmed.split(", ");
    name = parts[0].trim();
    address = parts.slice(1).join(", ").trim();
  }

  if (address.toLowerCase() === name.toLowerCase()) {
    address = "";
  }

  const todayDate = new Date().toISOString().split("T")[0];

  const { data: existingByName } = await client
    .from("venues")
    .select("id, name, address, use_count")
    .ilike("name", name)
    .limit(1)
    .maybeSingle();

  if (existingByName) {
    await client
      .from("venues")
      .update({
        last_used_at: todayDate,
        use_count: (existingByName.use_count || 0) + 1,
      })
      .eq("id", existingByName.id);
    return existingByName;
  }

  if (address) {
    const { data: existingByAddress } = await client
      .from("venues")
      .select("id, name, address, use_count")
      .ilike("address", address)
      .limit(1)
      .maybeSingle();

    if (existingByAddress) {
      await client
        .from("venues")
        .update({
          last_used_at: todayDate,
          use_count: (existingByAddress.use_count || 0) + 1,
        })
        .eq("id", existingByAddress.id);
      return existingByAddress;
    }
  }

  const { data: inserted, error: insertErr } = await client
    .from("venues")
    .insert([
      {
        name,
        address: address || "",
        city: "Bandung",
        description: "",
        capacity: 50,
        contact_name: "",
        contact_wa: "",
        latitude: 0,
        longitude: 0,
        photo_urls: [],
        order_index: 0,
        last_used_at: todayDate,
        use_count: 1,
      },
    ])
    .select("id, name, address")
    .single();

  if (insertErr) throw insertErr;
  return inserted;
}

export async function hasEventRegistrationSettings(
  client: SupabaseClient,
  eventId: string
): Promise<boolean> {
  try {
    const { data, error } = await client
      .from("event_registration_settings")
      .select("event_id")
      .eq("event_id", eventId)
      .maybeSingle();

    if (error) {
      // Tabel mungkin belum dimigrasi pada lingkungan lama; anggap belum bertiket.
      return false;
    }
    return Boolean(data);
  } catch {
    return false;
  }
}

async function runOnTargets<T>(
  mode: EventWriteMode,
  clients: EventWriteClients,
  operation: (client: SupabaseClient, isSecondary: boolean) => Promise<T>
): Promise<{ primaryResult: T; secondaryResult?: T }> {
  const primaryResult = await operation(clients.primary, false);

  let secondaryResult: T | undefined;
  if (mode === "dual" && clients.secondary) {
    try {
      secondaryResult = await operation(clients.secondary, true);
    } catch (secondaryErr) {
      console.warn(
        "[event-write] Peringatan saat sinkronisasi ke klien sekunder:",
        secondaryErr
      );
    }
  }

  return { primaryResult, secondaryResult };
}

export async function writeEventCreate(
  input: EventWriteInput,
  clients: EventWriteClients = getDefaultEventWriteClients()
) {
  const isTicketed = Boolean(input.registration_enabled);
  const mode: EventWriteMode = isTicketed ? "local" : "dual";

  const trimmedTitle = input.title.trim();
  const trimmedLocation = input.location.trim();
  const trimmedType = input.event_type.trim();
  const cleanEventType = normalizeEventTypeSlug(trimmedType);

  const payload = {
    title: trimmedTitle,
    description: input.description?.trim() || "",
    event_type: cleanEventType,
    event_date: input.event_date,
    start_time: input.start_time,
    end_time: input.end_time === "selesai" || !input.end_time ? null : input.end_time,
    location: trimmedLocation,
    capacity: input.capacity || 50,
    is_published: isTicketed
      ? (input.is_published ?? false)
      : (input.is_published ?? true),
    created_by: input.created_by,
  };

  const { primaryResult } = await runOnTargets(mode, clients, async (client) => {
    try {
      await ensureEventTypeOnClient(client, trimmedType);
    } catch (typeErr) {
      console.warn("[event-write] Gagal auto-save tipe acara:", typeErr);
    }

    if (!input.skipVenueAutoSave) {
      try {
        await ensureVenueOnClient(client, trimmedLocation);
      } catch (venueErr) {
        console.warn("[event-write] Gagal auto-save venue:", venueErr);
      }
    }

    const { data: inserted, error: err } = await client
      .from("events")
      .insert([payload])
      .select("id")
      .single();

    if (err) throw err;

    const generatedSlug =
      trimmedTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "") +
      "-" +
      (inserted.id as string).substring(0, 6);

    const galleryPayload = {
      event_id: inserted.id,
      title: trimmedTitle,
      slug: generatedSlug,
      category: cleanEventType,
      event_date: input.event_date,
      hero_image_url: null,
      album_link: null,
      description: null,
      is_published: false,
      display_order: 0,
    };

    const { error: galleryErr } = await client
      .from("gallery_albums")
      .insert([galleryPayload]);

    if (galleryErr) {
      console.warn("[event-write] Gagal otomatis membuat galeri untuk event:", galleryErr);
    }

    return inserted;
  });

  return {
    eventId: primaryResult.id as string,
    mode,
    payload,
  };
}

export async function writeEventUpdate(
  id: string,
  input: EventWriteInput,
  clients: EventWriteClients = getDefaultEventWriteClients()
) {
  const existingTicketed = await hasEventRegistrationSettings(clients.primary, id);
  const isTicketed = Boolean(input.registration_enabled) || existingTicketed;
  const mode: EventWriteMode = isTicketed ? "local" : "dual";

  const trimmedTitle = input.title.trim();
  const trimmedLocation = input.location.trim();
  const trimmedType = input.event_type.trim();
  const cleanEventType = normalizeEventTypeSlug(trimmedType);

  const payload = {
    title: trimmedTitle,
    description: input.description?.trim() || "",
    event_type: cleanEventType,
    event_date: input.event_date,
    start_time: input.start_time,
    end_time: input.end_time === "selesai" || !input.end_time ? null : input.end_time,
    location: trimmedLocation,
    capacity: input.capacity || 50,
    is_published: input.is_published ?? false,
    updated_at: new Date().toISOString(),
  };

  await runOnTargets(mode, clients, async (client) => {
    try {
      await ensureEventTypeOnClient(client, trimmedType);
    } catch (typeErr) {
      console.warn("[event-write] Gagal auto-save tipe acara:", typeErr);
    }

    if (!input.skipVenueAutoSave) {
      try {
        await ensureVenueOnClient(client, trimmedLocation);
      } catch (venueErr) {
        console.warn("[event-write] Gagal auto-save venue:", venueErr);
      }
    }

    const { error: err } = await client
      .from("events")
      .update(payload)
      .eq("id", id);

    if (err) throw err;

    try {
      await client
        .from("gallery_albums")
        .update({
          title: trimmedTitle,
          category: cleanEventType,
          event_date: input.event_date,
          updated_at: new Date().toISOString(),
        })
        .eq("event_id", id);
    } catch (syncGalErr) {
      console.warn("[event-write] Gagal sync data galeri:", syncGalErr);
    }

    return true;
  });

  return {
    mode,
    payload,
  };
}

export async function writeEventDelete(
  id: string,
  clients: EventWriteClients = getDefaultEventWriteClients()
) {
  const existingTicketed = await hasEventRegistrationSettings(clients.primary, id);
  const mode: EventWriteMode = existingTicketed ? "local" : "dual";

  await runOnTargets(mode, clients, async (client) => {
    const { error: err } = await client.from("events").delete().eq("id", id);
    if (err) throw err;
    return true;
  });

  return { mode };
}
