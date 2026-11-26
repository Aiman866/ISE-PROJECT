// Mail boundary (ADR-003, ADR-004). The only place that talks to an email library.
// Every mailer has the same shape: sendMail({ to, subject, text }) -> Promise.
const nodemailer = require('nodemailer');

function createSmtpMailer(mailConfig) {
  if (!mailConfig.user || !mailConfig.pass) {
    throw new Error('SMTP_USER and SMTP_PASS must be set to send email (see .env.example)');
  }
  const transport = nodemailer.createTransport({
    host: mailConfig.host,
    port: mailConfig.port,
    secure: mailConfig.port === 465,
    auth: { user: mailConfig.user, pass: mailConfig.pass },
  });
  const from = `"Verified Student Platform" <${mailConfig.user}>`;

  return {
    async sendMail({ to, subject, text }) {
      await transport.sendMail({ from, to, subject, text });
    },
  };
}

// Test double: records messages instead of sending them.
function createMemoryMailer() {
  const sent = [];
  return {
    sent,
    failNext: false,
    async sendMail(message) {
      if (this.failNext) {
        this.failNext = false;
        throw new Error('Simulated mail failure');
      }
      sent.push(message);
    },
    lastTo(address) {
      return [...sent].reverse().find((message) => message.to === address);
    },
    clear() {
      sent.length = 0;
    },
  };
}

module.exports = { createSmtpMailer, createMemoryMailer };
