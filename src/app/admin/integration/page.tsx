"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Activity,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  MailPlus,
  PlugZap,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Input, Label } from "~/components/ui/input";
import { useGmailAccounts } from "~/hooks/useGmailAccounts";
import { useServices } from "~/hooks/useServices";
import { cn } from "~/lib/utils";
import {
  connectGmailSchema,
  type ConnectGmailValues,
} from "~/lib/validators";
import { api } from "~/trpc/react";

export default function AdminIntegrationPage() {
  const { connectAccount, isConnecting } = useGmailAccounts();
  const { services } = useServices();

  const [backendUrl, setBackendUrl] = React.useState("http://localhost:4000");
  const [oauthDisplayName, setOauthDisplayName] = React.useState("");
  const [generatedOAuth, setGeneratedOAuth] = React.useState<{
    authUrl: string;
    directConnectUrl: string;
  } | null>(null);

  const [lookupEmail, setLookupEmail] = React.useState("test01@gmail.com");
  const [lookupServiceSlug, setLookupServiceSlug] = React.useState("chatgpt");

  const healthMutation = api.otp.checkBackendHealth.useMutation();
  const oauthMutation = api.otp.getGmailOAuthUrl.useMutation({
    onError: (err) => {
      toast.error(err.message);
    },
  });
  const lookupMutation = api.otp.testBackendLookup.useMutation({
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ConnectGmailValues>({
    resolver: zodResolver(connectGmailSchema),
    defaultValues: {
      email: "",
      displayName: "",
    },
  });

  // Auto-check Backend /health once on mount
  React.useEffect(() => {
    healthMutation.mutate({ backendUrl: "http://localhost:4000" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    if (
      services.length > 0 &&
      !services.some((s) => s.slug === lookupServiceSlug)
    ) {
      setLookupServiceSlug(services[0]!.slug);
    }
  }, [services, lookupServiceSlug]);

  const handleCheckHealth = () => {
    healthMutation.mutate(
      { backendUrl: backendUrl.trim() || undefined },
      {
        onSuccess: (res) => {
          if (res.ok) {
            toast.success(
              `Kết nối Backend thành công (${res.latencyMs}ms, DB: ${res.database})`
            );
          } else {
            toast.error(res.error ?? "Backend không phản hồi");
          }
        },
        onError: (err) => {
          toast.error(err.message);
        },
      }
    );
  };

  const handleStartGoogleOAuth = async () => {
    const res = await oauthMutation.mutateAsync({
      displayName: oauthDisplayName.trim() || undefined,
      backendUrl: backendUrl.trim() || undefined,
    });
    setGeneratedOAuth(res);
    window.location.href = res.authUrl;
  };

  const handlePreviewOAuthUrl = async () => {
    const res = await oauthMutation.mutateAsync({
      displayName: oauthDisplayName.trim() || undefined,
      backendUrl: backendUrl.trim() || undefined,
    });
    setGeneratedOAuth(res);
    toast.success("Đã tạo Google OAuth2 URL thành công!");
  };

  const handleManualAdd = async (values: ConnectGmailValues) => {
    await connectAccount(values);
    reset();
  };

  const handleTestLookup = () => {
    lookupMutation.mutate({
      email: lookupEmail,
      serviceSlug: lookupServiceSlug,
      backendUrl: backendUrl.trim() || undefined,
    });
  };

  const health = healthMutation.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Test Kết nối Backend & Gmail API
        </h1>
        <p className="text-sm text-slate-500">
          Kiểm tra trạng thái kết nối tới Backend/PostgreSQL, thêm Gmail thật qua
          Google OAuth2 hoặc thêm mail test trực tiếp vào hệ thống.
        </p>
      </div>

      {/* Section 1: Backend & PostgreSQL Health Check */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Server className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  1. Kiểm tra kết nối Backend & PostgreSQL (GET /health)
                </h2>
                <p className="text-xs text-slate-500">
                  Xác minh Backend API (cổng 4000) và cơ sở dữ liệu PostgreSQL
                  đang hoạt động bình thường.
                </p>
              </div>
            </div>

            {health ? (
              health.ok ? (
                <Badge tone="success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Online ({health.latencyMs}ms)
                </Badge>
              ) : (
                <Badge tone="danger">
                  <XCircle className="h-3.5 w-3.5" />
                  Offline
                </Badge>
              )
            ) : null}
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="be-url">Địa chỉ Backend API URL</Label>
              <Input
                id="be-url"
                value={backendUrl}
                onChange={(e) => setBackendUrl(e.target.value)}
                placeholder="http://localhost:4000"
                className="font-mono text-xs sm:text-sm"
              />
            </div>

            <Button
              onClick={handleCheckHealth}
              disabled={healthMutation.isPending}
              className="shrink-0"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  healthMutation.isPending && "animate-spin"
                )}
              />
              {healthMutation.isPending
                ? "Đang kiểm tra..."
                : "Kiểm tra kết nối"}
            </Button>
          </div>

          {health ? (
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-medium uppercase text-slate-400">
                  Chế độ FE hiện tại
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                  <Activity className="h-4 w-4 text-blue-600" />
                  {health.feMode === "BACKEND"
                    ? "Backend thật"
                    : "Mock Data"}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                  {health.configuredBackendUrl ?? "Chưa đặt BACKEND_API_URL"}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase text-slate-400">
                  Database (PostgreSQL)
                </p>
                <p
                  className={cn(
                    "mt-1 flex items-center gap-1.5 text-sm font-semibold",
                    health.database === "connected"
                      ? "text-emerald-700"
                      : "text-rose-600"
                  )}
                >
                  <Database className="h-4 w-4" />
                  {health.database}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase text-slate-400">
                  Độ trễ phản hồi
                </p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-800">
                  {health.latencyMs} ms
                </p>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase text-slate-400">
                  Trạng thái chi tiết
                </p>
                <p className="mt-1 truncate text-xs text-slate-600">
                  {health.error ?? "Sẵn sàng nhận request"}
                </p>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Section 2: Google OAuth2 Real Gmail Connection */}
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  2. Thêm Gmail thật qua Google OAuth2
                </h2>
                <p className="text-xs text-slate-500">
                  Gọi <code className="font-mono">/api/gmail/connect</code> để
                  xin quyền <code className="font-mono">gmail.readonly</code>{" "}
                  và lưu Refresh Token thật.
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            <div className="space-y-1.5">
              <Label htmlFor="oauth-display">
                Tên gợi nhớ cho Gmail (tùy chọn)
              </Label>
              <Input
                id="oauth-display"
                value={oauthDisplayName}
                onChange={(e) => setOauthDisplayName(e.target.value)}
                placeholder="Ví dụ: MailTest01 hoặc ChatGPT Pool #01"
              />
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Button
                onClick={() => void handleStartGoogleOAuth()}
                disabled={oauthMutation.isPending}
                className="flex-1"
              >
                <ExternalLink className="h-4 w-4" />
                Đăng nhập Google & Kết nối Gmail
              </Button>

              <Button
                variant="outline"
                onClick={() => void handlePreviewOAuthUrl()}
                disabled={oauthMutation.isPending}
              >
                <PlugZap className="h-4 w-4" />
                Lấy URL kiểm tra
              </Button>
            </div>

            {generatedOAuth ? (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800">
                    Google OAuth2 Consent URL đã tạo:
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        generatedOAuth.authUrl
                      );
                      toast.success("Đã sao chép OAuth2 URL!");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </Button>
                </div>
                <p className="break-all font-mono text-[11px] text-slate-700">
                  {generatedOAuth.authUrl}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Section 3: Manual Add Gmail Account */}
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <MailPlus className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  3. Thêm Gmail thủ công (POST /api/admin/accounts)
                </h2>
                <p className="text-xs text-slate-500">
                  Thêm nhanh bản ghi Gmail vào hệ thống hiện tại để test danh
                  sách & tra cứu.
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-5">
            <form
              onSubmit={handleSubmit(handleManualAdd)}
              className="space-y-4"
            >
              <div className="space-y-1.5">
                <Label htmlFor="manual-email">Địa chỉ Gmail</Label>
                <Input
                  id="manual-email"
                  type="email"
                  placeholder="test01@gmail.com"
                  {...register("email")}
                />
                {errors.email ? (
                  <p className="text-xs text-rose-600">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="manual-name">Tên gợi nhớ</Label>
                <Input
                  id="manual-name"
                  placeholder="Mail Test 01"
                  {...register("displayName")}
                />
                {errors.displayName ? (
                  <p className="text-xs text-rose-600">
                    {errors.displayName.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[11px] text-slate-400">
                  Lưu ý: Mail thêm thủ công chưa có refresh_token thật nên Worker
                  sẽ bỏ qua quét Gmail API.
                </p>
                <Button
                  type="submit"
                  variant="secondary"
                  disabled={isConnecting}
                  className="shrink-0"
                >
                  <MailPlus className="h-4 w-4" />
                  {isConnecting ? "Đang thêm..." : "Thêm mail vào DB"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Section 4: Test Public Lookup API */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Search className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                4. Test API tra cứu mã OTP (GET /api/public/lookup)
              </h2>
              <p className="text-xs text-slate-500">
                Gửi request kiểm tra trực tiếp tới Backend API và xem JSON trả
                về theo thời gian thực.
              </p>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
            <div className="space-y-1.5 sm:col-span-5">
              <Label htmlFor="test-lookup-email">Email cần tra cứu</Label>
              <Input
                id="test-lookup-email"
                type="email"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                placeholder="test01@gmail.com"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-4">
              <Label htmlFor="test-lookup-service">Dịch vụ (slug)</Label>
              <select
                id="test-lookup-service"
                value={lookupServiceSlug}
                onChange={(e) => setLookupServiceSlug(e.target.value)}
                className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {services.length === 0 ? (
                  <option value="chatgpt">chatgpt</option>
                ) : (
                  services.map((srv) => (
                    <option key={srv.id} value={srv.slug}>
                      {srv.name} ({srv.slug})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="sm:col-span-3">
              <Button
                onClick={handleTestLookup}
                disabled={lookupMutation.isPending}
                className="h-11 w-full"
              >
                <Search className="h-4 w-4" />
                {lookupMutation.isPending ? "Đang gọi API..." : "Gọi API tra cứu"}
              </Button>
            </div>
          </div>

          {lookupMutation.data ? (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-950 p-4 text-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2 text-xs">
                <span className="font-mono text-slate-300">
                  HTTP {lookupMutation.data.statusCode} •{" "}
                  {lookupMutation.data.latencyMs}ms
                </span>
                <Badge
                  tone={
                    lookupMutation.data.statusCode < 400 ? "success" : "danger"
                  }
                >
                  {lookupMutation.data.statusCode < 400 ? "OK" : "ERROR"}
                </Badge>
              </div>
              <pre className="max-h-72 overflow-auto font-mono text-xs leading-relaxed text-emerald-300">
                {JSON.stringify(lookupMutation.data.payload, null, 2)}
              </pre>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
