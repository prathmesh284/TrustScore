const { Client } = require('pg');
const { Sequelize } = require('sequelize');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/store_ratings';

// Parse database name from connection URL
const connectionUrl = new URL(dbUrl);
// SANITIZE DATABASE NAME: Ensure only alphanumeric characters and underscores are allowed
// to prevent SQL injection in raw CREATE DATABASE queries.
const dbName = connectionUrl.pathname.substring(1).replace(/[^a-zA-Z0-9_]/g, '');

/**
 * Checks if the target database exists in the PostgreSQL cluster,
 * and automatically creates it if it is missing.
 */
async function ensureDatabaseExists() {
  const defaultUrl = new URL(dbUrl);
  // Default connection to postgres maintenance database
  defaultUrl.pathname = '/postgres';
  
  const client = new Client({
    connectionString: defaultUrl.toString(),
  });

  try {
    await client.connect();
    
    // Parameterized search ensures SQL injection safety
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (result.rowCount === 0) {
      console.log(`Database '${dbName}' does not exist. Automatically creating...`);
      // Since CREATE DATABASE cannot accept query parameters ($1), we interpolate 
      // the regex-sanitized dbName variable directly, which is safe.
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database '${dbName}' created successfully.`);
    } else {
      console.log(`Database '${dbName}' already exists.`);
    }
  } catch (err) {
    console.error('Error checking or creating database:', err.message);
  } finally {
    try {
      await client.end();
    } catch (e) {
      // Ignore disconnect errors
    }
  }
}

const sequelize = new Sequelize(dbUrl, {
  dialect: 'postgres',
  logging: false, // Turn off sql log dump
});

// Import models
const User = require('./User')(sequelize);
const Store = require('./Store')(sequelize);
const Rating = require('./Rating')(sequelize);

// Define relations
User.hasOne(Store, { foreignKey: 'owner_id', as: 'store', onDelete: 'CASCADE' });
Store.belongsTo(User, { foreignKey: 'owner_id', as: 'owner' });

User.hasMany(Rating, { foreignKey: 'user_id', as: 'ratings', onDelete: 'CASCADE' });
Rating.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Store.hasMany(Rating, { foreignKey: 'store_id', as: 'ratings', onDelete: 'CASCADE' });
Rating.belongsTo(Store, { foreignKey: 'store_id', as: 'store' });

async function initDb() {
  // 1. Check if database exists, create if not
  await ensureDatabaseExists();

  // 2. Synchronize models (auto-creates/updates tables/columns/constraints/indexes)
  console.log('Synchronizing database models with Sequelize...');
  await sequelize.sync({ alter: true });
  console.log('Database synchronized.');

  // 3. Seed default admin
  const adminEmail = 'admin@storeratings.com';
  const adminCheck = await User.findOne({ where: { email: adminEmail } });
  
  if (!adminCheck) {
    console.log('Seeding default administrator user...');
    const adminName = 'System Administrator Account'; // 28 chars
    const adminPass = 'AdminPass123!';
    const adminAddress = 'Main Corporate Headquarters, Suite 100, Tech City, TC 10101';
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPass, salt);

    await User.create({
      name: adminName,
      email: adminEmail,
      password_hash: hashedPassword,
      address: adminAddress,
      role: 'admin',
    });
    console.log('Default administrator user seeded successfully.');
  }
}

module.exports = {
  sequelize,
  User,
  Store,
  Rating,
  initDb,
};
