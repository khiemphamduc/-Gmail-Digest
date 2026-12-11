"use client";

import { toast } from "sonner";
import { api } from "~/trpc/react";

export function useGmailAccounts() {
  const utils = api.useUtils();

  const accountsQuery = api.otp.listAccounts.useQuery();
  const dashboardQuery = api.otp.dashboardStats.useQuery();

  const invalidateAll = async () => {
    await Promise.all([
      utils.otp.listAccounts.invalidate(),
      utils.otp.dashboardStats.invalidate(),
    ]);
  };

  const connectMutation = api.otp.connectAccount.useMutation({
    onSuccess: async (created) => {
      toast.success(`Đã kết nối hộp thư ${created.email} thành công!`);
      await invalidateAll();
    },
    onError: (err) => {
      toast.error(err.message || "Không thể kết nối tài khoản Gmail");
    },
  });

  const reconnectMutation = api.otp.reconnectAccount.useMutation({
    onSuccess: async (updated) => {
      toast.success(`Đã làm mới OAuth2 Token cho ${updated.email}`);
      await invalidateAll();
    },
    onError: (err) => {
      toast.error(err.message || "Kết nối lại thất bại");
    },
  });

  const deleteMutation = api.otp.deleteAccount.useMutation({
    onSuccess: async () => {
      toast.success("Đã gỡ tài khoản Gmail khỏi hệ thống");
      await invalidateAll();
    },
    onError: (err) => {
      toast.error(err.message || "Không thể xóa tài khoản");
    },
  });

  return {
    accounts: accountsQuery.data ?? [],
    isLoadingAccounts: accountsQuery.isLoading,
    dashboard: dashboardQuery.data ?? null,
    isLoadingDashboard: dashboardQuery.isLoading,
    connectAccount: connectMutation.mutateAsync,
    isConnecting: connectMutation.isPending,
    reconnectAccount: reconnectMutation.mutateAsync,
    reconnectingId: reconnectMutation.variables?.id ?? null,
    isReconnecting: reconnectMutation.isPending,
    deleteAccount: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
