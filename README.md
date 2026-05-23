# College Bus Transport Management System

A comprehensive web application for managing college bus transportation, built with **Node.js, Express, EJS, MySQL, and TailwindCSS**.

## 📋 Features

- **Admin Dashboard** — Manage buses, drivers, students, routes, payments, and view complaints/emergencies
- **Student Portal** — View assigned buses, routes, stops, track payments, and submit complaints
- **Driver Portal** — Manage assigned routes, view student lists, and report emergencies
- **User Authentication** — Secure login with bcrypt password hashing and session management
- **Payment Tracking** — Approve/manage student payments with status tracking
- **Route Management** — Define bus routes, stops, and assignments
- **File Uploads** — Support for uploading documents and attachments
- **Action Logging** — Track all admin actions for audit purposes
- **Responsive Design** — Mobile-friendly UI using TailwindCSS

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js
- **Template Engine:** EJS
- **Database:** MySQL
- **Authentication:** bcrypt for password hashing
- **Session Management:** express-session
- **File Handling:** multer
- **Styling:** TailwindCSS
- **CSS Processing:** PostCSS, Autoprefixer

## 📦 Installation

### Prerequisites

- **Node.js** (v14 or higher)
- **MySQL** (v5.7 or higher)
- **npm** (comes with Node.js)

### Steps

1. **Clone the repository**

   ```bash
   git clone https://github.com/yourusername/bus-management-app.git
   cd bus-management-app
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Setup environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your database credentials:

   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=college_transport_db
   SESSION_SECRET=your-secret-key
   ```

4. **Create the database**

   ```bash
   mysql -u root -p < database_schema.sql
   ```

   The file `database_schema.sql` is included in this repository and contains all required table definitions.

5. **Start the server**
   ```bash
   npm start
   ```
   The application will run at `http://localhost:3000`

## 🚀 Usage

### First-Time Setup

1. Open `http://localhost:3000/register-admin` in your browser
2. Create the admin account (this can only be done once)
3. Login with your admin credentials
4. Add buses, routes, drivers, and students from the admin dashboard

### User Roles

- **Admin** — Full system access, manage all resources
- **Student** — View personal route, bus, and payment information
- **Driver** — View assigned routes and student lists

## 📁 Project Structure

```
bus-management-app/
├── public/              # Static files (CSS, JS, uploads)
│   ├── css/            # Stylesheets
│   ├── js/             # Frontend JavaScript
│   └── uploads/        # User-uploaded files
├── routes/             # Express route handlers
│   └── appRoutes.js    # Main route definitions
├── views/              # EJS templates
│   ├── pages/          # Page templates
│   └── partials/       # Reusable template components
├── db.js               # Database connection pool
├── server.js           # Express app setup and start
├── package.json        # Dependencies
├── .env.example        # Environment variable template
└── README.md           # This file
```

## 🔧 Configuration

All sensitive configuration is managed via environment variables in `.env`:

```
DB_HOST         # MySQL host
DB_USER         # MySQL user
DB_PASSWORD     # MySQL password
DB_NAME         # MySQL database name
SESSION_SECRET  # Secret key for session encryption
PORT            # Server port (default: 3000)
NODE_ENV        # Environment (development/production)
```

**Never commit `.env` to version control.** Use `.env.example` as a template.

## 📚 Database Schema

The application uses the following main tables:

- **User** — Stores user accounts (admin, student, driver)
- **Student** — Student information and route/bus assignments
- **Driver** — Driver details and license information
- **Bus** — Bus assignments, capacity, route, and driver links
- **Route** — Route start/end points, timing, and distance
- **Stops** — Stops for each route
- **Payment** — Student payment records and proof links
- **PaymentArchive** — Archived payment history
- **complaint** — Student complaint records
- **emergencyreport** — Driver emergency reports
- **ActionLog** — Audit log of admin actions

The included `database_schema.sql` file creates all of these tables with the required columns and foreign keys.

## 🔐 Security Features

- **Password Hashing** — bcrypt with salt rounds (10)
- **Session Management** — Secure session tokens
- **Role-Based Access Control** — Protected routes by user role
- **SQL Injection Protection** — Parameterized queries
- **File Upload Validation** — Restricted upload directory

## 🎨 Styling

The project uses **TailwindCSS** for responsive design. CSS is compiled from `public/css/input.css` to `public/css/style.css`.

To watch and rebuild CSS during development:

```bash
npm run build:css
```

## 🐛 Debugging

Enable detailed logging in `server.js` and route handlers. Console errors will help identify issues with:

- Database connections
- File uploads
- Authentication
- Route handling

## 📝 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📧 Support

For issues or questions, please open an issue on GitHub or contact the development team.

---

**Built with ❤️ for efficient college bus management**
