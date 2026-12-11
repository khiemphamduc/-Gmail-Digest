"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input, Label, Textarea } from "~/components/ui/input";
import { Modal } from "~/components/ui/modal";
import { Switch } from "~/components/ui/switch";
import { slugify } from "~/lib/utils";
import {
  evaluateRegexSample,
  serviceFormSchema,
  type ServiceFormValues,
} from "~/lib/validators";
import { type ServiceConfig } from "~/types/otp";

const ICON_OPTIONS = [
  "Sparkles",
  "Tv",
  "Film",
  "Palette",
  "Layers",
  "Bot",
  "Music",
  "Compass",
];

const COLOR_OPTIONS = [
  { value: "emerald", label: "Xanh ngọc (Emerald)" },
  { value: "rose", label: "Đỏ hồng (Rose)" },
  { value: "blue", label: "Xanh dương (Blue)" },
  { value: "violet", label: "Tím (Violet)" },
  { value: "orange", label: "Cam (Orange)" },
  { value: "amber", label: "Vàng hổ phách (Amber)" },
  { value: "green", label: "Xanh lá (Green)" },
  { value: "sky", label: "Xanh da trời (Sky)" },
];

export interface ServiceFormModalProps {
  open: boolean;
  onClose: () => void;
  editingService: ServiceConfig | null;
  onSave: (values: ServiceFormValues) => Promise<unknown>;
  isSaving: boolean;
}

export function ServiceFormModal({
  open,
  onClose,
  editingService,
  onSave,
  isSaving,
}: ServiceFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      icon: "Sparkles",
      brandColor: "blue",
      senderFilter: "",
      subjectFilter: "",
      extractRegex: "\\b(\\d{6})\\b",
      extractType: "CODE",
      ttlMinutes: 10,
      isActive: true,
      sampleEmailBody: "Mã xác thực đăng nhập của bạn là 618294.",
    },
  });

  React.useEffect(() => {
    if (!open) return;
    if (editingService) {
      reset({
        id: editingService.id,
        name: editingService.name,
        slug: editingService.slug,
        icon: editingService.icon,
        brandColor: editingService.brandColor,
        senderFilter: editingService.senderFilter,
        subjectFilter: editingService.subjectFilter,
        extractRegex: editingService.extractRegex,
        extractType: editingService.extractType,
        ttlMinutes: editingService.ttlMinutes,
        isActive: editingService.isActive,
        sampleEmailBody: editingService.sampleEmailBody ?? "",
      });
    } else {
      reset({
        id: undefined,
        name: "",
        slug: "",
        icon: "Sparkles",
        brandColor: "blue",
        senderFilter: "",
        subjectFilter: "",
        extractRegex: "\\b(\\d{6})\\b",
        extractType: "CODE",
        ttlMinutes: 10,
        isActive: true,
        sampleEmailBody: "Your verification code is 492018.",
      });
    }
  }, [open, editingService, reset]);

  const watchedRegex = watch("extractRegex") ?? "";
  const watchedSample = watch("sampleEmailBody") ?? "";
  const watchedActive = watch("isActive");

  const inlinePreview = React.useMemo(
    () => evaluateRegexSample(watchedRegex, watchedSample),
    [watchedRegex, watchedSample]
  );

  const submitHandler = async (values: ServiceFormValues) => {
    await onSave(values);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingService
          ? `Chỉnh sửa dịch vụ: ${editingService.name}`
          : "Thêm dịch vụ & cấu hình Regex mới"
      }
      description="Thiết lập bộ lọc người gửi, tiêu đề thư và biểu thức chính quy để tự động bóc tách OTP hoặc Magic Link."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit(submitHandler)} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="srv-name">Tên dịch vụ hiển thị</Label>
            <Input
              id="srv-name"
              placeholder="Ví dụ: ChatGPT Plus"
              {...register("name", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  if (!editingService) {
                    setValue("slug", slugify(e.target.value), {
                      shouldValidate: true,
                    });
                  }
                },
              })}
            />
            {errors.name ? (
              <p className="text-xs text-rose-600">{errors.name.message}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-slug">Slug định danh</Label>
            <Input
              id="srv-slug"
              placeholder="chatgpt"
              className="font-mono"
              {...register("slug")}
            />
            {errors.slug ? (
              <p className="text-xs text-rose-600">{errors.slug.message}</p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="srv-sender">Sender Filter (Email người gửi)</Label>
            <Input
              id="srv-sender"
              placeholder="noreply@tm.openai.com"
              className="font-mono text-xs sm:text-sm"
              {...register("senderFilter")}
            />
            {errors.senderFilter ? (
              <p className="text-xs text-rose-600">
                {errors.senderFilter.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-subject">
              Subject Filter (Từ khóa tiêu đề)
            </Label>
            <Input
              id="srv-subject"
              placeholder="Your ChatGPT code is"
              {...register("subjectFilter")}
            />
            {errors.subjectFilter ? (
              <p className="text-xs text-rose-600">
                {errors.subjectFilter.message}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="srv-type">Loại trích xuất</Label>
            <select
              id="srv-type"
              className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              {...register("extractType")}
            >
              <option value="CODE">CODE (Mã số OTP)</option>
              <option value="LINK">LINK (Đường dẫn)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-ttl">Hiệu lực TTL (Phút)</Label>
            <Input
              id="srv-ttl"
              type="number"
              min={1}
              max={120}
              {...register("ttlMinutes")}
            />
            {errors.ttlMinutes ? (
              <p className="text-xs text-rose-600">
                {errors.ttlMinutes.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-icon">Biểu tượng</Label>
            <select
              id="srv-icon"
              className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              {...register("icon")}
            >
              {ICON_OPTIONS.map((ic) => (
                <option key={ic} value={ic}>
                  {ic}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-color">Màu nhận diện</Label>
            <select
              id="srv-color"
              className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              {...register("brandColor")}
            >
              {COLOR_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="srv-regex">Extract Regex</Label>
          <Input
            id="srv-regex"
            placeholder="\b(\d{6})\b"
            className="font-mono text-xs sm:text-sm"
            {...register("extractRegex")}
          />
          {errors.extractRegex ? (
            <p className="text-xs text-rose-600">
              {errors.extractRegex.message}
            </p>
          ) : null}
        </div>

        {/* Inline Regex Verification Box inside Modal */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <Label htmlFor="srv-sample" className="text-xs">
              Kiểm thử nhanh với nội dung email mẫu trước khi lưu
            </Label>
            {!inlinePreview.isValidRegex ? (
              <Badge tone="danger">Regex lỗi</Badge>
            ) : inlinePreview.matched ? (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" />
                Trích xuất: {inlinePreview.extractedValue}
              </Badge>
            ) : (
              <Badge tone="warning">
                <AlertTriangle className="h-3 w-3" />
                Chưa khớp mẫu
              </Badge>
            )}
          </div>
          <Textarea
            id="srv-sample"
            rows={2}
            placeholder="Dán nội dung email mẫu..."
            className="bg-white font-mono text-xs"
            {...register("sampleEmailBody")}
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Hiển thị cho khách hàng tra cứu
            </p>
            <p className="text-xs text-slate-500">
              Khi bật, dịch vụ này sẽ xuất hiện ở dropdown trang chủ (/).
            </p>
          </div>
          <Switch
            checked={watchedActive}
            onCheckedChange={(val) => setValue("isActive", val)}
            label="Kích hoạt dịch vụ"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isSaving}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving
              ? "Đang lưu..."
              : editingService
                ? "Cập nhật dịch vụ"
                : "Tạo dịch vụ mới"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
