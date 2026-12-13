// Paleta de color elegida por Thomas. Solo cambia el aspecto; se guarda en este navegador.
export const THEMES = [
  { id: "oro", name: "Oro y turquesa", colors: ["#c9a45c", "#2dd4bf"] },
  { id: "oceano", name: "Azul océano", colors: ["#5aa9ff", "#34d399"] },
  { id: "esmeralda", name: "Esmeralda", colors: ["#34d399", "#facc15"] },
  { id: "coral", name: "Coral atardecer (por defecto)", colors: ["#ff8a65", "#fbbf24"] },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];
const KEY = "fce-theme";

export function getTheme(): ThemeId {
  const v = typeof localStorage !== "undefined" ? localStorage.getItem(KEY) : null;
  return (THEMES.some((t) => t.id === v) ? v : "coral") as ThemeId;
}
export function applyTheme(id: ThemeId = getTheme()) {
  if (id === "oro") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", id);
}
export function setTheme(id: ThemeId) {
  localStorage.setItem(KEY, id);
  applyTheme(id);
}
