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
  const FEST_LABEL = { newyear:"新年", birthday:"生日", valentine:"情人节", qixi:"七夕",
    midautumn:"中秋", christmas:"圣诞", mothers:"母亲节", fathers:"父亲节",
    teacher:"教师节", graduation:"毕业", proposal:"求婚", confession:"表白" };
  const ogTitle = d.partner ? `${d.name}和${d.partner}的${FEST_LABEL[d.fest]}惊喜`
                            : `给${d.name}的${FEST_LABEL[d.fest]}惊喜`;
  const og = `<meta property="og:title" content="${ogTitle}">`
    + `<meta property="og:description" content="点开有满屏烟花，还有一首只属于 TA 的诗">`
    + `<meta property="og:image" content="${new URL("/share/card.svg", request.url)}">`
    + `<meta property="og:type" content="website">`;
  const page = html.replace("</head>", og + "</head>");
  return new Response(page, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}
