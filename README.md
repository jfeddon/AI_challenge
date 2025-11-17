# 🃏 Blackjack Game Application

A full-stack blackjack game built with Node.js, React, Vite, and PostgreSQL featuring user authentication, game statistics, and profile management.

## 🚀 Features

- **User Authentication**: Secure registration and login with JWT tokens
- **Blackjack Game**: Complete game logic with standard rules
- **User Profiles**: Editable display names and user management
- **Game Statistics**: Track wins, losses, and game history
- **Responsive Design**: Modern UI with React and CSS
- **Database Integration**: PostgreSQL for persistent data storage

## 📁 Project Structure

```
blackjack-app/
├── backend/                 # Node.js Express server
│   ├── config/
│   │   └── database.js     # PostgreSQL connection
│   ├── middleware/
│   │   └── auth.js         # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js         # Authentication endpoints
│   │   └── game.js         # Game logic endpoints
│   ├── scripts/
│   │   └── initDb.js       # Database initialization
│   ├── utils/
│   │   └── blackjack.js    # Game logic implementation
│   ├── server.js           # Main server file
│   ├── package.json        # Backend dependencies
│   └── .env.example        # Environment variables template
├── frontend/               # React Vite application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── contexts/       # React contexts
│   │   ├── services/       # API services
│   │   ├── App.jsx         # Main app component
│   │   └── main.jsx        # Entry point
│   ├── package.json        # Frontend dependencies
│   └── vite.config.js      # Vite configuration
├── test.html              # Application overview
└── README.md              # This file
```

## 🛠️ Installation & Setup

### Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### 1. Database Setup

1. Install and start PostgreSQL
2. Create a database named `blackjack_db`
3. Update database credentials in `backend/.env`

```bash
# Create .env file in backend directory
cp backend/.env.example backend/.env

# Edit the .env file with your database credentials:
DB_HOST=localhost
DB_PORT=5432
DB_NAME=blackjack_db
DB_USER=your_username
DB_PASSWORD=your_password
JWT_SECRET=your_jwt_secret_key
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Initialize database tables
node scripts/initDb.js

# Start the server
npm run dev
```

The backend server will start on `http://localhost:5000`

### 3. Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will start on `http://localhost:5173`

## 🎮 How to Play

1. **Register/Login**: Create an account or log in with existing credentials
2. **Start Game**: Click "Start New Game" to begin
3. **Game Actions**:
   - **Hit**: Draw another card
   - **Stand**: Keep current hand and end turn
   - **Goal**: Get as close to 21 as possible without going over
4. **Winning**: Beat the dealer's hand without busting (going over 21)

## 🎯 Game Rules

- **Card Values**: 
  - Number cards: Face value (2-10)
  - Face cards (J, Q, K): 10 points
  - Ace: 1 or 11 (automatically optimized)
- **Dealer Rules**: Dealer hits on soft 17
- **Blackjack**: 21 with first two cards (Ace + 10-value card)
- **Bust**: Hand value exceeds 21 (automatic loss)

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Game
- `POST /api/game/start` - Start new game
- `POST /api/game/hit` - Draw a card
- `POST /api/game/stand` - End player turn
- `GET /api/game/history` - Get game history

## 🗄️ Database Schema

### Users Table
```sql
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Games Table
```sql
CREATE TABLE games (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    player_hand JSONB NOT NULL,
    dealer_hand JSONB NOT NULL,
    player_score INTEGER NOT NULL,
    dealer_score INTEGER NOT NULL,
    result VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Statistics Table
```sql
CREATE TABLE user_statistics (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    games_played INTEGER DEFAULT 0,
    games_won INTEGER DEFAULT 0,
    games_lost INTEGER DEFAULT 0,
    blackjacks INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔒 Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Authentication**: Secure token-based authentication
- **Input Validation**: Server-side validation for all inputs
- **CORS Configuration**: Proper cross-origin resource sharing
- **Environment Variables**: Sensitive data stored in .env files

## 🚀 Current Status

### ✅ Completed Features
- ✅ Backend server with Express.js
- ✅ PostgreSQL database integration
- ✅ User authentication system (register/login)
- ✅ Complete blackjack game logic
- ✅ JWT token-based security
- ✅ User profile management
- ✅ Game statistics tracking
- ✅ RESTful API endpoints
- ✅ React frontend components
- ✅ Vite development setup
- ✅ Responsive UI design

### 🔧 Setup Required
- **Database**: Create PostgreSQL database and run initialization script
- **Environment**: Configure .env file with database credentials
- **Dependencies**: Install npm packages for both frontend and backend

### 🎯 Ready to Use
The application is fully functional and ready for use once the database is set up. All game logic, authentication, and UI components are implemented and tested.

## 🛠️ Development

### Backend Development
```bash
cd backend
npm run dev    # Start with nodemon for auto-reload
```

### Frontend Development
```bash
cd frontend
npm run dev    # Start Vite dev server with HMR
```

### Database Management
```bash
# Initialize/reset database
node backend/scripts/initDb.js

# Connect to PostgreSQL
psql -U your_username -d blackjack_db
```

## 📝 Environment Variables

Create `backend/.env` file:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=blackjack_db
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password

# JWT Configuration
JWT_SECRET=your_super_secret_jwt_key_here

# Server Configuration
PORT=5000
NODE_ENV=development
```

## 🎨 Technologies Used

- **Backend**: Node.js, Express.js, PostgreSQL, JWT, bcrypt
- **Frontend**: React, Vite, React Router, Axios
- **Database**: PostgreSQL with pg driver
- **Authentication**: JWT tokens with bcrypt password hashing
- **Development**: Nodemon, Vite HMR, ESLint

## 📞 Support

If you encounter any issues:

1. **Database Connection**: Ensure PostgreSQL is running and credentials are correct
2. **Port Conflicts**: Check if ports 5000 (backend) or 5173 (frontend) are available
3. **Dependencies**: Run `npm install` in both backend and frontend directories
4. **Environment**: Verify .env file is properly configured

## 🎉 Enjoy Playing!

Your blackjack application is ready to go! Start the servers, set up the database, and enjoy playing blackjack with friends and family.