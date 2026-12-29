import { beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { setMemberMentorTagAction } from "./actions";

vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/service-role", () => ({ createServiceRoleClient: vi.fn() }));
vi.mock("@/lib/actions/log-actions", () => ({ logAdminActivity: vi.fn() }));

const adminLookup = vi.fn();
const writer = {
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
};

describe("setMemberMentorTagAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createClient).mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "signed-in-user" } } }) },
      from: () => ({ select: () => ({ eq: () => ({ maybeSingle: adminLookup }) }) }),
    } as unknown as Awaited<ReturnType<typeof createClient>>);
    vi.mocked(createServiceRoleClient).mockReturnValue({
      from: () => writer,
    } as unknown as ReturnType<typeof createServiceRoleClient>);
  });

  it("allows admins to toggle only the selected member's Mentor tag", async () => {
    adminLookup.mockResolvedValue({ data: { role: "admin" } });
    writer.maybeSingle.mockResolvedValue({ data: { is_mentor: false } });

    await expect(setMemberMentorTagAction("member-id", false)).resolves.toEqual({
      success: true,
      isMentor: false,
    });
    expect(writer.update).toHaveBeenCalledWith({ is_mentor: false });
    expect(writer.eq).toHaveBeenCalledWith("id", "member-id");
  });

  it("rejects members before opening a privileged client", async () => {
    adminLookup.mockResolvedValue({ data: { role: "member" } });

    await expect(setMemberMentorTagAction("member-id", true)).resolves.toMatchObject({
      success: false,
    });
    expect(createServiceRoleClient).not.toHaveBeenCalled();
  });
});
