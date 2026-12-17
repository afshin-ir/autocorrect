import json
import os
import re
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

        cls.wait = WebDriverWait(cls.driver, 15)
        cls.driver.get("about:debugging#/runtime/this-firefox")
        cls.wait.until(lambda d: d.execute_script("""
            const roots = [document];
            const seen = new Set();
            while (roots.length) {
              const root = roots.pop();
              if (seen.has(root)) continue;
              seen.add(root);
              for (const element of root.querySelectorAll("*")) {
                if (element.shadowRoot) roots.push(element.shadowRoot);
              }
            }
            return [...seen].some((root) => root.querySelector("addon-card"));
        """))
        manifest_urls = cls.driver.execute_script("""
            const roots = [document];
            const seen = new Set();
            const urls = [];
            while (roots.length) {
              const root = roots.pop();
              if (seen.has(root)) continue;
              seen.add(root);
              for (const anchor of root.querySelectorAll('a[href^="moz-extension://"]')) {
                if (anchor.href.endsWith("/manifest.json")) urls.push(anchor.href);
              }
              for (const element of root.querySelectorAll("*")) {
                if (element.shadowRoot) roots.push(element.shadowRoot);
              }
            }
            return urls;
        """)
        if not manifest_urls:
            raise RuntimeError("Could not locate the installed extension's manifest URL in about:debugging")
        cls.options_url = manifest_urls[0].removesuffix("manifest.json") + "options.html"
        cls.driver.get(cls.options_url)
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
            browser.storage.local.clear().then(() => done(true)).catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: d.find_element(By.ID, "official-rules-enabled"))
        self.wait.until(lambda d: d.find_element(By.ID, "preferred-words"))
        self.wait.until(lambda d: d.find_element(By.ID, "count").text != "در حال بارگذاری…")

    def _checked(self, element_id):
        return self.driver.find_element(By.ID, element_id).is_selected()

    def _click(self, element_id):
        self.driver.find_element(By.ID, element_id).click()

    def test_new_install_defaults_and_master_switch_preserve_granular_settings(self):
        self.assertTrue(self._checked("official-rules-enabled"))
        self.assertTrue(self._checked("half-space-mi"))
        self.assertFalse(self._checked("preferred-words"))

        self._click("half-space-mi")
        self.wait.until(lambda d: "ذخیره شد" in d.find_element(By.ID, "status").text)
        self._click("official-rules-enabled")
        self.wait.until(lambda d: "ذخیره شد" in d.find_element(By.ID, "status").text)
        self.wait.until(
            lambda d: d.find_element(By.ID, "rules-summary").text == "غیرفعال"
        )
        self.driver.refresh()

        self.assertFalse(self._checked("official-rules-enabled"))
        self.assertFalse(self._checked("half-space-mi"))

        self._click("official-rules-enabled")
        self.driver.refresh()
        self.assertTrue(self._checked("official-rules-enabled"))
        self.assertFalse(self._checked("half-space-mi"))

    def test_culture_dictionary_setting_is_independent_from_master_switch(self):
        self._click("preferred-words")
        self.wait.until(
            lambda d: "روشن شد" in d.find_element(By.ID, "preferred-words-status").text
        )
        self._click("official-rules-enabled")
        self.wait.until(lambda d: "ذخیره شد" in d.find_element(By.ID, "status").text)
        self.driver.refresh()

        self.assertFalse(self._checked("official-rules-enabled"))
        self.assertTrue(self._checked("preferred-words"))

    def test_backup_exports_and_restores_all_settings(self):
        desired = {
            "official-rules-enabled": False,
            "half-space-mi": False,
            "preferred-words": True,
            "book-preferred-spellings": False,
            "review-show-suggestions": False,
            "review-show-warnings": True,
        }
        for element_id, expected in desired.items():
            if self._checked(element_id) != expected:
                self._click(element_id)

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
