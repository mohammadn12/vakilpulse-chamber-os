import "./globals.css";

export const metadata = {
  title: "VakilPulse \u2014 Dynamic Precedent Mapping",
  description: "Generate court\u2011ready writs, notices and strategy briefs in seconds, powered by India\u2011specific statutes and case law.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        {children}
      </body>
    </html>
  );
}
