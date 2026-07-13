// Expense Tracker Shared Logic
const API_BASE_URL = 'http://127.0.0.1:8000';

// Global Session Helpers
function getLoggedInUser() {
    const userStr = localStorage.getItem('expense_tracker_user');
    return userStr ? JSON.parse(userStr) : null;
}

function setLoggedInUser(user) {
    localStorage.setItem('expense_tracker_user', JSON.stringify(user));
}

function clearSession() {
    localStorage.removeItem('expense_tracker_user');
}

function checkAuthentication() {
    const user = getLoggedInUser();
    const currentPage = window.location.pathname.split('/').pop();
    
    // If not logged in and trying to access app pages, redirect to login
    const publicPages = ['index.html', 'login.html', 'register.html', ''];
    if (!user && !publicPages.includes(currentPage)) {
        window.location.href = 'login.html';
    }
    
    // If logged in and on login/register pages, redirect to dashboard
    if (user && (currentPage === 'login.html' || currentPage === 'register.html')) {
        window.location.href = 'dashboard.html';
    }
}

// Base Fetch API Wrapper
async function apiRequest(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    options.headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    
    try {
        const response = await fetch(url, options);
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || errData.message || `API error (${response.status})`);
        }
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        }
        return true;
    } catch (err) {
        console.error(`Request to ${endpoint} failed:`, err);
        showNotification(err.message || 'Network request failed', 'danger');
        throw err;
    }
}

// Alert Notification System
function showNotification(message, type = 'success') {
    // Find or create notification container
    let container = document.getElementById('notification-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notification-container';
        container.style.position = 'fixed';
        container.style.top = '20px';
        container.style.right = '20px';
        container.style.zIndex = '9999';
        container.style.display = 'flex';
        container.style.flexDirection = 'column';
        container.style.gap = '10px';
        container.style.maxWidth = '350px';
        document.body.appendChild(container);
    }

    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.style.margin = '0';
    alert.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    
    let iconClass = 'fa-check-circle';
    if (type === 'danger') iconClass = 'fa-exclamation-circle';
    if (type === 'warning') iconClass = 'fa-exclamation-triangle';
    
    alert.innerHTML = `
        <i class="fas ${iconClass}"></i>
        <span>${message}</span>
    `;

    container.appendChild(alert);

    // Auto-remove after 4 seconds
    setTimeout(() => {
        alert.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => alert.remove(), 250);
    }, 4000);
}

// Inject Navigation Bar Dynamically
function renderNavbar() {
    const navContainer = document.getElementById('navbar-container');
    if (!navContainer) return;

    const user = getLoggedInUser();
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    const links = [
        { name: 'Home', href: 'index.html', icon: 'fa-home', public: true },
        { name: 'Dashboard', href: 'dashboard.html', icon: 'fa-chart-pie', public: false },
        { name: 'Income', href: 'income.html', icon: 'fa-wallet', public: false },
        { name: 'Expenses', href: 'expenses.html', icon: 'fa-receipt', public: false },
        { name: 'Categories', href: 'categories.html', icon: 'fa-tags', public: false },
        { name: 'Budget', href: 'budget.html', icon: 'fa-balance-scale', public: false }
    ];

    let linksHtml = '';
    links.forEach(link => {
        if (link.public || user) {
            const isActive = currentPage === link.href ? 'class="active"' : '';
            linksHtml += `<li ${isActive}><a href="${link.href}"><i class="fas ${link.icon}"></i> ${link.name}</a></li>`;
        }
    });

    let profileHtml = '';
    if (user) {
        profileHtml = `
            <div class="nav-profile">
                <span class="user-badge"><i class="fas fa-user-circle"></i> ${user.full_name}</span>
                <button class="btn-logout" id="logout-btn"><i class="fas fa-sign-out-alt"></i> Logout</button>
            </div>
        `;
    } else {
        profileHtml = `
            <div class="nav-profile">
                <a href="login.html" class="btn btn-secondary" style="padding: 6px 14px; font-size: 0.85rem; text-decoration: none;">Login</a>
                <a href="register.html" class="btn" style="padding: 6px 14px; font-size: 0.85rem; text-decoration: none;">Register</a>
            </div>
        `;
    }

    navContainer.innerHTML = `
        <nav class="navbar">
            <div class="nav-brand" onclick="window.location.href='index.html'">
                <i class="fas fa-chart-line"></i> ExpenseTracker
            </div>
            <ul class="nav-links">
                ${linksHtml}
            </ul>
            ${profileHtml}
        </nav>
    `;

    // Hook logout button
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            clearSession();
            showNotification('Logged out successfully');
            setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        });
    }
}

// Currency and Date Format Helpers
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// =====================================================================
// Page Initializers & Event Listeners
// =====================================================================
document.addEventListener('DOMContentLoaded', () => {
    checkAuthentication();
    renderNavbar();

    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    if (currentPage === 'login.html') initLogin();
    else if (currentPage === 'register.html') initRegister();
    else if (currentPage === 'dashboard.html') initDashboard();
    else if (currentPage === 'income.html') initIncome();
    else if (currentPage === 'expenses.html') initExpenses();
    else if (currentPage === 'categories.html') initCategories();
    else if (currentPage === 'budget.html') initBudget();
    else if (currentPage === 'index.html' || currentPage === '') initHome();
});

// =====================================================================
// Home Page View
// =====================================================================
async function initHome() {
    const user = getLoggedInUser();
    const welcomeText = document.getElementById('welcome-user-text');
    const summaryCard = document.getElementById('home-summary-card');

    if (user && welcomeText && summaryCard) {
        welcomeText.textContent = `Welcome back, ${user.full_name}!`;
        
        try {
            // Load summaries dynamically
            const incomes = await apiRequest(`/income/?user_name=${encodeURIComponent(user.full_name)}`);
            const expenses = await apiRequest(`/expenses/?user_name=${encodeURIComponent(user.full_name)}`);

            const totalIncome = incomes.reduce((sum, item) => sum + item.amount, 0);
            const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);
            const savings = totalIncome - totalExpense;

            summaryCard.innerHTML = `
                <h3 style="margin-bottom: 20px; color: var(--text-secondary);">Your Financial Status</h3>
                <div style="display: flex; justify-content: space-around; flex-wrap: wrap; gap: 20px;">
                    <div>
                        <div style="color: var(--text-secondary); font-size: 0.85rem; text-transform: uppercase;">Total Income</div>
                        <div style="color: var(--color-income); font-size: 1.8rem; font-weight: 700;">${formatCurrency(totalIncome)}</div>
                    </div>
                    <div>
                        <div style="color: var(--text-secondary); font-size: 0.85rem; text-transform: uppercase;">Total Expenses</div>
                        <div style="color: var(--color-expense); font-size: 1.8rem; font-weight: 700;">${formatCurrency(totalExpense)}</div>
                    </div>
                    <div>
                        <div style="color: var(--text-secondary); font-size: 0.85rem; text-transform: uppercase;">Savings Balance</div>
                        <div style="color: var(--color-savings); font-size: 1.8rem; font-weight: 700;">${formatCurrency(savings)}</div>
                    </div>
                </div>
                <div style="margin-top: 30px;">
                    <a href="dashboard.html" class="btn"><i class="fas fa-chevron-right"></i> Go to Dashboard</a>
                </div>
            `;
        } catch (e) {
            summaryCard.innerHTML = `<p style="color: var(--color-expense);">Error loading financial summary</p>`;
        }
    }
}

// =====================================================================
// User Registration
// =====================================================================
function initRegister() {
    const form = document.getElementById('register-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fullName = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const password = document.getElementById('reg-password').value;
        const city = document.getElementById('reg-city').value.trim();

        try {
            await apiRequest('/users/add/', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    phone: phone,
                    password: password,
                    city: city
                })
            });
            showNotification('Registration successful! Redirecting to login...');
            setTimeout(() => { window.location.href = 'login.html'; }, 1500);
        } catch (err) {
            // Error notification already triggered by API wrapper
        }
    });
}

// =====================================================================
// User Login
// =====================================================================
function initLogin() {
    const form = document.getElementById('login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        try {
            const users = await apiRequest(`/users/?email=${encodeURIComponent(email)}`);
            const matchedUser = users.find(u => u.email === email && u.password === password);

            if (matchedUser) {
                setLoggedInUser(matchedUser);
                showNotification('Login successful!');
                setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
            } else {
                showNotification('Invalid email or password', 'danger');
            }
        } catch (err) {
            // Errors managed in apiRequest
        }
    });
}

// =====================================================================
// Dashboard Analytics Page
// =====================================================================
async function initDashboard() {
    const user = getLoggedInUser();
    if (!user) return;

    const totalIncomeEl = document.getElementById('dash-income');
    const totalExpensesEl = document.getElementById('dash-expenses');
    const totalSavingsEl = document.getElementById('dash-savings');
    const transactionList = document.getElementById('recent-transactions');
    const categoriesList = document.getElementById('dash-categories');

    try {
        // Parallel requests
        const [incomes, expenses, categories] = await Promise.all([
            apiRequest(`/income/?user_name=${encodeURIComponent(user.full_name)}`),
            apiRequest(`/expenses/?user_name=${encodeURIComponent(user.full_name)}`),
            apiRequest('/categories/')
        ]);

        const totalIncome = incomes.reduce((sum, item) => sum + item.amount, 0);
        const totalExpense = expenses.reduce((sum, item) => sum + item.amount, 0);
        const savings = totalIncome - totalExpense;

        totalIncomeEl.textContent = formatCurrency(totalIncome);
        totalExpensesEl.textContent = formatCurrency(totalExpense);
        totalSavingsEl.textContent = formatCurrency(savings);

        // Update Circular Chart for Expenses relative to Income
        const pct = totalIncome > 0 ? Math.min(100, Math.round((totalExpense / totalIncome) * 100)) : 0;
        const circle = document.getElementById('expense-circle');
        const textPct = document.getElementById('expense-pct-text');
        
        if (circle && textPct) {
            // Stroke dasharray represents progress out of 100
            circle.setAttribute('stroke-dasharray', `${pct}, 100`);
            textPct.textContent = `${pct}%`;
        }

        // Recent Transactions: Merge and Sort
        const formattedIncomes = incomes.map(i => ({
            id: i.income_id,
            type: 'Income',
            source: i.source,
            amount: i.amount,
            date: i.received_date,
            description: i.description
        }));

        const formattedExpenses = expenses.map(e => ({
            id: e.expense_id,
            type: 'Expense',
            source: `${e.category} (${e.payment_method})`,
            amount: e.amount,
            date: e.expense_date,
            description: e.description
        }));

        const recent = [...formattedIncomes, ...formattedExpenses]
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 5);

        if (recent.length === 0) {
            transactionList.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No recent transactions recorded</td></tr>`;
        } else {
            transactionList.innerHTML = recent.map(t => {
                const badgeClass = t.type === 'Income' ? 'badge-income' : 'badge-expense';
                const sign = t.type === 'Income' ? '+' : '-';
                const signClass = t.type === 'Income' ? 'color-income' : 'color-expense';
                
                return `
                    <tr>
                        <td>${formatDate(t.date)}</td>
                        <td>${t.source}</td>
                        <td><span class="badge ${badgeClass}">${t.type}</span></td>
                        <td class="${signClass}" style="font-weight: 700; text-align: right;">${sign} ${formatCurrency(t.amount)}</td>
                    </tr>
                `;
            }).join('');
        }

        // Expense Categories progress limits
        if (categories.length === 0) {
            categoriesList.innerHTML = `<div style="text-align: center; color: var(--text-secondary); width: 100%;">No categories setup. Configure categories to track limits.</div>`;
        } else {
            categoriesList.innerHTML = categories.map(cat => {
                // Sum expenses for this user in this category
                const catExpenses = expenses
                    .filter(e => e.category.toLowerCase() === cat.category_name.toLowerCase())
                    .reduce((sum, item) => sum + item.amount, 0);

                const usagePct = cat.monthly_limit > 0 ? Math.round((catExpenses / cat.monthly_limit) * 100) : 0;
                
                let progressColor = 'var(--accent-primary)';
                if (usagePct > 100) progressColor = 'var(--color-expense)';
                else if (usagePct > 80) progressColor = 'var(--color-warning)';
                else progressColor = 'var(--color-income)';

                return `
                    <div class="progress-item">
                        <div class="progress-labels">
                            <span style="font-weight: 600;">${cat.category_name}</span>
                            <span class="progress-limit">${formatCurrency(catExpenses)} / ${formatCurrency(cat.monthly_limit)}</span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-bar" style="width: ${Math.min(100, usagePct)}%; background: ${progressColor};"></div>
                        </div>
                        <div style="font-size: 0.75rem; text-align: right; margin-top: 4px; color: ${usagePct > 100 ? 'var(--color-expense)' : 'var(--text-secondary)'}; font-weight: ${usagePct > 100 ? '600' : 'normal'};">
                            ${usagePct > 100 ? 'Over limit by ' + formatCurrency(catExpenses - cat.monthly_limit) : usagePct + '% used'}
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (e) {
        console.error('Error loading dashboard analytics:', e);
    }
}

// =====================================================================
// Income Management Page
// =====================================================================
let editIncomeId = null;

async function initIncome() {
    const user = getLoggedInUser();
    if (!user) return;

    const form = document.getElementById('income-form');
    const tableBody = document.getElementById('income-list');
    const formBtn = document.getElementById('income-submit-btn');
    const formTitle = document.getElementById('income-form-title');

    // Load History
    const loadIncomeHistory = async () => {
        try {
            const data = await apiRequest(`/income/?user_name=${encodeURIComponent(user.full_name)}`);
            if (data.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-secondary);">No income records found</td></tr>`;
                return;
            }
            
            tableBody.innerHTML = data.map(item => `
                <tr>
                    <td>${formatDate(item.received_date)}</td>
                    <td>${item.source}</td>
                    <td>${item.description || '-'}</td>
                    <td style="font-weight: 700; color: var(--color-income);">${formatCurrency(item.amount)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon btn-edit" onclick="editIncomeRecord(${item.income_id}, '${item.source}', ${item.amount}, '${item.received_date}', '${item.description.replace(/'/g, "\\'")}')"><i class="fas fa-edit"></i></button>
                            <button class="btn-icon btn-delete" onclick="deleteIncomeRecord(${item.income_id})"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (e) {
            console.error('Error loading incomes:', e);
        }
    };

    // Form submission (Add / Update)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const source = document.getElementById('income-source').value.trim();
        const amount = parseFloat(document.getElementById('income-amount').value);
        const date = document.getElementById('income-date').value;
        const description = document.getElementById('income-desc').value.trim();

        const payload = {
            user_name: user.full_name,
            source: source,
            amount: amount,
            received_date: date,
            description: description
        };

        try {
            if (editIncomeId) {
                await apiRequest(`/income/update/${editIncomeId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showNotification('Income record updated successfully');
            } else {
                await apiRequest('/income/add/', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showNotification('Income record added successfully');
            }
            
            // Reset form
            resetIncomeForm();
            loadIncomeHistory();
        } catch (e) {}
    });

    // Reset Form button
    window.resetIncomeForm = () => {
        form.reset();
        editIncomeId = null;
        formBtn.innerHTML = `<i class="fas fa-plus"></i> Add Income`;
        formTitle.textContent = 'Add Income';
        
        const cancelBtn = document.getElementById('income-cancel-btn');
        if (cancelBtn) cancelBtn.remove();
    };

    window.editIncomeRecord = (id, source, amount, date, desc) => {
        editIncomeId = id;
        formTitle.textContent = 'Update Income Record';
        formBtn.innerHTML = `<i class="fas fa-save"></i> Update Income`;

        document.getElementById('income-source').value = source;
        document.getElementById('income-amount').value = amount;
        document.getElementById('income-date').value = date;
        document.getElementById('income-desc').value = desc === 'undefined' ? '' : desc;

        // Inject cancel button if it does not exist
        if (!document.getElementById('income-cancel-btn')) {
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-secondary';
            cancelBtn.id = 'income-cancel-btn';
            cancelBtn.style.marginLeft = '10px';
            cancelBtn.innerHTML = `<i class="fas fa-times"></i> Cancel`;
            cancelBtn.addEventListener('click', resetIncomeForm);
            formBtn.parentNode.appendChild(cancelBtn);
        }
        
        // Scroll form into view
        form.scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteIncomeRecord = async (id) => {
        if (!confirm('Are you sure you want to delete this income record?')) return;
        try {
            await apiRequest(`/income/delete/${id}/`, { method: 'DELETE' });
            showNotification('Income record deleted successfully');
            loadIncomeHistory();
        } catch (e) {}
    };

    // Load initial values
    loadIncomeHistory();
}

// =====================================================================
// Expense Management Page
// =====================================================================
let editExpenseId = null;

async function initExpenses() {
    const user = getLoggedInUser();
    if (!user) return;

    const form = document.getElementById('expense-form');
    const tableBody = document.getElementById('expense-list');
    const formBtn = document.getElementById('expense-submit-btn');
    const formTitle = document.getElementById('expense-form-title');
    const categorySelect = document.getElementById('expense-category');
    const filterSelect = document.getElementById('filter-category');

    // Populate Category Dropdowns
    const loadCategoryDropdowns = async () => {
        try {
            const categories = await apiRequest('/categories/');
            const options = categories.map(c => `<option value="${c.category_name}">${c.category_name}</option>`).join('');
            
            categorySelect.innerHTML = `<option value="" disabled selected>Select Category</option>${options}`;
            filterSelect.innerHTML = `<option value="">All Categories</option>${options}`;
        } catch (e) {
            console.error('Error loading category dropdowns:', e);
        }
    };

    // Load Expense History
    const loadExpenseHistory = async (categoryFilter = '') => {
        try {
            let endpoint = `/expenses/?user_name=${encodeURIComponent(user.full_name)}`;
            if (categoryFilter) {
                endpoint += `&category=${encodeURIComponent(categoryFilter)}`;
            }
            
            const data = await apiRequest(endpoint);
            if (data.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No expenses found</td></tr>`;
                return;
            }

            tableBody.innerHTML = data.map(item => `
                <tr>
                    <td>${formatDate(item.expense_date)}</td>
                    <td>${item.category}</td>
                    <td><span class="badge badge-method">${item.payment_method}</span></td>
                    <td>${item.description || '-'}</td>
                    <td style="font-weight: 700; color: var(--color-expense);">${formatCurrency(item.amount)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon btn-edit" onclick="editExpenseRecord(${item.expense_id}, '${item.category}', ${item.amount}, '${item.expense_date}', '${item.payment_method}', '${item.description.replace(/'/g, "\\'")}')"><i class="fas fa-edit"></i></button>
                            <button class="btn-icon btn-delete" onclick="deleteExpenseRecord(${item.expense_id})"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (e) {
            console.error('Error loading expenses:', e);
        }
    };

    // Filter Trigger
    filterSelect.addEventListener('change', (e) => {
        loadExpenseHistory(e.target.value);
    });

    // Form submission (Add / Update)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const category = categorySelect.value;
        const amount = parseFloat(document.getElementById('expense-amount').value);
        const date = document.getElementById('expense-date').value;
        const paymentMethod = document.getElementById('expense-method').value;
        const description = document.getElementById('expense-desc').value.trim();

        const payload = {
            user_name: user.full_name,
            category: category,
            amount: amount,
            expense_date: date,
            payment_method: paymentMethod,
            description: description
        };

        try {
            if (editExpenseId) {
                await apiRequest(`/expenses/update/${editExpenseId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showNotification('Expense record updated successfully');
            } else {
                await apiRequest('/expenses/add/', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showNotification('Expense record added successfully');
            }

            resetExpenseForm();
            loadExpenseHistory(filterSelect.value);
        } catch (e) {}
    });

    // Reset Form Helper
    window.resetExpenseForm = () => {
        form.reset();
        editExpenseId = null;
        formBtn.innerHTML = `<i class="fas fa-plus"></i> Add Expense`;
        formTitle.textContent = 'Add Expense';

        const cancelBtn = document.getElementById('expense-cancel-btn');
        if (cancelBtn) cancelBtn.remove();
    };

    window.editExpenseRecord = (id, category, amount, date, paymentMethod, desc) => {
        editExpenseId = id;
        formTitle.textContent = 'Update Expense Record';
        formBtn.innerHTML = `<i class="fas fa-save"></i> Update Expense`;

        categorySelect.value = category;
        document.getElementById('expense-amount').value = amount;
        document.getElementById('expense-date').value = date;
        document.getElementById('expense-method').value = paymentMethod;
        document.getElementById('expense-desc').value = desc === 'undefined' ? '' : desc;

        if (!document.getElementById('expense-cancel-btn')) {
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-secondary';
            cancelBtn.id = 'expense-cancel-btn';
            cancelBtn.style.marginLeft = '10px';
            cancelBtn.innerHTML = `<i class="fas fa-times"></i> Cancel`;
            cancelBtn.addEventListener('click', resetExpenseForm);
            formBtn.parentNode.appendChild(cancelBtn);
        }

        form.scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteExpenseRecord = async (id) => {
        if (!confirm('Are you sure you want to delete this expense record?')) return;
        try {
            await apiRequest(`/expenses/delete/${id}/`, { method: 'DELETE' });
            showNotification('Expense record deleted successfully');
            loadExpenseHistory(filterSelect.value);
        } catch (e) {}
    };

    // Load initial values
    await loadCategoryDropdowns();
    await loadExpenseHistory();
}

// =====================================================================
// Category Management Page
// =====================================================================
let editCategoryId = null;

async function initCategories() {
    const form = document.getElementById('category-form');
    const tableBody = document.getElementById('category-list');
    const formBtn = document.getElementById('category-submit-btn');
    const formTitle = document.getElementById('category-form-title');

    // Load Categories
    const loadCategories = async () => {
        try {
            const data = await apiRequest('/categories/');
            if (data.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No categories defined</td></tr>`;
                return;
            }

            tableBody.innerHTML = data.map(item => `
                <tr>
                    <td style="font-weight: 600;">${item.category_name}</td>
                    <td>${item.description || '-'}</td>
                    <td style="font-weight: 700; color: var(--accent-primary);">${formatCurrency(item.monthly_limit)}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-icon btn-edit" onclick="editCategoryRecord(${item.category_id}, '${item.category_name}', ${item.monthly_limit}, '${item.description.replace(/'/g, "\\'")}')"><i class="fas fa-edit"></i></button>
                            <button class="btn-icon btn-delete" onclick="deleteCategoryRecord(${item.category_id})"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </td>
                </tr>
            `).join('');
        } catch (e) {
            console.error('Error loading categories:', e);
        }
    };

    // Form Submit (Add / Update)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('category-name').value.trim();
        const limit = parseFloat(document.getElementById('category-limit').value);
        const description = document.getElementById('category-desc').value.trim();

        const payload = {
            category_name: name,
            monthly_limit: limit,
            description: description
        };

        try {
            if (editCategoryId) {
                await apiRequest(`/categories/update/${editCategoryId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showNotification('Category updated successfully');
            } else {
                await apiRequest('/categories/add/', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showNotification('Category created successfully');
            }

            resetCategoryForm();
            loadCategories();
        } catch (e) {}
    });

    window.resetCategoryForm = () => {
        form.reset();
        editCategoryId = null;
        formBtn.innerHTML = `<i class="fas fa-plus"></i> Add Category`;
        formTitle.textContent = 'Add Category';

        const cancelBtn = document.getElementById('category-cancel-btn');
        if (cancelBtn) cancelBtn.remove();
    };

    window.editCategoryRecord = (id, name, limit, desc) => {
        editCategoryId = id;
        formTitle.textContent = 'Update Category';
        formBtn.innerHTML = `<i class="fas fa-save"></i> Update Category`;

        document.getElementById('category-name').value = name;
        document.getElementById('category-limit').value = limit;
        document.getElementById('category-desc').value = desc === 'undefined' ? '' : desc;

        if (!document.getElementById('category-cancel-btn')) {
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-secondary';
            cancelBtn.id = 'category-cancel-btn';
            cancelBtn.style.marginLeft = '10px';
            cancelBtn.innerHTML = `<i class="fas fa-times"></i> Cancel`;
            cancelBtn.addEventListener('click', resetCategoryForm);
            formBtn.parentNode.appendChild(cancelBtn);
        }

        form.scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteCategoryRecord = async (id) => {
        if (!confirm('Warning: Deleting a category will also delete its spending tracking metrics. Continue?')) return;
        try {
            await apiRequest(`/categories/delete/${id}/`, { method: 'DELETE' });
            showNotification('Category deleted successfully');
            loadCategories();
        } catch (e) {}
    };

    loadCategories();
}

// =====================================================================
// Budget Management Page
// =====================================================================
let editBudgetId = null;

async function initBudget() {
    const user = getLoggedInUser();
    if (!user) return;

    const form = document.getElementById('budget-form');
    const tableBody = document.getElementById('budget-list');
    const formBtn = document.getElementById('budget-submit-btn');
    const formTitle = document.getElementById('budget-form-title');

    // Load Budgets
    const loadBudgets = async () => {
        try {
            const data = await apiRequest(`/budgets/?user_name=${encodeURIComponent(user.full_name)}`);
            if (data.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No budget summaries found. Recorded transactions will sync here automatically.</td></tr>`;
                return;
            }

            tableBody.innerHTML = data.map(item => {
                const statusClass = item.budget_status === 'Over Budget' ? 'status-over' : 'status-under';
                const savingClass = item.savings >= 0 ? 'color-income' : 'color-expense';
                
                return `
                    <tr>
                        <td style="font-weight: 600;">${item.month}</td>
                        <td style="color: var(--color-income); font-weight: 600;">${formatCurrency(item.total_income)}</td>
                        <td style="color: var(--color-expense); font-weight: 600;">${formatCurrency(item.total_expense)}</td>
                        <td class="${savingClass}" style="font-weight: 700;">${formatCurrency(item.savings)}</td>
                        <td><span class="badge ${item.budget_status === 'Over Budget' ? 'badge-expense' : 'badge-income'}">${item.budget_status}</span></td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-icon btn-edit" onclick="editBudgetRecord(${item.budget_id}, '${item.month}', ${item.total_income}, ${item.total_expense}, '${item.budget_status}')"><i class="fas fa-edit"></i></button>
                                <button class="btn-icon btn-delete" onclick="deleteBudgetRecord(${item.budget_id})"><i class="fas fa-trash-alt"></i></button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (e) {
            console.error('Error loading budgets:', e);
        }
    };

    // Form Submit (Manual Create / Overrides)
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const month = document.getElementById('budget-month').value.trim();
        const income = parseFloat(document.getElementById('budget-income').value);
        const expense = parseFloat(document.getElementById('budget-expense').value);
        const statusVal = document.getElementById('budget-status-select').value;

        const payload = {
            user_name: user.full_name,
            month: month,
            total_income: income,
            total_expense: expense,
            savings: income - expense,
            budget_status: statusVal
        };

        try {
            if (editBudgetId) {
                await apiRequest(`/budgets/update/${editBudgetId}/`, {
                    method: 'PUT',
                    body: JSON.stringify(payload)
                });
                showNotification('Budget record updated successfully');
            } else {
                await apiRequest('/budgets/add/', {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
                showNotification('Budget record created successfully');
            }

            resetBudgetForm();
            loadBudgets();
        } catch (e) {}
    });

    window.resetBudgetForm = () => {
        form.reset();
        editBudgetId = null;
        formBtn.innerHTML = `<i class="fas fa-plus"></i> Save Budget`;
        formTitle.textContent = 'Add/Override Budget';

        const cancelBtn = document.getElementById('budget-cancel-btn');
        if (cancelBtn) cancelBtn.remove();
    };

    window.editBudgetRecord = (id, month, income, expense, statusVal) => {
        editBudgetId = id;
        formTitle.textContent = 'Update Budget Override';
        formBtn.innerHTML = `<i class="fas fa-save"></i> Update Budget`;

        document.getElementById('budget-month').value = month;
        document.getElementById('budget-income').value = income;
        document.getElementById('budget-expense').value = expense;
        document.getElementById('budget-status-select').value = statusVal;

        if (!document.getElementById('budget-cancel-btn')) {
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'btn btn-secondary';
            cancelBtn.id = 'budget-cancel-btn';
            cancelBtn.style.marginLeft = '10px';
            cancelBtn.innerHTML = `<i class="fas fa-times"></i> Cancel`;
            cancelBtn.addEventListener('click', resetBudgetForm);
            formBtn.parentNode.appendChild(cancelBtn);
        }

        form.scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteBudgetRecord = async (id) => {
        if (!confirm('Are you sure you want to delete this budget summary?')) return;
        try {
            await apiRequest(`/budgets/delete/${id}/`, { method: 'DELETE' });
            showNotification('Budget record deleted successfully');
            loadBudgets();
        } catch (e) {}
    };

    loadBudgets();
}
