/** Logo used on quotation / invoice / tax invoice PDF exports */
export function exportLogoUrl() {
  try {
    return new URL("assets/export-logo.png", window.location.href).href;
  } catch {
    return "assets/export-logo.png";
  }
}

export const EXPORT_LOGO_ALT = "Cup lighton";
