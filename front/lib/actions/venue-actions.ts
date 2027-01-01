"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { checkPermission } from "@/lib/check-permission";
import { syncDualOperation } from "@/lib/supabase/dual-sync";
import { revalidatePath } from "next/cache";

export async function saveVenueAction(
  data: {
    name: string;
    address: string;
    city: string;
    description: string;
    capacity: number;
    contact_name: string;
    contact_wa: string;
    latitude?: number;
    longitude?: number;
    photo_urls?: string[];
    order_index?: number;
  },
  id?: string
) {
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
  if (!session) return { success: false, error: "Tidak diotorisasi" };

  const permissionType = id ? "edit" : "create";
  const hasAccess = await checkPermission("venue", permissionType);
  if (!hasAccess) {
    return {
      success: false,
      error: `Akses ditolak: Anda tidak memiliki izin untuk ${id ? "mengedit" : "menambah"} venue.`,
    };
  }

  const payload = {
    name: data.name.trim(),
    address: data.address.trim(),
    city: data.city.trim(),
    description: data.description?.trim() || "",
    capacity: data.capacity || 0,
    contact_name: data.contact_name?.trim() || "",
    contact_wa: data.contact_wa?.trim() || "",
    latitude: data.latitude || 0,
    longitude: data.longitude || 0,
    photo_urls: data.photo_urls || [],
    order_index: data.order_index ?? 0,
  };

  const { error } = await syncDualOperation(async (client) => {
    if (id) {
      const { error: err } = await client
        .from("venues")
        .update(payload)
        .eq("id", id);
      if (err) throw err;
    } else {
      const { error: err } = await client
        .from("venues")
        .insert([payload]);
      if (err) throw err;
    }
    return true;
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Log admin activity
  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: id ? "UPDATE" : "CREATE",
      module: "Venue",
      targetId: id || null,
      description: `${id ? "Memperbarui" : "Menambahkan"} venue: "${data.name}" (${data.city})`,
      oldData: null,
      newData: payload,
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log venue:", logErr);
  }

  revalidatePath("/admin/venue");
  return { success: true };
}

export async function deleteVenueAction(id: string) {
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
  if (!session) return { success: false, error: "Tidak diotorisasi" };

  const hasAccess = await checkPermission("venue", "delete");
  if (!hasAccess) {
    return {
      success: false,
      error: "Akses ditolak: Anda tidak memiliki izin untuk menghapus venue.",
    };
  }

  // Get venue info before delete
  const { data: venueToDelete } = await supabase
    .from("venues")
    .select("id, name, city")
    .eq("id", id)
    .maybeSingle();

  const { error } = await syncDualOperation(async (client) => {
    const { error: err } = await client
      .from("venues")
      .delete()
      .eq("id", id);
    if (err) throw err;
    return true;
  });

  if (error) {
    return { success: false, error: error.message };
  }

  // Log admin activity
  try {
    const { logAdminActivity } = await import("@/lib/actions/log-actions");
    await logAdminActivity({
      adminId: session.user.id,
      action: "DELETE",
      module: "Venue",
      targetId: id,
      description: `Menghapus venue: "${venueToDelete?.name || id}"`,
      oldData: venueToDelete,
      newData: null,
    });
  } catch (logErr) {
    console.warn("Notice: Gagal mencatat log delete venue:", logErr);
  }

  revalidatePath("/admin/venue");
  return { success: true };
}

/**
 * Memastikan venue tersimpan di tabel `venues`.
 * Jika sudah ada, memperbarui timestamp `last_used_at`.
 * Jika belum ada, otomatis menyimpannya ke kedua database (Dev & Prod).
 */
export async function ensureVenueExistsAction(locationStr: string) {
  if (!locationStr || !locationStr.trim()) {
    return { success: false, error: "Lokasi tidak boleh kosong." };
  }

  const trimmed = locationStr.trim();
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

  // Prevent address being identical to name
  if (address.toLowerCase() === name.toLowerCase()) {
    address = "";
  }

  const todayDate = new Date().toISOString().split("T")[0];

  const { devResult, error } = await syncDualOperation(async (client) => {
    // 1. Cek apakah venue dengan nama serupa sudah ada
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

    // 2. Jika belum ada, buat entri venue baru
    const { data: inserted, error: insertErr } = await client
      .from("venues")
      .insert([
        {
          name,
          address: address || "",
          city: "Bandung",
          description: "Ditambahkan otomatis dari pembuatan acara",
          last_used_at: todayDate,
          use_count: 1,
        },
      ])
      .select("id, name, address, use_count")
      .single();

    if (insertErr) throw insertErr;
    return inserted;
  });

  if (error) {
    console.warn("ensureVenueExistsAction warning:", error);
  }

  revalidatePath("/admin/venue");
  return { success: true, venue: devResult };
}

export interface GeocodeResult {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

function extractCoordsFromMapsUrl(rawUrl: string): { latitude: number; longitude: number } | null {
  const patterns = [
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|query)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
  ];
  for (const pattern of patterns) {
    const match = rawUrl.match(pattern);
    if (match) {
      const latitude = Number(match[1]);
      const longitude = Number(match[2]);
      if (
        Number.isFinite(latitude) &&
        Math.abs(latitude) <= 90 &&
        Number.isFinite(longitude) &&
        Math.abs(longitude) <= 180
      ) {
        return { latitude, longitude };
      }
    }
  }
  return null;
}

export async function geocodeLocationAction(query: string): Promise<{
  success: boolean;
  results: GeocodeResult[];
  error?: string;
}> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { success: false, results: [], error: "Masukkan nama tempat atau alamat terlebih dahulu." };
  }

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
  if (!session) {
    return { success: false, results: [], error: "Tidak diotorisasi." };
  }

  // 1. Jika admin menempel tautan Google Maps (termasuk shortlink maps.app.goo.gl)
  if (/^https?:\/\//i.test(trimmed)) {
    let targetUrl = trimmed;
    let directCoords = extractCoordsFromMapsUrl(targetUrl);
    if (!directCoords) {
      try {
        const res = await fetch(targetUrl, {
          method: "GET",
          redirect: "follow",
          headers: { "User-Agent": "PanggungKreatorAdmin/1.0" },
        });
        targetUrl = res.url || targetUrl;
        directCoords = extractCoordsFromMapsUrl(targetUrl);
      } catch {
        // lanjut fallback
      }
    }
    if (directCoords) {
      const placeMatch = targetUrl.match(/\/maps\/place\/([^/]+)/);
      const decodedName = placeMatch
        ? decodeURIComponent(placeMatch[1].replace(/\+/g, " "))
        : "Titik Google Maps";
      return {
        success: true,
        results: [
          {
            name: decodedName,
            address: `${directCoords.latitude.toFixed(6)}, ${directCoords.longitude.toFixed(6)}`,
            latitude: directCoords.latitude,
            longitude: directCoords.longitude,
          },
        ],
      };
    }
  }

  // 2. Gunakan Google Geocoding API jika key tersedia
  const googleKey =
    process.env.GOOGLE_MAPS_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (googleKey) {
    try {
      const gRes = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(trimmed)}&region=id&language=id&key=${encodeURIComponent(googleKey)}`,
        { cache: "no-store" }
      );
      if (gRes.ok) {
        const gData = (await gRes.json()) as {
          status?: string;
          results?: Array<{
            formatted_address?: string;
            geometry?: { location?: { lat?: number; lng?: number } };
          }>;
        };
        if (gData.status === "OK" && Array.isArray(gData.results) && gData.results.length > 0) {
          const results: GeocodeResult[] = gData.results
            .slice(0, 5)
            .filter(
              (item) =>
                typeof item.geometry?.location?.lat === "number" &&
                typeof item.geometry?.location?.lng === "number"
            )
            .map((item) => {
              const formatted = item.formatted_address || trimmed;
              const shortName = formatted.split(",")[0]?.trim() || trimmed;
              return {
                name: shortName,
                address: formatted,
                latitude: item.geometry!.location!.lat!,
                longitude: item.geometry!.location!.lng!,
              };
            });
          if (results.length > 0) {
            return { success: true, results };
          }
        }
      }
    } catch {
      // fallback ke Nominatim
    }
  }

  // 3. Fallback OpenStreetMap Nominatim (gratis, tanpa API key)
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=id&limit=5&q=${encodeURIComponent(trimmed)}`,
      {
        cache: "no-store",
        headers: {
          "User-Agent": "PanggungKreatorAdmin/1.0 (https://panggungkreator.id)",
          "Accept-Language": "id,en;q=0.8",
        },
      }
    );

    if (!nomRes.ok) {
      return {
        success: false,
        results: [],
        error: "Layanan pencarian lokasi sedang sibuk. Coba lagi beberapa saat.",
      };
    }

    const nomData = (await nomRes.json()) as Array<{
      name?: string;
      display_name?: string;
      lat?: string;
      lon?: string;
    }>;

    const results: GeocodeResult[] = nomData
      .map((item) => {
        const latitude = Number(item.lat);
        const longitude = Number(item.lon);
        const display = item.display_name || trimmed;
        const name = (item.name && item.name.trim()) || display.split(",")[0]?.trim() || trimmed;
        return { name, address: display, latitude, longitude };
      })
      .filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));

    if (results.length === 0) {
      return {
        success: false,
        results: [],
        error: "Lokasi tidak ditemukan. Coba tambahkan nama jalan atau kota (mis. Bandung).",
      };
    }

    return { success: true, results };
  } catch {
    return {
      success: false,
      results: [],
      error: "Gagal terhubung ke layanan peta. Periksa koneksi internet lalu coba lagi.",
    };
  }
}

