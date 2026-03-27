/**
 * Database Connection Module
 * Handles MongoDB connection with retry logic and event handling
 * @module db/connection
 */

const mongoose = require('mongoose');
const logger = require('../utils/logger');

/**
 * Connection options for MongoDB
 * @constant {Object}
 */
const connectionOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // Use IPv4, skip trying IPv6
  retryWrites: true,
  w: 'majority'
};

/**
 * Maximum number of connection retries
 * @constant {number}
 */
const MAX_RETRIES = 5;

/**
 * Delay between connection retries in milliseconds
 * @constant {number}
 */
const RETRY_DELAY = 5000;

let retryCount = 0;

/**
 * Establishes connection to MongoDB with retry logic
 * @async
 * @function connectDB
 * @returns {Promise<mongoose.Connection>} Mongoose connection instance
 * @throws {Error} If connection fails after max retries
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, connectionOptions);

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    logger.info(`Database Name: ${conn.connection.name}`);
    
    // Reset retry count on successful connection
    retryCount = 0;

    return conn;
  } catch (error) {
    retryCount++;
    logger.error(`MongoDB Connection Error (Attempt ${retryCount}/${MAX_RETRIES}):`);
    logger.error(`  Message: ${error.message}`);
    logger.error(`  Code: ${error.code || 'N/A'}`);
    logger.error(`  Reason: ${error.reason?.message || 'N/A'}`);
    
    // Log connection string (with password hidden)
    const uri = process.env.MONGODB_URI || '';
    const maskedUri = uri.replace(/:([^@]+)@/, ':****@');
    logger.error(`  Connection URI: ${maskedUri}`);

    if (retryCount < MAX_RETRIES) {
      logger.info(`Retrying connection in ${RETRY_DELAY / 1000} seconds...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      return connectDB();
    }

    logger.error('Max connection retries reached. Exiting...');
    logger.error('\n=== TROUBLESHOOTING ===');
    logger.error('1. Check if your IP is whitelisted in MongoDB Atlas Network Access');
    logger.error('2. Verify database user credentials are correct');
    logger.error('3. Ensure the cluster name is correct');
    logger.error('4. Check if MongoDB Atlas allows connections from your region');
    process.exit(1);
  }
};

/**
 * Gracefully closes MongoDB connection
 * @async
 * @function disconnectDB
 */
const disconnectDB = async () => {
  try {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed successfully');
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error.message);
    process.exit(1);
  }
};

// Handle connection events
mongoose.connection.on('connected', () => {
  logger.info('Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  logger.error('Mongoose connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  logger.warn('Mongoose disconnected from MongoDB');
});

// Handle process termination
process.on('SIGINT', async () => {
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDB();
  process.exit(0);
});

module.exports = {
  connectDB,
  disconnectDB
};
