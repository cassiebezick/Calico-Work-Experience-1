const path = require('path');
const express = require('express');
const { sendToSupport } = require('./support');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, '..', 'public'), { extensions: ['html'] }));

const MIN_FORM_TIME_MS = 3_000;

function sendContactSuccess(res) {
  return res.json({ ok: true });
}

app.post('/contact', (req, res) => {
  const { businessWebsite, formLoadedAt } = req.body ?? {};

  const loadedAt = Number(formLoadedAt);
  const elapsedMs = Date.now() - loadedAt;

  const honeypotFilled =
    businessWebsite !== undefined && businessWebsite !== '';

  const invalidTimestamp =
    typeof formLoadedAt !== 'string' ||
    !Number.isSafeInteger(loadedAt) ||
    loadedAt <= 0;

  const submittedTooSoon = elapsedMs < MIN_FORM_TIME_MS;

  if (honeypotFilled || invalidTimestamp || submittedTooSoon) {
    return sendContactSuccess(res);
  }

  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const message =
    typeof req.body.message === 'string' ? req.body.message.trim() : '';

  if (!name || !email || !message) {
    return res.status(400).json({
      ok: false,
      error: 'Please fill in your name, email and message.',
    });
  }

  sendToSupport({ name, email, message });
  return sendContactSuccess(res);
});

app.listen(PORT, () => {
  console.log(`Calico Media site running at http://localhost:${PORT}`);
});
