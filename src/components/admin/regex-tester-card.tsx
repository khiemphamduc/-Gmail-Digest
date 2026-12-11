"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  FlaskConical,
  Sparkles,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Input, Label, Textarea } from "~/components/ui/input";
import { evaluateRegexSample } from "~/lib/validators";
import { type ServiceConfig } from "~/types/otp";

export interface RegexTesterCardProps {
  services: ServiceConfig[];
  pattern: string;
  sampleBody: string;
  onPatternChange: (val: string) => void;
  onSampleBodyChange: (val: string) => void;
}

export function RegexTesterCard({
  services,
  pattern,
  sampleBody,
  onPatternChange,
  onSampleBodyChange,
}: RegexTesterCardProps) {
  const outcome = React.useMemo(
    () => evaluateRegexSample(pattern, sampleBody),
    [pattern, sampleBody]
  );

  const loadFromService = (srv: ServiceConfig) => {
    onPatternChange(srv.extractRegex);
    onSampleBodyChange(
      srv.sampleEmailBody ??
        `Nội dung mẫu từ ${srv.senderFilter}: Mã xác thực của bạn là 829104.`
    );
  };

  return (
    <Card className="border-blue-200/80 shadow-sm">
      <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-blue-50/70 to-white pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Khung Test Regex trực tiếp (Live Playground)
              </h2>
              <p className="text-xs text-slate-500">
                Dán nội dung email mẫu và biểu thức Regex để kiểm tra kết quả
                bóc tách mã OTP / Link ngay trên trình duyệt.
              </p>
            </div>
          </div>

          {services.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-slate-400">Mẫu nhanh:</span>
              {services.slice(0, 4).map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => loadFromService(srv)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50"
                >
                  <Sparkles className="h-3 w-3 text-blue-600" />
                  {srv.name.split(" ")[0]}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-5 pt-5 lg:grid-cols-12">
        {/* Inputs */}
        <div className="space-y-4 lg:col-span-7">
          <div className="space-y-1.5">
            <Label htmlFor="playground-regex">
              Biểu thức chính quy (Extract Regex)
            </Label>
            <Input
              id="playground-regex"
              value={pattern}
              onChange={(e) => onPatternChange(e.target.value)}
              placeholder="Ví dụ: \b(\d{6})\b hoặc https://[^\s]+"
              className="font-mono text-xs sm:text-sm"
            />
            <p className="text-[11px] text-slate-400">
              Mẹo: Nếu có nhóm ngoặc tròn{" "}
              <code className="rounded bg-slate-100 px-1 font-mono">
                (\d&#123;6&#125;)
              </code>
              , hệ thống sẽ ưu tiên lấy giá trị bên trong Capture Group #1.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="playground-sample">
              Nội dung Email mẫu (Raw Text / Body)
            </Label>
            <Textarea
              id="playground-sample"
              rows={4}
              value={sampleBody}
              onChange={(e) => onSampleBodyChange(e.target.value)}
              placeholder="Dán đoạn nội dung email thực tế cần bóc tách vào đây..."
              className="font-mono text-xs leading-relaxed"
            />
          </div>
        </div>

        {/* Live Output Panel */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Kết quả bóc tách thử
              </span>
              {!outcome.isValidRegex ? (
                <Badge tone="danger">Lỗi cú pháp Regex</Badge>
              ) : outcome.matched ? (
                <Badge tone="success">Khớp thành công</Badge>
              ) : (
                <Badge tone="warning">Không khớp</Badge>
              )}
            </div>

            {!outcome.isValidRegex ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Biểu thức Regex không hợp lệ</p>
                  <p className="mt-0.5 font-mono">{outcome.errorMessage}</p>
                </div>
              </div>
            ) : outcome.matched && outcome.extractedValue ? (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
                  <p className="text-[11px] font-medium uppercase text-slate-400">
                    Giá trị trích xuất gửi cho khách:
                  </p>
                  <p className="mt-1 break-all font-mono text-lg font-bold text-emerald-700">
                    {outcome.extractedValue}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  <p>
                    <span className="text-slate-400">Full Match:</span>{" "}
                    <code className="break-all rounded bg-white px-1.5 py-0.5 font-mono text-slate-800">
                      {outcome.fullMatch}
                    </code>
                  </p>
                  {outcome.groups.length > 0 ? (
                    <p>
                      <span className="text-slate-400">Capture Group #1:</span>{" "}
                      <code className="break-all rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-emerald-800">
                        {outcome.groups[0]}
                      </code>
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-800">
                <p className="font-semibold">
                  Chưa tìm thấy chuỗi khớp trong nội dung mẫu
                </p>
                <p className="mt-1 text-amber-700">
                  Hãy kiểm tra lại biểu thức Regex hoặc nội dung email mẫu bên
                  trái.
                </p>
              </div>
            )}
          </div>

          {outcome.isValidRegex && outcome.extractedValue ? (
            <div className="mt-4 flex items-center justify-between border-t border-slate-200/80 pt-3">
              <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Regex hoạt động chính xác
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(pattern);
                  toast.success("Đã sao chép biểu thức Regex!");
                }}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Regex
              </Button>
            </div>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
