
/* ==========================================
   1. SELECT HTML ELEMENTS
========================================== */

const transactionForm = document.getElementById("transactionForm");

const transactionType = document.getElementById("transactionType");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("transactionDate");
const descriptionInput = document.getElementById("description");

const transactionList = document.getElementById("transactionList");

const totalIncomeElement = document.getElementById("totalIncome");
const totalExpenseElement = document.getElementById("totalExpense");
const remainingBalanceElement = document.getElementById("remainingBalance");
const averageExpenseElement = document.getElementById("averageExpense");

const overviewFilter = document.getElementById("overviewFilter");
const transactionFilter = document.getElementById("transactionFilter");

const toggleAnalysis = document.getElementById("toggleAnalysis");
const analysisContent = document.getElementById("analysisContent");


/* ==========================================
   2. DATE AND MONEY HELPERS
========================================== */

function getLocalDate() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatMoney(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(value);
}

function formatDate(dateString) {
    const [year, month, day] = dateString.split("-");

    return new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
    ).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


/* ==========================================
   3. LOCAL STORAGE
========================================== */

let transactions = [];

try {
    const savedTransactions = JSON.parse(
        localStorage.getItem("moneyMateTransactions")
    );

    if (Array.isArray(savedTransactions)) {
        transactions = savedTransactions.filter(item =>
            item &&
            typeof item.id === "string" &&
            ["income", "expense"].includes(item.type) &&
            Number.isFinite(Number(item.amount)) &&
            Number(item.amount) > 0 &&
            typeof item.category === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date)
        );
    }
} catch (error) {
    transactions = [];
}

function saveTransactions() {
    localStorage.setItem(
        "moneyMateTransactions",
        JSON.stringify(transactions)
    );
}


/* ==========================================
   4. INITIAL SETTINGS
========================================== */

document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

dateInput.value = getLocalDate();
dateInput.max = getLocalDate();


/* ==========================================
   5. ADD TRANSACTION
========================================== */

transactionForm.addEventListener("submit", function(event) {

    event.preventDefault();

    const type = transactionType.value;
    const amount = Number(amountInput.value);
    const category = categoryInput.value;
    const date = dateInput.value;
    const description = descriptionInput.value.trim();

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid amount.");
        return;
    }

    if (!category || !date) {
        alert("Please fill in all required fields.");
        return;
    }

    if (date > getLocalDate()) {
        alert("Future dates are not allowed.");
        return;
    }

    const newTransaction = {
        id: Date.now().toString() + Math.random().toString(36).slice(2),
        type,
        amount,
        category,
        date,
        description: description || category
    };

    transactions.push(newTransaction);

    saveTransactions();

    transactionForm.reset();

    transactionType.value = "income";
    dateInput.value = getLocalDate();

    updateDashboard();

    alert("Transaction added successfully!");

});


/* ==========================================
   6. FILTER TRANSACTIONS BY PERIOD
========================================== */

function getFilteredTransactions() {

    const filter = overviewFilter.value;

    const today = new Date();
    const todayString = getLocalDate();

    return transactions.filter(transaction => {

        if (filter === "all") {
            return true;
        }

        const transactionDate = new Date(
            transaction.date + "T00:00:00"
        );

        if (filter === "month") {

            return (
                transactionDate.getMonth() === today.getMonth() &&
                transactionDate.getFullYear() === today.getFullYear()
            );

        }

        if (filter === "year") {

            return (
                transactionDate.getFullYear() === today.getFullYear()
            );

        }

        if (filter === "week") {

            const startOfWeek = new Date(today);
            const day = (today.getDay() + 6) % 7;

            startOfWeek.setDate(today.getDate() - day);
            startOfWeek.setHours(0, 0, 0, 0);

            return (
                transactionDate >= startOfWeek &&
                transaction.date <= todayString
            );

        }

        return true;

    });

}


/* ==========================================
   7. CALCULATE FINANCIAL TOTALS
========================================== */

function calculateTotals(data) {

    const income = data
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const expense = data
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.amount), 0);

    const balance = income - expense;

    return {
        income,
        expense,
        balance
    };

}


/* ==========================================
   8. UPDATE DASHBOARD
========================================== */

function updateDashboard() {

    const filteredData = getFilteredTransactions();

    const totals = calculateTotals(filteredData);

    totalIncomeElement.textContent = formatMoney(totals.income);

    totalExpenseElement.textContent = formatMoney(totals.expense);

    remainingBalanceElement.textContent = formatMoney(totals.balance);

    const expenseDays = new Set(
        filteredData
            .filter(item => item.type === "expense")
            .map(item => item.date)
    ).size;

    const average = expenseDays > 0
        ? totals.expense / expenseDays
        : 0;

    averageExpenseElement.textContent = formatMoney(average);

    displayTransactions();

    updateCharts(filteredData);

    updateMathematicalAnalysis(filteredData, totals);

}


/* ==========================================
   9. DISPLAY TRANSACTIONS
========================================== */

function displayTransactions() {

    const filter = transactionFilter.value;

    let filteredData = [...transactions];

    if (filter !== "all") {
        filteredData = filteredData.filter(
            item => item.type === filter
        );
    }

    filteredData.sort((a, b) => {
        return b.date.localeCompare(a.date) ||
            b.id.localeCompare(a.id);
    });

    transactionList.innerHTML = "";

    if (filteredData.length === 0) {

        transactionList.innerHTML = `
            <tr>
                <td colspan="6">
                    No transactions found.
                </td>
            </tr>
        `;

        return;
    }

    filteredData.forEach(item => {

        const row = document.createElement("tr");

        const isIncome = item.type === "income";

        row.innerHTML = `
            <td>${escapeHTML(item.description)}</td>

            <td>${escapeHTML(item.category)}</td>

            <td>${formatDate(item.date)}</td>

            <td>
                <span class="type-badge ${
                    isIncome ? "income-badge" : "expense-badge"
                }">
                    ${isIncome ? "Income" : "Expense"}
                </span>
            </td>

            <td class="${isIncome ? "income-text" : "expense-text"}">
                ${isIncome ? "+" : "-"}${formatMoney(item.amount)}
            </td>

            <td>
                <button
                    class="edit-button"
                    data-action="edit"
                    data-id="${escapeHTML(item.id)}"
                >
                    Edit
                </button>

                <button
                    class="delete-button"
                    data-action="delete"
                    data-id="${escapeHTML(item.id)}"
                >
                    Delete
                </button>
            </td>
        `;

        transactionList.appendChild(row);

    });

}


/* ==========================================
   10. EDIT AND DELETE TRANSACTIONS
========================================== */

transactionList.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = button.dataset.id;

    const item = transactions.find(
        transaction => transaction.id === id
    );

    if (!item) return;

    if (button.dataset.action === "delete") {

        const confirmDelete = confirm(
            "Are you sure you want to delete this transaction?"
        );

        if (!confirmDelete) return;

        transactions = transactions.filter(
            transaction => transaction.id !== id
        );

        saveTransactions();

        updateDashboard();

    }


    if (button.dataset.action === "edit") {

        const newAmount = prompt(
            "Enter the updated amount:",
            item.amount
        );

        if (newAmount === null) return;

        const parsedAmount = Number(newAmount);

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            alert("Please enter a valid amount.");
            return;
        }

        const newDescription = prompt(
            "Enter the updated description:",
            item.description
        );

        if (newDescription === null) return;

        item.amount = parsedAmount;

        item.description = newDescription.trim() || item.category;

        saveTransactions();

        updateDashboard();

        alert("Transaction updated successfully!");

    }

});


/* ==========================================
   11. CHART.JS SETUP
========================================== */

let incomeExpenseChart;
let monthlyExpenseChart;
let categoryChart;
let dailyExpenseChart;


function updateCharts(data) {

    updateIncomeExpenseChart(data);

    updateMonthlyExpenseChart(data);

    updateCategoryChart(data);

    updateDailyExpenseChart(data);

}


/* ==========================================
   12. INCOME VS EXPENSE GRAPH
========================================== */

function updateIncomeExpenseChart(data) {

    const totals = calculateTotals(data);

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
    }

    incomeExpenseChart = new Chart(
        document.getElementById("incomeExpenseChart"),
        {
            type: "bar",

            data: {
                labels: ["Income", "Expenses"],

                datasets: [{
                    label: "Amount (₹)",
                    data: [totals.income, totals.expense],
                    backgroundColor: ["#35b779", "#f07868"],
                    borderRadius: 8,
                    maxBarThickness: 65
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                formatMoney(context.raw)
                        }
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value =>
                                "₹" + value.toLocaleString("en-IN")
                        }
                    }
                }
            }
        }
    );

}


/* ==========================================
   13. MONTHLY EXPENSE GRAPH
========================================== */

function updateMonthlyExpenseChart(data) {

    const labels = [];
    const values = [];

    const today = new Date();

    for (let i = 5; i >= 0; i--) {

        const date = new Date(
            today.getFullYear(),
            today.getMonth() - i,
            1
        );

        const month = date.getMonth();
        const year = date.getFullYear();

        const monthName = date.toLocaleDateString("en-IN", {
            month: "short"
        });

        labels.push(monthName);

        const monthlyTotal = data
            .filter(item => {
                const transactionDate = new Date(
                    item.date + "T00:00:00"
                );

                return (
                    item.type === "expense" &&
                    transactionDate.getMonth() === month &&
                    transactionDate.getFullYear() === year
                );
            })
            .reduce((sum, item) => sum + Number(item.amount), 0);

        values.push(monthlyTotal);

    }

    if (monthlyExpenseChart) {
        monthlyExpenseChart.destroy();
    }

    monthlyExpenseChart = new Chart(
        document.getElementById("monthlyExpenseChart"),
        {
            type: "line",

            data: {
                labels,

                datasets: [{
                    label: "Monthly Expenses",
                    data: values,
                    borderColor: "#6688ed",
                    backgroundColor: "rgba(102,136,237,0.15)",
                    fill: true,
                    tension: 0.35,
                    pointRadius: 4
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                formatMoney(context.raw)
                        }
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value =>
                                "₹" + value.toLocaleString("en-IN")
                        }
                    }
                }
            }
        }
    );

}


/* ==========================================
   14. CATEGORY-WISE EXPENSE GRAPH
========================================== */

function updateCategoryChart(data) {

    const categoryTotals = {};

    data
        .filter(item => item.type === "expense")
        .forEach(item => {

            categoryTotals[item.category] =
                (categoryTotals[item.category] || 0) +
                Number(item.amount);

        });

    const labels = Object.keys(categoryTotals);

    const values = Object.values(categoryTotals);

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(
        document.getElementById("categoryChart"),
        {
            type: "doughnut",

            data: {
                labels: labels.length ? labels : ["No expenses"],

                datasets: [{
                    data: values.length ? values : [1],

                    backgroundColor: [
                        "#648cf0",
                        "#42b987",
                        "#f2b75c",
                        "#ed8171",
                        "#9b83e8",
                        "#55b8d1",
                        "#e47db2",
                        "#91a2b8",
                        "#b5bdca"
                    ],

                    borderWidth: 2,
                    borderColor: "#ffffff"
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            usePointStyle: true,
                            padding: 16
                        }
                    },

                    tooltip: {
                        callbacks: {
                            label: context => {

                                if (values.length === 0) {
                                    return "No expenses recorded";
                                }

                                return `${context.label}: ${formatMoney(context.raw)}`;
                            }
                        }
                    }
                }
            }
        }
    );

}


/* ==========================================
   15. DAILY SPENDING GRAPH
========================================== */

function updateDailyExpenseChart(data) {

    const labels = [];
    const values = [];

    const today = new Date();

    for (let i = 6; i >= 0; i--) {

        const date = new Date(today);

        date.setDate(today.getDate() - i);

        const dateString = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        labels.push(
            date.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric"
            })
        );

        const dailyTotal = data
            .filter(item =>
                item.type === "expense" &&
                item.date === dateString
            )
            .reduce((sum, item) => sum + Number(item.amount), 0);

        values.push(dailyTotal);

    }

    if (dailyExpenseChart) {
        dailyExpenseChart.destroy();
    }

    dailyExpenseChart = new Chart(
        document.getElementById("dailyExpenseChart"),
        {
            type: "bar",

            data: {
                labels,

                datasets: [{
                    label: "Daily Expenses",
                    data: values,
                    backgroundColor: "#e7a65d",
                    borderRadius: 7,
                    maxBarThickness: 35
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        callbacks: {
                            label: context =>
                                formatMoney(context.raw)
                        }
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: value =>
                                "₹" + value.toLocaleString("en-IN")
                        }
                    }
                }
            }
        }
    );

}


/* ==========================================
   16. MATHEMATICAL ANALYSIS
========================================== */

function updateMathematicalAnalysis(data, totals) {

    const expenseItems = data.filter(
        item => item.type === "expense"
    );

    const incomeItems = data.filter(
        item => item.type === "income"
    );


    // TOTAL INCOME

    const incomeValues = incomeItems.map(
        item => Number(item.amount)
    );

    const incomeCalculation =
        incomeValues.length > 0
            ? incomeValues.map(value => formatMoney(value)).join(" + ")
            : "No income recorded";

    document.getElementById("incomeCalculation").innerHTML = `
        <strong>Formula:</strong><br>
        Add all income transactions.<br>
        ${incomeCalculation}
        <span class="calculation-result">
            Total Income = ${formatMoney(totals.income)}
        </span>
    `;


    // TOTAL EXPENSES

    const expenseValues = expenseItems.map(
        item => Number(item.amount)
    );

    const expenseCalculation =
        expenseValues.length > 0
            ? expenseValues.map(value => formatMoney(value)).join(" + ")
            : "No expenses recorded";

    document.getElementById("expenseCalculation").innerHTML = `
        <strong>Formula:</strong><br>
        Add all expense transactions.<br>
        ${expenseCalculation}
        <span class="calculation-result">
            Total Expenses = ${formatMoney(totals.expense)}
        </span>
    `;


    // REMAINING BALANCE

    document.getElementById("balanceCalculation").innerHTML = `
        <strong>Formula:</strong><br>
        Balance = Income - Expenses<br>
        = ${formatMoney(totals.income)} - ${formatMoney(totals.expense)}
        <span class="calculation-result">
            Balance = ${formatMoney(totals.balance)}
        </span>
    `;


    // AVERAGE DAILY EXPENSE

    const expenseDates = new Set(
        expenseItems.map(item => item.date)
    );

    const numberOfDays = expenseDates.size;

    const average = numberOfDays > 0
        ? totals.expense / numberOfDays
        : 0;

    document.getElementById("averageCalculation").innerHTML = `
        <strong>Formula:</strong><br>
        Total expenses ÷ Days with expenses<br>
        = ${formatMoney(totals.expense)} ÷ ${numberOfDays}
        <span class="calculation-result">
            Average = ${formatMoney(average)}
        </span>
    `;


    // EXPENSE PERCENTAGE

    const percentage = totals.income > 0
        ? (totals.expense / totals.income) * 100
        : 0;

    document.getElementById("percentageCalculation").innerHTML = `
        <strong>Formula:</strong><br>
        (Expenses ÷ Income) × 100<br>
        = (${formatMoney(totals.expense)} ÷ ${formatMoney(totals.income)}) × 100
        <span class="calculation-result">
            ${totals.income > 0
                ? percentage.toFixed(2) + "%"
                : "Not available: no income recorded"}
        </span>
    `;


    // HIGHEST SPENDING CATEGORY

    const categoryTotals = {};

    expenseItems.forEach(item => {

        categoryTotals[item.category] =
            (categoryTotals[item.category] || 0) +
            Number(item.amount);

    });

    const categoryEntries = Object.entries(categoryTotals);

    categoryEntries.sort((a, b) => b[1] - a[1]);

    let categoryResult = "No expenses recorded.";

    if (categoryEntries.length > 0) {

        const highest = categoryEntries[0];

        categoryResult = `
            ${categoryEntries.map(([name, value]) =>
                `${escapeHTML(name)} = ${formatMoney(value)}`
            ).join("<br>")}

            <span class="calculation-result">
                Highest Category = ${escapeHTML(highest[0])}
                (${formatMoney(highest[1])})
            </span>
        `;

    }

    document.getElementById("categoryCalculation").innerHTML =
        categoryResult;


    // FINANCIAL CONCLUSION

    let conclusion = "";

    if (totals.income === 0 && totals.expense === 0) {

        conclusion = "Start by adding your income and expenses. Your financial analysis will appear here.";

    } else if (totals.income === 0) {

        conclusion = `You have recorded ${formatMoney(totals.expense)} in expenses, but no income. Add your income to understand your remaining financial position.`;

    } else if (totals.balance >= 0) {

        conclusion = `You received ${formatMoney(totals.income)} and spent ${formatMoney(totals.expense)}. You have ${formatMoney(totals.balance)} remaining.`;

    } else {

        conclusion = `Your expenses exceed your recorded income by ${formatMoney(Math.abs(totals.balance))}. Review your spending carefully.`;

    }

    document.getElementById("financialConclusion").textContent =
        conclusion;

}


/* ==========================================
   17. SHOW / HIDE MATHEMATICAL ANALYSIS
========================================== */

toggleAnalysis.addEventListener("click", function() {

    const isHidden = analysisContent.hidden;

    analysisContent.hidden = !isHidden;

    toggleAnalysis.setAttribute(
        "aria-expanded",
        String(isHidden)
    );

    toggleAnalysis.querySelector(".arrow").textContent =
        isHidden ? "⌃" : "⌄";

    if (isHidden) {
        analysisContent.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

});


/* ==========================================
   18. FILTER EVENTS
========================================== */

overviewFilter.addEventListener("change", function() {
    updateDashboard();
});

transactionFilter.addEventListener("change", function() {
    displayTransactions();
});


/* ==========================================
   19. START THE APPLICATION
========================================== */

updateDashboard();
