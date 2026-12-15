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



if __name__ == "__main__":
    unittest.main(verbosity=2)


    def test_experimental_rule_engine_runs_in_real_firefox(self):
        self.driver.execute_script("""
            const script = document.createElement("script");
            script.src = "/rule-engine.bundle.js";
            document.head.appendChild(script);
        """)
        self.wait.until(
            lambda driver: driver.execute_script(
                "return Boolean(window.DasturkhatRuleEngine)"
            )
        )

        result = self.driver.execute_script("""
            const input = "می شود؛ آنزیمها؛ بی توجه؛ بزرگ تر؛ هماتاق؛ هم اتاق";
            const analysis = window.DasturkhatRuleEngine.analyze(input, { mode: "review" });
            return {
              input,
              diagnostics: analysis.diagnostics.map((item) => ({
                ruleId: item.ruleId,
                start: item.start,
                end: item.end,
                text: item.text,
                replacement: item.replacements?.[0] ?? null,
                autoFix: item.autoFix
              })),
              corrected: window.DasturkhatRuleEngine.applyFixes(input, analysis.fixes),
              ruleIds: window.DasturkhatRuleEngine.ruleIds,
              lexiconEntryCount: window.DasturkhatRuleEngine.lexicon.entryCount
            };
        """)

        self.assertEqual(result["input"], "می شود؛ آنزیمها؛ بی توجه؛ بزرگ تر؛ هماتاق؛ هم اتاق")
        self.assertEqual(
            result["corrected"],
            "می‌شود؛ آنزیم‌ها؛ بی‌توجه؛ بزرگ‌تر؛ هم‌اتاق؛ هم اتاق"
        )
        self.assertGreaterEqual(result["lexiconEntryCount"], 80)
        self.assertEqual(len(result["ruleIds"]), 10)
        self.assertEqual(len(result["diagnostics"]), 6)
        self.assertTrue(
            any(
                item["ruleId"] == "fa.halfspace.prefix-ham-ambiguous"
                and item["autoFix"] is None
                for item in result["diagnostics"]
            )
        )
        for item in result["diagnostics"]:
            self.assertEqual(
                result["input"][item["start"]:item["end"]],
                item["text"]
            )
