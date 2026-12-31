// Auth se consume exclusivamente en servidor en esta etapa.
// Si se introduce un cliente de Auth en el navegador, revisar este contrato.
export const portalCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/"
};
