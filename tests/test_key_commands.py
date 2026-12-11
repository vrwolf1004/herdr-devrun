import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import support  # noqa: F401  (src 경로 준비)
import i18n
import panel
import term
from core import Status


class KeyCommandsTest(unittest.TestCase):
    """수정·삭제는 줄 버튼이 안 보이는 좁은 폭에서도 단축키로 열려야 한다."""

    def setUp(self):
        i18n.set_language("en")
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.path = Path(self.folder.name) / ".herdr-devrun.json"
        services = [{"name": "web", "command": "x"}, {"name": "api", "command": "y"}]
        self.path.write_text(json.dumps({"services": services}), encoding="utf-8")
        self.panel = panel.Panel(self.path, None)
        self.panel.reload_config()
        self.panel.statuses = {"web": Status.RUNNING, "api": Status.STOPPED}
        self.panel.selected = 1

    def key(self, name):
        return term.Event("key", key=name)

    def test_ctrl_t_maps_to_edit_and_ctrl_d_to_delete(self):
        self.assertEqual(self.panel.command_for(self.key("\x14")), "edit")
        self.assertEqual(self.panel.command_for(self.key("\x04")), "delete")

    def test_ctrl_keys_are_not_used_by_other_commands(self):
        commands = [panel.KEY_COMMANDS[key] for key in panel.KEY_COMMANDS]
        self.assertEqual(len(commands), len(set(commands)))

    def test_ctrl_d_opens_delete_dialog_for_selected_service(self):
        self.panel.dispatch(self.key("\x04"))
        self.assertEqual(self.panel.dialog, {"kind": "delete", "service": self.panel.services[1]})
        self.assertEqual(self.names(), ["web", "api"])  # 확인 전에는 지우지 않는다

    def test_ctrl_t_opens_edit_form_for_selected_service(self):
        self.panel.dispatch(self.key("\x14"))
        self.assertIsNotNone(self.panel.form)
        self.assertEqual(self.panel.form["mode"], "edit")

    def names(self):
        return [each["name"] for each in json.loads(self.path.read_text(encoding="utf-8"))["services"]]


if __name__ == "__main__":
    unittest.main()
