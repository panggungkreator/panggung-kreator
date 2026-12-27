import React from "react";
import { notFound, redirect } from "next/navigation";
import { getPackageAction, getPackagesAction } from "@/lib/actions/package-actions";
import { getCheckoutEnabledSettingAction } from "@/lib/actions/settings-actions";
import { getCheckoutPricingAction } from "@/lib/actions/checkout-actions";
import { publicPageMetadata } from "@/lib/seo";
import { resolveRegistrationEntry } from "./checkout-state";
import CheckoutClient from "./CheckoutClient";

export const metadata = publicPageMetadata(
  "/registration",
  "Daftar Membership",
  "Daftar membership Panggung Kreator, periksa rincian total resmi, dan selesaikan pembayaran dengan aman."
);

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ packageId?: string; ref?: string; referral?: string }>;
}) {
  const resolvedParams = await searchParams;
  const entry = await resolveRegistrationEntry(resolvedParams, {
    getCheckoutEnabled: getCheckoutEnabledSettingAction,
    getPackage: getPackageAction,
    getPackages: getPackagesAction,
    getPricing: (packageId) => getCheckoutPricingAction(packageId),
  });

  if (entry.kind === "not_found") {
    notFound();
  }

  if (entry.kind === "redirect_home") {
    redirect("/");
  }

  return (
    <CheckoutClient
      selectedPackage={entry.selectedPackage}
      initialQuote={entry.initialQuote}
      initialReferralParam={entry.initialReferralParam}
    />
  );
}
