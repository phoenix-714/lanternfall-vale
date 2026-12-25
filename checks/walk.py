"""Play the offline courier journey by keyboard, without moving the player by script.

Run CHROME=/path/to/chromium python checks/walk.py [game/index.html] [--shots DIR] [--light].
Playwright sends real keyboard events. A controlled 20 Hz simulation skips GPU
draws between checks. Positions, landmarks and progress are read only. Native
letter timers still run on wall time.
"""
import argparse
import math
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("entry", nargs="?", type=Path, default=Path("game/index.html"))
parser.add_argument("--shots", type=Path, help="Save actual rendered checkpoints")
parser.add_argument("--light", action="store_true", help="Switch to light graphics in the pause menu")
args = parser.parse_args()
if args.shots:
    args.shots.mkdir(parents=True, exist_ok=True)

# Direction keys clockwise from screen-up on the unrotated spawn camera.
DIRECTIONS = ("w", "wd", "d", "sd", "s", "sa", "a", "wa")


def play(page):
    faults = []
    page.on("pageerror", lambda error: faults.append(str(error)))
    page.on("request", lambda r: faults.append(r.url) if r.url.startswith("http") else None)
    page.set_default_timeout(90000)
    page.add_init_script("window.requestAnimationFrame = f => { window.drawNext=f; return 1 }")
    url = args.entry.resolve().as_uri()
    page.goto(url)
    assert not faults, faults
    assert page.locator("#btnStart").is_visible()
    page.locator("#btnStart").focus()
    page.keyboard.press("Enter")
    if args.light:
        page.keyboard.press("Escape")
        page.locator("#btnQuality").focus()
        with page.expect_navigation():
            page.keyboard.press("Enter")
        page.locator("#btnContinue").focus()
        page.keyboard.press("Enter")
        assert page.evaluate("__lanternfall.state.light")
    assert not page.locator("#title").is_visible(), "Start button did not dismiss title"
    page.evaluate("""() => {
      let now = performance.now(), renderer, scene;
      THREE.Scene.prototype.onBeforeRender = (r, s) => {renderer = r;scene = s};
      drawNext(now += 50);
      const draw = renderer.render;
      const {player, state} = window.__lanternfall;
      const position = () => [player.pos.x, player.pos.z];
      // Check actual rendered water independently of the simulation's height queries.
      const water = scene.getObjectByName("water");
      const ray = new THREE.Raycaster();
      ray.ray.direction.set(0,-1,0);
      const stats = {frames: 0, metres: 0, swimming: 0, airborne: 0};
      window.tour = {
        stats, position,
        run(n, paint = false) {
          for (let i = 0; i < n; i++) {
            const [x,z] = position();
            renderer.render = paint && i === n - 1 ? draw : () => {};
            drawNext(now += 50);
            const d = Math.hypot(x-player.pos.x, z-player.pos.z);
            if (!(d < 1.0)) throw Error("Invalid step " + d);
            stats.metres += d;
            stats.frames++;
            if (player.swimming) {
              stats.swimming++;
              const {x,z} = player.pos;
              ray.ray.origin.set(x,90,z);
              const hit = ray.intersectObject(water,true)[0];
              if (!hit || Math.abs(hit.point.y-LV.waterAt(x,z)) > 0.001)
                throw Error("Swimming off the water mesh " + [x,z]);
            }
            if(!player.grounded) stats.airborne++;
          }
          return position();
        },
        progress: () => [state.lit.filter(Boolean).length, state.starfire.filter(Boolean).length,
                         state.keepsakes.filter(Boolean).length, state.delivered]
      };
    }""")
    assert page.evaluate("tour.progress()") == [0, 0, 0, False]
    beacons, branches, sparks, tree = page.evaluate("[LV.BEACONS, LV.BRANCHES, LV.STARFIRE, LV.TREE]")
    held = set()

    def keys(direction="", sprint=False):
        wanted = set(direction)
        if sprint:
            wanted.add("Shift")
        # Shift must be pressed before any direction and released afterwards.
        for key in ("w", "a", "s", "d", "Shift"):
            if key in held and key not in wanted:
                page.keyboard.up(key)
                held.remove(key)
        for key in ("Shift", "w", "a", "s", "d"):
            if key in wanted and key not in held:
                page.keyboard.down(key)
                held.add(key)

    def checkpoint(name):
        page.evaluate("tour.run(1, true)")
        if args.shots:
            page.screenshot(path=args.shots / (name + ".jpg"), quality=94)
        assert not faults, faults
        print(name, page.evaluate("tour.progress()"), flush=True)

    def walk(point, radius):
        import heapq

        x, z = page.evaluate("tour.position()")
        target = point["x"], point["z"]
        homes = page.evaluate("(LV.cottages||[]).map(({x,z,c,s,hx,hz})=>[x,z,c,s,hx,hz])")

        def blocked(px, pz, margin):
            for cx, cz, c, s, hx, hz in homes:
                dx, dz = px - cx, pz - cz
                if abs(dx*c - dz*s) < hx + margin and abs(dx*s + dz*c) < hz + margin:
                    return True
            return False

        def waypoints():
            # Retain the original approach outside village crossings. Only build a
            # one-metre route if a house is close enough to interfere with steering.
            dx, dz = target[0] - x, target[1] - z
            steps = max(1, math.ceil(math.hypot(dx, dz)))
            if not any(blocked(x + dx*i/steps, z + dz*i/steps, 2) for i in range(steps+1)):
                return []
            start = round(x), round(z)
            queue, previous, cost = [(0, start)], {start: None}, {start: 0}
            while queue:
                _, node = heapq.heappop(queue)
                if math.dist(node, target) <= 0.75:
                    # Only turn at corners. Walk every segment with actual keys.
                    corners = []
                    while previous[node] is not None:
                        last = previous[node]
                        step = (node[0] - last[0], node[1] - last[1])
                        if not corners or corners[-1][1] != step:
                            corners.append((node, step))
                        node = last
                    return [corner for corner, _ in reversed(corners[1:])]
                for sx, sz in ((1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)):
                    nxt = node[0] + sx, node[1] + sz
                    alt = cost[node] + math.hypot(sx, sz)
                    if alt >= cost.get(nxt, math.inf) or alt > steps + 60 or blocked(*nxt, 0.85):
                        continue
                    previous[nxt], cost[nxt] = node, alt
                    heapq.heappush(queue, (alt + math.dist(nxt, target), nxt))
            raise AssertionError(f"No cottage detour to {target}")

        route = waypoints()
        for goal, tol in [(corner, 0.65) for corner in route] + [(target, radius)]:
            for _ in range(140):
                dx, dz = goal[0] - x, goal[1] - z
                distance = math.hypot(dx, dz)
                if distance <= tol:
                    break
                direction = DIRECTIONS[round(math.atan2(dx, -dz) * 4 / math.pi) % 8]
                keys(direction, sprint=distance > 8)
                # Replan by observed displacement, retaining fine steering near the target.
                n = max(1, min(30, int((distance - tol) * 0.9)))
                x, z = page.evaluate("n => tour.run(n)", n)
            else:
                raise AssertionError(f"Blocked at {(x,z)}, goal {goal}, target {point}, keys {held}, faults {faults}")
        keys()
        stopped = page.evaluate("tour.run(12)")
        assert math.dist((x, z), stopped) < 0.001, "Drift after releasing all keys"

    def letter():
        page.wait_for_function("document.querySelector('#letterOverlay').style.display==='flex'",
                               polling=50, timeout=15000)
        assert page.locator("#letterBody").inner_text().strip()
        page.keyboard.press("Escape")
        assert not page.locator("#letterOverlay").is_visible()

    checkpoint("start")
    page.keyboard.down("Space")
    page.evaluate("tour.run(2)")
    page.keyboard.up("Space")
    page.evaluate("tour.run(18)")
    assert page.evaluate("tour.stats.airborne > 0")
    page.keyboard.press("m")
    assert page.locator("#atlasOverlay").is_visible()
    page.keyboard.press("Escape")
    assert not page.locator("#atlasOverlay").is_visible()

    def check_water(x, z, swimming, name):
        walk({"x": x, "z": z}, 0.85)
        assert page.evaluate("__lanternfall.player.swimming") == swimming, name
        if not swimming:
            assert page.evaluate("""() => {
                const p = __lanternfall.player.pos;
                return Math.abs(p.y-LV.groundAt(p.x,p.z)) < 0.02;
            }"""), name
        checkpoint(name)

    check_water(-62, 62, True, "lake")
    # Traverse the valley clockwise. Assign nearby starfire to each leg to
    # reduce backtracking; the simulation alone awards the pickups.
    route = [beacons[0], branches[0], beacons[1], beacons[2], beacons[3],
             branches[1], branches[3], beacons[4], branches[2], tree]
    clusters = [[] for _ in route]
    for i, spark in enumerate(sparks):
        def distance(k):
            return math.hypot(route[k]["x"] - spark["x"], route[k]["z"] - spark["z"])
        clusters[min(range(len(route)), key=distance)].append(i)
    for goal, cluster in zip(route, clusters):
        if goal is beacons[2]:
            check_water(-48, -82, False, "dry-valley")
            page.keyboard.down("Space")
            assert page.evaluate("tour.run(2); !__lanternfall.player.grounded")
            page.keyboard.up("Space")
            page.evaluate("tour.run(16)")
        if goal is tree:
            check_water(26, 12, True, "brook")
            check_water(26, -2, False, "bridge")
            assert page.evaluate("__lanternfall.player.pos.y > LV.waterAt(26,-2)")
        while cluster:
            x, z = page.evaluate("tour.position()")
            i = min(cluster, key=lambda j: math.hypot(sparks[j]["x"]-x, sparks[j]["z"]-z))
            cluster.remove(i)
            if not page.evaluate("i => __lanternfall.state.starfire[i]", i):
                walk(sparks[i], 1.25)
                if not page.evaluate("i => __lanternfall.state.starfire[i]", i):
                    pos = page.evaluate("__lanternfall.player.pos.toArray()")
                    print(f"Missed spark {i} at {sparks[i]}, player {pos}", flush=True)
        walk(goal, 6.2 if goal is not tree else 8.0)
        assert page.locator("#prompt").is_visible(), goal
        page.keyboard.press("e")
        if goal is tree:
            missing = page.evaluate("__lanternfall.state.starfire.flatMap((got,i)=>got?[]:[i])")
            assert page.evaluate("tour.progress()") == [5, 30, 4, True], f"Missing sparks {missing}"
            page.evaluate("tour.run(54)")
            letter()
            checkpoint("delivered")
        elif goal in beacons:
            assert page.evaluate("i => __lanternfall.state.lit[i]", beacons.index(goal))
            letter()
            checkpoint(goal["id"])
        else:
            assert page.evaluate("i => __lanternfall.state.keepsakes[i]", branches.index(goal))
            checkpoint(goal["id"])

    page.keyboard.press("e")
    letter()
    print("simulated journey", page.evaluate("tour.stats"), flush=True)
    page.reload()
    page.locator("#btnContinue").focus()
    page.keyboard.press("Enter")
    assert page.evaluate("""() => {
        const s=__lanternfall.state;
        return s.delivered && s.lit.every(Boolean) && s.starfire.every(Boolean)
               && s.keepsakes.every(Boolean) && !document.getElementById('title').offsetHeight
    }""")
    assert not faults, faults
    print("PASS: keyboard traversal, five letters, 30 starfire, four keepsakes, reply and reload")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROME"),
                                         args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(offline=True, locale="zh-CN", viewport={"width": 768, "height": 432})
    play(page)
    browser.close()
