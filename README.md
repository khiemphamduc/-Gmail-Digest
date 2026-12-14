# Gmail OTP Hub (Frontend-First — T3 Stack)

Hệ thống tra cứu mã OTP & liên kết xác nhận tự động cho khách hàng (**Mobile-First**, tối ưu 1–2 chạm trên trình duyệt Zalo/Telegram) kết hợp bảng điều khiển quản trị tập trung **100 hộp thư Gmail** và bộ lọc trích xuất **Regex**.

---

## 1. Công nghệ sử dụng (Tech Stack)

- **Core:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling & UI:** Tailwind CSS + Custom Accessible UI Components + Lucide Icons
- **State & API Layer:** tRPC v11 + TanStack Query v5 (auto-polling 5 giây) + SuperJSON
- **Form & Validation:** React Hook Form + Zod (validate định dạng email, slug & cú pháp RegExp)
- **Authentication:** Auth.js v5 (`next-auth`) bảo vệ toàn bộ phân vùng `/admin`
- **Feedback:** Sonner Toast

---

## 2. Hướng dẫn khởi chạy Local

> **Lưu ý môi trường Node.js:** Sử dụng Node.js LTS (`>= 20.x`, ví dụ `v24.20.0` qua `nvm`).

```bash
# 1. Di chuyển vào thư mục repo (lưu ý có ./ ở trước vì tên thư mục bắt đầu bằng dấu -)
cd ./-Gmail-Digest

# 2. Tạo file biến môi trường (nếu chưa có .env)
cp .env.example .env

# 3. Cài đặt thư viện
npm install

# 4. Chạy môi trường phát triển (http://localhost:3000)
npm run dev
```

Các lệnh kiểm tra chất lượng mã nguồn:

```bash
npm run typecheck   # Kiểm tra kiểu dữ liệu TypeScript
npm run build       # Build bản Production kiểm tra SSR/CSR
```

---

## 3. Danh sách màn hình & Tài khoản Demo

### A. Trang Tra cứu Khách hàng (`/`)
- Nhập Email (tự động trim khoảng trắng, nút xóa nhanh `X`) + chọn Dịch vụ (tìm nhanh hoặc chạm chip dịch vụ).
- Tích hợp thanh **Chạm thử nhanh 4 kịch bản UX**:
  1. `chatgpt.plus01@gmail.com` (**ChatGPT Plus**): Hiển thị mã OTP 6 số cỡ lớn (`34px–40px`, font mono), chạm copy 1 lần, thanh đếm ngược TTL trực tiếp.
  2. `netflix.vip01@gmail.com` (**Netflix**): Hiển thị nút lớn **Mở liên kết xác nhận** + **Copy link**.
  3. `waiting.demo@gmail.com` (**Canva Pro**): Trạng thái **Đang chờ thư về** với công tắc tự động quét mỗi 5 giây (tự động nhận được mã ở lần quét thứ 3).
  4. `expired.demo@gmail.com` (**Adobe**): Trạng thái **Mã đã hết hạn / Chưa tìm thấy thư mới**.

### B. Khu vực Quản trị (`/login` & `/admin/*`)
- **Tài khoản đăng nhập Demo:**
  - **Email:** `admin@otphub.local`
  - **Mật khẩu:** `admin123`
- **Các phân trang:**
  - `/admin`: 4 thẻ KPI (`100/100` Gmail, `ACTIVE`, `TOKEN_EXPIRED`, Lượt lấy mã hôm nay) + bảng cảnh báo kết nối lại OAuth2 nhanh.
  - `/admin/accounts`: Quản lý danh sách 100 hộp thư Gmail, tìm kiếm theo email, lọc theo 4 tab trạng thái, phân trang `20` hoặc `50` mail/trang, mô phỏng kết nối OAuth2 mới (`gmail.readonly`), làm mới token & xóa hộp thư.
  - `/admin/services`: Quản lý danh sách dịch vụ, công tắc bật/tắt hiển thị, Modal Thêm/Sửa dịch vụ (`Sender Filter`, `Subject Filter`, `Extract Regex`, `CODE`/`LINK`, `TTL`) và **Khung Test Regex trực tiếp (Live Playground)** ngay trên trình duyệt.

---

## 4. Cấu trúc chuẩn bị nối Backend (Prisma + Gmail API)

Toàn bộ giao diện gọi dữ liệu thông qua 3 custom hooks chuẩn hóa tại `src/hooks/`:
- `src/hooks/useLookupCode.ts`
- `src/hooks/useGmailAccounts.ts`
- `src/hooks/useServices.ts`

Ở giai đoạn Backend tiếp theo, bạn chỉ cần thay phần truy xuất dữ liệu trong `src/server/api/routers/otp.ts` từ `getMockDb()` sang **Prisma Client (PostgreSQL)** và **Google Gmail API** mà không cần chỉnh sửa bất kỳ component giao diện nào.
# Đọc nội dung mail

Truy cập `/admin/messages` từ menu **Đọc nội dung mail** hoặc nút **Đọc mail** ở từng hộp thư, đăng nhập
quản trị, nhập email đã kết nối và chọn dịch vụ/khoảng thời gian.
Màn này hiển thị `subject`, `bodyText` (dự phòng `snippet`), người gửi và thời gian nhận.
Nội dung dạng text được giới hạn 8.000 ký tự/thư từ Backend; mỗi lần tải tối đa
15 thư khi chọn tất cả email hoặc 10 thư khi chọn một dịch vụ.

Để đọc mail thật, cần cấu hình `BACKEND_API_URL`, `ADMIN_DEMO_EMAIL`,
`ADMIN_DEMO_PASSWORD`, `AUTH_SECRET` ở FE và cùng giá trị `INTERNAL_API_KEY`
ở FE/BE, cùng kết nối Google OAuth hợp lệ ở BE. Màn nội dung không dùng dữ liệu demo.
BE từ chối `/api/public/messages` khi thiếu hoặc sai internal key;
FE yêu cầu session quản trị. Luồng lấy mã hiện tại giữ nguyên.
