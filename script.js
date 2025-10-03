document.addEventListener('DOMContentLoaded', () => {
    const authContainer = document.getElementById('auth-container');
    const taskManager = document.getElementById('task-manager');
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');
    const showLogin = document.getElementById('show-login');
    const showSignup = document.getElementById('show-signup');
    const logoutBtn = document.getElementById('logout-btn');
    const taskForm = document.getElementById('task-form');
    const taskTitle = document.getElementById('task-title');
    const taskDescription = document.getElementById('task-description');
    const taskDueDate = document.getElementById('task-due-date');
    const taskCategory = document.getElementById('task-category');
    const filterStatus = document.getElementById('filter-status');
    const taskList = document.getElementById('task-list');
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');

    let users = JSON.parse(localStorage.getItem('users')) || [];
    let currentUser = localStorage.getItem('currentUser');
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

    // Migrate old tasks with 'text' to 'title'
    tasks = tasks.map(task => {
        if (task.text && !task.title) {
            task.title = task.text;
            delete task.text;
        }
        if (!task.category) task.category = 'Personal';
        if (!task.priority) task.priority = 'medium';
        return task;
    });
    saveTasks();

    function saveTasks() {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }

    function populateAssigneeSelect() {
        const select = document.getElementById('task-assignee');
        select.innerHTML = '<option value="" disabled selected>Assign to Employee</option>';
        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user.email;
            option.textContent = user.email;
            select.appendChild(option);
        });
    }

    function getFilteredTasks() {
        let filtered = tasks;
        const statusFilter = filterStatus.value;

        if (statusFilter !== 'all') {
            filtered = filtered.filter(task => statusFilter === 'completed' ? task.completed : !task.completed);
        }
        return filtered;
    }

    function renderTasks() {
        const filteredTasks = getFilteredTasks();
        taskList.innerHTML = '';
        const tasksByAssignee = {};
        filteredTasks.forEach(task => {
            const assignee = task.assignedTo || 'Unassigned';
            if (!tasksByAssignee[assignee]) tasksByAssignee[assignee] = [];
            tasksByAssignee[assignee].push(task);
        });
        for (const [assignee, empTasks] of Object.entries(tasksByAssignee)) {
            const section = document.createElement('div');
            section.className = 'employee-section';
            const completedCount = empTasks.filter(t => t.completed).length;
            const totalCount = empTasks.length;
            const percentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
            section.innerHTML = `
                <h3>${assignee}</h3>
                <div class="progress-container">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%"></div>
                    </div>
                    <p>${Math.round(percentage)}% Complete</p>
                </div>
            `;
            const ul = document.createElement('ul');
            empTasks.forEach(task => {
                const li = document.createElement('li');
                li.className = 'task-item';
                if (task.completed) li.classList.add('completed');
                li.innerHTML = `
                    <strong>${task.title}</strong> ${task.completed ? '<span class="completed-badge">✓ Completed</span>' : ''}
                    ${task.description ? `<p>${task.description}</p>` : ''}
                    ${task.dueDate ? `<p>Due: ${task.dueDate}</p>` : ''}
                    <p>Category: ${task.category}</p>
                <div class="task-buttons">
                    ${task.assignedTo === currentUser ? `<button class="edit-btn" data-id="${task.id}">Edit</button>` : ''}
                    ${task.assignedTo === currentUser ? `<button class="complete-btn" data-id="${task.id}">${task.completed ? 'Undo' : 'Complete'}</button>` : ''}
                    <button class="delete-btn" data-id="${task.id}">Delete</button>
                </div>
                `;
                ul.appendChild(li);
            });
            section.appendChild(ul);
            taskList.appendChild(section);
        }
        updateProgress();
    }

    function updateProgress() {
        const completedTasks = tasks.filter(task => task.completed).length;
        const totalTasks = tasks.length;
        const percentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
        progressFill.style.width = `${percentage}%`;
        progressText.textContent = `${Math.round(percentage)}% Complete`;
    }

    function addTask(title, description, dueDate, priority, category, assignedTo) {
        const task = {
            id: Date.now(),
            title: title,
            description: description,
            dueDate: dueDate,
            priority: priority,
            category: category,
            assignedTo: assignedTo,
            completed: false
        };
        tasks.push(task);
        saveTasks();
        renderTasks();
    }

    function editTask(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            const newTitle = prompt('Edit title:', task.title);
            if (newTitle !== null && newTitle.trim() !== '') {
                task.title = newTitle.trim();
                const newDescription = prompt('Edit description:', task.description || '');
                task.description = newDescription ? newDescription.trim() : '';
                const newDueDate = prompt('Edit due date (YYYY-MM-DD):', task.dueDate || '');
                task.dueDate = newDueDate ? newDueDate.trim() : '';
                const newPriority = prompt('Edit priority (low, medium, high):', task.priority);
                if (['low', 'medium', 'high'].includes(newPriority)) {
                    task.priority = newPriority;
                }
                const newCategory = prompt('Edit category (Personal, Work, Study):', task.category);
                if (['Personal', 'Work', 'Study'].includes(newCategory)) {
                    task.category = newCategory;
                }
                saveTasks();
                renderTasks();
            }
        }
    }

    function toggleComplete(id) {
        const task = tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            saveTasks();
            renderTasks();
        }
    }

    function deleteTask(id) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
    }

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = taskTitle.value.trim();
        const description = taskDescription.value.trim();
        const dueDate = taskDueDate.value;
        const priority = document.getElementById('task-priority').value;
        const category = taskCategory.value;
        const assignedTo = document.getElementById('task-assignee').value;
        if (title && assignedTo) {
            addTask(title, description, dueDate, priority, category, assignedTo);
            taskTitle.value = '';
            taskDescription.value = '';
            taskDueDate.value = '';
            taskPriority.value = 'medium';
            taskCategory.value = 'Personal';
            document.getElementById('task-assignee').value = '';
        } else if (!assignedTo) {
            alert('Please select an assignee.');
        }
    });

    taskList.addEventListener('click', (e) => {
        const id = parseInt(e.target.dataset.id);
        if (e.target.classList.contains('edit-btn')) {
            editTask(id);
        } else if (e.target.classList.contains('complete-btn')) {
            toggleComplete(id);
        } else if (e.target.classList.contains('delete-btn')) {
            const li = e.target.closest('li.task-item');
            if (li) {
                li.classList.add('highlight-delete');
            }
            if (confirm('Are you sure you want to delete this task?')) {
                deleteTask(id);
            } else {
                if (li) {
                    li.classList.remove('highlight-delete');
                }
            }
        }
    });

    function showAuth() {
        authContainer.style.display = 'block';
        taskManager.style.display = 'none';
    }

    function showTaskManager() {
        authContainer.style.display = 'none';
        taskManager.style.display = 'block';
        populateAssigneeSelect();
    }

    function saveUsers() {
        localStorage.setItem('users', JSON.stringify(users));
    }

    function getUserByEmail(email) {
        return users.find(user => user.email === email);
    }

    signupForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('signup-email').value.trim();
        const password = document.getElementById('signup-password').value.trim();

        if (!email || !password) {
            alert('Please enter email and password.');
            return;
        }

        if (getUserByEmail(email)) {
            alert('User already exists. Please login.');
            return;
        }

        users.push({ email, password });
        saveUsers();
        localStorage.setItem('currentUser', email);
        currentUser = email;
        alert('Signup successful!');
        showTaskManager();
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value.trim();

        const user = getUserByEmail(email);
        if (!user || user.password !== password) {
            alert('Invalid email or password.');
            return;
        }

        localStorage.setItem('currentUser', email);
        currentUser = email;
        alert('Login successful!');
        showTaskManager();
    });

    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupForm.style.display = 'none';
        loginForm.style.display = 'block';
    });

    showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
    });

    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('currentUser');
        currentUser = null;
        location.reload();
    });

    // Removed searchInput event listener because searchInput is not defined
    filterStatus.addEventListener('change', renderTasks);

    if (currentUser) {
        showTaskManager();
    } else {
        showAuth();
    }

    renderTasks();
});
