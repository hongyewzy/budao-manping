/* 满屏特效一次性密钥兑换验证（Cloudflare Pages Function）
   部署位置：仓库根目录 functions/api/redeem.js，对外路径 POST /api/redeem
   KV 绑定名：MANPING_KEYS（在 Pages 项目设置里绑定，见 README）
   KV 里存：key = "key:" + sha256(规范化密钥)，value = JSON
     {status:"unused"|"used", batch, createdAt, expiresAt,
      usedAt?, usedName?, usedPartner?, usedFest?}
   明文密钥永远不进服务端存储，只在请求里出现一次用来算哈希。

   注意：Cloudflare KV 没有 CAS/事务，查后写之间有极小竞态窗口，
   同一密钥在同一瞬间并发提交理论上可能都通过；正常买家单人兑换不受影响。
   要做到严格原子需改用 Durable Object，本版先用 KV 并如实标注。 */

const FESTS = new Set([
  "newyear", "birthday", "valentine", "qixi", "midautumn", "christmas",
  "mothers", "fathers", "teacher", "graduation", "proposal", "confession",
]);
const COUPLE = new Set(["valentine", "qixi", "proposal", "confession"]);
const EXCLUSIVE_DAYS = 7; // 生成出的专属版有效天数
// 小红书自动发货固定文案模式：发货链接带领取令牌，买家打开直接生成，靠 IP 限流防刷。
// 这里只存令牌哈希（仓库公开也反推不出令牌）；轮换令牌 = 改这里重新部署。
const CLAIM_TOKEN_HASH = "aa0ab32a9be96ff1c824e1b0a1d9edea254bb249c3569802816dfb4cba999b4a";
const CLAIM_IP_DAILY_LIMIT = 30;
const CLAIM_DAILY_CAP = 200;

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
function fail(code, message, status) {
  return json({ ok: false, code, message }, status);
}
export function normalizeKey(key) {
  return String(key || "").replace(/\s+/g, "").toUpperCase();
}
export async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function charLen(s) { return [...s].length; }
function makeWatermarkCode(now) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const rand = [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
  const d = now.toISOString().slice(0, 10).replace(/-/g, "");
  return `MP-${d}-${rand}`;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env || !env.MANPING_KEYS) {
    return fail("KV_NOT_BOUND", "兑换服务还没配置好（KV未绑定），请联系卖家处理，不要重复提交。", 500);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail("INVALID_INPUT", "提交内容不对，请刷新页面重试。", 400);
  }

  const claimToken = String(body.claimToken || "").trim();
  const order = String(body.order || "").replace(/\s+/g, "");
  const key = normalizeKey(body.key);
  const fest = String(body.fest || "").trim();
  const name = String(body.name || "").trim();
  const partner = String(body.partner || "").trim();
  const msg = String(body.msg || "").trim();

  // 先校验输入，再碰密钥：填错名字不应该把密钥烧掉
  const isClaim = !!claimToken;
  if (isClaim) {
    if ((await sha256Hex(claimToken)) !== CLAIM_TOKEN_HASH) {
      return fail("CLAIM_INVALID", "领取链接无效或已更换，请从购买后的私信里重新打开链接。", 403);
    }
  } else if (!/^MP-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(key)) {
    return fail("KEY_NOT_FOUND", "密钥不存在，请检查是否复制完整（格式 MP-XXXX-XXXX-XXXX）。", 404);
  }
  if (!FESTS.has(fest)) return fail("INVALID_INPUT", "请选择节日。", 400);
  if (charLen(name) < 1 || charLen(name) > 6) {
    return fail("INVALID_INPUT", "名字需为1-6个字。", 400);
  }
  if (COUPLE.has(fest) && (charLen(partner) < 1 || charLen(partner) > 6)) {
    return fail("INVALID_INPUT", "这是双人节日，必须填第二个名字（1-6个字）。", 400);
  }
  if (charLen(msg) > 60) return fail("INVALID_INPUT", "祝福语最多60字。", 400);

  const now = new Date();
  const code = makeWatermarkCode(now);

  if (isClaim) {
    const day = now.toISOString().slice(0, 10);
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const ipKey = `ip:${await sha256Hex(ip)}:${day}`;
    const ipCount = parseInt((await env.MANPING_KEYS.get(ipKey)) || "0", 10);
    if (ipCount >= CLAIM_IP_DAILY_LIMIT) {
      return fail("RATE_LIMIT", "今天生成次数太多了，请明天再试或联系卖家。", 429);
    }
    const dayKey = `count:${day}`;
    const dayCount = parseInt((await env.MANPING_KEYS.get(dayKey)) || "0", 10);
    if (dayCount >= CLAIM_DAILY_CAP) {
      return fail("RATE_LIMIT", "今天生成名额已满，请明天再试或联系卖家。", 429);
    }
    await env.MANPING_KEYS.put(ipKey, String(ipCount + 1), { expirationTtl: 172800 });
    await env.MANPING_KEYS.put(dayKey, String(dayCount + 1), { expirationTtl: 172800 });
  } else {
    const hash = await sha256Hex(key);
    const kvKey = `key:${hash}`;
    const raw = await env.MANPING_KEYS.get(kvKey);
    if (!raw) {
      return fail("KEY_NOT_FOUND", "密钥不存在，请检查是否复制完整，或联系卖家确认。", 404);
    }
    let record;
    try {
      record = JSON.parse(raw);
    } catch {
      return fail("KEY_NOT_FOUND", "密钥不存在，请联系卖家确认。", 404);
    }
    if (record.status === "used") {
      return fail("KEY_USED", "这个密钥已经使用过了，一个密钥只能生成一次。如不是你本人使用的，请联系卖家。", 409);
    }
    if (record.expiresAt && now.getTime() > new Date(record.expiresAt).getTime()) {
      return fail("KEY_EXPIRED", "这个密钥已经过期了，请联系卖家重新购买。", 410);
    }
    // 标记已用（先查后写；KV 无 CAS，竞态说明见文件头）
    const usedRecord = {
      ...record,
      status: "used",
      usedAt: now.toISOString(),
      usedName: name,
      usedPartner: COUPLE.has(fest) ? partner : "",
      usedFest: fest,
      watermarkCode: code,
    };
    await env.MANPING_KEYS.put(kvKey, JSON.stringify(usedRecord));
  }

  const expiresAt = new Date(now.getTime() + EXCLUSIVE_DAYS * 24 * 3600 * 1000);
  // 专属页托管：买家拿到的是链接，转发给对方点开就能看，不用下载 HTML 文件
  const pageData = {
    fest, name, partner: COUPLE.has(fest) ? partner : "", msg,
    code, createdAt: now.toISOString(),
  };
  await env.MANPING_KEYS.put(`page:${code}`, JSON.stringify(pageData));
  await env.MANPING_KEYS.put(`page-alias:${code.slice(-6)}`, JSON.stringify(pageData));
  const FEST_LABEL = { newyear:"新年", birthday:"生日", valentine:"情人节", qixi:"七夕",
    midautumn:"中秋", christmas:"圣诞", mothers:"母亲节", fathers:"父亲节",
    teacher:"教师节", graduation:"毕业", proposal:"求婚", confession:"表白" };
  const slug = (COUPLE.has(fest)
    ? `${name}和${partner}的${FEST_LABEL[fest]}惊喜`
    : `给${name}的${FEST_LABEL[fest]}惊喜`) + `-${code.slice(-6)}`;
  return json({
    ok: true,
    message: isClaim ? "生成成功。把专属链接转发给对方，点开就能看。" : "兑换成功，密钥已作废，不能再次生成。把专属链接转发给对方，点开就能看。",
    pagePath: `/${encodeURIComponent(slug)}`,
    slug,
    code,
    fest,
    name,
    partner: COUPLE.has(fest) ? partner : "",
    msg,
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    exclusiveDays: EXCLUSIVE_DAYS,
  }, 200);
}

export async function onRequest(context) {
  if (context.request.method === "POST") return onRequestPost(context);
  return fail("INVALID_INPUT", "只支持 POST 兑换。", 405);
}
