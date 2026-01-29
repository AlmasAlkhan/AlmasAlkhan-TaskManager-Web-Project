# TaskManager - Full-Stack Web Application

A modern task management web application built with Node.js, Express.js, and MongoDB. This application provides a complete CRUD (Create, Read, Update, Delete) interface for managing tasks through a web interface.

## Features

- ✅ **Full CRUD Operations**: Create, read, update, and delete tasks through a web interface
- 🎨 **Modern UI**: Clean and intuitive user interface
- 📊 **Task Management**: Track tasks with title, description, and status
- 🔄 **Real-time Updates**: Dynamic data loading from MongoDB
- 🚀 **Production Ready**: Configured for deployment to hosting platforms

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla JS)
- **API**: RESTful API endpoints

## Project Structure

```
.
├── server.js              # Main server file
├── package.json           # Dependencies and scripts
├── .env                   # Environment variables (not in git)
├── .gitignore            # Git ignore rules
├── public/               # Static files
│   ├── style.css        # Stylesheet
│   └── app.js           # Frontend JavaScript
└── views/               # HTML templates
    ├── index.html       # Main task management interface
    ├── about.html       # About page
    ├── contact.html     # Contact form
    ├── tasks.html       # Task creation form
    ├── tasks-list.html  # Tasks list view
    └── 404.html         # 404 error page
```

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance like MongoDB Atlas)
- npm or yarn

## Local Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd task-manager-app
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
PORT=3000
MONGO_URI=mongodb://localhost:27017
```

**For MongoDB Atlas (Cloud):**
```env
PORT=3000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/taskmanager?retryWrites=true&w=majority
```

### 4. Start MongoDB

**Local MongoDB:**
Make sure MongoDB is running on your local machine:
```bash
# macOS (if installed via Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
net start MongoDB
```

**Or use MongoDB Atlas** (cloud-hosted MongoDB - recommended for production)

### 5. Run the Application

```bash
npm start
```

The server will start on `http://localhost:3000` (or the port specified in your `.env` file).

## API Endpoints

### Tasks API

- `GET /api/tasks` - Get all tasks
  - Query parameters:
    - `status` - Filter by status (pending, in-progress, completed)
    - `title` - Search by title (case-insensitive)
    - `sort` - Sort field (default: _id)
    - `order` - Sort order (asc/desc, default: asc)
    - `fields` - Comma-separated list of fields to return

- `GET /api/tasks/:id` - Get a single task by ID

- `POST /api/tasks` - Create a new task
  - Body: `{ "title": "string", "description": "string", "status": "pending|in-progress|completed" }`

- `PUT /api/tasks/:id` - Update an existing task
  - Body: `{ "title": "string", "description": "string", "status": "string" }`

- `DELETE /api/tasks/:id` - Delete a task

### Other Routes

- `GET /` - Main task management interface
- `GET /about` - About page
- `GET /contact` - Contact form
- `GET /tasks` - Task creation form
- `GET /tasks/list` - Tasks list view
- `GET /api/info` - Project information (JSON)

## Deployment

## Deployed URL

Public URL (required for defense): **PUT YOUR URL HERE**

Example: `https://your-app-name.onrender.com`

### Environment Variables for Production

When deploying to a hosting platform (Heroku, Railway, Render, etc.), set the following environment variables:

1. **PORT**: Usually set automatically by the hosting platform
2. **MONGO_URI**: Your MongoDB connection string (MongoDB Atlas recommended)

### Deployment Platforms

#### Heroku

1. Install Heroku CLI
2. Login: `heroku login`
3. Create app: `heroku create your-app-name`
4. Set environment variables:
   ```bash
   heroku config:set MONGO_URI=your_mongodb_connection_string
   ```
5. Deploy: `git push heroku main`

#### Railway

1. Connect your GitHub repository
2. Add environment variables in Railway dashboard:
   - `MONGO_URI`: Your MongoDB connection string
3. Railway automatically detects Node.js and deploys

#### Render

1. Create a new Web Service
2. Connect your GitHub repository
3. Set environment variables:
   - `MONGO_URI`: Your MongoDB connection string
4. Deploy

### Important Notes for Deployment

- ✅ Never commit `.env` file to Git (already in `.gitignore`)
- ✅ Use MongoDB Atlas for production database
- ✅ Set `MONGO_URI` in hosting platform's environment variables
- ✅ The application uses `process.env.PORT` for the server port
- ✅ Ensure your MongoDB Atlas IP whitelist includes `0.0.0.0/0` (or your hosting platform's IP)

## Local vs Production (what to explain on defense)

- **Environment variables**
  - **Local**: values live in `.env` (loaded by `dotenv`)
  - **Production**: values are set in hosting platform dashboard (no `.env` file)
- **PORT**
  - **Local**: usually `3000`
  - **Production**: platform provides `process.env.PORT` automatically
- **MongoDB**
  - **Local**: can be `mongodb://localhost:27017`
  - **Production**: should be MongoDB Atlas with `MONGO_URI`
- **Stability**
  - Server starts **only after** MongoDB connects (prevents random 500 errors on cold start)

## Usage

### Creating a Task

1. Navigate to the home page (`/`)
2. Fill in the task form:
   - **Title** (required): Task title
   - **Description** (required): Task description
   - **Status**: Choose from Pending, In Progress, or Completed
3. Click "Create Task"

### Updating a Task

1. Find the task in the table
2. Click the "Edit" button
3. Modify the task details in the form
4. Click "Update Task"

### Deleting a Task

1. Find the task in the table
2. Click the "Delete" button
3. Confirm the deletion

## Database Schema

### Tasks Collection

```javascript
{
  _id: ObjectId,
  title: String (required),
  description: String (required),
  status: String (pending|in-progress|completed),
  created_at: Date
}
```

## Development

### Running in Development Mode

```bash
npm start
```

### Project Dependencies

- `express`: Web framework
- `mongodb`: MongoDB driver

## Team

- **Turar Nurbauli** - Group SE2425 - Developer & Project Manager
- **Alkhan Almas** - Group SE2425 - Developer & UI/UX Designer

## License

ISC

## Support

For issues or questions, please contact the development team or create an issue in the repository.

---

**Last Updated**: January 2026
