"use client";

import React from "react";
import {
  Settings2,
  QrCode,
  Gift,
  LayoutDashboard,
  Receipt,
  MessageCircle,
  Globe,
  LucideIcon,
} from "lucide-react";

export type TabId =
  | "general"
  | "public_pages"
  | "myprofile"
  | "payment_fee"
  | "referral"
  | "whatsapp_group"
  | "absensi";

export interface TabItem {
  id: TabId;
  label: string;
  description: string;
  icon: LucideIcon;
}

export interface TabGroup {
  title: string;
  items: TabItem[];
}

export const SETTINGS_TAB_GROUPS: TabGroup[] = [
  {
    title: "Sistem & Tampilan",
    items: [
      {
        id: "general",
        label: "General Settings",
        description: "Pagination, checkout & info sistem",
        icon: Settings2,
      },
      {
        id: "public_pages",
        label: "Halaman Publik",
        description: "Toggle aktif/nonaktif page website",
        icon: Globe,
      },
      {
        id: "myprofile",
        label: "Fitur MyProfile",
        description: "Toggle visibilitas tab member",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Pembayaran & Komisi",
    items: [
      {
        id: "payment_fee",
        label: "Biaya Admin (Fee)",
        description: "Fee transaksi global (Rp / %)",
        icon: Receipt,
      },
      {
        id: "referral",
        label: "Referral Code",
        description: "Pengaturan komisi & reward global",
        icon: Gift,
      },
    ],
  },
  {
    title: "Komunitas & Notifikasi",
    items: [
      {
        id: "whatsapp_group",
        label: "Grup WhatsApp",
        description: "Link undangan grup member dinamis",
        icon: MessageCircle,
      },
      {
        id: "absensi",
        label: "Absensi QR Code",
        description: "Email konfirmasi presensi",
        icon: QrCode,
      },
    ],
  },
];

export const SETTINGS_TABS: TabItem[] = SETTINGS_TAB_GROUPS.flatMap(
  (group) => group.items
);

interface SettingsSidebarProps {
  activeTab: TabId;
  onTabChange: (id: TabId) => void;
  unsavedTabs: Record<TabId, boolean>;
}

export default function SettingsSidebar({
  activeTab,
  onTabChange,
  unsavedTabs,
}: SettingsSidebarProps) {
  return (
    <nav className="w-full lg:sticky lg:top-4">
      {/* Mobile Horizontal Tabs */}
      <div className="flex lg:hidden overflow-x-auto pb-2 gap-1.5 no-scrollbar">
        {SETTINGS_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const hasUnsaved = unsavedTabs[tab.id];

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center justify-between p-3 rounded-xl transition-all text-left cursor-pointer shrink-0 min-w-[190px] border ${
                isActive
                  ? "bg-bg-card border-border-default shadow-xs text-text-primary font-bold"
                  : "bg-transparent border-transparent text-text-secondary hover:text-text-primary hover:bg-bg-well/60"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-lg transition-colors ${
                    isActive
                      ? "bg-text-primary text-bg-card"
                      : "bg-bg-well text-text-secondary"
                  }`}
                >
                  <Icon size={15} />
                </div>
                <div>
                  <div className="text-xs font-bold leading-none flex items-center gap-1.5">
                    <span>{tab.label}</span>
                    {hasUnsaved && (
                      <span
                        className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"
                        title="Ada perubahan belum disimpan"
                      />
                    )}
                  </div>
                  <span className="text-[10px] text-text-secondary block mt-1 font-normal">
                    {tab.description}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Desktop Grouped Vertical Menu */}
      <div className="hidden lg:block space-y-5">
        {SETTINGS_TAB_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted">
              {group.title}
            </p>
            {group.items.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              const hasUnsaved = unsavedTabs[tab.id];

              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className={`flex items-center justify-between p-3 rounded-xl transition-all text-left cursor-pointer w-full border ${
                    isActive
                      ? "bg-bg-card border-border-default shadow-xs text-text-primary font-bold"
                      : "bg-transparent border-transparent text-text-secondary hover:text-text-primary hover:bg-bg-well/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg transition-colors ${
                        isActive
                          ? "bg-text-primary text-bg-card"
                          : "bg-bg-well text-text-secondary"
                      }`}
                    >
                      <Icon size={15} />
                    </div>
                    <div>
                      <div className="text-xs font-bold leading-none flex items-center gap-2">
                        <span>{tab.label}</span>
                        {hasUnsaved && (
                          <span
                            className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"
                            title="Ada perubahan belum disimpan"
                          />
                        )}
                      </div>
                      <span className="text-[10px] text-text-secondary block mt-1 font-normal">
                        {tab.description}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </nav>
  );
}
