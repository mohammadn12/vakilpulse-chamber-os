"use client";

import { useState } from "react";
import { downloadAsWordDoc } from "./docExport";

export default function ScannerConverterTab({ apiUrl, token }) {
  // 1. Camera / Multi-JPG -> PDF
  const [scanImages, setScanImages] = useState([]);
  const [bwFilter, setBwFilter] = useState(true);
  const [pdfBusy, setPdfBusy] = useState(false);

  // 2. Image / Camera -> Editable Text & Word (.DOC) via OCR
  const [ocrLang, setOcrLang] = useState("eng");
  const [ocrStatus, setOcrStatus] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [ocrBusy, setOcrBusy] = useState(false);

  // 3. PDF -> Word (.DOC)
  const [pdfWordText, setPdfWordText] = useState("");
  const [pdfWordName, setPdfWordName] = useState("");
  const [pdfWordBusy, setPdfWordBusy] = useState(false);

  // 4. PDF -> JPG Images
  const [jpgPages, setJpgPages] = useState([]);
  const [pdfJpgBusy, setPdfJpgBusy] = useState(false);
  const [pdfJpgError, setPdfJpgError] = useState("");

  function handleAddScanImages(e) {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setScanImages((prev) => [
            ...prev,
            { id: `${Date.now()}-${Math.random()}`, name: file.name, dataUrl: reader.result },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  async function processImageDataUrl(dataUrl, applyBw) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxW = 1400;
        const scale = img.width > maxW ? maxW / img.width : 1;
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        if (applyBw) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const enhanced = gray > 155 ? 255 : gray < 90 ? 0 : Math.min(255, gray * 1.15);
            d[i] = d[i + 1] = d[i + 2] = enhanced;
          }
          ctx.putImageData(imgData, 0, 0);
        }
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.88),
          width: canvas.width,
          height: canvas.height,
        });
      };
      img.src = dataUrl;
    });
  }

  async function handleExportImagesToPdf() {
    if (scanImages.length === 0) return;
    setPdfBusy(true);
    try {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 10;

      for (let i = 0; i < scanImages.length; i++) {
        if (i > 0) doc.addPage();
        const processed = await processImageDataUrl(scanImages[i].dataUrl, bwFilter);
        const maxW = pageW - margin * 2;
        const maxH = pageH - margin * 2;
        const ratio = Math.min(maxW / processed.width, maxH / processed.height);
        const drawW = processed.width * ratio;
        const drawH = processed.height * ratio;
        const x = (pageW - drawW) / 2;
        const y = (pageH - drawH) / 2;
        doc.addImage(processed.dataUrl, "JPEG", x, y, drawW, drawH);
      }

      doc.save(`VakilPulse_Scanned_Doc_${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      setPdfBusy(false);
    }
  }

  async function handleRunOcr(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrBusy(true);
    setOcrStatus("Loading OCR engine in browser...");
    setOcrText("");
    try {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(file, ocrLang, {
        logger: (m) => {
          if (m.status) {
            const pct = m.progress ? ` (${Math.round(m.progress * 100)}%)` : "";
            setOcrStatus(`${m.status}${pct}`);
          }
        },
      });
      setOcrText(result.data?.text || "");
      setOcrStatus("OCR extraction complete!");
    } catch (err) {
      setOcrStatus(`OCR failed: ${err.message}`);
    } finally {
      setOcrBusy(false);
    }
  }

  async function handlePdfToWord(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfWordBusy(true);
    setPdfWordName(file.name);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${apiUrl}/api/convert/pdf-to-text`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      if (res.ok) {
        const data = await res.json();
        setPdfWordText(data.text || "");
      }
    } finally {
      setPdfWordBusy(false);
    }
  }

  async function handlePdfToJpg(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfJpgBusy(true);
    setPdfJpgError("");
    setJpgPages([]);
    try {
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
      const arrayBuf = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
      const rendered = [];
      const limit = Math.min(pdf.numPages, 10);
      for (let p = 1; p <= limit; p++) {
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        rendered.push({
          pageNum: p,
          dataUrl: canvas.toDataURL("image/jpeg", 0.9),
        });
      }
      setJpgPages(rendered);
    } catch (err) {
      setPdfJpgError(`Could not render PDF pages: ${err.message}`);
    } finally {
      setPdfJpgBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* TOOL 1: Mobile Camera / JPG -> Clean PDF Scanner */}
      <div className="chamber-card space-y-4 rounded-2xl p-6">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Mobile Camera &amp; Multi-Page Scanner
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            Camera / JPG → Court-Ready PDF
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Click photos of FIRs, Court Orders, or Vakalatnamas from your phone camera or select multiple JPG/PNGs to merge into 1 clean PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label
            className="chamber-gold-btn cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            📷 Open Camera / Add Photos
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              onChange={handleAddScanImages}
              className="hidden"
            />
          </label>

          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={bwFilter}
              onChange={(e) => setBwFilter(e.target.checked)}
            />
            <span>B&amp;W Crisp Document Scan Filter</span>
          </label>
        </div>

        {scanImages.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {scanImages.map((img, idx) => (
                <div
                  key={img.id}
                  className="relative overflow-hidden rounded-xl border"
                  style={{ borderColor: "var(--saas-border)" }}
                >
                  <img
                    src={img.dataUrl}
                    alt={`Page ${idx + 1}`}
                    className={`h-24 w-full object-cover ${bwFilter ? "grayscale contrast-125" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setScanImages((p) => p.filter((x) => x.id !== img.id))
                    }
                    className="absolute right-1 top-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] text-rose-300"
                  >
                    ✕
                  </button>
                  <span className="absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px]">
                    Pg {idx + 1}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              disabled={pdfBusy}
              onClick={handleExportImagesToPdf}
              className="chamber-gold-btn w-full rounded-xl py-2.5 text-xs font-bold"
            >
              {pdfBusy
                ? "Building PDF..."
                : `Download Merged PDF (${scanImages.length} Pages)`}
            </button>
          </div>
        )}
      </div>

      {/* TOOL 2: Camera / Scanned Image -> Editable Text & MS Word (.DOC) via OCR */}
      <div className="chamber-card space-y-4 rounded-2xl p-6">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Free Browser OCR (English · Hindi · Marathi)
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            Scanned Photo / JPG → Editable MS Word (.DOC)
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Snap a photo of any printed notice or order to extract editable text directly in your browser (100% private).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={ocrLang}
            onChange={(e) => setOcrLang(e.target.value)}
            className="rounded-xl px-3 py-2 text-xs"
            style={{
              backgroundColor: "var(--saas-surface-alt)",
              border: "1px solid var(--saas-border)",
            }}
          >
            <option value="eng">OCR Language: English</option>
            <option value="hin">OCR Language: Hindi (हिन्दी)</option>
            <option value="mar">OCR Language: Marathi (मराठी)</option>
          </select>

          <label className="chamber-gold-btn cursor-pointer rounded-xl px-4 py-2 text-xs font-bold">
            📷 Scan Photo to Text/Word
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleRunOcr}
              className="hidden"
            />
          </label>
        </div>

        {ocrStatus && (
          <p className="font-mono text-[11px]" style={{ color: "var(--saas-accent)" }}>
            {ocrStatus}
          </p>
        )}

        {ocrText && (
          <div className="space-y-2">
            <textarea
              rows={6}
              value={ocrText}
              onChange={(e) => setOcrText(e.target.value)}
              className="w-full rounded-xl p-3 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <button
              type="button"
              onClick={() =>
                downloadAsWordDoc("VakilPulse_OCR_Scan", "OCR Document", ocrText)
              }
              className="chamber-gold-btn rounded-lg px-4 py-2 text-xs font-bold"
            >
              Download as MS Word (.doc)
            </button>
          </div>
        )}
      </div>

      {/* TOOL 3: PDF -> MS Word (.DOC) */}
      <div className="chamber-card space-y-4 rounded-2xl p-6">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Instant Document Converter
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            PDF → Editable MS Word (.DOC)
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Convert any court order, judgment, or contract PDF into an editable Word document.
          </p>
        </div>

        <input
          type="file"
          accept=".pdf"
          onChange={handlePdfToWord}
          className="text-xs"
        />

        {pdfWordBusy && (
          <p className="text-xs" style={{ color: "var(--saas-accent)" }}>
            Extracting PDF text...
          </p>
        )}

        {pdfWordText && (
          <div className="space-y-2">
            <textarea
              rows={6}
              value={pdfWordText}
              onChange={(e) => setPdfWordText(e.target.value)}
              className="w-full rounded-xl p-3 text-xs"
              style={{
                backgroundColor: "var(--saas-surface-alt)",
                border: "1px solid var(--saas-border)",
              }}
            />
            <button
              type="button"
              onClick={() =>
                downloadAsWordDoc(
                  pdfWordName.replace(/\.pdf$/i, "") || "Converted_PDF",
                  "Converted PDF",
                  pdfWordText
                )
              }
              className="chamber-gold-btn rounded-lg px-4 py-2 text-xs font-bold"
            >
              Download MS Word (.doc)
            </button>
          </div>
        )}
      </div>

      {/* TOOL 4: PDF -> JPG Page Images */}
      <div className="chamber-card space-y-4 rounded-2xl p-6">
        <div>
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: "var(--saas-accent)" }}
          >
            Browser Page Exporter
          </span>
          <h2 className="saas-heading mt-1 text-xl font-bold">
            PDF → High-Quality JPG Pages
          </h2>
          <p className="mt-1 text-xs" style={{ color: "var(--saas-muted)" }}>
            Convert PDF pages into crisp `.JPG` images (up to 10 pages at once) to share easily on WhatsApp with clients or clerks.
          </p>
        </div>

        <input
          type="file"
          accept=".pdf"
          onChange={handlePdfToJpg}
          className="text-xs"
        />

        {pdfJpgBusy && (
          <p className="text-xs" style={{ color: "var(--saas-accent)" }}>
            Rendering PDF pages to JPG...
          </p>
        )}
        {pdfJpgError && <p className="text-xs text-rose-400">{pdfJpgError}</p>}

        {jpgPages.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {jpgPages.map((pg) => (
              <div
                key={pg.pageNum}
                className="rounded-xl p-2 text-center"
                style={{
                  backgroundColor: "var(--saas-surface-alt)",
                  border: "1px solid var(--saas-border)",
                }}
              >
                <img
                  src={pg.dataUrl}
                  alt={`PDF Page ${pg.pageNum}`}
                  className="mb-2 h-28 w-full rounded object-cover"
                />
                <a
                  href={pg.dataUrl}
                  download={`Page_${pg.pageNum}.jpg`}
                  className="inline-block rounded px-2.5 py-1 text-[11px] font-bold text-slate-950"
                  style={{ backgroundColor: "var(--saas-accent)" }}
                >
                  Download Pg {pg.pageNum} .JPG
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
