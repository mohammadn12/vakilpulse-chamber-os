import "./globals.css";

export const metadata = {
  title: "VakilPulse Chamber OS — All-India Digital Law Chamber",
  description:
    "Built for Indian Advocates across all 25 High Courts & Supreme Court of India: Court Diary & Roznama, Verified IPC-BNS Reference, Multi-Language Legal Drafter (.DOC), Real PDF Analyzer, and Limitation & Court Fee Calculators.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
