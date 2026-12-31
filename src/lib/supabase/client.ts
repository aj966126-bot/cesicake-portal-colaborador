import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

// Reservado para una futura integración de cliente; Auth actual es server-only.
export function createClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Configuración de autenticación no disponible.");

  return createBrowserClient(config.url, config.key);
}
