# herdr-devrun

Open the palette and run `herdr-devrun: open` to see a project's dev services in one small popup: start, stop and restart them, check which are running, and start or stop the devrun server. The popup reads the project from the focused pane's folder. "Open dashboard" hands the full dashboard to a new split pane or tab.

![herdr-devrun](preview.png)

## What you see

A popup, 360 px wide and 210 px high, centered over the herdr window. Ctrl+Q or the ✕ button asks `Close this window?` first. Escape also closes it (herdr-app closes popups on Escape).

- **Title line** (top): the devrun icon, then `devrun · <project>`. It reads `devrun · no project` until the backend answers.
- **Section tabs**: `Services`, `Settings`, `Server`. The one in use has a blue border.
- **Services** (default tab): a line `N/M running`, a column header (Status, Service, Port), then one row per service: a status with its icon and colour (`● Running` green, `◐ Starting` amber, `✕ Exited` red, `○ Stopped` grey), the service name, its port, then four row buttons: `■ Stop` / `▶ Start`, `✎`, `✕`, `⊗`.
- **Settings**: language (`Change` cycles it), stop timeout in seconds (`−5` and `+5`), and the tab name, shown as "from .herdr-devrun.json".
- **Server**: `● Running` or `○ Stopped`, and the buttons `▶ Start server`, `■ Stop server`, `↻ Restart server`.
- **Bottom row**: `Start all`, `Stop all`, `Open dashboard`, `Dashboard in tab`.
- **Status line** (very bottom): the result of the last action, such as `start backend done` or `error: …`.

Colours: popup background `theme().popover`; text `theme().foreground`; muted labels `theme().muted`; buttons use `theme().raised` with a `theme().border` outline.

## How it behaves

- **Opening**: the popup runs the backend once with `status` and shows the services, settings and server it returns.
- **Row and bottom buttons**: each runs one backend command, shows `<label>…` in the status line, then the result (`<label> done`) and the new state.
- **Edit (`✎`), Delete (`✕`) and close pane (`⊗`)**: not supported yet. They only write `Edit is not supported yet` (or `Delete …`, `Closing a pane …`) in the status line.
- **Open dashboard**: runs `python -X utf8 <DEVRUN_HOME>/src/extend/devrun.py panel --dir <focused pane's folder>` in a new pane to the right, then closes the popup. **Dashboard in tab** does the same in a new tab named `devrun`. If the focused pane has no folder, the status line says `no folder in the focused pane`.
- **Escape**: closes the popup.
- **Nothing runs in the background.** The backend runs only when a button is pressed or the popup opens.

## Built from

- **mod.json**: `place: "none"`, `overlay: { kind: "popup", width: 360, height: 210 }`, one palette entry: title `herdr-devrun: open`, command `mod.open`, args `{ "name": "herdr-devrun" }`, words `herdr-devrun devrun dev services`.
- **main.js** imports: `View`, `div`, `svg` from `gpui-kit`; `exec`, `run`, `focused`, `theme`, `props`, `closeOverlay` from `herdr`.
- **Backend (`mock/devrun_mock.py`)**: `python -X utf8 <DEVRUN_HOME>/mods/herdr-devrun/mock/devrun_mock.py <command>`. It prints the whole state as JSON (`project`, `services`, `server`, `settings`). Commands: `status`, `start <name>`, `stop <name>`, `start-all`, `stop-all`, `server-start`, `server-stop`, `server-restart`, `cycle-lang`, `timeout <+/-n>`. The state lives in `herdr-devrun-mock.json` in the temp folder. No process is started.
- **Icon**: `devrun.svg`, drawn at 16 px via `svg("mods/herdr-devrun/devrun.svg")`. The path is relative to the herdr-app home, so the mod must be installed under `mods/herdr-devrun`.
- **DEVRUN_HOME**: a constant at the top of `main.js`, `C:/work/app/herdr-devrun`. Every path the mod uses is built from it. Change it when the repo moves.
- **Generated, not in git**: `gpui-kit.d.ts` and `jsconfig.json` in this folder are written by `herdr-app check`. `.gitignore` excludes them.

## Install

The repo root has `herdr-plugin.toml` for the CLI actions (`devrun: start services` and the others). The mod is separate: install this folder as a mod of herdr-app.

- Link `~/.config/herdr-app/mods/herdr-devrun` to this folder, as a junction on Windows (`New-Item -ItemType Junction`) or a symlink elsewhere.
- Check the mod: `herdr-app check mods/herdr-devrun` from the repo root.

## Watch out

- **The backend is a mock.** The services, settings and server state are virtual. Start and stop change only the state file, not the real processes. The real devrun does not yet expose status and settings to this mod.
- **Bottom row is clipped.** The popup is 210 px high, and its service list plus bottom buttons are taller. In a `herdr-app shot` the third service row and the `Start all` row are cut off. Raise `overlay.height` in `mod.json` or drop a row before shipping.
- **Hard-coded path.** `DEVRUN_HOME` points at `C:/work/app/herdr-devrun`. A copy elsewhere runs the mock from the wrong place.
- **`python`, not `python3`.** The commands call `python`. On Linux or macOS, where only `python3` exists, the popup stays on the status line `error: …`.
- **Projects are read from the pane.** `Open dashboard` uses the focused pane's folder. A pane with no folder gives the message above, not a dashboard for another project.

## Done when

- `herdr-app check mods/herdr-devrun` passes.
- `python -m unittest discover -s tests` passes in the repo root (221 tests at the time of writing).
- `herdr-app do mod.open --name herdr-devrun` opens the popup, and each service row, Settings and Server buttons change the status line and the state.
- Escape closes the popup.
