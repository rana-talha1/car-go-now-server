import assert from "node:assert/strict";
import test from "node:test";
import {
    createPasswordResetToken,
    getSmtpConfig,
    hashPasswordResetToken,
    sendPasswordResetEmail
} from "./passwordReset.js";

test("password reset tokens are random, hashed, and expire after 15 minutes", () => {
    const now = Date.now();
    const first = createPasswordResetToken(now);
    const second = createPasswordResetToken(now);

    assert.notEqual(first.token, second.token);
    assert.equal(first.tokenHash, hashPasswordResetToken(first.token));
    assert.equal(first.expiresAt.getTime(), now + 15 * 60 * 1000);
});

test("SMTP configuration is optional until mail is sent", async () => {
    assert.equal(getSmtpConfig({}), null);
    await assert.rejects(
        sendPasswordResetEmail(
            { to: "user@example.com", resetUrl: "http://localhost/reset-password/token" },
            { env: {} }
        ),
        /SMTP is not configured/
    );
});

test("password reset email can be tested without a live SMTP account", async () => {
    let sentMessage;
    const env = {
        SMTP_HOST: "smtp.example.com",
        SMTP_PORT: "587",
        SMTP_USER: "mailer@example.com",
        SMTP_PASS: "test-password",
        SMTP_FROM: "Car Rental <mailer@example.com>"
    };

    await sendPasswordResetEmail(
        {
            to: "user@example.com",
            resetUrl: "http://localhost:5173/reset-password/test-token"
        },
        {
            env,
            createTransport: (config) => {
                assert.deepEqual(config, {
                    host: "smtp.example.com",
                    port: 587,
                    secure: false,
                    auth: {
                        user: "mailer@example.com",
                        pass: "test-password"
                    }
                });
                return {
                    sendMail: async (message) => {
                        sentMessage = message;
                        return { messageId: "test-message" };
                    }
                };
            }
        }
    );

    assert.equal(sentMessage.to, "user@example.com");
    assert.match(sentMessage.text, /test-token/);
});
