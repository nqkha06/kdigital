import "server-only";

import nodemailer from "nodemailer";

import { logger } from "./logger";

/**
 * Gửi email thông báo cho quản trị viên.
 * Cần cấu hình SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, ADMIN_NOTIFY_EMAIL.
 * Nếu chưa cấu hình: bỏ qua và ghi log cảnh báo — yêu cầu vẫn được lưu vào database.
 */
export async function notifyAdmin({ subject, text }: { subject: string; text: string }) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, ADMIN_NOTIFY_EMAIL } = process.env;

  if (!SMTP_HOST || !ADMIN_NOTIFY_EMAIL || !MAIL_FROM) {
    logger.warn("mail.skipped", { reason: "SMTP chưa được cấu hình", subject });
    return { sent: false as const };
  }

  try {
    const port = Number(SMTP_PORT ?? 587);
    const transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
    });
    await transporter.sendMail({ from: MAIL_FROM, to: ADMIN_NOTIFY_EMAIL, subject, text });
    return { sent: true as const };
  } catch (error) {
    // Không làm hỏng việc gửi form chỉ vì email lỗi.
    logger.error("mail.failed", { subject, error });
    return { sent: false as const };
  }
}
