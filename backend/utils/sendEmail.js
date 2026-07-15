const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function sendVerificationEmail(toEmail, name, code) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: toEmail,
    subject: "Verify your CodeSync account",
    html: `
      <div style="font-family: Arial, sans-serif; background:#0a192f; padding:32px; color:#e6f1ff;">
        <h2 style="color:#64ffda;">Welcome to CodeSync, ${name}!</h2>
        <p>Use the verification code below to activate your account:</p>
        <div style="font-size:28px; letter-spacing:6px; font-weight:bold; background:#112240; padding:16px 24px; border-radius:8px; display:inline-block; margin:16px 0;">
          ${code}
        </div>
        <p>This code expires in 10 minutes. If you didn't create a CodeSync account, ignore this email.</p>
      </div>
    `,
  });
}

module.exports = { sendVerificationEmail };
