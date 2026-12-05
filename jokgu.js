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
var JG_PUB = false, JG_PE = null;   // 공개 점수 등록 화면(로그인 없음) · 그 행사
function _jgEv(){ return JG_PUB ? JG_PE : CUR_EVT; }
function _jgDraw(){ if(JG_PUB) _jgPubDraw(); else draw(); }
// 기록 고치기·지우기·벌금 체크·회원 관리 = 부관리자 이상 (전체 권한 또는 이 행사 권한)
function _jgCanEdit(){ if(JG_PUB) return false; var r = (typeof ME !== "undefined" && ME && ME.r) || "", er = (CUR_EVT && CUR_EVT.role) || ""; return ["super", "admin", "subAdm"].indexOf(r) >= 0 || ["admin", "subAdm"].indexOf(er) >= 0; }
function _jgPath(){ return "/evtData/" + _jgEv().evtId + "/Jokgu"; }
function _jgLoad(){
  if(JG_PUB) return;
  if(!CUR_EVT) return;
  if(JG.evt === _jgEv().evtId && JG.ref) return;
  if(JG.ref) JG.ref.off();
  JG.evt = _jgEv().evtId; JG.d = null; JG.ref = fbDb.ref(_jgPath());
  // 이 기기에 기억해 둔 오늘 판
  try { var sv = JSON.parse(localStorage.getItem("chongmu_jg_" + JG.evt) || "{}"); JG_DT = sv.dt === today() ? sv.dt : today(); JG_PRES = sv.dt === today() ? (sv.p || {}) : {}; JG_A = sv.dt === today() ? (sv.a || []) : []; JG_B = sv.dt === today() ? (sv.b || []) : []; JG_LIVE = sv.live || null; if(sv.tgt) JG_TGT = sv.tgt; JG_DEUCE = !!sv.deuce; JG_LOCK = (sv.dt === today()) ? (sv.lk || {}) : {}; } catch(e){ JG_DT = today(); JG_PRES = {}; JG_A = []; JG_B = []; }
  JG.ref.on("value", function(s){ JG.d = s.val() || {}; _jgPubSync(); if(CTAB === "jokgu") _jgDraw(); }, function(e){ JG.d = {}; toast("족구 기록을 못 읽었어요: " + e.message, true); });
}
function _jgKeep(){ try { localStorage.setItem("chongmu_jg_" + JG.evt, JSON.stringify({ dt: JG_DT, p: JG_PRES, a: JG_A, b: JG_B, live: JG_LIVE, tgt: JG_TGT, deuce: JG_DEUCE, lk: JG_LOCK })); } catch(e){} }
function _jgArr(o){ return Object.keys(o || {}).map(function(k){ return Object.assign({ _k: k }, o[k]); }); }
function _jgMems(all){ return _jgArr((JG.d || {}).mems).filter(function(m){ return all || !m.gone; }).sort(function(a, b){ return (!!a.guest - !!b.guest) || ((a.ord || 999) - (b.ord || 999)) || String(a.nm).localeCompare(String(b.nm)); }); }
function _jgNm(k){ var m = ((JG.d || {}).mems || {})[k]; return m ? m.nm + (m.guest ? "(손님)" : "") : "?"; }
function _jgGuest(k){ var m = ((JG.d || {}).mems || {})[k]; return !!(m && m.guest); }
function _jgFee(){ return Number(((JG.d || {}).cfg || {}).fee) || 1000; }
function _jgGames(){ var L = _jgArr((JG.d || {}).games).sort(function(a, b){ return String(a.dt).localeCompare(String(b.dt)) || String(a.at || "").localeCompare(String(b.at || "")); }), c = {}; L.forEach(function(g){ c[g.dt] = (c[g.dt] || 0) + 1; g.no = c[g.dt]; }); return L; }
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
  var tb = function(k, l){ var on = JG_TAB === k; return '<button onclick="JG_TAB=\'' + k + '\';_jgDraw()" style="border:none;border-radius:8px;padding:8px 12px;font-size:14px;font-weight:800;cursor:pointer;background:' + (on ? "#15803d" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + '">' + l + '</button>'; };
  var h = '<div class="card" style="padding:12px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:17px;flex:1;min-width:150px">⚽ ' + esc(_jgEv().nm || "족구") + ' 기록</b>'
    + tb("today", "🏐 오늘 경기") + tb("stat", "📊 사람별") + tb("log", "📒 경기 기록") + tb("mem", "👥 회원") + '<button class="btn btn-s" style="background:#7c3aed;color:#fff;font-weight:800" onclick="_jgPubLink()" title="로그인 없이 점수 등록만 하는 링크">🔗 점수 등록 링크</button></div>';
  if(!_jgMems().length && JG_TAB !== "mem") h += '<div style="background:#fff7ed;border:2px solid #fdba74;border-radius:10px;padding:12px;margin-bottom:10px;font-size:14px">먼저 <b>👥 회원</b>에서 회원 이름을 넣어 주세요. 손님은 경기 날 바로 추가할 수 있어요.</div>';
  if(JG_LIVE && JG_TAB === "today") return h + _jgScoreView() + '</div>';
  if(JG_TAB === "stat") h += _jgStatView(); else if(JG_TAB === "log") h += _jgLogView(); else if(JG_TAB === "mem") h += _jgMemView(); else h += _jgTodayView();
  return h + '</div>';
}

// ───── 🏐 오늘 경기 ─────
function _jgTodayView(){
  var M = _jgMems(), S = _jgStats("all"), fee = _jgFee();
  var inA = function(k){ return JG_A.indexOf(k) >= 0; }, inB = function(k){ return JG_B.indexOf(k) >= 0; };
  var h = _jgDoneBox() + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-size:14px"><b>📅</b><input type="date" value="' + esc(JG_DT) + '" onchange="JG_DT=this.value;_jgKeep();_jgDraw()" style="padding:5px;font-weight:700"> <span class="mut" style="font-size:12px">진 팀 회원 1명당 ' + fm(fee) + '원 · 손님은 안 내요</span></div>';
  // 지금 팀
  var team = function(L, nm, col, bg){ return '<div style="flex:1;min-width:140px;border:3px solid ' + col + ';border-radius:10px;padding:8px;background:' + bg + '"><div style="font-weight:900;color:' + col + ';margin-bottom:4px">' + nm + ' <span style="font-size:12px">' + L.length + '명</span></div>'
    + (L.length ? L.map(function(k){ var s = S[k], sw = JG_SWAP === k; var pn = _jgPosNm(L.length, L.indexOf(k)), lk = !!JG_LOCK[k]; return '<div style="display:flex;align-items:center;gap:4px;font-size:15px;font-weight:800;padding:2px 0' + (sw ? ';background:#fde68a;border-radius:6px' : '') + '">' + (pn ? '<span style="background:' + col + ';color:#fff;border-radius:6px;font-size:11px;padding:1px 5px;white-space:nowrap">' + pn + '</span>' : '') + '<span style="flex:1">' + esc(_jgNm(k)) + ' <span style="font-size:11px;color:#475569;font-weight:600">' + (s && s.n ? Math.round(_jgRate(s) * 100) + '%' : '') + '</span></span><button onclick="_jgSwapPick(\'' + k + '\')" title="이 사람만 바꾸기" style="border:1px solid #94a3b8;background:' + (sw ? '#f59e0b' : '#fff') + ';color:' + (sw ? '#fff' : '#334155') + ';border-radius:6px;font-size:12px;font-weight:800;padding:1px 6px;cursor:pointer">⇄</button><button onclick="_jgLockT(\'' + k + '\')" title="이 자리 고정 (다시 나눠도 그대로)" style="border:1px solid ' + (lk ? '#b45309' : '#94a3b8') + ';background:' + (lk ? '#f59e0b' : '#fff') + ';border-radius:6px;font-size:12px;padding:1px 5px;cursor:pointer;' + (lk ? '' : 'filter:grayscale(1);opacity:.6') + '">📌</button></div>'; }).join('') : '<div class="mut" style="font-size:12px">아래에서 사람을 눌러 넣어요</div>') + '</div>'; };
  var nA = JG_A.length, nB = JG_B.length, ok = nA && nB && nA === nB;
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap">' + team(JG_A, "🔵 A팀", "#1d4ed8", "#eff6ff") + team(JG_B, "🔴 B팀", "#b91c1c", "#fef2f2") + '</div>';
  if(nA && nB && nA !== nB) h += '<div style="color:#b45309;font-weight:700;font-size:13px;margin-top:4px">⚠ 두 팀 인원이 달라요 (' + nA + ' : ' + nB + ')</div>';
  var tb2 = function(v){ var on = Number(JG_TGT) === v; return '<button onclick="JG_TGT=' + v + ';_jgKeep();_jgDraw()" class="btn" style="background:' + (on ? "#0f172a" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + ';font-weight:900">' + v + '점</button>'; };
  h += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0 6px;font-size:14px"><b>몇 점?</b>' + tb2(15) + tb2(21) + '<input type="number" min="1" max="99" value="' + ([15, 21].indexOf(Number(JG_TGT)) < 0 ? esc(JG_TGT) : '') + '" placeholder="직접" oninput="JG_TGT=Number(this.value)||15;_jgKeep()" style="width:64px;padding:6px;font-weight:800"><label style="font-size:13px;cursor:pointer"><input type="checkbox" ' + (JG_DEUCE ? 'checked' : '') + ' onchange="JG_DEUCE=this.checked;_jgKeep()"> 듀스(2점 차)</label></div>';
  h += '<button class="btn" ' + (ok ? '' : 'disabled ') + 'style="width:100%;background:' + (ok ? "#15803d" : "#94a3b8") + ';color:#fff;font-weight:900;font-size:18px;padding:13px;margin-bottom:6px" onclick="_jgStart()">▶ 경기 시작</button>';
  h += '<div style="display:flex;gap:6px;align-items:center;margin-bottom:10px;font-size:12px" class="mut">점수 없이 결과만: <button class="btn btn-s" ' + (ok ? '' : 'disabled ') + 'style="background:#1d4ed8;color:#fff;font-weight:800" onclick="_jgWin(\'a\')">A팀 승</button><button class="btn btn-s" ' + (ok ? '' : 'disabled ') + 'style="background:#b91c1c;color:#fff;font-weight:800" onclick="_jgWin(\'b\')">B팀 승</button></div>';
  h += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="btn btn-s" style="background:#7c3aed;color:#fff;font-weight:800" onclick="_jgSplit(\'rand\')">🎲 완전 랜덤</button><button class="btn btn-s" style="background:#c2410c;color:#fff;font-weight:800" onclick="_jgSplit(\'pos\')">🎯 자리별 랜덤</button><button class="btn btn-s" style="background:#0f766e;color:#fff;font-weight:800" onclick="_jgSplit(\'bal\')">⚖ 승률 맞춰</button><button class="btn btn-s" style="background:#334155;color:#fff;font-weight:800" onclick="_jgSwapAB()">↔ 팀 바꾸기</button><button class="btn btn-s" style="background:#64748b;color:#fff;font-weight:800" onclick="JG_A=[];JG_B=[];JG_LOCK={};_jgKeep();_jgDraw()">비우기</button></div>'
    + '<div class="mut" style="font-size:11.5px;margin:-6px 0 10px">🎯 자리별 랜덤 = 회원마다 정해 둔 잘하는 자리(공격·토스·수비)에 맞춰 섞기 · 📌 누른 사람은 그 팀·그 자리 그대로 두고 나머지만 섞어요</div>';
  // 나온 사람 고르기: 한 번 누르면 나옴, 나온 사람 누르면 없음→A→B→빼기
  h += JG_SWAP ? '<div style="font-weight:900;font-size:14px;margin:6px 0 4px;color:#b45309">⇄ 「' + esc(_jgNm(JG_SWAP)) + '」 대신 들어갈 사람을 누르세요 <button class="btn btn-s" style="background:#64748b;color:#fff" onclick="JG_SWAP=null;_jgDraw()">취소</button></div><div style="display:flex;gap:6px;flex-wrap:wrap">'
    : '<div style="font-weight:800;font-size:14px;margin:6px 0 4px">오늘 나온 사람 <span class="mut" style="font-weight:600;font-size:12px">이름 누르기: 나옴 → A팀 → B팀 → 빼기 · 한 명만 바꿀 땐 팀 이름 옆 ⇄</span></div><div style="display:flex;gap:6px;flex-wrap:wrap">';
  M.forEach(function(m){ var k = m._k, p = !!JG_PRES[k], a = inA(k), b = inB(k);
    var bg = a ? "#1d4ed8" : b ? "#b91c1c" : p ? "#0f172a" : "#fff", co = (a || b || p) ? "#fff" : "#334155", bd = a ? "#1d4ed8" : b ? "#b91c1c" : p ? "#0f172a" : "#cbd5e1";
    h += '<button onclick="_jgTap(\'' + k + '\')" style="border:2px solid ' + bd + ';background:' + bg + ';color:' + co + ';border-radius:20px;padding:6px 12px;font-size:14px;font-weight:800;cursor:pointer">' + (a ? "🔵 " : b ? "🔴 " : p ? "✔ " : "") + esc(m.nm) + (m.guest ? ' <span style="font-size:11px;opacity:.8">손님</span>' : '') + '</button>'; });
  h += '<button onclick="_jgAddGuest()" style="border:2px dashed #94a3b8;background:#f8fafc;color:#334155;border-radius:20px;padding:6px 12px;font-size:14px;font-weight:800;cursor:pointer">＋ 손님</button></div>';
  // 오늘 결과
  var G = _jgGames().filter(function(g){ return g.dt === JG_DT; });
  h += '<div style="display:flex;align-items:center;gap:6px;margin:16px 0 6px"><b style="font-size:15px;flex:1">📋 ' + esc(JG_DT) + ' 결과 (' + G.length + '게임)</b>' + (G.length ? '<button class="btn btn-s" style="background:#facc15;color:#111;font-weight:900" onclick="_jgCopyDay()">📤 오늘 결과 카톡</button>' : '') + '</div>';
  if(!G.length) h += '<div class="mut" style="font-size:13px">아직 오늘 게임이 없어요</div>';
  G.slice().reverse().forEach(function(g){ h += _jgGameCard(g); });
  return h;
}
function _jgGameCard(g){
  var w = g.win, nmL = function(L, win){ return L.map(function(k){ return '<span style="font-weight:' + (win ? 900 : 600) + '">' + esc(_jgNm(k)) + '</span>'; }).join(' · '); };
  var pay = _jgPayers(g), f = Number(g.fee) || _jgFee();
  var h = '<div style="border:1px solid #cbd5e1;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fff"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b style="font-size:14px">' + (g.no || "") + '게임</b><span style="font-size:13px;font-weight:800;color:' + (w === "a" ? "#1d4ed8" : "#b91c1c") + '">' + (w === "a" ? "🔵 A팀 승" : "🔴 B팀 승") + (g.sa != null ? ' ' + g.sa + ' : ' + g.sb : '') + '</span><span style="flex:1"></span><button class="btn btn-s" style="background:#facc15;color:#111" onclick="_jgShareGame(\'' + g._k + '\')" title="카톡 보내기">📤</button>' + (_jgCanEdit() ? '<button class="btn btn-s" style="background:#0f766e;color:#fff" onclick="_jgEdit(\'' + g._k + '\')">✏</button>' : '') + '<button class="btn btn-s" style="background:#475569;color:#fff" onclick="_jgReuse(\'' + g._k + '\')" title="이 팀 그대로 다음 게임">↺ 이 팀으로</button>' + (_jgCanEdit() ? '<button class="btn btn-s" style="background:#b91c1c;color:#fff" onclick="_jgDel(\'' + g._k + '\')">🗑</button>' : '') + '</div>';
  h += '<div style="font-size:13.5px;margin-top:3px;line-height:1.6"><span style="color:#1d4ed8;font-weight:800">A</span> ' + nmL(g.a || [], w === "a") + '<br><span style="color:#b91c1c;font-weight:800">B</span> ' + nmL(g.b || [], w === "b") + '</div>';
  var ce = _jgCanEdit();
  if(pay.length) h += '<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:5px;font-size:12.5px"><span class="mut">낼 돈 ' + fm(f) + '원' + (ce ? ' · 받으면 눌러요' : '') + ':</span>' + pay.map(function(k){ var pd = !!(g.paid || {})[k]; return '<button ' + (ce ? '' : 'disabled ') + 'onclick="_jgPaid(\'' + g._k + '\',\'' + k + '\')" style="border:2px solid ' + (pd ? "#15803d" : "#dc2626") + ';background:' + (pd ? "#15803d" : "#fff") + ';color:' + (pd ? "#fff" : "#dc2626") + ';border-radius:14px;padding:3px 9px;font-size:12.5px;font-weight:800;cursor:pointer">' + (pd ? "✅ " : "") + esc(_jgNm(k)) + '</button>'; }).join('') + '</div>';
  return h + '</div>';
}
function _jgTap(k){
  if(JG_SWAP) return _jgDoSwap(k);
  var a = JG_A.indexOf(k), b = JG_B.indexOf(k);
  if(a >= 0){ JG_A.splice(a, 1); JG_B.push(k); delete JG_LOCK[k]; }
  else if(b >= 0){ JG_B.splice(b, 1); delete JG_PRES[k]; delete JG_LOCK[k]; }
  else if(JG_PRES[k]) JG_A.push(k);
  else JG_PRES[k] = 1;
  _jgKeep(); _jgDraw();
}
function _jgSplit(how){
  var P = Object.keys(JG_PRES).filter(function(k){ return ((JG.d || {}).mems || {})[k]; });
  JG_A.concat(JG_B).forEach(function(k){ if(P.indexOf(k) < 0) P.push(k); });
  if(P.length < 2) return toast("나온 사람을 2명 이상 골라 주세요", true);
  var n = Math.floor(P.length / 2), A = [], B = [], i;
  for(i = 0; i < n; i++){ A.push(null); B.push(null); }
  // 📌 고정한 사람은 그 팀·그 자리에 먼저
  Object.keys(JG_LOCK).forEach(function(k){ var ia = JG_A.indexOf(k), ib = JG_B.indexOf(k);
    if(ia >= 0 && ia < n && !A[ia]) A[ia] = k; else if(ib >= 0 && ib < n && !B[ib]) B[ib] = k; else delete JG_LOCK[k]; });
  var pool = _jgShuf(P.filter(function(k){ return !JG_LOCK[k]; })), free = [];
  for(i = 0; i < n; i++){ if(!A[i]) free.push(["a", i]); if(!B[i]) free.push(["b", i]); }
  var put = function(f, k){ (f[0] === "a" ? A : B)[f[1]] = k; pool.splice(pool.indexOf(k), 1); };
  if(how === "pos"){   // 자리마다: 그 자리를 잘하는 사람 중에서 랜덤 (지원자 적은 자리부터)
    var cand = function(f){ return pool.filter(function(k){ return _jgPosOk(k, _jgPosNm(n, f[1])); }); };
    while(free.length){
      free = _jgShuf(free); free.sort(function(x, y){ return cand(x).length - cand(y).length; });
      var f = free.shift(), c = cand(f); if(!c.length) c = pool.filter(function(k){ return !_jgPosOf(k).length; }); if(!c.length) c = pool;
      put(f, c[0]);
    }
  } else if(how === "bal"){   // 승률 높은 사람부터 합이 낮은 팀으로
    var S = _jgStats("all"), sum = function(T){ return T.reduce(function(t, k){ return t + (k ? _jgRate(S[k]) : 0); }, 0); };
    pool.sort(function(x, y){ return _jgRate(S[y]) - _jgRate(S[x]); }).slice(0, free.length).forEach(function(k){
      var fa = free.filter(function(f){ return f[0] === "a"; }), fb = free.filter(function(f){ return f[0] === "b"; });
      var t = !fb.length ? "a" : !fa.length ? "b" : sum(A) <= sum(B) ? "a" : "b";
      var T = t === "a" ? A : B; T[T.indexOf(null)] = k; free.splice(free.findIndex(function(f){ return f[0] === t; }), 1); pool.splice(pool.indexOf(k), 1);
    });
    _jgFitPos(A); _jgFitPos(B);
  } else free.forEach(function(f){ put(f, pool[0]); });
  JG_A = A; JG_B = B;
  var rest = P.filter(function(k){ return A.indexOf(k) < 0 && B.indexOf(k) < 0; }); _jgKeep(); _jgDraw();
  if(rest.length) toast("홀수라 " + rest.map(_jgNm).join(", ") + " 님은 이번 게임 쉬어요");
}
// 자리: 4명 공격·토스·좌수비·우수비 / 3명 공격·토스·수비 (팀 순서 = 자리)
var JG_POS = ["공격", "토스", "좌수비", "우수비"], JG_LOCK = {};
function _jgPosNm(n, i){ if(i < 0) return ""; if(n === 4) return JG_POS[i] || ""; if(n === 3) return ["공격", "토스", "수비"][i] || ""; return ""; }
function _jgPosOf(k){ var m = ((JG.d || {}).mems || {})[k]; return m && m.pos ? String(m.pos).split(",").filter(Boolean) : []; }
function _jgPosOk(k, pn){ var L = _jgPosOf(k); return pn === "수비" ? (L.indexOf("좌수비") >= 0 || L.indexOf("우수비") >= 0) : L.indexOf(pn) >= 0; }
function _jgShuf(a){ a = a.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
// 한 팀 안에서 고정 안 한 사람끼리 잘하는 자리로 옮기기
function _jgFitPos(T){
  var n = T.length, idx = [], ks = [];
  T.forEach(function(k, i){ if(k && !JG_LOCK[k]){ idx.push(i); ks.push(k); } });
  _jgShuf(idx).sort(function(x, y){ return ks.filter(function(k){ return _jgPosOk(k, _jgPosNm(n, x)); }).length - ks.filter(function(k){ return _jgPosOk(k, _jgPosNm(n, y)); }).length; }).forEach(function(i){
    var c = ks.filter(function(k){ return _jgPosOk(k, _jgPosNm(n, i)); }); if(!c.length) c = ks.filter(function(k){ return !_jgPosOf(k).length; }); if(!c.length) c = ks;
    T[i] = c[0]; ks.splice(ks.indexOf(c[0]), 1); });
}
function _jgLockT(k){ if(JG_LOCK[k]) delete JG_LOCK[k]; else JG_LOCK[k] = 1; _jgKeep(); _jgDraw(); }
function _jgSetPos(k, pn){ var L = _jgPosOf(k), i = L.indexOf(pn); if(i >= 0) L.splice(i, 1); else L.push(pn);
  L = JG_POS.filter(function(x){ return L.indexOf(x) >= 0; }); JG.ref.child("mems/" + k + "/pos").set(L.length ? L.join(",") : null); }
function _jgSwapAB(){ var t = JG_A; JG_A = JG_B; JG_B = t; _jgKeep(); _jgDraw(); }
function _jgWin(w, sc){
  if(!JG_A.length || JG_A.length !== JG_B.length) return toast("두 팀 인원을 맞춰 주세요", true);
  var no = _jgGames().filter(function(g){ return g.dt === JG_DT; }).length + 1;
  var g = Object.assign({ dt: JG_DT, no: no, a: JG_A.slice(), b: JG_B.slice(), win: w, fee: _jgFee(), at: new Date().toISOString(), by: JG_PUB ? "링크" : ((typeof ME !== "undefined" && ME && ME.id) || ""), pub: JG_PUB ? true : null }, sc || {});
  var r = JG.ref.child("games").push(); r.set(JSON.parse(JSON.stringify(g))).then(function(){ if(JG_PUB){ JG.d.games = JG.d.games || {}; JG.d.games[r.key] = JSON.parse(JSON.stringify(g)); } JG_LIVE = null; JG_DONE = r.key; _jgKeep(); _jgDraw();
    var L = _jgLosers(g).filter(function(k){ return !_jgGuest(k); });
    toast(no + "게임 " + (w === "a" ? "A팀" : "B팀") + " 승 — " + (L.length ? L.map(_jgNm).join(", ") + " " + fm(g.fee) + "원씩" : "낼 사람 없음(손님)"));
  }).catch(function(e){ toast("저장 실패: " + e.message, true); });
}
function _jgReuse(k){ var g = ((JG.d || {}).games || {})[k]; if(!g) return; JG_A = (g.a || []).slice(); JG_B = (g.b || []).slice(); JG_A.concat(JG_B).forEach(function(x){ JG_PRES[x] = 1; }); _jgKeep(); JG_TAB = "today"; _jgDraw(); toast("↺ 그 팀 그대로 불러왔어요"); }
function _jgDel(k){ if(!_jgCanEdit()) return toast("기록 지우기는 부관리자 이상만 돼요", true); var g = ((JG.d || {}).games || {})[k]; if(!g || !confirm(g.dt + " " + (g.no || "") + "게임 기록을 지울까요?\n(낼 돈 기록도 같이 지워져요)")) return; JG.ref.child("games/" + k).remove().then(function(){ toast("🗑 지웠어요"); }); }
function _jgPaid(gk, mk){ if(!_jgCanEdit()) return; var g = ((JG.d || {}).games || {})[gk]; if(!g) return; var on = !(g.paid || {})[mk]; JG.ref.child("games/" + gk + "/paid/" + mk).set(on ? true : null).then(function(){ toast(on ? "✅ " + _jgNm(mk) + " 냈어요" : "↩ 안 낸 걸로 되돌렸어요"); }); }
function _jgAddGuest(){ var v = prompt("손님 이름 (같이 뛰지만 돈은 안 내요)"); if(!v || !v.trim()) return; var m = { nm: v.trim().slice(0, 20), guest: true, ord: 900 }, r = JG.ref.child("mems").push();
  if(JG_PUB){ JG.d.mems = JG.d.mems || {}; JG.d.mems[r.key] = m; }
  r.set(m).then(function(){ _jgDraw(); }).catch(function(e){ toast("손님 추가 실패: " + e.message, true); }); JG_PRES[r.key] = 1; _jgKeep(); _jgDraw(); }
function _jgCopyDay(){
  var G = _jgGames().filter(function(g){ return g.dt === JG_DT; }), owe = {}, L = ["⚽ " + (_jgEv().nm || "족구") + " " + JG_DT + " 결과"];
  G.forEach(function(g){ var los = _jgLosers(g); L.push(g.no + "게임 " + (g.win === "a" ? "A" : "B") + "팀 승" + (g.sa != null ? " " + g.sa + ":" + g.sb : "") + " · 진팀 " + los.map(_jgNm).join(" ")); _jgPayers(g).forEach(function(k){ if(!(g.paid || {})[k]) owe[k] = (owe[k] || 0) + (Number(g.fee) || _jgFee()); }); });
  var ks = Object.keys(owe); if(ks.length){ L.push(""); L.push("💰 오늘 낼 돈"); ks.forEach(function(k){ L.push(_jgNm(k) + " " + fm(owe[k]) + "원"); }); }
  _jgShare(L.join("\n"));
}
function _jgCopy(t){ (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function(){ toast("📋 복사했어요 — 카톡에 붙여 넣으세요"); }).catch(function(){ prompt("아래 글을 길게 눌러 복사하세요", t); }); }

// ───── 📊 사람별 ─────
function _jgStatView(){
  var S = _jgStats(JG_PER), M = _jgMems(true).filter(function(m){ return S[m._k]; });
  var pb = function(k, l){ var on = JG_PER === k; return '<button onclick="JG_PER=\'' + k + '\';_jgDraw()" class="btn btn-s" style="background:' + (on ? "#0f172a" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + ';font-weight:800">' + l + '</button>'; };
  var sb = function(k, l){ var on = JG_SORT === k; return '<button onclick="JG_SORT=\'' + k + '\';_jgDraw()" class="btn btn-s" style="background:' + (on ? "#15803d" : "#e2e8f0") + ';color:' + (on ? "#fff" : "#0f172a") + ';font-weight:800">' + l + '</button>'; };
  var h = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">' + pb("month", "이번 달") + pb("year", "올해") + pb("all", "전체") + '<span style="width:10px"></span>' + sb("rate", "승률순") + sb("owe", "안 낸 돈순") + sb("n", "경기수순")
    + '<span style="flex:1"></span><button class="btn btn-s" style="background:#facc15;color:#111;font-weight:900" onclick="_jgCopyOwe()">📋 안 낸 사람 카톡 복사</button></div>';
  var rest = function(s){ return s.paid - s.owe; };
  M.sort(function(a, b){ var x = S[a._k], y = S[b._k]; if(JG_SORT === "owe") return rest(x) - rest(y); if(JG_SORT === "n") return y.n - x.n; return (_jgRate(y) - _jgRate(x)) || (y.n - x.n); });
  var mem = M.filter(function(m){ return !m.guest; }), gst = M.filter(function(m){ return m.guest; });
  var td = 'padding:6px 5px;border-bottom:1px solid #e2e8f0', n = td + ';text-align:right;white-space:nowrap';
  var tbl = function(L, money){ if(!L.length) return '';
    var x = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13.5px"><tr style="background:#1e293b;color:#fff"><th style="padding:6px 5px;text-align:left">이름</th><th style="padding:6px 5px">경기</th><th style="padding:6px 5px">승</th><th style="padding:6px 5px">패</th><th style="padding:6px 5px">승률</th>' + (money ? '<th style="padding:6px 5px">낼 돈</th><th style="padding:6px 5px">낸 돈</th><th style="padding:6px 5px">남은 돈</th>' : '') + '</tr>';
    L.forEach(function(m, i){ var s = S[m._k], r = rest(s);
      x += '<tr' + (money && r < 0 && _jgCanEdit() ? ' onclick="_jgPayPop(\'' + m._k + '\')" style="cursor:pointer"' : '') + '><td style="' + td + ';font-weight:800;white-space:nowrap">' + (money && JG_SORT === "rate" && i < 3 && s.n ? ["🥇", "🥈", "🥉"][i] + " " : "") + esc(m.nm) + (m.gone ? ' <span class="mut" style="font-size:11px">(그만둠)</span>' : '') + '</td><td style="' + n + '">' + s.n + '</td><td style="' + n + ';color:#1d4ed8;font-weight:700">' + s.w + '</td><td style="' + n + ';color:#b91c1c">' + s.l + '</td><td style="' + n + ';font-weight:900">' + Math.round(_jgRate(s) * 100) + '%</td>'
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
function _jgPayPop(k){ if(!_jgCanEdit()) return;
  var L = _jgUnpaid(k); if(!L.length) return;
  var tot = L.reduce(function(s, g){ return s + (Number(g.fee) || _jgFee()); }, 0);
  if(!confirm(_jgNm(k) + " 님 안 낸 돈 " + L.length + "게임 · " + fm(tot) + "원\n\n" + L.map(function(g){ return g.dt + " " + g.no + "게임"; }).join("\n") + "\n\n전부 「냈음」으로 할까요?")) return;
  var up = {}; L.forEach(function(g){ up["games/" + g._k + "/paid/" + k] = true; });
  JG.ref.update(up).then(function(){ toast("✅ " + _jgNm(k) + " " + fm(tot) + "원 냈음"); });
}
function _jgCopyOwe(){
  var S = _jgStats("all"), L = ["⚽ " + (_jgEv().nm || "족구") + " 안 낸 돈 (" + today() + " 기준)"], n = 0;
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
  if(!_jgCanEdit()) return '<div class="mut" style="font-size:13px">👥 회원 명단 고치기는 부관리자 이상만 돼요 — 손님은 「오늘 경기」의 ＋ 손님으로 넣으세요</div><div style="margin-top:8px;font-size:14px;line-height:1.9">' + _jgMems().map(function(m){ return esc(m.nm) + (m.guest ? ' <span class="mut" style="font-size:11px">손님</span>' : ''); }).join(' · ') + '</div>';
  var M = _jgMems(true), fee = _jgFee();
  var h = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;font-size:14px"><b>진 팀 1명당</b><input id="jgFee" value="' + fm(fee) + '" style="width:90px;text-align:right;padding:5px;font-weight:800" oninput="this.value=this.value.replace(/[^0-9]/g,\'\').replace(/\\B(?=(\\d{3})+(?!\\d))/g,\',\')">원 <button class="btn btn-s" style="background:#1d4ed8;color:#fff;font-weight:800" onclick="_jgSetFee()">저장</button> <span class="mut" style="font-size:12px">(바꾸면 그 뒤 게임부터 적용)</span></div>';
  h += '<div style="display:flex;gap:6px;margin-bottom:10px"><input id="jgNew" placeholder="회원 이름 (여러 명은 띄어쓰기·쉼표로)" onkeydown="if(event.key===\'Enter\')_jgAddMem()" style="flex:1;padding:8px;font-size:14px"><button class="btn" style="background:#15803d;color:#fff;font-weight:800" onclick="_jgAddMem()">＋ 추가</button></div>';
  if(!M.length) return h + '<div class="mut" style="font-size:13px">아직 회원이 없어요</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:14px">';
  M.forEach(function(m){ var td = 'padding:6px 4px;border-bottom:1px solid #e2e8f0';
    h += '<tr style="' + (m.gone ? "opacity:.5" : "") + '"><td style="' + td + ';font-weight:800">' + esc(m.nm) + (m.guest ? ' <span style="background:#fef3c7;color:#92400e;border-radius:6px;padding:1px 6px;font-size:11px">손님</span>' : '') + (m.gone ? ' <span class="mut" style="font-size:11px">(그만둠)</span>' : '') + '<div style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px">' + JG_POS.map(function(pn){ var on = _jgPosOf(m._k).indexOf(pn) >= 0; return '<button onclick="_jgSetPos(\'' + m._k + '\',\'' + pn + '\')" style="border:1px solid ' + (on ? '#c2410c' : '#cbd5e1') + ';background:' + (on ? '#c2410c' : '#fff') + ';color:' + (on ? '#fff' : '#64748b') + ';border-radius:10px;font-size:11px;font-weight:800;padding:1px 7px;cursor:pointer">' + pn + '</button>'; }).join('') + '</div></td><td style="' + td + ';text-align:right;white-space:nowrap">'
      + '<button class="btn btn-s" style="background:#475569;color:#fff" onclick="_jgRen(\'' + m._k + '\')">✏ 이름</button> '
      + '<button class="btn btn-s" style="background:' + (m.guest ? "#15803d" : "#b45309") + ';color:#fff" onclick="_jgSetM(\'' + m._k + '\',\'guest\',' + (!m.guest) + ')">' + (m.guest ? "회원으로" : "손님으로") + '</button> '
      + '<button class="btn btn-s" style="background:' + (m.gone ? "#0f766e" : "#64748b") + ';color:#fff" onclick="_jgSetM(\'' + m._k + '\',\'gone\',' + (!m.gone) + ')">' + (m.gone ? "다시 나옴" : "그만둠") + '</button></td></tr>'; });
  return h + '</table><div class="mut" style="font-size:12px;margin-top:6px">손님 = 같이 뛰어도 돈 안 냄 · 그만둠 = 명단에서 숨김 (기록은 남음) · 공격/토스/좌수비/우수비 = 잘하는 자리 (여러 개 가능, 「🎯 자리별 랜덤」에 씀)</div>';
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

// ───── 🏐 점수판 ─────  JG_LIVE = {a, b, log:["a","b",…], tgt, deuce, t0}  (이 기기에 기억 — 새로고침해도 이어서)
var JG_TGT = 15, JG_DEUCE = false, JG_LIVE = null, JG_DONE = null, JG_SWAP = null;
function _jgLiveEnd(L){ if(!L) return ""; var a = L.a, b = L.b, t = L.tgt; if(a >= t && (!L.deuce || a - b >= 2)) return "a"; if(b >= t && (!L.deuce || b - a >= 2)) return "b"; return ""; }
function _jgStart(){
  if(!JG_A.length || JG_A.length !== JG_B.length) return toast("두 팀 인원을 맞춰 주세요", true);
  var t = Number(JG_TGT) || 15; if(t < 1 || t > 99) return toast("점수를 1~99 사이로 정해 주세요", true);
  JG_LIVE = { a: 0, b: 0, log: [], tgt: t, deuce: !!JG_DEUCE, t0: new Date().toISOString() }; JG_DONE = null; JG_SWAP = null; _jgKeep(); _jgDraw();
}
function _jgPt(s){ if(!JG_LIVE || _jgLiveEnd(JG_LIVE)) return; JG_LIVE[s]++; JG_LIVE.log.push(s); _jgKeep(); _jgDraw(); try { navigator.vibrate && navigator.vibrate(30); } catch(e){} }
function _jgUndo(){ if(!JG_LIVE || !JG_LIVE.log.length) return; var s = JG_LIVE.log.pop(); JG_LIVE[s] = Math.max(0, JG_LIVE[s] - 1); _jgKeep(); _jgDraw(); }
function _jgCancel(){ if(!JG_LIVE) return; if((JG_LIVE.a || JG_LIVE.b) && !confirm("이 경기를 취소할까요? (점수 기록 안 남아요)")) return; JG_LIVE = null; _jgKeep(); _jgDraw(); }
function _jgFinish(force){
  var L = JG_LIVE; if(!L) return; var w = _jgLiveEnd(L) || force;
  if(!w){ if(L.a === L.b) return toast("동점이라 끝낼 수 없어요", true); w = L.a > L.b ? "a" : "b"; if(!confirm("아직 " + L.tgt + "점 전이에요. " + L.a + " : " + L.b + " 로 " + (w === "a" ? "A" : "B") + "팀 승으로 끝낼까요?")) return; }
  _jgWin(w, { sa: L.a, sb: L.b, tgt: L.tgt, deuce: L.deuce, t0: L.t0 });
}
function _jgScoreView(){
  var L = JG_LIVE, end = _jgLiveEnd(L);
  var half = function(s, nm, col, dark){ var won = end === s, lost = end && end !== s, T = s === "a" ? JG_A : JG_B;
    return '<div onclick="_jgPt(\'' + s + '\')" style="flex:1;min-height:42vh;border-radius:14px;background:' + (lost ? "#94a3b8" : col) + ';color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:manipulation;padding:8px;position:relative' + (won ? ';box-shadow:0 0 0 5px #facc15' : '') + '">'
      + '<div style="font-size:18px;font-weight:900">' + nm + (won ? ' 🏆' : '') + '</div>'
      + '<div style="font-size:min(30vw,150px);font-weight:900;line-height:1;margin:6px 0;font-variant-numeric:tabular-nums">' + L[s] + '</div>'
      + '<div style="font-size:13px;font-weight:700;text-align:center;line-height:1.5;opacity:.95">' + T.map(function(k, i){ var pn = _jgPosNm(T.length, i); return (pn ? '<span style="opacity:.75;font-size:11px">' + pn + '</span> ' : '') + esc(_jgNm(k)); }).join(' · ') + '</div>'
      + (end ? '' : '<div style="position:absolute;bottom:6px;font-size:11px;opacity:.75">누르면 +1</div>') + '</div>'; };
  var h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><b style="flex:1;font-size:15px">🏐 ' + L.tgt + '점 경기' + (L.deuce ? ' · 듀스(2점 차)' : '') + '</b><button class="btn btn-s" style="background:#64748b;color:#fff;font-weight:800" onclick="_jgCancel()">✕ 경기 취소</button></div>';
  h += '<div style="display:flex;gap:8px">' + half("a", "🔵 A팀", "#1d4ed8") + half("b", "🔴 B팀", "#b91c1c") + '</div>';
  if(end) h += '<div style="margin-top:10px;background:#fef9c3;border:3px solid #facc15;border-radius:12px;padding:12px;text-align:center"><div style="font-size:20px;font-weight:900">🏆 ' + (end === "a" ? "A" : "B") + '팀 승리! ' + L.a + ' : ' + L.b + '</div><div style="font-size:13px;margin:4px 0 8px">진 팀: ' + (end === "a" ? JG_B : JG_A).map(_jgNm).join(", ") + '</div>'
    + '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn" style="background:#15803d;color:#fff;font-weight:900;font-size:16px;padding:10px 18px" onclick="_jgFinish()">✅ 경기 끝 · 저장</button><button class="btn" style="background:#475569;color:#fff;font-weight:800" onclick="_jgUndo()">↩ 마지막 점수 취소</button></div></div>';
  else h += '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" style="flex:1;background:#334155;color:#fff;font-weight:900;font-size:15px;padding:10px" onclick="_jgUndo()" ' + (L.log.length ? '' : 'disabled') + '>↩ 점수 되돌리기</button><button class="btn" style="background:#7c3aed;color:#fff;font-weight:800" onclick="_jgFinish()">✋ 여기서 끝내기</button></div>';
  if(L.log.length) h += '<div class="mut" style="font-size:11.5px;margin-top:6px;word-break:break-all">점수 흐름: ' + L.log.map(function(s){ return s === "a" ? "A" : "B"; }).join(" ") + '</div>';
  return h;
}
// 끝난 경기 → 공유·다음 경기
function _jgDoneBox(){
  var g = JG_DONE && ((JG.d || {}).games || {})[JG_DONE]; if(!g) return '';
  g = Object.assign({ _k: JG_DONE }, g);
  return '<div style="background:#f0fdf4;border:3px solid #22c55e;border-radius:12px;padding:10px;margin-bottom:10px"><div style="font-weight:900;font-size:16px">✅ ' + g.no + '게임 저장 — ' + (g.win === "a" ? "🔵 A" : "🔴 B") + '팀 승' + (g.sa != null ? ' ' + g.sa + ' : ' + g.sb : '') + '</div><div style="font-size:13px;margin:3px 0 8px">벌금: ' + (_jgPayers(g).length ? _jgPayers(g).map(_jgNm).join(", ") + ' ' + fm(Number(g.fee) || _jgFee()) + '원씩' : '없음 (손님)') + '</div>'
    + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" style="background:#facc15;color:#111;font-weight:900" onclick="_jgShareGame(\'' + g._k + '\')">📤 카톡으로 보내기</button><button class="btn" style="background:#1d4ed8;color:#fff;font-weight:900" onclick="_jgStart()">▶ 같은 팀 다음 경기</button><button class="btn" style="background:#64748b;color:#fff;font-weight:800" onclick="JG_DONE=null;_jgDraw()">팀 바꾸고 하기</button></div></div>';
}
function _jgGameText(g){
  var t = "⚽ " + (_jgEv().nm || "족구") + " " + g.dt + " " + g.no + "게임\n" + (g.win === "a" ? "🔵 A팀 승" : "🔴 B팀 승") + (g.sa != null ? " " + g.sa + " : " + g.sb + (g.tgt ? " (" + g.tgt + "점)" : "") : "")
    + "\nA " + _jgTeamTxt(g.a || []) + "\nB " + _jgTeamTxt(g.b || []);
  var p = _jgPayers(g); if(p.length) t += "\n💰 진팀 벌금 " + fm(Number(g.fee) || _jgFee()) + "원씩: " + p.map(_jgNm).join(" ");
  return t;
}
function _jgTeamTxt(T){ return T.map(function(k, i){ var pn = _jgPosNm(T.length, i); return _jgNm(k) + (pn ? "(" + pn + ")" : ""); }).join(" "); }
function _jgShareGame(k){ var g = ((JG.d || {}).games || {})[k]; if(g) _jgShare(_jgGameText(Object.assign({ _k: k }, g))); }
// 폰: 공유 창(카톡 고르기) · 컴퓨터: 복사
function _jgShare(t){ if(navigator.share){ navigator.share({ text: t }).catch(function(e){ if(e && e.name !== "AbortError") _jgCopy(t); }); } else _jgCopy(t); }
// 한 명 바꾸기: 팀 이름 옆 ⇄ → 아래에서 바꿀 사람 누르기
function _jgSwapPick(k){ JG_SWAP = JG_SWAP === k ? null : k; _jgDraw(); }
function _jgDoSwap(k){
  var s = JG_SWAP; JG_SWAP = null; if(!s || s === k){ _jgDraw(); return; }
  var ia = JG_A.indexOf(s), ib = JG_B.indexOf(s), ja = JG_A.indexOf(k), jb = JG_B.indexOf(k);
  var T = ia >= 0 ? JG_A : JG_B, i = ia >= 0 ? ia : ib;
  if(ja >= 0){ JG_A[ja] = s; } else if(jb >= 0){ JG_B[jb] = s; } else { delete JG_PRES[s]; JG_PRES[s] = 1; }
  T[i] = k; JG_PRES[k] = 1; if(JG_LOCK[s]){ delete JG_LOCK[s]; JG_LOCK[k] = 1; } _jgKeep(); _jgDraw(); toast("⇄ " + _jgNm(s) + " ↔ " + _jgNm(k));
}

// ───── ✏ 경기 기록 고치기 (사람·승패·점수·날짜) ─────
function _jgEdit(k){ if(!_jgCanEdit()) return toast("기록 고치기는 부관리자 이상만 돼요", true);
  var g = ((JG.d || {}).games || {})[k]; if(!g) return;
  var M = _jgMems(true), opt = function(sel){ return '<option value="">— 빼기 —</option>' + M.map(function(m){ return '<option value="' + m._k + '"' + (m._k === sel ? ' selected' : '') + '>' + esc(m.nm) + (m.guest ? ' (손님)' : '') + (m.gone ? ' (그만둠)' : '') + '</option>'; }).join(''); };
  var col = function(s, L, c){ var x = '<div style="flex:1;min-width:140px"><div style="font-weight:900;color:' + c + ';margin-bottom:4px">' + (s === "a" ? "🔵 A팀" : "🔴 B팀") + '</div>'; for(var i = 0; i < Math.max(4, L.length); i++) x += '<select class="jgE_' + s + '" style="width:100%;padding:6px;margin-bottom:4px;font-size:14px">' + opt(L[i] || "") + '</select>'; return x + '</div>'; };
  var o = document.createElement("div"); o.id = "jgEditBox";
  o.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:10px";
  o.innerHTML = '<div style="background:#fff;border-radius:12px;padding:14px;width:min(460px,100%);max-height:92vh;overflow:auto"><div style="font-weight:900;font-size:16px;margin-bottom:8px">✏ ' + esc(g.dt) + ' ' + (g.no || "") + '게임 고치기</div>'
    + '<div style="display:flex;gap:10px;flex-wrap:wrap">' + col("a", g.a || [], "#1d4ed8") + col("b", g.b || [], "#b91c1c") + '</div>'
    + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;font-size:14px"><b>이긴 팀</b><label><input type="radio" name="jgEw" value="a"' + (g.win === "a" ? " checked" : "") + '> A</label><label><input type="radio" name="jgEw" value="b"' + (g.win === "b" ? " checked" : "") + '> B</label>'
    + '<b style="margin-left:8px">점수</b><input id="jgEsa" type="number" value="' + (g.sa != null ? g.sa : "") + '" style="width:56px;padding:5px"> : <input id="jgEsb" type="number" value="' + (g.sb != null ? g.sb : "") + '" style="width:56px;padding:5px"></div>'
    + '<div style="margin-top:8px;font-size:14px"><b>날짜</b> <input id="jgEdt" type="date" value="' + esc(g.dt) + '" style="padding:5px"></div>'
    + '<div class="mut" style="font-size:12px;margin-top:6px">이름을 잘못 넣었으면 고르고 저장 — 벌금도 바뀐 사람으로 다시 셈해요 (이미 「냈음」 한 건 같은 사람이면 그대로)</div>'
    + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" style="background:#64748b;color:#fff;font-weight:800" onclick="document.getElementById(\'jgEditBox\').remove()">닫기</button><button class="btn" style="background:#1d4ed8;color:#fff;font-weight:900" onclick="_jgEditSave(\'' + k + '\')">💾 저장</button></div></div>';
  document.body.appendChild(o);
}
function _jgEditSave(k){
  var g = ((JG.d || {}).games || {})[k]; if(!g) return;
  var pick = function(s){ var L = []; document.querySelectorAll(".jgE_" + s).forEach(function(e){ if(e.value && L.indexOf(e.value) < 0) L.push(e.value); }); return L; };
  var a = pick("a"), b = pick("b"), wEl = document.querySelector('input[name="jgEw"]:checked'), w = wEl ? wEl.value : g.win;
  if(!a.length || !b.length) return toast("두 팀에 한 명 이상씩 있어야 해요", true);
  if(a.some(function(x){ return b.indexOf(x) >= 0; })) return toast("같은 사람이 두 팀에 다 있어요", true);
  var sa = document.getElementById("jgEsa").value, sb = document.getElementById("jgEsb").value, dt = document.getElementById("jgEdt").value || g.dt;
  var ng = Object.assign({}, g, { a: a, b: b, win: w, dt: dt, sa: sa === "" ? null : Number(sa), sb: sb === "" ? null : Number(sb), edited: new Date().toISOString() });
  var keep = {}; _jgPayers(ng).forEach(function(x){ if((g.paid || {})[x]) keep[x] = true; }); ng.paid = Object.keys(keep).length ? keep : null;
  JG.ref.child("games/" + k).set(JSON.parse(JSON.stringify(ng))).then(function(){ var e = document.getElementById("jgEditBox"); if(e) e.remove(); toast("💾 고쳤어요"); }).catch(function(e){ toast("저장 실패: " + e.message, true); });
}

// ───── 🔗 로그인 없이 점수 등록 (주소 ?jg=행사ID) — 경기 등록만, 기록·벌금 보기는 로그인 ─────
function _jgPubUrl(){ return location.origin + location.pathname + "?jg=" + encodeURIComponent(CUR_EVT.evtId); }
function _jgPubLink(){ _jgShare("⚽ " + (CUR_EVT.nm || "족구") + " 점수 등록 (로그인 없이)\n" + _jgPubUrl()); }
// 공개용 명단(이름·손님만, 돈 정보 없음) — 로그인한 사람이 족구 화면을 열 때 맞춰 둠
var JG_PUBLAST = null;
function _jgPubSync(){
  if(JG_PUB || !CUR_EVT || !JG.d) return;
  var mm = {}; _jgMems().forEach(function(m){ mm[m._k] = { nm: m.nm, guest: m.guest ? true : null, ord: m.ord || null, pos: m.pos || null }; });
  var o = JSON.parse(JSON.stringify({ nm: CUR_EVT.nm || "", fee: _jgFee(), mems: mm })), j = JSON.stringify(o);
  if(j === JG_PUBLAST) return;
  var path = "/evtData/" + CUR_EVT.evtId + "/JokguPub";
  if(JG_PUBLAST === null){ JG_PUBLAST = "…"; fbDb.ref(path).once("value").then(function(s){ JG_PUBLAST = JSON.stringify(s.val()); _jgPubSync(); }).catch(function(){ JG_PUBLAST = null; }); return; }
  JG_PUBLAST = j; fbDb.ref(path).set(o).catch(function(){ JG_PUBLAST = null; });
}
function _jgPubBoot(){
  var ev = ""; try { ev = (new URLSearchParams(location.search).get("jg") || "").replace(/[^A-Za-z0-9_-]/g, ""); } catch(e){}
  if(!ev || typeof fbDb === "undefined") return;
  JG_PUB = true; JG_PE = { evtId: ev, nm: "", modules: "jokgu" }; JG_TAB = "today";
  var o = document.createElement("div"); o.id = "jgPub"; o.style.cssText = "position:fixed;inset:0;z-index:99990;background:#f1f5f9;overflow:auto;-webkit-overflow-scrolling:touch";
  o.innerHTML = '<div id="jgPubIn" style="max-width:640px;margin:0 auto;padding:10px"><div class="card" style="padding:20px;text-align:center">📡 불러오는 중...</div></div>'; document.body.appendChild(o);
  fbDb.ref("/evtData/" + ev + "/JokguPub").once("value").then(function(s){
    var P = s.val();
    if(!P){ document.getElementById("jgPubIn").innerHTML = '<div class="card" style="padding:20px;text-align:center">⚠ 아직 준비가 안 됐어요 — 총무님이 로그인해서 「⚽ 족구 기록」을 한 번 열어 주시면 돼요</div>'; return; }
    JG_PE.nm = P.nm || "족구"; JG.evt = ev; JG.ref = fbDb.ref("/evtData/" + ev + "/Jokgu"); JG.d = { mems: P.mems || {}, cfg: { fee: P.fee }, games: {} };
    try { var sv = JSON.parse(localStorage.getItem("chongmu_jg_" + ev) || "{}"), td = sv.dt === today(); JG_DT = td ? sv.dt : today(); JG_PRES = td ? (sv.p || {}) : {}; JG_A = td ? (sv.a || []) : []; JG_B = td ? (sv.b || []) : []; JG_LIVE = sv.live || null; if(sv.tgt) JG_TGT = sv.tgt; JG_DEUCE = !!sv.deuce; JG_LOCK = (sv.dt === today()) ? (sv.lk || {}) : {}; } catch(e){ JG_DT = today(); JG_PRES = {}; JG_A = []; JG_B = []; }
    document.title = "⚽ " + JG_PE.nm + " 점수 등록"; _jgPubDraw();
  }).catch(function(e){ document.getElementById("jgPubIn").innerHTML = '<div class="card" style="padding:20px;text-align:center">⚠ 못 불러왔어요: ' + esc(e.message) + '</div>'; });
}
function _jgPubDraw(){
  var el = document.getElementById("jgPubIn"); if(!el || !JG.d) return;
  var h = '<div class="card" style="padding:12px"><div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px"><b style="font-size:17px;flex:1">⚽ ' + esc(JG_PE.nm) + ' 점수 등록</b><a href="' + esc(location.origin + location.pathname) + '" style="font-size:12px;color:#1d4ed8;font-weight:700">기록·벌금 보기는 로그인 →</a></div>';
  h += JG_LIVE ? _jgScoreView() : _jgTodayView();
  el.innerHTML = h + '<div class="mut" style="font-size:11.5px;margin-top:10px">이 화면은 경기 등록만 돼요 · 잘못 등록한 건 총무님(부관리자 이상)께 말씀해 주세요 · 「오늘 결과」는 이 폰에서 등록한 것만 보여요</div></div>';
}
if(typeof document !== "undefined"){ if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", _jgPubBoot); else _jgPubBoot(); }
