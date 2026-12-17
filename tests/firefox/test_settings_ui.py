import json
import os
import tempfile
import time
import unittest
from pathlib import Path

from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.support.ui import WebDriverWait


EXTENSION = Path(os.environ["DASTURKHAT_XPI"]).resolve()


class DasturkhatSettingsFirefoxTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.download_dir = tempfile.TemporaryDirectory(prefix="dasturkhat-downloads-")
        options = Options()
        options.add_argument("-headless")
        options.set_preference("browser.download.folderList", 2)
        options.set_preference("browser.download.dir", cls.download_dir.name)
        options.set_preference(
            "browser.helperApps.neverAsk.saveToDisk",
            "application/json,application/octet-stream",
        )
        cls.driver = webdriver.Firefox(options=options)
        cls.addon_id = cls.driver.install_addon(str(EXTENSION), temporary=True)
        if cls.addon_id != "autocorrect-fa@afshin-ir.github.io":
            raise RuntimeError(f"Unexpected extension ID: {cls.addon_id!r}")

        cls.driver.set_context("chrome")
        cls.options_url = cls.driver.execute_async_script("""
            const done = arguments[0];
            const { AddonManager } = ChromeUtils.importESModule(
              "resource://gre/modules/AddonManager.sys.mjs"
            );
            AddonManager.getAddonByID("autocorrect-fa@afshin-ir.github.io").then((addon) => {
              if (!addon) throw new Error("Installed Dasturkhat add-on was not found");
              const url = addon.optionsURL;
              if (!url || !url.startsWith("moz-extension://")) {
                throw new Error("AddonManager did not expose a WebExtension options URL");
              }
              const tab = gBrowser.addTab(url, {
                triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal()
              });
              gBrowser.selectedTab = tab;
              done(url);
            }).catch((error) => done({ error: String(error) }));
        """)
        if isinstance(cls.options_url, dict):
            raise RuntimeError(cls.options_url.get("error", "Could not open options page"))
        cls.driver.set_context("content")
        cls.driver.switch_to.window(cls.driver.window_handles[-1])
        cls.wait = WebDriverWait(cls.driver, 15)
        cls.wait.until(lambda d: d.find_element(By.ID, "official-rules-enabled"))

    @classmethod
    def tearDownClass(cls):
        if hasattr(cls, "driver"):
            cls.driver.quit()
        if hasattr(cls, "download_dir"):
            cls.download_dir.cleanup()

    def setUp(self):
        self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.clear()
              .then(() => browser.storage.local.set({ officialRulesEnabled: false }))
              .then(() => done(true))
              .catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: not d.find_element(By.ID, "official-rules-enabled").is_selected())
        self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.set({ officialRulesEnabled: true })
              .then(() => done(true))
              .catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: d.find_element(By.ID, "official-rules-enabled").is_selected())
        self.wait.until(lambda d: d.find_element(By.ID, "preferred-words"))

    def _checked(self, element_id):
        return self.driver.find_element(By.ID, element_id).is_selected()

    def _click(self, element_id):
        self.driver.find_element(By.ID, element_id).click()

    def _storage_value(self, key):
        return self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.get(arguments[1])
              .then((settings) => done(settings[arguments[1]]))
              .catch((error) => done(String(error)));
        """, key)

    def _wait_storage(self, key, expected):
        self.wait.until(lambda d: self._storage_value(key) == expected)

    def test_new_install_defaults_and_master_switch_preserve_granular_settings(self):
        self.assertTrue(self._checked("official-rules-enabled"))
        self.assertTrue(self._checked("half-space-mi"))
        self.assertFalse(self._checked("preferred-words"))

        self._click("rules-toggle")
        self.wait.until(lambda d: not d.find_element(By.ID, "rules-content").get_attribute("hidden"))
        self._click("half-space-mi")
        self._wait_storage("halfSpaceMiEnabled", False)
        self._click("official-rules-enabled")
        self._wait_storage("officialRulesEnabled", False)
        self.wait.until(
            lambda d: d.find_element(By.ID, "rules-summary").text == "غیرفعال"
        )
        self.driver.refresh()

        self.assertFalse(self._checked("official-rules-enabled"))
        self.assertFalse(self._checked("half-space-mi"))

        self._click("official-rules-enabled")
        self._wait_storage("officialRulesEnabled", True)
        self.driver.refresh()
        self.assertTrue(self._checked("official-rules-enabled"))
        self.assertFalse(self._checked("half-space-mi"))

    def test_culture_dictionary_setting_is_independent_from_master_switch(self):
        self._click("preferred-words")
        self._wait_storage("preferredWordsEnabled", True)
        self._click("official-rules-enabled")
        self._wait_storage("officialRulesEnabled", False)
        self.driver.refresh()

        self.assertFalse(self._checked("official-rules-enabled"))
        self.assertTrue(self._checked("preferred-words"))

    def test_backup_exports_and_restores_all_settings(self):
        self._click("rules-toggle")
        self.wait.until(lambda d: not d.find_element(By.ID, "rules-content").get_attribute("hidden"))
        desired = {
            "official-rules-enabled": False,
            "half-space-mi": False,
            "preferred-words": True,
            "book-preferred-spellings": False,
            "review-show-suggestions": False,
            "review-show-warnings": True,
        }
        storage_keys = {
            "official-rules-enabled": "officialRulesEnabled",
            "half-space-mi": "halfSpaceMiEnabled",
            "preferred-words": "preferredWordsEnabled",
            "book-preferred-spellings": "bookPreferredSpellingsEnabled",
            "review-show-suggestions": "reviewShowSuggestions",
            "review-show-warnings": "reviewShowWarnings",
        }
        for element_id, expected in desired.items():
            if self._checked(element_id) != expected:
                self._click(element_id)
            self._wait_storage(storage_keys[element_id], expected)

        self._click("export")
        deadline = time.time() + 15
        backups = []
        while time.time() < deadline:
            backups = list(Path(self.download_dir.name).glob("dasturkhat-backup *.json"))
            if backups:
                break
            time.sleep(0.2)
        self.assertTrue(backups, "Backup JSON was not downloaded")
        backup_path = backups[0]
        backup = json.loads(backup_path.read_text(encoding="utf-8"))
        self.assertEqual(backup.get("officialRulesEnabled"), False)
        self.assertEqual(backup.get("halfSpaceMiEnabled"), False)
        self.assertEqual(backup.get("preferredWordsEnabled"), True)
        self.assertEqual(backup.get("bookPreferredSpellingsEnabled"), False)
        self.assertEqual(backup.get("reviewShowSuggestions"), False)
        self.assertEqual(backup.get("reviewShowWarnings"), True)

        self._click("official-rules-enabled")
        self._click("preferred-words")
        self.driver.find_element(By.ID, "import-file").send_keys(str(backup_path))
        self.wait.until(
            lambda d: "پشتیبان" in d.find_element(By.ID, "import-status").text
        )
        self.driver.refresh()

        for element_id, expected in desired.items():
            self.assertEqual(
                self._checked(element_id),
                expected,
                f"{element_id} was not restored from backup",
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
