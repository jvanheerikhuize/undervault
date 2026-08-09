# Third-party sprite art

## detective.png / detective.json

Repacked from the **cyberpunk-detective** character in the *Sideview Sci-Fi* pack
by **Luis Zuno (@ansimuz)** — https://opengameart.org/content/sideview-sci-fi-patreon-collection

License, verbatim from the pack's `public-license.txt`:

> Artwork created by Luis Zuno @ansimuz
>
> License for Everyone.
>
> Public domain and free to use on whatever you want, personal or commercial.
> Credit is not required but appreciated.

The donor ships one PNG per animation with a different cell width each. Undervault's
`drawSprite` indexes a single uniform grid per sheet (column = `frames[i]`, row =
`clip.row`) and blits 1:1, so the frames were repacked into one 240x288 sheet of
40x32 cells — one row per clip — against a single global baseline so the feet never
jump between clips, with per-clip horizontal centring. 40px wide, not 32, because
the death animation translates 34px as he falls.

Seven donor animations map onto nine rows; the remaining `marek.json` states have no
donor art. That is deliberate and safe: `getFrameRect` returns null for a missing clip,
`drawSprite` returns false, and `player.js` falls through to the vector renderer.
