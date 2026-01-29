// Task Management Application - Frontend JavaScript

// API Base URL
const API_BASE = '/api/tasks';

// DOM Elements
const taskForm = document.getElementById('task-form');
const taskIdInput = document.getElementById('task-id');
const titleInput = document.getElementById('title');
const descriptionInput = document.getElementById('description');
const statusInput = document.getElementById('status');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');
const formTitle = document.getElementById('form-title');
const messageContainer = document.getElementById('message-container');
const tasksTbody = document.getElementById('tasks-tbody');
const loadingDiv = document.getElementById('loading');
const tasksContent = document.getElementById('tasks-content');
const emptyState = document.getElementById('empty-state');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    setupFormHandlers();
});

// Setup form handlers
function setupFormHandlers() {
    taskForm.addEventListener('submit', handleFormSubmit);
    cancelBtn.addEventListener('click', resetForm);
}

// Load all tasks from API
async function loadTasks() {
    try {
        showLoading();
        const response = await fetch(API_BASE);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const tasks = await response.json();
        displayTasks(tasks);
    } catch (error) {
        console.error('Error loading tasks:', error);
        showError('Failed to load tasks. Please try again.');
        hideLoading();
    }
}

// Display tasks in table
function displayTasks(tasks) {
    hideLoading();
    
    if (!tasks || tasks.length === 0) {
        tasksContent.classList.add('hidden');
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    tasksContent.classList.remove('hidden');
    
    tasksTbody.innerHTML = tasks.map(task => `
        <tr>
            <td>${escapeHtml(task.title)}</td>
            <td>${escapeHtml(task.description)}</td>
            <td><span class="status-badge status-${task.status.replace(/\s+/g, '-')}">${escapeHtml(task.status)}</span></td>
            <td>${formatDate(task.created_at)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-primary btn-small" onclick="editTask('${task._id}')">Edit</button>
                    <button class="btn-danger btn-small" onclick="deleteTask('${task._id}')">Delete</button>
                </div>
            </td>
        </tr>
    `).join('');
}

// Handle form submission (CREATE or UPDATE)
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const taskId = taskIdInput.value;
    const taskData = {
        title: titleInput.value.trim(),
        description: descriptionInput.value.trim(),
        status: statusInput.value
    };
    
    // Validation
    if (!taskData.title || !taskData.description) {
        showError('Please fill in all required fields.');
        return;
    }
    
    try {
        let response;
        if (taskId) {
            // UPDATE
            response = await fetch(`${API_BASE}/${taskId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(taskData)
            });
        } else {
            // CREATE
            response = await fetch(API_BASE, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(taskData)
            });
        }
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save task');
        }
        
        const savedTask = await response.json();
        showSuccess(taskId ? 'Task updated successfully!' : 'Task created successfully!');
        resetForm();
        loadTasks();
    } catch (error) {
        console.error('Error saving task:', error);
        showError(error.message || 'Failed to save task. Please try again.');
    }
}

// Edit task - load task data into form
async function editTask(taskId) {
    try {
        const response = await fetch(`${API_BASE}/${taskId}`);
        
        if (!response.ok) {
            throw new Error('Failed to load task');
        }
        
        const task = await response.json();
        
        // Populate form
        taskIdInput.value = task._id;
        titleInput.value = task.title;
        descriptionInput.value = task.description;
        statusInput.value = task.status;
        
        // Update UI
        formTitle.textContent = 'Edit Task';
        submitBtn.textContent = 'Update Task';
        cancelBtn.classList.remove('hidden');
        
        // Scroll to form
        taskForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (error) {
        console.error('Error loading task:', error);
        showError('Failed to load task. Please try again.');
    }
}

// Delete task
async function deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/${taskId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            throw new Error('Failed to delete task');
        }
        
        showSuccess('Task deleted successfully!');
        loadTasks();
    } catch (error) {
        console.error('Error deleting task:', error);
        showError('Failed to delete task. Please try again.');
    }
}

// Reset form to create mode
function resetForm() {
    taskForm.reset();
    taskIdInput.value = '';
    formTitle.textContent = 'Create New Task';
    submitBtn.textContent = 'Create Task';
    cancelBtn.classList.add('hidden');
    clearMessages();
}

// Show loading state
function showLoading() {
    loadingDiv.classList.remove('hidden');
    tasksContent.classList.add('hidden');
    emptyState.classList.add('hidden');
}

// Hide loading state
function hideLoading() {
    loadingDiv.classList.add('hidden');
}

// Show success message
function showSuccess(message) {
    messageContainer.innerHTML = `<div class="success-message">${escapeHtml(message)}</div>`;
    setTimeout(clearMessages, 3000);
}

// Show error message
function showError(message) {
    messageContainer.innerHTML = `<div class="error-message">${escapeHtml(message)}</div>`;
    setTimeout(clearMessages, 5000);
}

// Clear messages
function clearMessages() {
    messageContainer.innerHTML = '';
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleString();
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
