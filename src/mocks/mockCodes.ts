import {
  type GmailAccount,
  type LookupResult,
  type ServiceConfig,
} from "~/types/otp";

export interface DemoPreset {
  label: string;
  description: string;
  email: string;
  serviceSlug: string;
  badge: string;
}

export const DEMO_LOOKUP_PRESETS: DemoPreset[] = [
  {
    label: "Mã OTP 6 số (ChatGPT)",
    description: "Trả về ngay mã 6 số cỡ lớn + đếm ngược TTL",
    email: "chatgpt.plus01@gmail.com",
    serviceSlug: "chatgpt",
    badge: "CODE",
  },
  {
    label: "Magic Link (Netflix)",
    description: "Trả về liên kết xác nhận hộ gia đình Netflix",
    email: "netflix.vip01@gmail.com",
    serviceSlug: "netflix",
    badge: "LINK",
  },
  {
    label: "Đang chờ thư về (Auto 5s)",
    description: "Tự động kiểm tra mỗi 5s, mã sẽ về ở lần quét thứ 2",
    email: "waiting.demo@gmail.com",
    serviceSlug: "canva",
    badge: "WAITING",
  },
  {
    label: "Mã hết hạn / Chưa có thư",
    description: "Hiển thị cảnh báo hết hạn & hướng dẫn kiểm tra lại",
    email: "expired.demo@gmail.com",
    serviceSlug: "adobe",
    badge: "EXPIRED",
  },
];

const CODE_BY_SLUG: Record<string, string> = {
  chatgpt: "849201",
  "netflix-code": "7391",
  canva: "516390",
  adobe: "294018",
  spotify: "604812",
  perplexity: "391044",
};

const LINK_BY_SLUG: Record<string, string> = {
  netflix:
    "https://www.netflix.com/account/travel/verify?nftoken=NF8923KLM9201XyzAbc_2026",
  claude:
    "https://claude.ai/magic-link#eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anth_98123",
};

/**
 * Simulates real-time Gmail OTP lookup across all 4 UX scenarios:
 * 1. FOUND_CODE (6-digit or 4-digit OTP)
 * 2. FOUND_LINK (Verification / Magic Link)
 * 3. WAITING (Auto-polling every 5s -> transitions to FOUND after 2 polls so user can experience live arrival!)
 * 4. NOT_FOUND / EXPIRED (Unknown email in pool or expired mail)
 */
export function resolveMockLookup(params: {
  email: string;
  service: ServiceConfig;
  accounts: GmailAccount[];
  pollAttempt?: number;
}): LookupResult {
  const normalizedEmail = params.email.trim().toLowerCase();
  const { service, accounts, pollAttempt = 1 } = params;
  const now = Date.now();
  const ttlSecondsTotal = service.ttlMinutes * 60;

  // Scenario A: Explicit "expired" or "empty" keyword in email -> EXPIRED / NOT_FOUND
  if (normalizedEmail.startsWith("expired.") || normalizedEmail.includes("hethan")) {
    const receivedAt = new Date(now - (service.ttlMinutes + 8) * 60_000).toISOString();
    const expiresAt = new Date(now - 8 * 60_000).toISOString();
    return {
      status: "EXPIRED",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: service.extractType,
      value: null,
      subject: `[Hết hiệu lực] ${service.subjectFilter.split("|")[0]}`,
      sender: service.senderFilter,
      snippet: "Mã xác thực gần nhất đã quá thời gian hiệu lực cho phép.",
      receivedAt,
      expiresAt,
      ttlSecondsTotal,
      message: `Mã xác nhận gần nhất của ${service.name} đã hết hạn từ 8 phút trước. Vui lòng bấm "Gửi lại mã" trên ứng dụng ${service.name} rồi thử lại.`,
    };
  }

  if (normalizedEmail.startsWith("notfound.") || normalizedEmail.includes("khongco")) {
    return {
      status: "NOT_FOUND",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: service.extractType,
      value: null,
      subject: null,
      sender: null,
      snippet: null,
      receivedAt: null,
      expiresAt: null,
      ttlSecondsTotal,
      message: `Chưa tìm thấy email nào từ ${service.name} gửi tới hộp thư này trong 15 phút qua.`,
    };
  }

  // Check if email exists in managed 100-Gmail pool (unless it uses demo domain @gmail.com with known prefix)
  const matchedAccount = accounts.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail
  );

  if (!matchedAccount) {
    return {
      status: "NOT_FOUND",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: service.extractType,
      value: null,
      subject: null,
      sender: null,
      snippet: null,
      receivedAt: null,
      expiresAt: null,
      ttlSecondsTotal,
      message:
        "Email này chưa được kết nối trong hệ thống 100 hộp thư quản lý hoặc chưa có thư xác nhận mới. Hãy kiểm tra chính tả email hoặc chọn một email mẫu bên dưới.",
    };
  }

  if (matchedAccount.status !== "ACTIVE") {
    return {
      status: "NOT_FOUND",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: service.extractType,
      value: null,
      subject: null,
      sender: null,
      snippet: null,
      receivedAt: null,
      expiresAt: null,
      ttlSecondsTotal,
      message:
        "Hộp thư này đang tạm bảo trì kết nối đồng bộ. Vui lòng báo Quản trị viên hoặc thử lại sau ít phút.",
    };
  }

  // Scenario B: Waiting / Auto-refresh demo (`waiting.demo@gmail.com` arrives on pollAttempt >= 3)
  if (normalizedEmail.startsWith("waiting.") && pollAttempt < 3) {
    return {
      status: "WAITING",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: service.extractType,
      value: null,
      subject: null,
      sender: service.senderFilter,
      snippet: null,
      receivedAt: null,
      expiresAt: null,
      ttlSecondsTotal,
      message: `Đang chờ thư mới từ ${service.name}... Hệ thống tự động quét hộp thư mỗi 5 giây (Lần quét #${pollAttempt}).`,
    };
  }

  // Scenario C: Found LINK or Found CODE
  const elapsedSeconds = normalizedEmail.startsWith("waiting.") ? 4 : 42;
  const receivedAt = new Date(now - elapsedSeconds * 1000).toISOString();
  const expiresAt = new Date(
    now + (ttlSecondsTotal - elapsedSeconds) * 1000
  ).toISOString();

  if (service.extractType === "LINK") {
    const linkValue =
      LINK_BY_SLUG[service.slug] ??
      `https://verify.example.com/${service.slug}?token=OTP_HUB_2026_VERIFY`;

    return {
      status: "FOUND_LINK",
      email: normalizedEmail,
      serviceSlug: service.slug,
      serviceName: service.name,
      extractType: "LINK",
      value: linkValue,
      subject: service.subjectFilter.split("|")[0] ?? `Xác nhận ${service.name}`,
      sender: service.senderFilter,
      snippet: `Nhấn vào liên kết xác thực bên dưới để hoàn tất đăng nhập ${service.name}.`,
      receivedAt,
      expiresAt,
      ttlSecondsTotal,
      message: "Đã tìm thấy liên kết xác nhận mới nhất!",
    };
  }

  // Deterministic code per email + service so repeated checks feel consistent
  const baseCode = CODE_BY_SLUG[service.slug] ?? "492817";
  const emailHash = normalizedEmail
    .split("")
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const codeLength = baseCode.length;
  const computedCode = normalizedEmail.includes("01@")
    ? baseCode
    : String((Number(baseCode) + emailHash * 13) % 10 ** codeLength).padStart(
        codeLength,
        "0"
      );

  return {
    status: "FOUND_CODE",
    email: normalizedEmail,
    serviceSlug: service.slug,
    serviceName: service.name,
    extractType: "CODE",
    value: computedCode,
    subject: `${service.subjectFilter.split("|")[0] ?? "Verification code"} ${computedCode}`,
    sender: service.senderFilter,
    snippet: `Mã xác minh một lần cho tài khoản ${normalizedEmail} trên ${service.name}.`,
    receivedAt,
    expiresAt,
    ttlSecondsTotal,
    message: "Đã trích xuất mã OTP thành công!",
  };
}
