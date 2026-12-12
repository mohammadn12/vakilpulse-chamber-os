"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const saved = localStorage.getItem("vp_theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
    }
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("vp_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Switch between Ivory Courtroom (Light) and Midnight Chamber (Dark)"
      className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition hover:opacity-85 sm:px-3 sm:text-xs"
      style={{
        backgroundColor: "var(--saas-surface-alt)",
        border: "1px solid var(--saas-border)",
        color: "var(--saas-text)",
      }}
    >
      {theme === "dark" ? "☀️ Ivory" : "🌙 Dark"}
    </button>
  );
}
