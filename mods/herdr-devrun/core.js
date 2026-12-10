// Pure helpers for the devrun view: the status table, the sections, and the rules that read a service's state.
// No herdr or UI calls here, so this file can be read and reasoned about on its own.

// Status indicators, as in the dashboard's table (docs/usage.md section 6).
export const STATUS = {
  running: { icon: "●", label: "Running", color: "#2f9e44" },
  starting: { icon: "◐", label: "Starting", color: "#e8a317" },
  exited: { icon: "✕", label: "Exited", color: "#c92a2a" },
  stopped: { icon: "○", label: "Stopped", color: "#868e96" },
  waiting: { icon: "◔", label: "Waiting", color: "#868e96" },
  working: { icon: "…", label: "Working", color: "#868e96" },
};

// The sections, in the order they are shown.
export const SECTIONS = [["services", "Services"], ["settings", "Settings"], ["server", "Server"]];

// A service row shows its "Stop" button while it runs or starts.
export const isOn = (state) => state === "running" || state === "starting";

// How many services are running.
export const runningCount = (services) => services.filter((s) => s.state === "running").length;

// The devrun server counts as on only in the "running" state.
export const serverOn = (server) => server === "running";
