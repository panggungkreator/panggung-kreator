"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  Building2,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  X,
  Image as ImageIcon,
  Upload,
  FileText,
  Globe,
  Phone,
  User,
} from "lucide-react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  addDarkBackgroundToLogo,
  analyzeLogoVisual,
  compressImageLossless,
  invertImageToDark,
} from "@/lib/utils/image-compress";
import { deleteStorageFile } from "@/lib/supabase/storage-cleanup";
import { STANDARD_IMAGE_MAX_SIZE_MB } from "@/components/admin/AdminImageUpload";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { savePartnerAction } from "@/lib/actions/partner-actions";
import { toast } from "sonner";

const FIELD_INPUT_CLASS =
  "w-full h-11 rounded-[10px] border border-zinc-300/90 bg-white px-3.5 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/20 transition-colors";

const FIELD_LABEL_CLASS =
  "mb-2 block text-xs font-semibold text-zinc-800 dark:text-zinc-200";

const ALLOWED_LOGO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function InstagramIcon({ size = 14, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

interface Partner {
  id: string;
  name: string;
  type: string;
  logo_url?: string;
  logo_dark_white?: boolean;
  website_url: string;
  instagram_url: string;
  contact_person: string;
  contact_wa: string;
  description: string;
  is_active: boolean;
}

export interface VenueItem {
  id: string;
  name: string;
  address?: string;
  city?: string;
  use_count?: number;
}

interface AddPartnerClientProps {
  initialPartner: Partner | null;
  venues?: VenueItem[];
}

const PARTNER_TYPES = [
  { value: "kafe", label: "Kafe / Venue" },
  { value: "kampus", label: "Kampus / Sekolah" },
  { value: "brand", label: "Brand / Bisnis" },
  { value: "media", label: "Media Partner" },
  { value: "sponsor", label: "Sponsor" },
  { value: "lainnya", label: "Lainnya" },
];

const formatPhone = (val: string): string => {
  let digits = val.replace(/\D/g, "");
  if (digits.length > 0 && !digits.startsWith("0")) {
    digits = "0" + digits;
  }
  if (digits.length > 13) {
    digits = digits.substring(0, 13);
  }
  const parts = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.substring(i, i + 4));
  }
  return parts.join("-");
};

const formatInstagram = (val: string): string => {
  let cleaned = val.trim();
  if (!cleaned) return "";

  if (cleaned.includes("instagram.com/")) {
    const parts = cleaned.split("instagram.com/");
    if (parts.length > 1) {
      cleaned = parts[1].split(/[?#\/]/)[0];
    }
  }

  if (cleaned.startsWith("@")) {
    cleaned = cleaned.substring(1);
  }

  cleaned = cleaned.replace(/[^a-zA-Z0-9._]/g, "");
  return cleaned ? "@" + cleaned : "";
};

export default function AddPartnerClient({ initialPartner, venues = [] }: AddPartnerClientProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Form states
  const [name, setName] = useState(initialPartner?.name || "");
  const [type, setType] = useState(initialPartner?.type || "kafe");
  const [websiteUrl, setWebsiteUrl] = useState(initialPartner?.website_url || "");
  const [instagramUrl, setInstagramUrl] = useState(
    initialPartner?.instagram_url ? formatInstagram(initialPartner.instagram_url) : ""
  );
  const [contactPerson, setContactPerson] = useState(initialPartner?.contact_person || "");
  const [contactWa, setContactWa] = useState(
    initialPartner?.contact_wa ? formatPhone(initialPartner.contact_wa) : ""
  );
  const [description, setDescription] = useState(initialPartner?.description || "");
  const [isActive, setIsActive] = useState(initialPartner?.is_active ?? true);

  // Logo upload & compression states (1 file + CSS dark mode flag)
  const logoInputRef = React.useRef<HTMLInputElement>(null);
  const [existingLogo, setExistingLogo] = useState<string>(initialPartner?.logo_url || "");
  const [originalLogoFile, setOriginalLogoFile] = useState<File | null>(null);
  const [newLogoFile, setNewLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string>(initialPartner?.logo_url || "");
  const [isCompressingLogo, setIsCompressingLogo] = useState(false);
  const [isTransformingLogo, setIsTransformingLogo] = useState(false);
  const [logoTreatment, setLogoTreatment] = useState<"original" | "dark-bg" | "invert">("original");
  const [logoDarkWhite, setLogoDarkWhite] = useState<boolean>(
    initialPartner?.logo_dark_white !== false
  );
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [logoMeta, setLogoMeta] = useState<string>("");
  const [logoError, setLogoError] = useState<string>("");

  // Collapsible additional details accordion state (default open if any additional field is filled in edit mode)
  const hasInitialDetails = Boolean(
    initialPartner?.description?.trim() ||
    initialPartner?.contact_person?.trim() ||
    initialPartner?.contact_wa?.trim() ||
    initialPartner?.instagram_url?.trim() ||
    initialPartner?.website_url?.trim()
  );
  const [isDetailsOpen, setIsDetailsOpen] = useState(hasInitialDetails);

  // Status perhitungan kelengkapan field tambahan di dalam accordion
  const filledCount = [
    Boolean(description.trim()),
    Boolean(contactPerson.trim()),
    Boolean(contactWa.trim()),
    Boolean(instagramUrl.trim()),
    Boolean(websiteUrl.trim()),
  ].filter(Boolean).length;
  const hasActiveDetails = filledCount > 0;

  // Cleanup object URL preview on unmount or change
  React.useEffect(() => {
    return () => {
      if (logoPreview && logoPreview.startsWith("blob:")) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  const fetchExistingLogoAsFile = async (): Promise<File | null> => {
    if (originalLogoFile) return originalLogoFile;
    if (!existingLogo) return null;
    const response = await fetch(existingLogo);
    if (!response.ok) {
      throw new Error("Gagal mengambil file logo yang tersimpan.");
    }
    const blob = await response.blob();
    const ext = blob.type.split("/")[1]?.replace("svg+xml", "svg") || "webp";
    const file = new File([blob], `partner-logo.${ext}`, {
      type: blob.type || "image/webp",
    });
    setOriginalLogoFile(file);
    return file;
  };

  // Process selected or dropped logo file (1 file + auto CSS dark mode flag)
  const processLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setLogoError("");

    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      const msg = "File harus berupa gambar PNG, JPG, WebP, atau SVG.";
      setLogoError(msg);
      toast.error(msg);
      return;
    }

    const maxBytes = STANDARD_IMAGE_MAX_SIZE_MB * 1024 * 1024;
    if (file.size > maxBytes) {
      const msg = `Ukuran file maksimal ${STANDARD_IMAGE_MAX_SIZE_MB}MB (file Anda ${formatFileSize(file.size)}).`;
      setLogoError(msg);
      toast.error(msg);
      return;
    }

    setIsCompressingLogo(true);
    try {
      const result = await compressImageLossless(file, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.92,
      });

      const finalFile = result.file.size <= file.size ? result.file : file;
      if (finalFile.size > maxBytes) {
        throw new Error(`Ukuran hasil gambar melebihi batas ${STANDARD_IMAGE_MAX_SIZE_MB}MB.`);
      }

      const formatLabel =
        finalFile.type === "image/webp"
          ? "WebP"
          : finalFile.type === "image/svg+xml"
            ? "SVG"
            : "Asli";
      const savedText =
        finalFile.size < file.size
          ? ` · hemat ${Math.max(1, Math.round((1 - finalFile.size / file.size) * 100))}%`
          : "";

      setOriginalLogoFile(finalFile);

      const { hasTransparency, isPredominantlyLight } = await analyzeLogoVisual(finalFile);

      if (isPredominantlyLight) {
        // Logo putih transparan: ubah ke hitam transparan agar tajam di Light Mode & otomatis putih via CSS di Dark Mode (hanya 1 file!)
        const invertedFile = await invertImageToDark(finalFile, {
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.92,
        });
        setNewLogoFile(invertedFile);
        setLogoTreatment("invert");
        setLogoDarkWhite(true);
        setLogoPreview(URL.createObjectURL(invertedFile));
        setLogoMeta(`${formatFileSize(invertedFile.size)} · WebP · Hitam`);
        toast.success("Logo putih disesuaikan untuk Light Mode & otomatis tampil putih di Dark Mode.");
      } else {
        setNewLogoFile(finalFile);
        setLogoTreatment("original");
        setLogoDarkWhite(hasTransparency);
        setLogoPreview(URL.createObjectURL(finalFile));
        setLogoMeta(`${formatFileSize(finalFile.size)} · ${formatLabel}${savedText}`);
        toast.success(
          hasTransparency
            ? `Logo siap (${formatFileSize(finalFile.size)}) · otomatis putih di Dark Mode`
            : `Logo siap diunggah (${formatFileSize(finalFile.size)} · ${formatLabel})`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memproses logo.";
      setLogoError(msg);
      toast.error(msg);
    } finally {
      setIsCompressingLogo(false);
    }
  };

  const handleApplyLogoTreatment = async (mode: "original" | "dark-bg" | "invert") => {
    if (isTransformingLogo || mode === logoTreatment) return;
    if (!originalLogoFile && !existingLogo) return;
    setLogoError("");

    if (mode === "original") {
      if (originalLogoFile) {
        const formatLabel =
          originalLogoFile.type === "image/webp"
            ? "WebP"
            : originalLogoFile.type === "image/svg+xml"
              ? "SVG"
              : "Asli";
        setNewLogoFile(originalLogoFile);
        setLogoTreatment("original");
        setLogoPreview(URL.createObjectURL(originalLogoFile));
        setLogoMeta(`${formatFileSize(originalLogoFile.size)} · ${formatLabel}`);
      } else if (existingLogo) {
        setNewLogoFile(null);
        setLogoTreatment("original");
        setLogoPreview(existingLogo);
        setLogoMeta("");
      }
      return;
    }

    setIsTransformingLogo(true);
    try {
      const sourceFile = await fetchExistingLogoAsFile();
      if (!sourceFile) return;

      if (mode === "dark-bg") {
        const darkBgFile = await addDarkBackgroundToLogo(sourceFile, {
          backgroundColor: "#1a1a1a",
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.92,
        });
        setNewLogoFile(darkBgFile);
        setLogoTreatment("dark-bg");
        setLogoDarkWhite(false);
        setLogoPreview(URL.createObjectURL(darkBgFile));
        setLogoMeta(`${formatFileSize(darkBgFile.size)} · Latar #1a1a1a`);
      } else {
        const invertedFile = await invertImageToDark(sourceFile, {
          maxWidth: 1600,
          maxHeight: 1600,
          quality: 0.92,
        });
        setNewLogoFile(invertedFile);
        setLogoTreatment("invert");
        setLogoDarkWhite(true);
        setLogoPreview(URL.createObjectURL(invertedFile));
        setLogoMeta(`${formatFileSize(invertedFile.size)} · Hitam`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal memproses tampilan logo.";
      setLogoError(msg);
      toast.error(msg);
    } finally {
      setIsTransformingLogo(false);
    }
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    void processLogoFile(file);
  };

  const handleLogoDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCompressingLogo) setIsDraggingLogo(true);
  };

  const handleLogoDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingLogo(false);
  };

  const handleLogoDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingLogo(false);
    if (isCompressingLogo) return;
    const file = e.dataTransfer.files?.[0];
    void processLogoFile(file);
  };

  const handleRemoveLogo = () => {
    if (logoPreview && logoPreview.startsWith("blob:")) {
      URL.revokeObjectURL(logoPreview);
    }
    setOriginalLogoFile(null);
    setNewLogoFile(null);
    setLogoPreview("");
    setExistingLogo("");
    setLogoTreatment("original");
    setLogoDarkWhite(true);
    setLogoMeta("");
    setLogoError("");
  };

  // Dynamic Venue selection states (when category is Kafe / Venue)
  const [venueList, setVenueList] = useState<VenueItem[]>(venues);
  const [isVenueDropdownOpen, setIsVenueDropdownOpen] = useState(false);
  const venueContainerRef = React.useRef<HTMLDivElement>(null);

  // Sync props venues jika berubah atau lakukan client-side fetch jika kosong
  React.useEffect(() => {
    if (venues && venues.length > 0) {
      setVenueList(venues);
    } else {
      // Fallback: ambil data langsung dari supabase client jika server component belum terkirim
      import("@/lib/supabase/client").then(({ createClient }) => {
        const supabase = createClient();
        supabase
          .from("venues")
          .select("*")
          .order("name", { ascending: true })
          .then((res: { data: any; error: any }) => {
            if (res.data && !res.error) {
              setVenueList(
                res.data.map((v: any) => ({
                  id: v.id,
                  name: v.name,
                  address: v.address || "",
                  city: v.city || "",
                  use_count: v.use_count || 0,
                }))
              );
            }
          });
      });
    }
  }, [venues]);

  // Close venue dropdown on outside click
  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        venueContainerRef.current &&
        !venueContainerRef.current.contains(e.target as Node)
      ) {
        setIsVenueDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Filtered venues based on typed name
  const filteredVenues = React.useMemo(() => {
    if (!name.trim()) return venueList;
    const q = name.toLowerCase().trim();
    return venueList.filter((v) => {
      const vName = v.name.toLowerCase();
      const vAddress = (v.address || "").toLowerCase();
      return vName.includes(q) || vAddress.includes(q);
    });
  }, [name, venueList]);

  // Check if current name matches an existing venue
  const matchedVenue = React.useMemo(() => {
    if (!name.trim()) return null;
    const q = name.toLowerCase().trim();
    return venueList.find((v) => v.name.toLowerCase().trim() === q);
  }, [name, venueList]);

  const handleSelectVenue = (v: VenueItem) => {
    setName(v.name);
    setIsVenueDropdownOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Nama partner wajib diisi.");
      return;
    }

    setIsSubmitting(true);

    const supabase = createClient();
    let uploadedLogoUrl = "";

    try {
      let finalLogoUrl = existingLogo;

      // 1. Unggah 1 file logo saja (hemat storage; versi putih dark mode memakai CSS filter)
      if (newLogoFile) {
        const ext = newLogoFile.name.split(".").pop()?.toLowerCase() || "webp";
        const fileName = `partner_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("partners")
          .upload(fileName, newLogoFile, {
            cacheControl: "3600",
            upsert: false,
            contentType: newLogoFile.type || "image/webp",
          });

        if (uploadError) {
          throw new Error("Gagal mengunggah logo: " + uploadError.message);
        }

        const {
          data: { publicUrl },
        } = supabase.storage.from("partners").getPublicUrl(fileName);

        uploadedLogoUrl = publicUrl;
        finalLogoUrl = publicUrl;
      } else if (!existingLogo) {
        finalLogoUrl = "";
      }

      // 2. Simpan data partner via server action
      const res = await savePartnerAction(
        {
          name: name.trim(),
          type: type,
          logo_url: finalLogoUrl,
          logo_dark_white: logoDarkWhite,
          website_url: websiteUrl.trim(),
          instagram_url: instagramUrl.trim().replace(/^@/, ""),
          contact_person: contactPerson.trim(),
          contact_wa: contactWa.trim(),
          description: description.trim(),
          is_active: isActive,
        },
        initialPartner?.id
      );

      if (!res.success) {
        if (uploadedLogoUrl) {
          await deleteStorageFile(supabase, uploadedLogoUrl);
        }
        throw new Error(res.error || "Gagal menyimpan data partner.");
      }

      // 3. Setelah simpan DB berhasil, bersihkan file lama yang sudah diganti/dilepas
      if (initialPartner?.logo_url && initialPartner.logo_url !== finalLogoUrl) {
        await deleteStorageFile(supabase, initialPartner.logo_url);
      }

      toast.success(
        initialPartner ? "Partner berhasil diperbarui!" : "Partner baru berhasil ditambahkan!"
      );
      router.push("/admin/partner");
      router.refresh();
    } catch (err: unknown) {
      if (uploadedLogoUrl) {
        await deleteStorageFile(supabase, uploadedLogoUrl);
      }
      console.error(err);
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan.";
      setFormError(msg);
      toast.error("Gagal menyimpan partner: " + msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-24 md:pb-12 text-zinc-950 dark:text-zinc-50">
      {/* ═══ TOP HEADER ═══ */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/admin/partner"
            aria-label="Kembali ke Daftar Partner"
            className="flex size-10 shrink-0 items-center justify-center rounded-full border border-zinc-200/90 bg-white text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white dark:focus-visible:outline-white"
            title="Kembali ke Daftar Partner"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <span className="text-[9px] uppercase tracking-[0.25em] font-bold text-zinc-500 dark:text-zinc-400">
              [ KOMUNITAS ]
            </span>
            <h1 className="truncate text-lg font-bold tracking-tight text-zinc-950 sm:text-2xl dark:text-white">
              {initialPartner ? "Edit Partner & Kolaborator" : "Tambah Partner Baru"}
            </h1>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-zinc-950 px-3 py-1 text-[11px] font-bold tracking-tight text-white dark:bg-white dark:text-zinc-950">
          {initialPartner ? "Mode Edit" : "Baru"}
        </span>
      </div>

      {/* ═══ FORM CONTAINER ═══ */}
      <div className="rounded-2xl border border-zinc-200/90 bg-white p-5 text-zinc-950 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:rounded-3xl sm:p-7 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo / Avatar Partner Upload (Drag & Drop + Visually-Lossless WebP) */}
          <div className="rounded-2xl border border-zinc-200/90 bg-zinc-50/90 p-4 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Logo / Avatar Partner
              </label>
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                {logoMeta || `Opsional · Maks. ${STANDARD_IMAGE_MAX_SIZE_MB}MB`}
              </span>
            </div>

            <input
              ref={logoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleLogoChange}
              className="sr-only"
              disabled={isCompressingLogo}
            />

            {logoPreview ? (
              <div className="space-y-3">
                {/* Pratinjau berdampingan Light Mode & Dark Mode (1 file, CSS filter) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Light Mode Preview */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Light Mode
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400 tabular-nums">
                        {logoMeta || "Tersimpan"}
                      </span>
                    </div>
                    <div
                      onDragOver={handleLogoDragOver}
                      onDragEnter={handleLogoDragOver}
                      onDragLeave={handleLogoDragLeave}
                      onDrop={handleLogoDrop}
                      className={`relative rounded-xl overflow-hidden border h-36 w-full bg-white flex items-center justify-center p-4 transition-colors ${
                        isDraggingLogo
                          ? "border-2 border-zinc-950"
                          : "border-zinc-300/90 dark:border-zinc-700"
                      }`}
                    >
                      <img
                        src={logoPreview}
                        alt="Preview Logo Light Mode"
                        className="w-full h-full object-contain"
                      />
                      {(isCompressingLogo || isTransformingLogo) && (
                        <div className="absolute inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center text-white">
                          <Loader2 className="w-5 h-5 animate-spin" />
                        </div>
                      )}
                      {isDraggingLogo && !isCompressingLogo && !isTransformingLogo && (
                        <div className="absolute inset-0 bg-zinc-950/70 flex items-center justify-center text-white text-xs font-bold">
                          Lepaskan untuk ganti logo
                        </div>
                      )}
                    </div>
                    <div
                      role="group"
                      aria-label="Mode logo Light Mode"
                      className="inline-flex w-full items-center gap-1 rounded-lg border border-zinc-200/90 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      {(
                        [
                          { id: "original", label: "Asli" },
                          { id: "dark-bg", label: "Latar #1a1a1a" },
                          { id: "invert", label: "Hitam" },
                        ] as const
                      ).map((opt) => {
                        const active = logoTreatment === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            disabled={isCompressingLogo || isTransformingLogo}
                            onClick={() => void handleApplyLogoTreatment(opt.id)}
                            className={`flex-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                              active
                                ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                                : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Dark Mode Preview (CSS brightness-0 invert — tanpa file tambahan) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Dark Mode
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {logoDarkWhite ? "Putih (CSS)" : "Warna Asli"}
                      </span>
                    </div>
                    <div className="relative rounded-xl overflow-hidden border border-zinc-800 h-36 w-full bg-[#111114] flex items-center justify-center p-4">
                      <img
                        src={logoPreview}
                        alt="Preview Logo Dark Mode"
                        className={`w-full h-full object-contain transition-all ${
                          logoDarkWhite ? "brightness-0 invert opacity-95" : ""
                        }`}
                      />
                    </div>
                    <div
                      role="group"
                      aria-label="Mode logo Dark Mode"
                      className="inline-flex w-full items-center gap-1 rounded-lg border border-zinc-200/90 bg-white p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
                    >
                      <button
                        type="button"
                        aria-pressed={logoDarkWhite}
                        onClick={() => setLogoDarkWhite(true)}
                        className={`flex-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          logoDarkWhite
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                            : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        }`}
                      >
                        Putih (CSS)
                      </button>
                      <button
                        type="button"
                        aria-pressed={!logoDarkWhite}
                        onClick={() => setLogoDarkWhite(false)}
                        className={`flex-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                          !logoDarkWhite
                            ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                            : "text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                        }`}
                      >
                        Warna Asli
                      </button>
                    </div>
                  </div>
                </div>

                {/* Aksi Ganti / Hapus Logo */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Hanya 1 file di Storage — versi putih Dark Mode otomatis pakai CSS.
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={isCompressingLogo || isTransformingLogo}
                      onClick={() => logoInputRef.current?.click()}
                      className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 hover:border-zinc-950 text-zinc-900 dark:text-zinc-100 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Upload size={12} aria-hidden="true" />
                      <span>Ganti Logo</span>
                    </button>
                    <button
                      type="button"
                      disabled={isCompressingLogo || isTransformingLogo}
                      onClick={handleRemoveLogo}
                      className="h-8 px-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <X size={12} aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={handleLogoDragOver}
                onDragEnter={handleLogoDragOver}
                onDragLeave={handleLogoDragLeave}
                onDrop={handleLogoDrop}
              >
                <button
                  type="button"
                  disabled={isCompressingLogo}
                  onClick={() => logoInputRef.current?.click()}
                  className={`w-full border-2 border-dashed rounded-xl px-4 py-7 flex flex-col items-center justify-center space-y-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                    isDraggingLogo
                      ? "border-zinc-950 bg-zinc-100 dark:border-white dark:bg-zinc-800/80"
                      : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950/60 hover:border-zinc-950 dark:hover:border-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900/60"
                  }`}
                >
                  {isCompressingLogo ? (
                    <div className="flex flex-col items-center justify-center py-1 text-zinc-600 dark:text-zinc-400">
                      <Loader2 className="w-7 h-7 animate-spin text-zinc-950 dark:text-white mb-1" />
                      <p className="text-xs font-semibold text-zinc-950 dark:text-white">
                        Mengoptimalkan ukuran logo...
                      </p>
                    </div>
                  ) : (
                    <>
                      {isDraggingLogo ? (
                        <Upload className="w-7 h-7 text-zinc-950 dark:text-white" aria-hidden="true" />
                      ) : (
                        <ImageIcon className="w-7 h-7 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
                      )}
                      <p className="text-xs font-semibold text-zinc-950 dark:text-zinc-50 text-center">
                        {isDraggingLogo
                          ? "Lepaskan logo di sini"
                          : "Seret & lepas (drag & drop) logo ke sini, atau klik untuk pilih"}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 text-center">
                        PNG, JPG, WebP, SVG · Maks. {STANDARD_IMAGE_MAX_SIZE_MB}MB · Kompresi WebP kualitas tinggi tanpa turunkan detail
                      </p>
                    </>
                  )}
                </button>
              </div>
            )}

            {logoError && (
              <p className="text-[11px] font-medium text-[#DC2626] dark:text-red-400">
                {logoError}
              </p>
            )}
          </div>

          {/* Detail Profil Partner: Kategori & Nama Utama */}
          <div className="space-y-4">
            {/* Kategori / Tipe */}
            <div>
              <label className={FIELD_LABEL_CLASS}>
                Kategori Partner <span className="text-red-500">*</span>
              </label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger className={FIELD_INPUT_CLASS}>
                  <SelectValue placeholder="Pilih Kategori" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {PARTNER_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value} className="text-sm">
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Nama Partner (Dinamis dengan Opsi Venue jika kategori Kafe / Venue) */}
            <div
              className={type === "kafe" ? "relative" : ""}
              ref={venueContainerRef}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="block text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Nama Partner {type === "kafe" ? "/ Tempat / Venue" : ""} <span className="text-red-500">*</span>
                </label>

                {/* Status Badge Saat Kategori Kafe */}
                {type === "kafe" && (
                  <>
                    {matchedVenue ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D] dark:text-emerald-300 bg-[#EDFFF4] dark:bg-emerald-950/60 px-2 py-0.5 rounded-md select-none">
                        <Building2 className="w-3 h-3 shrink-0" />
                        <span>Dari Tabel Venue</span>
                      </span>
                    ) : name.trim() ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#EA580C] dark:text-orange-300 bg-[#FFF4EE] dark:bg-orange-950/60 px-2 py-0.5 rounded-md select-none">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>Input Baru (Auto-Save ke Venue)</span>
                      </span>
                    ) : null}
                  </>
                )}
              </div>

              <div className="relative flex items-center">
                {type === "kafe" && (
                  <Building2 className="absolute left-3.5 w-4 h-4 text-zinc-500 dark:text-zinc-400 pointer-events-none" />
                )}
                <input
                  type="text"
                  required
                  value={name}
                  onFocus={() => {
                    if (type === "kafe") setIsVenueDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (type === "kafe") setIsVenueDropdownOpen(true);
                  }}
                  placeholder={
                    type === "kafe"
                      ? "Ketik nama tempat/kafe baru atau pilih dari daftar venue..."
                      : "Contoh: Nama Perusahaan / Komunitas / Kampus"
                  }
                  className={`${FIELD_INPUT_CLASS} ${type === "kafe" ? "pl-10 pr-16" : ""}`}
                />
                {type === "kafe" && (
                  <div className="absolute right-2 flex items-center gap-0.5">
                    {name && (
                      <button
                        type="button"
                        onClick={() => {
                          setName("");
                          setIsVenueDropdownOpen(true);
                        }}
                        className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Bersihkan"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsVenueDropdownOpen(!isVenueDropdownOpen)}
                      className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                      title="Lihat pilihan venue"
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${isVenueDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>
                  </div>
                )}
              </div>

              {/* Suggestions / Options Dropdown untuk Venue */}
              {type === "kafe" && isVenueDropdownOpen && (
                <div className="absolute left-0 right-0 top-[74px] z-50 bg-white dark:bg-zinc-950 border border-zinc-300/90 dark:border-zinc-700 rounded-2xl shadow-lg overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150">
                  <div className="px-3.5 py-2 border-b border-zinc-200/90 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 flex items-center justify-between text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                    <span>Daftar Venue Tersimpan ({filteredVenues.length})</span>
                    <span>Pilih atau Ketik Manual</span>
                  </div>

                  <div className="max-h-52 overflow-y-auto p-1.5 space-y-0.5 scrollbar-thin">
                    {filteredVenues.map((v) => {
                      const isSelected = name.trim().toLowerCase() === v.name.trim().toLowerCase();
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => handleSelectVenue(v)}
                          className={`w-full flex items-start gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer group ${isSelected
                            ? "bg-zinc-100 dark:bg-zinc-800 font-bold text-zinc-950 dark:text-white"
                            : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-white"
                            }`}
                        >
                          <Building2 className="w-4 h-4 shrink-0 mt-0.5 text-zinc-500 group-hover:text-zinc-950 dark:group-hover:text-white transition-colors" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                                {v.name}
                              </span>
                              {v.city && (
                                <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                                  • {v.city}
                                </span>
                              )}
                            </div>
                            {v.address && (
                              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                {v.address}
                              </p>
                            )}
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-zinc-950 dark:text-white shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}

                    {filteredVenues.length === 0 && !name.trim() && (
                      <div className="px-3 py-4 text-center text-xs text-zinc-500">
                        Belum ada venue terdaftar di tabel venue.
                      </div>
                    )}

                    {/* Custom input prompt jika tidak ditemukan atau mengetik baru */}
                    {name.trim() && !matchedVenue && (
                      <button
                        type="button"
                        onClick={() => setIsVenueDropdownOpen(false)}
                        className="w-full flex items-start gap-2.5 px-3 py-2.5 rounded-xl text-left text-xs bg-[#FFF4EE] dark:bg-orange-950/40 text-[#EA580C] dark:text-orange-300 transition-colors cursor-pointer mt-1"
                      >
                        <Plus className="w-4 h-4 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold">
                            Gunakan lokasi baru: &quot;{name}&quot;
                          </p>
                          <p className="text-[10px] opacity-80 mt-0.5">
                            Otomatis tersimpan ke tabel venue saat partner disimpan
                          </p>
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ═══ COLLAPSIBLE / ACCORDION: DETAIL & INFORMASI TAMBAHAN (OPSIONAL) ═══ */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 overflow-hidden bg-zinc-50/90 dark:bg-zinc-900/50 transition-colors">
            <button
              type="button"
              onClick={() => setIsDetailsOpen(!isDetailsOpen)}
              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-100/80 dark:hover:bg-zinc-900 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 shrink-0 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-zinc-950 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-zinc-950 dark:text-white tracking-tight">
                      Informasi Tambahan & Kontak
                    </span>
                    {hasActiveDetails ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                        {filledCount} Terisi
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-950 border border-zinc-300/90 dark:border-zinc-700">
                        Opsional
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5 truncate">
                    Deskripsi kemitraan, nomor WhatsApp, Instagram & website
                  </p>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300/90 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-semibold text-zinc-900 dark:text-zinc-100 group-hover:border-zinc-950 dark:group-hover:border-zinc-400 transition-colors">
                <span>{isDetailsOpen ? "Tutup" : "Lengkapi"}</span>
                {isDetailsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </div>
            </button>

            {isDetailsOpen && (
              <div className="p-4 pt-4 border-t border-zinc-200/90 dark:border-zinc-800 space-y-5 animate-in fade-in-50 duration-150">
                {/* 1. Deskripsi & Catatan */}
                <div>
                  <label className={FIELD_LABEL_CLASS}>
                    Deskripsi & Catatan Kemitraan
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Bidang usaha, bentuk kolaborasi, benefit sponsor, fasilitas venue..."
                    rows={3}
                    className="w-full p-3.5 text-sm font-medium rounded-[10px] border border-zinc-300/90 bg-white text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/20 leading-relaxed"
                  />
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1.5">
                    Ditampilkan pada ringkasan detail partner dan arsip profil kolaborasi.
                  </p>
                </div>

                {/* 2. Kontak & Kanal Sosial */}
                <div className="space-y-3 pt-3 border-t border-zinc-200/80 dark:border-zinc-800">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 block">
                    Kontak & Tautan Sosial
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Contact Person */}
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        <User className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Nama Contact Person</span>
                      </label>
                      <input
                        type="text"
                        value={contactPerson}
                        onChange={(e) => setContactPerson(e.target.value)}
                        placeholder="Contoh: Rian Pratama"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>

                    {/* WA */}
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        <Phone className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Nomor WhatsApp</span>
                      </label>
                      <input
                        type="text"
                        value={contactWa}
                        onChange={(e) => setContactWa(formatPhone(e.target.value))}
                        placeholder="0812-3456-7890"
                        className={`${FIELD_INPUT_CLASS} font-mono`}
                      />
                    </div>

                    {/* Instagram */}
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        <InstagramIcon size={14} className="text-zinc-500" />
                        <span>Akun Instagram</span>
                      </label>
                      <input
                        type="text"
                        value={instagramUrl}
                        onChange={(e) => setInstagramUrl(e.target.value)}
                        onBlur={() => setInstagramUrl(formatInstagram(instagramUrl))}
                        placeholder="@partner.official"
                        className={`${FIELD_INPUT_CLASS} font-mono`}
                      />
                    </div>

                    {/* Website */}
                    <div>
                      <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        <Globe className="w-3.5 h-3.5 text-zinc-500" />
                        <span>Tautan Website</span>
                      </label>
                      <input
                        type="url"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                        placeholder="https://partner.co.id"
                        className={FIELD_INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Status Aktif (Switch Monokrom) */}
          <div
            className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
              isActive
                ? "border-zinc-950 bg-white dark:border-white dark:bg-zinc-950"
                : "border-zinc-300 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900/60"
            }`}
          >
            <div className="space-y-0.5">
              <label
                htmlFor="isActive"
                className="cursor-pointer text-sm font-bold text-zinc-950 dark:text-zinc-50 block"
              >
                Aktifkan partner ini
              </label>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                Dapat ditampilkan di landing page & arsip kolaborasi.
              </p>
            </div>
            <Switch
              id="isActive"
              checked={isActive}
              onCheckedChange={setIsActive}
              className="shrink-0 cursor-pointer data-checked:bg-zinc-950 data-unchecked:bg-zinc-400 dark:data-checked:bg-white dark:data-unchecked:bg-zinc-600"
            />
          </div>

          {/* Error Message */}
          {formError && (
            <div
              role="alert"
              className="p-3.5 bg-[#FFF0F0] dark:bg-red-950/50 border border-red-200 dark:border-red-900/60 text-[#DC2626] dark:text-red-300 rounded-xl text-xs font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Submit Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-5 border-t border-zinc-200/90 dark:border-zinc-800">
            <Link href="/admin/partner" className="flex-1 sm:flex-initial">
              <button
                type="button"
                disabled={isSubmitting}
                className="w-full sm:w-32 h-11 rounded-[10px] border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 sm:flex-initial sm:w-44 h-11 rounded-[10px] bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : (
                <span>{initialPartner ? "Simpan Perubahan" : "Tambah Partner"}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
