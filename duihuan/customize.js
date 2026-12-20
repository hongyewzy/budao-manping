/* 满屏特效专属版生成（浏览器 + Node 测试共用）。
   把 /jieri/ 模板变换成买家专属独立 HTML：
   名字/节日/祝福写死、定制入口锁定、7天过期、水印编号。
   逻辑与 ~/workspace/manping-custom/generate_custom.py 保持一致。 */
(function (root) {
  "use strict";
  var FEST_LABEL = {
    newyear: "新年", birthday: "生日", valentine: "情人节", qixi: "七夕",
    midautumn: "中秋", christmas: "圣诞", mothers: "母亲节", fathers: "父亲节",
    teacher: "教师节", graduation: "毕业季", proposal: "求婚", confession: "表白"
  };
  var COUPLE = { valentine: 1, qixi: 1, proposal: 1, confession: 1 };

  function escHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function jsStr(s) { return JSON.stringify(String(s)); }
  function fmtDate(d) {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) +
      " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }
  function mustReplace(out, pattern, repl, what) {
    var n = 0;
    var next = out.replace(pattern, function () {
      n++;
      return typeof repl === "function" ? repl.apply(null, arguments) : repl;
    });
    if (n !== 1) throw new Error("模板结构已变更，未能写死：" + what);
    return next;
  }

  /* opts: {fest,name,partner,msg,buyer,code,createdAt(Date),expiresAt(Date)} */
  function buildCustomHtml(template, opts) {
    var fest = opts.fest, name = opts.name, partner = opts.partner || "",
      msg = opts.msg || "", buyer = opts.buyer || name, code = opts.code;
    var created = opts.createdAt, expires = opts.expiresAt;
    var festLabel = FEST_LABEL[fest];
    if (!festLabel) throw new Error("未知节日：" + fest);
    if (COUPLE[fest] && !partner) throw new Error(festLabel + "是双人节日，必须填第二个名字");
    var who = partner ? name + "♥" + partner : name;
    var title = "给" + who + "的" + festLabel + "惊喜";
    var out = template;

    out = mustReplace(out, /<title>.*?<\/title>/,
      "<title>" + escHtml(title) + "</title>", "title");

    var lockCss = "\n    <style id=\"custom-lock-style\">\n" +
      "      #coverTabs, #festTabs, #customBtn, #sheetWrap,\n" +
      "      #coverNameLabel, #coverName, .partner-field,\n" +
      "      #coverMsg, .cover-box label[for=\"coverMsg\"] { display:none !important; }\n" +
      "      #custom-watermark{position:fixed;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));" +
      "z-index:8;pointer-events:none;opacity:.55;color:#fff7ea;font-size:11px;letter-spacing:.06em;" +
      "text-shadow:0 1px 6px rgba(0,0,0,.8);font-family:\"Songti SC\",\"STSong\",\"Noto Serif SC\",\"SimSun\",serif;}\n" +
      "      #custom-expired{position:fixed;inset:0;z-index:999;display:none;align-items:center;" +
      "justify-content:center;text-align:center;background:linear-gradient(180deg,#150a24 0%,#241038 55%,#100818 100%);" +
      "color:#fff7ea;padding:24px;font-family:\"Songti SC\",\"STSong\",\"Noto Serif SC\",\"SimSun\",serif;}\n" +
      "      #custom-expired .box{max-width:420px;}\n" +
      "      #custom-expired h1{font-size:30px;margin:0 0 14px;letter-spacing:.08em;}\n" +
      "      #custom-expired p{font-size:16px;line-height:1.9;color:rgba(255,247,234,.78);margin:6px 0;}\n" +
      "    </style>\n";
    if (out.indexOf("</head>") < 0) throw new Error("模板里找不到 </head>");
    out = out.replace("</head>", lockCss + "  </head>");

    var overlay = "\n    <div id=\"custom-watermark\">" +
      escHtml("专属定制 · " + buyer + " · " + code) + "</div>" +
      "\n    <div id=\"custom-expired\" role=\"alert\"><div class=\"box\">" +
      "<h1>链接已过期</h1>" +
      "<p>这份专属惊喜的有效期已结束（到期：" + fmtDate(expires) + "）。</p>" +
      "<p>请联系卖家重新购买，卖家会为你重新生成一份。</p>" +
      "<p>专属编号：" + escHtml(code) + "</p>" +
      "</div></div>";
    out = mustReplace(out, /<body[^>]*>/, function (m) { return m + overlay; }, "body");
    if (out.indexOf("custom-watermark") < 0) throw new Error("水印注入失败");

    var custom = {
      fest: fest, name: name, partner: partner, msg: msg,
      buyer: buyer, code: code,
      createdAt: created.toISOString(), expiresAt: expires.toISOString(),
      expiresMs: expires.getTime()
    };
    var preScript = "\n    <script id=\"custom-data\">\n" +
      "    window.__CUSTOM__ = " + JSON.stringify(custom) + ";\n" +
      "    window.__CUSTOM_EXPIRED__ = Date.now() > window.__CUSTOM__.expiresMs;\n" +
      "    if (window.__CUSTOM_EXPIRED__) {\n" +
      "      document.addEventListener(\"DOMContentLoaded\", function(){\n" +
      "        var el = document.getElementById(\"custom-expired\");\n" +
      "        if (el) el.style.display = \"flex\";\n" +
      "      });\n    }\n    </script>\n";
    var marker = "    \"use strict\";";
    if (out.indexOf(marker) < 0) throw new Error("模板主脚本标记不存在");
    out = out.replace(marker, preScript + "    <script>\n    \"use strict\";\n" +
      "    if (window.__CUSTOM_EXPIRED__) {\n" +
      "      document.getElementById(\"custom-expired\").style.display = \"flex\";\n" +
      "    } else {");
    out = out.replace("    <script>\n\n    <script id=\"custom-data\">", "    <script id=\"custom-data\">");
    out = out.replace("    <script>\n    <script id=\"custom-data\">", "    <script id=\"custom-data\">");

    var tail = "    </script>\n  </body>";
    if (out.indexOf(tail) < 0) throw new Error("模板主脚本结尾结构已变更");
    out = out.replace(tail, "    } /* __CUSTOM_EXPIRED__ else end */\n    </script>\n  </body>");

    out = mustReplace(out,
      /fest: FESTS\[params\.get\("fest"\)\] \? params\.get\("fest"\) : "birthday",/,
      "fest: " + jsStr(fest) + ", /* 专属版写死节日 */", "fest");
    out = mustReplace(out,
      /name: \(params\.get\("name"\) \|\| "小寿星"\)\.slice\(0,6\),/,
      "name: " + jsStr(name) + ", /* 专属版写死名字 */", "name");
    out = mustReplace(out,
      /partner: \(params\.get\("partner"\) \|\| params\.get\("name2"\) \|\| "织女"\)\.slice\(0,6\),/,
      "partner: " + jsStr(partner) + ", /* 专属版写死双人名字 */", "partner");
    out = mustReplace(out,
      /msg: params\.get\("msg"\) \|\| "",/,
      "msg: " + jsStr(msg) + ", /* 专属版写死祝福语 */", "msg");
    out = mustReplace(out,
      /if\(COUPLE\[state\.fest\] && !params\.get\("name"\)\)/,
      "if(false) /* 专属版：不许默认双人名字覆盖写死名字 */", "couple-default");

    var coverSub = "专属定制 · " + code + " · 有效期至 " + fmtDate(expires).slice(0, 10);
    var postScript = "\n    <script id=\"custom-lock\">\n" +
      "    (function(){\n      if (window.__CUSTOM_EXPIRED__) return;\n" +
      "      var c = window.__CUSTOM__;\n" +
      "      function setVal(id, v){ var el=document.getElementById(id); if(el){ el.value=v; el.readOnly=true; el.disabled=true; } }\n" +
      "      setVal(\"coverName\", c.name);\n      setVal(\"coverPartner\", c.partner);\n" +
      "      setVal(\"coverMsg\", c.msg);\n      setVal(\"fName\", c.name);\n" +
      "      setVal(\"fPartner\", c.partner);\n      setVal(\"fMsg\", c.msg);\n" +
      "      var t=document.getElementById(\"coverTitle\"); if(t) t.textContent=" + jsStr(title) + ";\n" +
      "      var s=document.getElementById(\"coverSub\"); if(s) s.textContent=" + jsStr(coverSub) + ";\n" +
      "      var btn=document.getElementById(\"customBtn\"); if(btn) btn.remove();\n" +
      "      [\"coverTabs\",\"festTabs\"].forEach(function(id){ var el=document.getElementById(id); if(el) el.remove(); });\n" +
      "    })();\n    </script>\n";
    out = out.replace("  </body>", postScript + "  </body>");

    var header = "<!-- 满屏特效专属版 | 买家:" + buyer + " | 编号:" + code +
      " | 节日:" + festLabel + "(" + fest + ") | 名字:" + who +
      " | 生成:" + fmtDate(created) + " | 到期:" + fmtDate(expires) + " -->\n";
    return header + out;
  }

  var api = { buildCustomHtml: buildCustomHtml, FEST_LABEL: FEST_LABEL, COUPLE: COUPLE };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.ManpingCustom = api;
})(typeof window !== "undefined" ? window : globalThis);
