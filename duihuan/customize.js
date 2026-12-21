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
    var created = opts.createdAt, expires = new Date(created.getTime() + 100*365*864e5); // 永久有效（老大 2026-12-21 定）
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
      "      #custom-expired{position:fixed;inset:0;height:100dvh;min-height:100%;z-index:999;display:none;align-items:center;" +
      "justify-content:center;text-align:center;background:linear-gradient(180deg,#150a24 0%,#241038 55%,#100818 100%);" +
      "color:#fff7ea;padding:24px;font-family:\"Songti SC\",\"STSong\",\"Noto Serif SC\",\"SimSun\",serif;}\n" +
      "      #custom-expired .box{max-width:420px;}\n" +
      "      #custom-expired h1{font-size:30px;margin:0 0 14px;letter-spacing:.08em;}\n" +
      "      #custom-expired p{font-size:16px;line-height:1.9;color:rgba(255,247,234,.78);margin:6px 0;}\n" +
      "      /* ===== 专属版高级感升级（2026-12-21） ===== */\n      #cover{ background:radial-gradient(90% 60% at 50% 32%, rgba(255,209,102,.16) 0%, transparent 60%), radial-gradient(120% 80% at 50% 110%, rgba(120,30,60,.35) 0%, transparent 55%) !important; }\n      #coverIcon{ font-size:76px !important; filter:drop-shadow(0 0 26px rgba(255,209,102,.65)); animation:customFloat 3.2s ease-in-out infinite; }\n      @keyframes customFloat{ 0%,100%{ transform:translateY(0);} 50%{ transform:translateY(-10px);} }\n      #coverTitle{ font-family:var(--font-cal) !important; letter-spacing:.14em !important;\n        background:linear-gradient(180deg,#fff3d6 0%,#ffd782 55%,#e8a94e 100%);\n        -webkit-background-clip:text; background-clip:text; color:transparent !important;\n        filter:drop-shadow(0 2px 14px rgba(255,180,80,.35)); }\n      #coverSub{ letter-spacing:.22em !important; opacity:.75; font-size:12px !important; }\n      #openBtn{ background:linear-gradient(135deg,#b3122f 0%,#e63946 55%,#ff7b54 100%) !important;\n        border:1px solid rgba(255,215,130,.65) !important; border-radius:999px !important;\n        letter-spacing:.28em !important; box-shadow:0 10px 34px rgba(230,57,70,.45), inset 0 1px 0 rgba(255,255,255,.35) !important; }\n      #festBig{ font-family:var(--font-cal) !important; letter-spacing:.18em !important;\n        background:linear-gradient(180deg,#fff3d6,#ffd782 60%,#e8a94e);\n        -webkit-background-clip:text; background-clip:text; color:transparent !important;\n        filter:drop-shadow(0 2px 16px rgba(255,180,80,.4)); }\n      #nameBig{ font-family:var(--font-cal) !important; letter-spacing:.3em !important;\n        color:#fff7ea !important; text-shadow:0 0 18px rgba(255,209,102,.85),0 0 46px rgba(255,150,80,.5) !important; }\n      #greetText{ letter-spacing:.12em !important; line-height:2 !important; opacity:.92; }\n      #poemCard{ background:linear-gradient(160deg, rgba(30,18,48,.55), rgba(12,8,26,.45)) !important;\n        -webkit-backdrop-filter:blur(14px); backdrop-filter:blur(14px);\n        border:1px solid rgba(255,215,130,.5) !important; border-radius:22px !important;\n        box-shadow:0 18px 50px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.14) !important; }\n      #poemLines{ font-family:var(--font-cal) !important; letter-spacing:.16em !important; line-height:2.15 !important; }\n      #poemHint{ opacity:.55 !important; letter-spacing:.1em; }\n      #finaleBtn{ background:linear-gradient(135deg,#b3122f,#e63946 55%,#ff7b54) !important;\n        border:1px solid rgba(255,215,130,.65) !important; letter-spacing:.2em !important;\n        box-shadow:0 8px 28px rgba(230,57,70,.4) !important; }\n      #replayBtn,#fsBtn{ background:rgba(20,12,36,.45) !important;\n        -webkit-backdrop-filter:blur(10px); backdrop-filter:blur(10px);\n        border:1px solid rgba(255,215,130,.4) !important; letter-spacing:.14em !important; }\n      #custom-watermark{ opacity:.34 !important; font-size:10px !important; }\n      #custom-fx{ position:fixed; inset:0; z-index:2; pointer-events:none; }\n      @media (max-width:640px){ .stage-head{ margin-top:34px; } .controls{ flex-wrap:nowrap; gap:7px; padding:0 34px; } .controls .btn{ padding:10px 12px; font-size:14px; min-height:42px; white-space:nowrap; } .poem-card{ margin-left:40px; margin-right:40px; } .greet{ padding:0 38px; } .tap-hint{ padding:0 40px; } }\n      @media (max-width:640px){ .custom-tree{ transform:scale(.52); transform-origin:bottom left; bottom:2vh; opacity:.92; } .custom-tree:last-of-type{ transform-origin:bottom right; } #custom-lights{ height:34px; } #custom-lights i{ width:7px; height:7px; } #custom-moon{ width:46px; height:46px; top:64px; right:16px; opacity:.9; } body.custom-open #custom-moon{ opacity:.9; } #custom-sign{ bottom:34px; font-size:12px; letter-spacing:.12em; } }\n      @media (max-width:768px){ .poem-card{ backdrop-filter:none !important; -webkit-backdrop-filter:none !important; } #custom-lights i{ animation:none !important; } .custom-tree{ filter:none !important; } #custom-moon{ box-shadow:0 0 24px 8px rgba(255,236,190,.4) !important; } #custom-side-l,#custom-side-r{ text-shadow:0 0 8px rgba(255,180,80,.6) !important; } }      /* ===== 全套场景层（2026-12-21） ===== */\n      #custom-ambient{ position:fixed; inset:0; z-index:2; pointer-events:none; }\n      #custom-moon{ position:fixed; top:6%; right:7%; width:74px; height:74px; border-radius:50%; z-index:1;\n        pointer-events:none; opacity:0; transition:opacity 2s ease;\n        background:radial-gradient(circle at 38% 34%, #fffbe8 0%, #ffeec2 45%, #f3d894 100%);\n        box-shadow:0 0 34px 12px rgba(255,236,190,.45), 0 0 90px 34px rgba(255,220,160,.18); }\n      body.custom-open #custom-moon{ opacity:.95; }\n      #custom-skyline{ position:fixed; left:0; right:0; bottom:0; height:13vh; min-height:74px; z-index:1;\n        pointer-events:none; opacity:0; transition:opacity 2s ease;\n        background:\n          radial-gradient(circle, rgba(255,205,110,.95) 1.6px, transparent 2.4px) 0 0/46px 34px,\n          linear-gradient(180deg, transparent 0, rgba(5,10,18,.96) 26%);\n        -webkit-mask-image:linear-gradient(180deg, transparent 0, #000 30%);\n        mask-image:linear-gradient(180deg, transparent 0, #000 30%); }\n      body.custom-open #custom-skyline{ opacity:1; }\n      .custom-tree{ position:fixed; bottom:4vh; z-index:2; pointer-events:none; opacity:0;\n        transition:opacity 2s ease; filter:drop-shadow(0 0 18px rgba(40,140,90,.35)); }\n      body.custom-open .custom-tree{ opacity:1; }\n      .custom-lantern{ position:fixed; top:0; z-index:3; width:44px; height:56px; pointer-events:none;\n        opacity:0; transition:opacity 2s ease; transform-origin:50% 0;\n        animation:customSway 3.6s ease-in-out infinite alternate; }\n      body.custom-open .custom-lantern{ opacity:1; }\n      .custom-lantern .body{ width:44px; height:44px; margin-top:12px; border-radius:50%;\n        background:radial-gradient(circle at 50% 42%, #ff9a7a, #d90429 68%, #8f021d);\n        box-shadow:0 0 26px 6px rgba(255,90,80,.5); color:#ffe9a8; text-align:center;\n        font-family:var(--font-cal); font-size:21px; line-height:44px; }\n      .custom-lantern::before{ content:\"\"; position:absolute; left:50%; top:0; width:2px; height:14px;\n        background:rgba(255,215,130,.7); }\n      @keyframes customSway{ from{ transform:rotate(-4deg);} to{ transform:rotate(4deg);} }\n      .custom-rise{ position:fixed; bottom:-90px; z-index:2; pointer-events:none; opacity:0;\n        animation:customRise linear infinite; }\n      body.custom-open .custom-rise{ opacity:.9; }\n      @keyframes customRise{ from{ transform:translateY(0) translateX(0);} to{ transform:translateY(-115vh) translateX(4vw);} }\n      #custom-sign{ position:fixed; left:0; right:0; bottom:calc(12px + env(safe-area-inset-bottom,0px));\n        z-index:4; text-align:center; pointer-events:none; opacity:0; transition:opacity 2s ease;\n        font-family:var(--font-cal); letter-spacing:.2em; font-size:13px; color:rgba(255,243,214,.82);\n        text-shadow:0 2px 10px rgba(0,0,0,.9); }\n      body.custom-open #custom-sign{ opacity:1; }\n      #custom-charge{ position:fixed; z-index:5; width:74px; height:74px; margin:-37px 0 0 -37px;\n        border-radius:50%; border:2px solid rgba(255,215,130,.9); pointer-events:none; display:none;\n        box-shadow:0 0 26px rgba(255,200,100,.75), inset 0 0 22px rgba(255,200,100,.5); }\n      @media (max-width:640px){ #custom-moon{ width:52px; height:52px; top:5%; right:9%; } }\n\n      /* 两侧竖排诗句 + 金边画框 + 顶部灯串 */\n      #custom-side-l,#custom-side-r{ position:fixed; top:50%; transform:translateY(-50%); z-index:3;\n        writing-mode:vertical-rl; letter-spacing:.42em; pointer-events:none; opacity:0;\n        font-family:var(--font-cal); font-size:clamp(17px,2.7vw,31px); color:#ffd782; padding:18px 8px; background:linear-gradient(180deg,transparent,rgba(20,12,36,.42) 18%,rgba(20,12,36,.42) 82%,transparent); border-radius:999px;\n        text-shadow:0 0 14px rgba(255,180,80,.75),0 2px 8px rgba(0,0,0,.8); transition:opacity 1.6s ease; }\n      #custom-side-l{ left:12px; } #custom-side-r{ right:12px; }\n      body.custom-open #custom-side-l,body.custom-open #custom-side-r{ opacity:.92; }\n      #custom-frame{ position:fixed; inset:10px; z-index:3; pointer-events:none; opacity:0;\n        border:1px solid rgba(255,215,130,.4); border-radius:18px;\n        box-shadow:inset 0 0 0 4px rgba(0,0,0,.12), inset 0 0 60px rgba(255,180,80,.08);\n        transition:opacity 1.6s ease; }\n      body.custom-open #custom-frame{ opacity:1; }\n      #custom-frame i{ position:absolute; font-style:normal; color:#ffd782; font-size:18px;\n        text-shadow:0 0 10px rgba(255,180,80,.8); }\n      #custom-lights{ position:fixed; top:0; left:0; right:0; height:54px; z-index:3;\n        pointer-events:none; opacity:0; transition:opacity 1.6s ease; }\n      body.custom-open #custom-lights{ opacity:1; }\n      #custom-lights i{ position:absolute; top:0; width:9px; height:9px; border-radius:50%;\n        animation:customTwinkle 1.8s ease-in-out infinite alternate; }\n      @keyframes customTwinkle{ from{ filter:brightness(.75);} to{ filter:brightness(1.5);} }\n      #custom-hills{ position:fixed; left:0; right:0; bottom:0; height:15vh; z-index:1;\n        pointer-events:none; opacity:0; transition:opacity 1.6s ease;\n        background:\n          radial-gradient(60% 100% at 12% 115%, rgba(8,20,16,.92) 60%, transparent 61%),\n          radial-gradient(70% 110% at 88% 118%, rgba(6,16,22,.94) 60%, transparent 61%),\n          linear-gradient(180deg, transparent 30%, rgba(4,8,14,.9) 100%); }\n      body.custom-open #custom-hills{ opacity:1; }\n      @media (max-width:480px){ #custom-side-l,#custom-side-r{ font-size:16px; letter-spacing:.34em; }\n        #custom-side-l{ left:6px; } #custom-side-r{ right:6px; } #custom-frame{ inset:6px; } }\n\n" +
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
      "<p id=\"custom-device-time\" style=\"opacity:.65;font-size:13px\"></p>" +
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
      "        var dt = document.getElementById(\"custom-device-time\");\n" +
      "        if (dt) dt.textContent = \"当前设备时间：\" + new Date().toLocaleString(\"zh-CN\",{hour12:false});\n" +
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

    var coverSub = "专属定制 · " + code + " · 永久保存";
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
      "      /* 持续烟花层：开封后不断绽放，带拖尾光晕，偶尔心形 */\n      (function(){\n        var cv=document.createElement(\"canvas\"); cv.id=\"custom-fx\"; document.body.appendChild(cv);\n        var ctx=cv.getContext(\"2d\"), W=0,H=0,parts=[],started=false;\n        var COLORS=[\"#ffd782\",\"#ff8fab\",\"#8ec5ff\",\"#ffb35c\",\"#cdb4ff\",\"#8ef0b3\",\"#fff3d6\"];\n        function resize(){ W=cv.width=innerWidth; H=cv.height=innerHeight; }\n        addEventListener(\"resize\",resize); resize();\n        function burst(cx,cy,heart){\n          var col=COLORS[Math.floor(Math.random()*COLORS.length)], n=innerWidth<768?(heart?80:75):(heart?140:135);\n          for(var i=0;i<n;i++){\n            var vx,vy;\n            if(heart){\n              var t=Math.PI*2*i/n;\n              vx=16*Math.pow(Math.sin(t),3)/16*3.4;\n              vy=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16*3.4;\n              vx*=0.55+Math.random()*0.12; vy*=0.55+Math.random()*0.12;\n            }else{\n              var a=Math.random()*Math.PI*2, v=(0.25+Math.random()*0.75)*4.6;\n              vx=Math.cos(a)*v; vy=Math.sin(a)*v;\n            }\n            parts.push({x:cx,y:cy,vx:vx,vy:vy,life:0,max:55+Math.random()*45,col:col,r:1.4+Math.random()*1.9});\n          }\n        }\n        function loop(){\n          ctx.clearRect(0,0,W,H);\n          ctx.globalCompositeOperation=\"lighter\";\n          parts=parts.filter(function(p){ return p.life<p.max; });\n          parts.forEach(function(p){\n            p.x+=p.vx; p.y+=p.vy; p.vy+=0.035; p.vx*=0.986; p.vy*=0.99; p.life++;\n            var a=1-p.life/p.max;\n            ctx.globalAlpha=a*0.85; ctx.strokeStyle=p.col; ctx.lineWidth=p.r;\n            ctx.beginPath(); ctx.moveTo(p.x-p.vx*3.2,p.y-p.vy*3.2); ctx.lineTo(p.x,p.y); ctx.stroke();\n            ctx.globalAlpha=a; ctx.fillStyle=p.col;\n            ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7); ctx.fill();\n          });\n          ctx.globalAlpha=1;\n          requestAnimationFrame(loop);\n        }\n        function start(){\n          if(started) return; started=true; loop();\n          burst(W*0.3,H*0.3,false); burst(W*0.72,H*0.24,false);\n          setTimeout(function(){ burst(W*0.5,H*0.34,true); },1400);\n          setInterval(function(){\n            burst(W*(0.15+Math.random()*0.7),H*(0.14+Math.random()*0.4),Math.random()<0.18);\n            if(Math.random()<0.8) setTimeout(function(){\n              burst(W*(0.15+Math.random()*0.7),H*(0.14+Math.random()*0.4),false);\n            },350);\n          },1150);\n        }\n        window.__customMegaBurst=function(x,y,scale){ start(); for(var k=0;k<3;k++) burst(x+(Math.random()-0.5)*130*scale,y+(Math.random()-0.5)*90*scale,k===1); burst(x,y,true); };\n        var ob=document.getElementById(\"openBtn\");\n        if(ob) ob.addEventListener(\"click\",function(){ setTimeout(start,650); });\n        document.addEventListener(\"pointerdown\",function(){\n          var st=document.getElementById(\"stage\");\n          if(st && getComputedStyle(st).display!==\"none\") start();\n        });\n      })();\n" +
      "\n      /* 两侧诗句/画框/灯串/远山：开封后浮现 */\n      (function(){\n        var COUPLETS={\n          christmas:[\"平安夜里星河璀璨\",\"圣诞钟声为你而鸣\"],\n          birthday:[\"岁岁年年皆如愿\",\"朝朝暮暮有人陪\"],\n          newyear:[\"烟火向星辰\",\"所愿皆成真\"],\n          valentine:[\"山有木兮木有枝\",\"心悦君兮君不知\"],\n          qixi:[\"金风玉露一相逢\",\"便胜却人间无数\"],\n          midautumn:[\"但愿人长久\",\"千里共婵娟\"],\n          mothers:[\"慈母手中线\",\"游子身上衣\"],\n          fathers:[\"父爱如山深沉\",\"岁月静好安康\"],\n          teacher:[\"桃李不言\",\"下自成蹊\"],\n          graduation:[\"莫愁前路无知己\",\"天下谁人不识君\"],\n          proposal:[\"执子之手\",\"与子偕老\"],\n          confession:[\"只愿君心似我心\",\"定不负相思意\"]\n        };\n        var fest=(window.__CUSTOM__&&window.__CUSTOM__.fest)||\"christmas\";\n        var pair=COUPLETS[fest]||COUPLETS.newyear;\n        function el(id,html){ var d=document.createElement(\"div\"); d.id=id; if(html)d.innerHTML=html; document.body.appendChild(d); return d; }\n        el(\"custom-side-l\").textContent=pair[0];\n        el(\"custom-side-r\").textContent=pair[1];\n        el(\"custom-frame\",'<i style=\"left:8px;top:4px\">❖</i><i style=\"right:8px;top:4px\">❖</i><i style=\"left:8px;bottom:4px\">❖</i><i style=\"right:8px;bottom:4px\">❖</i>');\n        el(\"custom-hills\");\n        var lights=el(\"custom-lights\"), cols=[\"#ffd782\",\"#ff8fab\",\"#8ec5ff\",\"#8ef0b3\",\"#ffb35c\"];\n        for(var i=0;i<26;i++){\n          var b=document.createElement(\"i\"), x=i/25*100;\n          b.style.left=\"calc(\"+x+\"% - 4px)\";\n          b.style.top=(6+Math.sin(i/25*Math.PI)*26+((i%2)*7))+\"px\";\n          b.style.background=cols[i%cols.length];\n          b.style.boxShadow=\"0 0 12px 3px \"+cols[i%cols.length];\n          b.style.animationDelay=(i*0.13)+\"s\";\n          lights.appendChild(b);\n        }\n        function open(){ document.body.classList.add(\"custom-open\"); }\n        var ob=document.getElementById(\"openBtn\");\n        if(ob) ob.addEventListener(\"click\",function(){ setTimeout(open,500); });\n        document.addEventListener(\"pointerdown\",function(){\n          var st=document.getElementById(\"stage\");\n          if(st && getComputedStyle(st).display!==\"none\") open();\n        });\n      })();\n" +
      "      /* 全套场景：氛围粒子/月亮/天际线/节日装饰/长按大烟花/落款 */\n      (function(){\n        var fest=(window.__CUSTOM__&&window.__CUSTOM__.fest)||\"christmas\";\n        function el(id,cls,html){ var d=document.createElement(\"div\"); if(id)d.id=id; if(cls)d.className=cls;\n          if(html)d.innerHTML=html; document.body.appendChild(d); return d; }\n        el(\"custom-moon\"); el(\"custom-skyline\");\n        var sign=el(\"custom-sign\");\n        var d=new Date();\n        sign.textContent=\"— 愿这场烟花，替我说完所有祝福 · \"+d.getFullYear()+\".\"+(d.getMonth()+1)+\".\"+d.getDate()+\" —\";\n        /* 节日装饰 */\n        if(fest===\"christmas\"||fest===\"newyear\"){\n          [3,88].forEach(function(left,i){\n            var t=el(\"\",\"custom-tree\");\n            t.style.left=left+\"%\";\n            var h=i?210:260;\n            t.innerHTML='<svg width=\"'+(h*0.62)+'\" height=\"'+h+'\" viewBox=\"0 0 100 160\">'\n              +'<polygon points=\"50,0 78,52 22,52\" fill=\"#0e3d26\"/>'\n              +'<polygon points=\"50,34 86,96 14,96\" fill=\"#0a3320\"/>'\n              +'<polygon points=\"50,72 94,140 6,140\" fill=\"#072a1a\"/>'\n              +'<rect x=\"44\" y=\"140\" width=\"12\" height=\"18\" fill=\"#3a2415\"/>'\n              +'<circle cx=\"50\" cy=\"8\" r=\"5\" fill=\"#ffd782\"/>'\n              +[26,40,58,72,34,66,48].map(function(x,j){\n                  var cols=[\"#ffd782\",\"#ff8fab\",\"#8ec5ff\",\"#ffb35c\"];\n                  return '<circle cx=\"'+x+'\" cy=\"'+(38+j*15)+'\" r=\"3.2\" fill=\"'+cols[j%4]+'\"/>';\n                }).join(\"\")+'</svg>';\n          });\n        }\n        if(fest===\"newyear\"){\n          [10,24,68,82].forEach(function(left,i){\n            var l=el(\"\",\"custom-lantern\",'<div class=\"body\">福</div>');\n            l.style.left=left+\"%\"; l.style.animationDelay=(i*0.7)+\"s\";\n          });\n        }\n        if(fest===\"birthday\"||fest===\"valentine\"||fest===\"qixi\"||fest===\"proposal\"||fest===\"confession\"){\n          var heart=(fest!==\"birthday\");\n          for(var i=0;i<9;i++){\n            var b=el(\"\",\"custom-rise\");\n            var cols=[\"#ff8fab\",\"#ffd782\",\"#8ec5ff\",\"#cdb4ff\",\"#ffb35c\"];\n            var c=cols[i%cols.length], sz=heart?22+((i*7)%16):34+((i*11)%22);\n            b.style.left=(4+i*11)+\"%\";\n            b.style.animationDuration=(13+(i%5)*3.5)+\"s\";\n            b.style.animationDelay=(-i*2.3)+\"s\";\n            b.innerHTML=heart\n              ? '<svg width=\"'+sz+'\" height=\"'+sz+'\" viewBox=\"0 0 24 24\"><path d=\"M12 21s-7.5-4.9-10-9.3C.4 8.6 2.4 5 5.7 5c2 0 3.4 1.1 4.3 2.4h4C15 6.1 16.4 5 18.4 5c3.3 0 5.3 3.6 3.6 6.7C19.5 16.1 12 21 12 21z\" fill=\"'+c+'\" opacity=\"0.85\" transform=\"scale(0.92) translate(1,0)\"/></svg>'\n              : '<svg width=\"'+sz+'\" height=\"'+(sz*1.35)+'\" viewBox=\"0 0 40 54\"><ellipse cx=\"20\" cy=\"18\" rx=\"17\" ry=\"18\" fill=\"'+c+'\" opacity=\"0.88\"/><path d=\"M20 36 q-4 8 0 16\" stroke=\"'+c+'\" fill=\"none\" stroke-width=\"1.6\"/></svg>';\n          }\n        }\n        /* 氛围粒子：雪/花瓣/光尘 + 流星 */\n        var cv=document.createElement(\"canvas\"); cv.id=\"custom-ambient\"; document.body.appendChild(cv);\n        var ctx=cv.getContext(\"2d\"), W=0,H=0;\n        function resize(){ W=cv.width=innerWidth; H=cv.height=innerHeight; }\n        addEventListener(\"resize\",resize); resize();\n        var kind=(fest===\"christmas\"||fest===\"newyear\")?\"snow\":\n                 (fest===\"mothers\"||fest===\"valentine\"||fest===\"confession\")?\"petal\":\"dust\";\n        var ps=[];\n        for(var i=0;i<(innerWidth<768?55:130);i++) ps.push({x:Math.random(),y:Math.random(),r:0.8+Math.random()*2.6,\n          vy:0.0006+Math.random()*0.0016,vx:(Math.random()-0.5)*0.0005,ph:Math.random()*7});\n        var meteors=[];\n        function meteor(){ meteors.push({x:0.15+Math.random()*0.7,y:Math.random()*0.25,life:0}); }\n        setInterval(function(){ if(Math.random()<0.75) meteor(); },4200);\n        var t0=performance.now();\n        function loop(now){\n          var t=(now-t0)/1000;\n          ctx.clearRect(0,0,W,H);\n          ps.forEach(function(p){\n            p.y+=p.vy*(kind===\"dust\"?-0.7:1); p.x+=p.vx+Math.sin(t*1.4+p.ph)*0.00035;\n            if(p.y>1.02){p.y=-0.02;p.x=Math.random();}\n            if(p.y<-0.02){p.y=1.02;p.x=Math.random();}\n            if(p.x>1.02)p.x=-0.02; if(p.x<-0.02)p.x=1.02;\n            var x=p.x*W,y=p.y*H;\n            if(kind===\"petal\"){\n              ctx.save(); ctx.translate(x,y); ctx.rotate(t+p.ph);\n              ctx.fillStyle=\"rgba(255,170,200,.75)\";\n              ctx.beginPath(); ctx.ellipse(0,0,p.r*2.1,p.r*1.15,0,0,7); ctx.fill(); ctx.restore();\n            }else{\n              ctx.globalAlpha=kind===\"snow\"?0.85:0.55+0.4*Math.sin(t*2+p.ph);\n              ctx.fillStyle=kind===\"snow\"?\"#ffffff\":\"#ffd782\";\n              ctx.beginPath(); ctx.arc(x,y,p.r,0,7); ctx.fill(); ctx.globalAlpha=1;\n            }\n          });\n          meteors=meteors.filter(function(m){ return m.life<55; });\n          meteors.forEach(function(m){\n            m.life++; var x=(m.x+m.life*0.011)*W, y=(m.y+m.life*0.006)*H;\n            var g=ctx.createLinearGradient(x,y,x-130,y-72);\n            g.addColorStop(0,\"rgba(255,255,255,.95)\"); g.addColorStop(1,\"rgba(255,255,255,0)\");\n            ctx.strokeStyle=g; ctx.lineWidth=2.4; ctx.lineCap=\"round\";\n            ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-130,y-72); ctx.stroke();\n          });\n          requestAnimationFrame(loop);\n        }\n        requestAnimationFrame(loop);\n        /* 长按蓄力大烟花 */\n        var charge=el(\"custom-charge\"), pressT=0,px=0,py=0,timer=null;\n        document.addEventListener(\"pointerdown\",function(e){\n          if(e.target.closest(\"button\")) return;\n          pressT=Date.now(); px=e.clientX; py=e.clientY;\n          timer=setTimeout(function(){\n            charge.style.display=\"block\"; charge.style.left=px+\"px\"; charge.style.top=py+\"px\";\n            charge.animate([{transform:\"scale(.4)\",opacity:.5},{transform:\"scale(1.25)\",opacity:1}],\n              {duration:900,iterations:Infinity,direction:\"alternate\"});\n          },420);\n        });\n        document.addEventListener(\"pointerup\",function(e){\n          clearTimeout(timer); charge.style.display=\"none\";\n          var held=Date.now()-pressT;\n          if(held>420 && window.__customMegaBurst) window.__customMegaBurst(e.clientX,e.clientY,Math.min(2.6,held/650));\n        });\n        /* 开封触发：加载即浮现装饰，点开后全开 */\n        function open(){ document.body.classList.add(\"custom-open\"); }\n        setTimeout(open,900);\n        var ob=document.getElementById(\"openBtn\");\n        if(ob) ob.addEventListener(\"click\",function(){ setTimeout(open,350); });\n      })();\n" +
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
