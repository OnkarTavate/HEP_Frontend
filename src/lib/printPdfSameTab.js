/**
 * Extracts a safe PDF filename base (without .pdf) from response headers or fallback pass identifiers.
 */
export function resolvePassPrintFilename(headers = {}, fallbackPassNo = "pass") {
  let candidate = "";

  const headerFilename = headers?.["x-pass-filename"] || headers?.["X-Pass-Filename"];
  if (headerFilename && typeof headerFilename === "string") {
    candidate = headerFilename.trim();
  }

  if (!candidate) {
    const disposition = headers?.["content-disposition"] || headers?.["Content-Disposition"] || "";
    const match = disposition.match(/filename="?([^";\n]+)"?/i);
    if (match && match[1]) {
      candidate = match[1].trim();
    }
  }

  if (!candidate) {
    candidate = String(fallbackPassNo || "pass").trim();
  }

  const withoutExt = candidate.replace(/\.pdf$/i, "");
  const sanitized = withoutExt.replace(/[^A-Za-z0-9._-]/g, "_") || "pass";
  return sanitized;
}

let isPrintInProgress = false;

export function resetPrintLockForTests() {
  isPrintInProgress = false;
}

/**
 * Loads a PDF Blob into a non-visible offscreen same-origin iframe in the CURRENT tab,
 * temporarily sets document.title to the authoritative pass number so Chrome's native
 * print dialog & "Save as PDF" default to <passNo>.pdf, triggers native print() once
 * loaded, and cleans up the iframe, title, and object URL after printing/cancelling
 * while keeping the existing APACS page and modals completely intact.
 *
 * Never calls window.open(), never navigates, and never renders a custom overlay.
 */
export function printPdfSameTab(pdfData, passFilenameBase = "pass") {
  return new Promise((resolve, reject) => {
    if (isPrintInProgress) {
      resolve({ skipped: true, reason: "PRINT_IN_PROGRESS" });
      return;
    }

    const pdfBlob =
      pdfData instanceof Blob
        ? pdfData
        : new Blob([pdfData], { type: "application/pdf" });

    if (!pdfBlob || pdfBlob.size === 0) {
      reject(new Error("Received empty PDF response."));
      return;
    }

    isPrintInProgress = true;
    const cleanBase =
      String(passFilenameBase || "pass")
        .replace(/\.pdf$/i, "")
        .replace(/[^A-Za-z0-9._-]/g, "_") || "pass";
    const fullFilename = `${cleanBase}.pdf`;

    const pdfUrl = URL.createObjectURL(pdfBlob);
    const originalTitle = document.title;

    // Non-visible offscreen print iframe (avoids display:none Chrome print quirks)
    const iframe = document.createElement("iframe");
    iframe.title = fullFilename;
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "-9999px";
    iframe.style.width = "1px";
    iframe.style.height = "1px";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";

    let printInvoked = false;
    let cleanedUp = false;
    let fallbackTimer = null;

    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      isPrintInProgress = false;
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      window.removeEventListener("afterprint", onAfterPrint);
      document.title = originalTitle;
      try {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      } catch {
        // Ignore DOM removal errors
      }
      try {
        URL.revokeObjectURL(pdfUrl);
      } catch {
        // Ignore URL revocation errors
      }
    };

    const onAfterPrint = () => {
      setTimeout(cleanup, 300);
    };

    iframe.onload = () => {
      if (printInvoked) return;
      printInvoked = true;

      try {
        document.title = cleanBase;
        window.addEventListener("afterprint", onAfterPrint);
        fallbackTimer = setTimeout(cleanup, 60000);

        const targetWindow = iframe.contentWindow;
        if (targetWindow && typeof targetWindow.print === "function") {
          targetWindow.focus();
          targetWindow.print();
          resolve({ printed: true, filename: fullFilename });
        } else {
          cleanup();
          reject(new Error("Browser print context is unavailable."));
        }
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    iframe.onerror = () => {
      cleanup();
      reject(new Error("Failed to load PDF for printing."));
    };

    iframe.src = pdfUrl;
    document.body.appendChild(iframe);
  });
}
