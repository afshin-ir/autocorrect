import os
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from selenium import webdriver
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
        self.wait.until(lambda d: d.find_element(By.ID, "plain"))

    def _type_and_wait_for_correction(self, element_id):
        element = self.driver.find_element(By.ID, element_id)
        element.click()
        element.send_keys("این طور", Keys.SPACE)
        self.wait.until(
            lambda d: d.find_element(By.ID, element_id).get_attribute("value") == "این‌طور "
            if element_id != "editable" and element_id != "multinode"
            else d.find_element(By.ID, element_id).get_attribute("textContent") == "این‌طور "
        )
        return element

    def test_text_input_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("plain")
        self.assertEqual(self.driver.find_element(By.ID, "plain").get_attribute("value"), "این‌طور ")

    def test_textarea_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("multiline")
        self.assertEqual(self.driver.find_element(By.ID, "multiline").get_attribute("value"), "این‌طور ")

    def test_contenteditable_is_corrected_in_real_firefox(self):
        self._type_and_wait_for_correction("editable")
        self.assertEqual(self.driver.find_element(By.ID, "editable").get_attribute("textContent"), "این‌طور ")

    def test_correction_crosses_inline_nodes_in_contenteditable(self):
        editor = self.driver.find_element(By.ID, "multinode")
        editor.click()
        editor.send_keys(Keys.END, Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "multinode").text == "این‌طور ")
        self.assertEqual(self.driver.find_element(By.ID, "multinode").get_attribute("textContent"), "این‌طور ")

    @unittest.expectedFailure
    def test_undo_and_redo_restore_original_and_corrected_text(self):
        # This is deliberately an expected failure until the extension's
        # programmatic replacement is integrated with Firefox's undo manager.
        editor = self.driver.find_element(By.ID, "editable")
        editor.click()
        editor.send_keys("این طور", Keys.SPACE)
        self.wait.until(lambda d: d.find_element(By.ID, "editable").get_attribute("textContent") == "این‌طور ")
        editor.send_keys(Keys.CONTROL, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "editable").get_attribute("textContent") == "این طور")
        editor.send_keys(Keys.CONTROL, Keys.SHIFT, "z")
        self.wait.until(lambda d: d.find_element(By.ID, "editable").text == "این‌طور ")


if __name__ == "__main__":
    unittest.main(verbosity=2)
