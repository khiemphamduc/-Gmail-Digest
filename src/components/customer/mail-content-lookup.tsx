"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, RefreshCw } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input, Label } from "~/components/ui/input";
import { usePublicServices } from "~/hooks/useServices";
import { useLookupMessages } from "~/hooks/useLookupMessages";
import { lookupFormSchema, type LookupFormValues } from "~/lib/validators";

type SubmittedQuery = LookupFormValues & { withinMinutes: number };

export function MailContentLookup({ initialEmail = "" }: { initialEmail?: string }) {
  const { services, isLoading: loadingServices } = usePublicServices();
  const [submitted, setSubmitted] = useState<SubmittedQuery | null>(null);
  const [withinMinutes, setWithinMinutes] = useState(10);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const { register, handleSubmit, formState: { errors } } = useForm<LookupFormValues>({
    resolver: zodResolver(lookupFormSchema),
    defaultValues: { email: initialEmail, serviceSlug: "all" },
  });
  const query = useLookupMessages({
    email: submitted?.email ?? "",
    serviceSlug: submitted?.serviceSlug ?? "all",
    withinMinutes: submitted?.withinMinutes ?? 10,
    enabled: Boolean(submitted),
    autoRefresh,
  });

  function onSubmit(values: LookupFormValues) {
    if (submitted?.email === values.email && submitted.serviceSlug === values.serviceSlug && submitted.withinMinutes === withinMinutes) {
      void query.refetch();
    } else {
      setSubmitted({ ...values, withinMinutes });
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <nav className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-4 text-sm">
          <Link href="/" className="font-semibold text-blue-600">← Lấy mã xác thực</Link>
          <Link href="/admin" className="text-slate-600">Quản trị</Link>
        </nav>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><Mail className="h-6 w-6 text-blue-600" />Lấy nội dung mail</h1>
        <p className="mt-2 text-sm text-slate-500">Xem tiêu đề và nội dung thư từ hộp thư đã kết nối.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="space-y-2">
            <Label htmlFor="mail-email">Email cần đọc</Label>
            <Input id="mail-email" type="email" placeholder="tenban@gmail.com" {...register("email")} />
            {errors.email && <p className="text-sm text-rose-600">{errors.email.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mail-service">Dịch vụ / người gửi</Label>
              <select id="mail-service" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" {...register("serviceSlug")}>
                <option value="all">Tất cả email</option>
                {services.map((service) => <option key={service.id} value={service.slug}>{service.name}</option>)}
              </select>
              {errors.serviceSlug && <p className="text-sm text-rose-600">{errors.serviceSlug.message}</p>}
              {loadingServices && <p className="text-xs text-slate-500">Đang tải dịch vụ…</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="mail-window">Thời gian gần nhất</Label>
              <select id="mail-window" value={withinMinutes} onChange={(event) => setWithinMinutes(Number(event.target.value))} className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm">
                {[5, 10, 30, 60].map((minutes) => <option key={minutes} value={minutes}>{minutes} phút</option>)}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={autoRefresh} onChange={(event) => setAutoRefresh(event.target.checked)} />Tự động cập nhật mỗi 5 giây
          </label>
          <Button type="submit" size="lg" className="w-full" disabled={query.isFetching}>
            {query.isFetching ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
            {query.isFetching ? "Đang đọc mail…" : "Lấy nội dung mail"}
          </Button>
        </form>
        <section className="mt-5 space-y-4" aria-live="polite" aria-busy={query.isFetching}>
          {query.error ? <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{query.error.message}</p> : query.data && (
            <>
              <p className={query.data.status === "OK" ? "text-sm text-slate-600" : "rounded-xl bg-rose-50 p-4 text-sm text-rose-700"}>{query.data.message}</p>
              {query.data.messages.map((mail) => (
                <article key={mail.messageId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="break-words text-base font-semibold text-slate-900">{mail.subject}</h2>
                  <p className="mt-2 break-words text-xs text-slate-500">Từ: {mail.sender}</p>
                  <time dateTime={mail.receivedAt} className="mt-1 block text-xs text-slate-400">{new Date(mail.receivedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</time>
                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-700">{mail.bodyText || mail.snippet || "(Không có nội dung)"}</p>
                </article>
              ))}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
