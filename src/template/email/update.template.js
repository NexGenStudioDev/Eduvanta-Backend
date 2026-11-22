import { createTransport } from '../../utils/SendMail.js';
import envConstant from '../../constant/env.constant.mjs';

const escapeHtml = value =>
  String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\u0027': '&#39;',
  })[character]);

const Update_Status_template = async ({
  firstName,
  lastName,
  message,
  uniqueId,
  email,
}) => {
  const name = escapeHtml(`${firstName || ''} ${lastName || ''}`.trim() || 'Student');
  const safeMessage = escapeHtml(message || 'Your application status has been updated.');
  const safeId = escapeHtml(uniqueId || '');
  const siteUrl = 'https://ednora-web.vercel.app';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Application update | Eduvanta</title></head><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden"><tr><td style="padding:28px 32px;background:#10243f;color:#fff"><div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#9de8ee;font-weight:bold">Eduvanta</div><h1 style="font-size:24px;margin:12px 0 0">Application status update</h1></td></tr><tr><td style="padding:32px"><p style="font-size:16px;line-height:1.6;margin:0 0 12px">Hello ${name},</p><p style="font-size:14px;line-height:1.7;color:#526174;margin:0 0 20px">${safeMessage}</p><p style="font-size:13px;color:#64748b">Application reference: <strong style="color:#172033">${safeId}</strong></p><a href="${siteUrl}/status" style="display:inline-block;margin-top:12px;padding:12px 18px;background:#0e7490;color:#fff;border-radius:9px;font-size:14px;font-weight:bold;text-decoration:none">View application status</a></td></tr><tr><td style="padding:20px 32px;background:#f8fafc;color:#7b8798;font-size:12px">© ${new Date().getFullYear()} Eduvanta · Automated application update</td></tr></table></td></tr></table></body></html>`;

  return createTransport().sendMail({
    from: `"Eduvanta Admissions" <${envConstant.GMAIL_User}>`,
    to: email,
    subject: 'Application status update | Eduvanta',
    text: `Hello ${firstName || 'Student'}, ${message || 'Your application status has been updated.'} Reference: ${uniqueId || 'not provided'}. View status: ${siteUrl}/status`,
    html,
  });
};

export default Update_Status_template;
