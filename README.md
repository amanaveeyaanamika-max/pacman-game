# Pac-Man Game — 5 Levels Edition

A complete Pac-Man game with 5 progressively challenging levels, bonus lives, level-clear celebrations, and a full-screen confetti finale.

---

## Features

- 5 unique levels with increasing difficulty
- Bonus life awarded after each level clear (max 5 lives)
- Congratulations overlay after each level
- Full-screen confetti celebration when you beat all 5 levels
- Classic Pac-Man mechanics: dots, power pellets, ghost AI with scatter/chase modes
- Smooth controls with arrow keys or WASD

---

## How to Play

1. Open `index.html` in your browser
2. Press any arrow key or WASD to start
3. Eat all dots to clear the level
4. Eat power pellets (large white circles) to turn ghosts blue and eat them for bonus points
5. Avoid ghosts when they're not frightened
6. Complete all 5 levels to win

---

## Scoring

| Action              | Points |
|---------------------|--------|
| Dot                 | 10     |
| Power pellet        | 50     |
| Eating a ghost      | 200    |

---

## Levels

| Level | Name       | Ghost Speed | Scatter Time | Power Duration | Difficulty |
|-------|------------|-------------|--------------|----------------|------------|
| 1     | Classic    | Slow        | Long         | Long           | Easy       |
| 2     | Tighter    | Medium      | Medium       | Medium         | Medium     |
| 3     | Labyrinth  | Fast        | Short        | Short          | Hard       |
| 4     | Gauntlet   | Very Fast   | Very Short   | Very Short     | Very Hard  |
| 5     | Nightmare  | Extreme     | Minimal      | Minimal        | Extreme    |

---

## Bonus Lives

- You start with 3 lives (❤❤❤)
- After clearing each level, you gain +1 life (up to a maximum of 5)
- If you already have 5 lives, no bonus is awarded

---

## File Structure

```
PacManGame/
  index.html   — game shell, UI, overlay
  style.css    — styling, overlay animations
  game.js      — game loop, Pac-Man, ghosts, collision, confetti
  levels.js    — 5 level definitions with maps and configs
  README.md    — this file
```

---

## Adding More Levels

Open `levels.js` and push a new object to the `LEVELS` array:

```js
{
  name: 'Your Level Name',
  ghostSpeed: 5,        // ticks between moves (lower = faster)
  frightenTicks: 120,   // power pellet duration
  scatterTicks: 40,     // scatter time before chasing
  releaseInterval: 60,  // ticks between ghost releases
  map: [
    // 19 cols x 21 rows
    // 0=open  1=wall  2=dot  3=power pellet  4=ghost house
  ]
}
```

Map constraints:
- Exactly 19 columns × 21 rows
- Row 0 and row 20 must be all walls
- Columns 0 and 18 must be walls except row 10 (tunnel)
- Ghost pen: rows 9-10, cols 8-10 should be `4`
- Pac-Man spawns at `x:9, y:15` — keep that cell open

---

## Deployment

Use the GitHub Actions workflow at `.github/workflows/deploy.yml` to auto-deploy on push.

**Setup:**
1. Push to GitHub
2. Go to repo Settings → Pages → set Source to "GitHub Actions"
3. Every push to `main` auto-deploys in ~30 seconds

Your game will be live at:
```
https://<username>.github.io/<repo-name>/
```

---

## Credits

Built with vanilla JavaScript, HTML5 Canvas, and CSS animations. No frameworks or dependencies.
