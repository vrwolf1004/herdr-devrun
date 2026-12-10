// herdr-app view for herdr-devrun: the dashboard's look, in three sections: Services, Settings, Server.
// Works for any project: it reads the project from the focused pane's folder, so nothing here is tied to one repo.

import { View, div, svg } from "gpui-kit";
import { exec, run, focused, theme, props, closeOverlay, openOverlay } from "herdr";

// Ctrl+Q or ✕ asks before closing this window; the shipped confirm mod runs the close on Enter.
const askClose = () => openOverlay({ mod: "confirm", kind: "dialog", props: { title: "Close this window?", detail: "Enter closes it. Esc keeps it open.", command: { name: "overlay.close", args: { id: props().overlay } } } });

// Where the devrun repo is installed. Every path the mod uses is built from this one value.
const DEVRUN_HOME = "C:/work/app/herdr-devrun";
const DEVRUN = DEVRUN_HOME + "/src/devrun.py";
// Backend used until the real devrun exposes status and settings: a virtual state file, no processes are started.
const BACKEND = DEVRUN_HOME + "/mods/herdr-devrun/mock/devrun_mock.py";

// Status indicators, as in the dashboard's table (docs/usage.md section 6).
const STATUS = {
  running: { icon: "●", label: "Running", color: "#2f9e44" },
  starting: { icon: "◐", label: "Starting", color: "#e8a317" },
  exited: { icon: "✕", label: "Exited", color: "#c92a2a" },
  stopped: { icon: "○", label: "Stopped", color: "#868e96" },
  waiting: { icon: "◔", label: "Waiting", color: "#868e96" },
  working: { icon: "…", label: "Working", color: "#868e96" },
};

// The sections, in the order they are shown.
const SECTIONS = [["services", "Services"], ["settings", "Settings"], ["server", "Server"]];

// Runs one backend command and stores the state it returns (project, services, server, settings).
function backend(cx, args, label) {
  this.status = label + "…";
  cx.notify();
  cx.spawn(async (cx) => {
    const r = await exec("python", ["-X", "utf8", BACKEND, ...args], { timeout: 15000 }).catch((e) => ({ stdout: "", stderr: String(e) }));
    try {
      const s = JSON.parse(r.stdout);
      this.project = s.project;
      this.services = s.services;
      this.server = s.server;
      this.settings = s.settings;
      this.status = label + " done";
    } catch {
      this.status = "error: " + String(r.stderr ?? "no output").split("\n")[0];
    }
    cx.notify();
  });
}

// Actions the backend does not support yet: say so instead of doing nothing.
function unsupported(cx, what) {
  this.status = what + " is not supported yet";
  cx.notify();
}

export default class DevrunView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    // A window does not take the keyboard when it opens, so take it once the first frame is up.
    cx.spawn(async (ac) => { await ac.sleep(50); this.handle.focus(); });
    this.status = "ready";
    this.section = "services";
    this.project = "";
    this.services = [];
    this.server = "stopped";
    this.settings = {};
    backend.call(this, cx, ["status"], "load");
  }

  // Opens the dashboard for the focused pane's project: beside the focused pane, or in a new tab.
  openDashboard(inTab) {
    const dir = focused()?.cwd;
    if (!dir) { this.status = "no folder in the focused pane"; return; }
    const argv = ["python", "-X", "utf8", DEVRUN, "panel", "--dir", dir];
    if (inTab) run("tab.new", { name: "devrun", folder: dir, argv });
    else run("pane.split", { direction: "right", argv });
    closeOverlay(props().overlay);
  }

  // Services: the dashboard's table, one row per service with its row buttons.
  servicesView(t, btn) {
    const running = this.services.filter((s) => s.state === "running").length;
    const rowOf = (s) => {
      const st = STATUS[s.state] ?? STATUS.stopped;
      const on = s.state === "running" || s.state === "starting";
      return div().id("devrun-row-" + s.name).h(32).flex().flex_row().items_center().gap(8).px(8).rounded(6)
        .child(div().w(84).text_color(st.color).child(st.icon + " " + st.label))
        .child(div().flex_1().truncate().child(s.name))
        .child(div().w(56).text_color(t.muted).child(s.port ? ":" + s.port : ""))
        .child(btn("devrun-toggle-" + s.name, on ? "■ Stop" : "▶ Start", (_e, cx) => backend.call(this, cx, [on ? "stop" : "start", s.name], (on ? "stop " : "start ") + s.name)))
        .child(btn("devrun-edit-" + s.name, "✎", (_e, cx) => unsupported.call(this, cx, "Edit")))
        .child(btn("devrun-delete-" + s.name, "✕", (_e, cx) => unsupported.call(this, cx, "Delete")))
        .child(btn("devrun-close-" + s.name, "⊗", (_e, cx) => unsupported.call(this, cx, "Closing a pane")));
    };
    return [
      div().text_color(t.muted).text_size(11).child(this.services.length ? running + "/" + this.services.length + " running" : ""),
      div().flex().flex_row().gap(8).px(8).text_color(t.muted).text_size(11)
        .child(div().w(84).child("Status")).child(div().flex_1().child("Service")).child(div().w(56).child("Port")),
      div().flex().flex_col().gap(2).children(this.services.map(rowOf)),
    ];
  }

  // Settings: the project's values, each changed in place where the backend allows it.
  settingsView(t, btn) {
    const row = (label, value, control) => div().h(34).flex().flex_row().items_center().gap(8).px(8).rounded(6)
      .child(div().w(140).text_color(t.muted).child(label))
      .child(div().flex_1().child(value))
      .child(control);
    const s = this.settings;
    return [
      row("Language", s.lang ?? "", btn("devrun-lang", "Change", (_e, cx) => backend.call(this, cx, ["cycle-lang"], "language"))),
      row("Stop timeout (s)", String(s.stop_timeout ?? ""),
        div().flex().flex_row().gap(6)
          .child(btn("devrun-timeout-down", "−5", (_e, cx) => backend.call(this, cx, ["timeout", "-5"], "timeout")))
          .child(btn("devrun-timeout-up", "+5", (_e, cx) => backend.call(this, cx, ["timeout", "5"], "timeout")))),
      row("Tab", s.tab ?? "", div().text_color(t.muted).child("from .herdr-devrun.json")),
    ];
  }

  // Server: whether the devrun server runs, and its start, stop and restart buttons.
  serverView(t, btn) {
    const on = this.server === "running";
    return [
      div().h(34).flex().flex_row().items_center().gap(8).px(8)
        .child(div().text_color(on ? STATUS.running.color : STATUS.stopped.color).child((on ? "● " : "○ ") + (on ? "Running" : "Stopped"))),
      div().flex().flex_row().gap(8)
        .child(btn("devrun-server-start", "▶ Start server", (_e, cx) => backend.call(this, cx, ["server-start"], "server start")))
        .child(btn("devrun-server-stop", "■ Stop server", (_e, cx) => backend.call(this, cx, ["server-stop"], "server stop")))
        .child(btn("devrun-server-restart", "↻ Restart server", (_e, cx) => backend.call(this, cx, ["server-restart"], "server restart"))),
    ];
  }

  render(cx) {
    const t = theme();
    const btn = (id, label, onClick) => div().id(id).h(30).px(10).flex().items_center().rounded(8)
      .border(1).border_color(t.border).bg(t.raised).text_color(t.foreground).text_size(12)
      .on_click(onClick).child(label);
    const tab = ([key, label]) => btn("devrun-section-" + key, label, (_e, cx) => { this.section = key; cx.notify(); })
      .border_color(this.section === key ? t.accent : t.border);
    const body = this.section === "settings" ? this.settingsView(t, btn)
      : this.section === "server" ? this.serverView(t, btn)
      : this.servicesView(t, btn);
    return div().id("herdr-devrun").track_focus(this.handle)
      .on_key_down((e) => { if (e.keystroke === "ctrl-q") askClose(); })
      .w_full().h_full().p(14).gap(10).bg(t.popover).text_color(t.foreground).text_size(12).flex().flex_col()
      // Title line: the icon, then "devrun · <project>" for the focused pane's folder.
      .child(div().flex().flex_row().items_center().gap(8)
        .child(svg("mods/herdr-devrun/devrun.svg").size(16))
        .child(div().font_bold().child("devrun · " + (this.project || "no project")))
        .child(div().flex_1())
        // ✕ on the title line's right: same as Ctrl+Q (asks before closing)
        .child(div().id("herdr-devrun-close").size(26).flex().items_center().justify_center().rounded(7)
          .border(1).border_color(t.border).bg(t.raised).hover((el) => el.bg(t.border)).cursor_pointer()
          .tooltip("Close").on_click(() => askClose())
          .child(svg("icons/lucide/x.svg").size(14).text_color(t.foreground))))
      // Section tabs, in order.
      .child(div().flex().flex_row().gap(6).children(SECTIONS.map(tab)))
      .child(div().flex().flex_col().gap(8).children(body))
      // Bottom buttons, like the dashboard's button row.
      .child(div().flex().flex_row().gap(8).mt_auto()
        .child(btn("devrun-up", "Start all", (_e, cx) => backend.call(this, cx, ["start-all"], "start all")))
        .child(btn("devrun-down", "Stop all", (_e, cx) => backend.call(this, cx, ["stop-all"], "stop all")))
        .child(btn("devrun-panel", "Open dashboard", () => this.openDashboard(false)))
        .child(btn("devrun-tab", "Dashboard in tab", () => this.openDashboard(true))))
      .child(div().text_color(t.muted).text_size(11).truncate().child(this.status));
  }
}
