"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Script from "next/script";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { googleMapsUrl, parseMapPoint, type WorkshopCoordinates } from "@/lib/events/workshop-details";

const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const bandung = { lat: -6.9175, lng: 107.6191 };

function toMapPoint(point: WorkshopCoordinates | null) {
  return point ? { lat: point.latitude, lng: point.longitude } : null;
}

export function WorkshopMapPicker({ value, onChange, venue = "", needsConfirmation = false }: {
  value: WorkshopCoordinates | null;
  onChange: (point: WorkshopCoordinates | null) => void;
  venue?: string;
  needsConfirmation?: boolean;
}) {
  const canvas = useRef<HTMLDivElement>(null);
  const [typedPoint, setTypedPoint] = useState<string | null>(null);
  const [search, setSearch] = useState<{ venue: string } | null>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const marker = useRef<google.maps.Circle | null>(null);
  const pointVersion = useRef(0);
  const currentPoint = useEffectEvent(() => value);
  const selectPoint = useEffectEvent((point: google.maps.LatLng) => {
    pointVersion.current++;
    setTypedPoint(null);
    onChange({ latitude: point.lat(), longitude: point.lng() });
  });
  const showMap = Boolean(search && mapsKey && !failed);

  useEffect(() => {
    if (!showMap || map) return;
    const timer = window.setTimeout(() => setFailed(true), 15_000);
    return () => window.clearTimeout(timer);
  }, [showMap, map]);

  useEffect(() => {
    if (!showMap) return;
    const globals = window as Window & { gm_authFailure?: () => void };
    const previous = globals.gm_authFailure;
    const onFailure = () => {
      setFailed(true);
      previous?.();
    };
    globals.gm_authFailure = onFailure;
    return () => { globals.gm_authFailure = previous; };
  }, [showMap]);

  useEffect(() => {
    if (!showMap || !sdkReady || !canvas.current) return;
    let active = true;
    let listener: google.maps.MapsEventListener | undefined;
    const element = canvas.current;
    void (async () => {
      const { Map, Circle } = await google.maps.importLibrary("maps") as google.maps.MapsLibrary;
      if (!active) return;
      const initial = toMapPoint(currentPoint());
      const instance = new Map(element, {
        center: initial ?? bandung,
        zoom: initial ? 16 : 12,
        gestureHandling: "cooperative",
        streetViewControl: false,
        mapTypeControl: false,
      });
      marker.current = new Circle({
        map: instance, radius: 22, clickable: false, fillColor: "#1d4ed8",
        fillOpacity: 0.8, strokeColor: "#fff", strokeWeight: 2,
      });
      listener = instance.addListener("click", (event: google.maps.MapMouseEvent) => {
        if (event.latLng) selectPoint(event.latLng);
      });
      setMap(instance);
    })().catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      listener?.remove();
      marker.current?.setMap(null);
      marker.current = null;
      element.replaceChildren();
    };
  }, [showMap, sdkReady]);

  useEffect(() => {
    if (!map || !marker.current) return;
    const point = toMapPoint(value);
    marker.current.setVisible(Boolean(point));
    if (point) {
      marker.current.setCenter(point);
      map.panTo(point);
    }
  }, [map, value]);

  useEffect(() => {
    if (!showMap || !map || !search?.venue || search.venue !== venue) return;
    let active = true;
    const version = pointVersion.current;
    void (async () => {
      const { Geocoder } = await google.maps.importLibrary("geocoding") as google.maps.GeocodingLibrary;
      if (!active) return;
      const { results } = await new Geocoder().geocode({ address: search.venue, region: "id" });
      if (active && pointVersion.current === version && results[0]) {
        map.panTo(results[0].geometry.location);
        map.setZoom(16);
      }
    })().catch(() => {
      if (active && pointVersion.current === version) {
        setSearchMessage("Lokasi tidak ditemukan. Geser peta atau tempel koordinat.");
      }
    });
    return () => { active = false; };
  }, [map, search, showMap, venue]);

  const mapsUrl = googleMapsUrl(value);
  const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue || "Bandung")}`;
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="ws-map-point">Titik Google Maps</Label>
        <Input
          id="ws-map-point"
          value={typedPoint ?? (value ? `${value.latitude}, ${value.longitude}` : "")}
          placeholder="-6.9175, 107.6191"
          aria-describedby="ws-map-help"
          aria-invalid={needsConfirmation || Boolean(typedPoint && !value)}
          onChange={(event) => {
            pointVersion.current++;
            setTypedPoint(event.target.value);
            onChange(parseMapPoint(event.target.value));
          }}
        />
        <p id="ws-map-help" className="mt-1 text-xs text-text-muted">
          Pilih satu titik di peta atau tempel pasangan koordinat dari Google Maps.
        </p>
      </div>
      {needsConfirmation && value && (
        <div className="flex flex-wrap items-center gap-2 text-xs" role="status">
          Venue berubah. Pilih ulang titik atau konfirmasi titik sebelumnya.
          <Button type="button" variant="outline" size="sm" onClick={() => onChange(value)}>
            Pakai titik ini
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" size="sm" onClick={() => {
          setSearchMessage("");
          setSearch({ venue });
        }}>
          Cari lokasi di peta
        </Button>
        <a href={searchUrl} target="_blank" rel="noopener noreferrer" className="text-xs underline">
          Cari venue di Google Maps
        </a>
        {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="text-xs underline">
          Buka di Google Maps
        </a>}
      </div>
      {showMap && (
        <>
          <Script
            id="workshop-google-maps"
            src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(mapsKey!)}&v=weekly`}
            onReady={() => setSdkReady(true)}
            onError={() => setFailed(true)}
          />
          <div ref={canvas} aria-label="Peta pemilih titik workshop" className="h-64 w-full rounded-xl bg-bg-well" />
          {!map && <p role="status" className="text-xs text-text-muted">Memuat peta…</p>}
        </>
      )}
      {search && (!mapsKey || failed) && (
        <p role="status" className="text-xs text-text-muted">
          Peta tidak tersedia. Buka Google Maps dan tempel koordinatnya di sini.
        </p>
      )}
      {searchMessage && <p role="status" className="text-xs text-text-muted">{searchMessage}</p>}
    </div>
  );
}
