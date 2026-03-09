document.addEventListener('DOMContentLoaded', () => {
    // Current application state
    let state = {
        salary: 20000,
        categories: [
            { id: 'saving', name: 'Saving', percent: 20, color: '#10b981' },
            { id: 'investing', name: 'Investing', percent: 30, color: '#8b5cf6' },
            { id: 'food', name: 'Food', percent: 25, color: '#f59e0b' },
            { id: 'housing', name: 'Housing', percent: 25, color: '#3b82f6' }
        ]
    };

    // DOM Elements
    const salaryInput = document.getElementById('salary');
    const categoryContainer = document.getElementById('category-inputs');
    const newCatNameInput = document.getElementById('new-category-name');
    const addCatBtn = document.getElementById('add-category-btn');
    const totalDisplay = document.getElementById('total-percent-display');
    const validationWarning = document.getElementById('validation-warning');
    const summaryContainer = document.getElementById('amount-summary');
    const ctx = document.getElementById('budgetChart').getContext('2d');

    // Chart.js Configuration
    let budgetChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: state.categories.map(c => c.name),
            datasets: [{
                data: state.categories.map(c => c.percent),
                backgroundColor: state.categories.map(c => c.color),
                borderWidth: 0,
                hoverOffset: 15
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#94a3b8', padding: 20, font: { family: 'Outfit', size: 14 } }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const amount = (state.salary * value) / 100;
                            return `${label}: RS ${amount.toLocaleString()} (${value}%)`;
                        }
                    }
                }
            },
            cutout: '70%',
            aspectRatio: window.innerWidth < 600 ? 1 : 2
        }
    });

    /**
     * Re-renders the category list in the UI based on state
     */
    function renderCategories() {
        categoryContainer.innerHTML = '';
        state.categories.forEach((cat, index) => {
            const item = document.createElement('div');
            item.className = 'category-item';
            item.innerHTML = `
                <div class="category-label">
                    <div class="category-label-left">
                        <span>${cat.name}</span>
                        <button class="btn-remove" data-index="${index}">Remove</button>
                    </div>
                    <span class="percentage-badge" style="color: ${cat.color}">${cat.percent}%</span>
                </div>
                <input type="range" min="0" max="100" value="${cat.percent}" data-index="${index}" 
                       style="background: linear-gradient(to right, ${cat.color} ${cat.percent}%, rgba(255,255,255,0.1) ${cat.percent}%)">
            `;

            // Event listener for removal
            item.querySelector('.btn-remove').addEventListener('click', () => removeCategory(index));
            
            // Event listener for slider
            item.querySelector('input[type="range"]').addEventListener('input', (e) => {
                let newPercent = parseInt(e.target.value);
                
                // Calculate total of other categories
                const othersTotal = state.categories.reduce((acc, c, i) => i === index ? acc : acc + c.percent, 0);
                
                // Cap the new percent if it exceeds remaining budget
                if (newPercent + othersTotal > 100) {
                    newPercent = 100 - othersTotal;
                    e.target.value = newPercent; // Force slider back
                }
                
                state.categories[index].percent = newPercent;
                updateApp();
            });

            categoryContainer.appendChild(item);
        });
    }

    /**
     * Adds a new category to the state
     */
    function addCategory() {
        const name = newCatNameInput.value.trim();
        if (!name) return;

        const colors = ['#10b981', '#8b5cf6', '#f59e0b', '#3b82f6', '#ef4444', '#ec4899', '#06b6d4', '#84cc16'];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        state.categories.push({
            id: 'cat-' + Date.now(),
            name: name,
            percent: 0,
            color: randomColor
        });

        newCatNameInput.value = '';
        renderCategories();
        updateApp();
    }

    /**
     * Removes a category from state
     */
    function removeCategory(index) {
        state.categories.splice(index, 1);
        renderCategories();
        updateApp();
    }

    /**
     * Main update function to sync UI, Chart, and Validation
     */
    function updateApp() {
        state.salary = parseFloat(salaryInput.value) || 0;
        const totalPercent = state.categories.reduce((acc, cat) => acc + cat.percent, 0);

        // Update Total Display
        totalDisplay.querySelector('span').textContent = `${totalPercent}%`;
        if (totalPercent >= 100) {
            totalDisplay.classList.add('max-reached');
            validationWarning.textContent = "Budget at 100% capacity.";
            validationWarning.classList.remove('hidden');
        } else {
            totalDisplay.classList.remove('max-reached');
            validationWarning.classList.add('hidden');
        }

        // Update Chart
        budgetChart.data.labels = state.categories.map(c => c.name);
        budgetChart.data.datasets[0].data = state.categories.map(c => c.percent);
        budgetChart.data.datasets[0].backgroundColor = state.categories.map(c => c.color);
        budgetChart.update();

        // Update Summary Cards
        renderSummary();

        // Sync slider gradients safely
        const ranges = categoryContainer.querySelectorAll('input[type="range"]');
        ranges.forEach((range, idx) => {
            const cat = state.categories[idx];
            if (cat) {
                range.style.background = `linear-gradient(to right, ${cat.color} ${cat.percent}%, rgba(255,255,255,0.1) ${cat.percent}%)`;
                const badge = range.parentElement.querySelector('.percentage-badge');
                if (badge) badge.textContent = `${cat.percent}%`;
            }
        });
    }

    /**
     * Renders the summary cards with RS currency
     */
    function renderSummary() {
        summaryContainer.innerHTML = '';
        state.categories.forEach(cat => {
            const amount = (state.salary * cat.percent) / 100;
            const card = document.createElement('div');
            card.className = 'summary-card';
            card.innerHTML = `
                <span class="label">${cat.name}</span>
                <span class="value" style="color: ${cat.color}">RS ${amount.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}</span>
            `;
            summaryContainer.appendChild(card);
        });
    }

    // Event Listeners
    salaryInput.addEventListener('input', updateApp);
    addCatBtn.addEventListener('click', addCategory);
    newCatNameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addCategory();
    });

    // Initial Render
    renderCategories();
    updateApp();
});
