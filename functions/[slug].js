/* 好看链接：/给小美的圣诞惊喜-YU5YKA
   末尾 6 位是专属编号后缀，KV page-alias 查参数，模板现渲染。 */
import "../duihuan/customize.js";

export async function onRequestGet(context) {
  const { params, env, request, next } = context;
  const slug = decodeURIComponent(String(params.slug || ""));
  const m = slug.match(/-([A-Z0-9]{6})$/);
  if (!m || !env || !env.MANPING_KEYS) return next();
  const raw = await env.MANPING_KEYS.get(`page-alias:${m[1]}`);
  if (!raw) return next();
  const d = JSON.parse(raw);
  const tplRes = await env.ASSETS.fetch(new URL("/jieri/index.html", request.url));
  const template = await tplRes.text();
  const created = new Date(d.createdAt);
  const html = globalThis.ManpingCustom.buildCustomHtml(template, {
    fest: d.fest, name: d.name, partner: d.partner, msg: d.msg,
    buyer: d.name, code: d.code,
    createdAt: created, expiresAt: new Date(created.getTime() + 7 * 864e5),
  });
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
