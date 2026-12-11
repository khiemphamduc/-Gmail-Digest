"use client";

import {
  Clock,
  FlaskConical,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { RegexTesterCard } from "~/components/admin/regex-tester-card";
import { ServiceFormModal } from "~/components/admin/service-form-modal";
import { ServiceIcon } from "~/components/service-icon";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Switch } from "~/components/ui/switch";
import { useServices } from "~/hooks/useServices";
import { type ServiceConfig } from "~/types/otp";

export default function AdminServicesPage() {
  const {
    services,
    isLoading,
    upsertService,
    isSaving,
    toggleService,
    deleteService,
  } = useServices();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingService, setEditingService] =
    React.useState<ServiceConfig | null>(null);

  const [testerPattern, setTesterPattern] =
    React.useState<string>("\\b(\\d{6})\\b");
  const [testerSample, setTesterSample] = React.useState<string>(
    "Your ChatGPT code is 849201. Enter this code within 10 minutes to verify your sign-in to OpenAI."
  );

  const testerSectionRef = React.useRef<HTMLDivElement>(null);

  const handleCreateNew = () => {
    setEditingService(null);
    setModalOpen(true);
  };

  const handleEdit = (srv: ServiceConfig) => {
    setEditingService(srv);
    setModalOpen(true);
  };

  const handleTestInPlayground = (srv: ServiceConfig) => {
    setTesterPattern(srv.extractRegex);
    setTesterSample(
      srv.sampleEmailBody ??
        `Email từ ${srv.senderFilter}: Mã xác thực của bạn là 592817.`
    );
    testerSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý Dịch vụ & Bộ lọc Regex
          </h1>
          <p className="text-sm text-slate-500">
            Cấu hình Sender Filter, Subject Filter và biểu thức chính quy bóc
            tách mã OTP / Link xác nhận cho từng dịch vụ.
          </p>
        </div>

        <Button onClick={handleCreateNew} className="shrink-0 shadow-sm">
          <Plus className="h-4 w-4" />
          Thêm dịch vụ mới
        </Button>
      </div>

      {/* Live Regex Tester Studio */}
      <div ref={testerSectionRef}>
        <RegexTesterCard
          services={services}
          pattern={testerPattern}
          sampleBody={testerSample}
          onPatternChange={setTesterPattern}
          onSampleBodyChange={setTesterSample}
        />
      </div>

      {/* Services List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Danh sách dịch vụ cấu hình ({services.length})
          </h2>
          <span className="text-xs text-slate-500">
            Đang bật {services.filter((s) => s.isActive).length}/
            {services.length} dịch vụ
          </span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {services.map((srv) => (
              <Card
                key={srv.id}
                className={
                  srv.isActive
                    ? "border-slate-200"
                    : "border-slate-200/70 bg-slate-50/50 opacity-80"
                }
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ServiceIcon
                        icon={srv.icon}
                        brandColor={srv.brandColor}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-slate-900">
                            {srv.name}
                          </h3>
                          <Badge
                            tone={
                              srv.extractType === "LINK" ? "info" : "success"
                            }
                          >
                            {srv.extractType}
                          </Badge>
                        </div>
                        <p className="font-mono text-xs text-slate-400">
                          slug: {srv.slug}
                        </p>
                      </div>
                    </div>

                    <Switch
                      checked={srv.isActive}
                      onCheckedChange={(next) =>
                        toggleService({ id: srv.id, isActive: next })
                      }
                      label={`Bật/tắt dịch vụ ${srv.name}`}
                    />
                  </div>

                  <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                      <span className="text-slate-400">Sender Filter:</span>
                      <span className="truncate font-mono font-medium text-slate-700">
                        {srv.senderFilter}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                      <span className="text-slate-400">Subject Filter:</span>
                      <span className="truncate font-medium text-slate-700">
                        {srv.subjectFilter}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-slate-400">Extract Regex:</span>
                      <code className="mt-0.5 block truncate rounded bg-white px-2 py-1 font-mono text-[11px] text-blue-700">
                        {srv.extractRegex}
                      </code>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      Hiệu lực {srv.ttlMinutes} phút
                    </span>

                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleTestInPlayground(srv)}
                      >
                        <FlaskConical className="h-3.5 w-3.5 text-blue-600" />
                        Thử Regex
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(srv)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Sửa
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Xóa ${srv.name}`}
                        onClick={() => void deleteService({ id: srv.id })}
                        className="text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      <ServiceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingService={editingService}
        onSave={upsertService}
        isSaving={isSaving}
      />
    </div>
  );
}
