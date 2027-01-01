"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ExternalLink, Loader2, MapPin, Search, X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { geocodeLocationAction, type GeocodeResult } from "@/lib/actions/venue-actions";
import { googleMapsUrl, type WorkshopCoordinates } from "@/lib/events/workshop-details";

const DEFAULT_CENTER = { latitude: -6.9175, longitude: 107.6191 };

export function WorkshopMapPicker({
  value,
  onChange,
  venue = "",
  onSelectLocationName,
}: {
  value: WorkshopCoordinates | null;
  onChange: (point: WorkshopCoordinates | null) => void;
  venue?: string;
  onSelectLocationName?: (locationName: string) => void;
}) {
  const [query, setQuery] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<GeocodeResult[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selectedLabel, setSelectedLabel] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  const displayedQuery = query ?? venue;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const runSearch = async (raw: string, autoPickSingle = false) => {
    const trimmed = raw.trim();
    if (trimmed.length < 3 && !/^https?:\/\//i.test(trimmed)) {
      setSuggestions([]);
      setDropdownOpen(false);
      setIsSearching(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setIsSearching(true);
    setErrorMessage("");

    try {
      const res = await geocodeLocationAction(trimmed);
      if (reqId !== requestIdRef.current) return;

      if (!res.success || res.results.length === 0) {
        setSuggestions([]);
        setDropdownOpen(false);
        setErrorMessage(res.error || "Lokasi tidak ditemukan.");
        return;
      }

      if (autoPickSingle && res.results.length === 1) {
        handlePickSuggestion(res.results[0]);
        return;
      }

      setSuggestions(res.results);
      setActiveIndex(0);
      setDropdownOpen(true);
    } catch {
      if (reqId !== requestIdRef.current) return;
      setSuggestions([]);
      setDropdownOpen(false);
      setErrorMessage("Gagal mencari lokasi. Coba lagi.");
    } finally {
      if (reqId === requestIdRef.current) {
        setIsSearching(false);
      }
    }
  };

  const handleInputChange = (nextValue: string) => {
    setQuery(nextValue);
    setErrorMessage("");
    if (debounceRef.current) clearTimeout(debounceRef.current);

    const trimmed = nextValue.trim();
    if (trimmed.length < 3 && !/^https?:\/\//i.test(trimmed)) {
      requestIdRef.current++;
      setSuggestions([]);
      setDropdownOpen(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    debounceRef.current = setTimeout(() => {
      void runSearch(trimmed, /^https?:\/\//i.test(trimmed));
    }, 450);
  };

  const handlePickSuggestion = (item: GeocodeResult) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    requestIdRef.current++;
    onChange({ latitude: item.latitude, longitude: item.longitude });
    setSelectedLabel(item.address || item.name);
    setQuery(item.name);
    setSuggestions([]);
    setDropdownOpen(false);
    setActiveIndex(-1);
    setIsSearching(false);
    setErrorMessage("");
    if (onSelectLocationName) {
      onSelectLocationName(item.name);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" && dropdownOpen && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && dropdownOpen && suggestions.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (dropdownOpen && activeIndex >= 0 && suggestions[activeIndex]) {
        handlePickSuggestion(suggestions[activeIndex]);
      } else {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        void runSearch(displayedQuery, true);
      }
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  const mapsUrl = googleMapsUrl(value);
  const embedUrl = value
    ? `https://maps.google.com/maps?q=${value.latitude},${value.longitude}&z=16&output=embed`
    : `https://maps.google.com/maps?q=${DEFAULT_CENTER.latitude},${DEFAULT_CENTER.longitude}&z=12&output=embed`;

  return (
    <div ref={containerRef} className="space-y-3">
      <div className="relative">
        <Label
          htmlFor="ws-map-point"
          className="mb-2 block text-xs font-semibold text-zinc-800 dark:text-zinc-200"
        >
          Cari Lokasi di Google Maps <span className="text-red-500">*</span>
        </Label>

        <div className="relative flex items-center">
          <Search
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 text-zinc-400"
          />
          <Input
            id="ws-map-point"
            type="text"
            role="combobox"
            aria-expanded={dropdownOpen && suggestions.length > 0}
            aria-controls="ws-map-suggestions"
            aria-autocomplete="list"
            value={displayedQuery}
            onFocus={() => {
              if (suggestions.length > 0) {
                setDropdownOpen(true);
              } else if (displayedQuery.trim().length >= 3 && !value) {
                void runSearch(displayedQuery);
              }
            }}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ketik nama tempat atau alamat (mis. Gedung Sate Bandung)..."
            className="h-11 rounded-[10px] border-zinc-300/90 bg-white pr-10 pl-10 text-sm font-medium text-zinc-950 placeholder:text-zinc-400 focus-visible:border-zinc-950 focus-visible:ring-2 focus-visible:ring-zinc-950/15 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus-visible:border-white dark:focus-visible:ring-white/20"
          />
          <div className="absolute right-2.5 flex items-center">
            {isSearching ? (
              <Loader2
                size={15}
                className="animate-spin text-zinc-500"
                aria-label="Mencari saran lokasi"
              />
            ) : displayedQuery ? (
              <button
                type="button"
                aria-label="Hapus pencarian lokasi"
                onClick={() => {
                  setQuery("");
                  setSuggestions([]);
                  setDropdownOpen(false);
                  setErrorMessage("");
                }}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:hover:bg-zinc-800 dark:hover:text-white"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {dropdownOpen && suggestions.length > 0 && (
          <ul
            id="ws-map-suggestions"
            role="listbox"
            className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-950"
          >
            {suggestions.map((item, idx) => {
              const isActive = idx === activeIndex;
              return (
                <li key={`${item.latitude}-${item.longitude}-${idx}`} role="option" aria-selected={isActive}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handlePickSuggestion(item)}
                    className={`flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors ${
                      isActive
                        ? "bg-zinc-100 dark:bg-zinc-900"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-900/70"
                    }`}
                  >
                    <MapPin
                      size={15}
                      className="mt-0.5 shrink-0 text-zinc-950 dark:text-white"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-zinc-950 dark:text-white">
                        {item.name}
                      </p>
                      <p className="line-clamp-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {item.address}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {errorMessage && (
          <p role="status" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
            {errorMessage}
          </p>
        )}
      </div>

      {/* Peta Google Maps selalu tampil di bawah input */}
      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="relative bg-zinc-100 dark:bg-zinc-900">
          <iframe
            title="Peta lokasi Google Maps"
            src={embedUrl}
            width={640}
            height={240}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-60 w-full border-0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
          {value && mapsUrl ? (
            <>
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white dark:bg-white dark:text-zinc-950">
                  <Check size={11} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-950 dark:text-white">
                    {selectedLabel || venue || "Titik lokasi terpilih"}
                  </p>
                  <p className="font-mono text-[11px] text-zinc-500 tabular-nums dark:text-zinc-400">
                    {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
                >
                  <span>Buka Maps</span>
                  <ExternalLink size={11} aria-hidden="true" />
                </a>
                <button
                  type="button"
                  aria-label="Reset titik Google Maps"
                  onClick={() => {
                    onChange(null);
                    setSelectedLabel("");
                  }}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Ketik nama tempat atau alamat di kolom atas, lalu pilih dari saran lokasi untuk menandai titik peta secara otomatis.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
