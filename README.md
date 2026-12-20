# LifeFlow

**Plan projects. Finish tasks. Stay in flow.**

LifeFlow is a full-stack project and task management web application. Users sign up, organise their work into projects, break each project into prioritised tasks with due dates, and track progress on a dashboard and an analytics page. It was built as a B.Tech academic project with the MERN stack.

![LifeFlow login](docs/screenshots/login.png)

## Problem Statement and Objective

Students and small teams often juggle assignments, project work and deadlines across notes, chats and spreadsheets, so it is easy to lose track of what is overdue or how far along a project really is.

**Objective:** build a compact, secure web application where a user can manage projects and tasks in one place, see what needs attention first, and measure progress with live, data-driven summaries.

## Key Features

- **Authentication:** register and log in with email and password. Passwords are hashed with bcrypt and sessions use JWT. Every project and task is private to its owner.
- **Projects:** create, edit and delete projects with a status (Planning, Active, Completed, Archived) and a deadline. Each project shows progress calculated from its tasks.
- **Tasks:** create, edit and delete tasks inside a project, with priority (Low, Medium, High, Urgent), status (Todo, In Progress, Completed) and a due date. Overdue tasks are flagged, and a checkbox marks a task done.
- **Filtering:** filter the task list by project, status and priority.
- **Dashboard:** totals, completed, pending and overdue counts, overall completion percentage, upcoming deadlines, recent tasks and per-project progress.
- **Analytics:** completion rate, overdue count, task status and priority charts, and project progress.
- **Responsive UI:** works on desktop and mobile.

## Screenshots

### Dashboard
![Dashboard](docs/screenshots/dashboard.png)

### Projects
![Projects](docs/screenshots/projects.png)

### Tasks
![Tasks](docs/screenshots/tasks.png)

### Analytics
![Analytics](docs/screenshots/analytics.png)

### Mobile
![Mobile dashboard](docs/screenshots/mobile-dashboard.png)

## How to Use

1. **Register or log in.** Create an account from the login page (use "No account? Register"), or sign in if you already have one.
2. **Create a project.** Open **Projects**, choose **New project**, and enter a title, description, status and deadline.
3. **Add tasks.** Open **Tasks**, choose **New task**, and pick the project the task belongs to.
4. **Set priority, status and due date** when creating or editing a task. Use the filters above the list to narrow by project, status or priority.
5. **Update progress.** Tick a task's checkbox to complete it, or use **Edit** to change its status or details. Overdue tasks show a red **Overdue** badge.
6. **Monitor progress on the Dashboard.** See completion percentage, pending and overdue counts, upcoming deadlines and how far each project has progressed.
7. **Review Analytics.** See the completion rate and how tasks are distributed by status and priority.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB (Atlas) with Mongoose |
| Auth | JWT (jsonwebtoken), bcrypt |

## Project Structure

```
LifeFlow/
├── client/                # React + Vite frontend
│   ├── src/               # App, Auth, Dashboard, Projects, Tasks, Analytics, api.js, sync.js, pull.jsx, ui.jsx
│   ├── android/           # Capacitor Android project (wraps the same web build)
│   ├── capacitor.config.json
│   └── vercel.json        # rewrites /api/* to the backend
├── server/                # Express API
│   ├── index.js           # app setup, MongoDB connection, routes, error handler
│   ├── models.js          # User, Project, Task schemas
│   ├── auth.js            # register / login / me and JWT middleware
│   └── resources.js       # projects and tasks CRUD
└── docs/                  # documentation, screenshots/, presentation
```

## Installation and Setup

**Prerequisites:** Node.js 20.19 or newer (required by Vite 8 and Mongoose 9), npm, and a MongoDB database (a free MongoDB Atlas cluster works well).

```bash
git clone <your-repository-url>
cd LifeFlow

cd server && npm install
cd ../client && npm install
```

### Environment variables

Copy `server/.env.example` to `server/.env` and fill in the values:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port (default `5000`) |
| `CLIENT_URL` | Frontend origin allowed by CORS (default `http://localhost:5173`) |
| `MONGODB_URI` | Your MongoDB connection string. The app uses the `lifeflow` database. |
| `JWT_SECRET` | A long random string used to sign tokens |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

If you use MongoDB Atlas, add your current IP address under **Network Access**, or the server will not be able to connect. Never commit `.env`; it is already listed in `.gitignore`.

## Running the Application

Start the backend (the server will only start listening once MongoDB is connected):

```bash
cd server
npm run dev
```

In a second terminal, start the frontend:

```bash
cd client
npm run dev
```

Open **http://localhost:5173**. The Vite dev server proxies `/api` requests to the backend on port 5000. To check the API, visit `http://localhost:5000/api/health`; it should return `{"status":"ok","db":"connected"}`.

To create a production build of the frontend: `cd client && npm run build`.

## Documentation

| Document | Content |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, data flow and database models |
| [docs/API_REFERENCE.md](docs/API_REFERENCE.md) | Every HTTP route, request and response |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Environment variables, commands, testing, Android build |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Vercel layout and redeploy steps |
| [docs/SECURITY.md](docs/SECURITY.md) | Implemented controls, audit findings, risks |
| [docs/LifeFlow_Project_Presentation.pptx](docs/LifeFlow_Project_Presentation.pptx) | Project presentation |

## Limitations and Future Improvements

**Current limitations**

- There are no task dependencies, so blocked tasks are not tracked.
- No password reset, email verification, token refresh or login rate limiting.
- Task filters run in the browser over the full task list, and lists are not paginated.
- Deleting a project also deletes its tasks.
- There is no automated test suite in the repository. See [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md#testing).
- `npm audit` reports 1 high finding in `client/` (`tar`, build tool only). See [docs/SECURITY.md](docs/SECURITY.md).

**Possible improvements**

- Task dependencies and blocked-task indicators.
- Password reset, refresh tokens and rate limiting.
- Server-side filtering and pagination for large task lists.
- Automated API and UI tests, and a deployment pipeline.
- Team sharing and notifications for approaching deadlines.
