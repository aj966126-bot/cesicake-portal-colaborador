"use server";

import { redirect } from "next/navigation";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

type ActionState = { error: string };

const loginError = "No se pudo iniciar sesión. Verifica tus datos o inténtalo nuevamente.";

export async function signIn(_state: ActionState, formData: FormData): Promise<ActionState> {
  if (!getSupabaseConfig()) return { error: "El acceso no está configurado. Contacta con Gerencia." };

  const rawEmail = formData.get("email");
  const password = formData.get("password");
  const email = typeof rawEmail === "string" ? rawEmail.trim() : "";
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" || !password || password.length > 1024) {
    return { error: "Introduce un correo electrónico válido y tu contraseña." };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.session || !data.user) return { error: loginError };
  } catch {
    return { error: loginError };
  }

  // Destino fijo para impedir redirecciones abiertas. El estado comprueba
  // nuevamente la identidad y el perfil desde el servidor.
  redirect("/acceso");
}

export async function signOut(_state: ActionState): Promise<ActionState> {
  if (!getSupabaseConfig()) redirect("/login");

  try {
    const supabase = await createClient();
    // No revocar las demás sesiones del sistema compartido.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return { error: "No se pudo confirmar el cierre de sesión. Inténtalo nuevamente." };
  } catch {
    return { error: "No se pudo confirmar el cierre de sesión. Inténtalo nuevamente." };
  }

  redirect("/login");
}
