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
      "      /* ===== 专属版高级感升级（2026-12-21） ===== */\n      #cover{ background:radial-gradient(90% 60% at 50% 32%, rgba(255,209,102,.16) 0%, transparent 60%), radial-gradient(120% 80% at 50% 110%, rgba(120,30,60,.35) 0%, transparent 55%) !important; }\n      #coverIcon{ font-size:76px !important; filter:drop-shadow(0 0 26px rgba(255,209,102,.65)); animation:customFloat 3.2s ease-in-out infinite; }\n      @keyframes customFloat{ 0%,100%{ transform:translateY(0);} 50%{ transform:translateY(-10px);} }\n      #coverTitle{ font-family:var(--font-cal) !important; letter-spacing:.14em !important;\n        background:linear-gradient(180deg,#fff3d6 0%,#ffd782 55%,#e8a94e 100%);\n        -webkit-background-clip:text; background-clip:text; color:transparent !important;\n        filter:drop-shadow(0 2px 14px rgba(255,180,80,.35)); }\n      #coverSub{ letter-spacing:.22em !important; opacity:.75; font-size:12px !important; }\n      #openBtn{ background:linear-gradient(135deg,#b3122f 0%,#e63946 55%,#ff7b54 100%) !important;\n        border:1px solid rgba(255,215,130,.65) !important; border-radius:999px !important;\n        letter-spacing:.28em !important; box-shadow:0 10px 34px rgba(230,57,70,.45), inset 0 1px 0 rgba(255,255,255,.35) !important; }\n      #festBig{ font-family:var(--font-cal) !important; letter-spacing:.18em !important;\n        background:linear-gradient(180deg,#fff3d6,#ffd782 60%,#e8a94e);\n        -webkit-background-clip:text; background-clip:text; color:transparent !important;\n        filter:drop-shadow(0 2px 16px rgba(255,180,80,.4)); }\n      #nameBig{ font-family:var(--font-cal) !important; letter-spacing:.3em !important;\n        color:#fff7ea !important; text-shadow:0 0 18px rgba(255,209,102,.85),0 0 46px rgba(255,150,80,.5) !important; }\n      #greetText{ letter-spacing:.12em !important; line-height:2 !important; opacity:.92; }\n      #poemCard{ background:linear-gradient(160deg, rgba(30,18,48,.55), rgba(12,8,26,.45)) !important;\n        -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);\n        border:1px solid rgba(255,215,130,.5) !important; border-radius:22px !important;\n        box-shadow:0 18px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.14) !important; }\n      #poemLines{ font-family:var(--font-cal) !important; letter-spacing:.16em !important; line-height:2.15 !important; }\n      #poemHint{ opacity:.55 !important; letter-spacing:.1em; }\n      #finaleBtn{ background:linear-gradient(135deg,#b3122f,#e63946 55%,#ff7b54) !important;\n        border:1px solid rgba(255,215,130,.65) !important; letter-spacing:.2em !important;\n        box-shadow:0 8px 28px rgba(230,57,70,.4) !important; }\n      #replayBtn,#fsBtn{ background:rgba(20,12,36,.45) !important;\n        -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px);\n        border:1px solid rgba(255,215,130,.4) !important; letter-spacing:.14em !important; }\n      #custom-watermark{ opacity:.34 !important; font-size:10px !important; }\n      #custom-fx{ position:fixed; inset:0; z-index:2; pointer-events:none; }\n      /* 两侧竖排诗句 + 金边画框 + 顶部灯串 */\n      #custom-side-l,#custom-side-r{ position:fixed; top:50%; transform:translateY(-50%); z-index:3;\n        writing-mode:vertical-rl; letter-spacing:.42em; pointer-events:none; opacity:0;\n        font-family:var(--font-cal); font-size:17px; color:#ffd782;\n        text-shadow:0 0 14px rgba(255,180,80,.75),0 2px 8px rgba(0,0,0,.8); transition:opacity 1.6s ease; }\n      #custom-side-l{ left:12px; } #custom-side-r{ right:12px; }\n      body.custom-open #custom-side-l,body.custom-open #custom-side-r{ opacity:.92; }\n      #custom-frame{ position:fixed; inset:10px; z-index:3; pointer-events:none; opacity:0;\n        border:1px solid rgba(255,215,130,.4); border-radius:18px;\n        box-shadow:inset 0 0 0 4px rgba(0,0,0,.12), inset 0 0 60px rgba(255,180,80,.08);\n        transition:opacity 1.6s ease; }\n      body.custom-open #custom-frame{ opacity:1; }\n      #custom-frame i{ position:absolute; font-style:normal; color:#ffd782; font-size:18px;\n        text-shadow:0 0 10px rgba(255,180,80,.8); }\n      #custom-lights{ position:fixed; top:0; left:0; right:0; height:54px; z-index:3;\n        pointer-events:none; opacity:0; transition:opacity 1.6s ease; }\n      body.custom-open #custom-lights{ opacity:1; }\n      #custom-lights i{ position:absolute; top:0; width:9px; height:9px; border-radius:50%;\n        animation:customTwinkle 1.8s ease-in-out infinite alternate; }\n      @keyframes customTwinkle{ from{ filter:brightness(.75);} to{ filter:brightness(1.5);} }\n      #custom-hills{ position:fixed; left:0; right:0; bottom:0; height:15vh; z-index:1;\n        pointer-events:none; opacity:0; transition:opacity 1.6s ease;\n        background:\n          radial-gradient(60% 100% at 12% 115%, rgba(8,20,16,.92) 60%, transparent 61%),\n          radial-gradient(70% 110% at 88% 118%, rgba(6,16,22,.94) 60%, transparent 61%),\n          linear-gradient(180deg, transparent 30%, rgba(4,8,14,.9) 100%); }\n      body.custom-open #custom-hills{ opacity:1; }\n      @media (max-width:480px){ #custom-side-l,#custom-side-r{ font-size:14px; letter-spacing:.34em; }\n        #custom-side-l{ left:6px; } #custom-side-r{ right:6px; } #custom-frame{ inset:6px; } }\n\n" +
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
      "    })();\n" +
      "      /* 持续烟花层：开封后不断绽放，带拖尾光晕，偶尔心形 */\n      (function(){\n        var cv=document.createElement(\"canvas\"); cv.id=\"custom-fx\"; document.body.appendChild(cv);\n        var ctx=cv.getContext(\"2d\"), W=0,H=0,parts=[],started=false;\n        var COLORS=[\"#ffd782\",\"#ff8fab\",\"#8ec5ff\",\"#ffb35c\",\"#cdb4ff\",\"#8ef0b3\",\"#fff3d6\"];\n        function resize(){ W=cv.width=innerWidth; H=cv.height=innerHeight; }\n        addEventListener(\"resize\",resize); resize();\n        function burst(cx,cy,heart){\n          var col=COLORS[Math.floor(Math.random()*COLORS.length)], n=heart?140:135;\n          for(var i=0;i<n;i++){\n            var vx,vy;\n            if(heart){\n              var t=Math.PI*2*i/n;\n              vx=16*Math.pow(Math.sin(t),3)/16*3.4;\n              vy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16*3.4;\n              vx*=0.55+Math.random()*0.12; vy*=0.55+Math.random()*0.12;\n            }else{\n              var a=Math.random()*Math.PI*2, v=(0.25+Math.random()*0.75)*4.6;\n              vx=Math.cos(a)*v; vy=Math.sin(a)*v;\n            }\n            parts.push({x:cx,y:cy,vx:vx,vy:vy,life:0,max:55+Math.random()*45,col:col,r:1.4+Math.random()*1.9});\n          }\n        }\n        function loop(){\n          ctx.clearRect(0,0,W,H);\n          ctx.globalCompositeOperation=\"lighter\";\n          parts=parts.filter(function(p){ return p.life<p.max; });\n          parts.forEach(function(p){\n            p.x+=p.vx; p.y+=p.vy; p.vy+=0.035; p.vx*=0.986; p.vy*=0.99; p.life++;\n            var a=1-p.life/p.max;\n            ctx.globalAlpha=a*0.85; ctx.strokeStyle=p.col; ctx.lineWidth=p.r;\n            ctx.beginPath(); ctx.moveTo(p.x-p.vx*3.2,p.y-p.vy*3.2); ctx.lineTo(p.x,p.y); ctx.stroke();\n            ctx.globalAlpha=a; ctx.fillStyle=p.col;\n            ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill();\n          });\n          ctx.globalAlpha=1;\n          requestAnimationFrame(loop);\n        }\n        function start(){\n          if(started) return; started=true; loop();\n          burst(W*0.3,H*0.3,false); burst(W*0.72,H*0.24,false);\n          setTimeout(function(){ burst(W*0.5,H*0.34,true); },1400);\n          setInterval(function(){\n            burst(W*(0.15+Math.random()*0.7),H*(0.14+Math.random()*0.4),Math.random()<0.18);\n            if(Math.random()<0.8) setTimeout(function(){\n              burst(W*(0.15+Math.random()*0.7),H*(0.14+Math.random()*0.4),false);\n            },350);\n          },1150);\n        }\n        var ob=document.getElementById(\"openBtn\");\n        if(ob) ob.addEventListener(\"click\",function(){ setTimeout(start,650); });\n        document.addEventListener(\"pointerdown\",function(){\n          var st=document.getElementById(\"stage\");\n          if(st && getComputedStyle(st).display!==\"none\") start();\n        });\n      })();\n" +
      "\n      /* 两侧诗句/画框/灯串/远山：开封后浮现 */\n      (function(){\n        var COUPLETS={\n          christmas:[\"平安夜里星河璀璨\",\"圣诞钟声为你而鸣\"],\n          birthday:[\"岁岁年年皆如愿\",\"朝朝暮暮有人陪\"],\n          newyear:[\"烟火向星辰\",\"所愿皆成真\"],\n          valentine:[\"山有木兮木有枝\",\"心悦君兮君不知\"],\n          qixi:[\"金风玉露一相逢\",\"便胜却人间无数\"],\n          midautumn:[\"但愿人长久\",\"千里共婵娟\"],\n          mothers:[\"慈母手中线\",\"游子身上衣\"],\n          fathers:[\"父爱如山深沉\",\"岁月静好安康\"],\n          teacher:[\"桃李不言\",\"下自成蹊\"],\n          graduation:[\"莫愁前路无知己\",\"天下谁人不识君\"],\n          proposal:[\"执子之手\",\"与子偕老\"],\n          confession:[\"只愿君心似我心\",\"定不负相思意\"]\n        };\n        var fest=(window.__CUSTOM__&&window.__CUSTOM__.fest)||\"christmas\";\n        var pair=COUPLETS[fest]||COUPLETS.newyear;\n        function el(id,html){ var d=document.createElement(\"div\"); d.id=id; if(html)d.innerHTML=html; document.body.appendChild(d); return d; }\n        el(\"custom-side-l\").textContent=pair[0];\n        el(\"custom-side-r\").textContent=pair[1];\n        el(\"custom-frame\",'<i style=\"left:8px;top:4px\">❖</i><i style=\"right:8px;top:4px\">❖</i><i style=\"left:8px;bottom:4px\">❖</i><i style=\"right:8px;bottom:4px\">❖</i>');\n        el(\"custom-hills\");\n        var lights=el(\"custom-lights\"), cols=[\"#ffd782\",\"#ff8fab\",\"#8ec5ff\",\"#8ef0b3\",\"#ffb35c\"];\n        for(var i=0;i<26;i++){\n          var b=document.createElement(\"i\"), x=i/25*100;\n          b.style.left=\"calc(\"+x+\"% - 4px)\";\n          b.style.top=(6+Math.sin(i/25*Math.PI)*26+((i%2)*7))+\"px\";\n          b.style.background=cols[i%cols.length];\n          b.style.boxShadow=\"0 0 12px 3px \"+cols[i%cols.length];\n          b.style.animationDelay=(i*0.13)+\"s\";\n          lights.appendChild(b);\n        }\n        function open(){ document.body.classList.add(\"custom-open\"); }\n        var ob=document.getElementById(\"openBtn\");\n        if(ob) ob.addEventListener(\"click\",function(){ setTimeout(open,500); });\n        document.addEventListener(\"pointerdown\",function(){\n          var st=document.getElementById(\"stage\");\n          if(st && getComputedStyle(st).display!==\"none\") open();\n        });\n      })();\n" +
      "    </script>\n";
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
