const form = document.getElementById('client-form');
const tbody = document.getElementById('clients-body');
const emptyState = document.getElementById('empty-state');

function formatAmount(value) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'UZS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatAmountShort(value) {
  if (value >= 1_000_000_000) {
    return (value / 1_000_000_000).toFixed(1).replace('.0', '') + ' млрд сум';
  }
  if (value >= 1_000_000) {
    return (value / 1_000_000).toFixed(1).replace('.0', '') + ' млн сум';
  }
  if (value >= 1_000) {
    return (value / 1_000).toFixed(0) + ' тыс сум';
  }
  return formatAmount(value);
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateStats(clients) {
  document.getElementById('stat-total').textContent = clients.length;

  const totalAmount = clients.reduce(
    (sum, c) => sum + Number(c.contract_amount),
    0
  );
  document.getElementById('stat-amount').textContent =
    formatAmountShort(totalAmount);

  const dangerCount = clients.filter((c) => c.status === 'danger').length;
  document.getElementById('stat-danger').textContent = dangerCount;

  const safeCount = clients.filter((c) => c.status === 'safe').length;
  document.getElementById('stat-safe').textContent = safeCount;
}

function renderClients(clients) {
  updateStats(clients);

  if (clients.length === 0) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;

  tbody.innerHTML = clients
    .map(
      (c, i) => `
    <tr class="row-${c.status}" style="animation-delay: ${i * 0.04}s">
      <td><span class="client-name">${escapeHtml(c.name)}</span></td>
      <td class="amount">${formatAmount(c.contract_amount)}</td>
      <td class="date-cell">${formatDate(c.end_date)}</td>
      <td>
        <span class="days-badge">
          <span class="pulse"></span>
          ${c.daysLeft} дн.
        </span>
      </td>
      <td>
        <button class="btn-delete" data-id="${c.id}" title="Удалить">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </td>
    </tr>`
    )
    .join('');
}

async function loadClients() {
  try {
    const res = await fetch('/api/clients');
    const clients = await res.json();
    renderClients(clients);
  } catch (err) {
    console.error('Ошибка загрузки:', err);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const name = document.getElementById('name').value;
  const contract_amount = document.getElementById('amount').value;
  const end_date = document.getElementById('end-date').value;

  const btn = form.querySelector('.btn-add');
  btn.disabled = true;

  try {
    const res = await fetch('/api/clients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, contract_amount, end_date }),
    });

    if (res.ok) {
      form.reset();
      await loadClients();
    } else {
      const data = await res.json();
      alert(data.error || 'Ошибка добавления');
    }
  } catch (err) {
    console.error('Ошибка отправки:', err);
  } finally {
    btn.disabled = false;
  }
});

tbody.addEventListener('click', async (e) => {
  const btn = e.target.closest('.btn-delete');
  if (!btn) return;

  const id = btn.dataset.id;
  if (!confirm('Удалить этого клиента?')) return;

  try {
    const res = await fetch(`/api/clients/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await loadClients();
    }
  } catch (err) {
    console.error('Ошибка удаления:', err);
  }
});

loadClients();
