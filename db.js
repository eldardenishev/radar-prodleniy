const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'data.json');

function readAll() {
  if (!fs.existsSync(DB_FILE)) return { clients: [], nextId: 1 };
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { clients: [], nextId: 1 };
  }
}

function writeAll(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function initDB() {
  if (!fs.existsSync(DB_FILE)) {
    writeAll({ clients: [], nextId: 1 });
  }
}

function listClients() {
  return readAll().clients;
}

function addClient({ name, contract_amount, end_date }) {
  const data = readAll();
  const client = {
    id: data.nextId,
    name,
    contract_amount: Number(contract_amount),
    end_date,
    created_at: new Date().toISOString(),
  };
  data.clients.push(client);
  data.nextId += 1;
  writeAll(data);
  return client;
}

function deleteClient(id) {
  const data = readAll();
  const idNum = Number(id);
  const before = data.clients.length;
  data.clients = data.clients.filter((c) => c.id !== idNum);
  writeAll(data);
  return data.clients.length < before;
}

module.exports = { initDB, listClients, addClient, deleteClient };
