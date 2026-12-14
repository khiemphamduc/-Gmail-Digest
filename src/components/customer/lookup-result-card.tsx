"use client";

import {
  AlertCircle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Switch } from "~/components/ui/switch";
import { cn, formatRelativeTime, formatTimeClock } from "~/lib/utils";
import { type LookupResult } from "~/types/otp";

export interface LookupResultCardProps {
  result: LookupResult | null;
  isLoading: boolean;
  isFetching: boolean;
  error: string | null;
  withinMinutes?: number;
  autoRefresh: boolean;
  onToggleAutoRefresh: (next: boolean) => void;
  onRetry: () => void;
}

export function LookupResultCard({
  result,
  isLoading,
  isFetching,
  error,
  withinMinutes = 10,
  autoRefresh,
  onToggleAutoRefresh,
  onRetry,
}: LookupResultCardProps) {
  const [copied, setCopied] = React.useState(false);
  const [remainingSec, setRemainingSec] = React.useState<number>(0);

  // Reset copy state whenever value changes
  React.useEffect(() => {
    setCopied(false);
  }, [result?.value, result?.email, result?.serviceSlug]);

  // Live 1-second TTL countdown timer
  React.useEffect(() => {
    if (!result?.expiresAt) {
      setRemainingSec(0);
      return;
    }

    const computeLeft = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(result.expiresAt!).getTime() - Date.now()) / 1000)
      );
      setRemainingSec(diff);
    };

    computeLeft();
    const timer = window.setInterval(computeLeft, 1000);
    return () => window.clearInterval(timer);
  }, [result?.expiresAt]);

  const handleCopy = async (text: string, label = "mã OTP") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success(`Đã sao chép ${label} vào bộ nhớ tạm!`);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      toast.error("Trình duyệt không cho phép sao chép tự động");
    }
  };

  const activeWindowMinutes = result?.withinMinutes ?? withinMinutes;

  const recentEmailsSection =
    result?.recentMessages && result.recentMessages.length > 0 ? (
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Mail className="h-3.5 w-3.5 text-blue-600" />
            Thư khớp bộ lọc trong {activeWindowMinutes} phút gần nhất
          </span>
          <Badge tone="neutral">{result.recentMessages.length} thư</Badge>
        </div>

        <div className="space-y-2.5">
          {result.recentMessages.map((msg) => (
            <div
              key={msg.messageId}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{msg.subject}</p>
                <span className="whitespace-nowrap text-[11px] text-slate-400">
                  {formatTimeClock(msg.receivedAt)} •{" "}
                  {formatRelativeTime(msg.receivedAt)}
                </span>
              </div>
              <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                Từ: {msg.sender}
              </p>
              {msg.snippet ? (
                <p className="mt-1.5 line-clamp-2 leading-relaxed text-slate-600">
                  {msg.snippet}
                </p>
              ) : null}

              {msg.extractedValue ? (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                  <Badge tone={msg.extractType === "LINK" ? "info" : "success"}>
                    {msg.extractType === "LINK"
                      ? "Link xác nhận"
                      : `Mã: ${msg.extractedValue}`}
                  </Badge>

                  {msg.extractType === "LINK" ? (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={msg.extractedValue}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-700"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Mở link
                      </a>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          void handleCopy(msg.extractedValue!, "liên kết")
                        }
                        className="h-7 px-2 text-[11px]"
                      >
                        <Copy className="h-3 w-3" />
                        Copy
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void handleCopy(msg.extractedValue!, "mã OTP")
                      }
                      className="h-7 px-2.5 text-[11px]"
                    >
                      <Copy className="h-3 w-3" />
                      Copy mã
                    </Button>
                  )}
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    ) : null;

  if (error) {
    return (
      <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50/70 p-5">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-rose-900">
              Không thể tra cứu
            </h3>
            <p className="mt-1 text-sm text-rose-700">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={onRetry}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Thử lại ngay
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // State 1: Initial loading or WAITING for new mail
  if (isLoading || result?.status === "WAITING") {
    const isAllInboxFetched =
      !isLoading &&
      result?.serviceSlug === "all" &&
      Boolean(result.recentMessages?.length);

    if (isAllInboxFetched && result) {
      return (
        <>
          <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Mail className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Đã tải {result.recentMessages!.length} thư trong{" "}
                  {activeWindowMinutes} phút gần nhất
                </p>
                <p className="text-xs text-slate-500">
                  Hiển thị mọi người gửi trong hộp thư {result.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                onClick={onRetry}
                disabled={isFetching}
                className="bg-white"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
                />
                Làm mới
              </Button>
              <div className="flex items-center gap-1.5 rounded-xl border border-blue-100 bg-white px-2.5 py-1.5">
                <span className="text-[11px] font-medium text-slate-600">
                  Auto 5s
                </span>
                <Switch
                  checked={autoRefresh}
                  onCheckedChange={onToggleAutoRefresh}
                  label="Tự động kiểm tra lại sau mỗi 5 giây"
                />
              </div>
            </div>
          </div>
          {recentEmailsSection}
        </>
      );
    }

    return (
      <>
        <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/50 p-5 transition-all">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {isLoading
                      ? "Đang quét hộp thư Gmail..."
                      : "Đang chờ thư xác nhận mới về..."}
                  </h3>
                  {isFetching && !isLoading ? (
                    <Badge tone="info">Đang quét...</Badge>
                  ) : null}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {result?.message ??
                    `Hệ thống đang kiểm tra thư mới nhất trong ${activeWindowMinutes} phút gần đây.`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 sm:justify-end">
              <span className="text-xs font-medium text-slate-700">
                Tự kiểm tra mỗi 5s
              </span>
              <Switch
                checked={autoRefresh}
                onCheckedChange={onToggleAutoRefresh}
                label="Tự động kiểm tra lại sau mỗi 5 giây"
              />
            </div>
          </div>
        </div>
        {recentEmailsSection}
      </>
    );
  }

  if (!result) return null;

  const progressPercent =
    result.ttlSecondsTotal > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((remainingSec / result.ttlSecondsTotal) * 100))
        )
      : 0;

  const minutesLeft = Math.floor(remainingSec / 60);
  const secondsLeft = remainingSec % 60;
  const formattedCountdown = `${String(minutesLeft).padStart(2, "0")}:${String(
    secondsLeft
  ).padStart(2, "0")}`;

  // State 2: FOUND_CODE (Large 32-40px monospace OTP + 1-tap Copy + TTL countdown bar)
  if (result.status === "FOUND_CODE" && result.value) {
    return (
      <>
        <div className="mt-5 overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50/70 to-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="success">
            <ShieldCheck className="h-3.5 w-3.5" />
            Đã tìm thấy mã {result.serviceName}
          </Badge>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Nhận lúc {formatTimeClock(result.receivedAt)} (
            {formatRelativeTime(result.receivedAt)})
          </span>
        </div>

        <button
          type="button"
          onClick={() => handleCopy(result.value!, "mã OTP")}
          title="Chạm để sao chép mã"
          className="group my-4 flex w-full flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-300 bg-white px-4 py-5 transition-all hover:border-emerald-500 hover:bg-emerald-50/30 active:scale-[0.99]"
        >
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Mã xác thực của bạn (Chạm để sao chép)
          </span>
          <span className="otp-code-display mt-1.5 select-all font-mono text-[34px] font-bold leading-tight text-slate-900 sm:text-[40px]">
            {result.value}
          </span>
        </button>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Button
            size="lg"
            onClick={() => handleCopy(result.value!, "mã OTP")}
            className={cn(
              "flex-1 text-base font-semibold",
              copied && "bg-emerald-600 hover:bg-emerald-700"
            )}
          >
            {copied ? (
              <>
                <Check className="h-5 w-5" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-5 w-5" />
                Copy mã ngay
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={onRetry}
            disabled={isFetching}
            className="sm:w-auto"
          >
            <RefreshCw
              className={cn("h-4 w-4", isFetching && "animate-spin")}
            />
            Làm mới
          </Button>
        </div>

        {/* Countdown TTL Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Thời gian hiệu lực còn lại</span>
            <span
              className={cn(
                "font-mono font-semibold",
                remainingSec < 60 ? "text-rose-600" : "text-emerald-700"
              )}
            >
              {remainingSec > 0 ? formattedCountdown : "Hết hạn"}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                remainingSec < 60 ? "bg-rose-500" : "bg-emerald-500"
              )}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
        {recentEmailsSection}
      </>
    );
  }

  // State 3: FOUND_LINK (Primary Open Verification Link + Secondary Copy Link)
  if (result.status === "FOUND_LINK" && result.value) {
    return (
      <>
        <div className="mt-5 overflow-hidden rounded-2xl border border-blue-200 bg-gradient-to-b from-blue-50/70 to-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="info">
            <ShieldCheck className="h-3.5 w-3.5" />
            Đã tìm thấy liên kết {result.serviceName}
          </Badge>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Nhận lúc {formatTimeClock(result.receivedAt)} (
            {formatRelativeTime(result.receivedAt)})
          </span>
        </div>

        <div className="my-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
          <p className="text-xs font-medium text-slate-700">
            {result.subject ?? "Liên kết xác thực đăng nhập"}
          </p>
          <p className="mt-1 break-all font-mono text-xs text-blue-700">
            {result.value}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <a
            href={result.value}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800"
          >
            <ExternalLink className="h-5 w-5" />
            Mở liên kết xác nhận
          </a>

          <Button
            variant="outline"
            size="lg"
            onClick={() => handleCopy(result.value!, "liên kết xác nhận")}
            className="sm:w-auto"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Đã sao chép link
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy link
              </>
            )}
          </Button>
        </div>

        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Liên kết hết hạn sau</span>
            <span className="font-mono font-semibold text-blue-700">
              {remainingSec > 0 ? formattedCountdown : "Hết hạn"}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-blue-500 transition-all duration-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
        {recentEmailsSection}
      </>
    );
  }

  // State 4: NOT_FOUND or EXPIRED
  const isExpired = result.status === "EXPIRED";

  return (
    <>
      <div
        className={cn(
          "mt-5 rounded-2xl border p-5",
          isExpired
            ? "border-amber-200 bg-amber-50/60"
            : "border-slate-200 bg-slate-50/80"
        )}
      >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            isExpired
              ? "bg-amber-100 text-amber-700"
              : "bg-slate-200/80 text-slate-600"
          )}
        >
          <AlertCircle className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {isExpired
                ? "Mã xác nhận gần nhất đã hết hạn"
                : "Chưa tìm thấy mã xác nhận mới"}
            </h3>
            <Badge tone={isExpired ? "warning" : "neutral"}>
              {isExpired ? "Hết hiệu lực" : "Không có thư mới"}
            </Badge>
          </div>

          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            {result.message}
          </p>

          <ul className="mt-2.5 space-y-1 text-xs text-slate-500">
            <li>• Kiểm tra lại chính xác địa chỉ Email bạn được cấp.</li>
            <li>
              • Hãy chắc chắn bạn đã bấm <strong>Gửi mã / Send code</strong> trên{" "}
              {result.serviceName} trong 1–2 phút vừa qua.
            </li>
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={isFetching}
              className="bg-white"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isFetching && "animate-spin")}
              />
              Kiểm tra lại ngay
            </Button>

            <div className="flex items-center gap-2">
              <Switch
                checked={autoRefresh}
                onCheckedChange={onToggleAutoRefresh}
                label="Tự động kiểm tra mỗi 5 giây"
              />
              <span className="text-xs text-slate-600">
                Tự quét lại mỗi 5 giây
              </span>
            </div>
          </div>
        </div>
      </div>
      </div>
      {recentEmailsSection}
    </>
  );
}
