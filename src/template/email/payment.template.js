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

const formatAmount = value =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(
    Number(value) || 0,
  );

const Payment_Confirmation_Template = async ({
  studentName,
  studentId,
  paymentId,
  totalAmountDue,
  amountPaid,
  email,
}) => {
  const safeName = escapeHtml(studentName);
  const safeStudentId = escapeHtml(studentId);
  const safePaymentId = escapeHtml(paymentId);
  const amountDue = formatAmount(totalAmountDue);
  const paid = formatAmount(amountPaid);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Payment receipt | Eduvanta</title></head><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#172033"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f1f5f9"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden"><tr><td style="padding:28px 32px;background:#10243f;color:#fff"><div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#9de8ee;font-weight:bold">Eduvanta</div><h1 style="font-size:24px;margin:12px 0 0">Payment received</h1></td></tr><tr><td style="padding:32px"><p style="font-size:16px;line-height:1.6;margin:0 0 12px">Hello ${safeName},</p><p style="font-size:14px;line-height:1.7;color:#526174;margin:0 0 24px">We have recorded your payment. Keep this message for your records.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px"><tr><td style="padding:13px 16px;color:#64748b;border-bottom:1px solid #e2e8f0">Payment reference</td><td style="padding:13px 16px;text-align:right;font-weight:bold;border-bottom:1px solid #e2e8f0">${safePaymentId}</td></tr><tr><td style="padding:13px 16px;color:#64748b;border-bottom:1px solid #e2e8f0">Student ID</td><td style="padding:13px 16px;text-align:right;font-weight:bold;border-bottom:1px solid #e2e8f0">${safeStudentId}</td></tr><tr><td style="padding:13px 16px;color:#64748b;border-bottom:1px solid #e2e8f0">Amount paid</td><td style="padding:13px 16px;text-align:right;font-weight:bold;color:#087e68;border-bottom:1px solid #e2e8f0">${paid}</td></tr><tr><td style="padding:13px 16px;color:#64748b">Total amount due</td><td style="padding:13px 16px;text-align:right;font-weight:bold">${amountDue}</td></tr></table><p style="font-size:13px;line-height:1.7;color:#64748b;margin:24px 0 0">For help with this transaction, contact the Eduvanta admissions office and include your payment reference.</p></td></tr><tr><td style="padding:20px 32px;background:#f8fafc;color:#7b8798;font-size:12px">© ${new Date().getFullYear()} Eduvanta · This is an automated receipt.</td></tr></table></td></tr></table></body></html>`;

  return createTransport().sendMail({
    from: `"Eduvanta" <${envConstant.GMAIL_User}>`,
    to: email,
    subject: 'Payment receipt | Eduvanta',
    text: `Hello ${studentName}, we recorded payment ${paymentId} for ${formatAmount(amountPaid)}. Student ID: ${studentId}. Total amount due: ${formatAmount(totalAmountDue)}.`,
    html,
  });
};

export default Payment_Confirmation_Template;
