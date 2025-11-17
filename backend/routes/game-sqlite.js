const express = require('express');
const { query, run, get } = require('../config/database-sqlite');
const { authenticateToken } = require('../middleware/auth-sqlite');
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
    const userId = req.user.userId;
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
      finishedAt = new Date().toISOString();
    }

    // Save game to database
    const result = await run(
      `INSERT INTO games (user_id, player_hand, dealer_hand, player_score, dealer_score, result, created_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        userId,
        JSON.stringify({ cards: playerHand, deck: deck }),
        JSON.stringify({ cards: dealerHand }),
        playerScore,
        dealerScore,
        gameStatus
      ]
    );

    const gameId = result.id;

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
    const userId = req.user.userId;

    // Get current game state
    const game = await get(
      'SELECT * FROM games WHERE id = ? AND user_id = ? AND result = ?',
      [gameId, userId, 'playing']
    );

    if (!game) {
      return res.status(404).json({ error: 'Game not found or already finished' });
    }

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
      finishedAt = new Date().toISOString();
    } else if (playerScore === 21) {
      // Player has 21, dealer must play
      while (shouldDealerHit(finalDealerHand)) {
        hit(finalDealerHand, deck);
      }
      dealerScore = calculateHandValue(finalDealerHand);
      gameStatus = determineWinner(playerHand, finalDealerHand);
      finishedAt = new Date().toISOString();
    }

    // Update game in database
    await run(
      `UPDATE games SET 
        player_hand = ?, 
        dealer_hand = ?, 
        player_score = ?, 
        dealer_score = ?, 
        result = ?
       WHERE id = ?`,
      [
        JSON.stringify({ cards: playerHand, deck: deck }),
        JSON.stringify({ cards: finalDealerHand }),
        playerScore,
        dealerScore,
        gameStatus,
        gameId
      ]
    );

    // Update user stats if game finished
    if (gameStatus !== 'playing') {
      await updateUserStats(userId, gameStatus, 10); // Default bet amount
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
      betAmount: 10,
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
    const userId = req.user.userId;

    // Get current game state
    const game = await get(
      'SELECT * FROM games WHERE id = ? AND user_id = ? AND result = ?',
      [gameId, userId, 'playing']
    );

    if (!game) {
      return res.status(404).json({ error: 'Game not found or already finished' });
    }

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

    // Update game in database
    await run(
      `UPDATE games SET 
        dealer_hand = ?, 
        dealer_score = ?, 
        result = ?
       WHERE id = ?`,
      [
        JSON.stringify({ cards: dealerHand }),
        dealerScore,
        gameStatus,
        gameId
      ]
    );

    // Update user stats
    await updateUserStats(userId, gameStatus, 10); // Default bet amount

    res.json({
      gameId,
      playerHand,
      dealerHand,
      playerScore,
      dealerScore,
      gameStatus,
      betAmount: 10,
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
    const userId = req.user.userId;
    const { limit = 10, offset = 0 } = req.query;

    const games = await query(
      `SELECT id, player_score, dealer_score, result, created_at
       FROM games 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    );

    res.json({ games });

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
    let blackjacks = 0;

    switch (gameStatus) {
      case 'player_win':
        gamesWon = 1;
        break;
      case 'dealer_win':
        gamesLost = 1;
        break;
      case 'blackjack':
        gamesWon = 1;
        blackjacks = 1;
        break;
    }

    await run(
      `UPDATE user_statistics SET 
        games_played = games_played + 1,
        games_won = games_won + ?,
        games_lost = games_lost + ?,
        blackjacks = blackjacks + ?,
        updated_at = datetime('now')
       WHERE user_id = ?`,
      [gamesWon, gamesLost, blackjacks, userId]
    );

  } catch (error) {
    console.error('Update user stats error:', error);
  }
}

module.exports = router;