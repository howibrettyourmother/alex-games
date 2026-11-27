import sys,asyncio
from playwright.async_api import async_playwright
url=sys.argv[1]; out=sys.argv[2]; n=int(sys.argv[3]) if len(sys.argv)>3 else 14
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--autoplay-policy=no-user-gesture-required'])
        ctx=await b.new_context(viewport={'width':1180,'height':820},device_scale_factor=1,is_mobile=True,has_touch=True,
            user_agent='Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1')
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(url,wait_until='networkidle'); await pg.wait_for_timeout(1200)
        for i in range(n):
            await pg.screenshot(path=f'{out}/s{i:02d}.png')
            txt=await pg.inner_text('#dots'); print(i,txt)
            await pg.mouse.click(1000,600) if i%2==0 else await pg.touchscreen.tap(1000,600)
            await pg.wait_for_timeout(1500)
        print('errors',errs)
        await b.close()
asyncio.run(main())
