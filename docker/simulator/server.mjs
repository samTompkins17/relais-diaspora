import crypto from 'node:crypto';
import http from 'node:http';

const PORT = Number.parseInt(process.env.PORT ?? '4000', 10);
const WEBHOOK_URL = process.env.WEBHOOK_TARGET_URL ?? 'http://nginx:8080/api/v1/webhooks/psp';
const WEBHOOK_SECRET = process.env.PAYMENT_WEBHOOK_SECRET ?? 'relais_dev_webhook_secret';

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

async function sendSignedWebhook({ payment_id, event, event_id, provider_reference }) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = JSON.stringify({
    event_id,
    payment_id,
    event,
    provider_reference,
    occurred_at: new Date().toISOString(),
  });

  const signature = crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(`${timestamp}.${payload}`)
    .digest('hex');

  const response = await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Timestamp': timestamp,
      'X-Webhook-Signature': signature,
    },
    body: payload,
  });

  return {
    status: response.status,
    event_id,
    event,
    body: await response.text(),
  };
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    return json(res, 200, { status: 'ok' });
  }

  if (req.method === 'POST' && req.url === '/simulate') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return json(res, 400, { message: 'JSON invalide' });
    }

    const paymentId = Number(body.payment_id);
    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return json(res, 422, { message: 'payment_id entier positif requis' });
    }

    const scenario = body.scenario ?? 'success';
    const eventId = body.event_id ?? `sim_${crypto.randomUUID()}`;
    const providerReference = body.provider_reference ?? `psp_${crypto.randomBytes(6).toString('hex')}`;

    try {
      if (scenario === 'fail') {
        const result = await sendSignedWebhook({
          payment_id: paymentId,
          event: 'payment_failed',
          event_id: eventId,
          provider_reference: providerReference,
        });
        return json(res, 200, { scenario, deliveries: [result] });
      }

      if (scenario === 'delay') {
        const delayMs = Math.min(Math.max(Number(body.delay_ms ?? 2000), 100), 15000);
        setTimeout(() => {
          sendSignedWebhook({
            payment_id: paymentId,
            event: 'payment_succeeded',
            event_id: eventId,
            provider_reference: providerReference,
          }).catch((err) => console.error('Delayed webhook error:', err));
        }, delayMs);
        return json(res, 202, { scenario, scheduled_in_ms: delayMs, event_id: eventId });
      }

      if (scenario === 'replay') {
        const first = await sendSignedWebhook({
          payment_id: paymentId,
          event: 'payment_succeeded',
          event_id: eventId,
          provider_reference: providerReference,
        });
        const second = await sendSignedWebhook({
          payment_id: paymentId,
          event: 'payment_succeeded',
          event_id: eventId,
          provider_reference: providerReference,
        });
        return json(res, 200, { scenario, deliveries: [first, second] });
      }

      const result = await sendSignedWebhook({
        payment_id: paymentId,
        event: 'payment_succeeded',
        event_id: eventId,
        provider_reference: providerReference,
      });
      return json(res, 200, { scenario: 'success', deliveries: [result] });
    } catch (err) {
      return json(res, 502, { message: 'Échec envoi webhook', error: String(err) });
    }
  }

  return json(res, 404, { message: 'Route introuvable' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PSP simulator listening on 0.0.0.0:${PORT}`);
});
