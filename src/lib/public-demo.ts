const hasTurso = Boolean(process.env.TURSO_DATABASE_URL && process.env.TURSO_AUTH_TOKEN);
export const publicDemo =
  process.env.LIGIUM_PUBLIC_DEMO === "true" ||
  (process.env.VERCEL === "1" && (process.env.VERCEL_ENV === "preview" || !hasTurso));
export const useTurso = hasTurso && !publicDemo;
export const publicDemoMessage = "Herkese açık demoda hesaplar ve yönetim paneli kapalıdır.";
