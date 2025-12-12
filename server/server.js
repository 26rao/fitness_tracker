const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const { MongoMemoryServer } = require('mongodb-memory-server');
const apiRouter = require('./routes/api');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize MongoDB Memory Server and connect
async function startServer() {
  try {
    // Try to connect to the MongoDB URI from .env first
    let mongoUri = process.env.MONGODB_URI;

    // If the URI is localhost or if connection fails, use in-memory server
    if (mongoUri && mongoUri.includes('localhost')) {
      console.log('🔄 Starting in-memory MongoDB server...');
      const mongod = await MongoMemoryServer.create();
      mongoUri = mongod.getUri();
      console.log('✅ In-memory MongoDB server started');
    }

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('✅ MongoDB connected successfully');
    console.log(`📍 Database URI: ${mongoUri.includes('memory') ? 'In-Memory Database' : mongoUri.split('@')[1] || 'localhost'}`);

  } catch (err) {
    console.error('❌ MongoDB connection error:', err.message);
    console.log('🔄 Falling back to in-memory MongoDB...');

    try {
      const mongod = await MongoMemoryServer.create();
      const mongoUri = mongod.getUri();
      await mongoose.connect(mongoUri);
      console.log('✅ In-memory MongoDB connected successfully');
      console.log('⚠️  Note: Data will not persist after server restart');
    } catch (fallbackErr) {
      console.error('❌ Failed to start in-memory MongoDB:', fallbackErr.message);
      process.exit(1);
    }
  }
}

// Test route
app.get('/', (req, res) => {
  res.json({
    message: 'FitBit API is running',
    status: 'healthy',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.use('/api', apiRouter);

// Start the server
startServer().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 API available at http://localhost:${PORT}`);
  });
}).catch(err => {
  console.error('Failed to start server:', err);
  process.exit(1);
});