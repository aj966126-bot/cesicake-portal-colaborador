import { getVerifiedIdentity } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

// Ruta de tránsito sin datos. Location relativo conserva el origen real del
// navegador incluso si Next.js normaliza el nombre del host en el middleware.
async function continueAuth(request: Request) {
  const identity = await getVerifiedIdentity();
  return new Response(null, {
    status: request.method === "GET" || request.method === "HEAD" ? 307 : 303,
    headers: {
      Location: identity.status === "authenticated" ? "/acceso" : "/login",
      "Cache-Control": "private, no-store, max-age=0"
    }
  });
}

export { continueAuth as GET, continueAuth as HEAD, continueAuth as POST };
