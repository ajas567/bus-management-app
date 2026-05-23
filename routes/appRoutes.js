const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcrypt");
const multer = require("multer");
const path = require("path");

// --- Multer Setup for File Uploads ---
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

// --- AUTHENTICATION MIDDLEWARE ---
const checkAuth = (role) => (req, res, next) => {
  if (req.session.user && req.session.user.role === role) {
    res.locals.user = req.session.user;
    return next();
  }
  res.redirect("/login");
};

const checkAnyAuth = (req, res, next) => {
  if (req.session.user) {
    res.locals.user = req.session.user;
    return next();
  }
  res.redirect("/login");
};

// --- HELPER & SETUP MIDDLEWARE ---

const logAction = async (action_type, table_name, record_id, details = "") => {
  try {
    await db.query(
      "INSERT INTO ActionLog (action_type, table_name, record_id, details) VALUES (?, ?, ?, ?)",
      [action_type, table_name, record_id, details],
    );
  } catch (err) {
    console.error("Failed to log action:", err);
  }
};

const setActive = (activePage) => (req, res, next) => {
  res.locals.active = activePage;
  res.locals.path = req.path;
  next();
};

// --- PUBLIC ROUTES (No Login Required) ---

// GET route for the login page.
router.get("/login", (req, res) => {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("pages/login", { title: "Login", errorMessage: null });
});

// POST route to handle login form submission.
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const [users] = await db.query("SELECT * FROM User WHERE username = ?", [
      username,
    ]);
    if (users.length === 0) {
      return res.render("pages/login", {
        title: "Login",
        errorMessage: "Invalid username or password.",
      });
    }
    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.render("pages/login", {
        title: "Login",
        errorMessage: "Invalid username or password.",
      });
    }

    req.session.user = {
      id: user.user_id,
      username: user.username,
      role: user.role,
      linked_id: user.linked_id,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// GET route for the student/driver registration page
router.get("/register", (req, res) => {
  if (req.session.user) {
    return res.redirect("/");
  }
  res.render("pages/register", { title: "Register", errorMessage: null });
});

// POST route to handle student/driver registration form submission
router.post("/register", async (req, res) => {
  const { username, password, role, linked_id } = req.body;
  try {
    const [existingUser] = await db.query(
      "SELECT * FROM User WHERE username = ?",
      [username],
    );
    if (existingUser.length > 0) {
      return res.render("pages/register", {
        title: "Register",
        errorMessage: "Username already taken.",
      });
    }

    if (role === "student") {
      const [student] = await db.query(
        "SELECT * FROM Student WHERE student_id = ?",
        [linked_id],
      );
      if (student.length === 0)
        return res.render("pages/register", {
          title: "Register",
          errorMessage: "Invalid Student ID.",
        });
    } else if (role === "driver") {
      const [driver] = await db.query(
        "SELECT * FROM Driver WHERE driver_id = ?",
        [linked_id],
      );
      if (driver.length === 0)
        return res.render("pages/register", {
          title: "Register",
          errorMessage: "Invalid Driver ID.",
        });
    }
    const [linkedUser] = await db.query(
      "SELECT * FROM User WHERE linked_id = ? AND role = ?",
      [linked_id, role],
    );
    if (linkedUser.length > 0) {
      return res.render("pages/register", {
        title: "Register",
        errorMessage: "This ID is already linked to an account.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      "INSERT INTO User (username, password, role, linked_id) VALUES (?, ?, ?, ?)",
      [username, hashedPassword, role, linked_id],
    );

    req.session.user = {
      id: result.insertId,
      username: username,
      role: role,
      linked_id: linked_id,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// --- ONE-TIME ADMIN REGISTRATION ---
router.get("/register-admin", async (req, res) => {
  try {
    const [admins] = await db.query("SELECT * FROM User WHERE role = 'admin'");
    if (admins.length > 0) {
      return res
        .status(403)
        .send(
          "😂 Nice try! But we already have an admin bossing people around",
        );
    }
    res.render("pages/admin-register", {
      title: "Create Admin Account",
      errorMessage: null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.post("/register-admin", async (req, res) => {
  try {
    const [admins] = await db.query("SELECT * FROM User WHERE role = 'admin'");
    if (admins.length > 0) {
      return res.status(403).send("Admin account already exists.");
    }

    const { username, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      "INSERT INTO User (username, password, role) VALUES (?, ?, 'admin')",
      [username, hashedPassword],
    );

    req.session.user = {
      id: result.insertId,
      username: username,
      role: "admin",
      linked_id: null,
    };
    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.get("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.redirect("/");
    }
    res.clearCookie("connect.sid");
    res.redirect("/login");
  });
});

// --- UNIVERSAL DASHBOARD ROUTE ---
router.get("/", checkAnyAuth, (req, res) => {
  switch (req.session.user.role) {
    case "admin":
      res.redirect("/admin/dashboard");
      break;
    case "student":
      res.redirect("/student/dashboard");
      break;
    case "driver":
      res.redirect("/driver/dashboard");
      break;
    default:
      res.redirect("/login");
  }
});

// --- PROTECTED ROUTES ---

// API Route to get stops for a specific route.
router.get("/api/stops/:route_id", checkAnyAuth, async (req, res) => {
  try {
    const [stops] = await db.query(
      "SELECT stop_id, stop_name FROM Stops WHERE route_id = ? ORDER BY stop_name",
      [req.params.route_id],
    );
    res.json(stops);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server Error" });
  }
});

// --- ADMIN ROUTES ---

router.get(
  "/admin/dashboard",
  checkAuth("admin"),
  setActive("dashboard"),
  async (req, res) => {
    try {
      const [studentCount] = await db.query(
        "SELECT COUNT(*) as count FROM Student",
      );
      const [busCount] = await db.query("SELECT COUNT(*) as count FROM Bus");
      const [pendingPayments] = await db.query(
        "SELECT COUNT(*) as count FROM Payment WHERE status = 'Pending Approval'",
      );
      res.render("pages/dashboard", {
        title: "Admin Dashboard",
        stats: {
          students: studentCount[0].count,
          buses: busCount[0].count,
          pending: pendingPayments[0].count,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/information",
  checkAuth("admin"),
  setActive("information"),
  (req, res) => {
    res.render("pages/information", { title: "Bus Information" });
  },
);

// Admin Student Management
router.get(
  "/students",
  checkAuth("admin"),
  setActive("students"),
  async (req, res) => {
    try {
      const [students] = await db.query(`
            SELECT s.student_id, s.name, s.dept, s.year, s.contact_no, st.stop_name, b.bus_no
            FROM Student s
            LEFT JOIN Stops st ON s.stop_id = st.stop_id
            LEFT JOIN Bus b ON s.bus_id = b.bus_id
            ORDER BY s.name
        `);
      const [departments] = await db.query(
        "SELECT DISTINCT dept FROM Student ORDER BY dept",
      );
      const [years] = await db.query(
        "SELECT DISTINCT year FROM Student ORDER BY year",
      );
      const [buses] = await db.query(
        "SELECT bus_id, bus_no FROM Bus ORDER BY bus_no",
      );
      res.render("pages/students", {
        title: "Students",
        students,
        filters: {
          departments: departments.map((d) => d.dept),
          years: years.map((y) => y.year),
          buses,
        },
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/students/add",
  checkAuth("admin"),
  setActive("students"),
  async (req, res) => {
    try {
      const [routes] = await db.query(
        "SELECT route_id, start_point, end_point FROM Route ORDER BY start_point",
      );
      res.render("pages/add-student", { title: "Add Student", routes });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/students/add", checkAuth("admin"), async (req, res) => {
  try {
    const { name, dept, year, contact_no, route_id, stop_id } = req.body;
    const [bus] = await db.query("SELECT bus_id FROM Bus WHERE route_id = ?", [
      route_id,
    ]);
    const bus_id = bus.length > 0 ? bus[0].bus_id : null;
    const [result] = await db.query(
      "INSERT INTO Student (name, dept, year, contact_no, route_id, stop_id, bus_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [name, dept, year, contact_no, route_id, stop_id, bus_id],
    );
    await logAction(
      "INSERT",
      "Student",
      result.insertId,
      `Admin added student: ${name}`,
    );
    res.redirect("/students");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.get(
  "/students/edit/:id",
  checkAuth("admin"),
  setActive("students"),
  async (req, res) => {
    try {
      const [student] = await db.query(
        "SELECT * FROM Student WHERE student_id = ?",
        [req.params.id],
      );
      if (student.length === 0)
        return res.status(404).send("Student not found.");
      const [routes] = await db.query(
        "SELECT route_id, start_point, end_point FROM Route ORDER BY start_point",
      );
      const [stops] = await db.query(
        "SELECT stop_id, stop_name FROM Stops WHERE route_id = ?",
        [student[0].route_id],
      );
      res.render("pages/edit-student", {
        title: "Edit Student",
        student: student[0],
        routes,
        stops,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/students/edit/:id", checkAuth("admin"), async (req, res) => {
  try {
    const { name, dept, year, contact_no, route_id, stop_id } = req.body;
    const [bus] = await db.query("SELECT bus_id FROM Bus WHERE route_id = ?", [
      route_id,
    ]);
    const bus_id = bus.length > 0 ? bus[0].bus_id : null;
    await db.query(
      "UPDATE Student SET name = ?, dept = ?, year = ?, contact_no = ?, route_id = ?, stop_id = ?, bus_id = ? WHERE student_id = ?",
      [name, dept, year, contact_no, route_id, stop_id, bus_id, req.params.id],
    );
    await logAction(
      "UPDATE",
      "Student",
      req.params.id,
      `Admin updated student: ${name}`,
    );
    res.redirect("/students");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.post("/students/delete/:id", checkAuth("admin"), async (req, res) => {
  const studentId = req.params.id;
  try {
    await db.query("DELETE FROM Payment WHERE student_id = ?", [studentId]);
    await db.query("DELETE FROM Student WHERE student_id = ?", [studentId]);
    await logAction(
      "DELETE",
      "Student",
      studentId,
      `Admin deleted student and their payments.`,
    );
    res.redirect("/students");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// Admin Bus Management
router.get(
  "/buses",
  checkAuth("admin"),
  setActive("buses"),
  async (req, res) => {
    try {
      const [buses] = await db.query(`
            SELECT b.bus_id, b.bus_no, b.capacity, d.name as driver_name, r.start_point, r.end_point
            FROM Bus b
            LEFT JOIN Driver d ON b.driver_id = d.driver_id
            LEFT JOIN Route r ON b.route_id = r.route_id
            ORDER BY b.bus_no
        `);
      res.render("pages/buses", { title: "Buses", buses });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/buses/add",
  checkAuth("admin"),
  setActive("buses"),
  async (req, res) => {
    try {
      const [drivers] = await db.query("SELECT driver_id, name FROM Driver");
      const [routes] = await db.query(
        "SELECT route_id, start_point, end_point FROM Route",
      );
      res.render("pages/add-bus", {
        title: "Add Bus",
        drivers,
        routes,
        formData: {},
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post(
  "/buses/add",
  checkAuth("admin"),
  setActive("buses"),
  async (req, res) => {
    const formData = req.body;
    try {
      const { bus_no, capacity, driver_id, route_id } = formData;
      const [result] = await db.query(
        "INSERT INTO Bus (bus_no, capacity, driver_id, route_id) VALUES (?, ?, ?, ?)",
        [bus_no, capacity, driver_id, route_id],
      );
      const newBusId = result.insertId;
      if (route_id && newBusId) {
        await db.query(
          "UPDATE Student SET bus_id = ? WHERE route_id = ? AND bus_id IS NULL",
          [newBusId, route_id],
        );
      }
      await logAction("INSERT", "Bus", newBusId, `Admin added bus: ${bus_no}`);
      res.redirect("/buses");
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") {
        const [drivers] = await db.query("SELECT driver_id, name FROM Driver");
        const [routes] = await db.query(
          "SELECT route_id, start_point, end_point FROM Route",
        );
        res.render("pages/add-bus", {
          title: "Add Bus",
          drivers,
          routes,
          formData,
          errorMessage:
            "This route already has a bus assigned to it. Please choose another route.",
        });
      } else {
        console.error(err);
        res.status(500).send("Server Error");
      }
    }
  },
);

router.get(
  "/buses/edit/:id",
  checkAuth("admin"),
  setActive("buses"),
  async (req, res) => {
    try {
      const [bus] = await db.query("SELECT * FROM Bus WHERE bus_id = ?", [
        req.params.id,
      ]);
      if (bus.length === 0) return res.status(404).send("Bus not found.");
      const [drivers] = await db.query("SELECT driver_id, name FROM Driver");
      const [routes] = await db.query(
        "SELECT route_id, start_point, end_point FROM Route",
      );
      res.render("pages/edit-bus", {
        title: "Edit Bus",
        bus: bus[0],
        drivers,
        routes,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post(
  "/buses/edit/:id",
  checkAuth("admin"),
  setActive("buses"),
  async (req, res) => {
    const busId = req.params.id;
    const formData = req.body;
    try {
      const { bus_no, capacity, driver_id, route_id } = formData;
      await db.query("UPDATE Student SET bus_id = NULL WHERE bus_id = ?", [
        busId,
      ]);
      await db.query(
        "UPDATE Bus SET bus_no = ?, capacity = ?, driver_id = ?, route_id = ? WHERE bus_id = ?",
        [bus_no, capacity, driver_id, route_id, busId],
      );
      if (route_id) {
        await db.query(
          "UPDATE Student SET bus_id = ? WHERE route_id = ? AND bus_id IS NULL",
          [busId, route_id],
        );
      }
      await logAction("UPDATE", "Bus", busId, `Admin updated bus: ${bus_no}`);
      res.redirect("/buses");
    } catch (err) {
      if (err.code === "ER_DUP_ENTRY") {
        const [bus] = await db.query("SELECT * FROM Bus WHERE bus_id = ?", [
          busId,
        ]);
        const [drivers] = await db.query("SELECT driver_id, name FROM Driver");
        const [routes] = await db.query(
          "SELECT route_id, start_point, end_point FROM Route",
        );
        res.render("pages/edit-bus", {
          title: "Edit Bus",
          bus: bus[0],
          drivers,
          routes,
          errorMessage:
            "This route already has a bus assigned to it. Please choose another route.",
        });
      } else {
        console.error(err);
        res.status(500).send("Server Error");
      }
    }
  },
);

router.post("/buses/delete/:id", checkAuth("admin"), async (req, res) => {
  try {
    const busId = req.params.id;
    await db.query("UPDATE Student SET bus_id = NULL WHERE bus_id = ?", [
      busId,
    ]);
    await db.query("DELETE FROM Bus WHERE bus_id = ?", [busId]);
    await logAction("DELETE", "Bus", busId, `Admin deleted bus.`);
    res.redirect("/buses");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// Admin Route Management
router.get(
  "/routes",
  checkAuth("admin"),
  setActive("routes"),
  async (req, res) => {
    try {
      const [routes] = await db.query(
        "SELECT * FROM Route ORDER BY start_point",
      );
      const [stops] = await db.query("SELECT * FROM Stops");
      const routesWithStops = routes.map((route) => ({
        ...route,
        stops: stops.filter((stop) => stop.route_id === route.route_id),
      }));
      res.render("pages/routes", { title: "Routes", routes: routesWithStops });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/routes/add",
  checkAuth("admin"),
  setActive("routes"),
  (req, res) => {
    res.render("pages/add-route", { title: "Add New Route" });
  },
);

router.post("/routes/add", checkAuth("admin"), async (req, res) => {
  const { start_point, end_point, timing, distance, stops } = req.body;
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.query(
      "INSERT INTO Route (start_point, end_point, timing, distance) VALUES (?, ?, ?, ?)",
      [start_point, end_point, timing, distance],
    );
    const newRouteId = result.insertId;
    if (stops && stops.trim()) {
      const stopNames = stops
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s);
      const stopValues = stopNames.map((name) => [newRouteId, name]);
      await connection.query(
        "INSERT INTO Stops (route_id, stop_name) VALUES ?",
        [stopValues],
      );
    }
    await connection.commit();
    await logAction(
      "INSERT",
      "Route",
      newRouteId,
      `Admin added route: ${start_point}`,
    );
    res.redirect("/routes");
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    res.status(500).send("Server Error");
  } finally {
    if (connection) connection.release();
  }
});

router.get(
  "/routes/edit/:id",
  checkAuth("admin"),
  setActive("routes"),
  async (req, res) => {
    try {
      const [route] = await db.query("SELECT * FROM Route WHERE route_id = ?", [
        req.params.id,
      ]);
      if (route.length === 0) return res.status(404).send("Route not found.");
      const [stops] = await db.query(
        "SELECT stop_name FROM Stops WHERE route_id = ?",
        [req.params.id],
      );
      const stopNames = stops.map((s) => s.stop_name).join(", ");
      res.render("pages/edit-route", {
        title: "Edit Route",
        route: route[0],
        stops: stopNames,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/routes/edit/:id", checkAuth("admin"), async (req, res) => {
  const routeId = req.params.id;
  const { start_point, end_point, timing, distance, stops } = req.body;
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    await connection.query(
      "UPDATE Route SET start_point = ?, end_point = ?, timing = ?, distance = ? WHERE route_id = ?",
      [start_point, end_point, timing, distance, routeId],
    );
    await connection.query("DELETE FROM Stops WHERE route_id = ?", [routeId]);
    if (stops && stops.trim()) {
      const stopNames = stops
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s);
      const stopValues = stopNames.map((name) => [routeId, name]);
      await connection.query(
        "INSERT INTO Stops (route_id, stop_name) VALUES ?",
        [stopValues],
      );
    }
    await connection.commit();
    await logAction(
      "UPDATE",
      "Route",
      routeId,
      `Admin updated route: ${start_point}`,
    );
    res.redirect("/routes");
  } catch (err) {
    if (connection) await connection.rollback();
    console.error(err);
    res.status(500).send("Server Error");
  } finally {
    if (connection) connection.release();
  }
});

router.post("/routes/delete/:id", checkAuth("admin"), async (req, res) => {
  try {
    const routeId = req.params.id;
    await db.query(
      "UPDATE Student SET route_id = NULL, bus_id = NULL, stop_id = NULL WHERE route_id = ?",
      [routeId],
    );
    await db.query("UPDATE Bus SET route_id = NULL WHERE route_id = ?", [
      routeId,
    ]);
    await db.query("DELETE FROM Stops WHERE route_id = ?", [routeId]);
    await db.query("DELETE FROM Route WHERE route_id = ?", [routeId]);
    await logAction("DELETE", "Route", routeId, `Admin deleted route.`);
    res.redirect("/routes");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// Admin Driver Management
router.get(
  "/drivers",
  checkAuth("admin"),
  setActive("drivers"),
  async (req, res) => {
    try {
      const [drivers] = await db.query("SELECT * FROM Driver ORDER BY name");
      res.render("pages/drivers", { title: "Drivers", drivers });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/drivers/add",
  checkAuth("admin"),
  setActive("drivers"),
  (req, res) => {
    res.render("pages/add-driver", { title: "Add New Driver" });
  },
);

router.post("/drivers/add", checkAuth("admin"), async (req, res) => {
  try {
    const { name, license_no, phone } = req.body;
    const [result] = await db.query(
      "INSERT INTO Driver (name, license_no, phone) VALUES (?, ?, ?)",
      [name, license_no, phone],
    );
    await logAction(
      "INSERT",
      "Driver",
      result.insertId,
      `Admin added driver: ${name}`,
    );
    res.redirect("/drivers");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.get(
  "/drivers/edit/:id",
  checkAuth("admin"),
  setActive("drivers"),
  async (req, res) => {
    try {
      const [driver] = await db.query(
        "SELECT * FROM Driver WHERE driver_id = ?",
        [req.params.id],
      );
      if (driver.length === 0) return res.status(404).send("Driver not found.");
      res.render("pages/edit-driver", {
        title: "Edit Driver",
        driver: driver[0],
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/drivers/edit/:id", checkAuth("admin"), async (req, res) => {
  try {
    const { name, license_no, phone } = req.body;
    await db.query(
      "UPDATE Driver SET name = ?, license_no = ?, phone = ? WHERE driver_id = ?",
      [name, license_no, phone, req.params.id],
    );
    await logAction(
      "UPDATE",
      "Driver",
      req.params.id,
      `Admin updated driver: ${name}`,
    );
    res.redirect("/drivers");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

router.post("/drivers/delete/:id", checkAuth("admin"), async (req, res) => {
  try {
    const driverId = req.params.id;
    await db.query("UPDATE Bus SET driver_id = NULL WHERE driver_id = ?", [
      driverId,
    ]);
    await db.query("DELETE FROM Driver WHERE driver_id = ?", [driverId]);
    await logAction("DELETE", "Driver", driverId, `Admin deleted driver.`);
    res.redirect("/drivers");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// Admin Payment Management
router.get(
  "/payments",
  checkAuth("admin"),
  setActive("payments"),
  async (req, res) => {
    try {
      const [payments] = await db.query(`
            SELECT p.*, s.name as student_name
            FROM Payment p
            LEFT JOIN Student s ON p.student_id = s.student_id
            ORDER BY p.date DESC
        `);
      res.render("pages/payments", { title: "Payments", payments });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post(
  "/admin/payments/approve/:id",
  checkAuth("admin"),
  async (req, res) => {
    try {
      await db.query(
        "UPDATE Payment SET status = 'Paid' WHERE payment_id = ?",
        [req.params.id],
      );
      await logAction(
        "UPDATE",
        "Payment",
        req.params.id,
        "Admin approved payment",
      );
      res.redirect("/payments");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/payments/archive", checkAuth("admin"), async (req, res) => {
  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();
    const [pending] = await connection.query(
      "SELECT COUNT(*) as count FROM Payment WHERE status = 'Pending' OR status = 'Pending Approval'",
    );
    if (pending[0].count > 0) {
      throw new Error("Cannot archive while payments are pending approval.");
    }
    await connection.query(`
      INSERT INTO PaymentArchive (payment_id, student_id, amount, date, status, payment_proof_url)
      SELECT payment_id, student_id, amount, date, status, payment_proof_url FROM Payment
    `);
    await connection.query("DELETE FROM Payment");
    await connection.commit();
    await logAction(
      "ARCHIVE",
      "Payment",
      null,
      "Admin archived all semester payments.",
    );
    res.redirect("/payments");
  } catch (err) {
    if (connection) await connection.rollback();
    console.error("Archival Error:", err);
    res
      .status(500)
      .send(
        "Server Error during archival process. Check server logs for details.",
      );
  } finally {
    if (connection) connection.release();
  }
});

router.get(
  "/archives",
  checkAuth("admin"),
  setActive("archives"),
  async (req, res) => {
    try {
      const [archives] = await db.query(`
      SELECT pa.*, s.name as student_name 
      FROM PaymentArchive pa 
      LEFT JOIN Student s ON pa.student_id = s.student_id
      ORDER BY pa.archived_at DESC, pa.date DESC
    `);
      const groupedArchives = archives.reduce((acc, record) => {
        const date = new Date(record.archived_at).toLocaleDateString();
        if (!acc[date]) {
          acc[date] = [];
        }
        acc[date].push(record);
        return acc;
      }, {});
      res.render("pages/archives", {
        title: "Payment Archives",
        archives: groupedArchives,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

// --- STUDENT ROUTES ---

router.get(
  "/student/dashboard",
  checkAuth("student"),
  setActive("my-dashboard"),
  async (req, res) => {
    try {
      const studentId = req.session.user.linked_id;
      const [studentDetails] = await db.query(
        `
            SELECT s.*, r.start_point, r.end_point, st.stop_name, b.bus_no 
            FROM Student s 
            LEFT JOIN Route r ON s.route_id = r.route_id
            LEFT JOIN Stops st ON s.stop_id = st.stop_id
            LEFT JOIN Bus b ON s.bus_id = b.bus_id
            WHERE s.student_id = ?
        `,
        [studentId],
      );

      const [payments] = await db.query(
        "SELECT * FROM Payment WHERE student_id = ? ORDER BY date DESC",
        [studentId],
      );

      res.render("pages/student_dashboard", {
        title: "Student Dashboard",
        student: studentDetails[0],
        payments,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post(
  "/student/payment",
  checkAuth("student"),
  upload.single("payment_proof"),
  async (req, res) => {
    try {
      const { amount, date } = req.body;
      const studentId = req.session.user.linked_id;
      const proofUrl = req.file ? `uploads/${req.file.filename}` : null;

      await db.query(
        "INSERT INTO Payment (student_id, amount, date, status, payment_proof_url) VALUES (?, ?, ?, 'Pending Approval', ?)",
        [studentId, amount, date, proofUrl],
      );
      res.redirect("/student/dashboard");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/student/complaint", checkAuth("student"), async (req, res) => {
  try {
    const { complaint_message } = req.body;
    const studentId = req.session.user.linked_id;
    await db.query(
      "INSERT INTO complaint (student_id, complaint_message, status) VALUES (?, ?, 'Pending')",
      [studentId, complaint_message],
    );
    res.redirect("/student/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// --- DRIVER ROUTES ---

router.get(
  "/driver/dashboard",
  checkAuth("driver"),
  setActive("my-dashboard"),
  async (req, res) => {
    try {
      const driverId = req.session.user.linked_id;
      const [busDetails] = await db.query(
        `
            SELECT b.*, r.start_point, r.end_point 
            FROM Bus b 
            JOIN Route r ON b.route_id = r.route_id
            WHERE b.driver_id = ?
        `,
        [driverId],
      );

      let students = [];
      if (busDetails.length > 0) {
        const [studentList] = await db.query(
          `
                SELECT s.name, s.dept, s.year, st.stop_name, s.contact_no
                FROM Student s 
                JOIN Stops st ON s.stop_id = st.stop_id
                WHERE s.bus_id = ? 
                ORDER BY st.stop_name, s.name
            `,
          [busDetails[0].bus_id],
        );
        students = studentList;
      }

      res.render("pages/driver_dashboard", {
        title: "Driver Dashboard",
        bus: busDetails.length > 0 ? busDetails[0] : null,
        students,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.post("/driver/emergency", checkAuth("driver"), async (req, res) => {
  try {
    const { emergency_message } = req.body;
    const driverId = req.session.user.linked_id;
    await db.query(
      "INSERT INTO emergencyreport (driver_id, emergency_message, status) VALUES (?, ?, 'Pending')",
      [driverId, emergency_message],
    );
    res.redirect("/driver/dashboard");
  } catch (err) {
    console.error(err);
    res.status(500).send("Server Error");
  }
});

// --- ADMIN COMPLAINTS & EMERGENCIES ---
router.get(
  "/admin/complaints",
  checkAuth("admin"),
  setActive("complaints"),
  async (req, res) => {
    try {
      const [complaints] = await db.query(`
            SELECT c.*, s.name as student_name 
            FROM complaint c
            JOIN Student s ON c.student_id = s.student_id
            ORDER BY c.created_at DESC
        `);
      res.render("pages/admin_complaints", {
        title: "Student Complaints",
        complaints,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);
router.post(
  "/admin/complaints/resolve/:id",
  checkAuth("admin"),
  async (req, res) => {
    try {
      await db.query(
        "UPDATE complaint SET status = 'Resolved' WHERE complaint_id = ?",
        [req.params.id],
      );
      await logAction(
        "UPDATE",
        "complaint",
        req.params.id,
        "Resolved complaint",
      );
      res.redirect("/admin/complaints");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);
router.post(
  "/admin/complaints/delete/:id",
  checkAuth("admin"),
  async (req, res) => {
    try {
      await db.query("DELETE FROM complaint WHERE complaint_id = ?", [
        req.params.id,
      ]);
      await logAction(
        "DELETE",
        "complaint",
        req.params.id,
        "Deleted complaint",
      );
      res.redirect("/admin/complaints");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

router.get(
  "/admin/emergencies",
  checkAuth("admin"),
  setActive("emergencies"),
  async (req, res) => {
    try {
      const [emergencies] = await db.query(`
            SELECT e.*, d.name as driver_name, b.bus_no
            FROM emergencyreport e
            JOIN Driver d ON e.driver_id = d.driver_id
            LEFT JOIN Bus b ON d.driver_id = b.driver_id
            ORDER BY e.created_at DESC
        `);
      res.render("pages/admin_emergencies", {
        title: "Emergency Reports",
        emergencies,
      });
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);
router.post(
  "/admin/emergencies/resolve/:id",
  checkAuth("admin"),
  async (req, res) => {
    try {
      await db.query(
        "UPDATE emergencyreport SET status = 'Resolved' WHERE emergency_id = ?",
        [req.params.id],
      );
      await logAction(
        "UPDATE",
        "emergencyreport",
        req.params.id,
        "Resolved emergency",
      );
      res.redirect("/admin/emergencies");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);
router.post(
  "/admin/emergencies/delete/:id",
  checkAuth("admin"),
  async (req, res) => {
    try {
      await db.query("DELETE FROM emergencyreport WHERE emergency_id = ?", [
        req.params.id,
      ]);
      await logAction(
        "DELETE",
        "emergencyreport",
        req.params.id,
        "Deleted emergency report",
      );
      res.redirect("/admin/emergencies");
    } catch (err) {
      console.error(err);
      res.status(500).send("Server Error");
    }
  },
);

module.exports = router;
