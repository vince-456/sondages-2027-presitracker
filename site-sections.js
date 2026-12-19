
(function () {
  "use strict";

  let replayIndex = 0;
  let replayInitialized = false;
  let replayTimer = null;
  let archivePage = 1;
  const archivePageSize = 15;
  let archiveQuery = "";
  let archiveInstitute = "";
  let cachedPollGroups = [];

  function fmtPercent(value) {
    return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(value) + " %";
  }

  function buildPollGroups(rows) {
    const groups = new Map();
    for (const row of rows || []) {
      const key = [row.dateLabel, row.sondeur, row.sample ?? ""].join("|");
      if (!groups.has(key)) {
        groups.set(key, {
          dateLabel: row.dateLabel,
          date: row.date,
          timestamp: row.timestamp || 0,
          sondeur: row.sondeur || "Institut non précisé",
          sample: row.sample,
          scenarios: []
        });
      }
      groups.get(key).scenarios.push(row);
      if (row.timestamp > groups.get(key).timestamp) groups.get(key).timestamp = row.timestamp;
    }
    return Array.from(groups.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  function renderReplayTimeline() {
    const svg = document.getElementById("replayChart");
    const slider = document.getElementById("replayRange");
    const dateLabel = document.getElementById("replayDateLabel");
    const counter = document.getElementById("replayCounter");
    const legend = document.getElementById("replayLegend");
    if (!svg || !appState.dataset || !appState.dataset.waves.length) return;

    const waves = appState.dataset.waves;
    replayIndex = Math.max(0, Math.min(replayIndex, waves.length - 1));
    const wave = waves[replayIndex];
    const latestScores = (waves[waves.length - 1].avgScores || {});
    let candidates = Array.from(appState.selectedCandidates || [])
      .filter((name) => appState.dataset.candidates.includes(name));
    if (!candidates.length) {
      candidates = Object.entries(latestScores).filter((entry) => Number.isFinite(entry[1]))
        .sort((a, b) => b[1] - a[1]).slice(0, 5).map((entry) => entry[0]);
    }
    candidates = candidates.slice(0, 7);

    const w = 1000, h = 330, left = 58, right = 42, top = 18, bottom = 40;
    const plotW = w - left - right, plotH = h - top - bottom, yMax = 45;
    const x = (index) => left + (waves.length <= 1 ? 0 : (index / (waves.length - 1)) * plotW);
    const y = (score) => top + (1 - score / yMax) * plotH;
    let markup = "";
    [0, 10, 20, 30, 40].forEach((tick) => {
      const yy = y(tick);
      markup += '<line x1="' + left + '" x2="' + (w - right) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--pt-border-soft)" stroke-width="1"/>';
      markup += '<text x="' + (left - 12) + '" y="' + (yy + 4) + '" fill="var(--pt-muted)" font-size="12" text-anchor="end">' + tick + '%</text>';
    });
    const firstDate = waves[0].date;
    const lastDate = waves[waves.length - 1].date;
    markup += '<text x="' + left + '" y="' + (h - 8) + '" fill="var(--pt-muted)" font-size="11">' + escapeHtml(formatFrenchIsoDate(firstDate)) + '</text>';
    markup += '<text x="' + (w - right) + '" y="' + (h - 8) + '" fill="var(--pt-muted)" font-size="11" text-anchor="end">' + escapeHtml(formatFrenchIsoDate(lastDate)) + '</text>';

    candidates.forEach((name) => {
      const color = getCandidateColor(name, "#778899");
      const pts = [];
      for (let i = 0; i <= replayIndex; i++) {
        const score = waves[i].avgScores ? waves[i].avgScores[name] : null;
        if (Number.isFinite(score)) pts.push({ x: x(i), y: y(score), score: score });
      }
      if (!pts.length) return;
      const path = pts.map((p, index) => (index ? "L" : "M") + p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ");
      markup += '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
      const last = pts[pts.length - 1];
      markup += '<circle cx="' + last.x + '" cy="' + last.y + '" r="4.3" fill="' + color + '" stroke="var(--pt-surface)" stroke-width="1.5"/>';
    });
    svg.innerHTML = markup;
    if (slider) {
      slider.max = String(waves.length);
      slider.value = String(replayIndex + 1);
    }
    if (dateLabel) dateLabel.textContent = formatFrenchWaveDateRange(wave.periodStart, wave.periodEnd);
    if (counter) counter.textContent = "Vague " + (replayIndex + 1) + " / " + waves.length;
    if (legend) {
      legend.innerHTML = candidates.map((name) =>
        '<span class="pt-legend-item"><i class="pt-legend-swatch" style="background:' +
        getCandidateColor(name, "#778899") + '"></i>' + escapeHtml(name) + '</span>'
      ).join("");
    }
  }

  function stopReplay() {
    if (replayTimer !== null) window.clearInterval(replayTimer);
    replayTimer = null;
    const button = document.getElementById("replayToggleBtn");
    if (button) {
      button.textContent = "▶ Lire l’évolution";
      button.setAttribute("aria-pressed", "false");
    }
  }

  function toggleReplay() {
    if (replayTimer !== null) {
      stopReplay();
      return;
    }
    const waves = appState.dataset && appState.dataset.waves;
    if (!waves || waves.length < 2) return;
    if (replayIndex >= waves.length - 1) replayIndex = 0;
    const button = document.getElementById("replayToggleBtn");
    if (button) {
      button.textContent = "Ⅱ Pause";
      button.setAttribute("aria-pressed", "true");
    }
    renderReplayTimeline();
    replayTimer = window.setInterval(() => {
      if (!appState.dataset || replayIndex >= appState.dataset.waves.length - 1) {
        stopReplay();
        return;
      }
      replayIndex += 1;
      renderReplayTimeline();
    }, 420);
  }

  function renderPollingRhythm() {
    const chart = document.getElementById("rhythmChart");
    if (!chart || !appState.dataset) return;
    const groups = cachedPollGroups;
    const monthly = new Map();
    groups.forEach((group) => {
      if (!group.date) return;
      const key = group.date.slice(0, 7);
      monthly.set(key, (monthly.get(key) || 0) + 1);
    });
    const data = Array.from(monthly.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-18);
    const total = document.getElementById("rhythmSurveyTotal");
    const waveTotal = document.getElementById("rhythmWaveTotal");
    const period = document.getElementById("rhythmPeriod");
    if (total) total.textContent = String(groups.length);
    if (waveTotal) waveTotal.textContent = String(appState.dataset.waves.length);
    if (period) {
      const waves = appState.dataset.waves;
      period.textContent = formatFrenchIsoDate(waves[0].date, { month: "short", year: "numeric" }) +
        " – " + formatFrenchIsoDate(waves[waves.length - 1].date, { month: "short", year: "numeric" });
    }
    if (!data.length) {
      chart.innerHTML = '<text x="30" y="40" fill="#687582">Aucune donnée de date disponible.</text>';
      return;
    }
    const w = 1000, h = 280, left = 48, right = 20, top = 20, bottom = 55;
    const max = Math.max(1, ...data.map((d) => d[1]));
    const plotH = h - top - bottom, plotW = w - left - right;
    const step = plotW / data.length, barW = Math.min(34, step * .62);
    let markup = "";
    const tickStep = Math.max(1, Math.ceil(max / 4));
    for (let value = 0; value <= max; value += tickStep) {
      const yy = top + plotH - (value / max) * plotH;
      markup += '<line x1="' + left + '" x2="' + (w - right) + '" y1="' + yy + '" y2="' + yy + '" stroke="var(--pt-border-soft)"/>';
      markup += '<text x="' + (left - 10) + '" y="' + (yy + 4) + '" text-anchor="end" fill="var(--pt-muted)" font-size="11">' + value + '</text>';
    }
    data.forEach((entry, index) => {
      const xx = left + index * step + (step - barW) / 2;
      const barH = (entry[1] / max) * plotH;
      const yy = top + plotH - barH;
      markup += '<rect x="' + xx.toFixed(1) + '" y="' + yy.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + barH.toFixed(1) + '" rx="4" fill="var(--pt-accent)"/>';
      markup += '<text x="' + (xx + barW / 2).toFixed(1) + '" y="' + (h - 25) + '" fill="var(--pt-muted)" font-size="10" text-anchor="middle">' + entry[0].slice(5, 7) + '/' + entry[0].slice(2, 4) + '</text>';
      if (data.length < 13 || index % 2 === 0) {
        markup += '<text x="' + (xx + barW / 2).toFixed(1) + '" y="' + (yy - 6).toFixed(1) + '" fill="var(--pt-muted)" font-size="10" text-anchor="middle">' + entry[1] + '</text>';
      }
    });
    chart.innerHTML = markup;
  }

  function getArchiveFilteredGroups() {
    const q = archiveQuery.toLocaleLowerCase("fr");
    return cachedPollGroups.filter((group) => {
      if (archiveInstitute && group.sondeur !== archiveInstitute) return false;
      if (!q) return true;
      const text = [
        group.dateLabel, group.sondeur, String(group.sample || ""),
        ...group.scenarios.flatMap((row) =>
          Object.entries(row.scores || {})
            .filter((entry) => Number.isFinite(entry[1]))
            .map((entry) => entry[0])
        )
      ].join(" ").toLocaleLowerCase("fr");
      return text.includes(q);
    });
  }

  function renderPollArchive() {
    const body = document.getElementById("pollArchiveBody");
    const summary = document.getElementById("pollArchiveSummary");
    const pageLabel = document.getElementById("pollArchivePageLabel");
    const prev = document.getElementById("pollArchivePrev");
    const next = document.getElementById("pollArchiveNext");
    if (!body || !appState.dataset) return;

    const filtered = getArchiveFilteredGroups();
    const pageCount = Math.max(1, Math.ceil(filtered.length / archivePageSize));
    archivePage = Math.max(1, Math.min(archivePage, pageCount));
    const start = (archivePage - 1) * archivePageSize;
    const visible = filtered.slice(start, start + archivePageSize);

    if (summary) {
      summary.textContent = filtered.length + " sondage" + (filtered.length > 1 ? "s" : "") +
        (archiveQuery || archiveInstitute ? " correspondant(s)" : " recensé(s)") +
        " · " + appState.dataset.rows.length + " hypothèses";
    }
    if (pageLabel) pageLabel.textContent = filtered.length
      ? "Page " + archivePage + " / " + pageCount + " · " + filtered.length + " résultat(s)"
      : "Aucun résultat";
    if (prev) prev.disabled = archivePage <= 1;
    if (next) next.disabled = archivePage >= pageCount;

    if (!visible.length) {
      body.innerHTML = '<tr><td colspan="4">Aucun sondage ne correspond à cette recherche.</td></tr>';
      return;
    }

    body.innerHTML = visible.map((group) => {
      const hypothesisHtml = group.scenarios.map((row, index) => {
        const scores = Object.entries(row.scores || {})
          .filter((entry) => Number.isFinite(entry[1]))
          .sort((a, b) => b[1] - a[1])
          .map((entry) => '<span class="pt-score-pill">' + escapeHtml(entry[0]) + ' ' + fmtPercent(entry[1]) + '</span>')
          .join("");
        return '<div class="pt-scenario-block"><strong>Hypothèse ' + (index + 1) + '</strong><div class="pt-scenario-list">' +
          (scores || '<span class="pt-muted">Aucun score exploitable.</span>') + '</div></div>';
      }).join("");
      const label = group.scenarios.length + " hypothèse" + (group.scenarios.length > 1 ? "s" : "");
      return '<tr><td>' + escapeHtml(group.dateLabel || formatFrenchIsoDate(group.date)) +
        '</td><td>' + escapeHtml(group.sondeur) +
        '</td><td>' + (group.sample ? "n=" + group.sample : "—") +
        '</td><td><details><summary>' + label + '</summary>' + hypothesisHtml + '</details></td></tr>';
    }).join("");
  }

  function renderPoliticalEvents() {
    const list = document.getElementById("politicalEventsList");
    if (!list || !appState.dataset) return;
    const events = (appState.events || []).slice().sort((a, b) => b.timestamp - a.timestamp);
    if (!events.length) {
      list.innerHTML = '<p class="pt-muted">Aucun événement politique n’est disponible dans le fichier.</p>';
      return;
    }
    list.innerHTML = events.slice(0, 12).map((event) => {
      const date = formatFrenchIsoDate(event.date);
      const source = event.source
        ? '<a class="pt-event-source" href="' + escapeHtml(event.source) + '" target="_blank" rel="noopener noreferrer">Source ↗</a>'
        : "";
      return '<article class="pt-event-item"><div class="pt-event-date">' + escapeHtml(date) +
        '</div><p class="pt-event-text">' + escapeHtml(event.text) + '</p>' + source + '</article>';
    }).join("");
  }

  function ensureInstituteOptions() {
    const select = document.getElementById("pollArchiveInstitute");
    if (!select || !appState.dataset || select.dataset.populated === "true") return;
    Array.from(new Set(appState.dataset.rows.map((row) => row.sondeur).filter(Boolean))).sort()
      .forEach((name) => {
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
      });
    select.dataset.populated = "true";
  }

  function renderSupplementaryContent() {
    if (!appState.dataset) return;
    if (!replayInitialized) {
      replayIndex = appState.dataset.waves.length - 1;
      replayInitialized = true;
    }
    ensureInstituteOptions();
    cachedPollGroups = buildPollGroups(appState.dataset.rows);
    renderReplayTimeline();
    renderPollingRhythm();
    renderPollArchive();
    renderPoliticalEvents();
  }

  function bindSupplementaryControls() {
    const replayButton = document.getElementById("replayToggleBtn");
    const replayRange = document.getElementById("replayRange");
    const search = document.getElementById("pollArchiveSearch");
    const institute = document.getElementById("pollArchiveInstitute");
    const prev = document.getElementById("pollArchivePrev");
    const next = document.getElementById("pollArchiveNext");

    if (replayButton) replayButton.addEventListener("click", toggleReplay);
    if (replayRange) replayRange.addEventListener("input", function () {
      stopReplay();
      replayIndex = Math.max(0, Number(replayRange.value) - 1);
      renderReplayTimeline();
    });
    if (search) search.addEventListener("input", function () {
      archiveQuery = search.value.trim();
      archivePage = 1;
      renderPollArchive();
    });
    if (institute) institute.addEventListener("change", function () {
      archiveInstitute = institute.value;
      archivePage = 1;
      renderPollArchive();
    });
    if (prev) prev.addEventListener("click", function () {
      archivePage = Math.max(1, archivePage - 1);
      renderPollArchive();
    });
    if (next) next.addEventListener("click", function () {
      archivePage += 1;
      renderPollArchive();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) stopReplay();
    });
  }

  window.renderSupplementaryContent = renderSupplementaryContent;

  window.addEventListener("DOMContentLoaded", function () {
    bindSupplementaryControls();
    if (appState && appState.dataset) renderSupplementaryContent();
  });
})();
