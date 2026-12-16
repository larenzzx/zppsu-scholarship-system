# Web-based Scholarship Profiling and Reporting System with Integrated Decision Support

## 📖 Description and Purpose
This system is designed to streamline the profiling and reporting of scholarship applicants and recipients. It includes an integrated Decision Support System to assist administrators and decision-makers in evaluating applications efficiently, ensuring fairness, and managing scholarship data effectively.

## 💻 System Requirements
Before installing and running the system, please ensure your machine meets the following requirements:
* **Node.js**: Version 18.0 or higher (Required to run the frontend and backend).
* **PostgreSQL**: A running instance of PostgreSQL for the database.
* **Git**: (Optional) For cloning the repository.
* **Web Browser**: A modern web browser (Google Chrome, Mozilla Firefox, Microsoft Edge, etc.).

## 🚀 Installation and running

Follow **[LOCAL_SETUP_GUIDE.md](LOCAL_SETUP_GUIDE.md)**: install Node.js and PostgreSQL, create `server/.env`, prepare the database with the demo data, then start everything by double-clicking **`start-zppsu.bat`** and open http://localhost:5173.

Admin sign-in: `admin@zppsu.edu.ph` / `Admin123!`. The final-defense walkthrough is in [docs/demo-setup.md](docs/demo-setup.md).

## 🛠️ Technology Stack
* **Frontend**: React.js, Vite, Tailwind CSS, shadcn/ui
* **Backend**: Node.js, Express.js, TypeScript
* **Database**: PostgreSQL, Prisma ORM
