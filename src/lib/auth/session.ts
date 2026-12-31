import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function getVerifiedIdentity() {
  if (!getSupabaseConfig()) return { status: "unconfigured" } as const;

  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user?.id) return { status: "signed_out" } as const;
    return { status: "authenticated", user, supabase } as const;
  } catch {
    return { status: "signed_out" } as const;
  }
}

// Segunda barrera independiente del middleware. El perfil de Gestión
// y sus roles no son una concesión de acceso al Portal del Colaborador.
export async function requirePrivateAccess(): Promise<never> {
  const identity = await getVerifiedIdentity();
  if (identity.status !== "authenticated") redirect("/login");

  redirect("/acceso");
}
