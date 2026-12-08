let token = localStorage.getItem("token");

let isLoading = false;
let isAuthenticating = false;
let isRegistration = false;
let selectedTab = "All";
let todos = [];
let editingTodoId = null;

const apiBase = "/";

const authContent = document.getElementById("auth");
const dashboard = document.getElementById("dashboard");
const main = document.querySelector("main");
const navElements = document.querySelectorAll(".tab-button");
const textError = document.getElementById("error");
const email = document.getElementById("emailInput");
const password = document.getElementById("passwordInput");
const registerBtn = document.getElementById("registerBtn");
const authBtn = document.getElementById("authBtn");
const openCount = document.getElementById("openCount");

async function showDashboard() {
  authContent.style.display = "none";
  dashboard.style.display = "block";
  await fetchTodos();
}

function updateHeaderText() {
  const open = todos.filter((t) => !t.completed).length;
  openCount.innerText = open;
  openCount.parentElement.classList.toggle(
    "all-done",
    open === 0 && todos.length > 0,
  );
}

function updateNavCount() {
  navElements.forEach((ele) => {
    const label = ele.querySelector("span").innerText.trim();
    const count = todos.filter((val) => {
      if (label === "All") return true;
      return label === "Complete" ? val.completed : !val.completed;
    }).length;
    ele.querySelector(".tab-count").innerText = count;
  });
}

function changeTab(tab) {
  selectedTab = tab;
  navElements.forEach((val) => {
    val.classList.toggle("selected-tab", val.innerText.includes(tab));
  });
  renderTodos();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function renderTodos() {
  updateNavCount();
  updateHeaderText();

  const filtered = todos.filter((val) => {
    return selectedTab === "All"
      ? true
      : selectedTab === "Complete"
        ? val.completed
        : !val.completed;
  });

  let todoList = ``;

  if (filtered.length === 0) {
    todoList += `
      <div class="empty-state">
        <i class="fa-regular fa-clipboard"></i>
        <h3>No tasks here</h3>
        <p>Add a new task below to get started.</p>
      </div>
    `;
  } else {
    filtered.forEach((todo) => {
      const taskIndex = todo.id;
      todoList += `
        <div class="todo-item ${todo.completed ? "is-completed" : ""}">
          <div class="todo-left">
            <button
              class="check-circle ${todo.completed ? "checked" : ""}"
              onclick="updateTodo(${taskIndex})"
              ${todo.completed ? "disabled" : ""}
              title="${todo.completed ? "Completed" : "Mark as done"}"
            >
              <i class="fa-solid fa-check"></i>
            </button>
            <div class="todo-text">
              <p class="todo-task">${escapeHtml(todo.task)}</p>
              <span class="todo-status">
                ${todo.completed ? "Completed" : "Open"}
              </span>
            </div>
          </div>
          <div class="todo-buttons">
            <button onclick="showTodoDetails(${taskIndex})" class="btn-icon" title="Details">
              <i class="fa-regular fa-eye"></i>
            </button>
            <button onclick="openEditModal(${taskIndex})" class="btn-icon" title="Edit">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button onclick="deleteTodo(${taskIndex})" class="btn-icon danger" title="Delete">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </div>
      `;
    });
  }

  todoList += `
    <div class="input-container">
      <div class="input-group">
        <i class="fa-solid fa-plus"></i>
        <input id="todoInput" placeholder="What needs to be done?" onkeydown="if(event.key==='Enter')addTodo()" />
      </div>
      <button onclick="addTodo()" class="btn-primary add-btn">
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </div>
  `;

  main.innerHTML = todoList;
}

async function toggleIsRegister() {
  isRegistration = !isRegistration;
  registerBtn.innerText = isRegistration ? "Sign in" : "Sign up";
  document.querySelector("#auth .sign-up-text").innerText = isRegistration
    ? "Create account"
    : "Welcome back";
  document.querySelector(".auth-sub").innerText = isRegistration
    ? "Sign up to get started"
    : "Sign in to manage your tasks";
  document.querySelector(".register-content p").innerText = isRegistration
    ? "Already have an account?"
    : "Don't have an account?";
  authBtn.innerText = isRegistration ? "Create account" : "Submit";
}

async function authenticate() {
  const emailVal = email.value.trim();
  const passVal = password.value;

  if (
    isLoading ||
    isAuthenticating ||
    !emailVal ||
    !passVal ||
    passVal.length < 6 ||
    !emailVal.includes("@")
  ) {
    return;
  }

  textError.style.display = "none";
  isAuthenticating = true;
  authBtn.innerText = "Authenticating...";
  authBtn.disabled = true;

  try {
    let data;
    if (isRegistration) {
      const response = await fetch(apiBase + "auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: emailVal, password: passVal }),
      });
      data = await response.json();
    } else {
      const response = await fetch(apiBase + "auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: emailVal, password: passVal }),
      });
      data = await response.json();
    }

    if (data.token) {
      token = data.token;
      localStorage.setItem("token", token);
      authBtn.innerText = "Loading...";
      await fetchTodos();
      showDashboard();
    } else {
      throw Error("❌ Failed to authenticate...");
    }
  } catch (err) {
    console.log(err.message);
    textError.innerText = err.message;
    textError.style.display = "block";
  } finally {
    authBtn.innerText = isRegistration ? "Create account" : "Submit";
    authBtn.disabled = false;
    isAuthenticating = false;
  }
}

function logout() {
  token = null;
  todos = [];
  selectedTab = "All";
  localStorage.removeItem("token");
  dashboard.style.display = "none";
  authContent.style.display = "flex";
  email.value = "";
  password.value = "";
  textError.style.display = "none";
}

async function fetchTodos() {
  isLoading = true;
  const response = await fetch(apiBase + "todos", {
    headers: { Authorization: token },
  });
  todos = await response.json();
  isLoading = false;
  renderTodos();
}

async function updateTodo(index) {
  await fetch(apiBase + "todos/" + index, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: token },
    body: JSON.stringify({
      task: todos.find((val) => val.id === index).task,
      completed: 1,
    }),
  });
  fetchTodos();
}

async function deleteTodo(index) {
  await fetch(apiBase + "todos/" + index, {
    method: "DELETE",
    headers: { Authorization: token },
  });
  fetchTodos();
}

async function addTodo() {
  const todoInput = document.getElementById("todoInput");
  const task = todoInput.value.trim();
  if (!task) return;

  await fetch(apiBase + "todos", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: token },
    body: JSON.stringify({ task }),
  });
  todoInput.value = "";
  fetchTodos();
}

async function showTodoDetails(id) {
  try {
    const response = await fetch(apiBase + "todos/" + id, {
      headers: { Authorization: token },
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || "Failed to load todo");
    }
    const todo = await response.json();
    document.getElementById("modalBody").innerHTML = `
      <div class="detail-row"><span>ID</span><strong>#${todo.id}</strong></div>
      <div class="detail-row"><span>Task</span><strong>${escapeHtml(todo.task)}</strong></div>
      <div class="detail-row"><span>Status</span>
        <span class="badge ${todo.completed ? "badge-complete" : "badge-open"}">
          ${todo.completed ? "Completed" : "Open"}
        </span>
      </div>
    `;
    document.getElementById("detailModal").style.display = "flex";
  } catch (err) {
    alert("❌ " + err.message);
  }
}

function closeModal() {
  document.getElementById("detailModal").style.display = "none";
}

function openEditModal(id) {
  const todo = todos.find((val) => val.id === id);
  if (!todo) return;
  editingTodoId = id;
  const input = document.getElementById("editInput");
  input.value = todo.task;
  document.getElementById("editError").style.display = "none";
  document.getElementById("editModal").style.display = "flex";
  setTimeout(() => input.focus(), 50);
}

function closeEditModal() {
  document.getElementById("editModal").style.display = "none";
  editingTodoId = null;
}

async function saveEdit() {
  const input = document.getElementById("editInput");
  const editError = document.getElementById("editError");
  const value = input.value.trim();

  if (!value) {
    editError.innerText = "Task cannot be empty.";
    editError.style.display = "block";
    return;
  }
  if (!editingTodoId) return;

  try {
    const response = await fetch(apiBase + "todos/modified/" + editingTodoId, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: token },
      body: JSON.stringify({ task: value }),
    });
    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.message || "Failed to update todo");
    }
    closeEditModal();
    await fetchTodos();
  } catch (err) {
    editError.innerText = err.message;
    editError.style.display = "block";
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeModal();
    closeEditModal();
  }
});

document.querySelectorAll(".modal").forEach((m) => {
  m.addEventListener("click", (e) => {
    if (e.target === m) {
      closeModal();
      closeEditModal();
    }
  });
});

if (token) {
  (async function run() {
    await fetchTodos();
    showDashboard();
  })();
}
