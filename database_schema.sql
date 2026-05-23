CREATE DATABASE IF NOT EXISTS `college_transport_db`;
USE `college_transport_db`;

CREATE TABLE `User` (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','student','driver') NOT NULL,
  linked_id INT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Route` (
  route_id INT AUTO_INCREMENT PRIMARY KEY,
  start_point VARCHAR(255) NOT NULL,
  end_point VARCHAR(255) NOT NULL,
  timing VARCHAR(100),
  distance VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Stops` (
  stop_id INT AUTO_INCREMENT PRIMARY KEY,
  route_id INT NOT NULL,
  stop_name VARCHAR(255) NOT NULL,
  FOREIGN KEY (route_id) REFERENCES `Route`(route_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Driver` (
  driver_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  license_no VARCHAR(100),
  phone VARCHAR(50),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Bus` (
  bus_id INT AUTO_INCREMENT PRIMARY KEY,
  bus_no VARCHAR(50) NOT NULL,
  capacity INT,
  driver_id INT NULL,
  route_id INT NULL,
  FOREIGN KEY (driver_id) REFERENCES `Driver`(driver_id) ON DELETE SET NULL,
  FOREIGN KEY (route_id) REFERENCES `Route`(route_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Student` (
  student_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  dept VARCHAR(100),
  year VARCHAR(50),
  contact_no VARCHAR(50),
  route_id INT NULL,
  stop_id INT NULL,
  bus_id INT NULL,
  FOREIGN KEY (route_id) REFERENCES `Route`(route_id) ON DELETE SET NULL,
  FOREIGN KEY (stop_id) REFERENCES `Stops`(stop_id) ON DELETE SET NULL,
  FOREIGN KEY (bus_id) REFERENCES `Bus`(bus_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `Payment` (
  payment_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  status VARCHAR(50) NOT NULL,
  payment_proof_url VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES `Student`(student_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `PaymentArchive` (
  archive_id INT AUTO_INCREMENT PRIMARY KEY,
  payment_id INT NOT NULL,
  student_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  date DATE NOT NULL,
  status VARCHAR(50) NOT NULL,
  payment_proof_url VARCHAR(255),
  archived_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES `Student`(student_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `complaint` (
  complaint_id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  complaint_message TEXT NOT NULL,
  status VARCHAR(50) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES `Student`(student_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `emergencyreport` (
  emergency_id INT AUTO_INCREMENT PRIMARY KEY,
  driver_id INT NOT NULL,
  emergency_message TEXT NOT NULL,
  status VARCHAR(50) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (driver_id) REFERENCES `Driver`(driver_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `ActionLog` (
  action_log_id INT AUTO_INCREMENT PRIMARY KEY,
  action_type VARCHAR(50) NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id INT,
  details TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
