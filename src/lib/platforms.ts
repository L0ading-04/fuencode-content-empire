// Solo tres plataformas por decisión de producto. No añadir otras.
export type PlatformId = "instagram" | "tiktok" | "youtube";

export interface Platform {
  id: PlatformId;
  name: string;
  short: string;
  colorVar: string;
  api: string;
  requirements: string[];
  limits: string;
  caveat: string;
}

export const PLATFORMS: Platform[] = [
  {
    id: "instagram",
    name: "Instagram",
    short: "IG",
    colorVar: "var(--color-ig)",
    api: "Instagram Graph API (Instagram Login)",
    requirements: [
      "Cuenta profesional (Business o Creator)",
      "Permisos instagram_business_basic + instagram_business_content_publish",
      "Vídeo accesible por URL pública al publicar (Reels)",
    ],
    limits: "100 publicaciones por API cada 24 h",
    caveat: "Para tus propias cuentas basta modo desarrollo con testers; App Review solo si se abre a terceros.",
  },
  {
    id: "tiktok",
    name: "TikTok",
    short: "TT",
    colorVar: "var(--color-tt)",
    api: "TikTok Content Posting API",
    requirements: [
      "App registrada en TikTok for Developers",
      "Scope video.publish aprobado (o video.upload para borradores)",
      "UX obligatoria de TikTok antes de publicar",
    ],
    limits: "≈15 publicaciones/día por cuenta; sin auditoría máx. 5 usuarios/24 h",
    caveat: "Sin auditoría todo se publica en privado (SELF_ONLY). Alternativa: enviar como borrador y terminarlo en la app.",
  },
  {
    id: "youtube",
    name: "YouTube",
    short: "YT",
    colorVar: "var(--color-yt)",
    api: "YouTube Data API v3 + YouTube Analytics API",
    requirements: [
      "Proyecto en Google Cloud con OAuth (scope youtube.upload)",
      "Canal verificado para miniaturas personalizadas",
    ],
    limits: "100 subidas/día y 10.000 unidades/día por proyecto",
    caveat: "En modo Testing de OAuth los tokens caducan a los 7 días; hay que verificar la app.",
  },
];

export const platformById = (id: PlatformId) => PLATFORMS.find((p) => p.id === id)!;

const HOSTS: Record<PlatformId, RegExp> = {
  instagram: /^(www\.)?instagram\.com$/,
  tiktok: /^((www|vm|vt)\.)?tiktok\.com$/,
  youtube: /^((www|m)\.)?youtube\.com$|^youtu\.be$/,
};

/** ¿Es un enlace https a un vídeo de esa red? */
export function isPlatformUrl(id: PlatformId, url: string): boolean {
  try { const u = new URL(url); return u.protocol === "https:" && HOSTS[id].test(u.hostname) && u.pathname.length > 1; } catch { return false; }
}
