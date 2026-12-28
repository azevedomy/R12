(function () {
  let restTimerId = null;
  let restRemaining = 0;
  let sessionIntervalId = null;
  let lastSummaryText = "";
  let kcalMode = "week";
  let calYear = new Date().getFullYear();
  let calMonth = new Date().getMonth();
  let selectedIsoDate = null;

  function parseScheme(str) {
    const clean = str.trim();
    const m = clean.match(/^(\d+)x(.+)$/i);
    if (!m) return { sets: 1, reps: clean };
    return { sets: parseInt(m[1], 10), reps: m[2].replace("a", "–") };
  }

  function formatTime(sec) {
    return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0");
  }

  function formatHMS(totalSec) {
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return [h, m, s].map(function (n) { return String(n).padStart(2, "0"); }).join(":");
  }

  function parseNum(str) {
    if (!str) return 0;
    const clean = String(str).replace(",", ".").match(/\d+(\.\d+)?/);
    return clean ? parseFloat(clean[0]) : 0;
  }

  function toIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function parseEntryIso(entry) {
    if (entry.isoDate) return entry.isoDate;
    if (entry.date && entry.date.indexOf("/") > -1) {
      const p = entry.date.split("/");
      if (p.length === 3) return p[2] + "-" + p[1].padStart(2, "0") + "-" + p[0].padStart(2, "0");
    }
    return toIsoDate(new Date());
  }

  function computeStreak(history) {
    const set = new Set(history.map(parseEntryIso));
    if (set.size === 0) return 0;
    let streak = 0;
    const cursor = new Date();
    if (!set.has(toIsoDate(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
      if (!set.has(toIsoDate(cursor))) return 0;
    }
    while (set.has(toIsoDate(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  window.setKcalMode = function (mode) {
    kcalMode = mode;
    document.getElementById("btnKcalWeek").classList.toggle("active", mode === "week");
    document.getElementById("btnKcalMonth").classList.toggle("active", mode === "month");
    window.renderGymHub();
  };

  window.changeCalendarMonth = function (delta) {
    calMonth += delta;
    if (calMonth < 0) { calMonth = 11; calYear -= 1; }
    if (calMonth > 11) { calMonth = 0; calYear += 1; }
    window.renderGymHub();
  };

  function renderWeeklyKcalChart(history, now) {
    const chartEl = document.getElementById("weeklyKcalChart");
    const peakBadge = document.getElementById("weeklyPeakBadge");
    const subtitleEl = document.getElementById("weeklyChartSubtitle");
    if (!chartEl || !peakBadge) return;

    // Início da semana atual (Segunda-feira)
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offsetFromMon = (startOfWeek.getDay() + 6) % 7;
    startOfWeek.setDate(startOfWeek.getDate() - offsetFromMon);

    const dayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const buckets = dayLabels.map(function (label, idx) {
      const d = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + idx);
      return { label: label, iso: toIsoDate(d), kcal: 0 };
    });

    const bucketMap = {};
    buckets.forEach(function (b) { bucketMap[b.iso] = b; });

    history.forEach(function (entry) {
      const iso = parseEntryIso(entry);
      if (bucketMap[iso]) {
        bucketMap[iso].kcal += (entry.kcal || 0);
      }
    });

    const maxKcal = buckets.reduce(function (m, b) { return Math.max(m, b.kcal); }, 0);
    const peakBucket = maxKcal > 0 ? buckets.find(function (b) { return b.kcal === maxKcal; }) : null;

    if (peakBucket) {
      peakBadge.textContent = "Pico: " + peakBucket.label + " (" + Math.round(peakBucket.kcal) + " kcal)";
      peakBadge.className = "badge badge-def";
    } else {
      peakBadge.textContent = "Pico: —";
      peakBadge.className = "badge badge-blue";
    }

    if (subtitleEl) {
      const endOfWeek = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + 6);
      subtitleEl.textContent = startOfWeek.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
        " – " + endOfWeek.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    }

    chartEl.innerHTML = buckets.map(function (b) {
      const pct = maxKcal > 0 ? Math.round((b.kcal / maxKcal) * 100) : 0;
      const isPeak = peakBucket && b.iso === peakBucket.iso;
      return '<div class="bar-col' + (isPeak ? " is-peak" : "") + '">' +
        '<span class="bar-val">' + (b.kcal > 0 ? Math.round(b.kcal) : "0") + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="height:' + pct + '%"></div></div>' +
        '<span class="bar-day">' + b.label + '</span>' +
        '</div>';
    }).join("");
  }

  window.renderGymHub = function () {
    const state = window.state;
    const history = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
    const order = ["A", "B", "C", "D", "E"];
    const lastEntry = history.length > 0 ? history[history.length - 1] : null;
    const nextIdx = lastEntry ? (order.indexOf(lastEntry.workoutId) + 1) % order.length : 0;
    const nextWorkout = window.WORKOUTS[nextIdx] || window.WORKOUTS[0];

    document.getElementById("hubNextWorkoutTitle").textContent = "Próximo: " + nextWorkout.title;
    document.getElementById("hubLastWorkoutInfo").textContent = lastEntry
      ? ("Último treino: " + lastEntry.title + " (" + lastEntry.date + " • " + lastEntry.durationMin + " min)")
      : "Último treino: nenhum registro ainda";

    // Filtro Semana / Mês
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
    const curMonthPrefix = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");

    const filtered = history.filter(function (item) {
      const iso = parseEntryIso(item);
      if (kcalMode === "month") return iso.indexOf(curMonthPrefix) === 0;
      const d = new Date(iso + "T12:00:00");
      return d >= weekAgo;
    });

    const kcalSum = filtered.reduce(function (acc, i) { return acc + (i.kcal || 0); }, 0);
    const kcalAvg = filtered.length > 0 ? Math.round(kcalSum / filtered.length) : 0;
    document.getElementById("hubKcalTotal").textContent = kcalSum.toLocaleString("pt-BR") + " kcal";
    document.getElementById("hubKcalAvg").textContent = "Média: " + kcalAvg + " kcal / treino (" + filtered.length + ")";

    const streak = computeStreak(history);
    const weekCount = history.filter(function (i) { return new Date(parseEntryIso(i) + "T12:00:00") >= weekAgo; }).length;
    document.getElementById("hubStreak").textContent = streak + (streak === 1 ? " dia" : " dias");
    document.getElementById("hubWeeklyGoal").textContent = "Meta semanal: " + weekCount + " / 5 treinos";

    const totalMin = history.reduce(function (acc, i) { return acc + (i.durationMin || 0); }, 0);
    const totalVol = history.reduce(function (acc, i) { return acc + (i.volumeKg || 0); }, 0);
    document.getElementById("hubTimeTotal").textContent = totalMin + " min";
    document.getElementById("hubVolumeTotal").textContent = "Volume: " + totalVol.toLocaleString("pt-BR") + " kg";

  function renderWeeklyKcalChart(history, now) {
    const chartEl = document.getElementById("weeklyKcalChart");
    const peakBadge = document.getElementById("weeklyPeakBadge");
    const subtitleEl = document.getElementById("weeklyChartSubtitle");
    if (!chartEl || !peakBadge) return;

    // Início da semana atual (Segunda-feira)
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offsetFromMon = (startOfWeek.getDay() + 6) % 7;
    startOfWeek.setDate(startOfWeek.getDate() - offsetFromMon);

    const dayLabels = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const buckets = dayLabels.map(function (label, idx) {
      const d = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + idx);
      return { label: label, iso: toIsoDate(d), kcal: 0 };
    });

    const bucketMap = {};
    buckets.forEach(function (b) { bucketMap[b.iso] = b; });

    history.forEach(function (entry) {
      const iso = parseEntryIso(entry);
      if (bucketMap[iso]) {
        bucketMap[iso].kcal += (entry.kcal || 0);
      }
    });

    const maxKcal = buckets.reduce(function (m, b) { return Math.max(m, b.kcal); }, 0);
    const peakBucket = maxKcal > 0 ? buckets.find(function (b) { return b.kcal === maxKcal; }) : null;

    if (peakBucket) {
      peakBadge.textContent = "Pico: " + peakBucket.label + " (" + Math.round(peakBucket.kcal) + " kcal)";
      peakBadge.className = "badge badge-def";
    } else {
      peakBadge.textContent = "Pico: —";
      peakBadge.className = "badge badge-blue";
    }

    if (subtitleEl) {
      const endOfWeek = new Date(startOfWeek.getFullYear(), startOfWeek.getMonth(), startOfWeek.getDate() + 6);
      subtitleEl.textContent = startOfWeek.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) +
        " – " + endOfWeek.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    }

    chartEl.innerHTML = buckets.map(function (b) {
      const pct = maxKcal > 0 ? Math.round((b.kcal / maxKcal) * 100) : 0;
      const isPeak = peakBucket && b.iso === peakBucket.iso;
      return '<div class="bar-col' + (isPeak ? " is-peak" : "") + '">' +
        '<span class="bar-val">' + (b.kcal > 0 ? Math.round(b.kcal) : "0") + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="height:' + pct + '%"></div></div>' +
        '<span class="bar-day">' + b.label + '</span>' +
        '</div>';
    }).join("");
  }

    renderWeeklyKcalChart(history, now);

    // Calendário
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    document.getElementById("calCurrentMonth").textContent = monthNames[calMonth] + " " + calYear;

    const byDate = {};
    history.forEach(function (entry) {
      const iso = parseEntryIso(entry);
      if (!byDate[iso]) byDate[iso] = [];
      byDate[iso].push(entry);
    });

    const firstDay = new Date(calYear, calMonth, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const grid = document.getElementById("calGrid");
    grid.innerHTML = "";

    for (let e = 0; e < startOffset; e++) {
      const empty = document.createElement("div");
      empty.className = "cal-day empty";
      grid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = calYear + "-" + String(calMonth + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const entries = byDate[iso];
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-day" + (entries ? " trained" : "") + (selectedIsoDate === iso ? " selected" : "");
      cell.textContent = String(day);
      if (entries) {
        cell.addEventListener("click", function () {
          selectedIsoDate = iso;
          const totalD = entries.reduce(function (a, x) { return a + (x.kcal || 0); }, 0);
          const names = entries.map(function (x) { return "Treino " + x.workoutId + " (" + x.durationMin + "m)"; }).join(", ");
          document.getElementById("calDetail").textContent = day + "/" + (calMonth + 1) + ": " + names + " • ~" + totalD + " kcal";
          window.renderGymHub();
        });
      }
      grid.appendChild(cell);
    }

    // Distribuição por grupo/foco
    const focusCounts = {};
    history.forEach(function (entry) {
      const w = window.WORKOUTS.find(function (x) { return x.id === entry.workoutId; });
      const tag = (w && w.groupTag) || ("Treino " + entry.workoutId);
      focusCounts[tag] = (focusCounts[tag] || 0) + 1;
    });

    const distEl = document.getElementById("focusDistribution");
    const keys = Object.keys(focusCounts);
    if (keys.length === 0) {
      distEl.innerHTML = '<p class="detail-subtitle">Finalize seu primeiro treino para ver a distribuição.</p>';
    } else {
      distEl.innerHTML = keys.map(function (k) {
        const pct = Math.round((focusCounts[k] / history.length) * 100);
        return '<div class="focus-row"><div class="focus-meta"><span>' + k + '</span><strong>' + pct + '% (' + focusCounts[k] + ')</strong></div><div class="focus-bar-bg"><div class="focus-bar-fill" style="width:' + pct + '%"></div></div></div>';
      }).join("");
    }

    // Histórico recente
    const histEl = document.getElementById("historyList");
    if (history.length === 0) {
      histEl.innerHTML = '<p class="detail-subtitle">Nenhum treino finalizado ainda.</p>';
    } else {
      histEl.innerHTML = history.slice().reverse().slice(0, 8).map(function (entry) {
        return '<div class="history-item"><div><strong>' + entry.title + '</strong><span>' + entry.date + ' • Sem ' + entry.week + ' • ' + entry.durationMin + ' min • ' + (entry.volumeKg || 0).toLocaleString("pt-BR") + ' kg</span></div><div class="history-right"><span class="kcal">~' + (entry.kcal || 0) + ' kcal</span><span>' + entry.doneSets + '/' + entry.totalSets + ' séries</span></div></div>';
      }).join("");
    }
  };

  function parseNumSafe(str) {
    return parseNum(str);
  }

  function updateSessionUI() {
    const statusEl = document.getElementById("sessionStatus");
    const timeEl = document.getElementById("sessionTime");
    const btnStart = document.getElementById("btnStartSession");
    const btnCancel = document.getElementById("btnCancelSession");
    if (!statusEl || !timeEl) return;

    if (window.state.workoutSessionStart) {
      const elapsedSec = Math.max(0, Math.floor((Date.now() - window.state.workoutSessionStart) / 1000));
      statusEl.textContent = "Treino em andamento";
      timeEl.textContent = formatHMS(elapsedSec);
      btnStart.style.display = "none";
      btnCancel.style.display = "inline-block";
    } else {
      statusEl.textContent = "Sessão não iniciada";
      timeEl.textContent = "00:00:00";
      btnStart.style.display = "inline-block";
      btnCancel.style.display = "none";
    }
  }

  window.ensureSessionTicker = function () {
    if (sessionIntervalId !== null) window.clearInterval(sessionIntervalId);
    updateSessionUI();
    if (window.state.workoutSessionStart) {
      sessionIntervalId = window.setInterval(updateSessionUI, 1000);
    }
  };

  window.startWorkoutSession = function () {
    if (!window.state.workoutSessionStart) {
      window.state.workoutSessionStart = Date.now();
      window.saveState();
    }
    window.ensureSessionTicker();
  };

  window.cancelWorkoutSession = function () {
    window.state.workoutSessionStart = null;
    window.saveState();
    window.ensureSessionTicker();
  };

  window.startRestTimer = function (seconds, exName) {
    if (!seconds || seconds <= 0) return;
    window.stopRestTimer();
    restRemaining = seconds;
    document.getElementById("restLabel").textContent = "Descanso (mín. 90s • máx. 300s) • " + exName;
    document.getElementById("restTime").textContent = formatTime(restRemaining);
    document.getElementById("restBar").classList.add("active");
    restTimerId = window.setInterval(function () {
      restRemaining -= 1;
      if (restRemaining <= 0) {
        window.stopRestTimer();
        document.getElementById("restTime").textContent = "00:00";
        if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      } else {
        document.getElementById("restTime").textContent = formatTime(restRemaining);
      }
    }, 1000);
  };

  window.stopRestTimer = function () {
    if (restTimerId !== null) {
      window.clearInterval(restTimerId);
      restTimerId = null;
    }
    document.getElementById("restBar").classList.remove("active");
  };

  window.extendRestTimer = function (seconds) {
    restRemaining += seconds;
    if (restRemaining > 300) restRemaining = 300;
    document.getElementById("restTime").textContent = formatTime(restRemaining);
  };

  window.finishWorkout = function () {
    const state = window.state;
    const weekIdx = Math.max(0, Math.min(11, state.currentWeek - 1));
    const workout = window.WORKOUTS.find(function (w) { return w.id === state.activeWorkout; }) || window.WORKOUTS[0];
    const bodyWeight = parseFloat(state.checkin.weight) || 67;

    let totalSets = 0;
    let doneSets = 0;
    let totalVolume = 0;
    let cardioDone = false;
    let cardioMin = 0;
    let cardioType = "";
    const exerciseLines = [];

    workout.exercises.forEach(function (ex, exIdx) {
      const parsed = parseScheme(ex.prog[weekIdx]);
      const exKey = "w" + state.currentWeek + "_" + workout.id + "_" + exIdx;
      const setTexts = [];

      for (let s = 1; s <= parsed.sets; s++) {
        const sKey = exKey + "_" + s;
        const log = state.setLogs[sKey] || { weight: "", reps: "", done: false };
        if (ex.isCardio) {
          if (log.done) {
            cardioDone = true;
            cardioType = ex.cardioType || "incline";
            cardioMin = parseNumSafe(log.weight) || (cardioType === "run" ? 35 : 40);
            setTexts.push("Concluído (" + (log.weight || (cardioMin + " min")) + (log.reps ? " | " + log.reps : "") + ")");
          }
        } else {
          totalSets += 1;
          if (log.done) {
            doneSets += 1;
            const wVal = parseNumSafe(log.weight);
            const rVal = parseNumSafe(log.reps) || parseNumSafe(parsed.reps);
            totalVolume += wVal * rVal;
            setTexts.push(s + "ª: " + (wVal > 0 ? wVal + "kg" : "—") + " x " + (log.reps || parsed.reps));
          }
        }
      }

      if (setTexts.length > 0) {
        exerciseLines.push("• " + ex.name + "\n  " + setTexts.join(" | "));
      }
    });

    const elapsedSec = state.workoutSessionStart
      ? Math.max(60, Math.floor((Date.now() - state.workoutSessionStart) / 1000))
      : Math.max(30, doneSets * 3 + (cardioDone ? cardioMin : 0)) * 60;
    const totalMin = Math.round(elapsedSec / 60);
    const gymMin = Math.max(0, totalMin - (cardioDone ? cardioMin : 0));

    const gymKcal = Math.round(4.5 * bodyWeight * (gymMin / 60));
    const cardioMet = cardioType === "run" ? 8.5 : 6.0;
    const cardioKcal = cardioDone ? Math.round(cardioMet * bodyWeight * (cardioMin / 60)) : 0;
    const totalKcal = gymKcal + cardioKcal;

    const now = new Date();
    const todayStr = now.toLocaleDateString("pt-BR");
    const entry = {
      date: todayStr,
      isoDate: toIsoDate(now),
      week: state.currentWeek,
      workoutId: workout.id,
      title: workout.title,
      durationMin: totalMin,
      doneSets: doneSets,
      totalSets: totalSets,
      volumeKg: Math.round(totalVolume),
      kcal: totalKcal,
      cardioDone: cardioDone
    };
    state.workoutHistory.push(entry);
    state.workoutSessionStart = null;
    window.stopRestTimer();
    window.saveState();
    window.ensureSessionTicker();

    lastSummaryText = [
      "📊 RESUMO DO TREINO — Summer Shredded 12W",
      "Data: " + todayStr + " | Peso: " + bodyWeight + " kg",
      "Semana " + state.currentWeek + " • " + workout.title,
      "Duração: " + formatHMS(elapsedSec) + " (" + totalMin + " min)",
      "Séries concluídas: " + doneSets + "/" + totalSets,
      "Volume total (tonelagem): " + Math.round(totalVolume).toLocaleString("pt-BR") + " kg",
      "Calorias estimadas: ~" + totalKcal + " kcal (Musculação: ~" + gymKcal + " | Cardio: ~" + cardioKcal + ")",
      "",
      "Exercícios realizados:",
      exerciseLines.length > 0 ? exerciseLines.join("\n") : "(Nenhuma série marcada como concluída)"
    ].join("\n");

    document.getElementById("summaryTitle").textContent = "Treino Finalizado!";
    document.getElementById("summarySubtitle").textContent = "Semana " + state.currentWeek + " • " + workout.title;
    document.getElementById("summaryStats").innerHTML =
      '<div class="sum-box"><div class="s-label">Duração</div><div class="s-val">' + formatHMS(elapsedSec) + '</div></div>' +
      '<div class="sum-box"><div class="s-label">Séries OK</div><div class="s-val">' + doneSets + ' / ' + totalSets + '</div></div>' +
      '<div class="sum-box"><div class="s-label">Volume Total</div><div class="s-val">' + Math.round(totalVolume).toLocaleString("pt-BR") + ' kg</div></div>' +
      '<div class="sum-box"><div class="s-label">Calorias Est.</div><div class="s-val">~' + totalKcal + ' kcal</div></div>';
    document.getElementById("summaryDetails").textContent = lastSummaryText;
    document.getElementById("copyFeedback").textContent = "";
    document.getElementById("summaryModal").classList.add("active");
  };

  window.copyLastSummary = function () {
    const fb = document.getElementById("copyFeedback");
    if (!lastSummaryText) return;
    function onSuccess() {
      fb.textContent = "✓ Copiado! Agora é só colar aqui no chat.";
      window.setTimeout(function () { fb.textContent = ""; }, 4000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lastSummaryText).then(onSuccess).catch(function () {
        fallbackCopy(lastSummaryText, onSuccess, fb);
      });
    } else {
      fallbackCopy(lastSummaryText, onSuccess, fb);
    }
  };

  function fallbackCopy(text, onSuccess, fb) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      onSuccess();
    } catch (e) {
      fb.textContent = "Não foi possível copiar automaticamente. Selecione o texto acima.";
    }
  }

  window.renderWorkouts = function () {
    const state = window.state;
    const workouts = window.WORKOUTS;
    const weekIdx = Math.max(0, Math.min(11, state.currentWeek - 1));
    document.getElementById("gymWeekTitle").textContent = "Semana " + state.currentWeek + " de 12";
    window.ensureSessionTicker();

    const pills = document.getElementById("workoutPills");
    pills.innerHTML = "";
    workouts.forEach(function (w) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pill" + (w.id === state.activeWorkout ? " active" : "");
      btn.textContent = "Treino " + w.id;
      btn.addEventListener("click", function () {
        state.activeWorkout = w.id;
        window.saveState();
        window.renderWorkouts();
      });
      pills.appendChild(btn);
    });

    const workout = workouts.find(function (w) { return w.id === state.activeWorkout; }) || workouts[0];
    const container = document.getElementById("workoutContainer");
    container.innerHTML = "";

    const headerCard = document.createElement("div");
    headerCard.className = "card";
    headerCard.innerHTML = '<div class="card-header" style="margin-bottom:0;"><div><h3>' + workout.title + '</h3></div><span class="badge badge-blue">' + workout.focus + '</span></div>';

    const imgBox = document.createElement("div");
    imgBox.className = "workout-img-box";
    const imgPreview = document.createElement("img");
    imgPreview.className = "workout-img-preview" + (state.workoutImages[workout.id] ? " visible" : "");
    if (state.workoutImages[workout.id]) imgPreview.src = state.workoutImages[workout.id];
    imgPreview.alt = "Imagem do " + workout.title;
    imgBox.appendChild(imgPreview);

    const imgActions = document.createElement("div");
    imgActions.className = "workout-img-actions";
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (evt) {
        state.workoutImages[workout.id] = evt.target.result;
        window.saveState();
        window.renderWorkouts();
      };
      reader.readAsDataURL(file);
    });

    const addImgBtn = document.createElement("button");
    addImgBtn.type = "button";
    addImgBtn.className = "btn-small";
    addImgBtn.textContent = state.workoutImages[workout.id] ? "Trocar imagem do treino" : "+ Adicionar imagem do treino";
    addImgBtn.addEventListener("click", function () { fileInput.click(); });
    imgActions.appendChild(fileInput);
    imgActions.appendChild(addImgBtn);

    if (state.workoutImages[workout.id]) {
      const remBtn = document.createElement("button");
      remBtn.type = "button";
      remBtn.className = "btn-small danger";
      remBtn.textContent = "Remover imagem";
      remBtn.addEventListener("click", function () {
        delete state.workoutImages[workout.id];
        window.saveState();
        window.renderWorkouts();
      });
      imgActions.appendChild(remBtn);
    }
    imgBox.appendChild(imgActions);
    headerCard.appendChild(imgBox);

    const clearAllBtn = document.createElement("button");
    clearAllBtn.type = "button";
    clearAllBtn.className = "btn-outline";
    clearAllBtn.textContent = "Desmarcar séries desta semana neste treino";
    clearAllBtn.addEventListener("click", function () {
      const prefix = "w" + state.currentWeek + "_" + workout.id + "_";
      Object.keys(state.setLogs).forEach(function (k) {
        if (k.indexOf(prefix) === 0) state.setLogs[k].done = false;
      });
      window.saveState();
      window.renderWorkouts();
    });
    headerCard.appendChild(clearAllBtn);
    container.appendChild(headerCard);

    workout.exercises.forEach(function (ex, exIdx) {
      const parsed = parseScheme(ex.prog[weekIdx]);
      const exKey = "w" + state.currentWeek + "_" + workout.id + "_" + exIdx;
      const card = document.createElement("div");
      card.className = "ex-card" + (ex.isCardio ? " cardio-finisher" : "");
      card.innerHTML = '<div><div class="ex-title">' + ex.name + '</div><div class="ex-meta">Semana ' + state.currentWeek + ': <strong>' + parsed.sets + ' bloco(s) • ' + parsed.reps + '</strong> • Descanso: ' + (ex.rest > 0 ? '90s–300s' : 'Encerramento') + '</div></div><div class="ex-instructions">' + ex.instructions + '</div>';

      const table = document.createElement("div");
      table.className = "sets-table";
      table.innerHTML = ex.isCardio
        ? '<div class="set-header"><div>Bloco</div><div>Tempo / Vel.</div><div>Obs.</div><div>OK</div></div>'
        : '<div class="set-header"><div>Série</div><div>Carga (kg)</div><div>Reps</div><div>OK</div></div>';

      for (let s = 1; s <= parsed.sets; s++) {
        const sKey = exKey + "_" + s;
        const log = state.setLogs[sKey] || { weight: "", reps: "", done: false };
        const row = document.createElement("div");
        row.className = "set-row" + (log.done ? " done" : "");

        const num = document.createElement("div");
        num.className = "set-num";
        num.textContent = s + "ª";

        const wInput = document.createElement("input");
        wInput.type = "text";
        wInput.placeholder = ex.isCardio ? "40 min / 4km/h" : "kg";
        wInput.value = log.weight || "";
        wInput.addEventListener("input", function () {
          state.setLogs[sKey] = Object.assign({ weight: "", reps: "", done: false }, state.setLogs[sKey], { weight: wInput.value });
          window.saveState();
        });

        const rInput = document.createElement("input");
        rInput.type = "text";
        rInput.placeholder = parsed.reps;
        rInput.value = log.reps || "";
        rInput.addEventListener("input", function () {
          state.setLogs[sKey] = Object.assign({ weight: "", reps: "", done: false }, state.setLogs[sKey], { reps: rInput.value });
          window.saveState();
        });

        const cInput = document.createElement("input");
        cInput.type = "checkbox";
        cInput.checked = !!log.done;
        cInput.addEventListener("change", function () {
          state.setLogs[sKey] = Object.assign({ weight: "", reps: "", done: false }, state.setLogs[sKey], { done: cInput.checked });
          row.className = "set-row" + (cInput.checked ? " done" : "");
          window.saveState();
          if (cInput.checked) {
            if (!state.workoutSessionStart) window.startWorkoutSession();
            if (ex.rest > 0) window.startRestTimer(ex.rest, ex.name);
          }
        });

        row.appendChild(num);
        row.appendChild(wInput);
        row.appendChild(rInput);
        row.appendChild(cInput);
        table.appendChild(row);
      }

      card.appendChild(table);
      container.appendChild(card);
    });
  };
})();
