const bcrypt = require('bcryptjs');
const { get } = require('./config/database-sqlite');

async function checkPassword() {
  try {
    const user = await get('SELECT username, password_hash FROM users WHERE username = ?', ['webuser']);
    if (user) {
      console.log('User found:', user.username);
      
      // Test the password we tried to use
      const testPassword = 'password123';
      const isValid = await bcrypt.compare(testPassword, user.password_hash);
      console.log(`Password "${testPassword}" is valid:`, isValid);
      
      // Let's also test some other common passwords
      const testPasswords = ['webuser123', 'password', '123456', 'webuser'];
      for (const pwd of testPasswords) {
        const valid = await bcrypt.compare(pwd, user.password_hash);
        console.log(`Password "${pwd}" is valid:`, valid);
      }
    } else {
      console.log('User not found');
    }
  } catch (error) {
    console.error('Error:', error);
  }
}

checkPassword();