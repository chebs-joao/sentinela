// Portão do simulador (Vercel Routing Middleware).
//
// Roda na Vercel antes de qualquer arquivo de /simulador/ sair do servidor:
// sem sessão válida, quem pede o simulador vai para /entrar.
//
// O repositório é público, então aqui não há senha nem segredo nenhum. Cada
// acesso guarda só o sal e o verificador: SHA-256 da chave PBKDF2 tirada da
// senha. No login a chave é calculada de novo e vai no cookie (HttpOnly); a
// cada pedido o cookie é conferido contra o verificador. Trocar a senha
// derruba as sessões antigas.
//
// A tabela de acessos é gerada por ferramentas/montar-acessos.mjs, a partir de
// um arquivo que fica só no computador (acessos/usuarios.json, fora do repositório).
// Não edite a tabela à mão.

export const config = {
  matcher: ["/simulador", "/simulador/:path*", "/entrar", "/sair"],
};

const COOKIE = "sentinela_acesso";
const DURACAO = 12 * 60 * 60; // segundos: a sessão vale 12 horas no navegador
const ITERACOES = 100000;

// <acessos> gerado por ferramentas/montar-acessos.mjs
const ACESSOS = [
  { id: "anderson", email: "atunesf@outlook.com", sal: "ARwhm6A2uBXjALJ0FOyiUQ", verificador: "IiwxePOjMZNmZGpmlekF9C8QlyAlF1I8rVtRrO9qV_Q" },
  { id: "cassiano", email: "cassianocarlos73@gmail.com", sal: "Zzr4CuslGTN5WllATrq-Eg", verificador: "qfz5CMCr25Pm-0SzfmzC6n1TN2bGn_BCV72dZ1rkjgo" },
  { id: "guilherme", email: "guilmer.as@hotmail.com", sal: "C5dKlnyjl-ECs2Qcjsmj6Q", verificador: "L6IHVcSWMlEBmUPfNbu1I0F4EjRmenSLDayhyKZ5Nx0" },
  { id: "joao", email: "joaocher@gmail.com", sal: "tNeO6e24sxuVA822meR_QQ", verificador: "T2Xg1YXcuK18SIPiH_nhZiSG-1LB2nHkW0XaH00Tu2U" },
];
// </acessos>

const POR_ID = new Map(ACESSOS.map((a) => [a.id, a]));
const POR_EMAIL = new Map(ACESSOS.map((a) => [a.email, a]));
// usado quando o e-mail não existe, para a resposta levar o mesmo tempo
const NINGUEM = { id: "", sal: "c2VudGluZWxhLW5pbmd1ZW0", verificador: "" };

export default async function middleware(request) {
  const url = new URL(request.url);
  const caminho = url.pathname;

  if (caminho === "/sair") {
    return redirecionar("/", 303, `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
  }

  if (caminho === "/entrar") {
    if (request.method === "POST") return entrar(request);
    if (await sessao(request)) return redirecionar(destino(url.searchParams.get("volta")), 303);
    return seguir();
  }

  // /simulador e tudo dentro dele
  if (await sessao(request)) return seguir();
  return redirecionar("/entrar?volta=" + encodeURIComponent(caminho + url.search), 302);
}

async function entrar(request) {
  const querJson = (request.headers.get("accept") || "").includes("application/json");
  let dados;
  try { dados = await request.formData(); } catch { dados = new FormData(); }
  const email = String(dados.get("usuario") || "").trim().toLowerCase().slice(0, 200);
  const senha = String(dados.get("senha") || "").slice(0, 200);
  const volta = destino(String(dados.get("volta") || ""));

  const acesso = POR_EMAIL.get(email);
  const chave = await derivar(senha, (acesso || NINGUEM).sal);
  const ok = !!acesso && senha.length > 0 && igual(await resumo(chave), b64(acesso.verificador));

  if (!ok) {
    await new Promise((r) => setTimeout(r, 500));
    if (querJson) return json({ ok: false }, 401);
    return redirecionar("/entrar?erro=1&volta=" + encodeURIComponent(volta), 303);
  }

  const cookie = `${COOKIE}=${acesso.id}.${paraB64(chave)}; Path=/; Max-Age=${DURACAO}; HttpOnly; Secure; SameSite=Lax`;
  if (querJson) return json({ ok: true, destino: volta }, 200, cookie);
  return redirecionar(volta, 303, cookie);
}

async function sessao(request) {
  const valor = lerCookie(request.headers.get("cookie") || "", COOKIE);
  if (!valor) return null;
  const ponto = valor.indexOf(".");
  if (ponto < 1) return null;
  const acesso = POR_ID.get(valor.slice(0, ponto));
  if (!acesso) return null;
  let chave;
  try { chave = b64(valor.slice(ponto + 1)); } catch { return null; }
  if (chave.length !== 32) return null;
  return igual(await resumo(chave), b64(acesso.verificador)) ? acesso.id : null;
}

// Só volta para dentro do simulador: nada de mandar a pessoa para outro site.
function destino(volta) {
  if (typeof volta === "string" && /^\/simulador(?:[/?][A-Za-z0-9\-._~/?=&%+]*)?$/.test(volta) && !volta.includes("//")) {
    return volta;
  }
  return "/simulador/index.html";
}

function seguir() {
  return new Response(null, { headers: { "x-middleware-next": "1" } });
}

function redirecionar(para, status, cookie) {
  const h = new Headers({ Location: para, "Cache-Control": "no-store" });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(null, { status, headers: h });
}

function json(corpo, status, cookie) {
  const h = new Headers({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  if (cookie) h.append("Set-Cookie", cookie);
  return new Response(JSON.stringify(corpo), { status, headers: h });
}

function lerCookie(cabecalho, nome) {
  for (const parte of cabecalho.split(";")) {
    const i = parte.indexOf("=");
    if (i > -1 && parte.slice(0, i).trim() === nome) return parte.slice(i + 1).trim();
  }
  return null;
}

async function derivar(senha, sal) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64(sal), iterations: ITERACOES }, base, 256);
  return new Uint8Array(bits);
}

async function resumo(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

function igual(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

// base64url sem preenchimento
function paraB64(bytes) {
  let s = "";
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function b64(texto) {
  if (!/^[A-Za-z0-9_-]*$/.test(texto)) throw new Error("base64 inválido");
  const s = atob(texto.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((texto.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
