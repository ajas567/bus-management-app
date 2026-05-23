require("dotenv").config();
const mysql = require("mysql2");

// Create a connection pool instead of a single connection.
// This is the standard for web applications and allows for transactions.
const pool = mysql
  .createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "college_transport_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  })
  .promise();

// Export the pool to be used by other parts of the application
module.exports = pool;
