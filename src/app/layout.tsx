import "~/styles/globals.css";

import { type Metadata, type Viewport } from "next";
import { Toaster } from "sonner";
import { TRPCReactProvider } from "~/trpc/react";

export const metadata: Metadata = {
  title: "Gmail OTP Hub — Hệ thống nhận mã xác thực nhanh",
  description:
    "Tra cứu mã OTP & liên kết xác nhận tự động 1 chạm cho khách hàng. Quản trị tập trung 100 hộp thư Gmail.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-slate-50/70 font-sans text-slate-900">
        <TRPCReactProvider>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </TRPCReactProvider>
      </body>
    </html>
  );
}
