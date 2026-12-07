"""Virtual devrun backend for the herdr-app card: keeps service state in a JSON file and answers the dashboard's calls.

Usage: python devrun_mock.py status | start <name> | stop <name> | start-all | stop-all
Prints the full state as JSON after every command. Not the real devrun: no processes are started.
"""
import json
import os
import sys
import tempfile

STATE = os.path.join(tempfile.gettempdir(), "herdr-devrun-mock.json")
DEFAULT = {
    "project": "my-project",
    "services": [
        {"name": "backend", "port": 8080, "state": "running"},
        {"name": "frontend", "port": 5173, "state": "starting"},
        {"name": "worker", "port": None, "state": "stopped"},
    ],
    "server": "running",
    "settings": {"lang": "en", "stop_timeout": 10, "tab": "app"},
}


def load():
    try:
        with open(STATE, encoding="utf-8") as f:
            state = json.load(f)
    except (OSError, ValueError):
        state = json.loads(json.dumps(DEFAULT))
    for key, value in DEFAULT.items():  # a state file from an older version lacks the newer keys
        state.setdefault(key, json.loads(json.dumps(value)))
    return state


def save(state):
    with open(STATE, "w", encoding="utf-8") as f:
        json.dump(state, f, ensure_ascii=False)


def set_state(state, name, value):
    for s in state["services"]:
        if name is None or s["name"] == name:
            s["state"] = value


LANGS = ["en", "ko", "ja"]


def main(argv):
    state = load()
    cmd = argv[1] if len(argv) > 1 else "status"
    if cmd == "server-start":
        state["server"] = "running"
    elif cmd == "server-stop":
        state["server"] = "stopped"
        set_state(state, None, "stopped")
    elif cmd == "server-restart":
        state["server"] = "running"
        set_state(state, None, "stopped")
    elif cmd == "cycle-lang":
        i = LANGS.index(state["settings"]["lang"])
        state["settings"]["lang"] = LANGS[(i + 1) % len(LANGS)]
    elif cmd == "timeout":
        t = state["settings"]["stop_timeout"] + int(argv[2])
        state["settings"]["stop_timeout"] = min(60, max(1, t))
    elif cmd == "start":
        set_state(state, argv[2], "running")
    elif cmd == "stop":
        set_state(state, argv[2], "stopped")
    elif cmd == "start-all":
        set_state(state, None, "running")
    elif cmd == "stop-all":
        set_state(state, None, "stopped")
    save(state)
    print(json.dumps(state, ensure_ascii=False))


if __name__ == "__main__":
    main(sys.argv)
