const express = require('express');
const fs = require('fs');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');
const app = express();

// Load .env locally (do NOT commit .env)
// In production, variables must be set in the hosting platform dashboard.
if (process.env.NODE_ENV !== 'production') {
  try {
    require('dotenv').config();
  } catch (e) {
    // dotenv is optional if you export env vars manually
  }
}

// Middleware для раздачи статических файлов из папки public
app.use(express.static(path.join(__dirname, 'public')));

// Middleware для обработки данных форм (POST запросы)
app.use(express.urlencoded({ extended: true }));

// Middleware для обработки JSON запросов (требуется для API)
app.use(express.json());

// ============================================
// DATABASE SETUP - MongoDB
// ============================================
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const DB_NAME = 'taskmanager';
const COLLECTION_NAME = 'tasks';

let db = null;
let tasksCollection = null;
let mongoClient = null;

// Подключение к MongoDB
async function connectToDatabase() {
  try {
    mongoClient = new MongoClient(MONGO_URI);
    await mongoClient.connect();
    db = mongoClient.db(DB_NAME);
    tasksCollection = db.collection(COLLECTION_NAME);
    console.log('Connected to MongoDB successfully.');
    console.log(`Database: ${DB_NAME}, Collection: ${COLLECTION_NAME}`);
    // Коллекция создается автоматически при первой вставке документа
  } catch (error) {
    console.error('Error connecting to MongoDB:', error.message);
    console.error('Make sure MongoDB is running on', MONGO_URI);
    process.exit(1);
  }
}

// Health check (useful for Render/Railway/Heroku)
app.get('/health', (req, res) => {
  const dbReady = Boolean(tasksCollection);
  res.status(dbReady ? 200 : 503).json({
    ok: dbReady,
    db: dbReady ? 'connected' : 'not_connected',
    timestamp: new Date().toISOString()
  });
});

// Логирует HTTP метод и URL каждого запроса
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next(); // Передает управление следующему middleware/маршруту
});


// Главная страница (Home)
app.get('/', (req, res) => { 
  res.sendFile(__dirname + '/views/index.html');
});

// Страница "О проекте" (About)
app.get('/about', (req, res) => {
  res.sendFile(__dirname + '/views/about.html');
});

// Страница "Контакты" - GET (показать форму)
app.get('/contact', (req, res) => {
  res.sendFile(__dirname + '/views/contact.html');
});

// Страница "Контакты" - POST (обработать форму)
app.post('/contact', (req, res) => {
  // Получаем данные из формы
  const { name, email, message } = req.body;
  
  // ВАЛИДАЦИЯ: Проверяем наличие обязательных полей
  if (!name || !email || !message) {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 400: Bad Request</h2>
            <p>Please fill in all required fields (name, email, message).</p>
            <a href="/contact" class="btn-primary">Back to Contact Form</a>
          </div>
        </main>
      </body>
      </html>
    `);
  }
  
  // Выводим данные формы в консоль для отладки
  console.log('Form data received:', req.body);
  
  // Создаем объект с данными сообщения
  const contactData = {
    name: name,
    email: email,
    message: message,
    timestamp: new Date().toISOString()
  };
  
  // Сохранение данных в JSON файл
  const dataFilePath = path.join(__dirname, 'messages.json');
  
  // Читаем существующие сообщения (если файл существует)
  let messages = [];
  if (fs.existsSync(dataFilePath)) {
    try {
      const data = fs.readFileSync(dataFilePath, 'utf8');
      messages = JSON.parse(data);
    } catch (error) {
      console.error('Error reading messages file:', error);
    }
  }
  
  // Добавляем новое сообщение
  messages.push(contactData);
  
  // Сохраняем обновленные сообщения в файл
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(messages, null, 2), 'utf8');
    console.log('Message saved to messages.json');
  } catch (error) {
    console.error('Error saving message:', error);
  }
  
  // Отправляем ответ пользователю
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Thank You - TaskManager</title>
      <link rel="stylesheet" href="/style.css">
    </head>
    <body>
      <header>
        <nav>
          <div class="logo">
            <h1>TaskManager</h1>
          </div>
          <ul class="nav-links">
            <li><a href="/">Home</a></li>
            <li><a href="/about">About</a></li>
            <li><a href="/contact">Contact</a></li>
          </ul>
        </nav>
      </header>
      <main>
        <div class="success-message">
          <h2>Thank you, ${name}!</h2>
          <p>Your message has been received successfully.</p>
          <p>We will get back to you at <strong>${email}</strong> as soon as possible.</p>
          <a href="/" class="btn-primary">Return to Home</a>
        </div>
      </main>
    </body>
    </html>
  `);
});

// Страница для создания задач - GET (форма)
app.get('/tasks', (req, res) => {
  res.sendFile(__dirname + '/views/tasks.html');
});

// Страница со списком задач (таблица)
app.get('/tasks/list', async (req, res) => {
  try {
    const tasks = await tasksCollection.find({}).sort({ _id: 1 }).toArray();
    
    let tableHtml = '';

    if (!tasks || tasks.length === 0) {
      tableHtml = `
        <div class="empty-state">
          <p>No tasks found. <a href="/tasks" class="btn-primary">Create your first task</a></p>
        </div>
      `;
    } else {
      const rowsHtml = tasks.map(task => `
        <tr>
          <td>${task._id}</td>
          <td>${task.title}</td>
          <td>${task.description}</td>
          <td>${task.status}</td>
          <td>${task.created_at ? new Date(task.created_at).toLocaleString() : 'N/A'}</td>
        </tr>
      `).join('');

      tableHtml = `
        <table class="tasks-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Description</th>
              <th>Status</th>
              <th>Created At</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
        <div class="table-actions">
          <a href="/tasks" class="btn-primary">Create New Task</a>
        </div>
      `;
    }

    const templatePath = path.join(__dirname, 'views', 'tasks-list.html');
    fs.readFile(templatePath, 'utf8', (readErr, html) => {
      if (readErr) {
        console.error('Error reading tasks-list.html:', readErr.message);
        return res.status(500).send('Internal Server Error');
      }

      const finalHtml = html.replace('{{{TASKS_TABLE}}}', tableHtml);
      res.send(finalHtml);
    });
  } catch (error) {
    console.error('Database error (GET /tasks/list):', error.message);
    return res.status(500).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
              <li><a href="/tasks">Tasks</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 500: Internal Server Error</h2>
            <p>Could not load tasks from the database.</p>
          </div>
        </main>
      </body>
      </html>
    `);
  }
});

// Страница для создания задач - POST (добавление задачи в БД через форму)
app.post('/tasks', async (req, res) => {
  const { title, description, status } = req.body;

  // Валидация: обязательные поля
  if (!title || !description || title.trim() === '' || description.trim() === '') {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 400: Bad Request</h2>
            <p>Please fill in both Title and Description to create a task.</p>
            <a href="/tasks" class="btn-primary">Back to Task Form</a>
          </div>
        </main>
      </body>
      </html>
    `);
  }

  const taskStatus = status || 'pending';

  try {
    const newTask = {
      title: title.trim(),
      description: description.trim(),
      status: taskStatus,
      created_at: new Date()
    };

    const result = await tasksCollection.insertOne(newTask);
    const insertedTask = await tasksCollection.findOne({ _id: result.insertedId });

    // Успешное создание задачи через форму
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Task Created - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="success-message">
            <h2>Task created successfully!</h2>
            <p><strong>ID:</strong> ${insertedTask._id}</p>
            <p><strong>Title:</strong> ${title.trim()}</p>
            <p><strong>Description:</strong> ${description.trim()}</p>
            <p><strong>Status:</strong> ${taskStatus}</p>
            <a href="/tasks" class="btn-primary">Create Another Task</a>
            <a href="/tasks/list" class="btn-secondary">View Tasks List</a>
          </div>
        </main>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('Database error (form /tasks):', error.message);
    return res.status(500).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 500: Internal Server Error</h2>
            <p>Could not save task to the database.</p>
            <a href="/tasks" class="btn-primary">Try Again</a>
          </div>
        </main>
      </body>
      </html>
    `);
  }
});



// Маршрут /search с query параметром q
app.get('/search', (req, res) => {
  const query = req.query.q; // Получаем query параметр q
  
  // ВАЛИДАЦИЯ: Если параметр q отсутствует, возвращаем 400
  if (!query || query.trim() === '') {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 400: Bad Request</h2>
            <p>Missing required query parameter 'q'.</p>
            <p>Usage: <code>/search?q=your_search_term</code></p>
            <a href="/" class="btn-primary">Return to Home</a>
          </div>
        </main>
      </body>
      </html>
    `);
  }
  
  // Если параметр есть, отправляем страницу с результатами поиска
  res.sendFile(__dirname + '/views/search.html');
});

// Маршрут /item/:id с route параметром id
app.get('/item/:id', (req, res) => {
  const itemId = req.params.id; // Получаем route параметр id
  
  // ВАЛИДАЦИЯ: Если параметр id отсутствует, возвращаем 400
  if (!itemId || itemId.trim() === '') {
    return res.status(400).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Error - TaskManager</title>
        <link rel="stylesheet" href="/style.css">
      </head>
      <body>
        <header>
          <nav>
            <div class="logo">
              <h1>TaskManager</h1>
            </div>
            <ul class="nav-links">
              <li><a href="/">Home</a></li>
              <li><a href="/about">About</a></li>
              <li><a href="/contact">Contact</a></li>
            </ul>
          </nav>
        </header>
        <main>
          <div class="error-message">
            <h2>Error 400: Bad Request</h2>
            <p>Missing required route parameter 'id'.</p>
            <p>Usage: <code>/item/:id</code></p>
            <a href="/" class="btn-primary">Return to Home</a>
          </div>
        </main>
      </body>
      </html>
    `);
  }
  
  // Если параметр есть, отправляем страницу с информацией об элементе
  res.sendFile(__dirname + '/views/item.html');
});

// API endpoint /api/info - возвращает JSON
app.get('/api/info', (req, res) => {
  // Возвращаем информацию о проекте в формате JSON
  res.json({
    project: {
      name: 'TaskManager',
      version: '2.0.0',
      description: 'A simple and intuitive web application for task management',
      team: [
        {
          name: 'Turar Nurbauli',
          group: 'SE2425',
          role: 'Developer & Project Manager'
        },
        {
          name: 'Alkhan Almas',
          group: 'SE2425',
          role: 'Developer & UI/UX Designer'
        }
      ],
      technologies: [
        'Node.js',
        'Express.js',
        'MongoDB',
        'HTML5',
        'CSS3',
        'JavaScript'
      ],
      routes: [
        { method: 'GET', path: '/', description: 'Home page' },
        { method: 'GET', path: '/about', description: 'About page' },
        { method: 'GET', path: '/contact', description: 'Contact form page' },
        { method: 'POST', path: '/contact', description: 'Submit contact form' },
        { method: 'GET', path: '/search?q=...', description: 'Search with query parameter' },
        { method: 'GET', path: '/item/:id', description: 'Item details by ID' },
        { method: 'GET', path: '/api/info', description: 'Project information (JSON)' }
      ],
      timestamp: new Date().toISOString()
    }
  });
});

// GET /api/tasks - Получить все задачи (с поддержкой фильтрации, сортировки и проекции)
app.get('/api/tasks', async (req, res) => {
  try {
    // Фильтрация: поддерживаем query параметры для фильтрации
    // Примеры: ?status=pending, ?title=Task, ?status=completed&title=Test
    const filter = {};
    if (req.query.status) {
      filter.status = req.query.status;
    }
    if (req.query.title) {
      filter.title = { $regex: req.query.title, $options: 'i' }; // case-insensitive поиск
    }
    if (req.query.description) {
      filter.description = { $regex: req.query.description, $options: 'i' };
    }

    // Сортировка: поддерживаем query параметры sort и order
    // Примеры: ?sort=created_at&order=desc, ?sort=title&order=asc
    const sortField = req.query.sort || '_id';
    const sortOrder = req.query.order === 'desc' ? -1 : 1;
    const sort = { [sortField]: sortOrder };

    // Проекция: поддерживаем query параметр fields для выбора полей
    // Примеры: ?fields=title,status, ?fields=title,description,created_at
    let projection = {};
    if (req.query.fields) {
      const fields = req.query.fields.split(',');
      fields.forEach(field => {
        projection[field.trim()] = 1;
      });
      // Всегда включаем _id если не указано иное
      if (!projection._id && !req.query.fields.includes('_id')) {
        projection._id = 1;
      }
    }

    // Выполняем запрос с фильтрацией, сортировкой и проекцией
    const tasks = await tasksCollection
      .find(filter)
      .sort(sort)
      .project(Object.keys(projection).length > 0 ? projection : {})
      .toArray();

    res.status(200).json(tasks);
  } catch (error) {
    console.error('Database error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/tasks/:id - Получить одну задачу по id
app.get('/api/tasks/:id', async (req, res) => {
  const id = req.params.id;
  
  // Валидация: проверяем, что id является валидным MongoDB ObjectId
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  
  try {
    const task = await tasksCollection.findOne({ _id: new ObjectId(id) });
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    res.status(200).json(task);
  } catch (error) {
    console.error('Database error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/tasks - Создать новую задачу
app.post('/api/tasks', async (req, res) => {
  const { title, description, status } = req.body;
  
  // Валидация: проверяем наличие обязательных полей
  if (!title || !description) {
    return res.status(400).json({ error: 'Missing required fields: title and description are required' });
  }
  
  // Проверяем, что title и description не пустые строки
  if (title.trim() === '' || description.trim() === '') {
    return res.status(400).json({ error: 'Title and description cannot be empty' });
  }
  
  // Используем переданный status или значение по умолчанию
  const taskStatus = status || 'pending';
  
  try {
    const newTask = {
      title: title.trim(),
      description: description.trim(),
      status: taskStatus,
      created_at: new Date()
    };
    
    const result = await tasksCollection.insertOne(newTask);
    const insertedTask = await tasksCollection.findOne({ _id: result.insertedId });
    
    res.status(201).json(insertedTask);
  } catch (error) {
    console.error('Database error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/tasks/:id - Обновить существующую задачу
app.put('/api/tasks/:id', async (req, res) => {
  const id = req.params.id;
  const { title, description, status } = req.body;
  
  // Валидация: проверяем, что id является валидным MongoDB ObjectId
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  
  // Валидация: проверяем наличие хотя бы одного поля для обновления
  if (!title && !description && !status) {
    return res.status(400).json({ error: 'At least one field (title, description, or status) is required for update' });
  }
  
  try {
    // Проверяем существование задачи
    const existingTask = await tasksCollection.findOne({ _id: new ObjectId(id) });
    
    if (!existingTask) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Формируем объект обновления только для переданных полей
    const updateFields = {};
    
    if (title !== undefined) {
      if (title.trim() === '') {
        return res.status(400).json({ error: 'Title cannot be empty' });
      }
      updateFields.title = title.trim();
    }
    
    if (description !== undefined) {
      if (description.trim() === '') {
        return res.status(400).json({ error: 'Description cannot be empty' });
      }
      updateFields.description = description.trim();
    }
    
    if (status !== undefined) {
      updateFields.status = status;
    }
    
    // Обновляем задачу
    await tasksCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );
    
    // Возвращаем обновленную задачу
    const updatedTask = await tasksCollection.findOne({ _id: new ObjectId(id) });
    res.status(200).json(updatedTask);
  } catch (error) {
    console.error('Database error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/tasks/:id - Удалить задачу по id
app.delete('/api/tasks/:id', async (req, res) => {
  const id = req.params.id;
  
  // Валидация: проверяем, что id является валидным MongoDB ObjectId
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid id' });
  }
  
  try {
    // Проверяем существование задачи
    const task = await tasksCollection.findOne({ _id: new ObjectId(id) });
    
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    
    // Удаляем задачу
    await tasksCollection.deleteOne({ _id: new ObjectId(id) });
    
    res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Database error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ============================================
// 404 HANDLER
// ============================================
// Обработчик 404 для API routes (возвращает JSON) и обычных страниц (возвращает HTML)
app.use((req, res) => {
  // Если запрос к API, возвращаем JSON
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Route not found' });
  }
  
  // Для обычных страниц возвращаем HTML
  res.status(404).sendFile(__dirname + '/views/404.html');
});


// Закрываем подключение к базе данных при завершении процесса
process.on('SIGINT', async () => {
  try {
    if (mongoClient) {
      await mongoClient.close();
      console.log('MongoDB connection closed.');
    }
    process.exit(0);
  } catch (error) {
    console.error('Error closing database:', error.message);
    process.exit(1);
  }
});

// Start server only after DB is connected (production stability)
async function start() {
  await connectToDatabase();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});

