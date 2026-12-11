import { z } from "zod";

export const lookupFormSchema = z.object({
  email: z
    .string()
    .transform((val) => val.trim().toLowerCase())
    .pipe(
      z
        .string()
        .min(1, "Vui lòng nhập địa chỉ Email cần nhận mã")
        .email("Định dạng Email không hợp lệ (ví dụ: tenban@gmail.com)")
    ),
  serviceSlug: z.string().min(1, "Vui lòng chọn dịch vụ cần lấy mã"),
});

export type LookupFormValues = z.infer<typeof lookupFormSchema>;

export const serviceFormSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, "Tên dịch vụ phải có ít nhất 2 ký tự")
    .max(60, "Tên dịch vụ tối đa 60 ký tự"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug tối thiểu 2 ký tự")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug chỉ gồm chữ thường, chữ số và dấu gạch ngang (-)"
    ),
  icon: z.string().default("Sparkles"),
  brandColor: z.string().default("blue"),
  senderFilter: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập địa chỉ hoặc tên miền người gửi (Sender Filter)"),
  subjectFilter: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập từ khóa tiêu đề thư (Subject Filter)"),
  extractRegex: z
    .string()
    .min(1, "Biểu thức Regex không được để trống")
    .refine((pattern) => {
      try {
        new RegExp(pattern);
        return true;
      } catch {
        return false;
      }
    }, "Biểu thức Regex không hợp lệ (lỗi cú pháp RegExp)"),
  extractType: z.enum(["CODE", "LINK"]),
  ttlMinutes: z.coerce
    .number()
    .int("Thời gian hiệu lực phải là số nguyên")
    .min(1, "Tối thiểu 1 phút")
    .max(120, "Tối đa 120 phút"),
  isActive: z.boolean().default(true),
  sampleEmailBody: z.string().optional(),
});

export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

export const connectGmailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Định dạng Gmail không hợp lệ"),
  displayName: z
    .string()
    .trim()
    .min(2, "Tên gợi nhớ tối thiểu 2 ký tự")
    .max(50, "Tên gợi nhớ tối đa 50 ký tự"),
});

export type ConnectGmailValues = z.infer<typeof connectGmailSchema>;

export const loginFormSchema = z.object({
  email: z.string().trim().email("Email quản trị không hợp lệ"),
  password: z.string().min(4, "Mật khẩu tối thiểu 4 ký tự"),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export interface RegexPreviewOutcome {
  isValidRegex: boolean;
  errorMessage: string | null;
  matched: boolean;
  extractedValue: string | null;
  fullMatch: string | null;
  groups: string[];
}

export function evaluateRegexSample(
  pattern: string,
  sampleText: string
): RegexPreviewOutcome {
  if (!pattern.trim()) {
    return {
      isValidRegex: false,
      errorMessage: "Chưa nhập biểu thức Regex",
      matched: false,
      extractedValue: null,
      fullMatch: null,
      groups: [],
    };
  }

  try {
    const regex = new RegExp(pattern, "i");
    const match = regex.exec(sampleText);

    if (!match) {
      return {
        isValidRegex: true,
        errorMessage: null,
        matched: false,
        extractedValue: null,
        fullMatch: null,
        groups: [],
      };
    }

    const captureGroups = match.slice(1).filter((g): g is string => Boolean(g));
    const extracted = captureGroups[0] ?? match[0];

    return {
      isValidRegex: true,
      errorMessage: null,
      matched: true,
      extractedValue: extracted,
      fullMatch: match[0],
      groups: captureGroups,
    };
  } catch (err) {
    return {
      isValidRegex: false,
      errorMessage:
        err instanceof Error ? err.message : "Lỗi cú pháp biểu thức Regex",
      matched: false,
      extractedValue: null,
      fullMatch: null,
      groups: [],
    };
  }
}
