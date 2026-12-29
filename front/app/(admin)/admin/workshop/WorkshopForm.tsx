"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  Eye,
  AlertTriangle,
  UserPlus,
  Calendar,
  MapPin,
  Pencil,
  Check,
  Info,
  ImageIcon,
  Building2,
  ChevronDown,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Modal } from "@/components/ui/Modal";
import { DatePicker } from "@/components/ui/DatePicker";
import { TimePicker } from "@/components/ui/TimePicker";
import ItemFeeSelector from "@/components/admin/ItemFeeSelector";
import {
  AdminImageUpload,
  STANDARD_IMAGE_MAX_SIZE_MB,
} from "@/components/admin/AdminImageUpload";
import {
  createEventAction,
  updateEventAction,
} from "@/lib/actions/event-actions";
import { getPaymentFeeSettingsAction } from "@/lib/actions/settings-actions";
import {
  DEFAULT_PAYMENT_FEE_SETTINGS,
  type GlobalPaymentFeeSettings,
} from "@/lib/payments/fee-config";
import {
  generateEventSlug,
  type EventSpeaker,
  type TicketAudience,
  type TicketTypeInput,
} from "@/lib/events/catalog";
import {
  buildRegistrationPayload,
  createInitialRegistrationState,
  type RegistrationFormState,
} from "../acara/RegistrationSettingsFields";

export interface WorkshopMentorOption {
  id: string;
  full_name: string;
  avatar_url: string | null;
  occupation: string | null;
  description: string | null;
}

export interface WorkshopVenueOption {
  id: string;
  name: string;
  address: string;
  use_count?: number;
}

interface WorkshopFormProps {
  mode: "create" | "edit";
  initialEvent?: {
    id: string;
    title: string;
    description: string | null;
    event_type: string;
    event_date: string;
    start_time: string;
    end_time: string | null;
    location: string;
    capacity: number;
    is_published: boolean;
  };
  initialSettings?: Record<string, unknown> | null;
  initialPrivateAccess?: Record<string, unknown> | null;
  initialTicketTypes?: TicketTypeInput[] | null;
  mentors?: WorkshopMentorOption[];
  venues?: WorkshopVenueOption[];
}

type OptionalSectionKey =
  | "poster"
  | "benefits"
  | "access"
  | "window"
  | "support"
  | "operations";

const OPERATIONAL_OPTIONS = [
  { key: "qr_checkin", label: "QR Check-in peserta" },
  { key: "online_access", label: "Akses Zoom / Google Meet" },
  { key: "reminders", label: "Pengingat otomatis H-1" },
  { key: "certificate", label: "Sertifikat peserta" },
  { key: "voucher", label: "Dukungan kode voucher" },
  { key: "waitlist", label: "Daftar tunggu (waitlist)" },
] as const;

const PROGRAM_TYPE_LABELS: Record<string, string> = {
  workshop: "Workshop",
  online_class: "Kelas Online",
  content_class: "Content Class",
  branding_class: "Branding Class",
  mentoring: "Mentoring",
};

const FIELD_INPUT_CLASS =
  "h-10 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs md:text-xs font-medium text-text-primary placeholder:text-text-muted focus-visible:border-zinc-900 dark:focus-visible:border-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-900/10 dark:focus-visible:ring-white/15";

const FIELD_TEXTAREA_CLASS =
  "rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 py-2.5 text-xs md:text-xs font-medium text-text-primary placeholder:text-text-muted focus-visible:border-zinc-900 dark:focus-visible:border-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-900/10 dark:focus-visible:ring-white/15 leading-relaxed";

const FIELD_SELECT_TRIGGER_CLASS =
  "h-10 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs font-medium text-text-primary focus:border-zinc-900 dark:focus:border-zinc-300";

const FIELD_LABEL_CLASS =
  "text-[11px] font-semibold text-text-secondary mb-1.5";

function formatRupiahDisplay(amount: number): string {
  if (!amount || amount <= 0) return "";
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}

function parseDigitsToInt(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  return parseInt(digits, 10) || 0;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getInitialOpenSections(
  reg: RegistrationFormState,
  mode: "create" | "edit"
): Record<OptionalSectionKey, boolean> {
  if (mode === "create") {
    return {
      poster: false,
      benefits: false,
      access: false,
      window: false,
      support: false,
      operations: false,
    };
  }

  return {
    poster: Boolean(reg.poster_url.trim()),
    benefits: Boolean(reg.benefitsText.trim()),
    access: Boolean(
      reg.location_instructions.trim() ||
        reg.private_access.meeting_url?.trim() ||
        reg.private_access.access_instructions?.trim()
    ),
    window: Boolean(
      reg.registration_opens_at.trim() || reg.registration_closes_at.trim()
    ),
    support: Boolean(reg.support_contact.trim() || reg.refund_policy.trim()),
    operations: Object.values(reg.options).some(Boolean),
  };
}

export default function WorkshopForm({
  mode,
  initialEvent,
  initialSettings,
  initialPrivateAccess,
  initialTicketTypes,
  mentors = [],
  venues = [],
}: WorkshopFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialEvent?.title || "");
  const [eventType, setEventType] = useState(
    initialEvent?.event_type || "workshop"
  );
  const [eventDate, setEventDate] = useState(initialEvent?.event_date || "");
  const [startTime, setStartTime] = useState(
    initialEvent?.start_time ? initialEvent.start_time.slice(0, 5) : ""
  );
  const [endTime, setEndTime] = useState(
    initialEvent?.end_time ? initialEvent.end_time.slice(0, 5) : ""
  );
  const [location, setLocation] = useState(initialEvent?.location || "");
  const [capacity, setCapacity] = useState<number>(
    mode === "edit" ? initialEvent?.capacity || 0 : 0
  );

  const [registration, setRegistration] = useState<RegistrationFormState>(() => {
    const base = createInitialRegistrationState(
      mode === "edit" ? initialEvent?.capacity || 0 : 0,
      {
        settings: initialSettings,
        privateAccess: initialPrivateAccess,
        ticketTypes: initialTicketTypes,
      }
    );
    if (mode === "create") {
      return {
        ...base,
        enabled: true,
        ticket_types: [
          {
            name: "Umum",
            price: 0,
            quota: 0,
            audience: "public",
            sort_order: 0,
          },
        ],
      };
    }
    return { ...base, enabled: true };
  });

  const [openSections, setOpenSections] = useState<
    Record<OptionalSectionKey, boolean>
  >(() => getInitialOpenSections(registration, mode));

  const [mentorPickerKey, setMentorPickerKey] = useState(0);
  const [editingSpeakerIdx, setEditingSpeakerIdx] = useState<number | null>(
    null
  );
  const [isVenueDropdownOpen, setIsVenueDropdownOpen] = useState(false);
  const venueContainerRef = useRef<HTMLDivElement>(null);
  const [globalFeeSettings, setGlobalFeeSettings] =
    useState<GlobalPaymentFeeSettings>(DEFAULT_PAYMENT_FEE_SETTINGS);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewRole, setPreviewRole] = useState<"guest" | "member">("guest");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getPaymentFeeSettingsAction()
      .then((res) => setGlobalFeeSettings(res))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        venueContainerRef.current &&
        !venueContainerRef.current.contains(event.target as Node)
      ) {
        setIsVenueDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredVenues = useMemo(() => {
    if (!location.trim()) return venues;
    const q = location.toLowerCase().trim();
    return venues.filter((v) => {
      const vName = v.name.toLowerCase();
      const vAddr = (v.address || "").toLowerCase();
      return vName.includes(q) || (vAddr && vAddr !== vName && vAddr.includes(q));
    });
  }, [location, venues]);

  const matchedVenue = useMemo(() => {
    if (!location.trim()) return null;
    const q = location.toLowerCase().trim();
    return venues.find((v) => {
      const vName = v.name.toLowerCase().trim();
      const vAddr = (v.address || "").toLowerCase().trim();
      const hasDistinct = vAddr && vAddr !== vName;
      return (
        vName === q ||
        (hasDistinct && `${vName} - ${vAddr}` === q) ||
        (hasDistinct && `${vName}, ${vAddr}` === q) ||
        (hasDistinct && vAddr === q)
      );
    });
  }, [location, venues]);

  const handleSelectVenue = (venue: WorkshopVenueOption) => {
    const hasDistinct =
      venue.address &&
      venue.address.trim().toLowerCase() !== venue.name.trim().toLowerCase();
    setLocation(hasDistinct ? `${venue.name} - ${venue.address.trim()}` : venue.name);
    setIsVenueDropdownOpen(false);
  };

  const patchReg = (partial: Partial<RegistrationFormState>) => {
    setRegistration((prev) => ({ ...prev, ...partial }));
  };

  const toggleOptionalSection = (key: OptionalSectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const effectiveSlug = registration.slugTouched
    ? registration.slug
    : generateEventSlug(title);

  const totalTicketQuota = registration.ticket_types.reduce(
    (sum, t) => sum + (Number(t.quota) || 0),
    0
  );
  const quotaExceeded = capacity > 0 && totalTicketQuota > capacity;

  const minTicketPrice =
    registration.ticket_types.length > 0
      ? Math.min(...registration.ticket_types.map((t) => Number(t.price) || 0))
      : 0;

  const updateTicket = (idx: number, partial: Partial<TicketTypeInput>) => {
    const nextTickets = registration.ticket_types.map((t, i) =>
      i === idx ? { ...t, ...partial } : t
    );
    patchReg({ ticket_types: nextTickets });
  };

  const addTicket = () => {
    patchReg({
      multiTicket: true,
      ticket_types: [
        ...registration.ticket_types,
        {
          name: "",
          price: 0,
          quota: 0,
          audience: "public",
          sort_order: registration.ticket_types.length,
        },
      ],
    });
  };

  const removeTicket = (idx: number) => {
    if (registration.ticket_types.length <= 1) return;
    const nextTickets = registration.ticket_types.filter((_, i) => i !== idx);
    patchReg({
      multiTicket: nextTickets.length > 1,
      ticket_types: nextTickets,
    });
  };

  const updateSpeaker = (idx: number, partial: Partial<EventSpeaker>) => {
    const nextSpeakers = registration.speakers.map((s, i) =>
      i === idx ? { ...s, ...partial } : s
    );
    patchReg({ speakers: nextSpeakers });
  };

  const addExternalSpeaker = () => {
    const nextIdx = registration.speakers.length;
    patchReg({
      speakers: [
        ...registration.speakers,
        { name: "", role: "", bio: "", photo_url: "" },
      ],
    });
    setEditingSpeakerIdx(nextIdx);
  };

  const handleSelectMentor = (mentorId: string) => {
    setMentorPickerKey((k) => k + 1);
    const found = mentors.find((m) => m.id === mentorId);
    if (!found) return;

    const alreadyAdded = registration.speakers.some(
      (s) => s.name.trim().toLowerCase() === found.full_name.trim().toLowerCase()
    );
    if (alreadyAdded) {
      toast.info(`${found.full_name} sudah ada di daftar pembicara.`);
      return;
    }

    patchReg({
      speakers: [
        ...registration.speakers,
        {
          name: found.full_name,
          role: found.occupation || "Mentor Panggung Kreator",
          bio: found.description || "",
          photo_url: found.avatar_url || "",
        },
      ],
    });
    setEditingSpeakerIdx(null);
    toast.success(`${found.full_name} ditambahkan sebagai pembicara.`);
  };

  const removeSpeaker = (idx: number) => {
    const nextSpeakers = registration.speakers.filter((_, i) => i !== idx);
    patchReg({ speakers: nextSpeakers });
    if (editingSpeakerIdx === idx) {
      setEditingSpeakerIdx(null);
    } else if (editingSpeakerIdx !== null && editingSpeakerIdx > idx) {
      setEditingSpeakerIdx(editingSpeakerIdx - 1);
    }
  };

  const isMentorSpeaker = (speakerName: string) =>
    mentors.some(
      (m) => m.full_name.trim().toLowerCase() === speakerName.trim().toLowerCase()
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!title.trim() || !eventDate || !startTime || !location.trim()) {
      setError("Lengkapi judul, tanggal, jam mulai, dan lokasi atau platform.");
      return;
    }

    if (capacity < 1) {
      setError("Kapasitas kursi minimal 1.");
      return;
    }

    const hasZeroQuotaTicket = registration.ticket_types.some(
      (t) => (Number(t.quota) || 0) < 1
    );
    if (hasZeroQuotaTicket) {
      setError("Kuota setiap kategori tiket minimal 1.");
      return;
    }

    if (totalTicketQuota > capacity) {
      setError(
        `Total kuota tiket (${totalTicketQuota}) tidak boleh melebihi kapasitas acara (${capacity}).`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const regPayload = buildRegistrationPayload(registration, title.trim());

      if (mode === "create") {
        const res = await createEventAction({
          title: title.trim(),
          description: registration.summary.trim(),
          event_type: eventType,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime || null,
          location: location.trim(),
          capacity,
          is_published: false,
          registration_enabled: true,
          registration: regPayload,
        });

        if (!res.success || !res.eventId) {
          throw new Error(res.error || "Gagal menyimpan draf workshop.");
        }

        toast.success("Draf workshop berhasil disimpan.");
        router.push(`/admin/workshop/${res.eventId}`);
      } else if (initialEvent) {
        const res = await updateEventAction(initialEvent.id, {
          title: title.trim(),
          description: registration.summary.trim(),
          event_type: eventType,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime || null,
          location: location.trim(),
          capacity,
          is_published: initialEvent.is_published,
          registration_enabled: true,
          registration: regPayload,
        });

        if (!res.success) {
          throw new Error(res.error || "Gagal memperbarui workshop.");
        }

        toast.success("Perubahan workshop berhasil disimpan.");
        router.push(`/admin/workshop/${initialEvent.id}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setError(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  const backHref =
    mode === "edit" && initialEvent
      ? `/admin/workshop/${initialEvent.id}`
      : "/admin/workshop";

  const formattedDatePreview = eventDate
    ? new Date(eventDate).toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Tanggal belum diatur";

  const optionalChips: { key: OptionalSectionKey; label: string }[] = [
    { key: "benefits", label: "Poin Manfaat" },
    {
      key: "access",
      label:
        registration.delivery_mode === "online"
          ? "Tautan Rapat Privat"
          : "Petunjuk Lokasi",
    },
    { key: "window", label: "Periode Pendaftaran" },
    { key: "support", label: "Kebijakan Refund & Kontak" },
    { key: "operations", label: "Fitur Operasional" },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto pb-20">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-border-default">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={backHref}
            aria-label="Kembali ke daftar workshop"
            className="w-9 h-9 rounded-full bg-bg-card border border-zinc-300 dark:border-zinc-700 flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-bg-well transition-colors shrink-0"
          >
            <ArrowLeft size={16} aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-text-muted block">
              [ AKADEMI ]
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary mt-0.5 truncate">
              {mode === "create"
                ? "Buat Workshop / Kelas Baru"
                : "Edit Workshop / Kelas"}
            </h1>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => setPreviewOpen(true)}
          className="h-9 px-4 rounded-full border-zinc-300 dark:border-zinc-700 bg-bg-card hover:bg-bg-well text-xs font-semibold text-text-primary cursor-pointer shrink-0"
        >
          <Eye size={14} aria-hidden="true" />
          <span>Pratinjau</span>
        </Button>
      </div>

      {/* Live Summary Bar */}
      <div className="rounded-2xl bg-zinc-950 dark:bg-zinc-900 border border-zinc-800 px-4 sm:px-5 py-3.5 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-lg bg-[#fff19c] text-zinc-950 text-[11px] font-bold">
            {mode === "create" ? "Draf Baru" : "Mode Edit"}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white/10 text-zinc-200 text-[11px] font-semibold">
            {registration.delivery_mode === "online" ? "Kelas Online" : "Offline"}
          </span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white/10 text-zinc-300 text-[11px] font-medium">
            {PROGRAM_TYPE_LABELS[eventType] || "Workshop"}
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs tabular-nums">
          <div>
            <span className="text-zinc-400 mr-1.5">Harga mulai:</span>
            <span className="font-bold text-[#fff19c]">
              {minTicketPrice === 0
                ? "Gratis"
                : formatRupiahDisplay(minTicketPrice)}
            </span>
          </div>
          <div className="h-3.5 w-px bg-zinc-700" aria-hidden="true" />
          <div>
            <span className="text-zinc-400 mr-1.5">Kuota:</span>
            <span
              className={
                quotaExceeded ? "font-bold text-red-400" : "font-bold text-white"
              }
            >
              {totalTicketQuota} / {capacity} kursi
            </span>
          </div>
        </div>
      </div>

      {/* Single-Column Form Following Reference Event Structure */}
      <div className="bg-transparent sm:bg-bg-card border-0 sm:border border-zinc-200/90 dark:border-zinc-800 p-1 sm:p-8 rounded-none sm:rounded-3xl space-y-8">
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 p-3.5 rounded-xl bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 text-xs font-medium"
          >
            <AlertTriangle size={15} className="shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. Poster & Identitas Acara */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border-default/70">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-zinc-900 text-[#fff19c] dark:bg-[#A3E85A] dark:text-zinc-950 flex items-center justify-center font-bold text-xs tabular-nums">
                1
              </span>
              <h2 className="text-sm font-bold text-text-primary tracking-tight">
                Judul, Ringkasan & Poster
              </h2>
            </div>

            <button
              type="button"
              onClick={() => toggleOptionalSection("poster")}
              className={`h-8 px-3 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                openSections.poster || registration.poster_url
                  ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900"
                  : "bg-bg-well/70 text-text-secondary border-border-default hover:text-text-primary"
              }`}
            >
              <ImageIcon size={13} aria-hidden="true" />
              <span>
                {openSections.poster
                  ? "Tutup Poster"
                  : registration.poster_url
                    ? "Edit Poster"
                    : "+ Poster"}
              </span>
            </button>
          </div>

          {openSections.poster && (
            <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50">
              <AdminImageUpload
                variant="banner"
                target="portfolio"
                folder="workshop-posters"
                cropAspect={4 / 3}
                cropAspectLabel="4:3 Landscape"
                maxSizeMB={STANDARD_IMAGE_MAX_SIZE_MB}
                label="Poster Acara (3:4 Landscape · Opsional)"
                value={registration.poster_url}
                onChange={(url) => patchReg({ poster_url: url })}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5">
              <Label className={FIELD_LABEL_CLASS}>
                Moda Pelaksanaan <span className="text-red-500">*</span>
              </Label>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[12px] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800">
                {(["offline", "online"] as const).map((m) => {
                  const active = registration.delivery_mode === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => patchReg({ delivery_mode: m })}
                      className={`h-8 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        active
                          ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                          : "text-text-secondary hover:text-text-primary"
                      }`}
                    >
                      {active && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#fff19c] dark:bg-zinc-900" />
                      )}
                      <span>{m === "offline" ? "Offline" : "Online"}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-7">
              <Label className={FIELD_LABEL_CLASS}>
                Jenis Program <span className="text-red-500">*</span>
              </Label>
              <Select value={eventType} onValueChange={setEventType}>
                <SelectTrigger className={FIELD_SELECT_TRIGGER_CLASS}>
                  <SelectValue placeholder="Pilih jenis program" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="workshop">Workshop</SelectItem>
                  <SelectItem value="online_class">Kelas Online</SelectItem>
                  <SelectItem value="content_class">Content Class</SelectItem>
                  <SelectItem value="branding_class">Branding Class</SelectItem>
                  <SelectItem value="mentoring">Mentoring</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="ws-title" className={FIELD_LABEL_CLASS}>
              Judul Workshop / Kelas <span className="text-red-500">*</span>
            </Label>
            <Input
              id="ws-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Workshop Public Speaking & Storytelling"
              className="h-11 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3.5 text-sm font-bold text-text-primary placeholder:font-normal placeholder:text-text-muted focus-visible:border-zinc-900 dark:focus-visible:border-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-900/10"
            />
            {effectiveSlug && (
              <p className="text-[11px] text-text-muted mt-1.5 font-mono truncate">
                /acara/{effectiveSlug}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="ws-summary" className={FIELD_LABEL_CLASS}>
              Ringkasan Singkat
            </Label>
            <Textarea
              id="ws-summary"
              rows={3}
              value={registration.summary}
              onChange={(e) => patchReg({ summary: e.target.value })}
              placeholder="Tulis ringkasan singkat yang menjelaskan topik dan manfaat utama kelas ini..."
              className={`${FIELD_TEXTAREA_CLASS} min-h-[84px] resize-none`}
            />
          </div>
        </section>

        {/* 2. Jadwal & Lokasi (Stacked Display Block) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-border-default/70">
            <span className="w-6 h-6 rounded-lg bg-zinc-900 text-[#fff19c] dark:bg-[#A3E85A] dark:text-zinc-950 flex items-center justify-center font-bold text-xs tabular-nums">
              2
            </span>
            <h2 className="text-sm font-bold text-text-primary tracking-tight">
              Tanggal, Waktu & Lokasi
            </h2>
          </div>

          <div className="space-y-4">
            {/* Block 1: Tanggal & Waktu */}
            <div className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                <Calendar
                  size={14}
                  className="text-text-secondary"
                  aria-hidden="true"
                />
                <span>Tanggal & Waktu (WIB)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <Label className={FIELD_LABEL_CLASS}>
                    Tanggal Acara <span className="text-red-500">*</span>
                  </Label>
                  <DatePicker value={eventDate} onChange={setEventDate} />
                </div>
                <div>
                  <Label className={FIELD_LABEL_CLASS}>
                    Jam Mulai <span className="text-red-500">*</span>
                  </Label>
                  <TimePicker value={startTime} onChange={setStartTime} />
                </div>
                <div>
                  <Label className={FIELD_LABEL_CLASS}>Jam Selesai</Label>
                  <TimePicker value={endTime} onChange={setEndTime} />
                </div>
              </div>
            </div>

            {/* Block 2: Lokasi / Platform */}
            <div
              ref={venueContainerRef}
              className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-text-primary">
                  <MapPin
                    size={14}
                    className="text-text-secondary"
                    aria-hidden="true"
                  />
                  <span>
                    {registration.delivery_mode === "online"
                      ? "Platform Online"
                      : "Lokasi Tatap Muka / Venue"}
                  </span>
                </div>

                {registration.delivery_mode === "offline" && (
                  <>
                    {matchedVenue ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D] dark:text-emerald-300 bg-[#EDFFF4] dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                        <Building2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>Venue Terdaftar: {matchedVenue.name}</span>
                      </span>
                    ) : location.trim() ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#EA580C] dark:text-orange-300 bg-[#FFF4EE] dark:bg-orange-950/60 px-2 py-0.5 rounded-md">
                        <span>Venue Baru (Auto-Save)</span>
                      </span>
                    ) : null}
                  </>
                )}
              </div>

              <div>
                <Label htmlFor="ws-location" className={FIELD_LABEL_CLASS}>
                  {registration.delivery_mode === "online"
                    ? "Nama Platform Publik"
                    : "Pilih Venue atau Ketik Lokasi Baru"}{" "}
                  <span className="text-red-500">*</span>
                </Label>

                {registration.delivery_mode === "online" ? (
                  <Input
                    id="ws-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Zoom atau Google Meet"
                    className={FIELD_INPUT_CLASS}
                  />
                ) : (
                  <div className="relative">
                    <div className="relative flex items-center">
                      <Input
                        id="ws-location"
                        type="text"
                        required
                        value={location}
                        onFocus={() => setIsVenueDropdownOpen(true)}
                        onChange={(e) => {
                          setLocation(e.target.value);
                          setIsVenueDropdownOpen(true);
                        }}
                        placeholder="Pilih dari daftar venue atau ketik nama lokasi baru..."
                        className={`${FIELD_INPUT_CLASS} pr-16`}
                      />
                      <div className="absolute right-2 flex items-center gap-0.5">
                        {location && (
                          <button
                            type="button"
                            aria-label="Hapus lokasi"
                            onClick={() => {
                              setLocation("");
                              setIsVenueDropdownOpen(true);
                            }}
                            className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Buka daftar venue"
                          onClick={() =>
                            setIsVenueDropdownOpen((open) => !open)
                          }
                          className="p-1.5 rounded-md text-text-muted hover:text-text-primary hover:bg-bg-well transition-colors cursor-pointer"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              isVenueDropdownOpen ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    {isVenueDropdownOpen && (
                      <div className="absolute left-0 right-0 top-11 z-50 bg-bg-card border border-border-default rounded-2xl shadow-lg overflow-hidden">
                        <div className="px-3.5 py-2 border-b border-border-default/60 bg-bg-well/50 flex items-center justify-between text-[10px] font-semibold text-text-muted uppercase tracking-wider">
                          <span>Daftar Venue Tersimpan</span>
                          <span className="tabular-nums">
                            {filteredVenues.length} venue
                          </span>
                        </div>

                        <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                          {filteredVenues.map((v) => {
                            const vName = v.name.trim();
                            const vAddr = (v.address || "").trim();
                            const hasDistinct =
                              vAddr &&
                              vAddr.toLowerCase() !== vName.toLowerCase();
                            const locLower = location.trim().toLowerCase();
                            const isSelected =
                              locLower === vName.toLowerCase() ||
                              (hasDistinct &&
                                locLower ===
                                  `${vName.toLowerCase()} - ${vAddr.toLowerCase()}`);

                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => handleSelectVenue(v)}
                                className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-bg-well font-bold text-text-primary"
                                    : "text-text-secondary hover:bg-bg-well hover:text-text-primary"
                                }`}
                              >
                                <Building2
                                  className="w-4 h-4 shrink-0 mt-0.5 text-text-muted"
                                  aria-hidden="true"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-text-primary truncate">
                                      {v.name}
                                    </span>
                                    {v.use_count && v.use_count > 0 ? (
                                      <span className="text-[10px] text-text-muted tabular-nums">
                                        ({v.use_count}x)
                                      </span>
                                    ) : null}
                                  </div>
                                  {hasDistinct && (
                                    <p className="text-[11px] text-text-muted truncate mt-0.5">
                                      {v.address}
                                    </p>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check
                                    className="w-4 h-4 text-text-primary shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}

                          {location.trim() && !matchedVenue && (
                            <button
                              type="button"
                              onClick={() => setIsVenueDropdownOpen(false)}
                              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-left text-xs bg-[#FFF4EE] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-300 font-semibold cursor-pointer mt-1"
                            >
                              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                Gunakan lokasi baru: &ldquo;{location.trim()}&rdquo;
                              </span>
                            </button>
                          )}

                          {filteredVenues.length === 0 && !location.trim() && (
                            <p className="text-xs text-text-muted text-center py-4">
                              Belum ada data venue. Ketik nama lokasi secara manual.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-text-muted mt-1.5">
                  {registration.delivery_mode === "online"
                    ? "Tautan akses rapat dibagikan privat setelah pendaftaran terkonfirmasi. Gunakan opsi Tautan Rapat Privat di bawah jika ingin mengisinya sekarang."
                    : "Pilih dari database venue atau ketik nama lokasi baru secara manual."}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Tentang Acara (About this event) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex items-center gap-2.5 pb-2.5 border-b border-border-default/70">
            <span className="w-6 h-6 rounded-lg bg-zinc-900 text-[#fff19c] dark:bg-[#A3E85A] dark:text-zinc-950 flex items-center justify-center font-bold text-xs tabular-nums">
              3
            </span>
            <h2 className="text-sm font-bold text-text-primary tracking-tight">
              Tentang Acara
            </h2>
          </div>

          <div>
            <Label htmlFor="ws-desc" className={FIELD_LABEL_CLASS}>
              Uraian Lengkap (Opsional)
            </Label>
            <Textarea
              id="ws-desc"
              rows={4}
              value={registration.full_description}
              onChange={(e) => patchReg({ full_description: e.target.value })}
              placeholder="Ceritakan latar belakang acara, materi yang dibahas, target peserta, dan alur sesi..."
              className={FIELD_TEXTAREA_CLASS}
            />
          </div>
        </section>

        {/* 4. Pembicara / Speakers (2-column compact cards matching reference) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2.5 border-b border-border-default/70">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-zinc-900 text-[#fff19c] dark:bg-[#A3E85A] dark:text-zinc-950 flex items-center justify-center font-bold text-xs tabular-nums">
                4
              </span>
              <h2 className="text-sm font-bold text-text-primary tracking-tight">
                Pembicara
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-border-default text-[11px] font-bold text-text-primary tabular-nums">
                {registration.speakers.length}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              {mentors.length > 0 && (
                <div className="w-full sm:w-56">
                  <Select
                    key={mentorPickerKey}
                    value=""
                    onValueChange={handleSelectMentor}
                  >
                    <SelectTrigger className="h-9 rounded-[10px] border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-3 text-xs font-semibold text-text-primary">
                      <SelectValue placeholder="+ Pilih dari Mentor" />
                    </SelectTrigger>
                    <SelectContent>
                      {mentors.map((m) => {
                        const added = registration.speakers.some(
                          (s) =>
                            s.name.trim().toLowerCase() ===
                            m.full_name.trim().toLowerCase()
                        );
                        return (
                          <SelectItem key={m.id} value={m.id}>
                            {m.full_name}
                            {m.occupation ? ` · ${m.occupation}` : ""}
                            {added ? " (Sudah)" : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={addExternalSpeaker}
                className="h-9 px-3.5 rounded-[10px] border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 hover:bg-bg-well text-xs font-semibold text-text-primary cursor-pointer shrink-0"
              >
                <UserPlus size={13} aria-hidden="true" />
                <span>Pembicara Luar</span>
              </Button>
            </div>
          </div>

          {registration.speakers.length === 0 ? (
            <div className="py-6 px-4 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900/30">
              <p className="text-xs text-text-secondary">
                Belum ada pembicara. Pilih dari <strong>Mentor</strong> atau klik <strong>Pembicara Luar</strong> jika ingin menambahkan.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {registration.speakers.map((sp, idx) => {
                const isEditing = editingSpeakerIdx === idx || !sp.name.trim();
                const fromMentor =
                  Boolean(sp.name.trim()) && isMentorSpeaker(sp.name);

                if (isEditing) {
                  return (
                    <div
                      key={idx}
                      className="sm:col-span-2 p-4 rounded-2xl border border-zinc-900/40 dark:border-zinc-500 bg-zinc-50/90 dark:bg-zinc-900/60 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border-default/60">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-text-primary">
                            Edit Pembicara #{idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-zinc-200/80 dark:bg-zinc-800 text-[10px] font-semibold text-text-secondary">
                            {fromMentor ? "Mentor" : "Eksternal"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {sp.name.trim() && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => setEditingSpeakerIdx(null)}
                              className="h-7 px-3 rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-[11px] font-semibold cursor-pointer"
                            >
                              <Check size={12} aria-hidden="true" />
                              <span>Selesai</span>
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeSpeaker(idx)}
                            className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                        <AdminImageUpload
                          variant="avatar"
                          target="avatar"
                          folder="workshop-speakers"
                          cropAspect={3 / 4}
                          cropAspectLabel="3:4 Portrait"
                          maxSizeMB={STANDARD_IMAGE_MAX_SIZE_MB}
                          value={sp.photo_url || ""}
                          onChange={(url) =>
                            updateSpeaker(idx, { photo_url: url })
                          }
                        />

                        <div className="flex-1 w-full space-y-3.5">
                          <div>
                            <Label className={FIELD_LABEL_CLASS}>
                              Nama Pembicara
                            </Label>
                            <Input
                              type="text"
                              value={sp.name}
                              onChange={(e) =>
                                updateSpeaker(idx, { name: e.target.value })
                              }
                              placeholder="Nama lengkap pembicara"
                              className={FIELD_INPUT_CLASS}
                            />
                          </div>
                          <div>
                            <Label className={FIELD_LABEL_CLASS}>
                              Peran / Jabatan
                            </Label>
                            <Input
                              type="text"
                              value={sp.role}
                              onChange={(e) =>
                                updateSpeaker(idx, { role: e.target.value })
                              }
                              placeholder="Contoh: MC / Content Creator"
                              className={FIELD_INPUT_CLASS}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }

                // Clean reference-style Speaker Card (avatar/initials + Name + Role)
                return (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-bg-card hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      {sp.photo_url ? (
                        <img
                          src={sp.photo_url}
                          alt={sp.name}
                          width={56}
                          height={75}
                          className="w-14 aspect-[3/4] rounded-xl object-cover border border-border-default shrink-0"
                        />
                      ) : (
                        <div className="w-14 aspect-[3/4] rounded-xl bg-[#EEF0FF] dark:bg-zinc-800 text-[#4338CA] dark:text-[#fff19c] flex items-center justify-center text-base font-bold shrink-0">
                          {getInitials(sp.name)}
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold mr-1 ${
                            fromMentor
                              ? "bg-[#fff19c] text-zinc-900 dark:bg-[#A3E85A]/20 dark:text-[#A3E85A]"
                              : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                          }`}
                        >
                          {fromMentor ? "Mentor" : "Eksternal"}
                        </span>
                        <button
                          type="button"
                          aria-label={`Ubah ${sp.name}`}
                          onClick={() => setEditingSpeakerIdx(idx)}
                          className="w-7 h-7 rounded-lg hover:bg-bg-well text-text-secondary hover:text-text-primary flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${sp.name}`}
                          onClick={() => removeSpeaker(idx)}
                          className="w-7 h-7 rounded-lg hover:bg-red-500/10 text-text-muted hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">
                        {sp.name}
                      </p>
                      <p className="text-xs text-text-secondary truncate">
                        {sp.role || "Pembicara"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 5. Tiket & Kuota */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-border-default/70">
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-lg bg-zinc-900 text-[#fff19c] dark:bg-[#A3E85A] dark:text-zinc-950 flex items-center justify-center font-bold text-xs tabular-nums">
                5
              </span>
              <h2 className="text-sm font-bold text-text-primary tracking-tight">
                Tiket & Kuota
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="ws-capacity"
                  className="text-[11px] font-semibold text-text-secondary whitespace-nowrap"
                >
                  Kapasitas Total <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="ws-capacity"
                  type="text"
                  inputMode="numeric"
                  required
                  value={capacity === 0 ? "0" : String(capacity)}
                  onChange={(e) => setCapacity(parseDigitsToInt(e.target.value))}
                  placeholder="0"
                  className="w-20 h-8 rounded-lg border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 px-2.5 text-xs font-bold text-center tabular-nums"
                />
              </div>
              <span className="text-[11px] text-text-secondary tabular-nums">
                ({totalTicketQuota}/{capacity})
              </span>
            </div>
          </div>

          {quotaExceeded && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 text-xs font-medium">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              <span>
                Total kuota tiket ({totalTicketQuota}) melebihi kapasitas acara ({capacity}).
              </span>
            </div>
          )}

          <div className="space-y-3">
            {registration.ticket_types.map((ticket, idx) => (
              <div
                key={ticket.id || idx}
                className="p-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <Label className={FIELD_LABEL_CLASS}>Nama Tiket</Label>
                    <Input
                      type="text"
                      value={ticket.name}
                      onChange={(e) =>
                        updateTicket(idx, { name: e.target.value })
                      }
                      placeholder="Umum"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <Label className={FIELD_LABEL_CLASS}>
                      Harga (Kosong = Gratis)
                    </Label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={formatRupiahDisplay(ticket.price)}
                      onChange={(e) =>
                        updateTicket(idx, {
                          price: parseDigitsToInt(e.target.value),
                        })
                      }
                      placeholder="Rp 0 (Gratis)"
                      className={`${FIELD_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className={FIELD_LABEL_CLASS}>Kuota</Label>
                    <Input
                      type="text"
                      inputMode="numeric"
                      value={ticket.quota === 0 ? "0" : String(ticket.quota)}
                      onChange={(e) =>
                        updateTicket(idx, {
                          quota: parseDigitsToInt(e.target.value),
                        })
                      }
                      placeholder="0"
                      className={`${FIELD_INPUT_CLASS} tabular-nums`}
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-end gap-1.5">
                    <div className="flex-1 min-w-0">
                      <Label className={FIELD_LABEL_CLASS}>
                        Syarat Peserta
                      </Label>
                      <Select
                        value={ticket.audience}
                        onValueChange={(val) =>
                          updateTicket(idx, {
                            audience: val as TicketAudience,
                          })
                        }
                      >
                        <SelectTrigger className={FIELD_SELECT_TRIGGER_CLASS}>
                          <SelectValue placeholder="Pilih syarat" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public">Umum</SelectItem>
                          <SelectItem value="member">Khusus Member</SelectItem>
                          <SelectItem value="invite">Undangan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {registration.ticket_types.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Hapus kategori tiket"
                        onClick={() => removeTicket(idx)}
                        className="h-10 w-10 rounded-[10px] border-zinc-300 dark:border-zinc-700 text-red-500 hover:bg-red-500/10 hover:text-red-600 shrink-0 cursor-pointer"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </Button>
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
                      fee_mode:
                        ticket.fee_mode === "custom" ? "custom" : "global",
                      fee_type:
                        ticket.fee_type === "percentage"
                          ? "percentage"
                          : "flat",
                      fee_value:
                        ticket.fee_value !== undefined &&
                        ticket.fee_value !== null
                          ? String(ticket.fee_value)
                          : "1000",
                    }}
                    onChange={(nextFee) =>
                      updateTicket(idx, {
                        fee_mode: nextFee.fee_mode,
                        fee_type:
                          nextFee.fee_mode === "custom"
                            ? nextFee.fee_type
                            : null,
                        fee_value:
                          nextFee.fee_mode === "custom"
                            ? Number(
                                String(nextFee.fee_value).replace(",", ".")
                              ) || 0
                            : null,
                      })
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addTicket}
            className="w-full py-2.5 border border-dashed border-zinc-300 dark:border-zinc-700 text-xs text-text-secondary hover:text-text-primary hover:border-zinc-900 dark:hover:border-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/50 rounded-xl font-semibold flex justify-center items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Tambah Kategori Tiket</span>
          </button>

          {/* Membership Switch Card */}
          <div
            className={`flex items-center justify-between gap-4 p-4 rounded-2xl border transition-colors ${
              registration.includes_membership
                ? "bg-[#fff19c]/25 border-amber-400/60 dark:bg-[#A3E85A]/10 dark:border-[#A3E85A]/30"
                : "bg-zinc-50/80 dark:bg-zinc-900/40 border-zinc-200/90 dark:border-zinc-800"
            }`}
          >
            <div className="space-y-0.5">
              <Label
                htmlFor="ws-membership-switch"
                className="text-xs font-bold text-text-primary cursor-pointer"
              >
                Termasuk membership Panggung Kreator
              </Label>
              <p className="text-[11px] text-text-secondary">
                Peserta non-member otomatis menjadi member setelah pendaftaran terkonfirmasi.
              </p>
            </div>
            <Switch
              id="ws-membership-switch"
              checked={registration.includes_membership}
              onCheckedChange={(checked) =>
                patchReg({ includes_membership: checked })
              }
              className="cursor-pointer shrink-0"
            />
          </div>
        </section>

        {/* Pengaturan Opsional Lainnya (Progressive Disclosure) */}
        <section className="space-y-4 pt-2 border-t border-border-default/70">
          <div>
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
              Pengaturan Tambahan (Opsional)
            </h3>
            <p className="text-[11px] text-text-muted mt-0.5">
              Klik hanya bagian yang ingin dilengkapi sekarang.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {optionalChips.map((chip) => {
              const isOpen = openSections[chip.key];
              return (
                <button
                  key={chip.key}
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleOptionalSection(chip.key)}
                  className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    isOpen
                      ? "bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white"
                      : "bg-white dark:bg-zinc-900/60 text-text-primary border-zinc-300 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-400"
                  }`}
                >
                  {isOpen ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fff19c] dark:bg-zinc-900" />
                  ) : (
                    <Plus size={13} aria-hidden="true" />
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4">
            {/* Poin Manfaat */}
            {openSections.benefits && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Poin Manfaat (1 poin per baris)
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("benefits")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <Textarea
                  rows={3}
                  value={registration.benefitsText}
                  onChange={(e) => patchReg({ benefitsText: e.target.value })}
                  placeholder={
                    "Latihan panggung langsung\nUmpan balik dari mentor\nMateri PDF siap pakai"
                  }
                  className={FIELD_TEXTAREA_CLASS}
                />
              </div>
            )}

            {/* Petunjuk Lokasi / Akses Privat Online */}
            {openSections.access && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    {registration.delivery_mode === "online"
                      ? "Tautan Rapat Privat (Hanya Peserta Terkonfirmasi)"
                      : "Petunjuk Lokasi / Alamat Lengkap"}
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("access")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>

                {registration.delivery_mode === "offline" ? (
                  <Textarea
                    rows={2}
                    value={registration.location_instructions}
                    onChange={(e) =>
                      patchReg({ location_instructions: e.target.value })
                    }
                    placeholder="Contoh: Lantai 2 ruang auditorium, parkir tersedia di basement"
                    className={FIELD_TEXTAREA_CLASS}
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="ws-meet-url" className={FIELD_LABEL_CLASS}>
                        Tautan Rapat (Zoom / Meet)
                      </Label>
                      <Input
                        id="ws-meet-url"
                        type="url"
                        value={registration.private_access.meeting_url || ""}
                        onChange={(e) =>
                          patchReg({
                            private_access: {
                              ...registration.private_access,
                              meeting_url: e.target.value,
                            },
                          })
                        }
                        placeholder="https://us02web.zoom.us/j/..."
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <Label htmlFor="ws-meet-note" className={FIELD_LABEL_CLASS}>
                        Passcode / Instruksi Masuk
                      </Label>
                      <Input
                        id="ws-meet-note"
                        type="text"
                        value={
                          registration.private_access.access_instructions || ""
                        }
                        onChange={(e) =>
                          patchReg({
                            private_access: {
                              ...registration.private_access,
                              access_instructions: e.target.value,
                            },
                          })
                        }
                        placeholder="Passcode atau catatan masuk ruang rapat"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Periode Pendaftaran */}
            {openSections.window && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Periode Pendaftaran (WIB)
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("window")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="ws-open-at" className={FIELD_LABEL_CLASS}>
                      Pendaftaran Dibuka
                    </Label>
                    <Input
                      id="ws-open-at"
                      type="datetime-local"
                      value={registration.registration_opens_at}
                      onChange={(e) =>
                        patchReg({ registration_opens_at: e.target.value })
                      }
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ws-close-at" className={FIELD_LABEL_CLASS}>
                      Pendaftaran Ditutup
                    </Label>
                    <Input
                      id="ws-close-at"
                      type="datetime-local"
                      value={registration.registration_closes_at}
                      onChange={(e) =>
                        patchReg({ registration_closes_at: e.target.value })
                      }
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Kebijakan Refund & Kontak Bantuan */}
            {openSections.support && (
              <div className="p-4 rounded-2xl border border-amber-300/60 dark:border-amber-800/50 bg-[#FFFDF5] dark:bg-amber-950/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
                    <Info size={13} aria-hidden="true" />
                    <span>Kebijakan Refund & Kontak Bantuan</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("support")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="ws-refund" className={FIELD_LABEL_CLASS}>
                      Kebijakan Batal & Refund
                    </Label>
                    <Input
                      id="ws-refund"
                      type="text"
                      value={registration.refund_policy}
                      onChange={(e) =>
                        patchReg({ refund_policy: e.target.value })
                      }
                      placeholder="Tiket berbayar yang sudah dibeli tidak dapat dibatalkan atau direfund."
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ws-contact" className={FIELD_LABEL_CLASS}>
                      Kontak Bantuan
                    </Label>
                    <Input
                      id="ws-contact"
                      type="text"
                      value={registration.support_contact}
                      onChange={(e) =>
                        patchReg({ support_contact: e.target.value })
                      }
                      placeholder="WhatsApp admin atau email bantuan"
                      className={FIELD_INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Fitur Operasional */}
            {openSections.operations && (
              <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider">
                    Fitur Operasional Tambahan
                  </h4>
                  <button
                    type="button"
                    onClick={() => toggleOptionalSection("operations")}
                    className="text-[11px] font-semibold text-text-muted hover:text-text-primary cursor-pointer"
                  >
                    Sembunyikan
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {OPERATIONAL_OPTIONS.map(({ key, label }) => {
                    const checked = Boolean(registration.options[key]);
                    return (
                      <label
                        key={key}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer select-none transition-colors ${
                          checked
                            ? "border-zinc-900 dark:border-zinc-300 bg-bg-card text-text-primary"
                            : "border-zinc-200 dark:border-zinc-800 bg-bg-card/70 text-text-secondary hover:text-text-primary"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(val) =>
                            patchReg({
                              options: {
                                ...registration.options,
                                [key]: Boolean(val),
                              },
                            })
                          }
                          className="cursor-pointer"
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-5 border-t border-border-default">
          <p className="text-[11px] text-text-muted">
            {mode === "create"
              ? "Disimpan sebagai draf terlebih dahulu sampai Anda menerbitkannya."
              : "Perubahan langsung tersimpan pada kelas ini."}
          </p>

          <div className="flex items-center gap-3">
            <Link
              href={backHref}
              className="flex-1 sm:flex-initial sm:w-32 h-10 rounded-[10px] border border-zinc-300 dark:border-zinc-700 bg-bg-well/60 hover:bg-bg-well text-xs font-bold text-text-secondary hover:text-text-primary transition-colors flex items-center justify-center"
            >
              Batal
            </Link>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial sm:w-44 h-10 rounded-[10px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#A3E85A] dark:text-zinc-950 dark:hover:bg-[#A3E85A]/90 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>
                  {mode === "create" ? "Simpan Draf" : "Simpan Perubahan"}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Preview Modal (mirroring the reference event layout) */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Pratinjau Halaman Acara"
        subtitle={effectiveSlug ? `/acara/${effectiveSlug}` : "Draf Workshop"}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-5 pb-2">
          <div className="inline-flex p-1 rounded-[10px] bg-zinc-100 dark:bg-zinc-900 border border-border-default">
            {(
              [
                ["guest", "Tampilan Tamu"],
                ["member", "Tampilan Member"],
              ] as const
            ).map(([role, label]) => (
              <button
                key={role}
                type="button"
                onClick={() => setPreviewRole(role)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-colors cursor-pointer ${
                  previewRole === role
                    ? "bg-white dark:bg-zinc-800 text-text-primary border border-border-default/60"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {registration.poster_url && (
            <div className="rounded-2xl border border-border-default overflow-hidden aspect-[4/3] bg-bg-well">
              <img
                src={registration.poster_url}
                alt={registration.poster_alt || title || "Poster workshop"}
                width={1600}
                height={1200}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Badges + Title + Summary */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-bg-well border border-border-default text-[11px] font-semibold text-text-primary">
                {registration.delivery_mode === "online" ? "Online" : "Offline"}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-bg-well border border-border-default text-[11px] font-medium text-text-secondary">
                {PROGRAM_TYPE_LABELS[eventType] || "Workshop"}
              </span>
            </div>

            <h3 className="text-xl font-bold tracking-tight text-text-primary">
              {title || "Judul Workshop Belum Diisi"}
            </h3>

            {registration.summary && (
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                {registration.summary}
              </p>
            )}
          </div>

          {/* 2-Box Date & Location Card */}
          <div className="grid grid-cols-1 sm:grid-cols-2 rounded-2xl border border-border-default divide-y sm:divide-y-0 sm:divide-x divide-border-default bg-bg-well/30">
            <div className="p-3.5 flex items-start gap-2.5">
              <Calendar size={15} className="text-text-muted mt-0.5 shrink-0" />
              <div className="text-xs tabular-nums">
                <span className="text-[11px] text-text-muted block">
                  Tanggal & Waktu
                </span>
                <p className="font-bold text-text-primary mt-0.5">
                  {formattedDatePreview}
                </p>
                <p className="text-text-secondary">
                  {startTime || "--:--"}
                  {endTime ? ` - ${endTime}` : ""} WIB
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-2.5">
              <MapPin size={15} className="text-text-muted mt-0.5 shrink-0" />
              <div className="text-xs">
                <span className="text-[11px] text-text-muted block">Lokasi</span>
                <p className="font-bold text-text-primary mt-0.5">
                  {location ||
                    (registration.delivery_mode === "online"
                      ? "Platform TBA"
                      : "Lokasi TBA")}
                </p>
                <p className="text-[11px] text-text-secondary">
                  {registration.delivery_mode === "online"
                    ? "Tautan akses dibagikan setelah pendaftaran."
                    : registration.location_instructions || "Acara tatap muka"}
                </p>
              </div>
            </div>
          </div>

          {/* About this event */}
          {registration.full_description && (
            <div className="space-y-1.5">
              <h4 className="text-sm font-bold text-text-primary">
                Tentang Acara
              </h4>
              <p className="text-xs text-text-secondary whitespace-pre-line leading-relaxed">
                {registration.full_description}
              </p>
            </div>
          )}

          {/* Speakers 2-col grid */}
          {registration.speakers.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-text-primary">
                  Pembicara
                </h4>
                <span className="px-2 py-0.5 rounded-md bg-bg-well text-[11px] font-bold text-text-secondary tabular-nums">
                  {registration.speakers.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {registration.speakers.map((sp, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-2xl border border-border-default bg-bg-card space-y-2.5"
                  >
                    {sp.photo_url ? (
                      <img
                        src={sp.photo_url}
                        alt={sp.name || "Pembicara"}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#EEF0FF] dark:bg-zinc-800 text-[#4338CA] dark:text-[#fff19c] flex items-center justify-center text-sm font-bold">
                        {getInitials(sp.name || "P")}
                      </div>
                    )}
                    <div>
                      <p className="text-xs font-bold text-text-primary">
                        {sp.name || "Pembicara"}
                      </p>
                      <p className="text-[11px] text-text-secondary">
                        {sp.role || "-"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tickets */}
          <div className="space-y-2.5 p-4 rounded-2xl border border-border-default bg-bg-well/30">
            <h4 className="text-sm font-bold text-text-primary">Tiket</h4>
            {registration.ticket_types.map((t, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-xl border border-border-default bg-bg-card text-xs"
              >
                <div>
                  <p className="font-semibold text-text-primary">
                    {t.name || "Umum"}
                  </p>
                  <p className="text-[11px] text-text-muted tabular-nums">
                    Kuota: {t.quota} · {t.audience}
                  </p>
                </div>
                <p className="font-bold text-text-primary tabular-nums">
                  {t.price === 0 ? "Gratis" : formatRupiahDisplay(t.price)}
                </p>
              </div>
            ))}

            {registration.includes_membership && (
              <div className="p-3 rounded-xl bg-[#EDFFF4] dark:bg-emerald-950/40 text-[#15803D] dark:text-emerald-300 text-xs">
                <strong>Termasuk membership:</strong>{" "}
                {previewRole === "guest"
                  ? "Peserta non-member otomatis menjadi member Panggung Kreator setelah konfirmasi."
                  : "Akun member Anda sudah aktif."}
              </div>
            )}

            {registration.refund_policy && (
              <div className="p-3 rounded-xl bg-[#FFFDF5] dark:bg-amber-950/30 border border-amber-300/60 dark:border-amber-800/50 text-amber-900 dark:text-amber-300 text-[11px] flex items-start gap-2">
                <Info size={13} className="shrink-0 mt-0.5" />
                <span>{registration.refund_policy}</span>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </form>
  );
}
