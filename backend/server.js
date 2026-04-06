const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const examsRoutes = require('./routes/exams');
const analyticsRoutes = require('./routes/analytics');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/exams', examsRoutes);
app.use('/api/analytics', analyticsRoutes);

// Placeholder routes
app.get('/', (req, res) => {
    res.json({ message: 'Online Examination API is running' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
