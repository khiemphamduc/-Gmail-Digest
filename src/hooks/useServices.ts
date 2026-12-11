"use client";

import { toast } from "sonner";
import { api } from "~/trpc/react";

export function usePublicServices() {
  const query = api.otp.publicServices.useQuery();
  return {
    services: query.data ?? [],
    isLoading: query.isLoading,
  };
}

export function useServices() {
  const utils = api.useUtils();
  const listQuery = api.otp.listServices.useQuery();

  const invalidateServices = async () => {
    await Promise.all([
      utils.otp.listServices.invalidate(),
      utils.otp.publicServices.invalidate(),
    ]);
  };

  const upsertMutation = api.otp.upsertService.useMutation({
    onSuccess: async (saved) => {
      toast.success(`Đã lưu cấu hình dịch vụ "${saved.name}"`);
      await invalidateServices();
    },
    onError: (err) => {
      toast.error(err.message || "Lưu dịch vụ thất bại");
    },
  });

  const toggleMutation = api.otp.toggleService.useMutation({
    onSuccess: async (srv) => {
      toast.success(
        srv.isActive
          ? `Đã bật hiển thị dịch vụ ${srv.name}`
          : `Đã tạm ẩn dịch vụ ${srv.name}`
      );
      await invalidateServices();
    },
    onError: (err) => {
      toast.error(err.message || "Không thể cập nhật trạng thái");
    },
  });

  const deleteMutation = api.otp.deleteService.useMutation({
    onSuccess: async () => {
      toast.success("Đã xóa dịch vụ");
      await invalidateServices();
    },
    onError: (err) => {
      toast.error(err.message || "Không thể xóa dịch vụ");
    },
  });

  return {
    services: listQuery.data ?? [],
    isLoading: listQuery.isLoading,
    upsertService: upsertMutation.mutateAsync,
    isSaving: upsertMutation.isPending,
    toggleService: toggleMutation.mutate,
    deleteService: deleteMutation.mutateAsync,
  };
}
