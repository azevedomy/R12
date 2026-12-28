(function () {
  let currentView = "home";

  window.updateHomeStats = function () {
    const state = window.state;
    document.getElementById("statWeek").textContent = state.currentWeek + " / 12";
    const doneCount = Object.values(state.dietDone).filter(Boolean).length;
    document.getElementById("statDietDone").textContent = doneCount + " / 84";
    document.getElementById("statWeight").textContent = (state.checkin.weight || "67.0") + " kg";
    document.getElementById("inputWeight").value = state.checkin.weight || "";
    document.getElementById("inputSteps").value = state.checkin.steps || "";
    document.getElementById("inputWater").value = state.checkin.water || "";
    document.getElementById("inputSleep").value = state.checkin.sleep || "";
  };

  function navigate(view) {
    currentView = view;
    document.querySelectorAll(".view").forEach(function (v) { v.classList.remove("active"); });
    const target = document.getElementById("view-" + view);
    if (target) target.classList.add("active");
    const btnBack = document.getElementById("btnBack");
    const subtitle = document.getElementById("headerSubtitle");

    if (view === "home") {
      btnBack.style.display = "none";
      subtitle.textContent = "Dashboard Principal • 12 Semanas";
    } else if (view === "gym-hub") {
      btnBack.style.display = "inline-block";
      btnBack.textContent = "← Início";
      subtitle.textContent = "Musculação • Hub, Frequência & Histórico";
      window.renderGymHub();
    } else if (view === "gym") {
      btnBack.style.display = "inline-block";
      btnBack.textContent = "← Hub";
      subtitle.textContent = "Treinos A–E • Cronômetro & Cardio Final";
      window.renderWorkouts();
    } else if (view === "diet") {
      btnBack.style.display = "inline-block";
      btnBack.textContent = "← Início";
      subtitle.textContent = "Dieta • Banco de Alimentos & Saldo";
      window.populateFoodSelect();
      window.renderDietWeek();
      window.renderDayDetail();
    }
    window.scrollTo(0, 0);
  }

  function saveCheckin() {
    window.state.checkin = {
      weight: document.getElementById("inputWeight").value,
      steps: document.getElementById("inputSteps").value,
      water: document.getElementById("inputWater").value,
      sleep: document.getElementById("inputSleep").value
    };
    window.saveState();
  }

  function changeWeek(delta) {
    const next = window.state.currentWeek + delta;
    if (next < 1 || next > 12) return;
    window.state.currentWeek = next;
    window.state.selectedDay = (next - 1) * 7 + 1;
    window.saveState();
    window.renderWorkouts();
    window.renderDietWeek();
    window.renderDayDetail();
  }

  function closeSummaryModal(goHub) {
    document.getElementById("summaryModal").classList.remove("active");
    if (goHub) navigate("gym-hub");
  }

  function bindEvents() {
    document.getElementById("btnOpenGym").addEventListener("click", function () { navigate("gym-hub"); });
    document.getElementById("btnGoTrain").addEventListener("click", function () { navigate("gym"); });
    document.getElementById("btnOpenDiet").addEventListener("click", function () { navigate("diet"); });

    document.getElementById("btnBack").addEventListener("click", function () {
      if (currentView === "gym") navigate("gym-hub");
      else navigate("home");
    });

    document.getElementById("btnKcalWeek").addEventListener("click", function () { window.setKcalMode("week"); });
    document.getElementById("btnKcalMonth").addEventListener("click", function () { window.setKcalMode("month"); });
    document.getElementById("btnCalPrev").addEventListener("click", function () { window.changeCalendarMonth(-1); });
    document.getElementById("btnCalNext").addEventListener("click", function () { window.changeCalendarMonth(1); });

    document.getElementById("btnPrevWeek").addEventListener("click", function () { changeWeek(-1); });
    document.getElementById("btnNextWeek").addEventListener("click", function () { changeWeek(1); });
    document.getElementById("btnGymPrevWeek").addEventListener("click", function () { changeWeek(-1); });
    document.getElementById("btnGymNextWeek").addEventListener("click", function () { changeWeek(1); });
    document.getElementById("foodSelect").addEventListener("change", window.syncFoodQtyLabel);

    document.getElementById("btnStartSession").addEventListener("click", window.startWorkoutSession);
    document.getElementById("btnCancelSession").addEventListener("click", window.cancelWorkoutSession);
    document.getElementById("btnFinishWorkout").addEventListener("click", window.finishWorkout);
    document.getElementById("btnCopySummary").addEventListener("click", window.copyLastSummary);
    document.getElementById("btnCloseSummary").addEventListener("click", function () { closeSummaryModal(false); });
    document.getElementById("btnDoneSummary").addEventListener("click", function () { closeSummaryModal(true); });

    document.getElementById("btnAddFood").addEventListener("click", function () {
      const id = document.getElementById("foodSelect").value;
      const qty = parseFloat(document.getElementById("foodQty").value) || 0;
      const item = window.FOOD_DB.find(function (f) { return f.id === id; });
      if (!item || qty <= 0) return;
      const factor = qty / item.base;
      const day = window.state.selectedDay;
      if (!window.state.foodLogs[day]) window.state.foodLogs[day] = [];
      window.state.foodLogs[day].push({
        id: item.id, name: item.name, qty: qty, unit: item.unit,
        kcal: item.kcal * factor, p: item.p * factor, c: item.c * factor, f: item.f * factor
      });
      window.saveState();
      window.renderDayDetail();
    });

    document.getElementById("btnAddCustomFood").addEventListener("click", function () {
      const name = (document.getElementById("customName").value || "Avulso / Extra").trim();
      const kcal = parseFloat(document.getElementById("customKcal").value) || 0;
      const p = parseFloat(document.getElementById("customProt").value) || 0;
      const c = parseFloat(document.getElementById("customCarb").value) || 0;
      const f = parseFloat(document.getElementById("customFat").value) || 0;
      const day = window.state.selectedDay;
      if (!window.state.foodLogs[day]) window.state.foodLogs[day] = [];
      window.state.foodLogs[day].push({ id: "custom", name: name, qty: 1, unit: "porção", kcal: kcal, p: p, c: c, f: f });
      document.getElementById("customName").value = "";
      document.getElementById("customKcal").value = "";
      document.getElementById("customProt").value = "";
      document.getElementById("customCarb").value = "";
      document.getElementById("customFat").value = "";
      window.saveState();
      window.renderDayDetail();
    });

    document.getElementById("btnRestPlus").addEventListener("click", function () { window.extendRestTimer(30); });
    document.getElementById("btnRestStop").addEventListener("click", window.stopRestTimer);

    ["inputWeight", "inputSteps", "inputWater", "inputSleep"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", saveCheckin);
    });

    document.getElementById("dayNotes").addEventListener("input", function () {
      window.state.dayNotes[window.state.selectedDay] = this.value;
      window.saveState();
    });

    document.getElementById("btnToggleDayDone").addEventListener("click", function () {
      window.state.dietDone[window.state.selectedDay] = !window.state.dietDone[window.state.selectedDay];
      window.saveState();
      window.renderDietWeek();
      window.renderDayDetail();
    });
  }

  window.loadState();
  bindEvents();
  window.updateHomeStats();
})();
