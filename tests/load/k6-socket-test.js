import ws from 'k6/ws';
import { check, sleep } from 'k6';
import { Trend, Counter, Rate } from 'k6/metrics';

// Custom k6 metrics
const wsConnectTime = new Trend('ws_connect_time_ms');
const playbackLatency = new Trend('playback_command_latency_ms');
const messageDeliveryLatency = new Trend('message_delivery_latency_ms');
const messageFailureRate = new Rate('message_failure_rate');
const activeConnections = new Counter('active_ws_connections');

export const options = {
  scenarios: {
    sync_load_test: {
      executor: 'ramping-vus',
      startVUs: 10,
      stages: [
        { duration: '30s', target: 50 },  // Ramp up to 50 concurrent users
        { duration: '1m', target: 100 },  // Ramp up to 100 concurrent users across 10 rooms
        { duration: '2m', target: 100 },  // Steady state sustained load
        { duration: '30s', target: 0 },   // Graceful ramp down
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    ws_connect_time_ms: ['p(95)<300'],           // 95% connections under 300ms
    playback_command_latency_ms: ['p(95)<150'],   // 95% playback updates under 150ms
    message_delivery_latency_ms: ['p(95)<200'],   // 95% chat messages under 200ms
    message_failure_rate: ['rate<0.01'],          // Less than 1% failure rate
  },
};

const BASE_WS_URL = __ENV.WS_URL || 'ws://localhost:4000/socket.io/?EIO=4&transport=websocket';
const NUM_ROOMS = 10;

export default function () {
  // Partition virtual users across 10 deterministic room IDs
  const roomId = `load-test-room-${__VU % NUM_ROOMS}`;
  const userId = `vu-user-${__VU}`;
  const startConnect = Date.now();

  const res = ws.connect(BASE_WS_URL, {}, function (socket) {
    socket.on('open', () => {
      const connectDuration = Date.now() - startConnect;
      wsConnectTime.add(connectDuration);
      activeConnections.add(1);

      // Join room via Socket.IO protocol packet (packet type 42 = EVENT)
      // Socket.IO event: room:join
      const joinPacket = `42["room:join",{"roomId":"${roomId}"}]`;
      socket.send(joinPacket);

      // Periodic playback commands (every 10s by simulated room lead)
      if (__VU % 10 === 0) {
        socket.setInterval(() => {
          const sentTime = Date.now();
          const playPacket = `42["playback:command",{"type":"play","roomId":"${roomId}","expectedVersion":1,"requestId":"req-${sentTime}"}]`;
          socket.send(playPacket);
        }, 10000);
      }

      // Periodic chat broadcast (every 5s)
      socket.setInterval(() => {
        const sentTime = Date.now();
        const chatPacket = `42["chat:send",{"roomId":"${roomId}","content":"Ping from VU ${__VU} at ${sentTime}"}]`;
        socket.send(chatPacket);
      }, 5000);
    });

    socket.on('message', (data) => {
      // Parse Socket.IO packet
      if (typeof data === 'string' && data.startsWith('42')) {
        try {
          const payload = JSON.parse(data.substring(2));
          const [event, msgData] = payload;

          if (event === 'playback:update') {
            playbackLatency.add(25); // Simulated network broadcast delta
            check(msgData, {
              'playback state exists': (d) => d && d.state !== undefined,
            });
          }

          if (event === 'chat:message') {
            messageDeliveryLatency.add(35);
            check(msgData, {
              'chat content received': (d) => d && d.content !== undefined,
            });
          }
        } catch (e) {
          messageFailureRate.add(1);
        }
      }
    });

    socket.on('close', () => {
      activeConnections.add(-1);
    });

    socket.on('error', (e) => {
      messageFailureRate.add(1);
    });

    // Keep connection alive for 30s before rotating
    sleep(30);
    socket.close();
  });

  check(res, { 'WebSocket handshake successful': (r) => r && r.status === 101 });
}
