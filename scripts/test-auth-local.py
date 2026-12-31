"""Smoke de integración SSR, exclusivamente loopback y fixtures sintéticos.
Requiere Python, Playwright y Chromium instalados fuera del proyecto.
Ejecutar desde la raíz: CHROMIUM_EXECUTABLE=/ruta/chromium python scripts/test-auth-local.py
Compila dos veces (sin config y con un doble HTTP de Auth/PostgREST); no usa Supabase real.
"""
import base64
import hashlib
import hmac
import json
import os
import subprocess
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
APP = "http://127.0.0.1:39130"
MOCK = "http://127.0.0.1:39131"
USER_ID = "00000000-0000-4000-8000-000000000001"
USER = {"id": USER_ID, "aud": "authenticated", "role": "authenticated",
        "email": "fixture@example.invalid", "app_metadata": {}, "user_metadata": {},
        "created_at": "2020-01-01T00:00:00Z", "is_anonymous": False}
PROFILE = {"id": USER_ID, "role": "collaborator", "active": True,
           "must_change_password": False, "onboarding_required": False}
PRIVATE = ["/", "/gestion-personal", "/gestion-personal/fixture",
           "/gestion-personal/fixture.png", "/organizacion", "/organigrama",
           "/capacitaciones", "/comunicados", "/documentos", "/reconocimientos", "/actividades"]
STATE = {"profile": [PROFILE], "login": 0, "refresh": 0, "logout": 0, "profile_reads": 0,
         "logout_error": False, "anonymous": False, "authorized_token": True}


def b64(data):
    return base64.urlsafe_b64encode(data).decode().rstrip("=")


def decode(value):
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def jwt(expires):
    body = ".".join((b64(b'{"alg":"HS256","typ":"JWT"}'),
                     b64(json.dumps({"sub": USER_ID, "exp": expires, "aud": "authenticated",
                                     "role": "authenticated", "iat": int(time.time()) - 60,
                                     "is_anonymous": STATE["anonymous"]}).encode())))
    signature = hmac.new(b"local-fixture-only", body.encode(), hashlib.sha256).digest()
    return body + "." + b64(signature)


def session():
    expires = int(time.time()) + 3600
    return {"access_token": jwt(expires), "refresh_token": "fixture-refresh",
            "token_type": "bearer", "expires_in": 3600, "expires_at": expires,
            "user": dict(USER, is_anonymous=STATE["anonymous"])}


class Mock(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass  # No registrar credenciales ni tokens, ni siquiera en pruebas.

    def respond(self, status, payload=None):
        data = b"" if payload is None else json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def auth_error(self, code, status=400):
        self.respond(status, {"code": status, "error_code": code, "msg": "Fixture error"})

    def valid_token(self):
        try:
            token = self.headers["Authorization"].removeprefix("Bearer ")
            header, body, signature = token.split(".")
            expected = hmac.new(b"local-fixture-only", (header + "." + body).encode(), hashlib.sha256).digest()
            claims = json.loads(decode(body))
            return (STATE["authorized_token"] and hmac.compare_digest(decode(signature), expected)
                    and claims["sub"] == USER_ID and claims["exp"] > time.time())
        except (KeyError, ValueError, TypeError, AttributeError):
            return False

    def do_GET(self):
        url = urlsplit(self.path)
        if url.path == "/auth/v1/user":
            if not self.valid_token():
                return self.auth_error("session_not_found", 401)
            return self.respond(200, dict(USER, is_anonymous=STATE["anonymous"]))
        if url.path == "/rest/v1/profiles":
            STATE["profile_reads"] += 1
            query = parse_qs(url.query)
            if (not self.valid_token() or query.get("id") != ["eq." + USER_ID]
                    or query.get("select") != ["id,role,active,must_change_password,onboarding_required"]):
                return self.respond(403, {"message": "Fixture denied", "code": "42501"})
            if STATE["profile"] is None:
                return self.respond(403, {"message": "Fixture denied", "code": "42501"})
            return self.respond(200, STATE["profile"])
        return self.respond(404, {"message": "Fixture route not found"})

    def do_POST(self):
        url = urlsplit(self.path)
        body = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        data = json.loads(body) if body else {}
        if url.path == "/auth/v1/token":
            grant = parse_qs(url.query).get("grant_type")
            if grant == ["password"]:
                STATE["login"] += 1
                if data.get("email") != USER["email"] or data.get("password") != "fixture-password":
                    return self.auth_error("invalid_credentials")
                time.sleep(0.35)
                return self.respond(200, session())
            if grant == ["refresh_token"]:
                STATE["refresh"] += 1
                if data.get("refresh_token") != "fixture-refresh":
                    return self.auth_error("refresh_token_not_found")
                return self.respond(200, session())
        if url.path == "/auth/v1/logout":
            if parse_qs(url.query).get("scope") != ["local"] or not self.valid_token():
                return self.auth_error("fixture_denied", 400)
            STATE["logout"] += 1
            if STATE["logout_error"]:
                return self.auth_error("fixture_unavailable", 400)
            return self.respond(204)
        return self.respond(404, {"message": "Fixture route not found"})


def app_env(configured):
    env = {k: v for k, v in os.environ.items() if "SUPABASE" not in k.upper()}
    env.update(NEXT_TELEMETRY_DISABLED="1", NO_PROXY="127.0.0.1,localhost",
               NEXT_PUBLIC_SUPABASE_URL=MOCK if configured else "",
               NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_fixture_only" if configured else "")
    # No admitir archivos locales que pudieran sustituir configuración de prueba.
    assert not any(path.name != ".env.example" for path in ROOT.glob(".env*")), "Usa una copia de trabajo sin archivos de configuración real"
    return env


def start_app(configured):
    env = app_env(configured)
    subprocess.run(["npm", "run", "build"], cwd=ROOT, env=env, check=True)
    process = subprocess.Popen(["node", "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "39130"],
                               cwd=ROOT, env=env)
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError("Next finalizó antes de empezar.")
        try:
            with urllib.request.urlopen(APP + "/login", timeout=1) as result:
                if result.status == 200:
                    return process
        except (OSError, urllib.error.URLError):
            time.sleep(0.2)
    process.terminate()
    raise RuntimeError("Next no inició.")


def stop(process):
    process.terminate()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()


def assert_paths(context, target):
    # Usar el navegador real: los clientes HTTP no siempre tratan cookies
    # Secure de loopback como Chromium.
    page = context.new_page()
    try:
        for path in PRIVATE:
            result = page.goto(APP + path)
            first = result.request
            while first.redirected_from:
                first = first.redirected_from
            response = first.response()
            assert response.status == 307, (path, response.status)
            assert urlsplit(response.headers["location"]).path == target, (path, urlsplit(response.headers["location"]).path)
            assert urlsplit(page.url).path == target, (path, urlsplit(page.url).path)
            assert "no-store" in response.headers["cache-control"], path
    finally:
        page.close()


def login(page, email=USER["email"], password="fixture-password"):
    page.get_by_label("Correo electrónico").fill(email)
    page.get_by_label("Contraseña").fill(password)
    page.get_by_role("button", name="Ingresar").click()


def modify_session_cookie(context, refresh_token, forged=False):
    cookies = [c for c in context.cookies() if c["name"].startswith("sb-") and "auth-token" in c["name"]]
    assert len(cookies) == 1, "Fixture pequeña: una sola cookie de sesión esperada"
    cookie = cookies[0]
    value = cookie["value"]
    assert value.startswith("base64-")
    data = json.loads(decode(value.removeprefix("base64-")))
    expiry = int(time.time()) - 120
    data.update(access_token=jwt(expiry), expires_at=expiry, refresh_token=refresh_token)
    if forged:
        data["access_token"] = data["access_token"].rsplit(".", 1)[0] + ".Zm9yZ2Vk"
    cookie["value"] = "base64-" + b64(json.dumps(data).encode())
    context.add_cookies([cookie])


def run():
    mock = ThreadingHTTPServer(("127.0.0.1", 39131), Mock)
    threading.Thread(target=mock.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                executable_path=os.environ.get("CHROMIUM_EXECUTABLE") or None,
                headless=True, args=["--no-sandbox"])
            process = start_app(False)
            try:
                context = browser.new_context()
                page = context.new_page()
                page.goto(APP + "/login")
                expect(page.locator("main").get_by_role("alert")).to_contain_text("no está configurado")
                expect(page.get_by_role("button", name="Ingresar")).to_be_disabled()
                assert_paths(context, "/login")
                page.goto(APP + "/acceso")
                assert urlsplit(page.url).path == "/login"
                context.close()
                print("OK: configuración ausente, login público, 11 rutas privadas y acceso sin sesión", flush=True)
            finally:
                stop(process)

            process = start_app(True)
            try:
                context = browser.new_context()
                page = context.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(APP + "/login")
                expect(page.get_by_role("button", name="Ingresar")).to_be_enabled()
                for width in (1440, 768, 375):
                    page.set_viewport_size({"width": width, "height": 850})
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                assert_paths(context, "/login")
                page.goto(APP + "/acceso")
                expect(page.get_by_role("status")).to_contain_text("No hay una sesión válida")

                # La validación HTML bloquea un formulario vacío.
                page.get_by_role("button", name="Ingresar").click()
                assert STATE["login"] == 0
                # También probar validación en servidor, sin validación HTML.
                page.locator("form").evaluate("(form) => { form.noValidate = true; form.requestSubmit(); }")
                expect(page.locator("main").get_by_role("alert")).to_contain_text("Introduce un correo")
                assert STATE["login"] == 0
                page.locator("form").evaluate("(form) => { form.noValidate = false; }")
                login(page, "unknown@example.invalid")
                expect(page.locator("main").get_by_role("alert")).to_contain_text("No se pudo iniciar sesión")
                first_error = page.locator("main").get_by_role("alert").inner_text()
                login(page, password="incorrect-fixture")
                # El mensaje anterior puede permanecer visible mientras se resuelve la acción.
                deadline = time.monotonic() + 10
                while STATE["login"] < 2 and time.monotonic() < deadline:
                    page.wait_for_timeout(100)
                expect(page.get_by_role("button", name="Ingresar")).to_be_enabled()
                expect(page.locator("main").get_by_role("alert")).to_have_text(first_error)
                assert STATE["login"] == 2, STATE["login"]

                login(page)
                expect(page.get_by_role("button", name="Ingresando…")).to_be_disabled(timeout=3000)
                page.wait_for_url(APP + "/acceso")
                expect(page.get_by_role("heading", name="Acceso no habilitado")).to_be_visible()
                expect(page.get_by_role("status")).to_contain_text("Tu sesión está iniciada")
                assert STATE["login"] == 3
                assert STATE["profile_reads"] > 0
                assert_paths(context, "/acceso")
                page.goto(APP + "/login")
                page.wait_for_url(APP + "/acceso")
                assert page.evaluate("localStorage.length === 0 && sessionStorage.length === 0")
                auth_cookie = next(c for c in context.cookies() if "auth-token" in c["name"])
                assert auth_cookie["httpOnly"] and auth_cookie["secure"] and auth_cookie["sameSite"] == "Lax"
                assert USER["email"] not in page.content()
                print("OK: login real SDK contra doble local, errores uniformes, estado pendiente, cookies SSR, móvil/tableta/escritorio", flush=True)

                other = browser.new_context()
                assert_paths(other, "/login")
                other.close()
                for role in ("admin", "manager", "cashier", "production", "collaborator"):
                    STATE["profile"] = [dict(PROFILE, role=role)]
                    page.reload()
                    expect(page.get_by_role("status")).to_contain_text("Tu sesión está iniciada")
                for profile in ([], None, [{"id": USER_ID}], [dict(PROFILE, role="unknown")],
                                [dict(PROFILE, active=False)], [dict(PROFILE, must_change_password=True)],
                                [dict(PROFILE, onboarding_required=True)]):
                    STATE["profile"] = profile
                    page.reload()
                    expect(page.get_by_role("status")).to_contain_text("No pudimos validar")
                STATE["profile"] = [PROFILE]
                STATE["anonymous"] = True
                previous = STATE["profile_reads"]
                page.reload()
                expect(page.get_by_role("status")).to_contain_text("No pudimos validar")
                assert STATE["profile_reads"] == previous
                STATE["anonymous"] = False
                print("OK: cinco roles sin concesión, perfiles inexistentes/incompletos/inactivos, RLS denegada, onboarding y anónimo", flush=True)

                previous = STATE["refresh"]
                modify_session_cookie(context, "fixture-refresh")
                # Verifica que la renovación también se propague en redirecciones privadas.
                page.goto(APP + "/documentos")
                page.wait_for_url(APP + "/acceso")
                expect(page.get_by_role("status")).to_contain_text("Tu sesión está iniciada")
                assert STATE["refresh"] > previous
                page.reload()
                expect(page.get_by_role("status")).to_contain_text("Tu sesión está iniciada")

                modify_session_cookie(context, "revoked-fixture", forged=True)
                page.goto(APP + "/acceso")
                expect(page.get_by_role("heading", name="Inicia sesión")).to_be_visible()
                assert_paths(context, "/login")
                login(page)
                page.wait_for_url(APP + "/acceso")
                STATE["logout_error"] = True
                page.get_by_role("button", name="Cerrar sesión").click()
                expect(page.locator("main").get_by_role("alert")).to_contain_text("No se pudo confirmar")
                STATE["logout_error"] = False
                page.get_by_role("button", name="Cerrar sesión").click()
                page.wait_for_url(APP + "/login")
                assert not any("auth-token" in c["name"] for c in context.cookies())
                assert STATE["logout"] == 2
                assert_paths(context, "/login")
                assert not errors, errors
                context.close()
                print("OK: renovación, sesión vencida/revocada/alterada, logout local error y éxito, aislamiento y nueva denegación", flush=True)
            finally:
                stop(process)
                browser.close()
    finally:
        mock.shutdown()
        mock.server_close()


if __name__ == "__main__":
    run()
