"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import * as React from "react";
import { ServiceIcon } from "~/components/service-icon";
import { cn } from "~/lib/utils";
import { type ServiceConfig } from "~/types/otp";

export interface ServicePickerProps {
  services: ServiceConfig[];
  value: string;
  onChange: (slug: string) => void;
  disabled?: boolean;
}

export function ServicePicker({
  services,
  value,
  onChange,
  disabled = false,
}: ServicePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState("");
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const selectedService = services.find((s) => s.slug === value) ?? null;

  const filtered = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return services;
    return services.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.slug.toLowerCase().includes(q)
    );
  }, [services, searchTerm]);

  React.useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  React.useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setSearchTerm("");
    }
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-12 w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 text-left text-sm transition-all hover:border-slate-300 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60",
          open && "border-blue-500 ring-2 ring-blue-500/20"
        )}
      >
        {selectedService ? (
          <span className="flex min-w-0 items-center gap-2.5">
            <ServiceIcon
              icon={selectedService.icon}
              brandColor={selectedService.brandColor}
              size="sm"
            />
            <span className="truncate font-medium text-slate-900">
              {selectedService.name}
            </span>
            <span className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 sm:inline-block">
              {selectedService.extractType === "LINK" ? "Link xác nhận" : "Mã OTP"}
            </span>
          </span>
        ) : (
          <span className="text-slate-400">Chọn dịch vụ cần lấy mã...</span>
        )}
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div className="absolute left-0 right-0 z-30 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm nhanh dịch vụ (ChatGPT, Netflix, Canva...)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-slate-500">
                Không tìm thấy dịch vụ phù hợp
              </p>
            ) : (
              filtered.map((srv) => {
                const isSelected = srv.slug === value;
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      onChange(srv.slug);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-colors",
                      isSelected
                        ? "bg-blue-50 text-blue-900"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <ServiceIcon
                        icon={srv.icon}
                        brandColor={srv.brandColor}
                        size="sm"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {srv.name}
                        </span>
                        <span className="block truncate text-xs text-slate-400">
                          {srv.extractType === "LINK"
                            ? "Trích xuất đường dẫn xác thực"
                            : "Trích xuất mã số OTP"}{" "}
                          • Hiệu lực {srv.ttlMinutes} phút
                        </span>
                      </span>
                    </span>
                    {isSelected ? (
                      <Check className="h-4 w-4 shrink-0 text-blue-600" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
