"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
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
import { type GmailAccountStatus } from "~/types/otp";

type FilterTab = "ALL" | GmailAccountStatus;

export default function AdminAccountsPage() {
  const {
    accounts,
    isLoadingAccounts,
    connectAccount,
    isConnecting,
    reconnectAccount,
    reconnectingId,
    isReconnecting,
    deleteAccount,
  } = useGmailAccounts();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<FilterTab>("ALL");
  const [pageSize, setPageSize] = React.useState<number>(20);
  const [page, setPage] = React.useState<number>(1);
  const [connectOpen, setConnectOpen] = React.useState(false);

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

  // Reset pagination to page 1 when search or status filter changes
  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, pageSize]);

  const counts = React.useMemo(() => {
    return {
      ALL: accounts.length,
      ACTIVE: accounts.filter((a) => a.status === "ACTIVE").length,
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

  const onConnectSubmit = async (values: ConnectGmailValues) => {
    await connectAccount(values);
    reset();
    setConnectOpen(false);
  };

  const FILTER_TABS: Array<{ key: FilterTab; label: string; count: number }> =
    [
      { key: "ALL", label: "Tất cả", count: counts.ALL },
      { key: "ACTIVE", label: "Hoạt động", count: counts.ACTIVE },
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý 100 tài khoản Gmail
          </h1>
          <p className="text-sm text-slate-500">
            Theo dõi trạng thái OAuth2 Token, tìm kiếm hộp thư và kết nối lại
            khi hết hạn quyền truy cập.
          </p>
        </div>

        <Button
          size="md"
          onClick={() => setConnectOpen(true)}
          className="shrink-0 shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Kết nối thêm Gmail
        </Button>
      </div>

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
                Không tìm thấy tài khoản Gmail nào khớp bộ lọc
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Thử xóa từ khóa tìm kiếm hoặc chuyển sang tab &ldquo;Tất
                cả&rdquo;.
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
                    <th className="px-4 py-3.5">Thông báo lỗi</th>
                    <th className="px-5 py-3.5 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedAccounts.map((acc) => {
                    const busyReconnect =
                      isReconnecting && reconnectingId === acc.id;

                    return (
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
                          ) : acc.status === "TOKEN_EXPIRED" ? (
                            <Badge tone="warning">Hết hạn Token</Badge>
                          ) : (
                            <Badge tone="danger">Lỗi API</Badge>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatRelativeTime(acc.lastSyncedAt)}
                        </td>

                        <td className="max-w-xs px-4 py-3.5 text-xs">
                          {acc.errorMessage ? (
                            <span className="font-medium text-rose-600">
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
                            <Button
                              variant={
                                acc.status === "ACTIVE" ? "ghost" : "outline"
                              }
                              size="sm"
                              disabled={busyReconnect}
                              onClick={() =>
                                void reconnectAccount({ id: acc.id })
                              }
                            >
                              <RefreshCw
                                className={cn(
                                  "h-3.5 w-3.5",
                                  busyReconnect && "animate-spin"
                                )}
                              />
                              Kết nối lại
                            </Button>

                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Xóa ${acc.email}`}
                              onClick={() =>
                                void deleteAccount({ id: acc.id })
                              }
                              className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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

      {/* Simulated Google OAuth2 Connect Modal */}
      <Modal
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        title="Kết nối tài khoản Gmail mới (Mô phỏng OAuth2)"
        description="Trong giai đoạn Backend, nút này sẽ chuyển hướng tới màn hình Google OAuth2 Consent (quyền gmail.readonly)."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSubmit(onConnectSubmit)} className="space-y-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 text-xs text-blue-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              Scope yêu cầu: gmail.readonly
            </p>
            <p className="mt-1 text-blue-700">
              Hệ thống chỉ đọc thư đến để trích xuất mã OTP, tuyệt đối không có
              quyền gửi hay xóa email.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-gmail">Địa chỉ Gmail kết nối</Label>
            <Input
              id="new-gmail"
              type="email"
              placeholder="otphub.box101@gmail.com"
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-rose-600">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-display-name">Tên gợi nhớ / Nhóm dịch vụ</Label>
            <Input
              id="new-display-name"
              placeholder="Ví dụ: ChatGPT Plus Pool #101"
              {...register("displayName")}
            />
            {errors.displayName ? (
              <p className="text-xs text-rose-600">
                {errors.displayName.message}
              </p>
            ) : null}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setConnectOpen(false)}
              disabled={isConnecting}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isConnecting}>
              {isConnecting
                ? "Đang xác thực OAuth2..."
                : "Ủy quyền & Kết nối Gmail"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
