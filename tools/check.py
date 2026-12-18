"""Automatic checks: opens the built site with made-up demo data on a phone-sized and a laptop-sized screen,
visits every tab, and tests the things that have broken before. Run before every release.
    python3 tools/check.py [site_dir]      (default: the repo itself, after tools/build_site.py)
Exits non-zero if anything fails."""
import asyncio, json, os, shutil, socket, subprocess, sys, tempfile, threading, http.server, functools, datetime as dt
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import demo  # noqa: E402

VIEWS = ['home', 'calendar', 'people', 'hobbies', 'training', 'cooking', 'garage', 'phd', 'skills', 'ach', 'weeks', 'lists']
SIZES = {'phone': (390, 844), 'laptop': (1280, 900)}
fails, passes = [], []


def ok(cond, what):
    (passes if cond else fails).append(what)
    if not cond:
        print('  FAIL', what)


def serve(site):
    """Copy the site to a temp folder with the fake backend in place of Supabase, and serve it."""
    tmp = tempfile.mkdtemp(prefix='mapcheck-')
    for f in ['index.html', 'invite.html', 'backend.js', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png']:
        if os.path.exists(os.path.join(site, f)):
            shutil.copy(os.path.join(site, f), tmp)
    os.makedirs(os.path.join(tmp, 'vendor'))
    shutil.copy(os.path.join(ROOT, 'tests', 'fakesb.js'), os.path.join(tmp, 'vendor', 'supabase.js'))
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=tmp)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', port), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return f'http://127.0.0.1:{port}', srv


def fn_handler(route):
    try:
        body = json.loads(route.request.post_data or '{}')
    except Exception:
        body = {}
    t = body.get('type')
    r = {'films': []} if t == 'lb' else {'connected': False} if t == 'sp' else {'papers': []} if t == 'zot' else {'ok': True}
    return route.fulfill(json=r, headers={'Access-Control-Allow-Origin': '*'})


def wx_handler(route):
    days = [(dt.date.today() + dt.timedelta(days=i)).isoformat() for i in range(7)]
    return route.fulfill(json={'current': {'temperature_2m': 5, 'weather_code': 1, 'is_day': 1},
                               'daily': {'time': days, 'weather_code': [1, 3, 61, 1, 1, 2, 3], 'temperature_2m_max': [6] * 7,
                                         'temperature_2m_min': [1] * 7, 'precipitation_probability_max': [0] * 7}})


async def page(browser, base, size):
    w, h = SIZES[size]
    ctx = await browser.new_context(viewport={'width': w, 'height': h}, service_workers='block')
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
    await pg.route('**/functions/v1/map', fn_handler)
    await pg.route('https://api.open-meteo.com/**', wx_handler)
    await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
    await pg.route('https://fonts.gstatic.com/**', lambda r: r.abort())
    await pg.add_init_script("localStorage.setItem('FAKE_SESSION',JSON.stringify({access_token:'tok',user:{id:'%s',email:'demo@example.com'}}));"
                             "if(!sessionStorage.getItem('seeded')){localStorage.setItem('FAKE_DB',%s);sessionStorage.setItem('seeded','1')}"
                             % (demo.OWNER, json.dumps(json.dumps(demo.db()))))
    return pg, errs


async def go(pg, base, v, wait=1500):
    await pg.goto(f'{base}/index.html#{v}')
    await pg.wait_for_timeout(wait)


async def run(site):
    base, srv = serve(site)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for size in SIZES:
            print(f'[{size}]')
            pg, errs = await page(b, base, size)
            # every tab opens with something on it and no errors
            for v in VIEWS:
                await go(pg, base, v, 1200)
                n = await pg.evaluate("document.querySelector('#view')?.innerText.trim().length||0")
                ok(n > 20, f'{size}: {v} tab shows content')
            await pg.evaluate("document.querySelector('[data-vt=\"train:cardio\"]')")
            await go(pg, base, 'training')
            await pg.evaluate("document.querySelector('[data-vt=\"train:cardio\"]')?.click()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("!!document.querySelector('[data-vt=\"train:gym\"][aria-pressed=\"false\"]')"), f'{size}: training switches to cardio')
            await pg.evaluate("document.querySelector('[data-vt=\"train:gym\"]')?.click()"); await pg.wait_for_timeout(300)

            # home: duplicated card in the saved layout shows once
            await go(pg, base, 'home', 2000)
            ok(await pg.evaluate("document.querySelectorAll('#view [data-hs=bikes]').length") == 1, f'{size}: duplicate card in layout shows once')
            # to-do Show more expands
            n0 = await pg.evaluate("[...document.querySelectorAll('[data-hs=lists] .titem')].filter(e=>e.offsetParent).length")
            await pg.evaluate("document.querySelector('[data-tmore]')?.click()"); await pg.wait_for_timeout(500)
            n1 = await pg.evaluate("[...document.querySelectorAll('[data-hs=lists] .titem')].filter(e=>e.offsetParent).length")
            ok(n1 > n0, f'{size}: to-do Show more opens more ({n0} -> {n1})')
            # long dump thought gets Read more
            await pg.evaluate("document.querySelector('[data-hl=inbox]')?.click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("document.querySelector('[data-clmore=inbox]')?.click()"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("document.querySelectorAll('.rdmore').length") >= 1, f'{size}: long text gets Read more')
            # view switch is a single icon button
            ok(await pg.evaluate("document.querySelectorAll('#view .vt1').length") >= 1, f'{size}: one-icon view switch present')

            # social: hangout loads and shows; clear ticks works
            await go(pg, base, 'people', 3500)
            ok(await pg.evaluate("document.querySelectorAll('.hcard').length") >= 1, f'{size}: hangout shows on Social')
            await pg.evaluate("document.querySelector('[data-hmore]')?.click()"); await pg.wait_for_timeout(600)
            await pg.evaluate("document.querySelector('[data-hclr]')?.click()"); await pg.wait_for_timeout(1500)
            ok(await pg.evaluate("[...document.querySelectorAll('.hrp')].some(e=>/no ticks yet/.test(e.innerText))"), f'{size}: clear ticks empties a reply')

            # calendar: logged hobby sessions stay off, planned ones stay on
            await go(pg, base, 'calendar')
            txt = await pg.evaluate("document.querySelector('#view').innerText")
            ok('Planned climb' in txt or size == 'phone', f'{size}: planned hobby session on calendar')
            ok(await pg.evaluate("!document.querySelector('#view').innerText.match(/\\bPiano\\b/)"), f'{size}: logged hobby session not on calendar')

            # reminders on other tabs can be dismissed
            await go(pg, base, 'hobbies')
            n = await pg.evaluate("document.querySelectorAll('#nudges .nwrap').length")
            if n:
                await pg.evaluate("document.querySelector('#nudges .nclose').click()"); await pg.wait_for_timeout(600)
                ok(await pg.evaluate("document.querySelectorAll('#nudges .nwrap').length") == n - 1, f'{size}: reminder ✕ hides it')

            # arrange: opens, picking a card shows its options, a column choice moves the card
            await go(pg, base, 'home', 1500)
            await pg.evaluate("document.getElementById('arrbtn').click()"); await pg.wait_for_timeout(1000)
            t = await pg.query_selector('#abrd .atile[data-k=dice]')
            ok(t is not None, f'{size}: arrange shows a mini copy')
            if t:
                await t.click(); await pg.wait_for_timeout(700)
                ok(await pg.evaluate("!!document.getElementById('asel')"), f'{size}: card options pop up')
                x0 = await pg.evaluate("document.querySelector('#view [data-hs=dice]').getBoundingClientRect().left")
                await pg.evaluate("document.querySelector('[data-acol=\"1\"]')?.click()"); await pg.wait_for_timeout(900)
                x1 = await pg.evaluate("document.querySelector('#view [data-hs=dice]').getBoundingClientRect().left")
                ok(x1 <= x0, f'{size}: column 1 moves the card left ({round(x0)} -> {round(x1)})')

            # console mode: opens, arrows move, quick actions work, theme changes, phone swipe, Esc returns
            await go(pg, base, 'home', 300); await pg.reload(); await pg.wait_for_timeout(1500)
            await pg.evaluate("document.getElementById('conbtn').click()"); await pg.wait_for_timeout(700)
            ok(await pg.evaluate("!!document.querySelector('#console.in:not([hidden])') && document.querySelectorAll('#console .cic').length===8"), f'{size}: console mode opens with 8 sections')
            ok(await pg.evaluate("document.querySelectorAll('#console .crow').length") >= 3, f'{size}: console lists people')
            if size == 'laptop':
                await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(400)
                ok(await pg.evaluate("document.querySelector('#console .cic.on span').textContent") == 'Hobbies', f'{size}: console → moves to Hobbies')
                await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(400)
                ok(await pg.evaluate("document.querySelector('#console .crow.on')?.dataset.ci") == '1', f'{size}: console ↓ moves down the list')
                await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(300)
            else:
                swipe = """(([dx,dy])=>{const el=document.querySelector('#console .clist'),mk=(x,y)=>new Touch({identifier:1,target:el,clientX:x,clientY:y});
                  el.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[mk(200,500)],changedTouches:[mk(200,500)]}));
                  el.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,touches:[],changedTouches:[mk(200+dx,500+dy)]}))})"""
                await pg.evaluate(swipe, [-120, 0]); await pg.wait_for_timeout(400)
                ok(await pg.evaluate("document.querySelector('#console .cic.on span').textContent") == 'Hobbies', f'{size}: console swipe left moves to Hobbies')
                await pg.evaluate(swipe, [0, -70]); await pg.wait_for_timeout(400)
                ok(await pg.evaluate("document.querySelector('#console .crow.on')?.dataset.ci") == '1', f'{size}: console swipe up moves down the list')
                await pg.evaluate(swipe, [120, 0]); await pg.wait_for_timeout(300)
            n0 = await pg.evaluate("document.querySelectorAll('#console .crow').length")
            await pg.evaluate("document.querySelector('#console [data-ci=\"0\"]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('#console .crow.on .cpill.pri').click()"); await pg.wait_for_timeout(600)
            ok(await pg.evaluate("/Seen today/.test(document.querySelector('#console .crow .cpill.pri')?.textContent||'')") or await pg.evaluate("[...document.querySelectorAll('#console .cpill.pri')].some(b=>/Seen today/.test(b.textContent))"), f'{size}: console "Seen them today" logs it')
            # console search, jump arrows, section dots, smooth big row
            ok(await pg.evaluate("document.querySelectorAll('#console .cdots i').length") == 8, f'{size}: console shows a dot per section')
            ok(await pg.evaluate("document.querySelector('#console .cli:not(.cold) .crow.on').getBoundingClientRect().height") > 90, f'{size}: console highlighted row grows')
            s0 = await pg.evaluate("document.querySelector('#console .cic.on span').textContent")
            await pg.evaluate("document.querySelector('#console .cchev.r').click()"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("document.querySelector('#console .cic.on span').textContent") != s0, f'{size}: console arrow at the end of the bar moves on')
            if size == 'laptop':
                await pg.evaluate("document.activeElement?.blur()"); await pg.keyboard.press('/'); await pg.wait_for_timeout(300)
                await pg.keyboard.type('pian'); await pg.wait_for_timeout(300)
                ok(await pg.evaluate("document.querySelectorAll('#console .cjr').length") >= 1, f'{size}: console search finds things')
                await pg.keyboard.press('Enter'); await pg.wait_for_timeout(500)
            else:
                await pg.evaluate("document.querySelector('#console [data-cjump]').click()"); await pg.wait_for_timeout(300)
                await pg.fill('#cjq', 'pian'); await pg.wait_for_timeout(300)
                ok(await pg.evaluate("document.querySelectorAll('#console .cjr').length") >= 1, f'{size}: console search finds things')
                await pg.evaluate("document.querySelector('#console .cjr').click()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("document.querySelector('#console .cjump').hidden && document.querySelector('#console .cic.on span').textContent==='Hobbies' && /Piano/.test(document.querySelector('#console .cli:not(.cold) .crow.on .ct b').textContent)"), f'{size}: console search jumps to the thing')
            await pg.evaluate("document.querySelector('#console [data-cjump]').click()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('#console [data-cjs=\"5\"]').click()"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("document.querySelector('#console .cic.on span').textContent") == 'Calendar', f'{size}: console section chips jump')
            await pg.evaluate("document.querySelector('#console [data-cs=\"7\"]').click()"); await pg.wait_for_timeout(400)
            await pg.evaluate("document.querySelector('#console [data-cth=ember]').click()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("getComputedStyle(document.getElementById('console')).getPropertyValue('--c2').trim()") == '#8a3414', f'{size}: console colour theme changes')
            await pg.evaluate("document.querySelector('#console [data-cth=deep]').click()"); await pg.wait_for_timeout(300)
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("document.getElementById('console').hidden && !document.body.classList.contains('con-on')"), f'{size}: Esc goes back to the map')
            if size == 'laptop':
                await pg.evaluate("document.activeElement?.blur()"); await pg.keyboard.press('Tab'); await pg.wait_for_timeout(500)
                ok(await pg.evaluate("!document.getElementById('console').hidden"), f'{size}: Tab opens console mode')
                await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
            await pg.evaluate("scrollTo(0,3000)"); await pg.wait_for_timeout(500)
            await pg.evaluate("document.querySelector('#fab .fabb')?.click()"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("!!document.querySelector('#fabm [data-fp=con]')"), f'{size}: floating menu has Console mode')
            await pg.evaluate("document.querySelector('#fabm [data-fp=con]')?.click()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("!document.getElementById('console').hidden"), f'{size}: floating menu opens console mode')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)

            ok(not errs, f'{size}: no script errors' + ('' if not errs else ': ' + ' | '.join(errs[:3])))
            await pg.context.close()
        # the Claude version (no website backend): every tab opens without errors
        app = os.path.join(ROOT, 'build', 'app.html')
        if os.path.exists(app):
            print('[claude version]')
            data = [x['data'] for x in demo.db()['items']]
            mock = ("(()=>{let D=%s;const L=[];const emit=()=>L.forEach(cb=>cb({docs:D.map(s=>({id:s.id,data:()=>s}))}));"
                    "window.claude={use:async(n)=>n==='db'?({collection:()=>({onSnapshot:(cb)=>{L.push(cb);setTimeout(emit,10)}}),"
                    "doc:(p)=>{const id=p.split('/').pop();return {set:async(v)=>{D=D.filter(x=>x.id!==id).concat([{...v,id}]);setTimeout(emit,5)},delete:async()=>{D=D.filter(x=>x.id!==id);setTimeout(emit,5)}}}}):null}})()") % json.dumps(data)
            ctx = await b.new_context(viewport={'width': 1280, 'height': 900})
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
            await pg.add_init_script(mock)
            await pg.route(f'{base}/app.html', lambda r: r.fulfill(path=app, content_type='text/html'))
            for v in VIEWS:
                await pg.goto(f'{base}/app.html#{v}'); await pg.wait_for_timeout(900)
                n = await pg.evaluate("document.querySelector('#view')?.innerText.trim().length||0")
                ok(n > 20, f'claude version: {v} tab shows content')
            await pg.goto(f'{base}/app.html#home'); await pg.wait_for_timeout(900)
            await pg.evaluate("document.getElementById('conbtn').click()"); await pg.wait_for_timeout(600)
            ok(await pg.evaluate("document.querySelectorAll('#console .crow').length") >= 1, 'claude version: console mode opens')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            ok(not errs, 'claude version: no script errors' + ('' if not errs else ': ' + ' | '.join(errs[:3])))
            await ctx.close()
        await b.close()
    srv.shutdown()


def main():
    site = sys.argv[1] if len(sys.argv) > 1 else ROOT
    asyncio.run(run(site))
    print(f'\n{len(passes)} passed, {len(fails)} failed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
