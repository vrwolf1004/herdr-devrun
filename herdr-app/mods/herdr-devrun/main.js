// herdr-app view for herdr-devrun: start, stop or restart a project's dev services, open the dashboard.
// Runs the Python edition from this repo (src/devrun.py) on the project found from the focused pane's folder.

import { View, div, svg } from "gpui-kit";
import { exec, run, focused, theme, props, closeOverlay } from "herdr";

const DEVRUN = "C:/work/app/herdr-devrun/src/devrun.py";

// Runs a devrun subcommand against the focused pane's project and reports the first line of its output or error.
function devrun(cmd, cx, label) {
  const dir = focused()?.cwd;
  if (!dir) { this.status = "no folder in the focused pane"; cx.notify(); return; }
  this.status = label + "…";
  cx.notify();
  cx.spawn(async (cx) => {
    const r = await exec("python", ["-X", "utf8", DEVRUN, cmd, "--dir", dir], { timeout: 60000 })
      .catch((e) => ({ stderr: String(e) }));
    const err = (r.stderr ?? "").trim();
    this.status = err ? "error: " + err.split("\n")[0] : label + " done";
    cx.notify();
  });
}

export default class DevrunView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.status = "ready";
  }

  openDashboard() {
    // Dashboard pane to the right of the focused pane, for the focused pane's project.
    const dir = focused()?.cwd;
    if (!dir) { this.status = "no folder in the focused pane"; return; }
    run("pane.split", { direction: "right", argv: ["python", "-X", "utf8", DEVRUN, "panel", "--dir", dir] });
    closeOverlay(props().overlay);
  }

  render(cx) {
    const btn = (id, label, onClick) => div().id(id).h(34).px(12).flex().items_center().rounded(8)
      .border(1).border_color(theme().border).bg(theme().raised).text_color(theme().foreground).text_size(13)
      .on_click(onClick).child(label);
    const row = (...children) => div().flex().flex_row().gap(8).children(children);
    const card = div()
      .id("herdr-devrun").track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") closeOverlay(props().overlay); })
      .w(360).h(210).flex_none().p(16).gap(12).rounded(12).bg(theme().popover).text_color(theme().foreground).text_size(13)
      .flex().flex_col()
      .child(div().flex().flex_row().items_center().gap(8)
        .child(svg("mods/herdr-devrun/devrun.svg").size(18))
        .child(div().font_bold().child("herdr-devrun")))
      .child(div().text_color(theme().muted).text_size(11).truncate().child(this.status))
      .child(row(
        btn("herdr-devrun-up", "Start all", (_e, cx) => devrun.call(this, "up", cx, "start")),
        btn("herdr-devrun-down", "Stop all", (_e, cx) => devrun.call(this, "down", cx, "stop")),
        btn("herdr-devrun-restart", "Restart", (_e, cx) => devrun.call(this, "restart", cx, "restart"))))
      .child(row(
        btn("herdr-devrun-panel", "Open dashboard", () => this.openDashboard())));
    return div().size_full().flex().items_center().justify_center().bg(theme().popover).child(card);
  }
}
