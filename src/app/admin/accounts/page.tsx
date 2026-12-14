"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MailPlus,
  PlugZap,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input, Label } from "~/components/ui/input";
import { Modal } from "~/components/ui/modal";
import { useGmailAccounts } from "~/hooks/useGmailAccounts";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  connectGmailSchema,
  type ConnectGmailValues,
} from "~/lib/validators";
import { api } from "~/trpc/react";
import { type GmailAccountStatus } from "~/types/otp";

type FilterTab = "ALL" | GmailAccountStatus;

interface ConnectTarget {
  email: string;
  displayName: string;
}

function AdminAccountsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const utils = api.useUtils();

  const {
    accounts,
    isLoadingAccounts,
    connectAccount,
    isConnecting,
    deleteAccount,
  } = useGmailAccounts();

  const oauthMutation = api.otp.getGmailOAuthUrl.useMutation({
    onError: (err) => {
      toast.error(err.message || "Không thể khởi tạo Google OAuth2");
    },
  });

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<FilterTab>("ALL");
  const [pageSize, setPageSize] = React.useState<number>(20);
  const [page, setPage] = React.useState<number>(1);
  const [connectTarget, setConnectTarget] =
    React.useState<ConnectTarget | null>(null);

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

  // Handle Google OAuth2 callback redirect params (?connected=... or ?oauthError=...)
  React.useEffect(() => {
    const connectedEmail = searchParams.get("connected");
    const oauthError = searchParams.get("oauthError");

    if (connectedEmail) {
      toast.success(`Đã kết nối Google OAuth2 thành công cho ${connectedEmail}`);
      void utils.otp.listAccounts.invalidate();
      void utils.otp.dashboardStats.invalidate();
      router.replace("/admin/accounts");
    } else if (oauthError) {
      toast.error(`Kết nối Google thất bại: ${oauthError}`);
      router.replace("/admin/accounts");
    }
  }, [searchParams, router, utils]);

  // Reset pagination to page 1 when search or status filter changes
  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, pageSize]);

  const counts = React.useMemo(() => {
    return {
      ALL: accounts.length,
      ACTIVE: accounts.filter((a) => a.status === "ACTIVE").length,
      PENDING: accounts.filter((a) => a.status === "PENDING").length,
      TOKEN_EXPIRED: accounts.filter((a) => a.status === "TOKEN_EXPIRED")
        .length,
      ERROR: accounts.filter((a) => a.status === "ERROR").length,
    };
  }, [accounts]);

  const filteredAccounts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const matchesStatus =
        statusFilter === "ALL" ? true : acc.status === statusFilter;
      const matchesQuery = q
        ? acc.email.toLowerCase().includes(q) ||
          acc.displayName.toLowerCase().includes(q)
        : true;
      return matchesStatus && matchesQuery;
    });
  }, [accounts, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedAccounts = filteredAccounts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const onQuickAddSubmit = async (values: ConnectGmailValues) => {
    const created = await connectAccount(values);
    reset();
    setConnectTarget({
      email: created.email,
      displayName: created.displayName,
    });
  };

  const handleAuthorizeGoogle = async () => {
    if (!connectTarget) return;
    const res = await oauthMutation.mutateAsync({
      email: connectTarget.email,
      displayName: connectTarget.displayName,
    });
    window.location.href = res.authUrl;
  };

  const FILTER_TABS: Array<{ key: FilterTab; label: string; count: number }> =
    [
      { key: "ALL", label: "Tất cả", count: counts.ALL },
      { key: "ACTIVE", label: "Hoạt động", count: counts.ACTIVE },
      { key: "PENDING", label: "Chưa kết nối", count: counts.PENDING },
      {
        key: "TOKEN_EXPIRED",
        label: "Hết hạn Token",
        count: counts.TOKEN_EXPIRED,
      },
      { key: "ERROR", label: "Lỗi", count: counts.ERROR },
    ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          Quản lý 100 tài khoản Gmail
        </h1>
        <p className="text-sm text-slate-500">
          Thêm nhanh địa chỉ Gmail, cấp quyền Google OAuth2 và theo dõi trạng
          thái đồng bộ của từng hộp thư.
        </p>
      </div>

      {/* Quick Add Email Card */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-blue-50/50 to-white">
        <CardContent className="p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
              <MailPlus className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Thêm tài khoản Gmail mới
              </h2>
              <p className="text-xs text-slate-500">
                Nhập Gmail → bấm <strong>Thêm &amp; Kết nối</strong> để lưu vào
                danh sách và mở form xác thực Google OAuth2 ngay.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit(onQuickAddSubmit)}
            className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-start"
          >
            <div className="space-y-1 sm:col-span-5">
              <Label htmlFor="quick-add-email" className="sr-only">
                Địa chỉ Gmail
              </Label>
              <Input
                id="quick-add-email"
                type="email"
                placeholder="Nhập Gmail cần thêm, vd: otp.shop01@gmail.com"
                {...register("email")}
              />
              {errors.email ? (
                <p className="text-xs text-rose-600">{errors.email.message}</p>
              ) : null}
            </div>

            <div className="space-y-1 sm:col-span-4">
              <Label htmlFor="quick-add-name" className="sr-only">
                Tên gợi nhớ
              </Label>
              <Input
                id="quick-add-name"
                placeholder="Tên gợi nhớ (tùy chọn, vd: ChatGPT #01)"
                {...register("displayName")}
              />
              {errors.displayName ? (
                <p className="text-xs text-rose-600">
                  {errors.displayName.message}
                </p>
              ) : null}
            </div>

            <div className="sm:col-span-3">
              <Button
                type="submit"
                size="md"
                disabled={isConnecting}
                className="h-11 w-full shadow-sm"
              >
                <PlugZap className="h-4 w-4" />
                {isConnecting ? "Đang thêm..." : "Thêm & Kết nối"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Status Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {FILTER_TABS.map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors",
                      active
                        ? "bg-blue-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 font-mono text-[11px]",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-white text-slate-600"
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Email Search Input + Page Size Selector */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative min-w-[240px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo địa chỉ email..."
                  className="h-10 pl-9 pr-8 text-sm"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    aria-label="Xóa tìm kiếm"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2.5 rounded p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                aria-label="Số lượng hiển thị mỗi trang"
                className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value={20}>20 mail / trang</option>
                <option value={50}>50 mail / trang</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accounts Table */}
      <Card>
        <CardContent className="p-0">
          {isLoadingAccounts ? (
            <div className="space-y-3 p-6">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-xl bg-slate-100"
                />
              ))}
            </div>
          ) : paginatedAccounts.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Chưa có tài khoản Gmail nào khớp bộ lọc
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Hãy nhập địa chỉ Gmail ở khung phía trên để thêm mới và kết nối
                Google OAuth2.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5">Lần quét cuối</th>
                    <th className="px-4 py-3.5">Ghi chú / Lỗi</th>
                    <th className="px-5 py-3.5 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedAccounts.map((acc) => (
                    <tr
                      key={acc.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold text-slate-900 sm:text-sm">
                          {acc.email}
                        </p>
                        <p className="text-xs text-slate-400">
                          {acc.displayName} • {acc.todayLookupCount} lượt hôm
                          nay
                        </p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        {acc.status === "ACTIVE" ? (
                          <Badge tone="success">Hoạt động</Badge>
                        ) : acc.status === "PENDING" ? (
                          <Badge tone="info">Chưa kết nối</Badge>
                        ) : acc.status === "TOKEN_EXPIRED" ? (
                          <Badge tone="warning">Hết hạn Token</Badge>
                        ) : (
                          <Badge tone="danger">Lỗi API</Badge>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                        {acc.status === "PENDING"
                          ? "Chờ xác thực"
                          : formatRelativeTime(acc.lastSyncedAt)}
                      </td>

                      <td className="max-w-xs px-4 py-3.5 text-xs">
                        {acc.errorMessage ? (
                          <span
                            className={cn(
                              "font-medium",
                              acc.status === "PENDING"
                                ? "text-blue-700"
                                : "text-rose-600"
                            )}
                          >
                            {acc.errorMessage}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            Đồng bộ ổn định
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/messages?email=${encodeURIComponent(acc.email)}`}
                            className="rounded-lg px-3 py-2 text-xs font-medium text-blue-600 hover:bg-blue-50"
                          >
                            Đọc mail
                          </Link>
                          <Button
                            variant={
                              acc.status === "PENDING"
                                ? "primary"
                                : acc.status === "ACTIVE"
                                  ? "ghost"
                                  : "outline"
                            }
                            size="sm"
                            onClick={() =>
                              setConnectTarget({
                                email: acc.email,
                                displayName: acc.displayName,
                              })
                            }
                          >
                            <PlugZap className="h-3.5 w-3.5" />
                            {acc.status === "PENDING"
                              ? "Kết nối ngay"
                              : "Kết nối lại"}
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Xóa ${acc.email}`}
                            onClick={() => void deleteAccount({ id: acc.id })}
                            className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {filteredAccounts.length > 0 ? (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 sm:flex-row">
              <p className="text-xs text-slate-500">
                Hiển thị{" "}
                <strong className="text-slate-800">
                  {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, filteredAccounts.length)}
                </strong>{" "}
                trong tổng số{" "}
                <strong className="text-slate-800">
                  {filteredAccounts.length}
                </strong>{" "}
                hộp thư
              </p>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Trước
                </Button>
                <span className="px-2.5 text-xs font-medium text-slate-700">
                  Trang {safePage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Sau
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Google OAuth2 Connect Modal */}
      <Modal
        open={Boolean(connectTarget)}
        onClose={() => setConnectTarget(null)}
        title="Xác thực Google OAuth2 cho Gmail"
        description="Hệ thống sẽ chuyển bạn sang màn hình đăng nhập Google để cấp quyền đọc thư đến cho tài khoản này."
        maxWidthClass="max-w-md"
      >
        {connectTarget ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Email chuẩn bị kết nối
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {connectTarget.email}
              </p>
              <p className="text-xs text-slate-500">
                Tên gợi nhớ: {connectTarget.displayName}
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-800">
              <p className="flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Quyền truy cập: gmail.readonly
              </p>
              <p className="mt-1 text-blue-700">
                Chỉ đọc thư mới để bóc mã OTP, Refresh Token được mã hóa
                AES-256-GCM trước khi lưu vào PostgreSQL.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
              <Button
                variant="outline"
                onClick={() => setConnectTarget(null)}
                disabled={oauthMutation.isPending}
              >
                Kết nối sau
              </Button>
              <Button
                onClick={() => void handleAuthorizeGoogle()}
                disabled={oauthMutation.isPending}
              >
                <ExternalLink className="h-4 w-4" />
                {oauthMutation.isPending
                  ? "Đang tạo liên kết Google..."
                  : "Đăng nhập Google & Cấp quyền"}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export default function AdminAccountsPage() {
  return (
    <React.Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
          <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        </div>
      }
    >
      <AdminAccountsContent />
    </React.Suspense>
  );
}
