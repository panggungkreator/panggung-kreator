"use client";

import React, { useEffect, useState } from "react";
import {
  Ticket,
  Globe,
  MapPin,
  Plus,
  Trash2,
  Eye,
  Lock,
  Sparkles,
  Users,
  X,
  AlertTriangle,
} from "lucide-react";
import {
  DEFAULT_OPERATIONAL_OPTIONS,
  generateEventSlug,
  type DeliveryMode,
  type EventRegistrationOptions,
  type EventPrivateAccessInput,
  type EventSpeaker,
  type TicketAudience,
  type TicketTypeInput,
} from "@/lib/events/catalog";
import {
  DEFAULT_PAYMENT_FEE_SETTINGS,
  normalizeItemFeeOverride,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import { getPaymentFeeSettingsAction } from "@/lib/actions/settings-actions";
import ItemFeeSelector from "@/components/admin/ItemFeeSelector";
import type { EventRegistrationPayload } from "@/lib/actions/event-actions";

export interface RegistrationFormState {
  enabled: boolean;
  slug: string;
  slugTouched: boolean;
  delivery_mode: DeliveryMode;
  poster_url: string;
  poster_alt: string;
  summary: string;
  benefitsText: string;
  full_description: string;
  speakers: EventSpeaker[];
  location_instructions: string;
  support_contact: string;
  refund_policy: string;
  registration_opens_at: string;
  registration_closes_at: string;
  includes_membership: boolean;
  multiTicket: boolean;
  ticket_types: TicketTypeInput[];
  private_access: EventPrivateAccessInput;
  options: EventRegistrationOptions;
}

export function createInitialRegistrationState(
  capacity: number,
  existing?: {
    settings?: Record<string, unknown> | null;
    privateAccess?: Record<string, unknown> | null;
    ticketTypes?: TicketTypeInput[] | null;
  }
): RegistrationFormState {
  const s = existing?.settings;
  const pa = existing?.privateAccess;
  const tickets = existing?.ticketTypes || [];

  const toLocalDateTime = (iso?: unknown) => {
    if (typeof iso !== "string" || !iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    // Format in Asia/Jakarta (UTC+7) for datetime-local input
    const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
    return wib.toISOString().slice(0, 16);
  };

  if (s) {
    const benefitsArr = Array.isArray(s.benefits) ? (s.benefits as string[]) : [];
    const speakersArr = Array.isArray(s.speakers) ? (s.speakers as EventSpeaker[]) : [];
    const opts =
      s.options && typeof s.options === "object"
        ? { ...DEFAULT_OPERATIONAL_OPTIONS, ...(s.options as Partial<EventRegistrationOptions>) }
        : { ...DEFAULT_OPERATIONAL_OPTIONS };

    const activeTickets: TicketTypeInput[] =
      tickets.length > 0
        ? tickets
        : [
            {
              name: "Umum",
              price: 0,
              quota: Math.max(1, capacity || 50),
              audience: "public",
              sort_order: 0,
            },
          ];

    return {
      enabled: true,
      slug: typeof s.slug === "string" ? s.slug : "",
      slugTouched: true,
      delivery_mode: s.delivery_mode === "online" ? "online" : "offline",
      poster_url: typeof s.poster_url === "string" ? s.poster_url : "",
      poster_alt: typeof s.poster_alt === "string" ? s.poster_alt : "",
      summary: typeof s.summary === "string" ? s.summary : "",
      benefitsText: benefitsArr.join("\n"),
      full_description: typeof s.full_description === "string" ? s.full_description : "",
      speakers: speakersArr,
      location_instructions:
        typeof s.location_instructions === "string" ? s.location_instructions : "",
      support_contact: typeof s.support_contact === "string" ? s.support_contact : "",
      refund_policy: typeof s.refund_policy === "string" ? s.refund_policy : "",
      registration_opens_at: toLocalDateTime(s.registration_opens_at),
      registration_closes_at: toLocalDateTime(s.registration_closes_at),
      includes_membership: Boolean(s.includes_membership),
      multiTicket: activeTickets.length > 1,
      ticket_types: activeTickets,
      private_access: {
        meeting_url: typeof pa?.meeting_url === "string" ? pa.meeting_url : "",
        access_instructions:
          typeof pa?.access_instructions === "string" ? pa.access_instructions : "",
      },
      options: opts,
    };
  }

  return {
    enabled: false,
    slug: "",
    slugTouched: false,
    delivery_mode: "offline",
    poster_url: "",
    poster_alt: "",
    summary: "",
    benefitsText: "",
    full_description: "",
    speakers: [],
    location_instructions: "",
    support_contact: "",
    refund_policy: "",
    registration_opens_at: "",
    registration_closes_at: "",
    includes_membership: false,
    multiTicket: false,
    ticket_types: [
      {
        name: "Umum",
        price: 0,
        quota: Math.max(1, capacity || 50),
        audience: "public",
        sort_order: 0,
      },
    ],
    private_access: {
      meeting_url: "",
      access_instructions: "",
    },
    options: { ...DEFAULT_OPERATIONAL_OPTIONS },
  };
}

export function buildRegistrationPayload(
  state: RegistrationFormState,
  eventTitle: string
): EventRegistrationPayload {
  const fromJakartaLocalToIso = (localVal: string): string | null => {
    if (!localVal.trim()) return null;
    const d = new Date(`${localVal.trim()}:00+07:00`);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  };

  return {
    slug: state.slug.trim() || generateEventSlug(eventTitle),
    delivery_mode: state.delivery_mode,
    poster_url: state.poster_url.trim() || null,
    poster_alt: state.poster_alt.trim() || null,
    summary: state.summary.trim() || null,
    benefits: state.benefitsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    full_description: state.full_description.trim() || null,
    speakers: state.speakers.filter((sp) => sp.name.trim() || sp.role.trim()),
    location_instructions: state.location_instructions.trim() || null,
    support_contact: state.support_contact.trim() || null,
    refund_policy: state.refund_policy.trim() || null,
    registration_opens_at: fromJakartaLocalToIso(state.registration_opens_at),
    registration_closes_at: fromJakartaLocalToIso(state.registration_closes_at),
    includes_membership: state.includes_membership,
    terms_version: "v1",
    options: state.options,
    ticket_types: state.ticket_types.map((t, idx) => {
      const normalizedFee = normalizeItemFeeOverride({
        fee_mode: t.fee_mode,
        fee_type: t.fee_type,
        fee_value: t.fee_value,
      });
      return {
        ...t,
        name: t.name.trim() || "Umum",
        price: t.price,
        quota: Math.max(1, Math.round(Number(t.quota) || 1)),
        sort_order: idx,
        ...normalizedFee,
      };
    }),
    private_access:
      state.delivery_mode === "online" ||
      state.private_access.meeting_url?.trim() ||
      state.private_access.access_instructions?.trim()
        ? {
            meeting_url: state.private_access.meeting_url?.trim() || null,
            access_instructions:
              state.private_access.access_instructions?.trim() || null,
          }
        : null,
  };
}

interface RegistrationSettingsFieldsProps {
  value: RegistrationFormState;
  onChange: (next: RegistrationFormState) => void;
  eventTitle: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  location: string;
  capacity: number;
  lockEnabledToggle?: boolean;
}

export function RegistrationSettingsFields({
  value,
  onChange,
  eventTitle,
  eventDate,
  startTime,
  endTime,
  location,
  capacity,
  lockEnabledToggle = false,
}: RegistrationSettingsFieldsProps) {
  const [previewMode, setPreviewMode] = useState<"guest" | "member" | null>(null);
  const [globalFeeSettings, setGlobalFeeSettings] = useState<GlobalPaymentFeeSettings>(
    DEFAULT_PAYMENT_FEE_SETTINGS
  );

  useEffect(() => {
    getPaymentFeeSettingsAction()
      .then((res) => setGlobalFeeSettings(res))
      .catch(() => {});
  }, []);

  const patch = (partial: Partial<RegistrationFormState>) => {
    onChange({ ...value, ...partial });
  };

  const effectiveSlug = value.slugTouched
    ? value.slug
    : generateEventSlug(eventTitle);

  const totalTicketQuota = value.ticket_types.reduce(
    (sum, t) => sum + (Number(t.quota) || 0),
    0
  );
  const quotaExceeded = totalTicketQuota > (capacity || 0);

  const updateTicket = (idx: number, partial: Partial<TicketTypeInput>) => {
    const nextTickets = value.ticket_types.map((t, i) =>
      i === idx ? { ...t, ...partial } : t
    );
    patch({ ticket_types: nextTickets });
  };

  const addTicket = () => {
    patch({
      multiTicket: true,
      ticket_types: [
        ...value.ticket_types,
        {
          name: "",
          price: 0,
          quota: 10,
          audience: "public",
          sort_order: value.ticket_types.length,
        },
      ],
    });
  };

  const removeTicket = (idx: number) => {
    if (value.ticket_types.length <= 1) return;
    patch({
      ticket_types: value.ticket_types.filter((_, i) => i !== idx),
    });
  };

  const updateSpeaker = (idx: number, partial: Partial<EventSpeaker>) => {
    const nextSpeakers = value.speakers.map((s, i) =>
      i === idx ? { ...s, ...partial } : s
    );
    patch({ speakers: nextSpeakers });
  };

  const addSpeaker = () => {
    patch({
      speakers: [...value.speakers, { name: "", role: "", bio: "", photo_url: "" }],
    });
  };

  const removeSpeaker = (idx: number) => {
    patch({ speakers: value.speakers.filter((_, i) => i !== idx) });
  };

  return (
    <div className="pt-6 mt-6 border-t border-border-default/60 space-y-5">
      {/* Master Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-border-default bg-bg-well/40">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
            <Ticket size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              Buka Pendaftaran Kelas / Workshop
            </h3>
            <p className="text-[11px] text-text-secondary mt-0.5">
              Aktifkan untuk menerbitkan halaman pendaftaran publik `/acara/[slug]`, kategori tiket, kuota, dan kebijakan membership. Bawaan mati untuk acara mingguan lama.
            </p>
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs font-bold text-text-primary cursor-pointer select-none shrink-0">
          <input
            type="checkbox"
            checked={value.enabled}
            disabled={lockEnabledToggle}
            onChange={(e) => {
              const checked = e.target.checked;
              patch({
                enabled: checked,
                slug:
                  checked && !value.slug
                    ? generateEventSlug(eventTitle)
                    : value.slug,
              });
            }}
            className="w-4 h-4 rounded border-border-default cursor-pointer disabled:opacity-60"
          />
          <span>{value.enabled ? "Aktif" : "Nonaktif"}</span>
        </label>
      </div>

      {value.enabled && (
        <div className="space-y-5 rounded-2xl border border-border-default/70 p-4 sm:p-6 bg-card">
          {/* Info bar + Preview Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-default/60">
            <div className="text-[11px] text-text-secondary">
              <span className="font-bold text-amber-600 dark:text-amber-400">
                Mode Draf Terisolasi:
              </span>{" "}
              Acara bertiket disimpan sebagai <strong>draf</strong> hanya di lingkungan aktif (tidak disinkronkan ke database lain) sampai Anda menerbitkannya.
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode("guest")}
                className="px-3 py-1.5 rounded-xl border border-border-default text-[11px] font-bold text-text-secondary hover:text-text-primary hover:bg-bg-well flex items-center gap-1.5 cursor-pointer"
              >
                <Eye size={13} />
                <span>Pratinjau Tamu</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("member")}
                className="px-3 py-1.5 rounded-xl border border-border-default text-[11px] font-bold text-text-secondary hover:text-text-primary hover:bg-bg-well flex items-center gap-1.5 cursor-pointer"
              >
                <Users size={13} />
                <span>Pratinjau Member</span>
              </button>
            </div>
          </div>

          {/* Moda & Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Moda Pelaksanaan *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["offline", "online"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => patch({ delivery_mode: mode })}
                    className={`h-10 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                      value.delivery_mode === mode
                        ? "border-text-primary bg-text-primary text-bg-card"
                        : "border-border-default bg-bg-well/40 text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {mode === "offline" ? <MapPin size={14} /> : <Globe size={14} />}
                    <span>{mode === "offline" ? "Offline (Tatap Muka)" : "Online (Daring)"}</span>
                  </button>
                ))}
              </div>
              {value.delivery_mode === "online" && (
                <p className="text-[10px] text-text-muted">
                  Isi kolom Lokasi di atas dengan nama platform publik (mis. &quot;Zoom&quot; atau &quot;Google Meet&quot;), bukan URL rapat.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Slug URL Publik (`/acara/...`)
              </label>
              <input
                type="text"
                value={effectiveSlug}
                onChange={(e) =>
                  patch({
                    slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    slugTouched: true,
                  })
                }
                placeholder="workshop-public-speaking-bandung"
                className="w-full h-10 px-3.5 text-xs font-mono rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          {/* Poster */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                URL Poster Kelas
              </label>
              <input
                type="url"
                value={value.poster_url}
                onChange={(e) => patch({ poster_url: e.target.value })}
                placeholder="https://..."
                className="w-full h-10 px-3.5 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Teks Alternatif Poster (Alt)
              </label>
              <input
                type="text"
                value={value.poster_alt}
                onChange={(e) => patch({ poster_alt: e.target.value })}
                placeholder="Poster Workshop Public Speaking Bandung"
                className="w-full h-10 px-3.5 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          {/* Summary, Benefits, Full Description */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-text-secondary block">
              Ringkasan Singkat
            </label>
            <input
              type="text"
              value={value.summary}
              onChange={(e) => patch({
                summary: e.target.value,
                  options: { ...value.options, workshop: { ...value.options.workshop, summaryHtml: null, singleDescription: undefined } },
              })}
              placeholder="Satu kalimat utama yang menjelaskan manfaat kelas ini"
              className="w-full h-10 px-3.5 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Manfaat (1 poin per baris)
              </label>
              <textarea
                rows={4}
                value={value.benefitsText}
                onChange={(e) => patch({ benefitsText: e.target.value })}
                placeholder={"Latihan panggung langsung\nUmpan balik dari mentor\nMateri PDF siap pakai"}
                className="w-full p-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Uraian Lengkap
              </label>
              <textarea
                rows={4}
                value={value.full_description}
                onChange={(e) => patch({
                  full_description: e.target.value,
                  options: { ...value.options, workshop: { ...value.options.workshop, descriptionHtml: null, singleDescription: undefined } },
                })}
                placeholder="Detail kurikulum, target peserta, dan alur sesi..."
                className="w-full p-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          {/* Location instructions or Private Online Access */}
          {value.delivery_mode === "offline" ? (
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Petunjuk Lokasi / Alamat Lengkap (Offline)
              </label>
              <textarea
                rows={2}
                value={value.location_instructions}
                onChange={(e) => patch({
                  location_instructions: e.target.value,
                  options: { ...value.options, workshop: { ...value.options.workshop, locationHtml: null } },
                })}
                placeholder="Mis. Lantai 2 ruang auditorium, parkir tersedia di basement"
                className="w-full p-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          ) : (
            <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
                <Lock size={14} />
                <span>Akses Privat Online (Tidak Ditampilkan di Halaman Publik)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-text-secondary block">
                    Tautan Rapat Privat (Zoom/Meet)
                  </label>
                  <input
                    type="url"
                    value={value.private_access.meeting_url || ""}
                    onChange={(e) =>
                      patch({
                        private_access: {
                          ...value.private_access,
                          meeting_url: e.target.value,
                        },
                      })
                    }
                    placeholder="https://us02web.zoom.us/j/..."
                    className="w-full h-10 px-3 text-xs rounded-xl border border-border-default bg-card text-text-primary focus:outline-none focus:border-text-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-text-secondary block">
                    Instruksi Akses Privat
                  </label>
                  <input
                    type="text"
                    value={value.private_access.access_instructions || ""}
                    onChange={(e) =>
                      patch({
                        private_access: {
                          ...value.private_access,
                          access_instructions: e.target.value,
                        },
                      })
                    }
                    placeholder="Passcode atau instruksi masuk kelas"
                    className="w-full h-10 px-3 text-xs rounded-xl border border-border-default bg-card text-text-primary focus:outline-none focus:border-text-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Periode Pendaftaran (WIB) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Pendaftaran Dibuka (WIB)
              </label>
              <input
                type="datetime-local"
                value={value.registration_opens_at}
                onChange={(e) => patch({ registration_opens_at: e.target.value })}
                className="w-full h-10 px-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Pendaftaran Ditutup (WIB)
              </label>
              <input
                type="datetime-local"
                value={value.registration_closes_at}
                onChange={(e) => patch({ registration_closes_at: e.target.value })}
                className="w-full h-10 px-3 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          {/* Pembicara */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-text-secondary">
                Pembicara / Mentor
              </label>
              <button
                type="button"
                onClick={addSpeaker}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Tambah Pembicara</span>
              </button>
            </div>
            {value.speakers.map((sp, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-xl border border-border-default/70 bg-bg-well/30"
              >
                <input
                  type="text"
                  value={sp.name}
                  onChange={(e) => updateSpeaker(idx, { name: e.target.value })}
                  placeholder="Nama pembicara"
                  className="sm:col-span-3 h-9 px-2.5 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                />
                <input
                  type="text"
                  value={sp.role}
                  onChange={(e) => updateSpeaker(idx, { role: e.target.value })}
                  placeholder="Peran / Jabatan"
                  className="sm:col-span-3 h-9 px-2.5 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                />
                <input
                  type="text"
                  value={sp.bio || ""}
                  onChange={(e) => updateSpeaker(idx, { bio: e.target.value })}
                  placeholder="Bio singkat"
                  className="sm:col-span-3 h-9 px-2.5 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                />
                <div className="sm:col-span-3 flex items-center gap-1.5">
                  <input
                    type="url"
                    value={sp.photo_url || ""}
                    onChange={(e) => updateSpeaker(idx, { photo_url: e.target.value })}
                    placeholder="URL foto (opsional)"
                    className="flex-1 min-w-0 h-9 px-2.5 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                  />
                  <button
                    type="button"
                    aria-label="Hapus pembicara"
                    onClick={() => removeSpeaker(idx)}
                    className="h-9 w-9 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Tiket */}
          <div className="space-y-3 pt-3 border-t border-border-default/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-text-primary">
                  Kategori Tiket & Kuota
                </h4>
                <p className="text-[11px] text-text-muted">
                  Total kuota kategori: <strong>{totalTicketQuota}</strong> / kapasitas acara <strong>{capacity || 0}</strong>
                </p>
              </div>
              <label className="flex items-center gap-2 text-[11px] font-semibold text-text-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={value.multiTicket}
                  onChange={(e) => {
                    const multi = e.target.checked;
                    patch({
                      multiTicket: multi,
                      ticket_types: multi
                        ? value.ticket_types
                        : [value.ticket_types[0] || { name: "Umum", price: 0, quota: capacity || 50, audience: "public" }],
                    });
                  }}
                  className="w-3.5 h-3.5 rounded cursor-pointer"
                />
                <span>Beberapa jenis tiket</span>
              </label>
            </div>

            {quotaExceeded && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-[11px] font-medium">
                <AlertTriangle size={14} className="shrink-0" />
                <span>Total kuota kategori ({totalTicketQuota}) melebihi kapasitas acara ({capacity}).</span>
              </div>
            )}

            <div className="space-y-2.5">
              {value.ticket_types.map((ticket, idx) => (
                <div
                  key={ticket.id || idx}
                  className="p-3 rounded-xl border border-border-default/70 bg-bg-well/30 space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-4">
                      <label className="text-[10px] text-text-muted block mb-1">Nama Tiket</label>
                      <input
                        type="text"
                        value={ticket.name}
                        onChange={(e) => updateTicket(idx, { name: e.target.value })}
                        placeholder="Umum"
                        className="w-full h-9 px-2.5 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="text-[10px] text-text-muted block mb-1">Harga (Rp, 0 = Gratis)</label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={ticket.price}
                        onChange={(e) =>
                          updateTicket(idx, { price: Math.max(0, parseInt(e.target.value, 10) || 0) })
                        }
                        className="w-full h-9 px-2.5 text-xs font-mono rounded-lg border border-border-default bg-card text-text-primary"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[10px] text-text-muted block mb-1">Kuota</label>
                      <input
                        type="number"
                        min={1}
                        value={ticket.quota}
                        onChange={(e) =>
                          updateTicket(idx, { quota: Math.max(1, parseInt(e.target.value, 10) || 1) })
                        }
                        className="w-full h-9 px-2.5 text-xs font-mono rounded-lg border border-border-default bg-card text-text-primary"
                      />
                    </div>
                    <div className="sm:col-span-3 flex items-end gap-1.5">
                      <div className="flex-1 min-w-0">
                        <label className="text-[10px] text-text-muted block mb-1">Syarat Peserta</label>
                        <select
                          value={ticket.audience}
                          onChange={(e) =>
                            updateTicket(idx, { audience: e.target.value as TicketAudience })
                          }
                          className="w-full h-9 px-2 text-xs rounded-lg border border-border-default bg-card text-text-primary"
                        >
                          <option value="public">Umum</option>
                          <option value="member">Khusus Member</option>
                          <option value="invite">Undangan</option>
                        </select>
                      </div>
                      {value.multiTicket && value.ticket_types.length > 1 && (
                        <button
                          type="button"
                          aria-label="Hapus kategori tiket"
                          onClick={() => removeTicket(idx)}
                          className="h-9 w-9 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {ticket.price > 0 && (
                    <ItemFeeSelector
                      compact
                      globalSettings={globalFeeSettings}
                      samplePrice={ticket.price}
                      label={`Biaya Admin Tiket "${ticket.name || "Umum"}"`}
                      value={{
                        fee_mode: ticket.fee_mode === "custom" ? "custom" : "global",
                        fee_type: ticket.fee_type === "percentage" ? "percentage" : "flat",
                        fee_value:
                          ticket.fee_value !== undefined && ticket.fee_value !== null
                            ? String(ticket.fee_value)
                            : "1000",
                      }}
                      onChange={(nextFee) =>
                        updateTicket(idx, {
                          fee_mode: nextFee.fee_mode,
                          fee_type: nextFee.fee_mode === "custom" ? nextFee.fee_type : null,
                          fee_value:
                            nextFee.fee_mode === "custom"
                              ? Number(String(nextFee.fee_value).replace(",", ".")) || 0
                              : null,
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>

            {value.multiTicket && (
              <button
                type="button"
                onClick={addTicket}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus size={13} />
                <span>Tambah Kategori Tiket</span>
              </button>
            )}
          </div>

          {/* Membership Policy Checkbox */}
          <div className="p-4 rounded-2xl border border-border-default bg-bg-well/30 space-y-1.5">
            <label className="flex items-start gap-2.5 text-xs font-semibold text-text-primary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={value.includes_membership}
                onChange={(e) => patch({ includes_membership: e.target.checked })}
                className="w-4 h-4 mt-0.5 rounded border-border-default cursor-pointer"
              />
              <span>
                Peserta nonmember otomatis menjadi member Panggung Kreator setelah pendaftaran kelas ini terkonfirmasi.
              </span>
            </label>
            <p className="text-[11px] text-text-muted pl-6">
              Bawaan nonaktif. Berlaku untuk seluruh kategori tiket pada acara ini tanpa mengubah harga tiket.
            </p>
          </div>

          {/* Support Contact & Refund Policy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Kontak Bantuan
              </label>
              <input
                type="text"
                value={value.support_contact}
                onChange={(e) => patch({ support_contact: e.target.value })}
                placeholder="WhatsApp admin atau email bantuan"
                className="w-full h-10 px-3.5 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-text-secondary block">
                Kebijakan Batal & Refund
              </label>
              <input
                type="text"
                value={value.refund_policy}
                onChange={(e) => patch({ refund_policy: e.target.value })}
                placeholder="Mis. Pengembalian dana maksimal H-3 sebelum acara"
                className="w-full h-10 px-3.5 text-xs rounded-xl border border-border-default bg-bg-well/50 text-text-primary focus:outline-none focus:border-text-primary"
              />
            </div>
          </div>

          {/* Opsi Operasional (OP-01..06, default OFF) */}
          <div className="pt-3 border-t border-border-default/60 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-text-primary">
              <Sparkles size={14} className="text-amber-500" />
              <span>Opsi Operasional Tambahan (Default Nonaktif)</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(
                [
                  ["qr_checkin", "OP-01 QR Check-in"],
                  ["online_access", "OP-02 Akses Zoom/Meet"],
                  ["reminders", "OP-03 Pengingat H-1"],
                  ["certificate", "OP-04 Sertifikat"],
                  ["voucher", "OP-05 Voucher"],
                  ["waitlist", "OP-06 Daftar Tunggu"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center gap-2 p-2.5 rounded-xl border border-border-default/70 bg-bg-well/30 text-[11px] font-medium text-text-secondary cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(value.options[key])}
                    onChange={(e) =>
                      patch({
                        options: {
                          ...value.options,
                          [key]: e.target.checked,
                        },
                      })
                    }
                    className="w-3.5 h-3.5 rounded cursor-pointer"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal (Guest / Member) */}
      {previewMode && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau Halaman Acara"
        >
          <div className="bg-white dark:bg-[#2c2c2c] text-[#2c2c2c] dark:text-white border border-[#2c2c2c]/20 dark:border-white/20 w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-current/15 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] opacity-70">
                  Pratinjau sebagai {previewMode === "guest" ? "Tamu" : "Member Aktif"}
                </span>
                <h3 className="text-lg font-bold mt-0.5">
                  {eventTitle || "Judul Acara Belum Diisi"}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup pratinjau"
                onClick={() => setPreviewMode(null)}
                className="p-1.5 border border-current/20 hover:bg-current/10 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {value.poster_url && (
              <div className="border border-current/15 overflow-hidden aspect-video bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={value.poster_url}
                  alt={value.poster_alt || eventTitle || "Poster"}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-[11px] font-mono uppercase tracking-wider">
              <span className="px-2.5 py-1 bg-[#ffe78a] text-black font-bold">
                {value.delivery_mode === "online" ? "Kelas Online" : "Offline"}
              </span>
              <span className="px-2.5 py-1 border border-current/25">
                {eventDate || "Tanggal TBA"} · {startTime || "--:--"}
                {endTime && endTime !== "selesai" ? `–${endTime}` : ""} WIB
              </span>
              <span className="px-2.5 py-1 border border-current/25">
                {location || (value.delivery_mode === "online" ? "Platform TBA" : "Lokasi TBA")}
              </span>
            </div>

            <p className="text-sm opacity-90">
              {value.summary || "Ringkasan acara belum diisi."}
            </p>

            {value.includes_membership ? (
              <div className="p-3 border border-emerald-600/40 bg-emerald-500/10 text-xs">
                <strong>Termasuk membership:</strong>{" "}
                {previewMode === "guest"
                  ? "Peserta nonmember otomatis menjadi member Panggung Kreator setelah konfirmasi (memerlukan persetujuan syarat akun)."
                  : "Akun member Anda sudah aktif — tidak ada tagihan membership tambahan."}
              </div>
            ) : (
              <div className="p-3 border border-current/15 text-xs opacity-80">
                Kelas ini tidak termasuk membership.
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider">Tiket</h4>
              {value.ticket_types.map((t, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-3 border border-current/15 text-xs"
                >
                  <div>
                    <p className="font-bold">{t.name || "Umum"}</p>
                    <p className="text-[11px] opacity-70">
                      Kuota: {t.quota} · Syarat: {t.audience}
                    </p>
                  </div>
                  <p className="font-mono font-bold">
                    {t.price === 0 ? "Gratis" : `Rp${t.price.toLocaleString("id-ID")}`}
                  </p>
                </div>
              ))}
            </div>

            {value.delivery_mode === "online" && (
              <p className="text-[11px] opacity-70 border-t border-current/15 pt-3">
                Tautan rapat privat disembunyikan di halaman publik dan hanya diberikan kepada peserta terkonfirmasi.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
