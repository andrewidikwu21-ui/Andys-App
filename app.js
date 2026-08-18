// Todo App Dashboard JavaScript Logic

const STORAGE_KEY = 'todo_dashboard_tasks_v1';

// Initial sample tasks to provide context on first run
const DEFAULT_TASKS = [
  {
    id: 'task-1',
    title: 'Prepare quarterly financial report',
    description: 'Summarize Q3 revenue, operating expenses, and project projections for executive board meeting.',
    category: 'Finance',
    priority: 'High',
    dueDate: getFormattedDateOffset(2),
    completed: false,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'task-2',
    title: 'Weekly team sprint review',
    description: 'Discuss pending backlog items, blocker resolutions, and upcoming milestones.',
    category: 'Work',
    priority: 'Medium',
    dueDate: getFormattedDateOffset(1),
    completed: true,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString()
  },
  {
    id: 'task-3',
    title: 'Buy fresh groceries & household items',
    description: 'Milk, eggs, organic vegetables, coffee beans, and paper towels.',
    category: 'Shopping',
    priority: 'Low',
    dueDate: getFormattedDateOffset(0),
    completed: false,
    createdAt: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: 'task-4',
    title: 'Schedule annual health checkup',
    description: 'Call Dr. Smith office to confirm appointment time and blood test work.',
    category: 'Health',
    priority: 'High',
    dueDate: getFormattedDateOffset(5),
    completed: false,
    createdAt: new Date().toISOString()
  }
];

// Helper to get date string YYYY-MM-DD relative to today
function getFormattedDateOffset(daysOffset) {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return d.toISOString().split('T')[0];
}

// App State
let tasks = [];
let currentStatusFilter = 'all';
let currentCategoryFilter = 'all';
let currentPriorityFilter = 'all';
let currentSearchQuery = '';
let currentSortBy = 'dueDate';
let editingTaskId = null;

// DOM Elements
const currentDateDisplay = document.getElementById('current-date-display');
const openModalBtn = document.getElementById('open-task-modal-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const cancelModalBtn = document.getElementById('cancel-modal-btn');
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const modalTitle = document.getElementById('modal-title');

// Form Input Elements
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title-input');
const taskDescInput = document.getElementById('task-desc-input');
const taskCategoryInput = document.getElementById('task-category-input');
const taskPriorityInput = document.getElementById('task-priority-input');
const taskDueDateInput = document.getElementById('task-duedate-input');

// Stats Elements
const statTotal = document.getElementById('stat-total');
const statPending = document.getElementById('stat-pending');
const statCompleted = document.getElementById('stat-completed');
const statUrgent = document.getElementById('stat-urgent');
const progressPercentage = document.getElementById('progress-percentage');
const progressFill = document.getElementById('progress-fill');

// Controls & Filtering Elements
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const tabButtons = document.querySelectorAll('.tab-btn');
const categoryFilter = document.getElementById('category-filter');
const priorityFilter = document.getElementById('priority-filter');
const sortBySelect = document.getElementById('sort-by');
const resetFiltersBtn = document.getElementById('reset-filters-btn');

// Task Container & Empty State
const tasksContainer = document.getElementById('tasks-container');
const emptyState = document.getElementById('empty-state');
const emptyCreateBtn = document.getElementById('empty-create-btn');

// Initialize Application
function initApp() {
  displayCurrentDate();
  loadTasks();
  setupEventListeners();
  renderDashboard();
}

// Format and Display Today's Date
function displayCurrentDate() {
  const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
  currentDateDisplay.textContent = new Date().toLocaleDateString('en-US', options);
}

// LocalStorage Management
function loadTasks() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      tasks = JSON.parse(saved);
    } catch (err) {
      console.error('Failed to parse saved tasks from WebStorage:', err);
      tasks = [...DEFAULT_TASKS];
      saveTasks();
    }
  } else {
    tasks = [...DEFAULT_TASKS];
    saveTasks();
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// Setup Event Handlers
function setupEventListeners() {
  // Modal triggers
  openModalBtn.addEventListener('click', () => openModal());
  emptyCreateBtn.addEventListener('click', () => openModal());
  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  
  // Close modal when clicking on overlay background
  taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) closeModal();
  });

  // Form submit
  taskForm.addEventListener('submit', handleTaskFormSubmit);

  // Search input
  searchInput.addEventListener('input', (e) => {
    currentSearchQuery = e.target.value.trim().toLowerCase();
    renderDashboard();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    currentSearchQuery = '';
    renderDashboard();
  });

  // Status Filter Tabs
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      tabButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');
      currentStatusFilter = button.dataset.status;
      renderDashboard();
    });
  });

  // Dropdown Filters
  categoryFilter.addEventListener('change', (e) => {
    currentCategoryFilter = e.target.value;
    renderDashboard();
  });

  priorityFilter.addEventListener('change', (e) => {
    currentPriorityFilter = e.target.value;
    renderDashboard();
  });

  sortBySelect.addEventListener('change', (e) => {
    currentSortBy = e.target.value;
    renderDashboard();
  });

  // Reset Filters
  resetFiltersBtn.addEventListener('click', () => {
    currentStatusFilter = 'all';
    currentCategoryFilter = 'all';
    currentPriorityFilter = 'all';
    currentSearchQuery = '';
    currentSortBy = 'dueDate';

    searchInput.value = '';
    categoryFilter.value = 'all';
    priorityFilter.value = 'all';
    sortBySelect.value = 'dueDate';

    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.status === 'all');
    });

    renderDashboard();
  });
}

// Open Modal for Create or Edit
function openModal(taskId = null) {
  taskForm.reset();
  
  if (taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    editingTaskId = taskId;
    modalTitle.textContent = 'Edit Task';
    taskIdInput.value = task.id;
    taskTitleInput.value = task.title;
    taskDescInput.value = task.description || '';
    taskCategoryInput.value = task.category;
    taskPriorityInput.value = task.priority;
    taskDueDateInput.value = task.dueDate || '';
  } else {
    editingTaskId = null;
    modalTitle.textContent = 'Create New Task';
    taskIdInput.value = '';
    taskDueDateInput.value = getFormattedDateOffset(1);
  }

  taskModal.classList.remove('hidden');
  taskTitleInput.focus();
}

function closeModal() {
  taskModal.classList.add('hidden');
  editingTaskId = null;
  taskForm.reset();
}

// Handle Form Submission (Add or Update)
function handleTaskFormSubmit(event) {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  if (!title) return;

  const description = taskDescInput.value.trim();
  const category = taskCategoryInput.value;
  const priority = taskPriorityInput.value;
  const dueDate = taskDueDateInput.value;

  if (editingTaskId) {
    // Update existing task
    tasks = tasks.map(t => {
      if (t.id === editingTaskId) {
        return {
          ...t,
          title,
          description,
          category,
          priority,
          dueDate
        };
      }
      return t;
    });
  } else {
    // Create new task
    const newTask = {
      id: 'task-' + Date.now(),
      title,
      description,
      category,
      priority,
      dueDate,
      completed: false,
      createdAt: new Date().toISOString()
    };
    tasks.unshift(newTask);
  }

  saveTasks();
  renderDashboard();
  closeModal();
}

// Toggle Task Completion State
function toggleTaskCompletion(id) {
  tasks = tasks.map(t => {
    if (t.id === id) {
      return { ...t, completed: !t.completed };
    }
    return t;
  });
  saveTasks();
  renderDashboard();
}

// Delete Task
function deleteTask(id) {
  if (confirm('Are you sure you want to delete this task?')) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
    renderDashboard();
  }
}

// Main Render Function
function renderDashboard() {
  updateStats();
  renderTaskList();
}

// Update Stats & Progress Bar
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const urgent = tasks.filter(t => !t.completed && t.priority === 'High').length;

  statTotal.textContent = total;
  statPending.textContent = pending;
  statCompleted.textContent = completed;
  statUrgent.textContent = urgent;

  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  progressPercentage.textContent = `${percentage}%`;
  progressFill.style.width = `${percentage}%`;
}

// Filter and Sort Tasks Array
function getFilteredAndSortedTasks() {
  return tasks.filter(task => {
    // Status filter
    if (currentStatusFilter === 'pending' && task.completed) return false;
    if (currentStatusFilter === 'completed' && !task.completed) return false;

    // Category filter
    if (currentCategoryFilter !== 'all' && task.category !== currentCategoryFilter) return false;

    // Priority filter
    if (currentPriorityFilter !== 'all' && task.priority !== currentPriorityFilter) return false;

    // Search query filter
    if (currentSearchQuery) {
      const titleMatch = task.title.toLowerCase().includes(currentSearchQuery);
      const descMatch = (task.description || '').toLowerCase().includes(currentSearchQuery);
      if (!titleMatch && !descMatch) return false;
    }

    return true;
  }).sort((a, b) => {
    if (currentSortBy === 'priority') {
      const priorityWeights = { High: 3, Medium: 2, Low: 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    } else if (currentSortBy === 'createdAt') {
      return new Date(b.createdAt) - new Date(a.createdAt);
    } else {
      // Due Date (Earliest first, non-dated at the end)
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate) - new Date(b.dueDate);
    }
  });
}

// Render Task List DOM
function renderTaskList() {
  const filteredTasks = getFilteredAndSortedTasks();
  tasksContainer.innerHTML = '';

  if (filteredTasks.length === 0) {
    emptyState.classList.remove('hidden');
    tasksContainer.classList.add('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  tasksContainer.classList.remove('hidden');

  const todayStr = getFormattedDateOffset(0);

  filteredTasks.forEach(task => {
    const card = document.createElement('div');
    card.className = `task-card ${task.completed ? 'completed' : ''}`;
    
    // Check if overdue
    let isOverdue = false;
    let dueDateFormatted = 'No due date';
    if (task.dueDate) {
      isOverdue = !task.completed && task.dueDate < todayStr;
      const [year, month, day] = task.dueDate.split('-');
      dueDateFormatted = `${month}/${day}/${year}`;
    }

    const priorityBadgeClass = `badge-priority-${task.priority.toLowerCase()}`;

    card.innerHTML = `
      <div class="task-card-header">
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} aria-label="Mark completed">
        <div class="task-title-area">
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ''}
        </div>
      </div>

      <div class="task-meta">
        <span class="badge badge-category">${escapeHtml(task.category)}</span>
        <span class="badge ${priorityBadgeClass}">${task.priority} Priority</span>
        ${task.dueDate ? `
          <span class="due-date ${isOverdue ? 'overdue' : ''}">
            &#128197; ${dueDateFormatted} ${isOverdue ? '(Overdue)' : ''}
          </span>
        ` : ''}
      </div>

      <div class="task-footer">
        <span class="created-at">Added ${formatRelativeDate(task.createdAt)}</span>
        <div class="task-actions">
          <button class="action-btn edit-btn">Edit</button>
          <button class="action-btn action-btn-danger delete-btn">Delete</button>
        </div>
      </div>
    `;

    // Event listeners on dynamic task card elements
    const checkbox = card.querySelector('.task-checkbox');
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));

    const editBtn = card.querySelector('.edit-btn');
    editBtn.addEventListener('click', () => openModal(task.id));

    const deleteBtn = card.querySelector('.delete-btn');
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    tasksContainer.appendChild(card);
  });
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(str) {
  return str.replace(/[&<>"']/g, function(m) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }[m];
  });
}

// Utility: Relative Date String
function formatRelativeDate(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  return `${diffDays} days ago`;
}

// Start app on DOM content loaded
document.addEventListener('DOMContentLoaded', initApp);
