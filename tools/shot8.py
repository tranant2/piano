import asyncio
from playwright.async_api import async_playwright
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--autoplay-policy=no-user-gesture-required']); c=await b.new_context(viewport=dict(width=1360,height=900)); pg=await c.new_page(); er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300]))
    await pg.goto('file:///mnt/user-data/outputs/index.html'); await c.set_offline(True); await pg.wait_for_timeout(900); P='/home/claude/piano/png/'
    ids=await pg.evaluate("Core.all().map(x=>x.id)")
    for d in ('layers',):
        await pg.set_viewport_size(dict(width=1360,height=900))
        for i in ids:
            await pg.evaluate("i=>Core.open(i)",i); await pg.wait_for_timeout(100)
            r=await pg.evaluate("""async()=>{const p=Core.piece;let m=0;const q=Core.notes()?Core.barTime(Core.notes().spots[1].b[0]):p.a+(p.b-p.a)*.4;await Core.start(q);for(let k=0;k<12&&!m;k++){await new Promise(r=>setTimeout(r,200));m=document.querySelectorAll('.hot,.dot').length}const o=[Core.song.id,Core.playing,m,document.documentElement.scrollWidth<=innerWidth,document.querySelectorAll('.mn:not(.mu,.ru,.th)').length==(Core.notes()?Core.notes().spots.length:0)];Core.stop();return o}""")
            if not all(r[1:]): print(d,r)
        await pg.evaluate("Core.open('waltzam')"); await pg.wait_for_timeout(500); await pg.screenshot(path=P+f'e_{d}1.png',full_page=True)
        await pg.evaluate("Core.spot(2,true)"); await pg.wait_for_timeout(1500); await pg.screenshot(path=P+f'e_{d}2.png'); await pg.evaluate("Core.stop()")
        await pg.set_viewport_size(dict(width=390,height=844)); await pg.wait_for_timeout(300); await pg.evaluate("Core.spot(2,true)"); await pg.wait_for_timeout(900); print(d,await pg.evaluate("document.documentElement.scrollWidth")); await pg.screenshot(path=P+f'e_{d}m.png'); await pg.evaluate("Core.stop()")
    await pg.set_viewport_size(dict(width=1360,height=900)); await pg.evaluate("Core.open('waltzam')"); await pg.wait_for_timeout(300)
    await pg.fill('.from input >> nth=0','30'); await pg.keyboard.press('Tab'); await pg.fill('.from input >> nth=1','32'); await pg.keyboard.press('Tab'); print('typed',await pg.evaluate("[Core.range(),Core.opt.loop]")); await pg.click('.go'); await pg.wait_for_timeout(2500); print(await pg.inner_text('.at')); await pg.click('.go')
    await pg.click('.map [data-go="3"]'); await pg.click('.go'); await pg.wait_for_timeout(1500); print('part',await pg.evaluate("[Core.range(),Core.playing]")); await pg.evaluate("Core.stop()")
    await pg.select_option('.topbar select','elise'); await pg.wait_for_timeout(300); print(await pg.evaluate("Core.song.id")); await pg.set_input_files('[data-midi]','/tmp/t.mid'); await pg.wait_for_timeout(400); print(await pg.evaluate("Core.song.t"),er); await b.close()
asyncio.run(main())
