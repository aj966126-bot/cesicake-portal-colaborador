import "server-only";
import type { getVerifiedIdentity } from "./session";

type Identity = Extract<Awaited<ReturnType<typeof getVerifiedIdentity>>, { status: "authenticated" }>;
type ProfileStatus = "unverified" | "restricted" | "authorization_pending";
const knownRoles = new Set(["admin", "manager", "collaborator", "cashier", "production"]);

/**
 * Evalúa prerrequisitos de identidad/perfil, no otorga permisos.
 * No existe aún una fuente de autorización del portal aprobada y desplegada.
 */
export async function getProfileStatus({ supabase, user }: Identity): Promise<ProfileStatus> {
  if (user.is_anonymous === true) return "restricted";

  try {
    const { data: profile, error } = await supabase
      .schema("public")
      .from("profiles")
      .select("id,role,active,must_change_password,onboarding_required")
      .eq("id", user.id)
      .maybeSingle();

    if (error || !profile || profile.id !== user.id || !knownRoles.has(profile.role)) return "unverified";
    if (typeof profile.active !== "boolean" ||
        typeof profile.must_change_password !== "boolean" ||
        typeof profile.onboarding_required !== "boolean") return "unverified";
    if (!profile.active || profile.must_change_password || profile.onboarding_required) return "restricted";

    return "authorization_pending";
  } catch {
    return "unverified";
  }
}
