import os
import threading
import time
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from selenium import webdriver
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.support.ui import WebDriverWait


ROOT = Path(__file__).resolve().parent
FIXTURES = ROOT / "fixtures"
EXTENSION = Path(os.environ["DASTURKHAT_XPI"]).resolve()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


class DasturkhatFirefoxTests(unittest.TestCase):
    @staticmethod
    def _text(element_id, driver):
        return driver.find_element(By.ID, element_id).get_attribute("textContent").replace(chr(160), " ")

    @classmethod
    def setUpClass(cls):
        handler = lambda *args, **kwargs: QuietHandler(
            *args, directory=str(FIXTURES), **kwargs
        )
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        cls.server_thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.server_thread.start()

        options = Options()
        options.add_argument("-headless")
        cls.driver = webdriver.Firefox(options=options)
        cls.driver.install_addon(str(EXTENSION), temporary=True)
        cls.wait = WebDriverWait(cls.driver, 8)
        cls.driver.get(f"http://127.0.0.1:{cls.server.server_port}/editor.html")

    @classmethod
    def tearDownClass(cls):
        if hasattr(cls, "driver"):
            cls.driver.quit()
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        self.driver.refresh()
        probe = self.wait.until(lambda d: d.find_element(By.ID, "plain"))
        probe.click()

        # The content script loads its rules and settings asynchronously after
        # navigation. Retry a real correction probe until the extension is ready
        # instead of failing when the first keystroke arrives too early.
        def extension_is_ready(driver):
            field = driver.find_element(By.ID, "plain")
            field.clear()
            field.send_keys("این طور", Keys.SPACE)
            return field.get_attribute("value") == "این‌طور "

        try:
            WebDriverWait(self.driver, 20, poll_frequency=0.25).until(extension_is_ready)
        except TimeoutException:
            self.fail(
                "Firefox extension did not become ready after refresh. "
                f"Browser state: {self._diagnostic_state('plain')!r}"
            )

        probe.clear()

    def _diagnostic_state(self, element_id):
        return self.driver.execute_script("""
            const element = document.getElementById(arguments[0]);
            const selection = window.getSelection();
            return {
              activeElement: document.activeElement?.id || document.activeElement?.tagName,
              innerHTML: element?.innerHTML ?? null,
              textContent: element?.textContent ?? null,
              isContentEditable: element?.isContentEditable ?? null,
              selectionCollapsed: selection?.isCollapsed ?? null,
              anchorNode: selection?.anchorNode?.nodeName ?? null,
              anchorNodeValue: selection?.anchorNode?.nodeValue ?? null,
              anchorOffset: selection?.anchorOffset ?? null,
              events: window.__dasturkhatKeyEvents || []
            };
        """, element_id)

    def _type_and_wait_for_correction(self, element_id):
        element = self.driver.find_element(By.ID, element_id)
        element.click()
        element.send_keys("این طور", Keys.SPACE)
        try:
            self.wait.until(
                lambda d: d.find_element(By.ID, element_id).get_attribute("value") == "این‌طور "
                if element_id != "editable" and element_id != "multinode"
                else self._text(element_id, d) == "این‌طور "
            )
        except TimeoutException as error:
            self.fail(
                f"Firefox did not correct {element_id}. "
                f"Browser state: {self._diagnostic_state(element_id)!r}"
            )
        return element


    def test_custom_rules_update_in_already_open_tabs_without_reload(self):
        editor_handle = self.driver.current_window_handle

        self.driver.set_context("chrome")
        options_url = self.driver.execute_async_script("""
            const done = arguments[0];
            const { AddonManager } = ChromeUtils.importESModule(
              "resource://gre/modules/AddonManager.sys.mjs"
            );
            AddonManager.getAddonByID("autocorrect-fa@afshin-ir.github.io").then((addon) => {
              if (!addon?.optionsURL) throw new Error("Dasturkhat options page was not found");
              done(addon.optionsURL);
            }).catch((error) => done({ error: String(error) }));
        """)
        self.driver.set_context("content")
        if isinstance(options_url, dict):
            self.fail(options_url.get("error", "Could not locate Dasturkhat options page"))

        self.driver.switch_to.new_window("tab")
        options_handle = self.driver.current_window_handle
        self.driver.get(options_url)
        self.wait.until(lambda d: d.find_element(By.ID, "culture-title"))

        def save_rules(rules):
            result = self.driver.execute_async_script("""
                const done = arguments[arguments.length - 1];
                browser.runtime.sendMessage({
                  type: "autocorrect:set-rules",
                  rules: arguments[0]
                }).then(() => done(true)).catch((error) => done(String(error)));
            """, rules)
            self.assertIs(result, True, f"Could not save custom rules: {result!r}")

        trigger = "آزمایش‌واژه‌زنده"
        editor = self.driver.switch_to.window(editor_handle) or self.driver.find_element(By.ID, "plain")

        self.driver.switch_to.window(options_handle)
        save_rules([{"trigger": trigger, "replace": "واژهٔ زنده"}])
        self.driver.switch_to.window(editor_handle)
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys(trigger, Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "واژهٔ زنده ")

        self.driver.switch_to.window(options_handle)
        save_rules([{"trigger": trigger, "replace": "واژهٔ ویرایش‌شده"}])
        self.driver.switch_to.window(editor_handle)
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys(trigger, Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "واژهٔ ویرایش‌شده ")

        self.driver.switch_to.window(options_handle)
        save_rules([{"trigger": trigger, "replace": "واژهٔ ویرایش‌شده", "enabled": False}])
        self.driver.switch_to.window(editor_handle)
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys(trigger, Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == trigger + " ")

        self.driver.switch_to.window(options_handle)
        save_rules([])
        self.driver.close()
        self.driver.switch_to.window(editor_handle)

    def test_vajban_copula_adapter_runs_in_real_firefox(self):
        input_text = "خسته ام؛ خانه ای؛ کتاب اش؛ گفتی ای دوست؛ کشتی ای"
        result = self._experimental_engine_result(input_text)
        self.assertEqual(
            result["fixed"],
            "خسته‌ام؛ خانه‌ای؛ کتابش؛ گفتی ای دوست؛ کشتی‌ای"
        )
        self.assertIn("fa.vajban.copula-attachment", result["ruleIds"])

    def test_mandatory_second_edition_compounds_are_corrected_in_real_firefox(self):
        editor = self.driver.find_element(By.ID, "plain")
        cases = [
            ("ابن سینا", "ابن‌سینا"),
            ("پول مول", "پول‌مول"),
            ("اختصاص‌دادن", "اختصاص دادن"),
            ("۴۷ سالگی", "۴۷سالگی"),
        ]
        for original, expected in cases:
            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda d, value=expected:
                    d.find_element(By.ID, "plain").get_attribute("value") == value + " "
            )
            self.assertEqual(editor.get_attribute("value"), expected + " ")

    def test_text_input_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("plain")
        self.assertEqual(self.driver.find_element(By.ID, "plain").get_attribute("value"), "این‌طور ")

    def test_textarea_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("multiline")
        self.assertEqual(self.driver.find_element(By.ID, "multiline").get_attribute("value"), "این‌طور ")

    def test_punctuation_delimiter_is_preserved_in_real_firefox(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.click()
        editor.send_keys("این طور", ",")
        self.wait.until(
            lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "این‌طور,"
        )
        self.assertEqual(editor.get_attribute("value"), "این‌طور,")

    def test_enter_delimiter_is_preserved_in_real_firefox(self):
        editor = self.driver.find_element(By.ID, "multiline")
        editor.click()
        editor.send_keys("این طور", Keys.ENTER)
        self.wait.until(
            lambda d: d.find_element(By.ID, "multiline").get_attribute("value") == "این‌طور\n"
        )
        self.assertEqual(editor.get_attribute("value"), "این‌طور\n")

    def test_contenteditable_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("editable")
        self.assertEqual(self._text("editable", self.driver), "این‌طور ")

    def test_correction_crosses_inline_nodes_in_contenteditable(self):
        editor = self.driver.find_element(By.ID, "multinode")
        editor.click()
        editor.send_keys(Keys.END, Keys.SPACE)
        try:
            self.wait.until(lambda d: self._text("multinode", d) == "این‌طور ")
        except TimeoutException:
            self.fail(
                "Firefox did not correct the multi-node editor. "
                f"Browser state: {self._diagnostic_state('multinode')!r}"
            )
        self.assertEqual(self._text("multinode", self.driver), "این‌طور ")

    def test_undo_and_redo_restore_original_and_corrected_text(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("این طور", Keys.SPACE)
        self.wait.until(lambda d: self._text("editable", d) == "این‌طور ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: self._text("editable", d) == "این طور ")
        editor.send_keys(Keys.CONTROL, Keys.SHIFT, "z")
        self.wait.until(lambda d: self._text("editable", d) == "این‌طور ")


    def test_single_space_correction_survives_a_long_pause_in_input(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        time.sleep(1)
        self.assertEqual(editor.get_attribute("value"), "می‌شود ")

    def test_single_space_correction_survives_a_long_pause_in_textarea(self):
        editor = self.driver.find_element(By.ID, "multiline")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        time.sleep(1)
        self.assertEqual(editor.get_attribute("value"), "می‌شود ")

    def test_single_space_correction_survives_a_long_pause_in_contenteditable(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        time.sleep(1)
        self.assertEqual(self._text("editable", self.driver), "می‌شود ")

    def test_second_space_is_not_required_for_correction(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        time.sleep(1)
        self.assertEqual(editor.get_attribute("value"), "می‌شود ")
        editor.send_keys(Keys.SPACE)
        self.assertEqual(editor.get_attribute("value"), "می‌شود  ")

    def test_mi_prefix_space_undo_restores_original_text_in_plain_input(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "می‌شود ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "می شود ")
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_property("selectionStart") == len("می شود "))
        self.assertEqual(editor.get_attribute("value"), "می شود ")
        editor.send_keys("ادامه")
        self.assertEqual(editor.get_attribute("value"), "می شود ادامه")

    def test_mi_prefix_space_undo_restores_original_text_in_textarea(self):
        editor = self.driver.find_element(By.ID, "multiline")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_attribute("value") == "می‌شود ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_attribute("value") == "می شود ")
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_property("selectionStart") == len("می شود "))
        self.assertEqual(editor.get_attribute("value"), "می شود ")
        editor.send_keys("ادامه")
        self.assertEqual(editor.get_attribute("value"), "می شود ادامه")

    def test_mi_prefix_space_undo_restores_original_text_in_contenteditable(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("می شود", Keys.SPACE)
        self.wait.until(lambda d: self._text("editable", d) == "می‌شود ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: self._text("editable", d) == "می شود ")
        def caret_text(driver):
            return driver.execute_script("""
                const selection = getSelection();
                if (!selection || !selection.anchorNode) return null;
                const range = document.createRange();
                range.selectNodeContents(document.getElementById("editable"));
                range.setEnd(selection.anchorNode, selection.anchorOffset);
                return range.toString();
            """).replace(chr(160), " ")
        try:
            self.wait.until(lambda d: caret_text(d) == "می شود ")
        except TimeoutException:
            self.fail(f"contenteditable caret was not restored: {self._diagnostic_state('editable')!r}; caret text={caret_text(self.driver)!r}")
        editor.send_keys("ادامه")
        self.assertEqual(self._text("editable", self.driver), "می شود ادامه")

    def test_space_undo_restores_original_text_in_plain_input(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.click()
        editor.send_keys("این طور", Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "این‌طور ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_attribute("value") == "این طور ")
        self.wait.until(lambda d: d.find_element(By.ID, "plain").get_property("selectionStart") == len("این طور "))
        self.assertEqual(editor.get_attribute("value"), "این طور ")

    def test_space_undo_restores_original_text_in_textarea(self):
        editor = self.driver.find_element(By.ID, "multiline")
        editor.click()
        editor.send_keys("این طور", Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_attribute("value") == "این‌طور ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_attribute("value") == "این طور ")
        self.wait.until(lambda d: d.find_element(By.ID, "multiline").get_property("selectionStart") == len("این طور "))
        self.assertEqual(editor.get_attribute("value"), "این طور ")



    def test_review_controller_highlights_without_mutating_and_applies_only_on_click(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("هم اتاق")

        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))
        self.assertEqual(self._text("editable", self.driver), "هم اتاق")

        self.driver.execute_script("""
            const highlights = CSS.highlights.get("dasturkhat-review-suggestion");
            const range = [...highlights].find((item) => item.toString() === "هم اتاق");
            const rect = range.getBoundingClientRect();
            document.getElementById("editable").dispatchEvent(new MouseEvent("click", {
              bubbles: true,
              clientX: rect.left + rect.width / 2,
              clientY: rect.top + rect.height / 2
            }));
        """)
        replacement = "تصحیح کن"
        button = self.wait.until(lambda driver: next(
            (item for item in driver.find_elements(By.CSS_SELECTOR, "#dasturkhat-review-ui-popup button")
             if item.text == replacement),
            False
        ))
        button.click()
        self.wait.until(lambda driver: self._text("editable", driver) == "هم‌اتاق")
        self.assertEqual(self._text("editable", self.driver), "هم‌اتاق")

    def test_review_suggestion_can_be_ignored_without_changing_text(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("هم اتاق")

        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))
        self.driver.execute_script("""
            const highlights = CSS.highlights.get("dasturkhat-review-suggestion");
            const range = [...highlights].find((item) => item.toString() === "هم اتاق");
            const rect = range.getBoundingClientRect();
            document.getElementById("editable").dispatchEvent(new MouseEvent("click", {
              bubbles: true,
              clientX: rect.left + rect.width / 2,
              clientY: rect.top + rect.height / 2
            }));
        """)
        ignore = self.wait.until(lambda driver: next(
            (item for item in driver.find_elements(By.CSS_SELECTOR, "#dasturkhat-review-ui-popup button")
             if item.text == "نادیده بگیر"),
            False
        ))
        ignore.click()
        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return !highlights || ![...highlights].some((range) => range.toString() === "هم اتاق");
        """))
        self.assertEqual(self._text("editable", self.driver), "هم اتاق")
        self.assertEqual(
            self.driver.find_elements(By.ID, "dasturkhat-review-ui-popup"),
            []
        )

    def test_ignored_review_suggestion_stays_hidden_until_editor_text_changes(self):
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("هم اتاق")

        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))
        self.driver.execute_script("""
            const editor = document.getElementById("editable");
            const highlights = CSS.highlights.get("dasturkhat-review-suggestion");
            const range = [...highlights].find((item) => item.toString() === "هم اتاق");
            const rect = range.getBoundingClientRect();
            editor.dispatchEvent(new MouseEvent("click", {
              bubbles: true,
              clientX: rect.left + rect.width / 2,
              clientY: rect.top + rect.height / 2
            }));
        """)
        ignore = self.wait.until(lambda driver: next(
            (item for item in driver.find_elements(By.CSS_SELECTOR, "#dasturkhat-review-ui-popup button")
             if item.text == "نادیده بگیر"),
            False
        ))
        ignore.click()
        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return !highlights || ![...highlights].some((range) => range.toString() === "هم اتاق");
        """))

        # Ask the real review controller to review the unchanged text again.
        self.driver.execute_script("""
            document.getElementById("editable").dispatchEvent(new Event("input", { bubbles: true }));
        """)
        time.sleep(0.8)
        self.assertFalse(self.driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))

        # Typing elsewhere in the editor must not revive an ignored suggestion.
        self.driver.execute_script("""
            const editor = document.getElementById("editable");
            editor.textContent += " و ادامه";
            editor.dispatchEvent(new Event("input", { bubbles: true }));
        """)
        time.sleep(0.8)
        self.assertFalse(self.driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))

        # Editing the ignored phrase releases that occurrence; restoring it
        # makes it eligible for review again.
        self.driver.execute_script("""
            const editor = document.getElementById("editable");
            editor.textContent = "هم‌اتاق و ادامه";
            editor.dispatchEvent(new Event("input", { bubbles: true }));
        """)
        time.sleep(0.8)
        self.driver.execute_script("""
            const editor = document.getElementById("editable");
            editor.textContent = "هم اتاق و ادامه";
            editor.dispatchEvent(new Event("input", { bubbles: true }));
        """)
        self.wait.until(lambda driver: driver.execute_script("""
            const highlights = CSS.highlights?.get("dasturkhat-review-suggestion");
            return Boolean(highlights && [...highlights].some((range) => range.toString() === "هم اتاق"));
        """))

    def _experimental_engine_result(self, text, mode="review"):
        self.wait.until(
            lambda driver: driver.execute_script(
                "return Boolean(window.DasturkhatRuleEngine)"
            )
        )
        return self.driver.execute_script("""
            const api = window.DasturkhatRuleEngine;
            const result = api.analyze(arguments[0], { mode: arguments[1] });
            return {
              fixed: api.applyFixes(arguments[0], result.fixes),
              diagnostics: result.diagnostics.map((item) => ({
                ruleId: item.ruleId,
                severity: item.severity,
                start: item.start,
                end: item.end,
                text: item.text,
                replacements: item.replacements,
                autoFix: item.autoFix
              })),
              ruleIds: api.ruleIds,
              lexicon: api.lexicon,
              joiningExamples: [
                api.joinWithSuffix("مهمان", "کننده"),
                api.joinWithSuffix("دلسرد", "کننده")
              ]
            };
        """, text, mode)

    def test_experimental_rule_engine_bundle_loads_in_real_firefox(self):
        result = self._experimental_engine_result("می شود")
        self.assertEqual(len(result["ruleIds"]), 22)
        self.assertEqual(result["joiningExamples"], ["مهمان‌کننده", "دلسردکننده"])
        self.assertIn("fa.compounds.productive-suffixes", result["ruleIds"])
        self.assertIn("fa.numbers.explicit-examples", result["ruleIds"])
        self.assertIn("fa.compounds.page68-explicit-forms", result["ruleIds"])
        self.assertIn("fa.compounds.pages69-70-explicit-forms", result["ruleIds"])
        self.assertIn("fa.compounds.prepositions-conjunctions", result["ruleIds"])
        self.assertIn("fa.spellings.culture-dictionary", result["ruleIds"])
        number_result = self._experimental_engine_result("بیست‌وسوم")
        self.assertEqual(number_result["fixed"], "بیست و سوم")
        self.assertTrue(any(
            item["ruleId"] == "fa.numbers.explicit-examples"
            for item in number_result["diagnostics"]
        ))
        syntax_result = self._experimental_engine_result("آب لیمو")
        syntax_diagnostics = [
            item for item in syntax_result["diagnostics"]
            if item["ruleId"] == "fa.compounds.pages69-70-explicit-forms"
        ]
        self.assertEqual(len(syntax_diagnostics), 1)
        self.assertEqual(syntax_diagnostics[0]["severity"], "suggestion")
        self.assertIsNone(syntax_diagnostics[0]["autoFix"])
        self.assertEqual(syntax_result["fixed"], "آب لیمو")
        self.assertGreater(result["lexicon"]["entryCount"], 300)
        source_ids = result["lexicon"]["sourceIds"]
        self.assertEqual(len(source_ids), len(set(source_ids)))
        self.assertIn("tihu-persian-pronunciation-dictionary", source_ids)

    def test_culture_dictionary_is_optional_and_suggestion_only_in_real_firefox(self):
        result = self.driver.execute_script("""
            const api = window.DasturkhatRuleEngine;
            const input = "آب صاف کن";
            const defaultResult = api.analyze(input, { mode: "review" });
            const enabled = api.analyze(input, {
              mode: "review",
              settings: api.mapLegacyRuleSettings({ preferredWordsEnabled: true }),
              context: { cultureSpellings: { overrides: {}, disabled: [] } }
            });
            return {
              defaultMatches: defaultResult.diagnostics.filter((item) =>
                item.ruleId === "fa.spellings.culture-dictionary"
              ),
              enabledMatches: enabled.diagnostics.filter((item) =>
                item.ruleId === "fa.spellings.culture-dictionary"
              )
            };
        """)
        self.assertEqual(result["defaultMatches"], [])
        self.assertEqual(len(result["enabledMatches"]), 1)
        self.assertEqual(result["enabledMatches"][0]["replacements"], ["آب‌صاف‌کُن"])
        self.assertIsNone(result["enabledMatches"][0]["autoFix"])
        self.assertEqual(result["enabledMatches"][0]["severity"], "suggestion")

    def test_legacy_orthography_preferences_cannot_disable_official_rules_in_firefox(self):
        result = self.driver.execute_script("""
            const api = window.DasturkhatRuleEngine;
            const input = "خسته ام؛ خانه ای";
            const legacyOff = api.analyze(input, {
              mode: "review",
              settings: api.mapLegacyRuleSettings({
                halfSpaceSuffixEnabled: false,
                yayeNakerahEnabled: false,
                officialRulesEnabled: false
              })
            });
            return api.applyFixes(input, legacyOff.fixes);
        """)
        self.assertEqual(result, "خسته‌ام؛ خانه‌ای")

    def test_permitted_book_spelling_is_not_highlighted_as_review_suggestion(self):
        result = self._experimental_engine_result("اطاق", "review")
        self.assertFalse(any(
            item["ruleId"] == "fa.spellings.book-approved-general"
            for item in result["diagnostics"]
        ))
        self.assertEqual(result["fixed"], "اطاق")

    def test_shadow_safe_fixes_match_legacy_live_corrections(self):
        cases = [
            ("می شود", "می‌شود"),
            ("آنزیمها", "آنزیم‌ها"),
            ("بی توجه", "بی‌توجه"),
            ("این طور", "این‌طور"),
            ("به خصوص", "به‌خصوص"),
            ("جشن واره", "جشنواره"),
            ("غلام باره", "غلام‌باره"),
            ("نوشته جات", "نوشته‌جات"),
            ("لاابالی گری", "لاابالی‌گری"),
            ("فضا نامه", "فضا نامه"),
            ("با قاعده", "باقاعده"),
            ("باز آفرینی", "بازآفرینی"),
            ("بر آورد", "برآورد"),
            ("پرا شنوی", "پراشنوی"),
            ("پسا تحریم", "پساتحریم"),
            ("زبان شناس", "زبان‌شناس"),
            ("ره آورد", "ره‌آورد"),
            ("مشقت بار", "مشقت‌بار"),
            ("هرازگاهی", "هرازگاهی"),
            ("هریک", "هریک"),
            ("این که", "این که"),
            ("این‌که", "این‌که"),
            ("آن‌که", "آن‌که"),
            ("ایخدا", "ای خدا"),
            ("ای‌که", "ای که"),
            ("اینطور", "این‌طور"),
            ("چه طور", "چطور"),
            ("چه‌قدر", "چقدر"),
            ("چون که", "چون‌که"),
            ("چونکه", "چون‌که"),
            ("چنان که", "چنان‌که"),
            ("چنانکه", "چنان‌که"),
            ("شما که", "شما که"),
            ("کتاب‌را", "کتاب‌را"),
            ("من را", "من را"),
            ("مرا", "مرا"),
            ("چرا آمدی؟", "چرا آمدی؟"),
            ("ابر رسانا", "ابررسانا"),
            ("ارتا دندانپزشکی", "ارتادندان‌پزشکی"),
            ("پاد زهر", "پادزهر"),
            ("پیرا پزشکی", "پیراپزشکی"),
            ("فرا یند", "فرایند"),
            ("برون مرزی", "برون‌مرزی"),
            ("بوم شناسی", "بوم‌شناسی"),
            ("تک درس", "تک‌درس"),
            ("زیست فناوری", "زیست‌فناوری"),
            ("میان واکه‌ای", "میان‌واکه‌ای"),
            ("نیم بند", "نیم‌بند"),
            ("به خصوص", "به‌خصوص"),
            ("به سختی", "به‌سختی"),
            ("به محض", "به‌محض"),
            ("به موجب", "به‌موجب"),
            ("به جهت", "به‌جهت"),
            ("از جهت", "ازجهت"),
            ("از این رو", "ازاین‌رو"),
            ("به خانه", "به خانه"),
            ("هیچکدام", "هیچ‌کدام"),
            ("هیچکس", "هیچ‌کس"),
            ("هیچگاه", "هیچ‌گاه"),
            ("هیچگونه", "هیچ‌گونه"),
            ("هیچیک", "هیچ‌یک"),
            ("ابن‌سینا", "ابن‌سینا"),
            ("ابو القاسم", "ابوالقاسم"),
            ("کم کم", "کم‌کم"),
            ("بزرگ تر", "بزرگ‌تر"),
            ("مهمان کننده", "مهمان‌کننده"),
            ("دلسرد کننده", "دلسردکننده"),
            ("به ترین", "به‌ترین"),
            ("بهترین", "بهترین"),
            ("بیشترین", "بیشترین"),
            ("کمترین", "کمترین"),
            ("نسترین", "نسترین"),
            ("هماتاق", "هم‌اتاق"),
            ("خسته ام", "خسته‌ام"),
            ("خانه ای", "خانه‌ای"),
            ("گره ای", "گرهی"),
            ("بی علاقه گی", "بی‌علاقگی"),
        ]
        editor = self.driver.find_element(By.ID, "plain")
        for original, expected in cases:
            engine_result = self._experimental_engine_result(original, "typing")
            self.assertEqual(engine_result["fixed"], expected, original)

            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda driver, expected=expected:
                    driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
            )
            legacy_text = editor.get_attribute("value")
            self.assertTrue(legacy_text.endswith(" "))
            self.assertEqual(legacy_text[:-1], engine_result["fixed"], original)

    def test_prefixed_verb_examples_remain_review_only_in_real_firefox(self):
        editor = self.driver.find_element(By.ID, "plain")
        for original, replacement in [
            ("در گرفت", "درگرفت"), ("در می گرفت", "درمی‌گرفت"),
            ("در نمی گرفت", "درنمی‌گرفت"), ("فرا می گیرد", "فرامی‌گیرد"),
            ("ور می آید", "ورمی‌آید")
        ]:
            review = self._experimental_engine_result(original, "review")
            self.assertEqual(review["fixed"], original)
            matches = [
                item for item in review["diagnostics"]
                if item["ruleId"] == "fa.compounds.explicit-examples"
            ]
            self.assertEqual(len(matches), 1, original)
            self.assertEqual(matches[0]["replacements"][0], replacement)
            self.assertEqual(matches[0]["severity"], "suggestion")
            self.assertIsNone(matches[0]["autoFix"])

            typing = self._experimental_engine_result(original, "typing")
            self.assertEqual(typing["fixed"], original)
            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda driver, expected=original:
                    driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
            )

    def test_shadow_review_suggestions_record_intentional_legacy_divergences(self):
        cases = [
            ("هم اتاق", "هم‌اتاق", "fa.halfspace.prefix-ham-ambiguous"),
            ("بی کتاب", "بی‌کتاب", "fa.halfspace.prefix-bi-ambiguous"),
        ]
        editor = self.driver.find_element(By.ID, "plain")
        for original, legacy_expected, rule_id in cases:
            engine_result = self._experimental_engine_result(original, "review")
            self.assertEqual(engine_result["fixed"], original, original)
            matches = [
                item for item in engine_result["diagnostics"]
                if item["ruleId"] == rule_id
            ]
            self.assertEqual(len(matches), 1, original)
            self.assertIsNone(matches[0]["autoFix"])
            self.assertEqual(matches[0]["replacements"][0], legacy_expected)

            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda driver, expected=legacy_expected:
                    driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
            )

    def test_optional_attached_plural_forms_are_not_review_suggestions(self):
        for word in ("بارها", "کتابها", "دفترها", "درختها"):
            result = self._experimental_engine_result(word, "review")
            self.assertEqual(result["fixed"], word)
            self.assertFalse(any(
                item["ruleId"].startswith("fa.halfspace.plural-ha")
                for item in result["diagnostics"]
            ), word)

    def test_lexicalized_montaha_is_preserved_during_live_typing(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys("منتها", Keys.SPACE)
        self.wait.until(
            lambda driver:
                driver.find_element(By.ID, "plain").get_attribute("value") == "منتها "
        )

    def test_shadow_analysis_does_not_mutate_the_live_editor(self):
        original = "هم اتاق"
        self.driver.execute_script(
            "document.getElementById('plain').value = arguments[0];", original
        )
        result = self._experimental_engine_result(original, "review")
        self.assertEqual(result["fixed"], original)
        self.assertEqual(
            self.driver.find_element(By.ID, "plain").get_attribute("value"),
            original
        )

    def test_browser_engine_diagnostic_offsets_are_utf16_safe(self):
        original = "😀 می شود؛ آنزیمها"
        result = self._experimental_engine_result(original, "review")
        valid = self.driver.execute_script("""
            const text = arguments[0];
            return arguments[1].every((item) =>
              text.slice(item.start, item.end) === item.text
            );
        """, original, result["diagnostics"])
        self.assertTrue(valid)

    def test_pronunciation_lexicon_improves_legacy_final_he_heuristic(self):
        original = "توجیه ای"
        engine_result = self._experimental_engine_result(original, "review")
        self.assertEqual(engine_result["fixed"], "توجیهی")

        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys(original, Keys.SPACE)
        self.wait.until(
            lambda driver:
                driver.find_element(By.ID, "plain").get_attribute("value") == "توجیه‌ای "
        )

    def test_final_he_and_explicit_ezafe_rules_run_in_real_firefox(self):
        cases = [
            ("گره‌ای", "گرهی"),
            ("فرماندهٔ سپاه", "فرماندهِ سپاه"),
            ("خانهٔ من", "خانهٔ من"),
            ("مدرسهٔ ما", "مدرسهٔ ما"),
            ("علاقهٔ او", "علاقهٔ او"),
        ]
        for original, expected in cases:
            with self.subTest(original=original):
                result = self._experimental_engine_result(original, "review")
                self.assertEqual(result["fixed"], expected, original)
                self.assertFalse(any(
                    item["ruleId"] == "fa.orthography.ezafe-he"
                    for item in result["diagnostics"]
                ), original)

    def test_ambiguous_pronunciation_is_review_only_in_real_firefox(self):
        original = "روزه ای"
        review = self._experimental_engine_result(original, "review")
        self.assertEqual(review["fixed"], original)
        matches = [
            item for item in review["diagnostics"]
            if item["ruleId"] == "fa.halfspace.indefinite-ya-ambiguous"
        ]
        self.assertEqual(len(matches), 1)
        self.assertIsNone(matches[0]["autoFix"])

        typing = self._experimental_engine_result(original, "typing")
        self.assertEqual(typing["diagnostics"], [])

        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys(original, Keys.SPACE)
        self.wait.until(
            lambda driver:
                driver.find_element(By.ID, "plain").get_attribute("value") == "روزه‌ای "
        )


    def test_number_writing_safe_examples_are_corrected_during_typing(self):
        cases = [
            ("بیست‌ویک", "بیست و یک"),
            ("یک صد", "یک‌صد"),
            ("دو پنجم", "دوپنجم"),
        ]
        editor = self.driver.find_element(By.ID, "plain")
        for original, expected in cases:
            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda driver, expected=expected:
                    driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
            )

    def test_contextual_number_compounds_remain_suggestions_during_typing(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys("پنج تن", Keys.SPACE)
        self.wait.until(
            lambda driver:
                driver.find_element(By.ID, "plain").get_attribute("value") == "پنج تن "
        )


    def test_page68_silent_heh_compounds_are_corrected_during_typing(self):
        editor = self.driver.find_element(By.ID, "plain")
        for original, expected in [
            ("بهانه گیر", "بهانه‌گیر"),
            ("پایه دار", "پایه‌دار"),
            ("کنارهگیر", "کناره‌گیر"),
        ]:
            editor.clear()
            editor.send_keys(original, Keys.SPACE)
            self.wait.until(
                lambda driver, expected=expected:
                    driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
            )

    def test_page68_proper_name_compounds_remain_user_choice_during_typing(self):
        editor = self.driver.find_element(By.ID, "plain")
        editor.clear()
        editor.send_keys("تهران گردی", Keys.SPACE)
        self.wait.until(
            lambda driver:
                driver.find_element(By.ID, "plain").get_attribute("value") == "تهران گردی "
        )


    def test_lexicalized_hich_compounds_keep_the_required_half_space(self):
        cases = [
            ("هیچ کدام", "هیچ‌کدام"),
            ("هیچ‌کدام", "هیچ‌کدام"),
            ("هیچکدام", "هیچ‌کدام"),
            ("هیچ کس", "هیچ‌کس"),
            ("هیچ‌کس", "هیچ‌کس"),
            ("هیچکس", "هیچ‌کس"),
            ("هیچ گاه", "هیچ‌گاه"),
            ("هیچ‌گاه", "هیچ‌گاه"),
            ("هیچگاه", "هیچ‌گاه"),
            ("هیچ گونه", "هیچ‌گونه"),
            ("هیچ‌گونه", "هیچ‌گونه"),
            ("هیچگونه", "هیچ‌گونه"),
            ("هیچ یک", "هیچ‌یک"),
            ("هیچ‌یک", "هیچ‌یک"),
            ("هیچیک", "هیچ‌یک"),
        ]
        editor = self.driver.find_element(By.ID, "plain")
        for original, expected in cases:
            with self.subTest(original=original):
                editor.clear()
                editor.send_keys(original, Keys.SPACE)
                self.wait.until(
                    lambda driver, expected=expected:
                        driver.find_element(By.ID, "plain").get_attribute("value") == expected + " "
                )
                self.assertEqual(editor.get_attribute("value"), expected + " ")


if __name__ == "__main__":
    unittest.main(verbosity=2)
