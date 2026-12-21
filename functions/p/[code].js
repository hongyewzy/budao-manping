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
