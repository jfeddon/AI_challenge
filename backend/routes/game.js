const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const {
  createNewGame,
  hit,
  calculateHandValue,
  shouldDealerHit,
  determineWinner,
  isBust,
  isBlackjack
} = require('../utils/blackjack');

const router = express.Router();

// Start a new game
router.post('/start', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { betAmount = 10 } = req.body;

    // Create new game
    const gameData = createNewGame();
    const { playerHand, dealerHand, deck } = gameData;

    // Calculate initial scores
    const playerScore = calculateHandValue(playerHand);
    const dealerScore = calculateHandValue(dealerHand);

    // Check for immediate blackjack
    let gameStatus = 'playing';
    let finishedAt = null;

    if (isBlackjack(playerHand) || isBlackjack(dealerHand)) {
      gameStatus = determineWinner(playerHand, dealerHand);
      finishedAt = new Date();
    }

    // Save game to database
    const result = await pool.query(
      `INSERT INTO games (user_id, player_hand, dealer_hand, player_score, dealer_score, game_status, bet_amount, finished_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [
        userId,
        JSON.stringify({ cards: playerHand, deck: deck }),
        JSON.stringify({ cards: dealerHand }),
        playerScore,
        dealerScore,
        gameStatus,
        betAmount,
        finishedAt
      ]
    );

    const gameId = result.rows[0].id;

    // If game is finished, update user stats
    if (gameStatus !== 'playing') {
      await updateUserStats(userId, gameStatus, betAmount);
    }

    // Return game state (hide dealer's second card if game is still playing)
    const visibleDealerHand = gameStatus === 'playing' 
      ? [dealerHand[0]] 
      : dealerHand;

    res.json({
      gameId,
      playerHand,
      dealerHand: visibleDealerHand,
      playerScore,
      dealerScore: gameStatus === 'playing' ? calculateHandValue([dealerHand[0]]) : dealerScore,
      gameStatus,
      betAmount,
      canHit: gameStatus === 'playing' && playerScore < 21,
      canStand: gameStatus === 'playing'
    });

  } catch (error) {
    console.error('Start game error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Hit - player takes another card
router.post('/:gameId/hit', authenticateToken, async (req, res) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Get current game state
    const gameResult = await pool.query(
      'SELECT * FROM games WHERE id = $1 AND user_id = $2 AND game_status = $3',
      [gameId, userId, 'playing']
    );

    if (gameResult.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found or already finished' });
    }

    const game = gameResult.rows[0];
    const gameData = JSON.parse(game.player_hand);
    const playerHand = gameData.cards;
    const deck = gameData.deck;
    const dealerHand = JSON.parse(game.dealer_hand).cards;

    // Add card to player hand
    hit(playerHand, deck);
    const playerScore = calculateHandValue(playerHand);

    let gameStatus = 'playing';
    let finalDealerHand = dealerHand;
    let dealerScore = calculateHandValue(dealerHand);
    let finishedAt = null;

    // Check if player busted
    if (isBust(playerHand)) {
      gameStatus = 'dealer_win';
      finishedAt = new Date();
    } else if (playerScore === 21) {
      // Player has 21, dealer must play
      while (shouldDealerHit(finalDealerHand)) {
        hit(finalDealerHand, deck);
      }
      dealerScore = calculateHandValue(finalDealerHand);
      gameStatus = determineWinner(playerHand, finalDealerHand);
      finishedAt = new Date();
    }

    // Update game in database
    await pool.query(
      `UPDATE games SET 
        player_hand = $1, 
        dealer_hand = $2, 
        player_score = $3, 
        dealer_score = $4, 
        game_status = $5, 
        finished_at = $6
       WHERE id = $7`,
      [
        JSON.stringify({ cards: playerHand, deck: deck }),
        JSON.stringify({ cards: finalDealerHand }),
        playerScore,
        dealerScore,
        gameStatus,
        finishedAt,
        gameId
      ]
    );

    // Update user stats if game finished
    if (gameStatus !== 'playing') {
      await updateUserStats(userId, gameStatus, game.bet_amount);
    }

    // Return updated game state
    const visibleDealerHand = gameStatus === 'playing' 
      ? [dealerHand[0]] 
      : finalDealerHand;

    res.json({
      gameId,
      playerHand,
      dealerHand: visibleDealerHand,
      playerScore,
      dealerScore: gameStatus === 'playing' ? calculateHandValue([dealerHand[0]]) : dealerScore,
      gameStatus,
      betAmount: game.bet_amount,
      canHit: gameStatus === 'playing' && playerScore < 21,
      canStand: gameStatus === 'playing'
    });

  } catch (error) {
    console.error('Hit error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Stand - player stops taking cards, dealer plays
router.post('/:gameId/stand', authenticateToken, async (req, res) => {
  try {
    const { gameId } = req.params;
    const userId = req.user.id;

    // Get current game state
    const gameResult = await pool.query(
      'SELECT * FROM games WHERE id = $1 AND user_id = $2 AND game_status = $3',
      [gameId, userId, 'playing']
    );

    if (gameResult.rows.length === 0) {
      return res.status(404).json({ error: 'Game not found or already finished' });
    }

    const game = gameResult.rows[0];
    const gameData = JSON.parse(game.player_hand);
    const playerHand = gameData.cards;
    const deck = gameData.deck;
    const dealerHand = JSON.parse(game.dealer_hand).cards;

    // Dealer plays
    while (shouldDealerHit(dealerHand)) {
      hit(dealerHand, deck);
    }

    const playerScore = calculateHandValue(playerHand);
    const dealerScore = calculateHandValue(dealerHand);
    const gameStatus = determineWinner(playerHand, dealerHand);
    const finishedAt = new Date();

    // Update game in database
    await pool.query(
      `UPDATE games SET 
        dealer_hand = $1, 
        dealer_score = $2, 
        game_status = $3, 
        finished_at = $4
       WHERE id = $5`,
      [
        JSON.stringify({ cards: dealerHand }),
        dealerScore,
        gameStatus,
        finishedAt,
        gameId
      ]
    );

    // Update user stats
    await updateUserStats(userId, gameStatus, game.bet_amount);

    res.json({
      gameId,
      playerHand,
      dealerHand,
      playerScore,
      dealerScore,
      gameStatus,
      betAmount: game.bet_amount,
      canHit: false,
      canStand: false
    });

  } catch (error) {
    console.error('Stand error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get game history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 10, offset = 0 } = req.query;

    const result = await pool.query(
      `SELECT id, player_score, dealer_score, game_status, bet_amount, created_at, finished_at
       FROM games 
       WHERE user_id = $1 
       ORDER BY created_at DESC 
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    res.json({ games: result.rows });

  } catch (error) {
    console.error('Game history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Helper function to update user stats
async function updateUserStats(userId, gameStatus, betAmount) {
  try {
    let gamesWon = 0;
    let gamesLost = 0;
    let gamesPushed = 0;
    let winnings = 0;

    switch (gameStatus) {
      case 'player_win':
        gamesWon = 1;
        winnings = betAmount;
        break;
      case 'dealer_win':
        gamesLost = 1;
        winnings = -betAmount;
        break;
      case 'push':
        gamesPushed = 1;
        winnings = 0;
        break;
    }

    await pool.query(
      `UPDATE user_stats SET 
        games_played = games_played + 1,
        games_won = games_won + $1,
        games_lost = games_lost + $2,
        games_pushed = games_pushed + $3,
        total_winnings = total_winnings + $4,
        updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $5`,
      [gamesWon, gamesLost, gamesPushed, winnings, userId]
    );

  } catch (error) {
    console.error('Update user stats error:', error);
  }
}

module.exports = router;