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
        cls.wait.until(lambda d: d.find_element(By.ID, "culture-title"))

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
              .then(() => done(true))
              .catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: d.find_element(By.ID, "culture-title"))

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

    def test_dictionary_editor_is_integrated_into_the_dictionary_card(self):
        dictionary = self.driver.find_element(By.CSS_SELECTOR, ".list.card")
        editor = dictionary.find_element(By.CSS_SELECTOR, ".bank-editor")
        self.assertTrue(editor.find_element(By.ID, "trigger").is_displayed())
        self.assertTrue(editor.find_element(By.ID, "replacement").is_displayed())
        self.assertTrue(editor.find_element(By.ID, "save").is_displayed())
        self.assertFalse(self.driver.find_elements(By.CSS_SELECTOR, "main > .editor"))

    def test_custom_word_can_be_added_from_the_dictionary_card(self):
        self.driver.find_element(By.ID, "trigger").send_keys("آزمایش‌واژه")
        self.driver.find_element(By.ID, "replacement").send_keys("آزمایش واژه")
        self._click("save")
        self.wait.until(
            lambda d: "واژه ذخیره شد" in d.find_element(By.ID, "status").text
        )
        self.wait.until(
            lambda d: "آزمایش‌واژه" in d.find_element(By.ID, "rows").text
            and "آزمایش واژه" in d.find_element(By.ID, "rows").text
        )

    def test_compound_suffixes_show_live_prefix_matches_in_add_field(self):
        manager = self.driver.find_element(By.CSS_SELECTOR, ".compound-suffix-manager")
        self.assertFalse(self.driver.find_elements(By.ID, "compound-suffix-search"))
        self.assertEqual(
            manager.find_element(By.ID, "compound-suffix-count").text, "۲ پسوند"
        )
        self.assertEqual(
            manager.find_element(By.ID, "compound-suffix-add").text, "اضافه کن"
        )

        suffix_input = self.driver.find_element(By.ID, "compound-suffix-input")
        add_button = self.driver.find_element(By.ID, "compound-suffix-add")
        input_row = self.driver.find_element(By.CSS_SELECTOR, ".compound-suffix-input-row")
        self.assertEqual(input_row.value_of_css_property("display"), "flex")
        self.assertEqual(
            suffix_input.find_element(By.XPATH, "..").value_of_css_property("display"),
            "block",
        )
        self.assertEqual(add_button.find_element(By.XPATH, ".."), input_row)
        suggestions = self.driver.find_element(By.ID, "compound-suffix-suggestions")
        suffix_input.send_keys("کن")
        self.wait.until(lambda d: suggestions.is_displayed())
        self.assertIn("کننده", suggestions.text)
        self.assertNotIn("دهنده", suggestions.text)

        suffix_input.clear()
        suffix_input.send_keys("نو")
        self.wait.until(lambda d: not suggestions.is_displayed())
        self.assertEqual(suggestions.text.strip(), "")

        suffix_input.clear()
        suffix_input.send_keys("آزمایشی")
        self._click("compound-suffix-add")
        self.wait.until(
            lambda d: "فهرست پسوندها ذخیره شد"
            in d.find_element(By.ID, "compound-suffix-status").text
        )
        self.wait.until(
            lambda d: "آزمایشی" in d.find_element(By.ID, "compound-suffix-list").text
        )
        self.assertEqual(
            self.driver.find_element(By.ID, "compound-suffix-count").text, "۳ پسوند"
        )

        suffix_input.send_keys("آز")
        self.wait.until(lambda d: suggestions.is_displayed())
        self.assertIn("آزمایشی", suggestions.text)
        self.driver.find_element(
            By.CSS_SELECTOR, '#compound-suffix-list button[aria-label="حذف پسوند آزمایشی"]'
        ).click()
        self.wait.until(
            lambda d: "آزمایشی" not in d.find_element(By.ID, "compound-suffix-list").text
        )

    def test_compound_suffixes_are_migrated_to_newest_first_order(self):
        self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.set({
              compoundSuffixes: ["کننده", "دهنده", "کنشگر"]
            }).then(() => done(true)).catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(
            lambda d: d.find_element(By.ID, "compound-suffix-list").text.startswith("کنشگر")
        )
        rows = self.driver.find_elements(By.CSS_SELECTOR, "#compound-suffix-list tr")
        self.assertEqual(
            [row.find_element(By.TAG_NAME, "td").text for row in rows],
            ["کنشگر", "دهنده", "کننده"],
        )
        stored = self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.get([
              "compoundSuffixes",
              "compoundSuffixOrderVersion"
            ]).then(done).catch((error) => done({ error: String(error) }));
        """)
        self.assertEqual(stored["compoundSuffixes"], ["کنشگر", "دهنده", "کننده"])
        self.assertEqual(stored["compoundSuffixOrderVersion"], 2)

    def test_new_compound_suffix_is_inserted_at_the_top(self):
        suffix_input = self.driver.find_element(By.ID, "compound-suffix-input")
        suffix_input.send_keys("آزمایشی")
        self._click("compound-suffix-add")
        # Read the current DOM atomically on every poll. The suffix list is
        # re-rendered after storage updates, so a previously located row can
        # become stale between Selenium's chained find_element calls.
        self.wait.until(
            lambda d: d.execute_script("""
                const cell = document.querySelector("#compound-suffix-list tr td");
                return cell?.textContent.trim() === "آزمایشی";
            """)
        )
        rows = self.driver.find_elements(By.CSS_SELECTOR, "#compound-suffix-list tr")
        self.assertEqual(
            [row.find_element(By.TAG_NAME, "td").text for row in rows],
            ["آزمایشی", "کننده", "دهنده"],
        )
        self.driver.refresh()
        self.wait.until(lambda d: d.find_element(By.ID, "compound-suffix-list").text.startswith("آزمایشی"))
        rows = self.driver.find_elements(By.CSS_SELECTOR, "#compound-suffix-list tr")
        self.assertEqual(
            [row.find_element(By.TAG_NAME, "td").text for row in rows],
            ["آزمایشی", "کننده", "دهنده"],
        )

    def test_culture_dictionary_setting_remains_independent(self):
        self.assertFalse(self._checked("preferred-words"))
        self._click_and_wait(
            "preferred-words", "preferred-words-status", "روشن شد"
        )
        self.assertTrue(self._checked("preferred-words"))
        self._click_and_wait(
            "preferred-words", "preferred-words-status", "خاموش شد"
        )
        self.assertFalse(self._checked("preferred-words"))

    def test_backup_exports_and_restores_only_remaining_preferences(self):
        self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.set({
              preferredWordsEnabled: true,
              reviewShowSuggestions: false,
              reviewShowWarnings: true,
              officialRulesEnabled: false,
              halfSpaceMiEnabled: false,
              fixedCompoundsEnabled: false
            }).then(() => done(true)).catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: self._checked("preferred-words"))
        self.wait.until(lambda d: not self._checked("review-show-suggestions"))
        self.assertTrue(self._checked("review-show-warnings"))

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
        backup = json.loads(backups[0].read_text(encoding="utf-8"))
        self.assertTrue(backup.get("preferredWordsEnabled"))
        self.assertFalse(backup.get("reviewShowSuggestions"))
        self.assertTrue(backup.get("reviewShowWarnings"))
        for obsolete_key in (
            "officialRulesEnabled",
            "halfSpaceMiEnabled",
            "halfSpaceHaEnabled",
            "halfSpaceSuffixEnabled",
            "halfSpaceBiEnabled",
            "halfSpaceComparativeEnabled",
            "halfSpaceHamEnabled",
            "yayeNakerahEnabled",
            "fixedCompoundsEnabled",
        ):
            self.assertNotIn(obsolete_key, backup)

        self.driver.execute_async_script("""
            const done = arguments[0];
            browser.storage.local.set({
              preferredWordsEnabled: false,
              reviewShowSuggestions: true,
              reviewShowWarnings: false
            }).then(() => done(true)).catch((error) => done(String(error)));
        """)
        self.driver.refresh()
        self.wait.until(lambda d: not self._checked("preferred-words"))
        self.wait.until(lambda d: self._checked("review-show-suggestions"))
        self.wait.until(lambda d: not self._checked("review-show-warnings"))

        import_input = self.driver.find_element(By.ID, "import-file")
        self.driver.execute_script(
            "arguments[0].removeAttribute('hidden')", import_input
        )
        import_input.send_keys(str(backups[0]))
        self.wait.until(
            lambda d: d.execute_script(
                "return arguments[0].files.length", import_input
            ) == 1
        )
        self.driver.execute_script(
            "arguments[0].dispatchEvent(new Event('change', { bubbles: true }))",
            import_input,
        )
        self.wait.until(
            lambda d: "پشتیبان با موفقیت بازیابی شد"
            in d.find_element(By.ID, "import-status").text
        )
        self.driver.refresh()
        self.wait.until(lambda d: self._checked("preferred-words"))
        self.wait.until(lambda d: not self._checked("review-show-suggestions"))
        self.wait.until(lambda d: self._checked("review-show-warnings"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
