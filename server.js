require('dotenv').config();
const express = require('express');
const path = require('path');
const { initDB, listClients, addClient, deleteClient } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getStatus(endDate) {
  const now = new Date();
  const end = new Date(endDate);
  const diffMs = end - now;
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 30) return { status: 'danger', daysLeft };
  if (daysLeft <= 60) return { status: 'warning', daysLeft };
  return { status: 'safe', daysLeft };
}

const STATUS_ORDER = { danger: 0, warning: 1, safe: 2 };

app.get('/api/clients', (req, res) => {
  try {
    const clients = listClients().map((c) => ({
      ...c,
      ...getStatus(c.end_date),
    }));

    clients.sort((a, b) => {
      const orderDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
      if (orderDiff !== 0) return orderDiff;
      return new Date(a.end_date) - new Date(b.end_date);
    });

    res.json(clients);
  } catch (err) {
    console.error('GET /api/clients error:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.post('/api/clients', (req, res) => {
  const { name, contract_amount, end_date } = req.body;

  if (!name || !contract_amount || !end_date) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  try {
    const client = addClient({
      name: String(name).trim(),
      contract_amount,
      end_date,
    });
    res.status(201).json({ ...client, ...getStatus(client.end_date) });
  } catch (err) {
    console.error('POST /api/clients error:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

app.delete('/api/clients/:id', (req, res) => {
  try {
    const ok = deleteClient(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Клиент не найден' });
    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/clients error:', err.message);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

initDB();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Радар Продлений запущен: http://localhost:${PORT}`);
});
