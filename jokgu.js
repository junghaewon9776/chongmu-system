// ============================================================================
// ⚽ 족구 경기 기록장 — 행사(단체)마다 /evtData/{행사}/Jokgu
//   cfg:{fee}  mems:{k:{nm, guest, gone, ord}}  games:{k:{dt, no, a:[k], b:[k], win:"a"|"b", fee, at, by, paid:{k:true}}}
//   진 팀의 회원(손님 빼고)만 fee 원씩 낼 돈. 손님은 같이 뛰어도 안 냄. 팀은 3:3 / 4:4 자유
// ============================================================================
var JG = { evt: null, d: null, ref: null }, JG_TAB = "today", JG_PER = "month", JG_SORT = "rate";
var JG_DT = null, JG_PRES = null, JG_A = null, JG_B = null;   // 오늘 날짜 · 나온 사람 · 지금 팀 (이 기기에 기억)

function _jgHas(){   // 행사 '사용 모듈'에 족구가 켜져 있거나 이름에 「족구」
  if(typeof CUR_EVT === "undefined" || !CUR_EVT) return false;
  var m = CUR_EVT.modules; if(typeof m === "string") m = m.split(",").map(function(s){ return s.trim(); });
  return (m || []).indexOf("jokgu") >= 0 || /족구/.test(String(CUR_EVT.nm || ""));
}
function _jgPath(){ return "/evtData/" + CUR_EVT.evtId + "/Jokgu"; }
function _jgLoad(){
  if(!CUR_EVT) return;
  if(JG.evt === CUR_EVT.evtId && JG.ref) return;
  if(JG.ref) JG.ref.off();
  JG.evt = CUR_EVT.evtId; JG.d = null; JG.ref = fbDb.ref(_jgPath());
  JG.ref.on("value", function(s){ JG.d = s.val() || {}; if(CTAB === "jokgu") draw(); }, function(e){ JG.d = {}; toast("족구 기록을 못 읽었어요: " + e.message, true); });
  // 이 기기에 기억해 둔 오늘 판
  try { var sv = JSON.parse(localStorage.getItem("chongmu_jg_" + JG.evt) || "{}"); JG_DT = sv.dt === today() ? sv.dt : today(); JG_PRES = sv.dt === today() ? (sv.p || {}) : {}; JG_A = sv.dt === today() ? (sv.a || []) : []; JG_B = sv.dt === today() ? (sv.b || []) : []; } catch(e){ JG_DT = today(); JG_PRES = {}; JG_A = []; JG_B = []; }
}
function _jgKeep(){ try { localStorage.setItem("chongmu_jg_" + JG.evt, JSON.stringify({ dt: JG_DT, p: JG_PRES, a: JG_A, b: JG_B })); } catch(e){} }
function _jgArr(o){ return Object.keys(o || {}).map(function(k){ return Object.assign({ _k: k }, o[k]); }); }
function _jgMems(all){ return _jgArr((JG.d || {}).mems).filter(function(m){ return all || !m.gone; }).sort(function(a, b){ return (!!a.guest - !!b.guest) || ((a.ord || 999) - (b.ord || 999)) || String(a.nm).localeCompare(String(b.nm)); }); }
function _jgNm(k){ var m = ((JG.d || {}).mems || {})[k]; return m ? m.nm + (m.guest ? "(손님)" : "") : "?"; }
function _jgGuest(k){ var m = ((JG.d || {}).mems || {})[k]; return !!(m && m.guest); }
function _jgFee(){ return Number(((JG.d || {}).cfg || {}).fee) || 1000; }
function _jgGames(){ return _jgArr((JG.d || {}).games).sort(function(a, b){ return String(a.dt).localeCompare(String(b.dt)) || (a.no || 0) - (b.no || 0) || String(a.at || "").localeCompare(String(b.at || "")); }); }
function _jgLosers(g){ return g.win === "a" ? (g.b || []) : g.win === "b" ? (g.a || []) : []; }
function _jgPayers(g){ return _jgLosers(g).filter(function(k){ return !_jgGuest(k); }); }
// 사람별 기록 (기간: month / year / all)
function _jgStats(per){
  var t = today(), from = per === "month" ? t.slice(0, 7) : per === "year" ? t.slice(0, 4) : "", S = {};
  _jgGames().forEach(function(g){ if(from && String(g.dt).indexOf(from) !== 0) return;
    var put = function(k, won){ var s = S[k] = S[k] || { k: k, n: 0, w: 0, l: 0, owe: 0, paid: 0 }; s.n++; if(won) s.w++; else s.l++; };
    (g.a || []).forEach(function(k){ put(k, g.win === "a"); }); (g.b || []).forEach(function(k){ put(k, g.win === "b"); });
    _jgPayers(g).forEach(function(k){ var f = Number(g.fee) || _jgFee(); S[k].owe += f; if((g.paid || {})[k]) S[k].paid += f; }); });
  return S;
}
function _jgRate(s){ return s && s.n ? s.w / s.n : 0; }

function dJokgu(){
  if(!_jgHas()) return '<div class="card"><div class="empty2">⚽ 이 행사는 족구 기록을 안 써요 — 행사관리 › 사용 모듈에서 「⚽ 족구 기록」을 켜 주세요</div></div>';
  _jgLoad();
  if(!JG.d) return '<div class="card"><div class="empty2">📡 족구 기록 불러오는 중...</div></div>';
  var tb = function(k, l){ var on = JG_TAB === k; return '<button onclick="JG_TAB=\'' + k + '\';draw()" style="border:none;border-radius:8px;padding:8px 12px;font-size:14px;font-weight:800;cursor:pointer;background:' + (on ? "#15803d" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + '">' + l + '</button>'; };
  var h = '<div class="card" style="padding:12px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:17px;flex:1;min-width:150px">⚽ ' + esc(CUR_EVT.nm || "족구") + ' 기록</b>'
    + tb("today", "🏐 오늘 경기") + tb("stat", "📊 사람별") + tb("log", "📒 경기 기록") + tb("mem", "👥 회원") + '</div>';
  if(!_jgMems().length && JG_TAB !== "mem") h += '<div style="background:#fff7ed;border:2px solid #fdba74;border-radius:10px;padding:12px;margin-bottom:10px;font-size:14px">먼저 <b>👥 회원</b>에서 회원 이름을 넣어 주세요. 손님은 경기 날 바로 추가할 수 있어요.</div>';
  if(JG_TAB === "stat") h += _jgStatView(); else if(JG_TAB === "log") h += _jgLogView(); else if(JG_TAB === "mem") h += _jgMemView(); else h += _jgTodayView();
  return h + '</div>';
}

// ───── 🏐 오늘 경기 ─────
function _jgTodayView(){
  var M = _jgMems(), S = _jgStats("all"), fee = _jgFee();
  var inA = function(k){ return JG_A.indexOf(k) >= 0; }, inB = function(k){ return JG_B.indexOf(k) >= 0; };
  var h = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:14px"><b>📅</b><input type="date" value="' + esc(JG_DT) + '" onchange="JG_DT=this.value;_jgKeep();draw()" style="padding:5px;font-weight:700"> <span class="mut" style="font-size:12px">진 팀 회원 1명당 ' + fm(fee) + '원 · 손님은 안 내요</span></div>';
  // 지금 팀
  var team = function(L, nm, col, bg){ return '<div style="flex:1;min-width:140px;border:3px solid ' + col + ';border-radius:10px;padding:8px;background:' + bg + '"><div style="font-weight:900;color:' + col + ';margin-bottom:4px">' + nm + ' <span style="font-size:12px">' + L.length + '명</span></div>'
    + (L.length ? L.map(function(k){ var s = S[k]; return '<div style="font-size:15px;font-weight:800;padding:2px 0">' + esc(_jgNm(k)) + ' <span style="font-size:11px;color:#475569;font-weight:600">' + (s && s.n ? Math.round(_jgRate(s) * 100) + '%' : '') + '</span></div>'; }).join('') : '<div class="mut" style="font-size:12px">아래에서 사람을 눌러 넣어요</div>') + '</div>'; };
  var nA = JG_A.length, nB = JG_B.length, ok = nA && nB && nA === nB;
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' + team(JG_A, "🔵 A팀", "#1d4ed8", "#eff6ff") + team(JG_B, "🔴 B팀", "#b91c1c", "#fef2f2") + '</div>';
  if(nA && nB && nA !== nB) h += '<div style="color:#b45309;font-weight:700;font-size:13px;margin-top:4px">⚠ 두 팀 인원이 달라요 (' + nA + ' : ' + nB + ')</div>';
  h += '<div style="display:flex;gap:8px;margin:10px 0"><button class="btn" ' + (ok ? '' : 'disabled ') + 'style="flex:1;background:' + (ok ? "#1d4ed8" : "#94a3b8") + ';color:#fff;font-weight:900;font-size:16px;padding:12px" onclick="_jgWin(\'a\')">🔵 A팀 승</button><button class="btn" ' + (ok ? '' : 'disabled ') + 'style="flex:1;background:' + (ok ? "#b91c1c" : "#94a3b8") + ';color:#fff;font-weight:900;font-size:16px;padding:12px" onclick="_jgWin(\'b\')">🔴 B팀 승</button></div>';
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-s" style="background:#7c3aed;color:#fff;font-weight:800" onclick="_jgSplit(\'rand\')">🎲 랜덤 나누기</button><button class="btn btn-s" style="background:#0f766e;color:#fff;font-weight:800" onclick="_jgSplit(\'bal\')">⚖ 승률 맞춰 나누기</button><button class="btn btn-s" style="background:#334155;color:#fff;font-weight:800" onclick="_jgSwapAB()">↔ 팀 바꾸기</button><button class="btn btn-s" style="background:#64748b;color:#fff;font-weight:800" onclick="JG_A=[];JG_B=[];_jgKeep();draw()">비우기</button></div>';
  // 나온 사람 고르기: 한 번 누르면 나옴, 나온 사람 누르면 없음→A→B→빼기
  h += '<div style="font-weight:800;font-size:14px;margin:6px 0 4px">오늘 나온 사람 <span class="mut" style="font-weight:600;font-size:12px">이름 누르기: 나옴 → A팀 → B팀 → 빼기</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">';
  M.forEach(function(m){ var k = m._k, p = !!JG_PRES[k], a = inA(k), b = inB(k);
    var bg = a ? "#1d4ed8" : b ? "#b91c1c" : p ? "#0f172a" : "#fff", co = (a || b || p) ? "#fff" : "#334155", bd = a ? "#1d4ed8" : b ? "#b91c1c" : p ? "#0f172a" : "#cbd5e1";
    h += '<button onclick="_jgTap(\'' + k + '\')" style="border:2px solid ' + bd + ';background:' + bg + ';color:' + co + ';border-radius:20px;padding:6px 12px;font-size:14px;font-weight:800;cursor:pointer">' + (a ? "🔵 " : b ? "🔴 " : p ? "✔ " : "") + esc(m.nm) + (m.guest ? ' <span style="font-size:11px;opacity:.8">손님</span>' : '') + '</button>'; });
  h += '<button onclick="_jgAddGuest()" style="border:2px dashed #94a3b8;background:#f8fafc;color:#334155;border-radius:20px;padding:6px 12px;font-size:14px;font-weight:800;cursor:pointer">＋ 손님</button></div>';
  // 오늘 결과
  var G = _jgGames().filter(function(g){ return g.dt === JG_DT; });
  h += '<div style="display:flex;align-items:center;gap:6px;margin:16px 0 6px"><b style="font-size:15px;flex:1">📋 ' + esc(JG_DT) + ' 결과 (' + G.length + '게임)</b>' + (G.length ? '<button class="btn btn-s" style="background:#facc15;color:#111;font-weight:900" onclick="_jgCopyDay()">📋 카톡 복사</button>' : '') + '</div>';
  if(!G.length) h += '<div class="mut" style="font-size:13px">아직 오늘 게임이 없어요</div>';
  G.slice().reverse().forEach(function(g){ h += _jgGameCard(g); });
  return h;
}
function _jgGameCard(g){
  var w = g.win, nmL = function(L, win){ return L.map(function(k){ return '<span style="font-weight:' + (win ? 900 : 600) + '">' + esc(_jgNm(k)) + '</span>'; }).join(' · '); };
  var pay = _jgPayers(g), f = Number(g.fee) || _jgFee();
  var h = '<div style="border:1px solid #cbd5e1;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fff"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b style="font-size:14px">' + (g.no || "") + '게임</b><span style="font-size:13px;font-weight:800;color:' + (w === "a" ? "#1d4ed8" : "#b91c1c") + '">' + (w === "a" ? "🔵 A팀 승" : "🔴 B팀 승") + '</span><span style="flex:1"></span>'
    + '<button class="btn btn-s" style="background:#475569;color:#fff" onclick="_jgReuse(\'' + g._k + '\')" title="이 팀 그대로 다음 게임">↺ 이 팀으로</button><button class="btn btn-s" style="background:#b91c1c;color:#fff" onclick="_jgDel(\'' + g._k + '\')">🗑</button></div>';
  h += '<div style="font-size:13.5px;margin-top:3px;line-height:1.6"><span style="color:#1d4ed8;font-weight:800">A</span> ' + nmL(g.a || [], w === "a") + '<br><span style="color:#b91c1c;font-weight:800">B</span> ' + nmL(g.b || [], w === "b") + '</div>';
  if(pay.length) h += '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:5px;font-size:12.5px"><span class="mut">낼 돈 ' + fm(f) + '원 · 받으면 눌러요:</span>' + pay.map(function(k){ var pd = !!(g.paid || {})[k]; return '<button onclick="_jgPaid(\'' + g._k + '\',\'' + k + '\')" style="border:2px solid ' + (pd ? "#15803d" : "#dc2626") + ';background:' + (pd ? "#15803d" : "#fff") + ';color:' + (pd ? "#fff" : "#dc2626") + ';border-radius:14px;padding:3px 9px;font-size:12.5px;font-weight:800;cursor:pointer">' + (pd ? "✅ " : "") + esc(_jgNm(k)) + '</button>'; }).join('') + '</div>';
  return h + '</div>';
}
function _jgTap(k){
  var a = JG_A.indexOf(k), b = JG_B.indexOf(k);
  if(a >= 0){ JG_A.splice(a, 1); JG_B.push(k); }
  else if(b >= 0){ JG_B.splice(b, 1); delete JG_PRES[k]; }
  else if(JG_PRES[k]) JG_A.push(k);
  else JG_PRES[k] = 1;
  _jgKeep(); draw();
}
function _jgSplit(how){
  var P = Object.keys(JG_PRES).filter(function(k){ return ((JG.d || {}).mems || {})[k]; });
  JG_A.concat(JG_B).forEach(function(k){ if(P.indexOf(k) < 0) P.push(k); });
  if(P.length < 2) return toast("나온 사람을 2명 이상 골라 주세요", true);
  var n = Math.floor(P.length / 2);
  if(how === "rand"){ for(var i = P.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = P[i]; P[i] = P[j]; P[j] = t; } JG_A = P.slice(0, n); JG_B = P.slice(n, n * 2); }
  else {   // 승률 높은 순으로 지그재그 (1·4·5·8 / 2·3·6·7)
    var S = _jgStats("all"); P.sort(function(a, b){ return _jgRate(S[b]) - _jgRate(S[a]) || Math.random() - .5; }); JG_A = []; JG_B = [];
    P.slice(0, n * 2).forEach(function(k, i){ ((i % 4 === 0 || i % 4 === 3) ? JG_A : JG_B).push(k); });
  }
  var rest = P.slice(n * 2); _jgKeep(); draw();
  if(rest.length) toast("홀수라 " + rest.map(_jgNm).join(", ") + " 님은 이번 게임 쉬어요");
}
function _jgSwapAB(){ var t = JG_A; JG_A = JG_B; JG_B = t; _jgKeep(); draw(); }
function _jgWin(w){
  if(!JG_A.length || JG_A.length !== JG_B.length) return toast("두 팀 인원을 맞춰 주세요", true);
  var G = _jgGames().filter(function(g){ return g.dt === JG_DT; }), no = G.reduce(function(m, g){ return Math.max(m, g.no || 0); }, 0) + 1;
  var g = { dt: JG_DT, no: no, a: JG_A.slice(), b: JG_B.slice(), win: w, fee: _jgFee(), at: new Date().toISOString(), by: (typeof ME !== "undefined" && ME && ME.id) || "" };
  JG.ref.child("games").push(g).then(function(){
    var L = _jgLosers(g).filter(function(k){ return !_jgGuest(k); });
    toast(no + "게임 " + (w === "a" ? "A팀" : "B팀") + " 승 — " + (L.length ? L.map(_jgNm).join(", ") + " " + fm(g.fee) + "원씩" : "낼 사람 없음(손님)"));
  }).catch(function(e){ toast("저장 실패: " + e.message, true); });
}
function _jgReuse(k){ var g = ((JG.d || {}).games || {})[k]; if(!g) return; JG_A = (g.a || []).slice(); JG_B = (g.b || []).slice(); JG_A.concat(JG_B).forEach(function(x){ JG_PRES[x] = 1; }); _jgKeep(); JG_TAB = "today"; draw(); toast("↺ 그 팀 그대로 불러왔어요"); }
function _jgDel(k){ var g = ((JG.d || {}).games || {})[k]; if(!g || !confirm(g.dt + " " + (g.no || "") + "게임 기록을 지울까요?\n(낼 돈 기록도 같이 지워져요)")) return; JG.ref.child("games/" + k).remove().then(function(){ toast("🗑 지웠어요"); }); }
function _jgPaid(gk, mk){ var g = ((JG.d || {}).games || {})[gk]; if(!g) return; var on = !(g.paid || {})[mk]; JG.ref.child("games/" + gk + "/paid/" + mk).set(on ? true : null).then(function(){ toast(on ? "✅ " + _jgNm(mk) + " 냈어요" : "↩ 안 낸 걸로 되돌렸어요"); }); }
function _jgAddGuest(){ var v = prompt("손님 이름 (같이 뛰지만 돈은 안 내요)"); if(!v || !v.trim()) return; var r = JG.ref.child("mems").push({ nm: v.trim(), guest: true, ord: 900 }); JG_PRES[r.key] = 1; _jgKeep(); }
function _jgCopyDay(){
  var G = _jgGames().filter(function(g){ return g.dt === JG_DT; }), owe = {}, L = ["⚽ " + (CUR_EVT.nm || "족구") + " " + JG_DT + " 결과"];
  G.forEach(function(g){ var los = _jgLosers(g); L.push(g.no + "게임 " + (g.win === "a" ? "A" : "B") + "팀 승 · 진팀 " + los.map(_jgNm).join(" ")); _jgPayers(g).forEach(function(k){ if(!(g.paid || {})[k]) owe[k] = (owe[k] || 0) + (Number(g.fee) || _jgFee()); }); });
  var ks = Object.keys(owe); if(ks.length){ L.push(""); L.push("💰 오늘 낼 돈"); ks.forEach(function(k){ L.push(_jgNm(k) + " " + fm(owe[k]) + "원"); }); }
  _jgCopy(L.join("\n"));
}
function _jgCopy(t){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ toast("📋 복사했어요 — 카톡에 붙여 넣으세요"); }).catch(function(){ prompt("아래 글을 길게 눌러 복사하세요", t); }); }

// ───── 📊 사람별 ─────
function _jgStatView(){
  var S = _jgStats(JG_PER), M = _jgMems(true).filter(function(m){ return S[m._k]; });
  var pb = function(k, l){ var on = JG_PER === k; return '<button onclick="JG_PER=\'' + k + '\';draw()" class="btn btn-s" style="background:' + (on ? "#0f172a" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + ';font-weight:800">' + l + '</button>'; };
  var sb = function(k, l){ var on = JG_SORT === k; return '<button onclick="JG_SORT=\'' + k + '\';draw()" class="btn btn-s" style="background:' + (on ? "#15803d" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + ';font-weight:800">' + l + '</button>'; };
  var h = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' + pb("month", "이번 달") + pb("year", "올해") + pb("all", "전체") + '<span style="width:10px"></span>' + sb("rate", "승률순") + sb("owe", "안 낸 돈순") + sb("n", "경기수순")
    + '<span style="flex:1"></span><button class="btn btn-s" style="background:#facc15;color:#111;font-weight:900" onclick="_jgCopyOwe()">📋 안 낸 사람 카톡 복사</button></div>';
  var rest = function(s){ return s.paid - s.owe; };
  M.sort(function(a, b){ var x = S[a._k], y = S[b._k]; if(JG_SORT === "owe") return rest(x) - rest(y); if(JG_SORT === "n") return y.n - x.n; return (_jgRate(y) - _jgRate(x)) || (y.n - x.n); });
  var mem = M.filter(function(m){ return !m.guest; }), gst = M.filter(function(m){ return m.guest; });
  var td = 'padding:6px 5px;border-bottom:1px solid #e2e8f0', n = td + ';text-align:right;white-space:nowrap';
  var tbl = function(L, money){ if(!L.length) return '';
    var x = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr style="background:#1e293b;color:#fff"><th style="padding:6px 5px;text-align:left">이름</th><th style="padding:6px 5px">경기</th><th style="padding:6px 5px">승</th><th style="padding:6px 5px">패</th><th style="padding:6px 5px">승률</th>' + (money ? '<th style="padding:6px 5px">낼 돈</th><th style="padding:6px 5px">낸 돈</th><th style="padding:6px 5px">남은 돈</th>' : '') + '</tr>';
    L.forEach(function(m, i){ var s = S[m._k], r = rest(s);
      x += '<tr' + (money && r < 0 ? ' onclick="_jgPayPop(\'' + m._k + '\')" style="cursor:pointer"' : '') + '><td style="' + td + ';font-weight:800;white-space:nowrap">' + (money && JG_SORT === "rate" && i < 3 && s.n ? ["🥇", "🥈", "🥉"][i] + " " : "") + esc(m.nm) + (m.gone ? ' <span class="mut" style="font-size:11px">(그만둠)</span>' : '') + '</td><td style="' + n + '">' + s.n + '</td><td style="' + n + ';color:#1d4ed8;font-weight:700">' + s.w + '</td><td style="' + n + ';color:#b91c1c">' + s.l + '</td><td style="' + n + ';font-weight:900">' + Math.round(_jgRate(s) * 100) + '%</td>'
        + (money ? '<td style="' + n + '">' + fm(s.owe) + '</td><td style="' + n + ';color:#15803d">' + fm(s.paid) + '</td><td style="' + n + ';font-weight:900;color:' + (r < 0 ? "#dc2626" : "#15803d") + '">' + (r < 0 ? fm(r) + ' 💬' : '완납') + '</td>' : '') + '</tr>'; });
    return x + '</table></div>'; };
  if(!mem.length && !gst.length) return h + '<div class="mut" style="font-size:13px">이 기간 경기 기록이 없어요</div>';
  var T = { owe: 0, paid: 0 }; mem.forEach(function(m){ T.owe += S[m._k].owe; T.paid += S[m._k].paid; });
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' + [["낼 돈 합계", T.owe, "#0f172a"], ["받은 돈", T.paid, "#15803d"], ["못 받은 돈", T.owe - T.paid, "#dc2626"]].map(function(x){ return '<div style="flex:1 1 100px;border:1px solid #cbd5e1;border-radius:8px;padding:6px 10px;background:#fff"><div style="font-size:12px;color:#475569;font-weight:700">' + x[0] + '</div><div style="font-size:17px;font-weight:900;color:' + x[2] + '">' + fm(x[1]) + '원</div></div>'; }).join('') + '</div>';
  h += tbl(mem, true) + '<div class="mut" style="font-size:12px;margin-top:4px">남은 돈이 빨간 사람을 누르면 안 낸 게임을 골라 「냈음」 할 수 있어요</div>';
  if(gst.length) h += '<div style="font-weight:800;margin:14px 0 4px">🙋 손님 (돈 안 냄)</div>' + tbl(gst, false);
  return h;
}
function _jgUnpaid(k){ return _jgGames().filter(function(g){ return _jgPayers(g).indexOf(k) >= 0 && !(g.paid || {})[k]; }); }
function _jgPayPop(k){
  var L = _jgUnpaid(k); if(!L.length) return;
  var tot = L.reduce(function(s, g){ return s + (Number(g.fee) || _jgFee()); }, 0);
  if(!confirm(_jgNm(k) + " 님 안 낸 돈 " + L.length + "게임 · " + fm(tot) + "원\n\n" + L.map(function(g){ return g.dt + " " + g.no + "게임"; }).join("\n") + "\n\n전부 「냈음」으로 할까요?")) return;
  var up = {}; L.forEach(function(g){ up["games/" + g._k + "/paid/" + k] = true; });
  JG.ref.update(up).then(function(){ toast("✅ " + _jgNm(k) + " " + fm(tot) + "원 냈음"); });
}
function _jgCopyOwe(){
  var S = _jgStats("all"), L = ["⚽ " + (CUR_EVT.nm || "족구") + " 안 낸 돈 (" + today() + " 기준)"], n = 0;
  _jgMems(true).filter(function(m){ return !m.guest && S[m._k] && S[m._k].owe > S[m._k].paid; }).sort(function(a, b){ return (S[a._k].paid - S[a._k].owe) - (S[b._k].paid - S[b._k].owe); })
    .forEach(function(m){ var s = S[m._k]; L.push(m.nm + " " + fm(s.owe - s.paid) + "원"); n++; });
  if(!n) return toast("안 낸 사람이 없어요 👍");
  _jgCopy(L.join("\n"));
}

// ───── 📒 경기 기록 ─────
function _jgLogView(){
  var G = _jgGames(), by = {}; G.forEach(function(g){ (by[g.dt] = by[g.dt] || []).push(g); });
  var ds = Object.keys(by).sort().reverse(); if(!ds.length) return '<div class="mut" style="font-size:13px">아직 경기 기록이 없어요</div>';
  var h = '';
  ds.forEach(function(d){ var L = by[d], A = 0, B = 0; L.forEach(function(g){ if(g.win === "a") A++; else B++; });
    h += '<details' + (d === ds[0] ? ' open' : '') + ' style="margin-bottom:8px;border:1px solid #cbd5e1;border-radius:10px;background:#f8fafc"><summary style="padding:8px 10px;font-weight:800;cursor:pointer">📅 ' + esc(d) + ' · ' + L.length + '게임 <span class="mut" style="font-weight:600;font-size:12px">(A ' + A + '승 · B ' + B + '승)</span></summary><div style="padding:0 8px 6px">' + L.slice().reverse().map(_jgGameCard).join('') + '</div></details>'; });
  return h;
}

// ───── 👥 회원 ─────
function _jgMemView(){
  var M = _jgMems(true), fee = _jgFee();
  var h = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:14px"><b>진 팀 1명당</b><input id="jgFee" value="' + fm(fee) + '" style="width:90px;text-align:right;padding:5px;font-weight:800" oninput="this.value=this.value.replace(/[^0-9]/g,\'\').replace(/\\B(?=(\\d{3})+(?!\\d))/g,\',\')">원 <button class="btn btn-s" style="background:#1d4ed8;color:#fff;font-weight:800" onclick="_jgSetFee()">저장</button> <span class="mut" style="font-size:12px">(바꾸면 그 뒤 게임부터 적용)</span></div>';
  h += '<div style="display:flex;gap:6px;margin-bottom:10px"><input id="jgNew" placeholder="회원 이름 (여러 명은 띄어쓰기·쉼표로)" onkeydown="if(event.key===\'Enter\')_jgAddMem()" style="flex:1;padding:8px;font-size:14px"><button class="btn" style="background:#15803d;color:#fff;font-weight:800" onclick="_jgAddMem()">＋ 추가</button></div>';
  if(!M.length) return h + '<div class="mut" style="font-size:13px">아직 회원이 없어요</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:14px">';
  M.forEach(function(m){ var td = 'padding:6px 4px;border-bottom:1px solid #e2e8f0';
    h += '<tr style="' + (m.gone ? "opacity:.5" : "") + '"><td style="' + td + ';font-weight:800">' + esc(m.nm) + (m.guest ? ' <span style="background:#fef3c7;color:#92400e;border-radius:6px;padding:1px 6px;font-size:11px">손님</span>' : '') + (m.gone ? ' <span class="mut" style="font-size:11px">(그만둠)</span>' : '') + '</td><td style="' + td + ';text-align:right;white-space:nowrap">'
      + '<button class="btn btn-s" style="background:#475569;color:#fff" onclick="_jgRen(\'' + m._k + '\')">✏ 이름</button> '
      + '<button class="btn btn-s" style="background:' + (m.guest ? "#15803d" : "#b45309") + ';color:#fff" onclick="_jgSetM(\'' + m._k + '\',\'guest\',' + (!m.guest) + ')">' + (m.guest ? "회원으로" : "손님으로") + '</button> '
      + '<button class="btn btn-s" style="background:' + (m.gone ? "#0f766e" : "#64748b") + ';color:#fff" onclick="_jgSetM(\'' + m._k + '\',\'gone\',' + (!m.gone) + ')">' + (m.gone ? "다시 나옴" : "그만둠") + '</button></td></tr>'; });
  return h + '</table><div class="mut" style="font-size:12px;margin-top:6px">손님 = 같이 뛰어도 돈 안 냄 · 그만둠 = 명단에서 숨김 (기록은 남음)</div>';
}
function _jgAddMem(){
  var e = document.getElementById("jgNew"), v = (e && e.value || "").trim(); if(!v) return;
  var have = {}; _jgMems(true).forEach(function(m){ have[String(m.nm).replace(/\s+/g, "")] = 1; });
  var L = v.split(/[\s,，、]+/).map(function(x){ return x.trim(); }).filter(function(x){ return x && !have[x]; }), base = _jgMems(true).length;
  if(!L.length) return toast("이미 있는 이름이에요", true);
  var up = {}; L.forEach(function(nm, i){ up[JG.ref.child("mems").push().key] = { nm: nm, ord: base + i + 1 }; });
  JG.ref.child("mems").update(up).then(function(){ toast("＋ " + L.join(", ") + " 추가"); });
}
function _jgRen(k){ var m = ((JG.d || {}).mems || {})[k]; if(!m) return; var v = prompt("이름 바꾸기", m.nm); if(!v || !v.trim()) return; JG.ref.child("mems/" + k + "/nm").set(v.trim()); }
function _jgSetM(k, f, v){ JG.ref.child("mems/" + k + "/" + f).set(v ? true : null); }
function _jgSetFee(){ var v = Number(String((document.getElementById("jgFee") || {}).value || "").replace(/,/g, "")); if(!(v >= 0)) return; JG.ref.child("cfg/fee").set(v).then(function(){ toast("💾 1명당 " + fm(v) + "원으로 저장 (다음 게임부터)"); }); }
