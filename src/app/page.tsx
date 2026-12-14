"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  Copy,
  Inbox,
  KeyRound,
  Mail,
  Search,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { LookupResultCard } from "~/components/customer/lookup-result-card";
import { ServicePicker } from "~/components/customer/service-picker";
import { ServiceIcon } from "~/components/service-icon";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input, Label } from "~/components/ui/input";
import { useLookupCode } from "~/hooks/useLookupCode";
import { usePublicServices } from "~/hooks/useServices";
import { cn } from "~/lib/utils";
import { lookupFormSchema, type LookupFormValues } from "~/lib/validators";
import { DEMO_LOOKUP_PRESETS } from "~/mocks/mockCodes";
import { type ServiceConfig } from "~/types/otp";

const TIME_WINDOW_OPTIONS = [5, 10, 30, 60] as const;

const ALL_EMAILS_SERVICE: ServiceConfig = {
  id: "srv-all",
  name: "Tất cả email (Mọi người gửi)",
  slug: "all",
  icon: "Mail",
  brandColor: "blue",
  senderFilter: "",
  subjectFilter: "",
  extractRegex: "",
  extractType: "CODE",
  ttlMinutes: 15,
  isActive: true,
  updatedAt: "",
};

interface SubmittedLookupQuery extends LookupFormValues {
  withinMinutes: number;
}

export default function CustomerLookupPage() {
  const { services, isLoading: loadingServices } = usePublicServices();

  const [submittedQuery, setSubmittedQuery] =
    React.useState<SubmittedLookupQuery | null>(null);
  const [withinMinutes, setWithinMinutes] = React.useState<number>(10);
  const [autoRefresh, setAutoRefresh] = React.useState(true);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<LookupFormValues>({
    resolver: zodResolver(lookupFormSchema),
    defaultValues: {
      email: "",
      serviceSlug: "netflix",
    },
  });

  const currentEmail = watch("email");
  const currentServiceSlug = watch("serviceSlug");

  const allServiceOptions = React.useMemo(
    () => [ALL_EMAILS_SERVICE, ...services],
    [services]
  );

  // Ensure default serviceSlug prefers "netflix", else falls back to first option
  React.useEffect(() => {
    if (
      allServiceOptions.length > 0 &&
      !allServiceOptions.some((s) => s.slug === currentServiceSlug)
    ) {
      const preferred =
        allServiceOptions.find((s) => s.slug === "netflix") ??
        allServiceOptions[0]!;
      setValue("serviceSlug", preferred.slug);
    }
  }, [allServiceOptions, currentServiceSlug, setValue]);

  const selectedService = React.useMemo(
    () => allServiceOptions.find((s) => s.slug === currentServiceSlug) ?? null,
    [allServiceOptions, currentServiceSlug]
  );

  const lookup = useLookupCode({
    email: submittedQuery?.email ?? "",
    serviceSlug: submittedQuery?.serviceSlug ?? "",
    withinMinutes: submittedQuery?.withinMinutes ?? withinMinutes,
    enabled: Boolean(submittedQuery),
    autoRefresh,
  });

  const onSubmit = (values: LookupFormValues) => {
    setValue("email", values.email);
    if (
      submittedQuery?.email === values.email &&
      submittedQuery?.serviceSlug === values.serviceSlug &&
      submittedQuery?.withinMinutes === withinMinutes
    ) {
      void lookup.refetchNow();
    } else {
      setSubmittedQuery({ ...values, withinMinutes });
    }
  };

  const applyPreset = (email: string, serviceSlug: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("serviceSlug", serviceSlug, { shouldValidate: true });
    setAutoRefresh(true);
    setSubmittedQuery({ email, serviceSlug, withinMinutes });
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Minimalist Top Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <KeyRound className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Gmail OTP Hub
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Hệ thống trực tuyến
            </span>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <Shield className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quản trị</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Centered Lookup Section */}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6 sm:py-10">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Lấy mã xác thực tự động
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Nhập đúng Email tài khoản được cấp và chọn dịch vụ để nhận mã OTP
            hoặc link xác minh ngay lập tức.
          </p>
        </div>

        <Card className="border-slate-200/90 shadow-md">
          <CardContent className="p-5 sm:p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Email Field with auto-trim & quick clear X */}
              <div className="space-y-1.5">
                <Label htmlFor="customer-email">Địa chỉ Email tài khoản</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="customer-email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Ví dụ: chatgpt.plus01@gmail.com"
                    className={cn(
                      "h-12 pl-10 pr-10 text-base sm:text-sm",
                      errors.email &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    )}
                    {...register("email", {
                      onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
                        const trimmed = e.target.value.trim();
                        if (trimmed !== e.target.value) {
                          setValue("email", trimmed, { shouldValidate: true });
                        }
                      },
                    })}
                  />
                  {currentEmail ? (
                    <button
                      type="button"
                      aria-label="Xóa nhanh email"
                      onClick={() => {
                        setValue("email", "");
                        setSubmittedQuery(null);
                      }}
                      className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
                {errors.email ? (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              {/* Service Selector with Icons + Search + 1-Tap Quick Chips */}
              <div className="space-y-2">
                <Label>Dịch vụ cần nhận mã</Label>
                <Controller
                  control={control}
                  name="serviceSlug"
                  render={({ field }) => (
                    <ServicePicker
                      services={allServiceOptions}
                      value={field.value}
                      onChange={field.onChange}
                      disabled={loadingServices}
                    />
                  )}
                />

                {allServiceOptions.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {allServiceOptions.slice(0, 6).map((srv) => {
                      const active = currentServiceSlug === srv.slug;
                      const chipLabel =
                        srv.slug === "all"
                          ? "Tất cả"
                          : srv.name.split(" ")[0];
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() =>
                            setValue("serviceSlug", srv.slug, {
                              shouldValidate: true,
                            })
                          }
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
                            active
                              ? "border-blue-600 bg-blue-50 text-blue-700"
                              : "border-slate-200 bg-slate-50/70 text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          <ServiceIcon
                            icon={srv.icon}
                            brandColor={srv.brandColor}
                            size="sm"
                          />
                          {chipLabel}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                {errors.serviceSlug ? (
                  <p className="text-xs font-medium text-rose-600">
                    {errors.serviceSlug.message}
                  </p>
                ) : null}
              </div>

              {/* Time Window Filter (Default: 10 minutes) + Active Service Sender Indicator */}
              <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Clock className="h-3.5 w-3.5 text-blue-600" />
                    Chỉ lấy thư trong vòng:
                  </span>
                  {selectedService ? (
                    <span className="truncate font-mono text-[11px] text-slate-500">
                      {selectedService.slug === "all"
                        ? "from: tất cả người gửi"
                        : `from:${selectedService.senderFilter}`}
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {TIME_WINDOW_OPTIONS.map((mins) => {
                    const active = withinMinutes === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setWithinMinutes(mins);
                          if (submittedQuery) {
                            setSubmittedQuery({
                              ...submittedQuery,
                              withinMinutes: mins,
                            });
                          }
                        }}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all",
                          active
                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                            : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                        )}
                      >
                        {mins} phút
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA Button */}
              <Button
                type="submit"
                size="lg"
                className="w-full text-base font-semibold shadow-sm"
                disabled={lookup.isFetching && lookup.isLoading}
              >
                <Search className="h-5 w-5" />
                Lấy mã ngay
              </Button>
            </form>

            {/* 4-State Result Card */}
            {submittedQuery ? (
              <LookupResultCard
                result={lookup.result}
                isLoading={lookup.isLoading}
                isFetching={lookup.isFetching}
                error={lookup.error}
                withinMinutes={submittedQuery.withinMinutes}
                autoRefresh={autoRefresh}
                onToggleAutoRefresh={setAutoRefresh}
                onRetry={() => void lookup.refetchNow()}
              />
            ) : null}
          </CardContent>
        </Card>

        {/* Interactive Demo Scenarios Strip (Frontend-First Mock Preview) */}
        <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-blue-600" />
              Chạm thử nhanh 4 kịch bản UX (Mock Data)
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DEMO_LOOKUP_PRESETS.map((preset) => (
              <button
                key={preset.email}
                type="button"
                onClick={() => applyPreset(preset.email, preset.serviceSlug)}
                className="flex flex-col items-start rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5 text-left transition-all hover:border-blue-300 hover:bg-blue-50/40 active:scale-[0.99]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800">
                    {preset.label}
                  </span>
                  <Badge
                    tone={
                      preset.badge === "CODE"
                        ? "success"
                        : preset.badge === "LINK"
                          ? "info"
                          : preset.badge === "WAITING"
                            ? "neutral"
                            : "warning"
                    }
                  >
                    {preset.badge}
                  </Badge>
                </div>
                <span className="mt-0.5 font-mono text-[11px] text-slate-500">
                  {preset.email}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 3-Step Quick Guide for First-Time Customers */}
        <section className="mt-6">
          <h2 className="mb-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-400">
            Hướng dẫn lấy mã trong 3 bước
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 sm:flex-col sm:gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Inbox className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  1. Yêu cầu gửi mã
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Đăng nhập trên ứng dụng (ChatGPT, Netflix...) để hệ thống gửi
                  thư về Gmail.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 sm:flex-col sm:gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  2. Nhập Email & Dịch vụ
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Dán địa chỉ Email được cấp vào ô trên, chọn đúng dịch vụ rồi
                  bấm <strong>Lấy mã ngay</strong>.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white p-3.5 sm:flex-col sm:gap-2">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Copy className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  3. Chạm Copy 1 lần
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Chạm trực tiếp vào mã số hoặc bấm mở liên kết xác nhận để hoàn
                  tất đăng nhập.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/60 bg-white py-4 text-center text-xs text-slate-400">
        Gmail OTP Hub • Tối ưu tốc độ tra cứu trên điện thoại & Zalo/Telegram
      </footer>
    </div>
  );
}
