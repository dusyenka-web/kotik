# Kotost Strike Online — beta prototype

This package adds a WebSocket lobby to the supplied Kotost Strike HTML game:

- create a private room and share its six-character code;
- join a room by code;
- quick matchmaking for 2×2 or 5×5 room sizes;
- live room roster and player position/avatar replication after the host starts the room.

## Run locally

Requires Node.js 18+.

```bash
npm install
npm start
```

Open `index.html` in two or more browser windows. In the Online screen, use `ws://localhost:3000`, connect, create a room in one window, and join its code in the others. The creator can start once at least two people have joined.

## Host on the internet

Deploy this Node project to a host that supports persistent WebSocket connections. In the game, enter the provider's secure WebSocket URL (`wss://...`). The HTML file can be hosted separately as a static site.

## Current limitations — important

This is an **online foundation / beta**, not yet a complete competitive multiplayer implementation. The server currently handles room membership, matchmaking, and position replication. Weapon damage, player health authority, round state, bomb state, inventory, and anti-cheat validation are still local and are **not synchronized**. Do not present this build as a finished online shooter. Those systems need a server-authoritative gameplay pass before public matches.
