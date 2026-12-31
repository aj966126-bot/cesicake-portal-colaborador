import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseConfig } from "./config";
import { portalCookieOptions } from "./cookie-options";

export async function createClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Configuración de autenticación no disponible.");

  const cookieStore = await cookies();

  return createServerClient(config.url, config.key, {
    cookieOptions: portalCookieOptions,
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Los Server Components no pueden escribir cookies.
          // El middleware mantiene actualizada la sesión.
        }
      }
    }
  });
}
