import crypto from "crypto";
import nodemailer from "nodemailer";

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;

export const hashPasswordResetToken = (token) =>
    crypto.createHash("sha256").update(token).digest("hex");

export const createPasswordResetToken = (now = Date.now()) => {
    const token = crypto.randomBytes(32).toString("hex");
    return {
        token,
        tokenHash: hashPasswordResetToken(token),
        expiresAt: new Date(now + RESET_TOKEN_TTL_MS)
    };
};

export const getSmtpConfig = (env = process.env) => {
    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) return null;

    const port = Number(env.SMTP_PORT || 587);
    return {
        host: env.SMTP_HOST,
        port,
        secure: env.SMTP_SECURE === "true" || port === 465,
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS
        }
    };
};

export const sendPasswordResetEmail = async (
    { to, resetUrl },
    { env = process.env, createTransport = nodemailer.createTransport } = {}
) => {
    const smtpConfig = getSmtpConfig(env);
    if (!smtpConfig) throw new Error("SMTP is not configured");

    const transporter = createTransport(smtpConfig);
    return transporter.sendMail({
        from: env.SMTP_FROM || env.SMTP_USER,
        to,
        subject: "Reset your Car Rental password",
        text: `Reset your password within 15 minutes: ${resetUrl}`,
        html: `<p>Use the link below to reset your password. It expires in 15 minutes.</p><p><a href="${resetUrl}">Reset password</a></p>`
    });
};
