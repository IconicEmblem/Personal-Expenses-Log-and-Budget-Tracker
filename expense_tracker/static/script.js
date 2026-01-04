let chartInstance = null;

// Initial Load
document.addEventListener('DOMContentLoaded', () => {
    fetchData();
    // Set today's date in input
    document.getElementById('date').valueAsDate = new Date();
});

// --- API Interactions ---

async function fetchData() {
    const res = await fetch('/api/data');
    const data = await res.json();
    renderUI(data);
}

async function updateBudget() {
    const budgetVal = document.getElementById('budget-input').value;
    if(!budgetVal) return;

    await fetch('/api/budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget: budgetVal })
    });
    fetchData();
}

// Handle Form Submit (Add or Edit)
document.getElementById('transaction-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('edit-id').value;
    const type = document.getElementById('type').value;
    
    const payload = {
        id: id || Date.now().toString(), // Generate ID if new
        date: document.getElementById('date').value,
        desc: document.getElementById('desc').value,
        amount: document.getElementById('amount').value,
        category: document.getElementById('category').value,
        type: type
    };

    const url = id ? `/api/transaction/${id}` : '/api/transaction';
    const method = id ? 'PUT' : 'POST';

    await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    resetForm();
    fetchData();
});

async function deleteItem(id) {
    if(confirm('Delete this record?')) {
        await fetch(`/api/transaction/${id}`, { method: 'DELETE' });
        fetchData();
    }
}

// --- UI Rendering ---

function renderUI(data) {
    const { expenses, incomes, budget } = data;
    
    // 1. Calculations
    const totalExp = expenses.reduce((sum, item) => sum + item.amount, 0);
    const totalInc = incomes.reduce((sum, item) => sum + item.amount, 0);
    const remaining = budget - totalExp;
    const savings = totalInc - totalExp;

    // 2. Update Dashboard
    document.getElementById('display-budget').innerText = `${budget.toLocaleString()} PKR`;
    document.getElementById('display-expense').innerText = `${totalExp.toLocaleString()} PKR`;
    document.getElementById('display-savings').innerText = `${savings.toLocaleString()} PKR`;
    
    const remEl = document.getElementById('display-remaining');
    remEl.innerText = `${remaining.toLocaleString()} PKR`;
    
    // Feature 8: Alerts
    const alertEl = document.getElementById('budget-alert');
    if (remaining < 0) {
        remEl.style.color = 'red';
        alertEl.innerHTML = '⚠ Budget Exceeded!';
    } else if (remaining < (budget * 0.2)) {
        remEl.style.color = 'orange';
        alertEl.innerHTML = '⚠ Less than 20% remaining';
    } else {
        remEl.style.color = 'green';
        alertEl.innerHTML = '';
    }

    // 3. Render Table
    const tbody = document.getElementById('transaction-table');
    tbody.innerHTML = '';
    
    const allItems = [...expenses, ...incomes].sort((a,b) => new Date(b.date) - new Date(a.date));
    
    allItems.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${item.date}</td>
            <td>${item.desc}</td>
            <td>${item.category}</td>
            <td class="${item.type === 'income' ? 'income-row' : 'expense-row'}">
                ${item.type === 'income' ? '+' : '-'}${item.amount}
            </td>
            <td>
                <button class="action-btn" onclick='editItem(${JSON.stringify(item)})'>✏️</button>
                <button class="action-btn" onclick="deleteItem('${item.id}')">🗑️</button>
            </td>
        `;
        tbody.appendChild(row);
    });

    // 4. Render Chart (Category breakdown)
    updateChart(expenses);
    updateCategoryList(expenses);
}

// Pre-fill form for editing
function editItem(item) {
    document.getElementById('edit-id').value = item.id;
    document.getElementById('desc').value = item.desc;
    document.getElementById('amount').value = item.amount;
    document.getElementById('date').value = item.date;
    document.getElementById('category').value = item.category;
    document.getElementById('type').value = item.type;
    
    document.getElementById('submit-btn').innerText = 'Update Transaction';
    document.getElementById('cancel-edit').style.display = 'inline-block';
    document.getElementById('form-title').innerText = 'Edit Transaction';
}

function resetForm() {
    document.getElementById('transaction-form').reset();
    document.getElementById('edit-id').value = '';
    document.getElementById('submit-btn').innerText = 'Add Transaction';
    document.getElementById('cancel-edit').style.display = 'none';
    document.getElementById('form-title').innerText = 'Add Transaction';
    document.getElementById('date').valueAsDate = new Date();
}

function updateChart(expenses) {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    
    // Aggregate categories
    const categories = {};
    expenses.forEach(e => {
        categories[e.category] = (categories[e.category] || 0) + e.amount;
    });

    if (chartInstance) chartInstance.destroy();

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
            }]
        }
    });
}

function updateCategoryList(expenses) {
    const list = document.getElementById('category-list');
    list.innerHTML = '';
    const categories = {};
    expenses.forEach(e => categories[e.category] = (categories[e.category] || 0) + e.amount);

    for (const [cat, amt] of Object.entries(categories)) {
        list.innerHTML += `<li><strong>${cat}:</strong> ${amt} PKR</li>`;
    }
}

// Feature 18: Search Filter
function filterTable() {
    const term = document.getElementById('search').value.toLowerCase();
    const rows = document.querySelectorAll('#transaction-table tr');
    rows.forEach(row => {
        const text = row.innerText.toLowerCase();
        row.style.display = text.includes(term) ? '' : 'none';
    });
}

// Feature 19: Dark Mode
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
}

// Feature 22: Export
function exportData() {
    window.open('/api/data'); // Simple raw JSON dump for this example
}