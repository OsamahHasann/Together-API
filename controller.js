const express = require("express");
const jwt = require("jsonwebtoken");
const bodyParser = require("body-parser");
const app = express();
const mongoose = require("mongoose");

const user = require("./models/user");

const bcrypt = require("bcryptjs");

// mongodb+srv://together:<db_password>@together.lagsgih.mongodb.net/?appName=Together
mongoose
  .connect(
    "mongodb+srv://together:togetherpassword@together.lagsgih.mongodb.net/?appName=Together"
  )
  .then(() => {
    console.log("the connect successfully");
  })
  .catch((error) => {
    console.log("error", error);
  });

// app.use(express.json());
app.use(bodyParser.json());

const JWT_SECRET = "your-jwt-secret-key";

// Sample user database
// const users = [
//   { id: 1, username: "user1", password: "password1", role: "admin" },
// ];

// ======= Registerion with token ======
app.post("/register", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    // 1. التأكد من أن المستخدم ليس موجوداً مسبقاً
    const userExists = await user.findOne({ username });
    if (userExists) {
      return res.status(400).json({ message: "the user already exit" });
    }

    //Hashing the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // create new user
    const newuser = new user({
      username,
      password: hashedPassword, // نخزن الكلمة المشفرة فقط!
      role: role || "user",
    });

    await newuser.save();

    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
    };
    
    // Sign token
  const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });

    res.status(201).json({ message: "registerion successfuly ", token });
  } catch (error) {
    res
      .status(500)
      .json({ message: "done error in registerion ", error: `${error}` });
  }
});
// ======= // Registerion  with token// ======

// ============ Login whth token =========
app.post("/login", async (req, res) => {
  const { username, password } = req.body; // Find user

  const userExists = await user.findOne({ username });
  let isMatch;
  if (userExists) {
    // نقارن الكلمة المدخلة مع المشفرة في القاعدة
    isMatch = await bcrypt.compare(password, userExists.password);
  }

  if (isMatch) {
    // Create payload for JWT
    const payload = {
      id: user.id,
      username: user.username,
      role: user.role,
    }; // Sign token

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "1h" });

    res.json({ message: "Login successful", token });
  }
});
// ============  // Login whth token  //=========

// Middleware for JWT verification
const authenticateJWT = (req, res, next) => {
  // Get auth header - The Authorization header is commonly used to send authentication tokens
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ message: "Authorization header missing" });
  }

  // Extract token from "Bearer <token>"

  const token = authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token missing" });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET); // Attach user to request

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};

// Protected route
app.get("/profile", authenticateJWT, (req, res) => {
  res.json({ message: "Profile accessed", user: req.user });
});

// Role-based route
app.get("/admin", authenticateJWT, (req, res) => {
  // Check if user has admin role
  if (req.user.role !== "admin") {
    return res
      .status(403)
      .json({ message: "Access denied: admin role required" });
  }

  res.json({ message: "Admin panel accessed" });
});

// Start server
app.listen(8080, () => {
  console.log("Server running on port 8080");
});
