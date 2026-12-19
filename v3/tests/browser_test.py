"""Optional Playwright checks. Local file only. No weights, account or network needed."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
from notebook_test import test_notebook,BASE

def run():
    with sync_playwright() as pw, tempfile.TemporaryDirectory() as scratch:
        opts={"headless":True,"args":["--disable-dev-shm-usage"]}
        if os.environ.get("CHROMIUM_PATH"):
            opts["executable_path"]=os.environ["CHROMIUM_PATH"]
        browser=pw.chromium.launch(**opts)
        errors=[]
        external=[]
        for size in ({"width":1360,"height":880},{"width":390,"height":844}):
            page=browser.new_page(viewport=size)
            page.set_default_timeout(5000)
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.on("request",lambda req:external.append(req.url) if req.url.startswith("http") else None)
            page.on("dialog",lambda d:d.accept())
            page.goto((BASE/"dist/FELLM-V3.html").as_uri())
            def click(a,v=None):
                selector='[data-a="'+a+'"]'
                if v is not None:
                    selector+='[data-v="'+v+'"]'
                page.locator(selector).first.click()
            def check(k):
                page.wait_for_function("k=>location.hash==='#'+k",arg=k)
                page.wait_for_timeout(60)
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+1"),(size,k)
            def go(k):
                page.evaluate("k=>location.hash=k",k)
                check(k)
            def contains(s):
                page.locator("main").get_by_text(s,exact=False).first.wait_for(state="visible")
            assert page.locator('html').get_attribute('lang')=='en'
            click('theme')
            assert page.locator('html').get_attribute('data-theme')=='dark'
            click('theme')
            page.locator('main [data-a=setup]').click()
            assert "Notebook GPU" in page.locator('dialog').inner_text()
            click('close')
            click('example','relu')
            check('map')
            click('approve')
            check('answer')
            contains('43/216')
            for k in ['deep','evidence','answer','reason','history','metrics','memory','lab']:
                go(k)
            click('diagnostics')
            contains('8 of 8 passed')
            go('problem')
            click('example','forecast')
            check('map')
            click('approve')
            check('answer')
            contains('0.4225')
            go('reason')
            click('node','d2')
            click('reopen')
            page.locator('#objection').fill('Check the original forecast again.')
            click('retry')
            check('answer')
            contains('No complete answer')
            go('problem')
            page.locator('#question').fill('What is (18 + 6) × 4?')
            click('plan')
            check('map')
            click('approve')
            check('answer')
            contains('96')
            go('problem')
            page.locator('#question').fill('What amount remains from ₹37 after spending ₹12?')
            click('source')
            page.locator('#sourceText').fill('The starting amount is ₹37. <script>throw Error("untrusted")</script>')
            click('plan')
            check('map')
            click('add','rules')
            page.locator('[data-field="rules.0"]').fill('State the final balance in rupees.')
            page.locator('[data-field="goal"]').click()
            with page.expect_download() as notebook:
                click('gpuMap')
            n=Path(scratch)/"test.ipynb"
            r=Path(scratch)/"test.json"
            notebook.value.save_as(n)
            test_notebook(n,r)
            with page.expect_file_chooser() as chooser:
                page.locator('dialog [data-a="import"]').click()
            chooser.value.set_files(str(r))
            check('answer')
            contains('Imported GPU record')
            contains('Simulated answer')
            page.reload()
            contains('Simulated answer')
            go('reason')
            assert page.locator('[data-a=reopen]').count()==0
            click('rate','d1.Center.1')
            assert page.locator('.rated').count()==1
            go('metrics')
            contains('1 imported')
            go('memory')
            contains('1 correct')
            contains('Center · 1 / 1 correct')
            go('reason')
            click('reject')
            page.locator('#refutation').fill('This claim does not follow from the input.')
            click('confirmReject')
            check('answer')
            contains('conclusion was withheld')
            go('history')
            click('clearHistory')
            contains('Nothing saved')
            go('problem')
            page.locator('#question').fill("Give an exact value. An approximation is acceptable.")
            click('plan')
            check("map")
            assert page.locator('[data-a=approve]').is_disabled()
            page.locator('[data-field="precision"]').select_option("both")
            assert page.locator('[data-a=approve]').is_enabled()
            assert page.locator('[data-field="ends.1.text"]').count()==1
            if size['width']<500:
                page.locator('header [data-a=menu]').click()
                page.locator('nav a[href="#lab"]').click()
                check('lab')
            assert not errors,errors
            assert not external,external
            print("Passed",size,"including offline, GPU notebook round trip with simulated responses and mobile layout.")
            page.close()
        browser.close()
if __name__=="__main__":
    run()
