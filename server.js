require("dotenv").config();
const express = require("express");
const path = require("path");
const session = require("express-session");
const fs = require("fs"); // Import the File System module
const appRoutes = require("./routes/appRoutes");

const app = express();
const port = process.env.PORT || 3000;

// --- Create uploads directory if it doesn't exist ---
const uploadsDir = path.join(__dirname, "public/uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// --- Middleware Setup ---
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-secret-key",
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // Set to true if using HTTPS
  }),
);

// --- Routes ---
app.use("/", appRoutes);

// --- Server Start ---
app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
