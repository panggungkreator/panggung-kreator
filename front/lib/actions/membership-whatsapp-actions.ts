"use server";

import { getMembershipGroupInvite } from "@/lib/payments/membership-whatsapp";
import { createClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/service-role";

export async function getMyMembershipWhatsAppAction() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await createServiceRoleClient()
    .from("transactions")
    .select("id, member:member_id!inner(payment_status)")
    .eq("member_id", user.id)
    .eq("status", "paid")
    .eq("member.payment_status", "paid")
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[membership-whatsapp] Gagal membaca order:", error.code);
    return null;
  }

  return data ? { inviteUrl: getMembershipGroupInvite() } : null;
}
