/* Outerfields AI water widget.
 * Embed:
 *   <div data-ai-water></div>
 *   <script src="https://aaron-outerfields.github.io/ai-water-widget/widget.js" async></script>
 * Options on the div: data-theme="dark|light" (default dark), data-src="custom usage.json URL".
 */
(function () {
  var script = document.currentScript;
  var base = script && script.src ? script.src : location.href;
  var DEFAULT_SRC = new URL("data/usage.json", base).href;

  var CSS = [
    ":host{all:initial;display:block;--bg:#1E1E1E;--panel:#2A2A2A;--ink:#FFFFFF;--muted:#B9B6A3;--sand:#D6D1B1;--accent:#DABFFF;--hot:#F45126;--line:rgba(214,209,177,.18)}",
    ":host([data-theme=light]){--bg:#F7F5EC;--panel:#EFEBDA;--ink:#1E1E1E;--muted:#6B717E;--sand:#8C8462;--accent:#7A4FD0;--hot:#F45126;--line:rgba(30,30,30,.12)}",
    ".card{box-sizing:border-box;width:100%;background:var(--bg);color:var(--ink);border-radius:18px;padding:28px;font-family:'Inter',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;line-height:1.45;position:relative;overflow:hidden}",
    ".eyebrow{display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--sand);font-weight:600}",
    ".live{width:8px;height:8px;border-radius:50%;background:var(--hot);box-shadow:0 0 0 0 rgba(244,81,38,.6);animation:pulse 2s infinite}",
    "@keyframes pulse{0%{box-shadow:0 0 0 0 rgba(244,81,38,.55)}70%{box-shadow:0 0 0 9px rgba(244,81,38,0)}100%{box-shadow:0 0 0 0 rgba(244,81,38,0)}}",
    ".hero{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 18px;margin:14px 0 4px}",
    ".big{font-size:clamp(44px,9vw,72px);font-weight:700;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}",
    ".big small{font-size:.4em;font-weight:600;margin-left:6px;color:var(--sand);letter-spacing:0}",
    ".sub{font-size:15px;color:var(--muted);padding-bottom:6px}",
    ".compare{font-size:16px;margin:10px 0 22px}",
    ".compare b{color:var(--accent);font-weight:600}",
    ".chart{display:flex;align-items:flex-end;gap:8px;height:120px;border-bottom:1px solid var(--line);padding-top:8px}",
    ".col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}",
    ".bar{width:100%;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--accent),rgba(218,191,255,.35));transform-origin:bottom;transform:scaleY(0);transition:transform .9s cubic-bezier(.2,.8,.2,1)}",
    ":host([data-theme=light]) .bar{background:linear-gradient(180deg,var(--accent),rgba(122,79,208,.35))}",
    ".col.now .bar{background:linear-gradient(180deg,var(--hot),rgba(244,81,38,.35))}",
    ".val{font-size:11px;color:var(--muted);margin-bottom:4px;font-variant-numeric:tabular-nums;white-space:nowrap}",
    ".labels{display:flex;gap:8px;margin-top:6px}",
    ".labels span{flex:1;text-align:center;font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.06em}",
    ".totals{display:flex;flex-wrap:wrap;gap:8px 28px;margin-top:18px;font-size:14px;color:var(--muted)}",
    ".totals b{color:var(--ink);font-weight:600}",
    "details{margin-top:18px;border-top:1px solid var(--line);padding-top:14px;font-size:13px;color:var(--muted)}",
    "summary{cursor:pointer;color:var(--sand);font-weight:600;list-style:none}",
    "summary::-webkit-details-marker{display:none}",
    "summary:after{content:' +'}details[open] summary:after{content:' \\2212'}",
    "details p{margin:10px 0 0}",
    ".foot{margin-top:14px;font-size:12px;color:var(--muted)}",
    ".err{color:var(--muted);font-size:14px}",
    "@media (max-width:480px){.card{padding:20px}.chart{gap:5px}.val{font-size:10px}}",
    "@media (prefers-reduced-motion:reduce){.bar{transition:none}.live{animation:none}}"
  ].join("");

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var L_PER_GAL = 3.78541;

  function fmt(n, d) {
    return Number(n).toLocaleString("en-US", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 90) return "just now";
    if (s < 5400) return Math.round(s / 60) + " minutes ago";
    if (s < 129600) return Math.round(s / 3600) + " hours ago";
    return Math.round(s / 86400) + " days ago";
  }
  function showers(l) {
    var n = l / 65; // an 8-minute shower at 2.1 gallons per minute is about 65 L
    if (n < 1) return "less than one shower";
    var r = Math.round(n);
    return r === 1 ? "about one shower" : "about " + fmt(r) + " showers";
  }
  function countUp(el, to, d) {
    var start = null, dur = 1100;
    if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = fmt(to, d); return; }
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * e, d);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function render(host, data) {
    var root = host.shadowRoot;
    var months = data.months.slice(-6);
    var cur = data.months[data.months.length - 1];
    var now = new Date();
    var curKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    var isCurrent = cur.month === curKey;
    var mName = MONTHS[parseInt(cur.month.slice(5), 10) - 1];
    var max = Math.max.apply(null, months.map(function (m) { return m.liters; })) || 1;
    var bottles = Math.round(cur.liters / 0.5);

    var cols = months.map(function (m) {
      var h = Math.max(2, (m.liters / max) * 100);
      return '<div class="col' + (m.month === cur.month ? " now" : "") + '"><div class="val">' + fmt(m.liters) + ' L</div><div class="bar" style="height:' + h + '%"></div></div>';
    }).join("");
    var labels = months.map(function (m) { return "<span>" + MONTHS[parseInt(m.month.slice(5), 10) - 1] + "</span>"; }).join("");

    root.innerHTML = "<style>" + CSS + "</style>" +
      '<div class="card" role="region" aria-label="Water used by our AI this month">' +
      '<div class="eyebrow"><span class="live" aria-hidden="true"></span>Our AI water footprint</div>' +
      '<div class="hero"><div class="big"><span class="n">0</span><small>liters</small></div>' +
      '<div class="sub">' + (isCurrent ? mName + " so far" : "in " + mName) + " · " + fmt(cur.liters / L_PER_GAL, 1) + " gallons</div></div>" +
      '<div class="compare">That is about <b>' + fmt(bottles) + " bottles of water</b>, or " + showers(cur.liters) + ".</div>" +
      '<div class="chart" aria-hidden="true">' + cols + '</div><div class="labels" aria-hidden="true">' + labels + "</div>" +
      '<div class="totals"><span>Since ' + MONTHS[parseInt(data.months[0].month.slice(5), 10) - 1] + " " + data.months[0].month.slice(0, 4) + " <b>" + fmt(data.total_liters) + " L</b></span>" +
      "<span>Electricity <b>" + fmt(data.total_kwh) + " kWh</b></span>" +
      "<span>Requests this month <b>" + fmt(cur.requests) + "</b></span></div>" +
      "<details><summary>How we calculate this</summary>" +
      "<p>We count every Claude Code request our team makes, token by token, straight from each computer's usage logs.Each token is converted to electricity using public research from Epoch AI. Electricity is converted to water using Google's published data center cooling figure plus the US average water used to generate power, about " + fmt(data.liters_per_kwh, 1) + " liters per kWh in total.</p>" +
      "<p>Anthropic does not publish water figures per request, so this is a careful estimate. Scope covers " + data.scope + ". Chat conversations in the Claude app are not counted yet, because Anthropic does not offer usage data for them on our plan.</p></details>" +
      '<div class="foot">Updated ' + ago(data.updated_at) + " from live usage data.</div></div>";

    countUp(root.querySelector(".n"), cur.liters, cur.liters < 100 ? 1 : 0);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.querySelectorAll(".bar").forEach(function (b) { b.style.transform = "scaleY(1)"; });
      });
    });
  }

  function mount(host) {
    if (host.__aiWater) return;
    host.__aiWater = true;
    if (!host.getAttribute("data-theme")) host.setAttribute("data-theme", "dark");
    host.attachShadow({ mode: "open" }).innerHTML = "<style>" + CSS + '</style><div class="card"><div class="err">Loading water data…</div></div>';
    var src = host.getAttribute("data-src") || DEFAULT_SRC;
    fetch(src + (src.indexOf("?") < 0 ? "?" : "&") + "t=" + Math.floor(Date.now() / 300000), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { if (!d.months || !d.months.length) throw new Error("empty"); render(host, d); })
      .catch(function () {
        host.shadowRoot.querySelector(".card").innerHTML = '<div class="err">Water data is unavailable right now.</div>';
      });
  }

  function init() { document.querySelectorAll("[data-ai-water]").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
