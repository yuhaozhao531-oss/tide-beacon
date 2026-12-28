"""Offline integration tests. Drive RAF manually, never write to game state."""
from pathlib import Path
import sys, platform, importlib.metadata
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
errors = []
print(platform.system(), platform.release(), 'Python', platform.python_version(),
      'Playwright', importlib.metadata.version('playwright'))
with sync_playwright() as pw:
    channel = sys.argv[1] if len(sys.argv)>1 else 'msedge'
    browser = pw.chromium.launch(channel=channel)
    print(channel, browser.version)
    page = browser.new_page(viewport={'width':1280,'height':800}, offline=True,has_touch=True)
    page.on('pageerror',lambda e: errors.append(str(e)))
    def load(folder):
        page.goto((root/folder/'index.html').as_uri())
    load('starter')
    page.wait_for_timeout(450)
    assert page.evaluate('state.t>0 && state.x===48 && !state.won')
    print('PASS starter real-time render and initial state')
    load('reference')
    page.wait_for_function('state.t>0')
    page.keyboard.press('Space')
    page.wait_for_function('state.on===-1')
    page.wait_for_function('state.on===0')
    print('PASS real-time jump and landing')
    page.add_init_script("""let clockMs=0,callback;
    window.requestAnimationFrame=f=>{callback=f};
    window.advance=n=>{while(n--)callback((clockMs+=1000/60)+0.001)}""")
    load('reference')
    ev = page.evaluate
    press = page.keyboard.press
    def advance(n=1):
        ev('n=>advance(n)',n)
    def shot(name):
        if '--save' in sys.argv:
            page.screenshot(path=root/'evidence'/(name+'.png'))
    advance()
    shot('start')
    page.click('#sound')
    assert ev('enabled')
    page.keyboard.down('d')
    advance(50)
    page.keyboard.up('d')
    assert ev('state.falls===1 && state.n===0')
    press('p')
    t=ev('state.t')
    advance(15)
    assert ev('state.t')==t
    page.click('#pause')
    page.click('#reset')
    assert ev('!paused && !state.falls && state.x===48')
    print('PASS fall, pause, resume, button reset and audio toggle')
    session=page.context.new_cdp_session(page)
    def touch(kind,*buttons):
        points=[]
        for i,k in enumerate(buttons):
            b=page.locator('#'+k).bounding_box()
            points.append(dict(id=i+1,x=b['x']+15,y=b['y']+15))
        session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
    for control in ['keyboard','pointer']:
        press('r')
        assert ev('state.n===0 && !state.won && state.x===48')
        def hold(k):
            if control=='keyboard':
                page.keyboard.down('a' if k=='left' else 'ArrowRight')
            else:
                touch('touchStart',k)
        def release(k):
            if control=='keyboard':
                page.keyboard.up('a' if k=='left' else 'ArrowRight')
            else:
                touch('touchEnd')
        hold('left')
        advance(6)
        release('left')
        assert ev('state.x<48')
        press('r')
        for i in range(6):
            hold('right')
            ev("""i=>{for(let f=0;f<100;f++){
              const a=pads(state.t)[i];
              if(state.on===i && state.x>=a.x+a.w-30)return;
              advance(1)}throw Error('edge '+i)}""",i)
            if control=='keyboard':
                press('Space')
            else:
                touch('touchStart','right','jump')
            advance()
            assert ev('state.v<0')
            ev("""i=>{for(let f=0;f<65;f++){
              const a=pads(state.t)[i+1];
              if(state.x>=a.x+a.w/2-12)return;
              advance(1)}throw Error('approach '+i)}""",i)
            release('right')
            advance(32)
            assert ev('state.on')==i+1,ev('state')
            if i in [1,3]:
                axis='x' if i==1 else 'y'
                before=ev('state.'+axis)
                advance(30)
                assert abs(ev('state.'+axis)-before)>.1
            if i==3: shot('crossing')
        assert ev('state.won && state.n===3 && !state.falls')
        assert '通关' in page.locator('#msg').inner_text()
        shot('win')
        print('PASS',control,'six jumps, both raft rides, three lights, win, R reset')
    page.set_viewport_size({'width':390,'height':844})
    page.click('#reset')
    advance()
    assert ev('!state.won && state.n===0 && document.body.scrollWidth<=390')
    assert not errors,errors
    print('PASS narrow layout and no uncaught errors')
    browser.close()
