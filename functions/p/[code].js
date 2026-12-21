/* 专属页托管：GET /p/MP-YYYYMMDD-XXXXXX
   从 KV 读生成参数，用 /jieri/ 模板现渲染专属页。买家转发链接即可，
   对方在微信/浏览器点开直接看，不用下载 HTML 文件。永久有效。 */
import "../../duihuan/customize.js";

export async function onRequestGet(context) {
  const { params, env, request } = context;
  const code = String(params.code || "");
  if (!env || !env.MANPING_KEYS || !/^MP-\d{8}-[A-Z0-9]{6}$/.test(code)) {
    return new Response("链接不存在", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  }
  const raw = await env.MANPING_KEYS.get(`page:${code}`);
  if (!raw) {
    return new Response("这份专属惊喜不存在或已被删除，请联系卖家。", {
      status: 404, headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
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
