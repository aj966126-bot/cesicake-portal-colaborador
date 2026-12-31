import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "./config";
import { portalCookieOptions } from "./cookie-options";

export async function updateSession(request: NextRequest) {
  const config = getSupabaseConfig();
  let response = NextResponse.next({ request });

  if (config) {
    try {
      const supabase = createServerClient(config.url, config.key, {
        cookieOptions: portalCookieOptions,
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
            const previous = response;
            response = NextResponse.next({ request });
            previous.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          }
        }
      });

      // Verifica el token y permite que SSR lo renueve, sin confiar en getSession().
      await supabase.auth.getClaims();
    } catch {
      // Fallos del proveedor nunca habilitan acceso.
    }
  }

  // Solo login, estado y tránsito (sin datos) pueden resolverse.
  // Una reescritura interna permite redirigir con Location relativo desde
  // el servidor, sin cambiar el host del navegador ni perder su cookie.
  const pathname = request.nextUrl.pathname;
  const isAuthRoute = pathname === "/login" || pathname === "/acceso" || pathname === "/auth/continuar";
  if (!isAuthRoute) {
    const transit = NextResponse.rewrite(new URL("/auth/continuar", request.url), {
      request: { headers: request.headers }
    });
    response.cookies.getAll().forEach((cookie) => transit.cookies.set(cookie));
    response = transit;
  }

  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  return response;
}
