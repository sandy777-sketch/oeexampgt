const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDB() {
    console.log('Connecting to MySQL to initialize database...');
    // Connect without database selected first
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: process.env.DB_PORT,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
    });

    try {
        console.log(`Creating database ${process.env.DB_NAME} if not exists...`);
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`;`);
        await connection.query(`USE \`${process.env.DB_NAME}\`;`);

        console.log('Creating Users table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('admin', 'student') DEFAULT 'student',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log('Creating Exams table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Exams (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                duration_minutes INT NOT NULL,
                pass_marks INT NOT NULL,
                start_time DATETIME,
                end_time DATETIME,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log('Creating Questions table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Questions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                exam_id INT,
                question_text TEXT NOT NULL,
                option_a VARCHAR(255) NOT NULL,
                option_b VARCHAR(255) NOT NULL,
                option_c VARCHAR(255) NOT NULL,
                option_d VARCHAR(255) NOT NULL,
                correct_option ENUM('A', 'B', 'C', 'D') NOT NULL,
                FOREIGN KEY (exam_id) REFERENCES Exams(id) ON DELETE CASCADE
            );
        `);

        console.log('Creating Submissions table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS Submissions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                exam_id INT,
                user_id INT,
                score INT,
                total_questions INT,
                passed BOOLEAN,
                submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (exam_id) REFERENCES Exams(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
            );
        `);

        console.log('Creating ProctoringLogs table...');
        await connection.query(`
            CREATE TABLE IF NOT EXISTS ProctoringLogs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                submission_id INT,
                event_type VARCHAR(255) NOT NULL,  -- e.g., 'tab_switch', 'face_not_found', 'multiple_faces'
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                image_snapshot_url TEXT,
                FOREIGN KEY (submission_id) REFERENCES Submissions(id) ON DELETE CASCADE
            );
        `);

        console.log('Database initialization completed successfully!');
    } catch (err) {
        console.error('Error initializing database:', err);
    } finally {
        await connection.end();
    }
}

initDB();
