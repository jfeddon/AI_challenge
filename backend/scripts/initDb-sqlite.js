const { initTables } = require('../config/database-sqlite');

async function initializeDatabase() {
  try {
    console.log('Initializing SQLite database...');
    await initTables();
    console.log('✅ Database initialization complete!');
    console.log('✅ All tables created successfully');
    console.log('✅ Database ready for use');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    process.exit(1);
  }
}

initializeDatabase();