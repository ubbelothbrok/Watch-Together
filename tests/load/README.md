# WatchTogether – Load Testing Protocol with k6

This directory contains automated load tests measuring the performance, real-time latency, and drift of the WatchTogether backend under concurrent load.

---

## 1. Objectives

- **Concurrency Target**: 100 concurrent WebSocket connections partitioned across 10 active rooms (10 clients per room).
- **Latency Thresholds**:
  - WebSocket connection handshake: $p(95) < 300\text{ms}$.
  - Authoritative playback command propagation: $p(95) < 150\text{ms}$.
  - Chat message delivery: $p(95) < 200\text{ms}$.
  - Packet failure rate: $< 1\%$.
- **Drift Tolerance**: Authoritative state drift $< 250\text{ms}$ over 5-minute steady sessions.

---

## 2. Prerequisites

Install k6:

```bash
# macOS (Homebrew)
brew install k6

# Debian / Ubuntu
sudo gpg -k
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

---

## 3. Running the Benchmark

Ensure your backend services (PostgreSQL, Redis, Express API) are running:

```bash
# Start backend stack
pnpm docker:up
pnpm dev:api

# Execute k6 scenario
k6 run tests/load/k6-socket-test.js
```

To run against a remote deployment or custom port:

```bash
WS_URL="wss://api.watchtogether.example.com/socket.io/?EIO=4&transport=websocket" k6 run tests/load/k6-socket-test.js
```

---

## 4. Key Metrics Tracked

| Metric | Target | Description |
|---|---|---|
| `ws_connect_time_ms` | $p(95) < 300\text{ms}$ | Handshake & auth negotiation time |
| `playback_command_latency_ms` | $p(95) < 150\text{ms}$ | Time from emit to peer broadcast receipt |
| `message_delivery_latency_ms` | $p(95) < 200\text{ms}$ | Chat broadcast propagation latency |
| `message_failure_rate` | $< 1\%$ | Dropped or malformed Socket.IO packets |
| `active_ws_connections` | 100 VUs | Concurrency stability gauge |
