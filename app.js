let config = null;
let editingId = null; // id of task being edited, null = adding new task

const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const descInput = document.getElementById('task-description');
const categorySelect = document.getElementById('task-category');
const submitBtn = document.getElementById('task-submit');
const taskList = document.getElementById('task-list');
const statusMsg = document.getElementById('status-message');
const filterCategory = document.getElementById('filter-category');
const filterStatus = document.getElementById('filter-status');
const categoryForm = document.getElementById('category-form');
const categoryNameInput = document.getElementById('category-name');
const categoryList = document.getElementById('category-list');
const studentSelect = document.getElementById('task-student');
const filterStudent = document.getElementById('filter-student');
const studentForm = document.getElementById('student-form');
const studentNameInput = document.getElementById('student-name');
const studentList = document.getElementById('student-list');

function showStatus(text) {
  statusMsg.textContent = text;
}

// table = 'tasks' or 'categories', query = everything after the table name
function apiUrl(table, query) {
  return config.supabaseUrl + '/rest/v1/' + table + query;
}

function headers() {
  return {
    'apikey': config.supabasePublishableKey,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };
}

// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
  const res = await fetch(apiUrl('categories', '?select=*&order=id.asc'), { headers: headers() });
  if (!res.ok) throw new Error('Could not load categories (' + res.status + ')');
  const categories = await res.json();
  renderCategories(categories);
}

function renderCategories(categories) {
  const selectedFilter = filterCategory.value;   // remember current choices,
  const selectedTaskCategory = categorySelect.value; // they are rebuilt below

  categorySelect.innerHTML = '';
  filterCategory.innerHTML = '';
  categoryList.innerHTML = '';

  filterCategory.append(new Option('All', 'all'));

  categories.forEach(function (category) {
    // new Option(text, value) creates <option value="...">text</option>
    categorySelect.append(new Option(category.name, category.id));
    filterCategory.append(new Option(category.name, category.id));

    const li = document.createElement('li');
    li.textContent = category.name;
    categoryList.appendChild(li);
  });

  if (selectedFilter) filterCategory.value = selectedFilter;
  if (selectedTaskCategory) categorySelect.value = selectedTaskCategory;
}

// POST /categories
async function addCategory(name) {
  const res = await fetch(apiUrl('categories', ''), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ name: name })
  });
  if (!res.ok) throw new Error('Could not add category (' + res.status + ')');
}

// ---------- Students ----------

// GET /students?select=*
async function loadStudents() {
  const res = await fetch(apiUrl('students', '?select=*&order=name.asc'), { headers: headers() });
  if (!res.ok) throw new Error('Could not load students (' + res.status + ')');
  const students = await res.json();
  renderStudents(students);
}

function renderStudents(students) {
  const selectedFilter = filterStudent.value;
  const selectedTaskStudent = studentSelect.value;

  studentSelect.innerHTML = '';
  filterStudent.innerHTML = '';
  studentList.innerHTML = '';

  // a task does not have to be assigned: value '' means "nobody"
  studentSelect.append(new Option('Not assigned', ''));
  filterStudent.append(new Option('All', 'all'));
  filterStudent.append(new Option('Not assigned', 'none'));

  students.forEach(function (student) {
    studentSelect.append(new Option(student.name, student.id));
    filterStudent.append(new Option(student.name, student.id));

    const li = document.createElement('li');
    li.textContent = student.name;
    studentList.appendChild(li);
  });

  if (selectedFilter) filterStudent.value = selectedFilter;
  if (selectedTaskStudent) studentSelect.value = selectedTaskStudent;
}

// POST /students
async function addStudent(name) {
  const res = await fetch(apiUrl('students', ''), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ name: name })
  });
  if (!res.ok) throw new Error('Could not add student (' + res.status + ')');
}

// ---------- Tasks ----------

// Builds the query for GET /tasks from the two filters, e.g.
// ?select=*,categories(name)&order=id.asc&category_id=eq.1&completed=eq.false
function tasksQuery() {
  // categories(name) = also return the category name, through the category_id foreign key
  // students(name) = also return the assigned student's name, through student_id
  let query = '?select=*,categories(name),students(name)&order=id.asc';
  if (filterCategory.value !== 'all') {
    query += '&category_id=eq.' + filterCategory.value;
  }
  if (filterStudent.value === 'none') {
    query += '&student_id=is.null'; // tasks nobody is assigned to
  } else if (filterStudent.value !== 'all') {
    query += '&student_id=eq.' + filterStudent.value;
  }
  if (filterStatus.value !== 'all') {
    query += '&completed=eq.' + filterStatus.value; // 'true' or 'false'
  }
  return query;
}

// GET tasks together with category names
async function loadTasks() {
  try {
    const res = await fetch(apiUrl('tasks', tasksQuery()), { headers: headers() });
    if (!res.ok) throw new Error('Could not load tasks (' + res.status + ')');
    const tasks = await res.json();
    renderTasks(tasks);
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
}

function renderTasks(tasks) {
  taskList.innerHTML = '';

  if (tasks.length === 0) {
    taskList.textContent = 'No tasks found.';
    return;
  }

  tasks.forEach(function (task) {
    const item = document.createElement('div');
    item.className = 'task-item';
    if (task.completed) item.classList.add('done');
    item.dataset.id = task.id;

    const title = document.createElement('h3');
    title.className = 'task-title';
    title.textContent = task.title;

    // task.categories is the embedded category: { name: "University" }
    const category = document.createElement('span');
    category.className = 'task-category';
    category.textContent = task.categories ? task.categories.name : 'No category';

    // task.students is the embedded student: { name: "Anna" }, or null
    const assignee = document.createElement('p');
    assignee.className = 'task-assignee';
    assignee.textContent = 'Assigned to: ' + (task.students ? task.students.name : 'nobody');

    const desc = document.createElement('p');
    desc.className = 'task-description';
    desc.textContent = task.description || '';

    const status = document.createElement('p');
    status.className = 'task-status';
    status.textContent = task.completed ? 'Completed' : 'Not completed';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'toggle-task';
    toggleBtn.textContent = task.completed ? 'Mark incomplete' : 'Mark complete';
    toggleBtn.addEventListener('click', function () {
      toggleTask(task);
    });

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-task';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', function () {
      startEdit(task);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-task';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', function () {
      deleteTask(task.id);
    });

    item.append(title, category, assignee, desc, status, toggleBtn, editBtn, deleteBtn);
    taskList.appendChild(item);
  });
}

// POST new task
async function addTask(title, description, categoryId, studentId) {
  const res = await fetch(apiUrl('tasks', ''), {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ title: title, description: description, completed: false, category_id: categoryId, student_id: studentId })
  });
  if (!res.ok) throw new Error('Could not add task (' + res.status + ')');
}

// PATCH existing task (also used to change its category)
async function updateTask(id, data) {
  const res = await fetch(apiUrl('tasks', '?id=eq.' + id), {
    method: 'PATCH',
    headers: headers(),
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error('Could not update task (' + res.status + ')');
}

// DELETE task
async function deleteTask(id) {
  try {
    const res = await fetch(apiUrl('tasks', '?id=eq.' + id), {
      method: 'DELETE',
      headers: headers()
    });
    if (!res.ok) throw new Error('Could not delete task (' + res.status + ')');
    showStatus('');
    loadTasks();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
}

async function toggleTask(task) {
  try {
    await updateTask(task.id, { completed: !task.completed });
    showStatus('');
    loadTasks();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
}

function startEdit(task) {
  editingId = task.id;
  titleInput.value = task.title;
  descInput.value = task.description || '';
  categorySelect.value = task.category_id; // select the task's current category
  studentSelect.value = task.student_id || ''; // '' = Not assigned
  submitBtn.textContent = 'Save changes';
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  submitBtn.textContent = 'Add task';
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  const title = titleInput.value.trim();
  const description = descInput.value.trim();
  const categoryId = Number(categorySelect.value);
  // '' (Not assigned) must be sent as null, otherwise the database gets an empty string
  const studentId = studentSelect.value === '' ? null : Number(studentSelect.value);

  if (title === '') {
    showStatus('Title is required.');
    return;
  }
  if (!categoryId) {
    showStatus('Please choose a category.');
    return;
  }

  try {
    if (editingId === null) {
      await addTask(title, description, categoryId, studentId);
    } else {
      await updateTask(editingId, { title: title, description: description, category_id: categoryId, student_id: studentId });
    }
    showStatus('');
    resetForm();
    loadTasks();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
});

categoryForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  const name = categoryNameInput.value.trim();
  if (name === '') {
    showStatus('Category name is required.');
    return;
  }
  try {
    await addCategory(name);
    categoryForm.reset();
    showStatus('');
    await loadCategories();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
});

studentForm.addEventListener('submit', async function (e) {
  e.preventDefault();
  const name = studentNameInput.value.trim();
  if (name === '') {
    showStatus('Student name is required.');
    return;
  }
  try {
    await addStudent(name);
    studentForm.reset();
    showStatus('');
    await loadStudents();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
});

// changing a filter reloads the tasks with a new query
filterCategory.addEventListener('change', loadTasks);
filterStatus.addEventListener('change', loadTasks);
filterStudent.addEventListener('change', loadTasks);

// load config.json first, then categories, then tasks
async function init() {
  try {
    const res = await fetch('config.json');
    if (!res.ok) throw new Error('Could not load config.json');
    config = await res.json();
    if (config.supabaseUrl.includes('YOUR-PROJECT-REF')) {
      throw new Error('Put your Supabase URL and publishable key in config.json');
    }
    await loadCategories();
    await loadStudents();
    loadTasks();
  } catch (err) {
    showStatus('Error: ' + err.message);
  }
}

init();
