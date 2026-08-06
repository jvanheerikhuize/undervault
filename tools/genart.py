#!/usr/bin/env python3
"""Generate undervault's sprite and tile sheets (stdlib only, deterministic).

The game ships committed PNGs; this tool is how they're (re)authored:

    python3 tools/genart.py

Writes:
    assets/sprites/marek.png + marek.json   player sheet, one row per FSM state
    assets/tiles/gym.png + gym.json         16x16 tile set for room rendering

The character is drawn from a small skeleton rig (hip/shoulder/head plus
two-segment limbs) rasterized per frame, so clips stay coherent across poses.
Walk/run cycles follow the classic contact -> passing -> contact key-pose
structure; committed one-shot clips (turn, roll, ledge moves) clamp on their
final frame to match the engine's committed-animation rule.
"""

import json
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------------- png writing

def write_png(path, w, h, pixels):
    raw = b"".join(
        b"\x00" + b"".join(struct.pack("4B", *px) for px in row) for row in pixels
    )
    def chunk(tag, data):
        return (
            struct.pack(">I", len(data)) + tag + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.px = [[(0, 0, 0, 0)] * w for _ in range(h)]

    def set(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y][x] = c

    def stamp(self, x, y, t, c):
        x0, y0 = int(round(x - t / 2)), int(round(y - t / 2))
        for yy in range(y0, y0 + t):
            for xx in range(x0, x0 + t):
                if 0 <= xx < self.w and 0 <= yy < self.h:
                    self.px[yy][xx] = c

    def line(self, x0, y0, x1, y1, c, t=2):
        steps = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) + 1
        for i in range(steps + 1):
            u = i / steps
            self.stamp(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, t, c)

    def rect(self, x, y, w, h, c):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                if 0 <= xx < self.w and 0 <= yy < self.h:
                    self.px[yy][xx] = c

    def blit(self, other, dx, dy):
        for yy in range(other.h):
            for xx in range(other.w):
                px = other.px[yy][xx]
                if px[3]:
                    self.set(dx + xx, dy + yy, px)


# ------------------------------------------------------------- character rig

FRAME_W, FRAME_H = 24, 32
CX = 12          # anchor x (bottom-center)
FY = 31          # feet baseline (frame bottom row)

SUIT = (200, 211, 216, 255)    # lit side of the survey suit
SHADE = (143, 160, 168, 255)   # far-side limbs
DARK = (68, 80, 88, 255)       # boots, gloves, pack
VISOR = (232, 163, 61, 255)    # the one warm accent: amber visor slit

def limb(c, a, mid, end, color, tipcolor, t=2):
    c.line(a[0], a[1], mid[0], mid[1], color, t)
    c.line(mid[0], mid[1], end[0], end[1], color, t)
    c.stamp(end[0], end[1], 2, tipcolor)

def head(c, hx, hy, visor_dx=1, front=False):
    c.rect(hx - 2, hy - 2, 5, 5, SUIT)
    for dx, dy in ((-2, -2), (2, -2), (-2, 2), (2, 2)):
        c.set(hx + dx, hy + dy, (0, 0, 0, 0))
    c.set(hx - 2, hy - 1, SHADE)
    c.set(hx - 2, hy, SHADE)
    if front:
        c.set(hx - 1, hy, VISOR)
        c.set(hx, hy, VISOR)
        c.set(hx + 1, hy, VISOR)
    else:
        c.set(hx + visor_dx, hy, VISOR)
        c.set(hx + visor_dx + 1, hy, VISOR)

def draw_pose(c, hip, sh, hd, back_leg, front_leg, back_arm, front_arm,
              front=False, visor_dx=1, torso_t=3):
    """Painter's order: far limbs in SHADE, torso, near limbs in SUIT, head."""
    limb(c, sh, back_arm[0], back_arm[1], SHADE, DARK)
    limb(c, hip, back_leg[0], back_leg[1], SHADE, DARK)
    c.line(hip[0], hip[1], sh[0], sh[1], SUIT, torso_t)
    c.stamp(sh[0] - 1, sh[1] + 2, 2, DARK)  # shoulder strap of the survey pack
    limb(c, hip, front_leg[0], front_leg[1], SUIT, DARK)
    limb(c, sh, front_arm[0], front_arm[1], SUIT, DARK)
    head(c, hd[0], hd[1], visor_dx=visor_dx, front=front)

def stand(hip_y=22, lean=0.0, head_bob=0.0):
    hip = (CX, hip_y)
    sh = (CX + lean, hip_y - 7)
    hd = (sh[0] + lean * 0.4, sh[1] - 4 + head_bob)
    return hip, sh, hd

def hang_arms(sh, spread=1.5):
    return (
        ((sh[0] - spread, sh[1] + 3), (sh[0] - spread, sh[1] + 6)),
        ((sh[0] + spread, sh[1] + 3), (sh[0] + spread, sh[1] + 6)),
    )

def frame(draw):
    c = Canvas(FRAME_W, FRAME_H)
    draw(c)
    return c

# ---- clips ------------------------------------------------------------------

def clip_idle():
    frames = []
    for bob in (0.0, 0.4, 0.8, 0.4):
        def d(c, bob=bob):
            hip, sh, hd = stand(22, lean=0.4, head_bob=bob)
            ba, fa = hang_arms(sh)
            draw_pose(c, hip, sh, hd,
                      back_leg=((CX - 1, 26.5), (CX - 1.5, FY)),
                      front_leg=((CX + 1, 26.5), (CX + 1.5, FY)),
                      back_arm=ba, front_arm=fa)
        frames.append(frame(d))
    return frames

def gait_frames(reach, lift, lean, hip_drop, airborne_mid=False):
    """Contact -> lift -> passing -> swing -> reach -> contact, feet in
    frame-space (the entity's anchor is what actually travels)."""
    specs = [
        # (front foot x, front foot y, back foot x, back foot y, hip dy)
        (+reach, FY, -reach, FY, 0),                       # contact
        (+reach * 0.6, FY, -reach * 0.5, FY - lift, -1),   # push off
        (+0.5, FY, +0.5, FY - lift - 1, -hip_drop),        # passing
        (-reach * 0.4, FY, +reach * 0.5, FY - lift, -1),   # swing through
        (-reach * 0.8, FY, +reach * 0.9, FY - 1, 0),       # reach
        (-reach, FY, +reach, FY, 0),                       # contact (other foot)
    ]
    frames = []
    for i, (fx, fy, bx, by, hdy) in enumerate(specs):
        if airborne_mid and i in (2, 3):
            fy = min(fy, FY - 2)
            by = min(by, FY - 3)
        def d(c, fx=fx, fy=fy, bx=bx, by=by, hdy=hdy, i=i):
            hip, sh, hd = stand(22 + hdy, lean=lean)
            arm_swing = -(fx) * 0.45  # arms counter-swing the legs
            draw_pose(
                c, hip, sh, hd,
                back_leg=((CX + fx * 0.45, 26.5 + hdy * 0.5), (CX + fx, fy)),
                front_leg=((CX + bx * 0.45, 26.5 + hdy * 0.5), (CX + bx, by)),
                back_arm=((sh[0] - arm_swing * 0.5, sh[1] + 3),
                          (sh[0] - arm_swing, sh[1] + 6)),
                front_arm=((sh[0] + arm_swing * 0.5, sh[1] + 3),
                           (sh[0] + arm_swing, sh[1] + 6)),
            )
        frames.append(frame(d))
    return frames

def clip_walk():
    return gait_frames(reach=3.5, lift=2, lean=0.8, hip_drop=1)

def clip_run():
    return gait_frames(reach=6, lift=4, lean=2.5, hip_drop=2, airborne_mid=True)

def clip_turn():
    def profile(c):
        hip, sh, hd = stand(22, lean=0.4)
        ba, fa = hang_arms(sh)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 26.5), (CX - 1.5, FY)),
                  front_leg=((CX + 1, 26.5), (CX + 1.5, FY)),
                  back_arm=ba, front_arm=fa)
    def front_on(c):
        hip, sh, hd = stand(22)
        ba, fa = hang_arms(sh, spread=2.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 2, 26.5), (CX - 2.5, FY)),
                  front_leg=((CX + 2, 26.5), (CX + 2.5, FY)),
                  back_arm=ba, front_arm=fa, front=True, torso_t=4)
    def front_look_back(c):
        hip, sh, hd = stand(22)
        ba, fa = hang_arms(sh, spread=2.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 2, 26.5), (CX - 2.5, FY)),
                  front_leg=((CX + 2, 26.5), (CX + 2.5, FY)),
                  back_arm=ba, front_arm=fa, visor_dx=-2, torso_t=4)
    return [frame(profile), frame(front_on), frame(front_look_back)]

def clip_stopping():
    def settle(c):
        hip, sh, hd = stand(21.5, lean=1.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 2, 26.5), (CX - 3, FY)),
                  front_leg=((CX + 2, 26.5), (CX + 3, FY)),
                  back_arm=((sh[0] - 1, sh[1] + 3), (sh[0] - 2, sh[1] + 6)),
                  front_arm=((sh[0] + 1, sh[1] + 3), (sh[0] + 2, sh[1] + 6)))
    def upright(c):
        hip, sh, hd = stand(22, lean=0.4)
        ba, fa = hang_arms(sh)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 26.5), (CX - 1.5, FY)),
                  front_leg=((CX + 1, 26.5), (CX + 1.5, FY)),
                  back_arm=ba, front_arm=fa)
    return [frame(settle), frame(upright)]

def crouch_pose(c, hip_y=26, bob=0.0):
    hip, sh, hd = stand(hip_y, lean=2.5, head_bob=bob)
    draw_pose(c, hip, sh, hd,
              back_leg=((CX - 2.5, 28.5), (CX - 2, FY)),
              front_leg=((CX + 3, 28.5), (CX + 2.5, FY)),
              back_arm=((sh[0], sh[1] + 3), (sh[0] - 1, sh[1] + 5)),
              front_arm=((sh[0] + 1.5, sh[1] + 3), (sh[0] + 2.5, sh[1] + 5)))

def clip_crouch_enter():
    return [frame(lambda c: crouch_pose(c, hip_y=24)),
            frame(lambda c: crouch_pose(c, hip_y=26))]

def clip_crouch():
    return [frame(lambda c: crouch_pose(c, 26, bob=0.0)),
            frame(lambda c: crouch_pose(c, 26, bob=0.5))]

def clip_crouch_walk():
    """Low shuffling gait: crouch-depth hips, short reach, arms tucked."""
    specs = [
        # (front foot x, back foot x, hip dy)
        (+2.5, -2.5, 0),
        (+1.5, -0.5, -0.5),
        (+0.5, +0.5, -1),
        (-0.5, +1.5, -0.5),
        (-2.5, +2.5, 0),
        (-0.5, +0.5, -0.5),
    ]
    frames = []
    for fx, bx, hdy in specs:
        def d(c, fx=fx, bx=bx, hdy=hdy):
            hip, sh, hd = stand(26 + hdy, lean=2.5)
            draw_pose(c, hip, sh, hd,
                      back_leg=((CX + fx * 0.5, 28.5 + hdy * 0.5), (CX + fx, FY)),
                      front_leg=((CX + bx * 0.5, 28.5 + hdy * 0.5), (CX + bx, FY)),
                      back_arm=((sh[0], sh[1] + 3), (sh[0] - 1, sh[1] + 5)),
                      front_arm=((sh[0] + 1.5, sh[1] + 3), (sh[0] + 2.5, sh[1] + 5)))
        frames.append(frame(d))
    return frames

def clip_crouch_exit():
    return [frame(lambda c: crouch_pose(c, hip_y=24)),
            frame(lambda c: stand_idle_frame(c))]

def stand_idle_frame(c):
    hip, sh, hd = stand(22, lean=0.4)
    ba, fa = hang_arms(sh)
    draw_pose(c, hip, sh, hd,
              back_leg=((CX - 1, 26.5), (CX - 1.5, FY)),
              front_leg=((CX + 1, 26.5), (CX + 1.5, FY)),
              back_arm=ba, front_arm=fa)

def ball(c, cx, cy, streak):
    """Tucked roll ball: suit ring, shaded core, one dark streak that
    rotates frame to frame to sell the tumble."""
    r = 4
    for yy in range(-r, r + 1):
        for xx in range(-r, r + 1):
            d2 = xx * xx + yy * yy
            if d2 <= r * r:
                c.set(cx + xx, cy + yy, SUIT if d2 > (r - 1.6) ** 2 else SHADE)
    sx, sy = streak
    c.line(cx - sx, cy - sy, cx + sx, cy + sy, DARK, 1)
    c.stamp(cx + sx, cy + sy, 2, DARK)

def clip_roll():
    def tuck(c):
        crouch_pose(c, hip_y=25)
    streaks = [(3, -1), (1, 3), (-3, 1)]
    frames = [frame(tuck)]
    for s in streaks:
        frames.append(frame(lambda c, s=s: ball(c, CX, FY - 4, s)))
    frames.append(frame(lambda c: crouch_pose(c, hip_y=25)))
    return frames

def clip_jump_squat():
    def deep(c):
        hip, sh, hd = stand(25, lean=2)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 2.5, 28), (CX - 2, FY)),
                  front_leg=((CX + 2.5, 28), (CX + 2, FY)),
                  back_arm=((sh[0] - 2, sh[1] + 2), (sh[0] - 4, sh[1] + 4)),
                  front_arm=((sh[0] - 1.5, sh[1] + 2), (sh[0] - 3.5, sh[1] + 4)))
    return [frame(lambda c: crouch_pose(c, hip_y=24)), frame(deep)]

def clip_airborne():
    def launch(c):  # full stretch, arms thrown up-back
        hip, sh, hd = stand(20, lean=2)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 3, 25), (CX - 6, 29)),
                  front_leg=((CX + 3.5, 24), (CX + 6, 27)),
                  back_arm=((sh[0] - 1, sh[1] - 2), (sh[0] - 3, sh[1] - 4)),
                  front_arm=((sh[0] + 2, sh[1] + 1), (sh[0] + 4, sh[1] - 1)))
    def peak(c):   # tucked at the apex
        hip, sh, hd = stand(21, lean=2.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 25), (CX - 2, 28)),
                  front_leg=((CX + 3, 24.5), (CX + 2, 27.5)),
                  back_arm=((sh[0], sh[1] + 2), (sh[0] - 1, sh[1] + 4)),
                  front_arm=((sh[0] + 2, sh[1] + 2), (sh[0] + 3, sh[1] + 4)))
    def descend(c):  # legs reach for the landing
        hip, sh, hd = stand(21, lean=1.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 26), (CX - 1, 29.5)),
                  front_leg=((CX + 3, 25.5), (CX + 4, 29)),
                  back_arm=((sh[0] - 1.5, sh[1] + 2), (sh[0] - 3, sh[1] + 3)),
                  front_arm=((sh[0] + 1.5, sh[1] + 2), (sh[0] + 3, sh[1] + 3)))
    def brace(c):
        hip, sh, hd = stand(21.5, lean=1)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1.5, 26.5), (CX - 2, 30.5)),
                  front_leg=((CX + 2, 26), (CX + 3, 30.5)),
                  back_arm=((sh[0] - 1, sh[1] + 3), (sh[0] - 2, sh[1] + 5)),
                  front_arm=((sh[0] + 1, sh[1] + 3), (sh[0] + 2, sh[1] + 5)))
    return [frame(launch), frame(peak), frame(descend), frame(brace)]

def clip_landing():
    return [frame(lambda c: crouch_pose(c, hip_y=25)),
            frame(lambda c: crouch_pose(c, hip_y=24))]

def clip_ledge_hang():
    """Kneeling at the lip, one hand planted, peering down (the attach pose
    before a committed drop)."""
    def kneel(c, bob=0.0):
        hip, sh, hd = stand(26, lean=3, head_bob=bob)
        hd = (hd[0] + 1, hd[1] + 1)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 2.5, 29), (CX - 3, FY)),
                  front_leg=((CX + 3, 29), (CX + 4.5, FY)),
                  back_arm=((sh[0], sh[1] + 3), (sh[0] - 1, sh[1] + 5)),
                  front_arm=((sh[0] + 3, sh[1] + 3), (sh[0] + 5, sh[1] + 6)))
    return [frame(kneel), frame(lambda c: kneel(c, bob=0.5))]

def clip_ledge_drop():
    def swing_out(c):  # body over the edge, hanging from both hands
        hip = (CX + 1, 18)
        sh = (CX + 1, 12)
        hd = (CX + 1, 9)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX, 22), (CX - 1, 26)),
                  front_leg=((CX + 2.5, 22), (CX + 2, 26)),
                  back_arm=((sh[0] - 1.5, sh[1] - 3), (sh[0] - 2, sh[1] - 6)),
                  front_arm=((sh[0] + 1.5, sh[1] - 3), (sh[0] + 2, sh[1] - 6)))
    def release(c):  # arms up, falling
        hip, sh, hd = stand(22, lean=0.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 26.5), (CX - 1.5, 30)),
                  front_leg=((CX + 1.5, 26), (CX + 2, 29.5)),
                  back_arm=((sh[0] - 1, sh[1] - 2), (sh[0] - 2, sh[1] - 5)),
                  front_arm=((sh[0] + 1, sh[1] - 2), (sh[0] + 2, sh[1] - 5)))
    def land(c):
        crouch_pose(c, hip_y=25)
    return [frame(swing_out), frame(release), frame(land)]

def clip_ledge_climb():
    def reach(c):  # arms overhead, on toes
        hip, sh, hd = stand(21, lean=1)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 26), (CX - 1, 30)),
                  front_leg=((CX + 1.5, 26), (CX + 1.5, 30)),
                  back_arm=((sh[0], sh[1] - 3), (sh[0] + 0.5, sh[1] - 7)),
                  front_arm=((sh[0] + 1.5, sh[1] - 3), (sh[0] + 2, sh[1] - 7)))
    def pull(c):  # hauling, chin at hand height
        hip = (CX, 24)
        sh = (CX + 1, 17)
        hd = (CX + 1.5, 13.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1, 27.5), (CX - 2, 30.5)),
                  front_leg=((CX + 2.5, 26), (CX + 2, 29)),
                  back_arm=((sh[0], sh[1] - 3), (sh[0] + 0.5, sh[1] - 6)),
                  front_arm=((sh[0] + 2, sh[1] - 3), (sh[0] + 2.5, sh[1] - 6)))
    def mantle(c):  # knee up over the lip
        hip = (CX, 23)
        sh = (CX + 2, 17)
        hd = (CX + 2.5, 13.5)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1.5, 27), (CX - 2.5, 30.5)),
                  front_leg=((CX + 4, 24), (CX + 5.5, 27)),
                  back_arm=((sh[0] + 1, sh[1] + 2), (sh[0] + 3, sh[1] + 3)),
                  front_arm=((sh[0] + 2, sh[1] + 1), (sh[0] + 4, sh[1] + 2)))
    def rise(c):
        crouch_pose(c, hip_y=24)
    return [frame(reach), frame(pull), frame(mantle), frame(rise)]

def cover_pose(c, flat=1.0, bob=0.0):
    """Backed flat against the pillar, front-on, arms pinned at the sides."""
    hip, sh, hd = stand(22, head_bob=bob)
    spread = 1.5 + flat
    draw_pose(c, hip, sh, hd,
              back_leg=((CX - spread, 26.5), (CX - spread - 0.5, FY)),
              front_leg=((CX + spread, 26.5), (CX + spread + 0.5, FY)),
              back_arm=((sh[0] - spread - 0.5, sh[1] + 3), (sh[0] - spread - 0.5, sh[1] + 6)),
              front_arm=((sh[0] + spread + 0.5, sh[1] + 3), (sh[0] + spread + 0.5, sh[1] + 6)),
              front=True, torso_t=4)

def clip_cover_enter():
    def half(c):
        hip, sh, hd = stand(22, lean=-0.5)
        ba, fa = hang_arms(sh, spread=2)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1.5, 26.5), (CX - 2, FY)),
                  front_leg=((CX + 1.5, 26.5), (CX + 2, FY)),
                  back_arm=ba, front_arm=fa)
    return [frame(half), frame(lambda c: cover_pose(c))]

def clip_cover():
    return [frame(lambda c: cover_pose(c, bob=0.0)),
            frame(lambda c: cover_pose(c, bob=0.4))]

def clip_cover_exit():
    def half(c):
        hip, sh, hd = stand(22, lean=0.5)
        ba, fa = hang_arms(sh, spread=2)
        draw_pose(c, hip, sh, hd,
                  back_leg=((CX - 1.5, 26.5), (CX - 2, FY)),
                  front_leg=((CX + 1.5, 26.5), (CX + 2, FY)),
                  back_arm=ba, front_arm=fa)
    return [frame(lambda c: cover_pose(c)), frame(half)]

def clip_dead():
    def dead(c):
        # Flattened on the ground.
        draw_pose(c, 
            (CX, FY - 1),  # hip very low
            (CX - 4, FY - 2),  # shoulder on the floor
            (CX - 7, FY - 1),  # head on the floor
            back_leg=((CX - 1, FY - 1), (CX + 3, FY)),
            front_leg=((CX, FY - 1.5), (CX + 5, FY)),
            back_arm=((CX - 4, FY - 2), (CX, FY)),
            front_arm=((CX - 3, FY - 1), (CX + 1, FY)))
    return [frame(dead)]

# clip name -> (frames, fps, loop). fps values are sized so one-shot clips
# play their full frame run inside the FSM state's duration (player.js).
CLIPS = [
    ("idle",        clip_idle,         4,  True),
    ("walkStep",    clip_walk,         33, False),
    ("runStep",     clip_run,          50, False),
    ("turn",        clip_turn,         20, False),
    ("stopping",    clip_stopping,     17, False),
    ("crouchEnter", clip_crouch_enter, 17, False),
    ("crouch",      clip_crouch,       3,  True),
    ("crouchWalk",  clip_crouch_walk,  10, True),
    ("crouchExit",  clip_crouch_exit,  17, False),
    ("roll",        clip_roll,         16, False),
    ("jumpSquat",   clip_jump_squat,   20, False),
    ("airborne",    clip_airborne,     10, False),
    ("landing",     clip_landing,      20, False),
    ("ledgeHang",   clip_ledge_hang,   2,  True),
    ("ledgeDrop",   clip_ledge_drop,   10, False),
    ("ledgeClimb",  clip_ledge_climb,  12, False),
    ("coverEnter",  clip_cover_enter,  8,  False),
    ("cover",       clip_cover,        2,  True),
    ("coverExit",   clip_cover_exit,   8,  False),
    ("dead",        clip_dead,         1,  False),
]

def build_marek():
    rows = [(name, fn(), fps, loop) for name, fn, fps, loop in CLIPS]
    max_cols = max(len(frames) for _, frames, _, _ in rows)
    sheet = Canvas(max_cols * FRAME_W, len(rows) * FRAME_H)
    clips = {}
    for row, (name, frames, fps, loop) in enumerate(rows):
        for col, fr in enumerate(frames):
            sheet.blit(fr, col * FRAME_W, row * FRAME_H)
        clips[name] = {
            "row": row,
            "frames": list(range(len(frames))),
            "fps": fps,
            "loop": loop,
        }
    write_png(os.path.join(ROOT, "assets/sprites/marek.png"),
              sheet.w, sheet.h, sheet.px)
    manifest = {
        "frameW": FRAME_W,
        "frameH": FRAME_H,
        "anchor": {"x": 0.5, "y": 1},
        "clips": clips,
    }
    with open(os.path.join(ROOT, "assets/sprites/marek.json"), "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")
    return sheet

# ------------------------------------------------------------------ tile set

TILE = 16

ROCK = (30, 36, 42, 255)
ROCK_DK = (24, 29, 34, 255)
ROCK_LT = (42, 49, 56, 255)
EDGE = (74, 86, 95, 255)
SLAB = (28, 33, 38, 255)
SLAB_LT = (52, 62, 70, 255)
PILLAR = (58, 64, 72, 255)
PILLAR_DK = (44, 50, 57, 255)
PILLAR_LT = (78, 86, 95, 255)
WALL = (16, 20, 25, 255)
GLYPH = (40, 50, 60, 255)

def set_palette(p):
    global ROCK, ROCK_DK, ROCK_LT, EDGE, SLAB, SLAB_LT, PILLAR, PILLAR_DK, PILLAR_LT, WALL, GLYPH
    ROCK, ROCK_DK, ROCK_LT, EDGE, SLAB, SLAB_LT, PILLAR, PILLAR_DK, PILLAR_LT, WALL, GLYPH = p

def speck(x, y, salt=0):
    h = (x * 73856093) ^ (y * 19349663) ^ (salt * 83492791)
    return (h >> 4) % 11 == 0

def tile_floor_top(c, salt=0):
    c.rect(0, 0, TILE, TILE, ROCK)
    c.rect(0, 0, TILE, 1, EDGE)
    c.rect(0, 1, TILE, 2, ROCK_LT)
    for y in range(3, TILE):
        for x in range(TILE):
            if speck(x, y, salt):
                c.set(x, y, ROCK_DK)
    # a chipped notch in the lip, so the surface line isn't sterile
    nx = (salt * 5) % (TILE - 3) + 1
    c.set(nx, 0, ROCK_LT)
    c.set(nx + 1, 0, ROCK_LT)

def tile_floor_fill(c, salt=0):
    c.rect(0, 0, TILE, TILE, ROCK_DK)
    for y in range(TILE):
        for x in range(TILE):
            if speck(x, y, salt + 3):
                c.set(x, y, ROCK)
            if speck(x, y, salt + 7):
                c.set(x, y, (18, 22, 27, 255))

def tile_riser(c, salt=0):
    c.rect(0, 0, TILE, TILE, ROCK)
    c.rect(0, 0, 1, TILE, EDGE)
    c.rect(TILE - 1, 0, 1, TILE, ROCK_DK)
    for y in range(0, TILE, 5):
        c.rect(2, y + (salt % 3), 5, 1, ROCK_DK)

def tile_overhang(c, salt=0):
    c.rect(0, 0, TILE, TILE, SLAB)
    c.rect(0, TILE - 1, TILE, 1, SLAB_LT)
    for x in range(TILE):
        if speck(x, 0, salt + 1):
            c.set(x, TILE - 2, ROCK_DK)

def tile_pillar_top(c, salt=0):
    c.rect(0, 0, TILE, TILE, PILLAR)
    c.rect(0, 0, TILE, 1, PILLAR_LT)
    c.rect(0, 1, 1, TILE - 1, PILLAR_DK)
    c.rect(TILE - 1, 1, 1, TILE - 1, PILLAR_DK)
    c.rect(3, 3, TILE - 6, 1, PILLAR_DK)

def tile_pillar(c, salt=0):
    c.rect(0, 0, TILE, TILE, PILLAR)
    c.rect(0, 0, 1, TILE, PILLAR_DK)
    c.rect(TILE - 1, 0, 1, TILE, PILLAR_DK)
    c.rect(4, 0, 1, TILE, PILLAR_DK)
    c.rect(11, 0, 1, TILE, PILLAR_DK)
    for y in range(TILE):
        for x in range(TILE):
            if speck(x, y, salt + 5):
                c.set(x, y, PILLAR_LT if (x + y) % 2 else PILLAR_DK)

def tile_mural(c, salt=0):
    """A faint wall glyph — the dead city talking to whoever looks."""
    c.rect(0, 0, TILE, TILE, WALL)
    c.rect(1, 1, TILE - 2, TILE - 2, (19, 24, 29, 255))
    pts = [(3, 11), (5, 5), (8, 8), (11, 3), (12, 11)]
    if salt % 2:
        pts = [(3, 4), (6, 10), (9, 4), (12, 10), (12, 4)]
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        c.line(x0, y0, x1, y1, GLYPH, 1)
    c.set(pts[0][0], pts[0][1], EDGE)

def tile_wall_panel(c, salt=0):
    c.rect(0, 0, TILE, TILE, WALL)
    c.rect(0, 0, TILE, 1, (22, 27, 33, 255))
    c.rect(0, 0, 1, TILE, (22, 27, 33, 255))
    for y in range(TILE):
        for x in range(TILE):
            if speck(x, y, salt + 9):
                c.set(x, y, (20, 25, 31, 255))

TILES = [
    ("floorTop", tile_floor_top),
    ("floorTop2", lambda c, salt=1: tile_floor_top(c, salt)),
    ("floorFill", tile_floor_fill),
    ("floorFill2", lambda c, salt=4: tile_floor_fill(c, salt)),
    ("riser", tile_riser),
    ("overhang", tile_overhang),
    ("pillarTop", tile_pillar_top),
    ("pillar", tile_pillar),
    ("mural", tile_mural),
    ("mural2", lambda c, salt=1: tile_mural(c, salt)),
    ("wallPanel", tile_wall_panel),
]

def build_tiles(name, palette):
    set_palette(palette)
    sheet = Canvas(len(TILES) * TILE, TILE)
    names = {}
    for i, (tile_name, fn) in enumerate(TILES):
        t = Canvas(TILE, TILE)
        fn(t)
        sheet.blit(t, i * TILE, 0)
        names[tile_name] = i
    write_png(os.path.join(ROOT, f"assets/tiles/{name}.png"), sheet.w, sheet.h, sheet.px)
    with open(os.path.join(ROOT, f"assets/tiles/{name}.json"), "w") as f:
        json.dump({"tileW": TILE, "tileH": TILE, "tiles": names}, f, indent=2)
        f.write("\n")
    return sheet

PALETTES = {
    "gym": (
        (30, 36, 42, 255), (24, 29, 34, 255), (42, 49, 56, 255), (74, 86, 95, 255),
        (28, 33, 38, 255), (52, 62, 70, 255), (58, 64, 72, 255), (44, 50, 57, 255),
        (78, 86, 95, 255), (16, 20, 25, 255), (40, 50, 60, 255)
    ),
    "redroom": (
        (120, 20, 20, 255), (80, 10, 10, 255), (200, 200, 200, 255), (255, 255, 255, 255),
        (10, 10, 10, 255), (30, 30, 30, 255), (100, 0, 0, 255), (50, 0, 0, 255),
        (150, 0, 0, 255), (0, 0, 0, 255), (255, 255, 255, 255)
    ),
    "office": (
        (200, 190, 140, 255), (170, 160, 110, 255), (230, 220, 170, 255), (80, 60, 40, 255),
        (240, 245, 240, 255), (200, 255, 200, 255), (120, 160, 140, 255), (90, 130, 110, 255),
        (150, 190, 170, 255), (250, 250, 230, 255), (150, 255, 150, 255)
    )
}

# ------------------------------------------------------------------- preview

def upscale(canvas, factor, bg=(24, 26, 30, 255)):
    out = Canvas(canvas.w * factor, canvas.h * factor)
    for y in range(out.h):
        for x in range(out.w):
            px = canvas.px[y // factor][x // factor]
            out.px[y][x] = px if px[3] else bg
    return out

def main():
    marek = build_marek()
    
    tiles_sheets = {}
    for t_name, t_pal in PALETTES.items():
        tiles_sheets[t_name] = build_tiles(t_name, t_pal)
        
    if os.environ.get("GENART_PREVIEW"):
        pv = upscale(marek, 4)
        write_png(os.path.join(ROOT, "tools/preview_marek.png"), pv.w, pv.h, pv.px)
        pt = upscale(tiles_sheets["gym"], 6)
        write_png(os.path.join(ROOT, "tools/preview_tiles.png"), pt.w, pt.h, pt.px)
        print("previews written to tools/preview_*.png")
    print("wrote assets/sprites/marek.{png,json} and assets/tiles/*.{png,json}")

if __name__ == "__main__":
    main()
