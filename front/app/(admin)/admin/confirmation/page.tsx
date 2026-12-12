import { redirect } from "next/navigation";

export default function ConfirmationRedirectPage() {
  redirect("/admin/payment");
}
