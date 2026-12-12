import React from "react";
import { getPackageAction, getPackagesAction } from "@/lib/actions/package-actions";
import { getCheckoutEnabledSettingAction } from "@/lib/actions/settings-actions";
import { getCheckoutPricingAction } from "@/lib/actions/checkout-actions";
import CheckoutClient from "./CheckoutClient";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ packageId?: string }>;
}) {
  const isCheckoutEnabled = await getCheckoutEnabledSettingAction();
  if (!isCheckoutEnabled) {
    notFound();
  }

  let selectedPackage = null;
  const resolvedParams = await searchParams;

  if (resolvedParams.packageId) {
    const { data, success } = await getPackageAction(resolvedParams.packageId);
    if (success && data) {
      selectedPackage = data;
    }
  }

  if (!selectedPackage) {
    const { data: packages, success } = await getPackagesAction();
    if (success && packages && packages.length > 0) {
      selectedPackage =
        packages.find((p: { is_default?: boolean }) => p.is_default) || packages[0];
    }
  }

  if (!selectedPackage) {
    redirect("/");
  }

  // Hitung harga paket + biaya layanan QRIS (0,7%) 100% di backend
  const pricingRes = await getCheckoutPricingAction(selectedPackage.id);

  return (
    <CheckoutClient
      selectedPackage={selectedPackage}
      initialPricing={pricingRes.success ? pricingRes.data : undefined}
    />
  );
}
