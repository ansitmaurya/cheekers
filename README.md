# 👑 Checker by Ansit (React 18 & Standalone Architecture)

A luxury, high-performance Checkers (Draughts) web application built with **React 18** and **pure client-side JavaScript**. Designed by **Ansit**, featuring **zero server/Python dependencies**, full standalone execution, 3D-styled boards, Minimax AI with Alpha-Beta pruning, multi-hop jumping, Web Audio procedural sound synthesis, celebratory confetti physics, and 4 luxury themes.

---

## 🚀 Instant Deployment Guide

### Option 1: GitHub Pages (100% Free & Automated)
1. **Push this repository** to GitHub.
2. In your GitHub repository, navigate to **Settings** &rarr; **Pages** (under "Code and automation").
3. Under **Build and deployment**:
   - **Source**: Select `Deploy from a branch`.
   - **Branch**: Select `main` (or `master`) and directory `/ (root)`.
4. Click **Save**.
5. Your live app will be published within 30 seconds at:
   `https://<your-username>.github.io/<your-repo-name>/`

---

### Option 2: Vercel (1-Click Deployment)
1. Import your GitHub repository into **[Vercel](https://vercel.com/)**.
2. Keep the Framework Preset as **Other / Static**.
3. Click **Deploy**.
4. The included `vercel.json` ensures instant static hosting and optimal caching!

---

### Option 3: Local Play
Simply double-click `index.html` or serve with any static web server (such as VS Code Live Server).

---

## 🌟 Game Modes & Core Features

1. **🤖 Player vs AI Bot (PvE)**:
   - 4 Configurable difficulty tiers:
     - **Easy**: Casual &bull; 2-ply search with exploratory heuristics
     - **Medium**: Tactical &bull; 4-ply search with positional evaluation
     - **Hard**: Strategic &bull; 5-ply search with mobility & king endgame bonuses
     - **Master**: Deep Search &bull; 6-ply Minimax with Alpha-Beta pruning
   - Intelligent Move Hints generated in real time.
2. **👥 Local 2-Player (PvP)**:
   - Pass & Play on the same screen with friends.
3. **⚡ AI vs AI Battle Simulator (EvE)**:
   - Watch two Minimax bots battle with full playback controls (`Play/Pause`, `Step 1 Move`, `Speed 0.5x / 1x / 2x / Max`).
4. **🎨 4 Luxury Themes**:
   - *Midnight Onyx* (Default dark glassmorphism)
   - *Royal Mahogany* (Classic wood grain)
   - *Emerald Arena* (Tournament green)
   - *Cyber Neon* (Vibrant synthwave)
5. **🔊 Zero-Asset Procedural Audio**:
   - Web Audio API synthesizer generates instant acoustic piece movements, capture impacts, royal king promotions, and victory fanfare.
6. **🎉 Victory Confetti & Telemetry**:
   - Canvas particle fireworks on game win with move counters, capture telemetry, and match duration clocks.
7. **👑 Official Draughts Rules**:
   - Full support for single and multi-hop jump chains, mandatory capture toggles, king crowning, and backward captures.

---

## 📁 Project Structure

```
├── index.html                  # Root entrypoint with React 18 & Babel
├── vercel.json                 # Vercel static deployment configuration
├── README.md                   # Documentation & deployment guide
├── static/
│   ├── css/
│   │   └── style.css           # Luxury design system & 4 theme palettes
│   └── js/
│       ├── engine.js           # Pure JS 8x8 Checkers game rules engine
│       ├── ai.js               # Minimax AI with Alpha-Beta pruning
│       ├── audio.js            # Procedural Web Audio synthesizer
│       └── confetti.js         # Physics-based confetti particle system
└── src/
    ├── App.jsx                 # Master React application controller
    ├── main.jsx                # React 18 DOM root mounting
    └── components/
        ├── Header.jsx          # Navbar, mode switcher, theme picker
        ├── PlayerCard.jsx      # Glassmorphic player HUD, clocks, captured trays
        ├── StatusBanner.jsx    # Real-time turn announcer & AI status
        ├── Board.jsx           # 3D interactive board (Drag & Drop, highlights)
        ├── ActionControls.jsx  # Hint, Undo, Restart, Flip & EvE controls
        ├── MoveHistory.jsx     # Move notation table & match telemetry
        ├── SettingsModal.jsx   # Custom game modal (difficulty, color, rules)
        ├── RulesModal.jsx      # Illustrated Draughts rules modal
        └── GameOverModal.jsx   # Victory celebration & stats summary
```

---

## 📜 License
Crafted with ❤️ by **Ansit**. Open-source under the MIT License.
