window.STORAGE_KEY = "summer_shredded_12w_v6";

window.state = {
  currentWeek: 1,
  selectedDay: 1,
  activeWorkout: "A",
  checkin: { weight: "67.0", steps: "7000", water: "3.4", sleep: "7.5" },
  setLogs: {},
  workoutImages: {},
  workoutSessionStart: null,
  workoutHistory: [],
  dietDone: {},
  dietTargets: null,
  foodLogs: {},
  dayNotes: {}
};

window.loadState = function () {
  try {
    const raw = window.localStorage.getItem(window.STORAGE_KEY) || window.localStorage.getItem("summer_shredded_12w_v5");
    if (raw) {
      const parsed = JSON.parse(raw);
      window.state = Object.assign({}, window.state, parsed);
    }
    if (!Array.isArray(window.state.workoutHistory)) window.state.workoutHistory = [];
    if (!window.WORKOUTS.some(function (w) { return w.id === window.state.activeWorkout; })) {
      window.state.activeWorkout = "A";
    }
  } catch (e) {}
};

window.saveState = function () {
  try { window.localStorage.setItem(window.STORAGE_KEY, JSON.stringify(window.state)); } catch (e) {}
  if (typeof window.updateHomeStats === "function") window.updateHomeStats();
};
