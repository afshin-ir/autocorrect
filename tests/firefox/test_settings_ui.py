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

    def _checked(self, element_id):
        return self.driver.find_element(By.ID, element_id).is_selected()

    def _click(self, element_id):
        self.driver.find_element(By.ID, element_id).click()

    def _clear_status(self, element_id):
        self.driver.execute_script(
            "document.getElementById(arguments[0]).textContent = ''", element_id
        )

    def _click_and_wait(self, element_id, status_id, expected_text):
        self._clear_status(status_id)
        self._click(element_id)
        self.wait.until(
            lambda d: expected_text in d.find_element(By.ID, status_id).text
        )

    def _open_advanced_rules(self):
        self._click("rules-toggle")
        self.wait.until(
            lambda d: d.find_element(By.ID, "rules-content").get_attribute("hidden") is None
        )

    def test_new_install_defaults_and_master_switch_preserve_granular_settings(self):
        self.assertTrue(self._checked("official-rules-enabled"))
        self.assertTrue(self._checked("half-space-mi"))
        self.assertFalse(self._checked("preferred-words"))

        self._open_advanced_rules()
        self._click_and_wait(
            "half-space-mi", "status", "تنظیمات رسم‌الخط ذخیره شد"
        )
        self._click_and_wait(
            "official-rules-enabled", "status", "تنظیمات رسم‌الخط ذخیره شد"
        )
        self.driver.refresh()
        self.wait.until(lambda d: not self._checked("official-rules-enabled"))
        self.wait.until(lambda d: not self._checked("half-space-mi"))

        self._click_and_wait(
            "official-rules-enabled", "status", "تنظیمات رسم‌الخط ذخیره شد"
        )
        self.driver.refresh()
        self.wait.until(lambda d: self._checked("official-rules-enabled"))
        self.wait.until(lambda d: not self._checked("half-space-mi"))

    def test_culture_dictionary_setting_is_independent_from_master_switch(self):
        self._click_and_wait(
            "preferred-words", "preferred-words-status", "روشن شد"
        )
        self._click_and_wait(
            "official-rules-enabled", "status", "تنظیمات رسم‌الخط ذخیره شد"
        )
        self.driver.refresh()
        self.wait.until(lambda d: not self._checked("official-rules-enabled"))
        self.wait.until(lambda d: self._checked("preferred-words"))

    def test_backup_exports_and_restores_all_settings(self):
        self._open_advanced_rules()
        desired = {
            "official-rules-enabled": False,
            "half-space-mi": False,
            "preferred-words": True,
            "book-preferred-spellings": False,
            "review-show-suggestions": False,
            "review-show-warnings": True,
        }
        status_for = {
            "official-rules-enabled": ("status", "تنظیمات رسم‌الخط ذخیره شد"),
            "half-space-mi": ("status", "تنظیمات رسم‌الخط ذخیره شد"),
            "preferred-words": ("preferred-words-status", "روشن شد"),
            "book-preferred-spellings": ("review-preferences-status", "تنظیمات بازبینی ذخیره شد"),
            "review-show-suggestions": ("review-preferences-status", "تنظیمات بازبینی ذخیره شد"),
            "review-show-warnings": ("review-preferences-status", "تنظیمات بازبینی ذخیره شد"),
        }
        for element_id, expected in desired.items():
            if self._checked(element_id) != expected:
                status_id, expected_text = status_for[element_id]
                self._click_and_wait(element_id, status_id, expected_text)

        self._click("export")
        self.wait.until(
            lambda d: "پشتیبان تغییرات شخصی"
            in d.find_element(By.ID, "status").text
        )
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

        self._click_and_wait(
            "official-rules-enabled", "status", "تنظیمات رسم‌الخط ذخیره شد"
        )
        self._click_and_wait(
            "preferred-words", "preferred-words-status", "خاموش شد"
        )
        import_input = self.driver.find_element(By.ID, "import-file")
        self.driver.execute_script("""
            window.__importTrace = [];
            const trace = window.__importTrace;
            const input = document.getElementById("import-file");
            input.addEventListener("change", (event) => {
              trace.push("change event; files=" + (event.target.files?.length ?? -1));
            }, true);
            const originalText = File.prototype.text;
            File.prototype.text = function () {
              trace.push("File.text called");
              return originalText.call(this).then((value) => {
                trace.push("File.text resolved; length=" + value.length);
                return value;
              }, (error) => {
                trace.push("File.text rejected: " + String(error));
                throw error;
              });
            };
            const originalSend = browser.runtime.sendMessage.bind(browser.runtime);
            browser.runtime.sendMessage = async (...args) => {
              trace.push("sendMessage start: " + (args[0]?.type ?? "unknown"));
              try {
                const result = await originalSend(...args);
                trace.push("sendMessage resolved");
                return result;
              } catch (error) {
                trace.push("sendMessage rejected: " + String(error));
                throw error;
              }
            };
            const originalSet = browser.storage.local.set.bind(browser.storage.local);
            browser.storage.local.set = async (...args) => {
              trace.push("storage.set start: " + Object.keys(args[0] || {}).join(","));
              try {
                const result = await originalSet(...args);
                trace.push("storage.set resolved");
                return result;
              } catch (error) {
                trace.push("storage.set rejected: " + String(error));
                throw error;
              }
            };
        """)
        # Firefox/Selenium does not reliably dispatch change for a hidden file input.
        # Reveal the native input for automation, then exercise the real file selection.
        self.driver.execute_script(
            "arguments[0].removeAttribute('hidden')", import_input
        )
        import_input.send_keys(str(backup_path))
        self.wait.until(
            lambda d: d.execute_script(
                "return arguments[0].files.length", import_input
            ) == 1
        )
        # Explicitly dispatch change after Selenium has populated the real FileList.
        # This avoids relying on driver-specific event dispatch for file inputs.
        if not self.driver.find_element(By.ID, "import-status").text.strip():
            self.driver.execute_script(
                "arguments[0].dispatchEvent(new Event('change', { bubbles: true }))",
                import_input,
            )
        try:
            self.wait.until(
                lambda d: d.find_element(By.ID, "import-status").text.strip() != ""
            )
        except Exception as error:
            diagnostic = self.driver.execute_script("""
                return {
                  status: document.getElementById("import-status")?.textContent ?? null,
                  files: document.getElementById("import-file")?.files?.length ?? -1,
                  trace: window.__importTrace || []
                };
            """)
            self.fail(f"Import status did not appear: {diagnostic!r}; wait error: {error!r}")
        import_status = self.driver.find_element(By.ID, "import-status").text
        self.assertIn(
            "پشتیبان با موفقیت بازیابی شد",
            import_status,
            f"Backup import did not succeed; status was: {import_status!r}",
        )
        self.assertFalse(
            self._checked("official-rules-enabled"),
            "Master switch was not restored before page reload",
        )
        self.driver.refresh()
        for element_id, expected in desired.items():
            try:
                self.wait.until(
                    lambda d, key=element_id, value=expected: self._checked(key) == value
                )
            except Exception as error:
                actual = self.driver.execute_script("""
                    return Object.fromEntries(
                      ["official-rules-enabled", "half-space-mi", "preferred-words",
                       "book-preferred-spellings", "review-show-suggestions",
                       "review-show-warnings"].map((id) => {
                        const el = document.getElementById(id);
                        return [id, el ? el.checked : null];
                      })
                    );
                """)
                storage = self.driver.execute_async_script("""
                    const done = arguments[0];
                    browser.storage.local.get([
                      "officialRulesEnabled", "halfSpaceMiEnabled", "preferredWordsEnabled",
                      "bookPreferredSpellingsEnabled", "reviewShowSuggestions",
                      "reviewShowWarnings"
                    ]).then(done).catch((error) => done({error: String(error)}));
                """)
                self.fail(
                    f"Setting {element_id!r} did not restore after reload; expected={expected!r}, "
                    f"controls={actual!r}, storage={storage!r}; wait error={error!r}"
                )

        for element_id, expected in desired.items():
            self.assertEqual(
                self._checked(element_id),
                expected,
                f"{element_id} was not restored from backup",
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
