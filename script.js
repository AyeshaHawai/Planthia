document.addEventListener("DOMContentLoaded", () => {
    const taskList = document.getElementById("taskList");
    const taskModal = document.getElementById("taskModal");
    const taskForm = document.getElementById("taskForm");

    const addTaskBtn = document.getElementById("addTaskBtn");
    const emptyAddBtn = document.getElementById("emptyAddBtn");
    const closeModal = document.getElementById("closeModal");
    const cancelModal = document.getElementById("cancelModal");

    const taskTitle = document.getElementById("taskTitle");
    const taskDescription = document.getElementById("taskDescription");
    const taskCategory = document.getElementById("taskCategory");
    const taskPriority = document.getElementById("taskPriority");
    const taskDate = document.getElementById("taskDate");
    const editTaskId = document.getElementById("editTaskId");

    const searchToggle = document.getElementById("searchToggle");
    const searchContainer = document.getElementById("searchContainer");
    const searchInput = document.getElementById("searchInput");

    const sortTasks = document.getElementById("sortTasks");

    let tasks = JSON.parse(localStorage.getItem("planthiaTasks")) || [];
    let activeFilter = "all";
    let activeCategory = "All";

    // Save tasks
    function saveTasks() {
        localStorage.setItem("planthiaTasks", JSON.stringify(tasks));
    }

    // Open modal
    function openModal(task = null) {
        taskForm.reset();

        if (task) {
            document.getElementById("editTaskId").value = task.id;
            taskTitle.value = task.title;
            taskDescription.value = task.description;
            taskCategory.value = task.category;
            taskPriority.value = task.priority;
            taskDate.value = task.date || "";
            document.getElementById("taskSubtasks").value = (task.subtasks || []).map(s => s.text).join("\n");
            document.getElementById("taskRepeat").value = task.repeat || "";
        } else {
            editTaskId.value = "";
        }

        taskModal.classList.add("active");
        taskTitle.focus();
    }

    // Close modal
    function hideModal() {
        taskModal.classList.remove("active");
        taskForm.reset();
        editTaskId.value = "";
    }

    addTaskBtn?.addEventListener("click", () => openModal());
    emptyAddBtn?.addEventListener("click", () => openModal());
    closeModal?.addEventListener("click", hideModal);
    cancelModal?.addEventListener("click", hideModal);

    // Close modal by clicking outside
    taskModal?.addEventListener("click", (event) => {
        if (event.target === taskModal) {
            hideModal();
        }
    });

    // Add or update task
    taskForm?.addEventListener("submit", (event) => {
        event.preventDefault();

        const title = taskTitle.value.trim();

        if (!title) {
            taskTitle.focus();
            return;
        }

        const taskData = {
            title,
            description: taskDescription.value.trim(),
            category: taskCategory.value,
            priority: taskPriority.value,
            date: taskDate.value,
            repeat: document.getElementById("taskRepeat").value,
        };

        const old = tasks.find(t => t.id === editTaskId.value)?.subtasks || [];
        taskData.subtasks = document.getElementById("taskSubtasks").value
            .split("\n").map(t => t.trim()).filter(Boolean)
            .map(text => ({ text, done: old.some(s => s.text === text && s.done) }));

        const existingId = editTaskId.value;

        if (existingId) {
            tasks = tasks.map(task =>
                task.id === existingId
                    ? { ...task, ...taskData }
                    : task
            );
        } else {
            tasks.push({
                id: window.crypto?.randomUUID
                    ? crypto.randomUUID()
                    : String(Date.now()),
                ...taskData,
                completed: false,
                createdAt: Date.now()
            });
        }

        saveTasks();
        renderTasks();
        renderCalendar();
        renderNotifications();
        hideModal();

    });

    // Create task element safely
    function createTaskCard(task) {
        const card = document.createElement("article");
        card.className = `task-card ${task.completed ? "completed" : ""}`;

        const top = document.createElement("div");
        top.className = "task-card-top";

        const check = document.createElement("button");
        check.className = "task-check";
        check.type = "button";
        check.dataset.action = "complete";
        check.dataset.id = task.id;
        check.setAttribute(
            "aria-label",
            task.completed ? "Mark as pending" : "Mark as completed"
        );
        check.textContent = task.completed ? "✓" : "";

        const titleArea = document.createElement("div");
        titleArea.className = "task-content";

        const title = document.createElement("h3");
        title.className = "task-title";
        title.textContent = task.title;

        const description = document.createElement("p");
        description.className = "task-description";
        description.textContent = task.description || "No description added";

        titleArea.append(title, description);
        top.append(check, titleArea);

        const meta = document.createElement("div");
        meta.className = "task-meta";

        const category = document.createElement("span");
        category.className = `task-category ${task.category.toLowerCase()}`;
        category.textContent = task.category;

        const priority = document.createElement("span");
        priority.className = `task-priority ${task.priority.toLowerCase()}`;
        priority.textContent = `${task.priority} priority`;

        meta.append(category, priority);

        if (task.date) {
            const date = document.createElement("span");
            date.className = "task-date";

            const dateValue = new Date(task.date + "T00:00:00");
            date.textContent = dateValue.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric"
            });

            meta.append(date);
        }

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.dataset.action = "edit";
        editButton.dataset.id = task.id;

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.dataset.action = "delete";
        deleteButton.dataset.id = task.id;

        actions.append(editButton, deleteButton);
        card.append(top);
        (task.subtasks || []).forEach((s, i) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "subtask" + (s.done ? " done" : "");
            b.textContent = (s.done ? "☑ " : "☐ ") + s.text;
            Object.assign(b.dataset, { action: "sub", id: task.id, i });
            card.append(b);
        });
        if (task.repeat) {
            const r = document.createElement("span");
            r.textContent = task.repeat === "1" ? "↻ Daily" : "↻ Weekly";
            meta.append(r);
        }
        card.append(meta, actions);

        return card;
    }

    // Render tasks
    function renderTasks() {
        if (!taskList) return;

        taskList.innerHTML = "";
        const searchText = searchInput?.value.toLowerCase().trim() || "";
        let filteredTasks = [...tasks];

        if (activeFilter === "pending") {
            filteredTasks = filteredTasks.filter(task => !task.completed);
        } else if (activeFilter === "completed") {
            filteredTasks = filteredTasks.filter(task => task.completed);
        }

        if (activeCategory !== "All") {
            filteredTasks = filteredTasks.filter(task => task.category === activeCategory);
        }

        if (searchText) {
            filteredTasks = filteredTasks.filter(task =>
                (task.title || "").toLowerCase().includes(searchText) ||
                (task.description || "").toLowerCase().includes(searchText)
            );
        }

        const sortValue = sortTasks?.value || "default";
        if (sortValue === "priority") {
            const priorityOrder = { High: 1, Medium: 2, Low: 3 };
            filteredTasks.sort((a, b) =>
                (priorityOrder[a.priority] || 4) - (priorityOrder[b.priority] || 4)
            );
        } else if (sortValue === "date") {
            filteredTasks.sort((a, b) =>
                (a.date || "9999-12-31").localeCompare(b.date || "9999-12-31")
            );
        } else {
            filteredTasks.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        }

        if (filteredTasks.length) {
            filteredTasks.forEach(task => taskList.appendChild(createTaskCard(task)));
        } else {
            const empty = document.createElement("div");
            empty.className = "empty-state";
            const icon = document.createElement("div");
            icon.className = "empty-icon";
            icon.textContent = "✦";
            const heading = document.createElement("h3");
            heading.textContent = tasks.length ? "No matching tasks." : "Your space is ready.";
            const message = document.createElement("p");
            message.textContent = tasks.length
                ? "Try changing your filters or search."
                : "Add your first task and start organising your day.";
            empty.append(icon, heading, message);

            if (!tasks.length) {
                const button = document.createElement("button");
                button.className = "empty-add-btn";
                button.type = "button";
                button.textContent = "Create your first task";
                button.addEventListener("click", () => openModal());
                empty.appendChild(button);
            }
            taskList.appendChild(empty);
        }

        const sidebarTaskCount = document.getElementById("sidebarTaskCount");
        if (sidebarTaskCount) sidebarTaskCount.textContent = tasks.filter(task => !task.completed).length;
        updateStats();
    }
// ===== RECENTLY DELETED SYSTEM =====

let deletedTasks = JSON.parse(
    localStorage.getItem("planthiaDeletedTasks") || "[]"
);

let pendingDeleteId = null;

const deleteModal = document.getElementById("deleteModal");
const deleteTaskName = document.getElementById("deleteTaskName");
const closeDeleteModal = document.getElementById("closeDeleteModal");
const cancelDelete = document.getElementById("cancelDelete");
const confirmDelete = document.getElementById("confirmDelete");

const deletedTaskList = document.getElementById("deletedTaskList");
const deletedCount = document.getElementById("deletedCount");
const deletedEmpty = document.getElementById("deletedEmpty");

function saveDeletedTasks() {
    localStorage.setItem(
        "planthiaDeletedTasks",
        JSON.stringify(deletedTasks)
    );
}

function renderRecentlyDeleted() {
    if (!deletedTaskList) return;

    // Remove tasks older than 7 days
    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    deletedTasks = deletedTasks.filter(
        task => Date.now() - task.deletedAt < sevenDays
    );

    saveDeletedTasks();

    deletedTaskList.innerHTML = "";

    if (deletedCount) {
        deletedCount.textContent = deletedTasks.length;
    }

    if (deletedTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "deleted-empty";
        const symbol = document.createElement("span");
        symbol.textContent = "✧";
        const message = document.createElement("p");
        message.textContent = "No recently deleted tasks.";
        empty.append(symbol, message);
        deletedTaskList.appendChild(empty);
    }

    deletedTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "deleted-task-item";

        const info = document.createElement("div");
        info.className = "deleted-task-info";

        const title = document.createElement("strong");
        title.textContent = task.title;

        const date = document.createElement("p");
        const daysLeft = Math.max(
            1,
            Math.ceil((sevenDays - (Date.now() - task.deletedAt)) / (24 * 60 * 60 * 1000))
        );

        date.textContent = `Deleted • ${daysLeft} day(s) left`;

        info.append(title, date);

        const actions = document.createElement("div");
        actions.className = "deleted-task-actions";

        const restoreButton = document.createElement("button");
        restoreButton.type = "button";
        restoreButton.textContent = "Restore";
        restoreButton.dataset.deletedAction = "restore";
        restoreButton.dataset.id = task.id;

        const permanentButton = document.createElement("button");
        permanentButton.type = "button";
        permanentButton.textContent = "Delete forever";
        permanentButton.dataset.deletedAction = "permanent";
        permanentButton.dataset.id = task.id;

        actions.append(restoreButton, permanentButton);
        item.append(info, actions);
        deletedTaskList.appendChild(item);
    });
}

function openDeleteModal(task) {
    pendingDeleteId = task.id;
    deleteTaskName.textContent = task.title;
    deleteModal?.classList.add("active");
}

function closeDeleteConfirmation() {
    pendingDeleteId = null;
    deleteModal?.classList.remove("active");
}

closeDeleteModal?.addEventListener("click", closeDeleteConfirmation);
cancelDelete?.addEventListener("click", closeDeleteConfirmation);

confirmDelete?.addEventListener("click", () => {
    if (!pendingDeleteId) return;

    const task = tasks.find(item => item.id === pendingDeleteId);

    if (task) {
        tasks = tasks.filter(item => item.id !== pendingDeleteId);

        deletedTasks.unshift({
            ...task,
            deletedAt: Date.now()
        });

        saveTasks();
        saveDeletedTasks();
        renderTasks();
        renderCalendar();
        renderNotifications();
        renderRecentlyDeleted();
    }

    closeDeleteConfirmation();
});

// Restore or permanently delete
deletedTaskList?.addEventListener("click", event => {
    const button = event.target.closest("button[data-deleted-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.deletedAction;

    if (action === "restore") {
        const task = deletedTasks.find(item => item.id === id);

        if (task) {
            const { deletedAt, ...restoredTask } = task;
            tasks.push(restoredTask);
            deletedTasks = deletedTasks.filter(item => item.id !== id);

            saveTasks();
            saveDeletedTasks();
            renderTasks();
            renderCalendar();
            renderNotifications();
            renderRecentlyDeleted();
        }
    }

    if (action === "permanent") {
        const confirmed = confirm("Permanently delete this task?");
        if (!confirmed) return;

        deletedTasks = deletedTasks.filter(item => item.id !== id);
        saveDeletedTasks();
        renderRecentlyDeleted();
    }
});

// Initial Recently Deleted display
renderRecentlyDeleted();
    
    // Task actions
    taskList?.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;
        const task = tasks.find(item => item.id === id);

        if (!task) return;

        if (action === "complete") {
            task.completed = !task.completed;
            task.completedAt = task.completed ? Date.now() : null;
            // create the next copy of a repeating task, only once
            if (task.completed && task.repeat && !task.spawned) {
                task.spawned = true;
                const next = task.date ? new Date(task.date + "T00:00:00") : new Date();
                do { next.setDate(next.getDate() + Number(task.repeat)); }
                while (dateKey(next) <= dateKey(new Date()));
                tasks.push({ ...task, id: String(Date.now()), date: dateKey(next),
                    completed: false, completedAt: null, spawned: false, createdAt: Date.now(),
                    subtasks: (task.subtasks || []).map(s => ({ ...s, done: false })) });
            }
        }

        if (action === "sub") {
            const s = task.subtasks[button.dataset.i];
            s.done = !s.done;
        }

        if (action === "edit") {
            openModal(task);
            return;
        }

        if (action === "delete") {
        openDeleteModal(task);
        return;
        }

        saveTasks();
        renderTasks();
        renderCalendar();
        renderNotifications();
    });

    // Filter buttons
    document.querySelectorAll("[data-filter]").forEach(button => {
        button.addEventListener("click", () => {
            activeFilter = button.dataset.filter;

            document.querySelectorAll("[data-filter]").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
            renderTasks();
        });
    });

    // Category buttons
    document.querySelectorAll("[data-category]").forEach(button => {
        button.addEventListener("click", () => {
            activeCategory = button.dataset.category;

            document.querySelectorAll("[data-category]").forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");
            renderTasks();
        });
    });

    // Search
    searchToggle?.addEventListener("click", () => {
        searchContainer?.classList.toggle("visible");

        if (searchContainer?.classList.contains("visible")) {
            searchInput?.focus();
        } else if (searchInput) {
            searchInput.value = "";
            renderTasks();
        }
    });

    searchInput?.addEventListener("input", renderTasks);

    // Sorting
    sortTasks?.addEventListener("change", renderTasks);

    // Dashboard statistics
    function updateStats() {
        const total = tasks.length;
        const completed = tasks.filter(task => task.completed).length;
        const pending = total - completed;
        const percentage = total ? Math.round((completed / total) * 100) : 0;

        const totalElement = document.getElementById("totalTasks");
        const completedElement = document.getElementById("completedTasks");
        const pendingElement = document.getElementById("pendingTasks");
        const percentElement = document.getElementById("progressPercent");
        const progressBar = document.getElementById("progressBar");
        const progressLabel = document.getElementById("progressLabel");
        const achievementCount = document.getElementById("achievementCount");
        const remainingCount = document.getElementById("remainingCount");

        if (totalElement) totalElement.textContent = tasks.filter(t => t.date === dateKey(new Date())).length;
        drawWeek();
        if (completedElement) completedElement.textContent = completed;
        if (pendingElement) pendingElement.textContent = pending;
        if (percentElement) percentElement.textContent = `${percentage}%`;

        if (progressBar) {
            progressBar.style.width = `${percentage}%`;
        }

        if (progressLabel) {
            progressLabel.textContent = `${completed} of ${total} tasks completed`;
        }

        if (achievementCount) achievementCount.textContent = completed;
        if (remainingCount) remainingCount.textContent = pending;
    }

    // Initial display
    renderTasks();
// ===== PLANTHIA CALENDAR =====

const calendarGrid = document.getElementById("calendarGrid");
const calendarMonth = document.getElementById("calendarMonth");
const selectedDateTitle = document.getElementById("selectedDateTitle");
const calendarTasks = document.getElementById("calendarTasks");

const prevMonth = document.getElementById("prevMonth");
const nextMonth = document.getElementById("nextMonth");
const calendarToday = document.getElementById("calendarToday");

let calendarDate = new Date();
let selectedDate = new Date();

function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function renderCalendar() {
    if (!calendarGrid) return;

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    calendarMonth.textContent = calendarDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
    });

    calendarGrid.innerHTML = "";

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const previousMonthDays = new Date(year, month, 0).getDate();

    for (let i = 0; i < 42; i++) {
        let dayNumber;
        let cellDate;
        let otherMonth = false;

        if (i < firstDay) {
            dayNumber = previousMonthDays - firstDay + i + 1;
            cellDate = new Date(year, month - 1, dayNumber);
            otherMonth = true;
        } else if (i >= firstDay + daysInMonth) {
            dayNumber = i - firstDay - daysInMonth + 1;
            cellDate = new Date(year, month + 1, dayNumber);
            otherMonth = true;
        } else {
            dayNumber = i - firstDay + 1;
            cellDate = new Date(year, month, dayNumber);
        }

        const key = dateKey(cellDate);

        const dayButton = document.createElement("button");
        dayButton.type = "button";
        dayButton.className = "calendar-day";
        dayButton.textContent = dayNumber;

        if (otherMonth) dayButton.classList.add("other-month");

        if (key === dateKey(new Date())) {
            dayButton.classList.add("today");
        }

        if (key === dateKey(selectedDate)) {
            dayButton.classList.add("selected");
        }

        if (tasks.some(task => task.date === key)) {
            const dot = document.createElement("span");
            dot.className = "calendar-dot";
            dayButton.appendChild(dot);
        }

        dayButton.addEventListener("click", () => {
            selectedDate = cellDate;
            calendarDate = new Date(
                cellDate.getFullYear(),
                cellDate.getMonth(),
                1
            );

            renderCalendar();
            renderCalendarTasks();
        });

        calendarGrid.appendChild(dayButton);
    }

    renderCalendarTasks();
}

function renderCalendarTasks() {
    if (!calendarTasks) return;

    const key = dateKey(selectedDate);

    selectedDateTitle.textContent = selectedDate.toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    );

    calendarTasks.innerHTML = "";

    const dayTasks = tasks.filter(task => task.date === key);

    if (dayTasks.length === 0) {
        const empty = document.createElement("p");
        empty.className = "calendar-empty";
        empty.textContent = "No tasks planned for this day.";
        calendarTasks.appendChild(empty);
        return;
    }

    dayTasks.forEach(task => {
        const item = document.createElement("div");
        item.className = "calendar-event-item";

        const title = document.createElement("strong");
        title.textContent = task.title;

        const details = document.createElement("p");
        details.textContent =
            `${task.category} • ${task.priority} priority • ` +
            (task.completed ? "Completed" : "Pending");

        item.append(title, details);
        calendarTasks.appendChild(item);
    });
}

prevMonth?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
});

nextMonth?.addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
});

calendarToday?.addEventListener("click", () => {
    calendarDate = new Date();
    selectedDate = new Date();
    renderCalendar();
    renderNotifications();
});

// Initial calendar display
renderCalendar();

// ===== FOCUS ROOM TIMER =====

const timerDisplay = document.getElementById("timerDisplay");
const timerLabel = document.getElementById("timerLabel");
const timerMessage = document.getElementById("timerMessage");
const timerProgress = document.getElementById("timerProgress");

const startTimer = document.getElementById("startTimer");
const resetTimer = document.getElementById("resetTimer");

const sessionCount = document.getElementById("sessionCount");
const focusModes = document.querySelectorAll(".focus-mode");

const timerModes = {
    focus: 25 * 60,
    short: 5 * 60,
    long: 15 * 60
};

let currentMode = "focus";
let remainingTime = timerModes.focus;
let timerInterval = null;
let completedSessions = Number(
    localStorage.getItem("planthiaFocusSessions") || 0
);

const timerCircumference = 2 * Math.PI * 105;

if (timerProgress) {
    timerProgress.style.strokeDasharray = timerCircumference;
}

if (sessionCount) {
    sessionCount.textContent = completedSessions;
}

function updateTimerDisplay() {
    if (!timerDisplay) return;

    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    const progress =
        remainingTime / timerModes[currentMode];

    if (timerProgress) {
        timerProgress.style.strokeDashoffset =
            timerCircumference * (1 - progress);
    }
}

function stopFocusTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    startTimer.textContent = currentMode === "focus" ? "Start Focus" : "Start Break";
}

function startFocusTimer() {
    if (timerInterval) return;

    startTimer.textContent = "Pause";

    timerInterval = setInterval(() => {
        remainingTime--;

        updateTimerDisplay();

        if (remainingTime <= 0) {
            stopFocusTimer();

            if (currentMode === "focus") {
                completedSessions++;

                localStorage.setItem(
                    "planthiaFocusSessions",
                    completedSessions
                );

                sessionCount.textContent = completedSessions;

                timerMessage.textContent = "Focus session completed!";
            } else {
                timerMessage.textContent = "Break completed!";
            }
        }
    }, 1000);
}

function resetFocusTimer() {
    stopFocusTimer();

    remainingTime = timerModes[currentMode];

    timerMessage.textContent = "Ready when you are.";
    updateTimerDisplay();
}

startTimer?.addEventListener("click", () => {
    if (timerInterval) {
        stopFocusTimer();
    } else {
        startFocusTimer();
    }
});

resetTimer?.addEventListener("click", resetFocusTimer);

focusModes.forEach(button => {
    button.addEventListener("click", () => {
        stopFocusTimer();

        currentMode = button.dataset.mode;
        remainingTime = timerModes[currentMode];

        focusModes.forEach(mode => {
            mode.classList.remove("active");
        });

        button.classList.add("active");

        timerLabel.textContent =
            currentMode === "focus"
                ? "FOCUS TIME"
                : currentMode === "short"
                    ? "SHORT BREAK"
                    : "LONG BREAK";

        timerMessage.textContent = "Ready when you are.";

        updateTimerDisplay();

        startTimer.textContent =
            currentMode === "focus" ? "Start Focus" : "Start Break";
    });
});

updateTimerDisplay();

// ===== PLANTHIA NOTIFICATIONS =====

// ===== NOTIFICATION SOUND SETTINGS =====

const soundToggle = document.getElementById("soundToggle");

let soundEnabled =
    localStorage.getItem("planthiaSoundEnabled") === "true";

if (soundToggle) {
    soundToggle.checked = soundEnabled;

    soundToggle.addEventListener("change", () => {
        soundEnabled = soundToggle.checked;

        localStorage.setItem(
            "planthiaSoundEnabled",
            soundEnabled
        );
    });
}

let notificationsInitialized = false;
let knownNotificationIds = new Set();

function playNotificationSound() {
    if (!soundEnabled) return;

    const audioContext = new (
        window.AudioContext || window.webkitAudioContext
    )();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + 0.35
    );

    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.35);

    oscillator.onended = () => audioContext.close();
}

// Test notification sound
soundToggle?.addEventListener("click", () => {
    if (soundToggle.checked) {
        soundEnabled = true;
        localStorage.setItem("planthiaSoundEnabled", "true");
        playNotificationSound();
    }
});

const notificationBell = document.getElementById("notificationBell");
const notificationBadge = document.getElementById("notificationBadge");
const notificationPanel = document.getElementById("notificationPanel");
const notificationList = document.getElementById("notificationList");
const closeNotifications = document.getElementById("closeNotifications");
const clearNotifications = document.getElementById("clearNotifications");

let dismissedNotifications = [];

function getNotifications() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingLimit = new Date(today);
    upcomingLimit.setDate(today.getDate() + 3);

    return tasks
        .filter(task => task.date && !task.completed)
        .map(task => {
            const dueDate = new Date(task.date + "T00:00:00");

            let type = "";
            let message = "";

            if (dueDate < today) {
                type = "overdue";
                message = "This task is overdue.";
            } else if (dueDate.getTime() === today.getTime()) {
                type = "today";
                message = "This task is due today.";
            } else if (dueDate <= upcomingLimit) {
                type = "upcoming";
                message = "This task is coming up soon.";
            }

            return {
                id: task.id + "-" + type,
                title: task.title,
                type,
                message
            };
        })
        .filter(item => item.type);
}

function renderNotifications() {
    if (!notificationList) return;

    const notifications = getNotifications().filter(
        item => !dismissedNotifications.includes(item.id)
    );
    
    // Detect newly added notifications
const currentIds = new Set(notifications.map(item => item.id));

if (notificationsInitialized) {
    const hasNewNotification = notifications.some(
        item => !knownNotificationIds.has(item.id)
    );

    if (hasNewNotification) {
        playNotificationSound();
    }
}

knownNotificationIds = currentIds;
notificationsInitialized = true;

    notificationList.innerHTML = "";

    if (notificationBadge) {
        notificationBadge.textContent = notifications.length;
        notificationBadge.style.display =
            notifications.length ? "grid" : "none";
    }

    if (notifications.length === 0) {
        const empty = document.createElement("p");
        empty.className = "notification-empty";
        empty.textContent = "You're all caught up!";
        notificationList.appendChild(empty);
        return;
    }

    notifications.forEach(item => {
        const card = document.createElement("div");
        card.className = "notification-item";

        const title = document.createElement("strong");
        title.textContent = item.title;

        const message = document.createElement("p");
        message.textContent = item.message;

        card.append(title, message);
        notificationList.appendChild(card);
    });
}

// Open and close notification panel
notificationBell?.addEventListener("click", () => {
    notificationPanel?.classList.toggle("active");
    renderNotifications();
});

closeNotifications?.addEventListener("click", () => {
    notificationPanel?.classList.remove("active");
});

// Clear notifications
clearNotifications?.addEventListener("click", () => {
    dismissedNotifications = getNotifications().map(item => item.id);
    renderNotifications();
});

// Close panel when clicking outside
document.addEventListener("click", event => {
    if (
        notificationPanel &&
        notificationBell &&
        !notificationPanel.contains(event.target) &&
        !notificationBell.contains(event.target)
    ) {
        notificationPanel.classList.remove("active");
    }
});

// Initial notification count
renderNotifications();
// ===== FOCUS ROOM NAVIGATION =====
const focusNavLink = document.getElementById("focusNavLink");
const focusSection = document.getElementById("focusSection");

focusNavLink?.addEventListener("click", event => {
    event.preventDefault();
    if (!focusSection) return;

    document.querySelectorAll(".nav-link").forEach(link => link.classList.remove("active"));
    focusNavLink.classList.add("active");
    focusSection.classList.add("active");

    requestAnimationFrame(() => {
        focusSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
});

// Keep the dashboard navigation state in sync with the main sections.
document.querySelectorAll('.nav-link:not(#focusNavLink)').forEach(link => {
    link.addEventListener("click", () => {
        focusSection?.classList.remove("active");
        document.querySelectorAll(".nav-link").forEach(item => item.classList.remove("active"));
        link.classList.add("active");
    });
});

// Display today's date in the top bar.
const topbarDate = document.getElementById("topbarDate");
if (topbarDate) {
    topbarDate.textContent = new Date().toLocaleDateString("en-IN", {
        weekday: "short", day: "numeric", month: "short", year: "numeric"
    });
}


// ===== SIDEBAR TOGGLE =====
const menuToggle = document.getElementById("menuToggle");
menuToggle.addEventListener("click", () => {
    const open = document.body.classList.toggle("menu-open");
    menuToggle.textContent = open ? "✕" : "☰";
    menuToggle.setAttribute("aria-expanded", open);
});

// ===== DARK MODE =====
const themeToggle = document.getElementById("themeToggle");
function setTheme(dark) {
    document.body.classList.toggle("dark", dark);
    themeToggle.textContent = dark ? "☀️" : "🌙";
    localStorage.setItem("planthiaDark", dark);
}
setTheme(localStorage.getItem("planthiaDark") === "true");
themeToggle.addEventListener("click", () => setTheme(!document.body.classList.contains("dark")));

// ===== WEEKLY CHART =====
function drawWeek() {
    const box = document.getElementById("weekChart");
    const days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - 6 + i);
        const n = tasks.filter(t => t.completed && t.completedAt &&
            new Date(t.completedAt).toDateString() === d.toDateString()).length;
        return { n, name: d.toLocaleDateString("en-IN", { weekday: "short" }) };
    });
    const max = Math.max(1, ...days.map(d => d.n));
    box.innerHTML = days.map(d =>
        `<div><b>${d.n}</b><i style="height:${d.n / max * 80 + 3}px"></i>${d.name}</div>`).join("");
}

// ===== EXPORT / IMPORT =====
const importFile = document.getElementById("importFile");
document.getElementById("exportBtn").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(tasks)], { type: "application/json" }));
    a.download = "planthia-backup.json";
    a.click();
});
document.getElementById("importBtn").addEventListener("click", () => importFile.click());
importFile.addEventListener("change", async () => {
    try {
        const data = JSON.parse(await importFile.files[0].text());
        if (!data.every(t => t.id && t.title && t.category && t.priority)) throw new Error();
        const ids = new Set(tasks.map(t => t.id));
        tasks.push(...data.filter(t => !ids.has(t.id)));
        saveTasks(); renderTasks(); renderCalendar(); renderNotifications();
    } catch {
        alert("This is not a valid Planthia backup file.");
    }
    importFile.value = "";
});

});