const { initDb } = require('../models');

async function runSetup() {
  console.log('Running Sequelize Database setup...');
  try {
    await initDb();
    console.log('Database setup and seed executed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Database setup failed:', error);
    process.exit(1);
  }
}

runSetup();
