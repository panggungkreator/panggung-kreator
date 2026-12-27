"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Save,
  Loader2,
  ArrowLeft,
  AlertTriangle,
} from "lucide-react";
import {
  getAttendanceEmailSettingsAction,
  saveAttendanceEmailSettingsAction,
  getReferralCommissionSettingsAction,
  saveReferralCommissionSettingsAction,
  getTabVisibilitySettingsAction,
  saveTabVisibilitySettingsAction,
  getPaginationLimitSettingAction,
  savePaginationLimitSettingAction,
  getCheckoutEnabledSettingAction,
  saveCheckoutEnabledSettingAction,
  getPaymentFeeSettingsAction,
  savePaymentFeeSettingsAction,
  getWhatsAppGroupSettingsAction,
  saveWhatsAppGroupSettingsAction,
  getPublicPagesVisibilitySettingsAction,
  savePublicPagesVisibilitySettingsAction,
  ReferralCommissionSettings,
  TabVisibilitySettings,
  PublicPagesVisibilitySettings,
} from "@/lib/actions/settings-actions";
import {
  DEFAULT_PAYMENT_FEE_SETTINGS,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import {
  DEFAULT_ATTENDANCE_EMAIL_SETTINGS,
  type AttendanceEmailSettings,
} from "@/lib/email-templates/attendance-confirmation";
import SettingsSidebar, { TabId } from "./SettingsSidebar";
import UnsavedChangesBar from "./UnsavedChangesBar";
import GeneralPanel from "./panels/GeneralPanel";
import PublicPagesPanel from "./panels/PublicPagesPanel";
import PaymentFeePanel from "./panels/PaymentFeePanel";
import WhatsAppGroupPanel from "./panels/WhatsAppGroupPanel";
import AbsensiPanel from "./panels/AbsensiPanel";
import ReferralPanel from "./panels/ReferralPanel";
import MyProfilePanel from "./panels/MyProfilePanel";

export default function SettingsClient() {
  const [activeTab, setActiveTab] = useState<TabId>("general");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Modal confirm tab switch
  const [pendingTab, setPendingTab] = useState<TabId | null>(null);

  // Saved States (from DB)
  const [savedPaginationLimit, setSavedPaginationLimit] = useState(10);
  const [savedCheckoutEnabled, setSavedCheckoutEnabled] = useState(true);
  const [savedPaymentFee, setSavedPaymentFee] = useState<GlobalPaymentFeeSettings>(DEFAULT_PAYMENT_FEE_SETTINGS);
  const [savedWaInviteUrl, setSavedWaInviteUrl] = useState("");
  const [waEnvFallbackUrl, setWaEnvFallbackUrl] = useState<string | null>(null);
  const [savedPublicPages, setSavedPublicPages] = useState<PublicPagesVisibilitySettings>({
    page_tentang_enabled: true,
    page_acara_enabled: true,
    page_talent_enabled: true,
    page_kolaborasi_enabled: true,
    unavailable_message:
      "Mohon maaf, halaman ini sedang dalam tahap pembaruan atau sementara tidak tersedia. Silakan kembali lagi nanti.",
  });
  const [savedAttendanceEmail, setSavedAttendanceEmail] = useState<AttendanceEmailSettings>(DEFAULT_ATTENDANCE_EMAIL_SETTINGS);
  const [savedReferral, setSavedReferral] = useState<ReferralCommissionSettings>({
    mode: "flat",
    flatAmount: "10000",
    percentage: "10",
  });
  const [savedTabVis, setSavedTabVis] = useState<TabVisibilitySettings>({
    tab_attendance_enabled: true,
    tab_portfolio_enabled: true,
    tab_affiliate_enabled: true,
  });

  // Current Working States (Form)
  const [currentPaginationLimit, setCurrentPaginationLimit] = useState(10);
  const [currentCheckoutEnabled, setCurrentCheckoutEnabled] = useState(true);
  const [currentPaymentFee, setCurrentPaymentFee] = useState<GlobalPaymentFeeSettings>(DEFAULT_PAYMENT_FEE_SETTINGS);
  const [currentWaInviteUrl, setCurrentWaInviteUrl] = useState("");
  const [currentPublicPages, setCurrentPublicPages] = useState<PublicPagesVisibilitySettings>({
    page_tentang_enabled: true,
    page_acara_enabled: true,
    page_talent_enabled: true,
    page_kolaborasi_enabled: true,
    unavailable_message:
      "Mohon maaf, halaman ini sedang dalam tahap pembaruan atau sementara tidak tersedia. Silakan kembali lagi nanti.",
  });
  const [currentAttendanceEmail, setCurrentAttendanceEmail] = useState<AttendanceEmailSettings>(DEFAULT_ATTENDANCE_EMAIL_SETTINGS);
  const [currentReferral, setCurrentReferral] = useState<ReferralCommissionSettings>({
    mode: "flat",
    flatAmount: "10000",
    percentage: "10",
  });
  const [currentTabVis, setCurrentTabVis] = useState<TabVisibilitySettings>({
    tab_attendance_enabled: true,
    tab_portfolio_enabled: true,
    tab_affiliate_enabled: true,
  });

  // Fetch initial settings from DB
  useEffect(() => {
    async function loadAllSettings() {
      setIsLoading(true);
      try {
        const [paginationVal, emailVal, referralVal, tabVisVal, checkoutVal, paymentFeeVal, waGroupVal, publicPagesVal] = await Promise.all([
          getPaginationLimitSettingAction(),
          getAttendanceEmailSettingsAction(),
          getReferralCommissionSettingsAction(),
          getTabVisibilitySettingsAction(),
          getCheckoutEnabledSettingAction(),
          getPaymentFeeSettingsAction(),
          getWhatsAppGroupSettingsAction(),
          getPublicPagesVisibilitySettingsAction(),
        ]);

        setSavedPaginationLimit(paginationVal);
        setCurrentPaginationLimit(paginationVal);

        setSavedCheckoutEnabled(checkoutVal);
        setCurrentCheckoutEnabled(checkoutVal);

        setSavedPaymentFee(paymentFeeVal);
        setCurrentPaymentFee(paymentFeeVal);

        setSavedWaInviteUrl(waGroupVal.inviteUrl);
        setCurrentWaInviteUrl(waGroupVal.inviteUrl);
        setWaEnvFallbackUrl(waGroupVal.envFallbackUrl);

        setSavedPublicPages(publicPagesVal);
        setCurrentPublicPages(publicPagesVal);

        setSavedAttendanceEmail(emailVal);
        setCurrentAttendanceEmail(emailVal);

        setSavedReferral(referralVal);
        setCurrentReferral(referralVal);

        setSavedTabVis(tabVisVal);
        setCurrentTabVis(tabVisVal);
      } catch (err) {
        console.error("Error loading settings:", err);
        toast.error("Gagal memuat beberapa pengaturan sistem.");
      } finally {
        setIsLoading(false);
      }
    }
    loadAllSettings();
  }, []);

  // Check unsaved changes per tab
  const unsavedTabs = useMemo(() => {
    const isGeneralUnsaved =
      currentPaginationLimit !== savedPaginationLimit ||
      currentCheckoutEnabled !== savedCheckoutEnabled;
    const isPaymentFeeUnsaved =
      currentPaymentFee.mode !== savedPaymentFee.mode ||
      currentPaymentFee.flatAmount !== savedPaymentFee.flatAmount ||
      currentPaymentFee.percentage !== savedPaymentFee.percentage;
    const isWhatsAppGroupUnsaved =
      currentWaInviteUrl.trim() !== savedWaInviteUrl.trim();
    const isPublicPagesUnsaved =
      currentPublicPages.page_tentang_enabled !== savedPublicPages.page_tentang_enabled ||
      currentPublicPages.page_acara_enabled !== savedPublicPages.page_acara_enabled ||
      currentPublicPages.page_talent_enabled !== savedPublicPages.page_talent_enabled ||
      currentPublicPages.page_kolaborasi_enabled !== savedPublicPages.page_kolaborasi_enabled ||
      currentPublicPages.unavailable_message.trim() !== savedPublicPages.unavailable_message.trim();
    const isAbsensiUnsaved =
      currentAttendanceEmail.enabled !== savedAttendanceEmail.enabled ||
      currentAttendanceEmail.copy.subject !== savedAttendanceEmail.copy.subject ||
      currentAttendanceEmail.copy.body !== savedAttendanceEmail.copy.body;
    const isReferralUnsaved =
      currentReferral.mode !== savedReferral.mode ||
      currentReferral.flatAmount !== savedReferral.flatAmount ||
      currentReferral.percentage !== savedReferral.percentage;
    const isMyprofileUnsaved =
      currentTabVis.tab_attendance_enabled !== savedTabVis.tab_attendance_enabled ||
      currentTabVis.tab_portfolio_enabled !== savedTabVis.tab_portfolio_enabled ||
      currentTabVis.tab_affiliate_enabled !== savedTabVis.tab_affiliate_enabled;

    return {
      general: isGeneralUnsaved,
      public_pages: isPublicPagesUnsaved,
      payment_fee: isPaymentFeeUnsaved,
      whatsapp_group: isWhatsAppGroupUnsaved,
      absensi: isAbsensiUnsaved,
      referral: isReferralUnsaved,
      myprofile: isMyprofileUnsaved,
    };
  }, [
    currentPaginationLimit,
    savedPaginationLimit,
    currentCheckoutEnabled,
    savedCheckoutEnabled,
    currentPaymentFee,
    savedPaymentFee,
    currentWaInviteUrl,
    savedWaInviteUrl,
    currentPublicPages,
    savedPublicPages,
    currentAttendanceEmail,
    savedAttendanceEmail,
    currentReferral,
    savedReferral,
    currentTabVis,
    savedTabVis,
  ]);

  // Current active tab has unsaved changes?
  const hasActiveTabUnsaved = unsavedTabs[activeTab];

  // Tab switch request handler
  const handleTabSwitchRequest = (targetTab: TabId) => {
    if (targetTab === activeTab) return;

    if (hasActiveTabUnsaved) {
      setPendingTab(targetTab);
    } else {
      setActiveTab(targetTab);
    }
  };

  // Confirm tab switch (discard changes on current tab)
  const handleConfirmDiscardAndSwitch = () => {
    if (activeTab === "general") {
      setCurrentPaginationLimit(savedPaginationLimit);
      setCurrentCheckoutEnabled(savedCheckoutEnabled);
    } else if (activeTab === "public_pages") {
      setCurrentPublicPages(savedPublicPages);
    } else if (activeTab === "payment_fee") {
      setCurrentPaymentFee(savedPaymentFee);
    } else if (activeTab === "whatsapp_group") {
      setCurrentWaInviteUrl(savedWaInviteUrl);
    } else if (activeTab === "absensi") {
      setCurrentAttendanceEmail(savedAttendanceEmail);
    } else if (activeTab === "referral") {
      setCurrentReferral(savedReferral);
    } else if (activeTab === "myprofile") {
      setCurrentTabVis(savedTabVis);
    }

    if (pendingTab) {
      setActiveTab(pendingTab);
      setPendingTab(null);
    }
  };

  // Discard changes on active tab
  const handleDiscardActiveTabChanges = () => {
    if (activeTab === "general") {
      setCurrentPaginationLimit(savedPaginationLimit);
      setCurrentCheckoutEnabled(savedCheckoutEnabled);
      toast.info("Perubahan pengaturan umum dibuang.");
    } else if (activeTab === "public_pages") {
      setCurrentPublicPages(savedPublicPages);
      toast.info("Perubahan pengaturan halaman publik dibuang.");
    } else if (activeTab === "payment_fee") {
      setCurrentPaymentFee(savedPaymentFee);
      toast.info("Perubahan pengaturan biaya admin dibuang.");
    } else if (activeTab === "whatsapp_group") {
      setCurrentWaInviteUrl(savedWaInviteUrl);
      toast.info("Perubahan link grup WhatsApp dibuang.");
    } else if (activeTab === "absensi") {
      setCurrentAttendanceEmail(savedAttendanceEmail);
      toast.info("Perubahan pengaturan Absensi dibuang.");
    } else if (activeTab === "referral") {
      setCurrentReferral(savedReferral);
      toast.info("Perubahan pengaturan Referral dibuang.");
    } else if (activeTab === "myprofile") {
      setCurrentTabVis(savedTabVis);
      toast.info("Perubahan pengaturan MyProfile dibuang.");
    }
  };

  // Save changes on active tab
  const handleSaveActiveTabSettings = async () => {
    setIsSaving(true);
    try {
      if (activeTab === "general") {
        const [pagRes, checkRes] = await Promise.all([
          savePaginationLimitSettingAction(currentPaginationLimit),
          saveCheckoutEnabledSettingAction(currentCheckoutEnabled),
        ]);
        if (pagRes.success && checkRes.success) {
          setSavedPaginationLimit(currentPaginationLimit);
          setSavedCheckoutEnabled(currentCheckoutEnabled);
          toast.success("Pengaturan umum berhasil disimpan!");
        } else {
          toast.error(pagRes.error || checkRes.error || "Gagal menyimpan pengaturan umum.");
        }
      } else if (activeTab === "public_pages") {
        const res = await savePublicPagesVisibilitySettingsAction(currentPublicPages);
        if (res.success && res.settings) {
          setSavedPublicPages(res.settings);
          setCurrentPublicPages(res.settings);
          toast.success("Pengaturan visibilitas halaman publik berhasil disimpan!");
        } else {
          toast.error(res.error || "Gagal menyimpan pengaturan halaman publik.");
        }
      } else if (activeTab === "payment_fee") {
        const res = await savePaymentFeeSettingsAction(currentPaymentFee);
        if (res.success && res.settings) {
          setSavedPaymentFee(res.settings);
          setCurrentPaymentFee(res.settings);
          toast.success("Pengaturan biaya admin global berhasil disimpan!");
        } else {
          toast.error(res.error || "Gagal menyimpan pengaturan biaya admin.");
        }
      } else if (activeTab === "whatsapp_group") {
        const res = await saveWhatsAppGroupSettingsAction(currentWaInviteUrl);
        if (res.success && res.inviteUrl !== undefined) {
          setSavedWaInviteUrl(res.inviteUrl);
          setCurrentWaInviteUrl(res.inviteUrl);
          toast.success(
            res.inviteUrl
              ? "Link Grup WhatsApp Member berhasil disimpan!"
              : "Link Grup WhatsApp Member berhasil dikosongkan."
          );
        } else {
          toast.error(res.error || "Gagal menyimpan link grup WhatsApp.");
        }
      } else if (activeTab === "absensi") {
        const res = await saveAttendanceEmailSettingsAction(currentAttendanceEmail);
        if (res.success) {
          setSavedAttendanceEmail(currentAttendanceEmail);
          toast.success("Pengaturan email absensi berhasil disimpan.");
        } else {
          toast.error(res.error || "Gagal menyimpan pengaturan absensi.");
        }
      } else if (activeTab === "referral") {
        const res = await saveReferralCommissionSettingsAction(currentReferral);
        if (res.success) {
          setSavedReferral(currentReferral);
          toast.success("Pengaturan komisi referral global berhasil disimpan!");
        } else {
          toast.error(res.error || "Gagal menyimpan pengaturan referral.");
        }
      } else if (activeTab === "myprofile") {
        const res = await saveTabVisibilitySettingsAction(currentTabVis);
        if (res.success) {
          setSavedTabVis(currentTabVis);
          toast.success("Pengaturan visibilitas tab MyProfile berhasil disimpan!");
        } else {
          toast.error(res.error || "Gagal menyimpan pengaturan visibilitas tab MyProfile.");
        }
      }
    } catch (err: any) {
      console.error("Save error:", err);
      toast.error("Terjadi kesalahan sistem saat menghubungi server.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-16 font-sans text-text-primary">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-default pb-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="p-2 border border-border-default hover:bg-bg-well rounded-full text-text-secondary hover:text-text-primary transition-colors cursor-pointer shrink-0"
            title="Kembali ke Dashboard Admin"
          >
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold tracking-widest text-text-secondary uppercase">
                [ SYSTEM CONFIGURATION ]
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-text-primary uppercase mt-1">
              Pengaturan Sistem & Notifikasi
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              Kelola pengaturan aplikasi, absensi, skema referral, dan visibilitas tab member
            </p>
          </div>
        </div>

        <button
          onClick={handleSaveActiveTabSettings}
          disabled={isSaving || isLoading || !hasActiveTabUnsaved}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-text-primary text-bg-card hover:opacity-90 font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Save size={14} />
          )}
          <span>Simpan Perubahan</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-text-primary" />
          <span className="text-xs font-mono text-text-secondary uppercase tracking-widest">
            Memuat Pengaturan Sistem...
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* SIDEBAR NAVIGATION (col-span-3) */}
          <div className="lg:col-span-3 lg:sticky lg:top-4">
            <SettingsSidebar
              activeTab={activeTab}
              onTabChange={handleTabSwitchRequest}
              unsavedTabs={unsavedTabs}
            />
          </div>

          {/* MAIN PANEL CONTENT (col-span-9) */}
          <div className="lg:col-span-9">
            {activeTab === "general" && (
              <GeneralPanel
                paginationLimit={currentPaginationLimit}
                onChangePaginationLimit={setCurrentPaginationLimit}
                checkoutEnabled={currentCheckoutEnabled}
                onChangeCheckoutEnabled={setCurrentCheckoutEnabled}
              />
            )}

            {activeTab === "public_pages" && (
              <PublicPagesPanel
                value={currentPublicPages}
                onChange={setCurrentPublicPages}
              />
            )}

            {activeTab === "payment_fee" && (
              <PaymentFeePanel
                value={currentPaymentFee}
                onChange={setCurrentPaymentFee}
              />
            )}

            {activeTab === "whatsapp_group" && (
              <WhatsAppGroupPanel
                inviteUrl={currentWaInviteUrl}
                envFallbackUrl={waEnvFallbackUrl}
                onChangeInviteUrl={setCurrentWaInviteUrl}
              />
            )}

            {activeTab === "absensi" && (
              <AbsensiPanel
                value={currentAttendanceEmail}
                onChange={setCurrentAttendanceEmail}
              />
            )}

            {activeTab === "referral" && (
              <ReferralPanel
                value={currentReferral}
                onChange={setCurrentReferral}
              />
            )}

            {activeTab === "myprofile" && (
              <MyProfilePanel
                value={currentTabVis}
                onChange={setCurrentTabVis}
              />
            )}
          </div>
        </div>
      )}

      {/* FLOATING UNSAVED CHANGES SNACKBAR */}
      <UnsavedChangesBar
        hasChanges={hasActiveTabUnsaved}
        isSaving={isSaving}
        onSave={handleSaveActiveTabSettings}
        onDiscard={handleDiscardActiveTabChanges}
      />

      {/* CONFIRMATION MODAL SWITCH TAB WITH UNSAVED CHANGES */}
      {pendingTab && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-bg-card border border-border-default rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-500">
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <AlertTriangle size={20} />
              </div>
              <h3 className="text-sm font-bold text-text-primary">
                Perubahan Belum Disimpan
              </h3>
            </div>

            <p className="text-xs text-text-secondary leading-relaxed">
              Anda memiliki perubahan pada tab ini yang belum disimpan. Jika Anda berpindah tab sekarang, perubahan tersebut akan hilang.
            </p>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setPendingTab(null)}
                className="flex-1 border border-border-default hover:bg-bg-well rounded-xl py-2.5 text-xs font-bold text-text-primary transition-colors cursor-pointer"
              >
                Tetap di Sini
              </button>
              <button
                onClick={handleConfirmDiscardAndSwitch}
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white rounded-xl py-2.5 text-xs font-bold transition-colors cursor-pointer"
              >
                Tinggalkan Saja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
