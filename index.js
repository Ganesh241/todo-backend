const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");

const app = express();
const port = process.env.PORT || 3000;
const JWT_SECRET = "Ganesh@12345";

app.use(cors());
app.use(express.json());

// In-memory storage
let users = [];
let todos = [];
let taskCounter = 1;

/* =========================
   AUTH MIDDLEWARE
========================= */
function authMiddleware(req, res, next) {
    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({ error: "Token missing" });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded; // { username }
        next();
    } catch {
        return res.status(401).json({ error: "Invalid token" });
    }
}

/* =========================
   AUTH ROUTES
========================= */

// Signup
app.post("/signup", (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
    }

    const exists = users.find(u => u.username === username);
    if (exists) {
        return res.status(409).json({ error: "User already exists" });
    }

    users.push({ username, password });

    res.status(201).json({ message: "User registered successfully" });
});

// Login
app.post("/login", (req, res) => {
    const { username, password } = req.body;

    const user = users.find(
        u => u.username === username && u.password === password
    );

    if (!user) {
        return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: "1h" });

    res.json({
        message: "Login successful",
        token
    });
});

/* =========================
   TODO ROUTES (PROTECTED)
========================= */

// Create task
app.post("/createTask", authMiddleware, (req, res) => {
    const { title, description, priority } = req.body;

    if (!title || !title.trim()) {
        return res.status(400).json({ error: "Title required" });
    }

    if (!description || !description.trim()) {
        return res.status(400).json({ error: "Description required" });
    }

    const allowed = ["low", "medium", "high"];
    if (!allowed.includes(priority)) {
        return res.status(400).json({ error: "Invalid priority" });
    }

    const task = {
        id: taskCounter++,
        user: req.user.username,
        title: title.trim(),
        description: description.trim(),
        priority,
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    todos.unshift(task);
    res.status(201).json(task);
});

// Get tasks (user-specific)
app.get("/getTasks", authMiddleware, (req, res) => {
    const userTasks = todos.filter(
        t => t.user === req.user.username
    );
    res.json(userTasks);
});

// Update task
app.put("/updateTask/:id", authMiddleware, (req, res) => {
    const id = parseInt(req.params.id);
    const { title, description } = req.body;

    const task = todos.find(
        t => t.id === id && t.user === req.user.username
    );

    if (!task) {
        return res.status(404).json({ error: "Task not found" });
    }

    if (!title || !title.trim()) {
        return res.status(400).json({ error: "Title required" });
    }

    if (!description || !description.trim()) {
        return res.status(400).json({ error: "Description required" });
    }

    task.title = title.trim();
    task.description = description.trim();
    task.updatedAt = new Date().toISOString();

    res.json({ message: "Task updated successfully", task });
});

// Delete task
app.delete("/deleteTask/:id", authMiddleware, (req, res) => {
    const id = parseInt(req.params.id);

    const index = todos.findIndex(
        t => t.id === id && t.user === req.user.username
    );

    if (index === -1) {
        return res.status(404).json({ error: "Task not found" });
    }

    todos.splice(index, 1);
    res.json({ message: "Task deleted successfully" });
});

/* =========================
   SERVER
========================= */
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
