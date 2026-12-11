"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Mail,
  RefreshCw,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { useGmailAccounts } from "~/hooks/useGmailAccounts";
import { cn, formatRelativeTime } from "~/lib/utils";

export default function AdminOverviewPage() {
  const {
    dashboard,
    isLoadingDashboard,
    reconnectAccount,
    reconnectingId,
    isReconnecting,
  } = useGmailAccounts();

  if (isLoadingDashboard || !dashboard) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const { stats, alertAccounts } = dashboard;
  const capacityPercent = Math.min(
    100,
    Math.round((stats.totalConnected / stats.maxCapacity) * 100)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Tổng quan hệ thống
          </h1>
          <p className="text-sm text-slate-500">
            Giám sát sức khỏe kết nối 100 tài khoản Gmail & lưu lượng tra cứu
            OTP trong ngày.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin/accounts">
            <Button variant="outline" size="sm">
              Quản lý 100 Gmail
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tổng Gmail kết nối
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Mail className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="font-mono text-3xl font-bold text-slate-900">
                {stats.totalConnected}
              </span>
              <span className="font-mono text-sm text-slate-400">
                / {stats.maxCapacity}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600"
                style={{ width: `${capacityPercent}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Đang hoạt động (ACTIVE)
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-emerald-700">
                {stats.activeCount}
              </span>
              <Badge tone="success">Sẵn sàng nhận thư</Badge>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Đồng bộ Gmail API bình thường
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Cần kết nối lại Token
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-amber-600">
                {stats.tokenExpiredCount}
              </span>
              {stats.errorCount > 0 ? (
                <Badge tone="danger">+{stats.errorCount} lỗi API</Badge>
              ) : (
                <Badge tone="success">0 lỗi API</Badge>
              )}
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Token OAuth2 hết hạn hoặc thu hồi quyền
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Lượt lấy mã hôm nay
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                <Zap className="h-4 w-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-slate-900">
                {stats.todayLookups.toLocaleString("vi-VN")}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                <Activity className="h-3.5 w-3.5" />
                Ổn định
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Tự động tăng khi khách tra cứu ở trang /
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Alert Table for Expired / Error Gmail Accounts */}
      <Card>
        <CardHeader className="flex flex-col gap-2 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cảnh báo nhanh Gmail cần xử lý ({alertAccounts.length})
            </h2>
            <p className="text-xs text-slate-500">
              Danh sách hộp thư bị hết hạn OAuth2 Token hoặc lỗi đồng bộ cần kết
              nối lại ngay.
            </p>
          </div>
          <Link href="/admin/accounts">
            <Button variant="ghost" size="sm">
              Xem toàn bộ {stats.totalConnected} mail
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </CardHeader>

        <CardContent className="p-0">
          {alertAccounts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <p className="mt-2 text-sm font-semibold text-slate-900">
                Tuyệt vời! Toàn bộ tài khoản Gmail đều đang hoạt động tốt.
              </p>
              <p className="text-xs text-slate-500">
                Không có hộp thư nào bị hết hạn token hay gặp sự cố kết nối.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Địa chỉ Gmail</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Lần quét cuối</th>
                    <th className="px-4 py-3">Chi tiết lỗi</th>
                    <th className="px-5 py-3 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {alertAccounts.map((acc) => {
                    const busy = isReconnecting && reconnectingId === acc.id;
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
                            {acc.displayName}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          {acc.status === "PENDING" ? (
                            <Badge tone="info">Chưa kết nối</Badge>
                          ) : acc.status === "TOKEN_EXPIRED" ? (
                            <Badge tone="warning">Hết hạn Token</Badge>
                          ) : (
                            <Badge tone="danger">Lỗi kết nối</Badge>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                          {formatRelativeTime(acc.lastSyncedAt)}
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-xs text-rose-600">
                          {acc.errorMessage ?? "Cần xác thực lại OAuth2"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void reconnectAccount({ id: acc.id })
                            }
                          >
                            <RefreshCw
                              className={cn(
                                "h-3.5 w-3.5",
                                busy && "animate-spin"
                              )}
                            />
                            {busy ? "Đang cấp lại..." : "Kết nối lại"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
