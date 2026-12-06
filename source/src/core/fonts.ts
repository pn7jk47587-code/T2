/** Überschriftenschrift: Unifraktur Cook (lokal eingebunden). */
export function applyFont(skin = "") {
  const r = document.documentElement.style;
  const buch = skin.startsWith("buchmalerei");
  r.setProperty("--font-display", buch ? "'Grenze Gotisch', Georgia, serif" : "'UnifrakturCook', Georgia, serif");
  r.setProperty("--head-weight", buch ? "600" : "700");
}
