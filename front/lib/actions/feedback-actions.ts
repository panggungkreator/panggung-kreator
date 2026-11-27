"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";
import { syncDualOperation } from "@/lib/supabase/dual-sync";

export interface SubmitFeedbackPayload {
  isAnonymous: boolean;
  name: string;
  kritik: string;
  saran: string;
  ide: string;
}

export interface SubmitFeedbackResult {
  success: boolean;
  error?: string;
}

const MAX_NAME_LENGTH = 120;
const MAX_TEXT_LENGTH = 3000;

export async function submitFeedbackAction(
  payload: SubmitFeedbackPayload
): Promise<SubmitFeedbackResult> {
  try {
    const isAnonymous = Boolean(payload.isAnonymous);
    const trimmedName = (payload.name || "").trim();
    const trimmedKritik = (payload.kritik || "").trim();
    const trimmedSaran = (payload.saran || "").trim();
    const trimmedIde = (payload.ide || "").trim();

    if (!isAnonymous && !trimmedName) {
      return {
        success: false,
        error: "Nama wajib diisi jika tidak mengirim sebagai Anonymous.",
      };
    }

    if (!isAnonymous && trimmedName.length > MAX_NAME_LENGTH) {
      return {
        success: false,
        error: `Nama maksimal ${MAX_NAME_LENGTH} karakter.`,
      };
    }

    if (!trimmedKritik && !trimmedSaran && !trimmedIde) {
      return {
        success: false,
        error: "Mohon isi minimal salah satu dari Kritik, Saran, atau Ide.",
      };
    }

    if (
      trimmedKritik.length > MAX_TEXT_LENGTH ||
      trimmedSaran.length > MAX_TEXT_LENGTH ||
      trimmedIde.length > MAX_TEXT_LENGTH
    ) {
      return {
        success: false,
        error: `Setiap kolom masukan maksimal ${MAX_TEXT_LENGTH} karakter.`,
      };
    }

    const record = {
      is_anonymous: isAnonymous,
      sender_name: isAnonymous ? "Anonymous" : trimmedName,
      kritik: trimmedKritik || null,
      saran: trimmedSaran || null,
      ide: trimmedIde || null,
    };

    const { devResult } = await syncDualOperation(async (client) => {
      return await client.from("feedbacks").insert(record);
    });

    if (devResult?.error) {
      console.error("submitFeedbackAction insert error:", devResult.error);
      return {
        success: false,
        error: "Gagal menyimpan feedback. Silakan coba lagi.",
      };
    }

    revalidatePath("/admin/feedback");
    return { success: true };
  } catch (err) {
    console.error("submitFeedbackAction unexpected error:", err);
    return {
      success: false,
      error: "Terjadi kesalahan saat mengirim feedback. Silakan coba lagi.",
    };
  }
}

export async function deleteFeedbackAction(
  id: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!id) {
      return { success: false, error: "ID feedback tidak valid." };
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Sesi tidak valid. Silakan login kembali." };
    }

    const { data: member } = await supabase
      .from("members")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!member || member.role !== "admin") {
      return { success: false, error: "Akses ditolak. Hanya admin yang dapat menghapus feedback." };
    }

    const { devResult } = await syncDualOperation(async (client) => {
      return await client.from("feedbacks").delete().eq("id", id);
    });

    if (devResult?.error) {
      console.error("deleteFeedbackAction error:", devResult.error);
      return { success: false, error: "Gagal menghapus feedback." };
    }

    revalidatePath("/admin/feedback");
    return { success: true };
  } catch (err) {
    console.error("deleteFeedbackAction unexpected error:", err);
    return { success: false, error: "Terjadi kesalahan saat menghapus feedback." };
  }
}

export async function getFeedbacksAction(): Promise<{
  success: boolean;
  data?: {
    id: string;
    is_anonymous: boolean;
    sender_name: string;
    kritik: string | null;
    saran: string | null;
    ide: string | null;
    created_at: string;
  }[];
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const { data: member } = await supabase
      .from("members")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!member || member.role !== "admin") {
      return { success: false, error: "Forbidden" };
    }

    const serviceClient = createServiceRoleClient();
    const { data, error } = await serviceClient
      .from("feedbacks")
      .select("id, is_anonymous, sender_name, kritik, saran, ide, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("getFeedbacksAction error:", error);
      return { success: false, error: "Gagal memuat feedback." };
    }

    return {
      success: true,
      data: (data || []).map((row) => ({
        id: row.id,
        is_anonymous: Boolean(row.is_anonymous),
        sender_name: row.sender_name || "Anonymous",
        kritik: row.kritik || null,
        saran: row.saran || null,
        ide: row.ide || null,
        created_at: row.created_at,
      })),
    };
  } catch (err) {
    console.error("getFeedbacksAction unexpected error:", err);
    return { success: false, error: "Terjadi kesalahan saat memuat feedback." };
  }
}
