"""Local browser acceptance tests. No writes to game state or storage."""
import argparse
import importlib.metadata
from pathlib import Path
import platform

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("channel", choices=["msedge", "chrome"], nargs="?", default="msedge")
parser.add_argument("--save", action="store_true", help="refresh evidence PNG files")
options = parser.parse_args()
if not __debug__:
    raise SystemExit("Run Python without -O so test assertions are enabled.")

# One real-time test first. Then make each animation frame deterministic,
# dispatching browser key presses or real multi-touch events between frames.
CLOCK = """
(() => {
  let frame = 0, id = 0;
  const queue = new Map();
  window.requestAnimationFrame = cb => { queue.set(++id, cb); return id };
  window.cancelAnimationFrame = key => queue.delete(key);
  window.advance = n => {
    while(n--) {
      const callbacks = [...queue.values()];
      queue.clear();
      // Round up by 1/3000 ms to avoid landing just below a tick on reset.
      const ms = ++frame * 16.667;
      for (const callback of callbacks) callback(ms);
    }
  };
})();
"""


def exercise(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    ev = page.evaluate
    key = page.keyboard
    page.set_default_timeout(6000)

    def load(folder):
        page.goto((ROOT / folder / "index.html").as_uri())
        assert not errors, errors

    def advance(n=1):
        ev("n => advance(n)", n)
        assert not errors, errors

    def until(condition, label, limit=340):
        # Only advance and observe here. No replacement physics or position edits.
        ok = ev("""n => {
            for(let f = 0; f <= n; f++) {
              if (""" + condition + """) return true;
              advance(1);
            }
            return false;
        }""", limit)
        assert ok, (label, ev("state"), errors)

    def shot(name):
        if options.save:
            page.screenshot(path=ROOT / "evidence" / (name + ".png"))

    def check_reset():
        advance()
        assert ev("""!paused && !state.won && state.x===48 && state.on===0
                  && !state.dx && !state.v && !state.n && !state.falls"""), ev("state")

    def check_hud():
        assert ev("""document.querySelectorAll('.lights .lit').length === state.n &&
                  Number(document.querySelector('#falls').textContent) === state.falls"""), (
                "D/E: HUD out of sync", ev("state"))

    load("starter")
    page.wait_for_function("state.t > 0")
    assert ev("state.x===48 && !state.won")
    print("PASS A: independent starter loads offline")
    load("reference")
    page.wait_for_function("state.t > 0")
    key.press("Space")
    page.wait_for_function("state.on===-1")
    page.wait_for_function("state.on===0")
    assert not errors, errors
    print("PASS A/C: real-time jump and landing")

    page.add_init_script(CLOCK)
    load("reference")
    advance()
    shot("start")
    advance(75)
    assert page.locator("#time").inner_text() == "00:00", "clock started on idle"
    page.click("#sound")
    assert ev("enabled")
    key.press("m")
    assert not ev("enabled")

    key.down("d")
    until("state.on===-1", "E: walk off start")
    until("state.falls===1", "E: hit water")
    advance(80)
    key.up("d")
    assert ev("state.falls===1"), "held input carried across respawn"
    assert ev("state.on===0 && state.x===48 && !state.n && !state.dx && !state.v")
    check_hud()
    page.click("#reset")
    check_reset()
    print("PASS B/E/G: audio toggle, first fall and start recovery, reset button")

    key.down("a")
    key.down("d")
    advance(5)
    assert ev("state.x===48"), "B: opposite input must cancel"
    key.up("a")
    advance(5)
    assert ev("state.x>48")
    key.press("Space")
    ev("window.dispatchEvent(new Event('blur'))")
    advance(15)
    assert ev("state.on===0 && !state.dx && !state.falls"), "B: stuck input after blur"
    key.up("d")
    key.press("w")
    advance(4)
    assert ev("state.v<0")
    key.press("p")
    advance()
    frozen = ev("state")
    assert page.locator("#again").is_visible(), "missing resume button"
    paused_time = page.locator("#time").inner_text()
    key.press("Space")
    key.down("ArrowRight")
    advance(65)
    assert page.locator("#time").inner_text() == paused_time, "clock moved during pause"
    key.up("ArrowRight")
    assert ev("paused && !state.dx") and ev("state") == frozen, "pause did not freeze"
    page.click("#pause")
    advance(2)
    assert ev("!paused && state.v<0 && !state.dx") and ev("state.t") > frozen["t"]
    key.press("r")
    check_reset()
    key.press("ArrowUp")
    advance(2)
    assert ev("state.v < 0")
    key.press("p")
    page.click("#reset")
    check_reset()
    print("PASS B/G: opposite keys, blur clears input, pause/resume and mid-air restart")

    session = page.context.new_cdp_session(page)

    def touch(kind, *buttons):
        points = []
        for i, button in enumerate(buttons):
            b = page.locator("#" + button).bounding_box()
            assert b, "touch target hidden: " + button
            points.append(dict(id=i + 1, x=b["x"] + b["width"] / 2,
                               y=b["y"] + b["height"] / 2))
        session.send("Input.dispatchTouchEvent", dict(type=kind, touchPoints=points))

    touch("touchStart", "left")
    advance(5)
    touch("touchCancel")
    advance(12)
    assert ev("state.x < 48 && state.dx === 0"), "B: touch cancellation"
    print("PASS B: touch cancellation")

    for mode in ["keyboard", "touch"]:
        def hold(k):
            if mode == "keyboard":
                key.down("a" if k == "left" else "ArrowRight")
            else:
                touch("touchStart", k)

        def release(k):
            if mode == "keyboard":
                key.up("a" if k == "left" else "ArrowRight")
            else:
                touch("touchEnd")

        key.press("r")
        check_reset()
        hold("left")
        advance(6)
        release("left")
        assert ev("state.x<48"), "B: left input"
        key.press("r")
        check_reset()
        falls = 0
        for i in range(6):
            label = f"{mode} {i} -> {i+1}"
            if i in (2, 4):
                # Wait at least a second to verify transport, then read the launch cue.
                axis = "x" if i == 2 else "y"
                before = ev("state." + axis)
                advance(60)
                assert abs(ev("state." + axis) - before) > 0.01, label + " stationary"
                until(f"launchReady(state.t, {i})", label + " wait for launch")
                assert ev("document.querySelector('.tip').dataset.mode === 'go'"), (
                    label + " missing launch cue", page.locator("#msg").inner_text())
                hold("right")
            else:
                hold("right")
                until(f"state.x >= pads(state.t)[{i}].x + pads(state.t)[{i}].w - 30",
                      label + " run up")
            assert ev("state.on") == i, (label, ev("state"))
            target = ev("i=>{ const a=pads(state.t+54/60)[i+1]; return a.x+a.w/2-12 }", i)
            if mode == "keyboard":
                key.press("Space")
            else:
                touch("touchStart", "right", "jump")
            advance()
            assert ev("state.v<0"), (label + " takeoff", ev("state"))
            until(f"state.x >= {target} || state.won", label + " approach", 75)
            release("right")
            until("state.on >= 0 && (!state.dx || state.won)", label + " land", 75)
            n = (i + 2) // 2
            assert ev("[state.on, state.n, state.falls]") == [i + 1, n, falls], (
                label, ev("state"))
            check_hud()
            if i == 3 and mode == "keyboard":
                shot("crossing")

            # Play a recovery route on touch. Step into open water, away from the ferry.
            if mode == "touch" and i in (0, 2, 4):
                direction = "left" if i == 0 else "right"
                hold(direction)
                until("state.on === -1", label + " leave checkpoint", 40)
                release(direction)
                falls += 1
                until(f"state.falls === {falls}", label + " respawn", 80)
                check_hud()
                assert ev("[state.on, state.n, state.dx, state.v]") == [i + 1, n, 0, 0], (
                    label, ev("state"))
                assert ev("""() => {
                    const p = pads(state.t)[state.on];
                    return state.x===p.x+p.w/2 && state.y===p.y;
                }"""), label + " wrong recovery position"

        assert ev("state.won && state.n===3 && state.falls===" + str(falls)), ev("state")
        assert "通关" in page.locator("#msg").inner_text()
        assert page.locator("#again").is_visible(), "missing replay button"
        assert "灯塔" in page.locator("#headline").inner_text(), "missing win panel"
        assert page.locator("#time").inner_text() != "00:00", "clock never started"
        if mode == "keyboard":
            assert "零落水" in page.locator("#summary").inner_text()
            shot("win")
        won = ev("state")
        key.down("ArrowLeft")
        key.press("Space")
        advance(20)
        key.up("ArrowLeft")
        assert ev("state") == won, "F: win did not freeze"
        if mode == "keyboard":
            key.press("r")
        else:
            page.click("#again")
        check_reset()
        print(f"PASS B-G: {mode}, six jumps, both raft rides, {falls} checkpoint "
              "recoveries, three lights, win freeze and restart")

    # Replay the independent visual playtest. This route has no access to
    # coordinates or game variables. The only observations are visible labels.
    page.set_viewport_size({"width": 960, "height": 600})
    load("reference")
    route = """
        3 +ArrowRight 18 +Space 24 -Space -ArrowRight 20
        +ArrowRight 12 +Space 25 -Space -ArrowRight 31
        +ArrowRight 3 +Space 25 -Space 17 +Space 24 -ArrowRight -Space 25
        +ArrowRight +Space 39 -Space 10 +Space 24 -Space -ArrowRight 65
    """
    for token in route.split():
        if token.startswith("+"):
            key.down(token[1:])
        elif token.startswith("-"):
            key.up(token[1:])
        else:
            advance(int(token))
    assert page.locator("#headline").is_visible()
    assert "灯塔已点亮" in page.locator("#headline").inner_text()
    assert "零落水" in page.locator("#summary").inner_text()
    assert "逐浪高手" in page.locator("#summary").inner_text()
    shot("visual")
    print("PASS screen-only route: fixed inputs, zero falls, under 12 s")

    page.set_viewport_size({"width": 390, "height": 844})
    page.click("#reset")
    check_reset()
    assert ev("document.documentElement.scrollWidth<=390"), "narrow viewport overflow"
    assert not errors, errors
    print("PASS narrow layout, no uncaught errors")


print(platform.system(), platform.release(), "Python", platform.python_version(),
      "Playwright", importlib.metadata.version("playwright"))
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=options.channel)
    print(options.channel, browser.version)
    try:
        exercise(browser.new_page(viewport={"width": 1280, "height": 800},
                                  offline=True, has_touch=True))
    finally:
        browser.close()
