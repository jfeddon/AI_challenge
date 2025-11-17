const { query } = require('./config/database-sqlite');

async function checkUsers() {
  try {
    const users = await query('SELECT username, email, display_name FROM users');
    console.log('Users in database:');
    console.log(users);
  } catch (error) {
    console.error('Error checking users:', error);
  }
}

checkUsers();