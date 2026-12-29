import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { removeUnreferencedWorkshopImages } from "../workshop-images";

const origin = "https://workshop.supabase.co";
const photo = (name: string) => `${origin}/storage/v1/object/public/workshop-speakers/uploads/${name}`;
const poster = `${origin}/storage/v1/object/public/workshop-posters/uploads/old.webp`;

function fixture(rows: object[], error: Error | null = null) {
  const remove = vi.fn().mockResolvedValue({ data: [], error: null });
  const query = {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: rows, error }),
  };
  const client = {
    from: () => query,
    storage: {
      from: (bucket: string) => ({
        getPublicUrl: () => ({ data: { publicUrl: `${origin}/storage/v1/object/public/${bucket}/` } }),
        remove: (paths: string[]) => remove(bucket, paths),
      }),
    },
  } as unknown as SupabaseClient;
  return { client, remove };
}

describe("workshop image cleanup", () => {
  it("removes replaced workshop assets and preserves shared references and other buckets", async () => {
    const shared = photo("shared.webp");
    const { client, remove } = fixture([
      { poster_url: photo("new.webp"), speakers: [] },
      { speakers: [{ photo_url: shared.replace("/object/", "/render/image/") + "?width=200" }] },
    ]);
    await removeUnreferencedWorkshopImages(client, [
      poster, photo("removed.webp"), shared, photo("removed.webp"),
      photo("foreign.webp").replace(origin, "https://foreign.supabase.co"),
      photo("avatar.webp").replace("workshop-speakers", "member-avatars"),
    ]);

    expect(remove.mock.calls).toEqual([
      ["workshop-posters", ["uploads/old.webp"]],
      ["workshop-speakers", ["uploads/removed.webp"]],
    ]);
  });

  it("skips deletion when references cannot be verified", async () => {
    const { client, remove } = fixture([], new Error("Lookup failed"));
    await removeUnreferencedWorkshopImages(client, [poster]);
    expect(remove).not.toHaveBeenCalled();
  });
});
