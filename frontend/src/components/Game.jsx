import React, { useState, useEffect } from 'react';
import { gameAPI } from '../services/api';
import Card from './Card';

const Game = () => {
  const [gameState, setGameState] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [betAmount, setBetAmount] = useState(10);

  const startNewGame = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await gameAPI.startGame(betAmount);
      setGameState(response.data);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to start game');
    }
    
    setLoading(false);
  };

  const hit = async () => {
    if (!gameState || !gameState.canHit) return;
    
    setLoading(true);
    try {
      const response = await gameAPI.hit(gameState.gameId);
      setGameState(response.data);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to hit');
    }
    setLoading(false);
  };

  const stand = async () => {
    if (!gameState || !gameState.canStand) return;
    
    setLoading(true);
    try {
      const response = await gameAPI.stand(gameState.gameId);
      setGameState(response.data);
    } catch (error) {
      setError(error.response?.data?.error || 'Failed to stand');
    }
    setLoading(false);
  };

  const getGameStatusMessage = () => {
    if (!gameState) return '';
    
    switch (gameState.gameStatus) {
      case 'player_win':
        return `You Win! +$${gameState.betAmount}`;
      case 'dealer_win':
        return `Dealer Wins! -$${gameState.betAmount}`;
      case 'push':
        return 'Push! It\'s a tie.';
      default:
        return 'Game in progress...';
    }
  };

  const getGameStatusClass = () => {
    if (!gameState) return '';
    
    switch (gameState.gameStatus) {
      case 'player_win':
        return 'status-win';
      case 'dealer_win':
        return 'status-lose';
      case 'push':
        return 'status-push';
      default:
        return 'status-playing';
    }
  };

  return (
    <div className="game-container">
      <div className="game-header">
        <h2>Blackjack Game</h2>
        {error && <div className="error-message">{error}</div>}
      </div>

      {!gameState ? (
        <div className="game-setup">
          <div className="bet-section">
            <label htmlFor="betAmount">Bet Amount: $</label>
            <input
              type="number"
              id="betAmount"
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 1))}
              min="1"
              max="1000"
              disabled={loading}
            />
          </div>
          <button 
            onClick={startNewGame} 
            disabled={loading}
            className="start-game-button"
          >
            {loading ? 'Starting...' : 'Start New Game'}
          </button>
        </div>
      ) : (
        <div className="game-board">
          {/* Game Status */}
          <div className={`game-status ${getGameStatusClass()}`}>
            {getGameStatusMessage()}
          </div>

          {/* Dealer's Hand */}
          <div className="hand-section">
            <h3>Dealer's Hand (Score: {gameState.dealerScore})</h3>
            <div className="cards-container">
              {gameState.dealerHand.map((card, index) => (
                <Card key={index} card={card} />
              ))}
              {gameState.gameStatus === 'playing' && gameState.dealerHand.length === 1 && (
                <div className="card card-back">?</div>
              )}
            </div>
          </div>

          {/* Player's Hand */}
          <div className="hand-section">
            <h3>Your Hand (Score: {gameState.playerScore})</h3>
            <div className="cards-container">
              {gameState.playerHand.map((card, index) => (
                <Card key={index} card={card} />
              ))}
            </div>
          </div>

          {/* Game Controls */}
          <div className="game-controls">
            <button 
              onClick={hit} 
              disabled={!gameState.canHit || loading}
              className="game-button hit-button"
            >
              {loading ? 'Processing...' : 'Hit'}
            </button>
            <button 
              onClick={stand} 
              disabled={!gameState.canStand || loading}
              className="game-button stand-button"
            >
              {loading ? 'Processing...' : 'Stand'}
            </button>
            {gameState.gameStatus !== 'playing' && (
              <button 
                onClick={() => {
                  setGameState(null);
                  setError('');
                }}
                className="game-button new-game-button"
              >
                New Game
              </button>
            )}
          </div>

          {/* Bet Info */}
          <div className="bet-info">
            <p>Current Bet: ${gameState.betAmount}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Game;