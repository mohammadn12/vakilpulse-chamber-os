export function buildWhatsAppUrl(caseItem) {
  const digits = (caseItem.client_phone || "").replace(/\D/g, "");
  const phone = digits.length === 10 ? `91${digits}` : digits;
  const msg =
    `Namaste ${caseItem.client_name || "Client"},\n` +
    `Update regarding your matter: *${caseItem.case_title}* (${caseItem.case_number})\n` +
    `Court: ${caseItem.court_name}\n` +
    `Current Stage: ${caseItem.stage}\n` +
    (caseItem.next_hearing_date
      ? `Next Hearing Date: *${caseItem.next_hearing_date}*\n`
      : "") +
    `Please contact our chamber if any documents are required.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export function downloadAsWordDoc(filename, title, bodyText) {
  const escaped = (bodyText || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br/>");
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: "Times New Roman", Georgia, serif; font-size: 12pt; line-height: 1.65; margin: 1in; color: #000; }
</style>
</head>
<body>${escaped}</body>
</html>`;
  const blob = new Blob([html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename.replace(/[^a-zA-Z0-9_-]+/g, "_")}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
