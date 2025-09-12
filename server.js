// server.js (Fixed version)
const express = require('express');
const cors = require('cors');
const app = express();
require('dotenv').config({ quiet: true });

const PORT = process.env.PORT || 3000;

// // Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static('uploads'));

const packageRoutes = require('./src/routes/packageRoutes');
const categoryRoutes = require('./src/routes/categoryRoutes');
const destinationRoutes = require('./src/routes/destinationRoutes');


app.use('/api/packages', packageRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/destinations', destinationRoutes);



app.listen(PORT, () => {
  console.log(`✅ Server is running on http://localhost:${PORT}`);
  console.log(`📝 API Documentation available at http://localhost:${PORT}`);
});

module.exports = app;