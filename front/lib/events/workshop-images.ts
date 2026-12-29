import type { PostgrestResponse, SupabaseClient } from "@supabase/supabase-js";
import { deleteStorageFiles } from "@/lib/supabase/storage-cleanup";

const imageColumns = "poster_url, speakers";

type EventImages = {
  poster_url?: string | null;
  speakers?: { photo_url?: string | null }[] | null;
};

export async function saveWithWorkshopImages<T extends EventImages, Result>(
  client: SupabaseClient,
  registration: T,
  drafts: ReadonlyMap<string, File>,
  save: (registration: T) => Promise<Result>,
): Promise<Result> {
  const attemptedUrls: string[] = [];
  const upload = async (url: string, bucket: "workshop-posters" | "workshop-speakers") => {
    if (!url.startsWith("blob:")) return url;
    const file = drafts.get(url);
    if (!file) throw new Error("Pilih ulang gambar workshop sebelum menyimpan.");

    const storage = client.storage.from(bucket);
    const extension = file.type === "image/png" ? "png" : file.type === "image/jpeg" ? "jpg" : "webp";
    const path = `uploads/${crypto.randomUUID()}.${extension}`;
    const { data: { publicUrl } } = storage.getPublicUrl(path);
    attemptedUrls.push(publicUrl);
    const { error } = await storage.upload(path, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type || "image/webp",
    });
    if (error) throw new Error(error.message);
    return publicUrl;
  };

  try {
    const posterUrl = await upload(registration.poster_url || "", "workshop-posters");
    const speakers = [];
    for (const speaker of registration.speakers || []) {
      const photoUrl = await upload(speaker.photo_url || "", "workshop-speakers");
      speakers.push({ ...speaker, photo_url: photoUrl });
    }

    return await save({ ...registration, poster_url: posterUrl || null, speakers });
  } catch (error) {
    await removeUnreferencedWorkshopImages(client, attemptedUrls);
    throw error;
  }
}

function imageUrls(row: EventImages) {
  const speakers = Array.isArray(row.speakers) ? row.speakers : [];
  return [row.poster_url, ...speakers.map((speaker) => speaker?.photo_url)];
}

export async function readWorkshopImageUrls(client: SupabaseClient, eventId: string) {
  const { data, error } = await client.from("event_registration_settings")
    .select(imageColumns)
    .eq("event_id", eventId)
    .maybeSingle();
  if (error) throw error;
  return data ? imageUrls(data) : [];
}

export async function removeUnreferencedWorkshopImages(
  client: SupabaseClient,
  previousUrls: Awaited<ReturnType<typeof readWorkshopImageUrls>>,
) {
  if (!previousUrls.some(Boolean)) return;

  try {
    const origin = new URL(client.storage.from("workshop-posters").getPublicUrl("").data.publicUrl).origin;
    const objectUrl = (raw?: string | null) => {
      if (!raw) return null;
      try {
        const url = new URL(raw);
        const match = /^\/storage\/v1\/(?:object\/(?:public|sign)|render\/image\/public)\/(workshop-(?:posters|speakers))\/(.+)$/.exec(url.pathname);
        if (url.origin !== origin || !match) return null;
        return `${origin}/storage/v1/object/public/${match[1]}/${encodeURI(decodeURIComponent(match[2])).replace(/[?,#]/g, encodeURIComponent)}`;
      } catch {
        return null;
      }
    };

    const candidates = new Set(previousUrls.map(objectUrl).filter((url) => url !== null));
    const pageSize = 500;
    let lastId: string | null = null;
    while (candidates.size > 0) {
      const page = client.from("event_registration_settings")
        .select(`event_id, ${imageColumns}`)
        .order("event_id")
        .limit(pageSize);
      const result: PostgrestResponse<EventImages & { event_id: string }> =
        await (lastId ? page.gt("event_id", lastId) : page);
      if (result.error) throw result.error;
      const rows: (EventImages & { event_id: string })[] = result.data;
      for (const row of rows) {
        for (const raw of imageUrls(row)) {
          const url = objectUrl(raw);
          if (url) candidates.delete(url);
        }
      }
      if (rows.length < pageSize) break;
      lastId = rows[rows.length - 1].event_id;
    }

    // shortcut: the reference check and Storage deletion are separate requests, serialize them if the app adds shared image assignment.
    await deleteStorageFiles(client, [...candidates]);
  } catch (error) {
    console.warn("[workshop-images] Gagal memeriksa atau membersihkan gambar lama:", error);
  }
}
