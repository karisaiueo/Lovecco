"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, LocateFixed, MapPin, Search } from "lucide-react";
import type { Map as LeafletMap, Marker, Polyline } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useLang } from "../../lib/lang";
import type { ShippingRouteInfo } from "../../lib/shipping-config";

type LeafletApi = typeof import("leaflet");

export type { ShippingRouteInfo };

export interface ShippingOrigin {
  lat: number;
  lng: number;
  label: string;
}

export interface ShippingDestination {
  lat: number;
  lng: number;
  address: string;
  city: string;
  postalCode: string;
}

interface ShippingSuggestion {
  lat: number;
  lng: number;
  address: string | null;
  city: string | null;
  postalCode: string | null;
}

export interface ShippingSelection {
  destination: ShippingDestination;
  route: ShippingRouteInfo;
}

interface ShippingMapProps {
  origin: ShippingOrigin;
  destination: ShippingDestination | null;
  route: ShippingRouteInfo | null;
  onSelect: (selection: ShippingSelection | null) => void;
}

interface RouteApiResponse {
  data?: {
    destination: {
      lat: number;
      lng: number;
      address: string | null;
      city: string | null;
      postalCode: string | null;
    };
    route: ShippingRouteInfo;
  };
  message?: string;
}

const dict = {
  id: {
    searchPlaceholder: "Cari alamat atau nama tempat...",
    search: "Cari",
    hint: "Klik peta atau geser pin untuk menentukan lokasi tujuan.",
    useLocation: "Lokasi saya",
    loading: "Mencari rute...",
    searching: "Mencari alamat...",
    addressNotFound: "Alamat tidak ditemukan. Coba kata kunci lain.",
    searchError: "Pencarian alamat gagal. Coba lagi.",
    routeError: "Jarak pengiriman belum dapat dihitung.",
    geolocationError:
      "Lokasi Anda tidak dapat diambil. Pilih titik tujuan langsung pada peta.",
    originLabel: "Titik pengirim",
  },
  en: {
    searchPlaceholder: "Search address or place...",
    search: "Search",
    hint: "Click the map or drag the pin to set the destination.",
    useLocation: "My location",
    loading: "Finding route...",
    searching: "Searching address...",
    addressNotFound: "Address not found. Try another keyword.",
    searchError: "Address search failed. Please try again.",
    routeError: "Shipping distance could not be calculated.",
    geolocationError:
      "Your location could not be retrieved. Pick a destination on the map.",
    originLabel: "Sender location",
  },
} as const;

export default function ShippingMap({
  origin,
  destination,
  route,
  onSelect,
}: ShippingMapProps) {
  const { lang } = useLang();
  const t = dict[lang];

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<LeafletApi | null>(null);
  const destinationMarkerRef = useRef<Marker | null>(null);
  const routeLineRef = useRef<Polyline | null>(null);
  const requestIdRef = useRef(0);
  const suggestionRequestIdRef = useRef(0);
  const skipNextSuggestRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  const requestSelectionRef = useRef<
    (payload: { lat?: number; lng?: number; query?: string }) => Promise<void>
  >(async () => {});

  const [mapReady, setMapReady] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<ShippingSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Place Autocomplete: debounce 500 ms agar tidak membanjiri Nominatim.
  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }

    const value = query.trim();

    if (value.length < 3) {
      setSuggestions([]);
      setSearchMessage("");
      setSuggestionsLoading(false);
      return;
    }

    const requestId = suggestionRequestIdRef.current + 1;
    suggestionRequestIdRef.current = requestId;

    const timer = setTimeout(async () => {
      setSuggestionsLoading(true);
      setSearchMessage("");

      try {
        const response = await fetch(
          `/api/shipping/search?q=${encodeURIComponent(value)}`
        );
        const json = (await response.json().catch(() => null)) as
          | { data?: ShippingSuggestion[]; message?: string }
          | null;

        if (suggestionRequestIdRef.current !== requestId) return;

        if (!response.ok) {
          setSuggestions([]);
          setSearchMessage(json?.message || t.searchError);
          return;
        }

        const data = Array.isArray(json?.data) ? json.data : [];
        setSuggestions(data);
        setSearchMessage(data.length === 0 ? t.addressNotFound : "");
      } catch {
        if (suggestionRequestIdRef.current !== requestId) return;
        setSuggestions([]);
        setSearchMessage(t.searchError);
      } finally {
        if (suggestionRequestIdRef.current === requestId) {
          setSuggestionsLoading(false);
        }
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [query, t.addressNotFound, t.searchError]);

  const makePinIcon = (L: LeafletApi, color: string, label: string) =>
    L.divIcon({
      className: "",
      html: `<div title="${label}" style="width:24px;height:24px;border-radius:9999px;background:${color};border:3px solid #FFFBEF;box-shadow:0 2px 8px rgba(90,18,29,.35);"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

  const placeDestinationMarker = (lat: number, lng: number) => {
    const L = leafletRef.current;
    const map = mapRef.current;
    if (!L || !map) return;

    if (destinationMarkerRef.current) {
      destinationMarkerRef.current.setLatLng([lat, lng]);
      return;
    }

    const marker = L.marker([lat, lng], {
      icon: makePinIcon(L, "#5A121D", "Tujuan"),
      draggable: true,
    }).addTo(map);

    marker.on("dragend", () => {
      const position = marker.getLatLng();
      void requestSelectionRef.current({
        lat: position.lat,
        lng: position.lng,
      });
    });

    destinationMarkerRef.current = marker;
  };

  const requestSelection = async (payload: {
    lat?: number;
    lng?: number;
    query?: string;
  }) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (typeof payload.lat === "number" && typeof payload.lng === "number") {
      placeDestinationMarker(payload.lat, payload.lng);
    }

    setSuggestions([]);
    setSearchMessage("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/shipping/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await response.json().catch(() => null)) as
        | RouteApiResponse
        | null;

      if (requestIdRef.current !== requestId) return;

      if (!response.ok || !json?.data) {
        setError(json?.message || t.routeError);
        onSelectRef.current(null);
        return;
      }

      const data = json.data;
      const nextDestination: ShippingDestination = {
        lat: data.destination.lat,
        lng: data.destination.lng,
        address: data.destination.address || "",
        city: data.destination.city || "",
        postalCode: data.destination.postalCode || "",
      };

      placeDestinationMarker(nextDestination.lat, nextDestination.lng);

      // Tampilkan alamat hasil pilih di kolom pencarian tanpa memicu
      // autocomplete baru.
      if (nextDestination.address) {
        skipNextSuggestRef.current = true;
        setQuery(nextDestination.address);
      }

      onSelectRef.current({
        destination: nextDestination,
        route: data.route,
      });
    } catch {
      if (requestIdRef.current !== requestId) return;
      setError(t.routeError);
      onSelectRef.current(null);
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    requestSelectionRef.current = requestSelection;
  });

  const selectSuggestion = (suggestion: ShippingSuggestion) => {
    const address =
      suggestion.address || `${suggestion.lat}, ${suggestion.lng}`;

    skipNextSuggestRef.current = true;
    setQuery(address);
    setSuggestions([]);
    setSearchMessage("");

    // Pilih rekomendasi alamat langsung menghitung rute tanpa perlu
    // menggeser pin manual.
    void requestSelection({ lat: suggestion.lat, lng: suggestion.lng });
  };

  useEffect(() => {
    let cancelled = false;
    let resizeTimer: number | undefined;

    void import("leaflet").then((module) => {
      if (cancelled || !containerRef.current || mapRef.current) return;

      const leafletModule = module as LeafletApi & { default?: LeafletApi };
      const L = (leafletModule.default ?? leafletModule) as LeafletApi;

      const map = L.map(containerRef.current, {
        center: [origin.lat, origin.lng],
        zoom: 13,
        scrollWheelZoom: false,
        attributionControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      L.marker([origin.lat, origin.lng], {
        icon: makePinIcon(L, "#D8B4B4", origin.label),
      })
        .addTo(map)
        .bindPopup(origin.label);

      map.on("click", (event: { latlng: { lat: number; lng: number } }) => {
        void requestSelectionRef.current({
          lat: event.latlng.lat,
          lng: event.latlng.lng,
        });
      });

      leafletRef.current = L;
      mapRef.current = map;
      setMapReady(true);

      resizeTimer = window.setTimeout(() => {
        if (mapRef.current === map) {
          map.invalidateSize();
        }
      }, 0);
    });

    return () => {
      cancelled = true;
      if (resizeTimer !== undefined) {
        window.clearTimeout(resizeTimer);
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      leafletRef.current = null;
      destinationMarkerRef.current = null;
      routeLineRef.current = null;
      setMapReady(false);
    };
  }, [origin.lat, origin.lng, origin.label]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;

    if (!mapReady || !L || !map) return;

    if (!destination) {
      destinationMarkerRef.current?.remove();
      destinationMarkerRef.current = null;
      map.setView([origin.lat, origin.lng], 13);
      return;
    }

    placeDestinationMarker(destination.lat, destination.lng);

    const bounds = L.latLngBounds(
      [origin.lat, origin.lng],
      [destination.lat, destination.lng]
    );

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    destination?.lat,
    destination?.lng,
    mapReady,
    origin.lat,
    origin.lng,
  ]);

  useEffect(() => {
    const L = leafletRef.current;
    const map = mapRef.current;

    if (!mapReady || !L || !map) return;

    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    if (!route || route.geometry.length === 0) return;

    routeLineRef.current = L.polyline(route.geometry, {
      color: "#5A121D",
      weight: 4,
      opacity: 0.8,
      lineCap: "round",
    }).addTo(map);

    const bounds = routeLineRef.current.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16 });
    }
  }, [mapReady, route]);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    if (!value || loading) return;
    setSuggestions([]);
    setSearchMessage("");
    void requestSelection({ query: value });
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError(t.geolocationError);
      return;
    }

    setLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        void requestSelection({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      () => {
        setLoading(false);
        setError(t.geolocationError);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const showSuggestions =
    suggestionsLoading || suggestions.length > 0 || Boolean(searchMessage);

  return (
    <div>
      <div className="relative mb-3">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2a2a2a]/40"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t.searchPlaceholder}
              autoComplete="off"
              className="w-full bg-[#FFFBEF] border border-[#E8E2D5] rounded-xl pl-9 pr-3 py-2.5 font-poppins text-xs text-[#5A121D] placeholder:text-[#2a2a2a]/50 outline-none focus:border-[#5A121D]/50 transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#5A121D] text-[#FFFBEF] px-4 py-2.5 text-[10px] font-semibold hover:bg-[#4a0e17] transition cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : null}
            {t.search}
          </button>
        </form>

        {showSuggestions && (
          <div className="absolute left-0 right-0 top-full z-[600] mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#E8E2D5] bg-[#FFFBEF] shadow-lg">
            {suggestionsLoading && (
              <div className="flex items-center gap-2 px-3 py-2.5">
                <Loader2
                  size={12}
                  className="animate-spin text-[#5A121D]"
                />
                <span className="font-poppins text-[10px] text-[#2a2a2a]/70">
                  {t.searching}
                </span>
              </div>
            )}

            {!suggestionsLoading &&
              suggestions.map((suggestion) => (
                <button
                  key={`${suggestion.lat},${suggestion.lng}`}
                  type="button"
                  onClick={() => selectSuggestion(suggestion)}
                  className="flex w-full items-start gap-2 px-3 py-2.5 text-left hover:bg-[#F5EFE0] transition border-b border-[#E8E2D5]/70 last:border-b-0"
                >
                  <MapPin
                    size={12}
                    className="mt-0.5 shrink-0 text-[#C28E62]"
                  />
                  <span className="font-poppins text-[10px] leading-relaxed text-[#5A121D]">
                    {suggestion.address ||
                      `${suggestion.lat}, ${suggestion.lng}`}
                  </span>
                </button>
              ))}

            {!suggestionsLoading && searchMessage && (
              <p className="px-3 py-2.5 font-poppins text-[10px] text-[#2a2a2a]/70">
                {searchMessage}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="relative z-0 rounded-xl overflow-hidden border border-[#E8E2D5]">
        <div ref={containerRef} className="h-[280px] sm:h-[310px] w-full bg-[#F5EFE0]" />

        {loading && (
          <div className="absolute right-3 top-3 z-[500] inline-flex items-center gap-1.5 rounded-lg bg-[#FFFBEF]/95 border border-[#E8E2D5] px-2.5 py-1.5 shadow-sm">
            <Loader2 size={12} className="animate-spin text-[#5A121D]" />
            <span className="font-poppins text-[9px] text-[#5A121D]">
              {t.loading}
            </span>
          </div>
        )}
      </div>

      <div className="mt-2 flex items-start justify-between gap-3">
        <p className="font-poppins text-[9px] text-[#2a2a2a]/70 leading-relaxed">
          <MapPin size={10} className="inline -mt-0.5 mr-1" />
          {t.hint}
        </p>

        <button
          type="button"
          onClick={handleUseLocation}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E8E2D5] bg-[#FFFBEF] px-2.5 py-1.5 font-poppins text-[9px] font-medium text-[#5A121D] hover:border-[#D8B4B4] transition cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          <LocateFixed size={11} />
          {t.useLocation}
        </button>
      </div>

      {error && (
        <p className="font-poppins text-[10px] text-red-700 mt-2">{error}</p>
      )}
    </div>
  );
}
