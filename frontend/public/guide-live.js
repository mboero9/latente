/* Live modules for the EN/PT sports guides.
 * Reads only Latente's own API (same origin). Team crests come from the same
 * data providers the main app already shows; nothing is fabricated: if a feed
 * is empty or fails, the module shows a short notice and a link to the data page.
 * All text is inserted with textContent, never parsed as HTML.
 */
(() => {
  const LABELS = {
    en: {recent: "Latest results", upcoming: "Coming up", standings: "Standings", news: "Latest headlines",
         empty: "No data right now. Open the data page for the latest updates.", newsEmpty: "No recent headlines right now.",
         pos: "#", team: "Team", played: "P", points: "Pts", final: "Final", live: "Live now", more: "Full data on Latente ↗"},
    "pt-BR": {recent: "Últimos resultados", upcoming: "Próximos jogos", standings: "Classificação", news: "Últimas notícias",
         empty: "Sem dados no momento. Abra a página de dados para ver as atualizações.", newsEmpty: "Sem notícias recentes no momento.",
         pos: "#", team: "Clube", played: "J", points: "Pts", final: "Encerrado", live: "Ao vivo", more: "Dados completos no Latente ↗"},
    "pt-PT": {recent: "Últimos resultados", upcoming: "Próximos jogos", standings: "Classificação", news: "Últimas notícias",
         empty: "Sem dados de momento. Abra a página de dados para ver as atualizações.", newsEmpty: "Sem notícias recentes de momento.",
         pos: "#", team: "Equipa", played: "J", points: "Pts", final: "Terminado", live: "Em direto", more: "Dados completos no Latente ↗"},
  };
  const CREST_HOSTS = new Set(["media.api-sports.io", "a.espncdn.com", "a1.espncdn.com", "a2.espncdn.com",
                               "cdn.espn.com", "cdn.nba.com"]);
  const FINISHED = new Set(["FT", "AET", "PEN"]);

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }
  function safeHttpUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
    } catch { return null; }
  }
  function crest(value) {
    let url;
    try { url = new URL(value); } catch { return null; }
    if (url.protocol !== "https:" || !CREST_HOSTS.has(url.hostname)) return null;
    const img = el("img", "live-crest");
    img.src = url.href; img.alt = ""; img.width = 22; img.height = 22;
    img.loading = "lazy"; img.decoding = "async"; img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove());
    return img;
  }
  function footballCrest(teamId) {
    return Number.isInteger(teamId) && teamId > 0 ? `https://media.api-sports.io/football/teams/${teamId}.png` : null;
  }
  async function getJSON(path) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 9000);
    try {
      const res = await fetch(path, {signal: ctl.signal, headers: {Accept: "application/json"}});
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  function when(iso, lang) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Intl.DateTimeFormat(lang, {day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"}).format(d);
  }
  function ago(iso, lang) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const minutes = Math.round((d.getTime() - Date.now()) / 60000);
    const rtf = new Intl.RelativeTimeFormat(lang, {numeric: "auto"});
    if (Math.abs(minutes) < 60) return rtf.format(minutes, "minute");
    const hours = Math.round(minutes / 60);
    return Math.abs(hours) < 48 ? rtf.format(hours, "hour") : rtf.format(Math.round(hours / 24), "day");
  }
  function body(card) {
    card.querySelectorAll(":scope > :not(h3)").forEach(n => n.remove());
    return card;
  }
  function notice(card, text) { body(card).append(el("p", "live-empty", text)); }

  function renderMatches(card, rows, lang, t, showScore) {
    if (!card) return;
    if (!rows.length) { notice(card, t.empty); return; }
    const list = el("ul", "live-list");
    for (const m of rows.slice(0, 5)) {
      const item = el("li", "live-match");
      for (const side of [[m.home, m.homeLogo, m.hs], [m.away, m.awayLogo, m.as]]) {
        const line = el("div", "live-team");
        const name = el("span", "n");
        const img = side[1] ? crest(side[1]) : null;
        if (img) name.append(img);
        name.append(el("span", "", side[0] || "—"));
        line.append(name);
        if ((showScore || m.live) && side[2] !== null && side[2] !== undefined) line.append(el("span", "live-score", side[2]));
        item.append(line);
      }
      item.append(el("div", "live-when", showScore ? `${t.final} · ${when(m.when, lang)}` : m.live ? t.live : when(m.when, lang)));
      list.append(item);
    }
    body(card).append(list);
  }

  function renderStandings(card, rows, t) {
    if (!card) return;
    if (!rows.length) { notice(card, t.empty); return; }
    const group = rows[0].group;
    const top = rows.filter(r => r.group === group).sort((a, b) => a.rank - b.rank).slice(0, 8);
    const table = el("table", "live-table");
    const head = el("tr");
    for (const label of [t.pos, t.team, t.played, t.points]) head.append(el("th", "", label));
    const thead = el("thead"); thead.append(head);
    const tbody = el("tbody");
    for (const r of top) {
      const tr = el("tr");
      tr.append(el("td", "", r.rank));
      const teamCell = el("td", "n");
      const img = crest(footballCrest(r.team && r.team.id));
      if (img) teamCell.append(img);
      teamCell.append(el("span", "", r.team ? r.team.name : "—"));
      tr.append(teamCell, el("td", "", r.played), el("td", "live-score", r.points));
      tbody.append(tr);
    }
    table.append(thead, tbody);
    body(card).append(table);
  }

  function renderNews(card, items, lang, t, sources, pattern) {
    if (!card) return;
    let rows = items.filter(i => safeHttpUrl(i.source_url) && i.title);
    if (sources.length) rows = rows.filter(i => sources.includes(i.source));
    if (pattern) rows = rows.filter(i => pattern.test(`${i.title} ${i.summary || ""}`));
    if (!rows.length) { notice(card, t.newsEmpty); return; }
    const list = el("ul", "live-list");
    for (const i of rows.slice(0, 4)) {
      const li = el("li", "live-headline");
      const a = el("a", "", i.title);
      a.href = safeHttpUrl(i.source_url); a.target = "_blank"; a.rel = "nofollow noopener noreferrer";
      li.append(a, el("div", "src", `${i.source} · ${ago(i.published_at, lang)}`));
      list.append(li);
    }
    body(card).append(list);
  }

  async function board(root) {
    const lang = LABELS[root.dataset.lang] ? root.dataset.lang : "en";
    const t = LABELS[lang];
    const card = name => root.querySelector(`[data-module="${name}"]`);
    for (const c of root.querySelectorAll("[data-module] > h3")) {
      const key = c.parentElement.dataset.module;
      if (t[key]) c.textContent = t[key];
    }
    const jobs = [];
    if (root.dataset.us) {
      const sport = encodeURIComponent(root.dataset.us);
      const days = [-1, 0, 1].map(o => new Date(Date.now() + o * 86400000).toISOString().slice(0, 10));
      const map = g => ({home: g.home, away: g.away, homeLogo: g.home_logo, awayLogo: g.away_logo,
                         hs: g.home_score, as: g.away_score, when: g.date, live: g.state === "in"});
      jobs.push(Promise.allSettled(days.map(d => getJSON(`/api/scoreboard/${sport}?day=${d}`))).then(async results => {
        const games = new Map();
        for (const r of results) {
          const rows = r.status === "fulfilled" && r.value && r.value.data && Array.isArray(r.value.data.games) ? r.value.data.games : [];
          for (const g of rows) if (g && g.id) games.set(String(g.id), g);
        }
        let list = [...games.values()];
        if (!list.length) {
          try {
            const u = await getJSON(`/api/us/${sport}/upcoming`);
            const data = (u && u.data) || {};
            list = [...(data.recent || []), ...(data.games || [])];
          } catch { list = []; }
        }
        const byDate = (a, b) => String(a.date || "").localeCompare(String(b.date || ""));
        const recent = list.filter(g => g.completed).sort(byDate).reverse();
        const next = list.filter(g => !g.completed && (g.state === "pre" || g.state === "in")).sort(byDate);
        renderMatches(card("recent"), recent.map(map), lang, t, true);
        renderMatches(card("upcoming"), next.map(map), lang, t, false);
      }).catch(() => { notice(card("recent"), t.empty); notice(card("upcoming"), t.empty); }));
    }
    if (root.dataset.league) {
      const id = Number(root.dataset.league);
      jobs.push(getJSON(`/api/leagues/${id}/recent`).then(json => {
        const data = (json && json.data) || {};
        const map = f => ({home: f.home && f.home.name, away: f.away && f.away.name,
                           homeLogo: footballCrest(f.home && f.home.id), awayLogo: footballCrest(f.away && f.away.id),
                           hs: f.home_goals, as: f.away_goals, when: f.kickoff});
        renderMatches(card("recent"), (data.recent || []).filter(f => FINISHED.has(f.status)).map(map), lang, t, true);
        renderMatches(card("upcoming"), (data.upcoming || []).map(map), lang, t, false);
      }).catch(() => { notice(card("recent"), t.empty); notice(card("upcoming"), t.empty); }));
      if (card("standings")) {
        jobs.push(getJSON(`/api/leagues/${id}/standings`).then(json => {
          renderStandings(card("standings"), Array.isArray(json && json.data) ? json.data : [], t);
        }).catch(() => notice(card("standings"), t.empty)));
      }
    }
    if (root.dataset.news && card("news")) {
      const sources = (root.dataset.newsSources || "").split(",").map(s => s.trim()).filter(Boolean);
      let pattern = null;
      try { pattern = root.dataset.newsMatch ? new RegExp(root.dataset.newsMatch, "i") : null; } catch { pattern = null; }
      jobs.push(getJSON(`/api/news/activity/${encodeURIComponent(root.dataset.news)}`).then(json => {
        renderNews(card("news"), Array.isArray(json && json.items) ? json.items : [], lang, t, sources, pattern);
      }).catch(() => notice(card("news"), t.newsEmpty)));
    }
    await Promise.allSettled(jobs);
  }

  document.querySelectorAll("img[data-mark]").forEach(img => {
    const drop = () => { const tile = img.parentElement; if (tile) tile.remove(); };
    if (img.complete && img.naturalWidth === 0) drop(); else img.addEventListener("error", drop, {once: true});
  });
  document.querySelectorAll("[data-live]").forEach(root => { board(root); });
})();
