import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { removeUnreferencedWorkshopImages, saveWithWorkshopImages } from "../workshop-images";

const origin = "https://workshop.supabase.co";
const photo = (name: string) => `${origin}/storage/v1/object/public/workshop-speakers/uploads/${name}`;
const poster = `${origin}/storage/v1/object/public/workshop-posters/uploads/old.webp`;

function fixture(rows: object[], error: Error | null = null) {
  const remove = vi.fn().mockResolvedValue({ data: [], error: null });
  const upload = vi.fn().mockResolvedValue({ error: null });
  const query = {
    select: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue({ data: rows, error }),
  };
  const client = {
    from: () => query,
    storage: {
      from: (bucket: string) => ({
        getPublicUrl: (path: string) => ({ data: { publicUrl: `${origin}/storage/v1/object/public/${bucket}/${path}` } }),
        upload: (path: string, file: File, options: object) => upload(bucket, path, file, options),
        remove: (paths: string[]) => remove(bucket, paths),
      }),
    },
  } as unknown as SupabaseClient;
  return { client, remove, upload };
}

describe("saving workshop image drafts", () => {
  it("uploads only the images in the submitted form and saves their public URLs", async () => {
    const { client, upload, remove } = fixture([]);
    const draft = new File(["image"], "poster.webp", { type: "image/webp" });
    const save = vi.fn().mockResolvedValue("event-id");
    const result = await saveWithWorkshopImages(
      client,
      { poster_url: "blob:poster", speakers: [{ photo_url: photo("existing.webp") }] },
      new Map([["blob:poster", draft], ["blob:removed", draft]]),
      save,
    );

    expect(result).toBe("event-id");
    expect(upload).toHaveBeenCalledExactlyOnceWith(
      "workshop-posters", expect.stringMatching(/^uploads\/.+\.webp$/), draft,
      expect.objectContaining({ contentType: "image/webp" }),
    );
    expect(save).toHaveBeenCalledExactlyOnceWith({
      poster_url: expect.stringContaining("/workshop-posters/uploads/"),
      speakers: [{ photo_url: photo("existing.webp") }],
    });
    expect(remove).not.toHaveBeenCalled();
  });

  it("keeps local drafts available for retry and removes unreferenced uploads if saving fails", async () => {
    const { client, upload, remove } = fixture([]);
    const draft = new File(["image"], "photo.png", { type: "image/png" });
    const drafts = new Map([["blob:photo", draft]]);
    await expect(saveWithWorkshopImages(
      client,
      { speakers: [{ photo_url: "blob:photo" }] },
      drafts,
      async () => { throw new Error("Save failed"); },
    )).rejects.toThrow("Save failed");

    expect(remove).toHaveBeenCalledExactlyOnceWith("workshop-speakers", [upload.mock.calls[0][1]]);
    expect(drafts.get("blob:photo")).toBe(draft);
  });
});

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
