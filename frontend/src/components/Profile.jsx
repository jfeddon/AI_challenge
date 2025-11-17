import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { authAPI, gameAPI } from '../services/api';

const Profile = () => {
  const { user, updateDisplayName } = useAuth();
  const [profile, setProfile] = useState(null);
  const [gameHistory, setGameHistory] = useState([]);
  const [editingDisplayName, setEditingDisplayName] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchProfileData();
  }, []);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const [profileResponse, historyResponse] = await Promise.all([
        authAPI.getProfile(),
        gameAPI.getHistory(20, 0)
      ]);
      
      setProfile(profileResponse.data);
      setGameHistory(historyResponse.data.games);
      setNewDisplayName(profileResponse.data.user.displayName);
    } catch (error) {
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDisplayName = async () => {
    if (!newDisplayName.trim()) {
      setError('Display name cannot be empty');
      return;
    }

    try {
      setError('');
      setSuccess('');
      const result = await updateDisplayName(newDisplayName.trim());
      
      if (result.success) {
        setSuccess('Display name updated successfully');
        setEditingDisplayName(false);
        // Update local profile data
        setProfile(prev => ({
          ...prev,
          user: { ...prev.user, displayName: newDisplayName.trim() }
        }));
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to update display name');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getGameResultClass = (status) => {
    switch (status) {
      case 'player_win':
        return 'result-win';
      case 'dealer_win':
        return 'result-lose';
      case 'push':
        return 'result-push';
      default:
        return '';
    }
  };

  const getGameResultText = (status) => {
    switch (status) {
      case 'player_win':
        return 'Win';
      case 'dealer_win':
        return 'Loss';
      case 'push':
        return 'Push';
      default:
        return status;
    }
  };

  if (loading) {
    return <div className="loading">Loading profile...</div>;
  }

  if (!profile) {
    return <div className="error">Failed to load profile</div>;
  }

  const { user: userData, stats } = profile;
  const winRate = stats.games_played > 0 ? ((stats.games_won / stats.games_played) * 100).toFixed(1) : 0;

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h2>Player Profile</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}
      </div>

      <div className="profile-content">
        {/* User Information */}
        <div className="profile-section">
          <h3>User Information</h3>
          <div className="profile-info">
            <div className="info-row">
              <label>Username:</label>
              <span>{userData.username}</span>
            </div>
            <div className="info-row">
              <label>Email:</label>
              <span>{userData.email}</span>
            </div>
            <div className="info-row">
              <label>Display Name:</label>
              {editingDisplayName ? (
                <div className="edit-display-name">
                  <input
                    type="text"
                    value={newDisplayName}
                    onChange={(e) => setNewDisplayName(e.target.value)}
                    maxLength="100"
                  />
                  <button onClick={handleUpdateDisplayName} className="save-button">
                    Save
                  </button>
                  <button 
                    onClick={() => {
                      setEditingDisplayName(false);
                      setNewDisplayName(userData.displayName);
                      setError('');
                    }}
                    className="cancel-button"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="display-name-view">
                  <span>{userData.displayName}</span>
                  <button 
                    onClick={() => setEditingDisplayName(true)}
                    className="edit-button"
                  >
                    Edit
                  </button>
                </div>
              )}
            </div>
            <div className="info-row">
              <label>Member Since:</label>
              <span>{formatDate(userData.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Game Statistics */}
        <div className="profile-section">
          <h3>Game Statistics</h3>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-value">{stats.games_played}</div>
              <div className="stat-label">Games Played</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{stats.games_won}</div>
              <div className="stat-label">Wins</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{stats.games_lost}</div>
              <div className="stat-label">Losses</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{stats.games_pushed}</div>
              <div className="stat-label">Pushes</div>
            </div>
            <div className="stat-item">
              <div className="stat-value">{winRate}%</div>
              <div className="stat-label">Win Rate</div>
            </div>
            <div className="stat-item">
              <div className={`stat-value ${stats.total_winnings >= 0 ? 'positive' : 'negative'}`}>
                ${stats.total_winnings}
              </div>
              <div className="stat-label">Total Winnings</div>
            </div>
          </div>
        </div>

        {/* Game History */}
        <div className="profile-section">
          <h3>Recent Games</h3>
          {gameHistory.length === 0 ? (
            <p>No games played yet.</p>
          ) : (
            <div className="game-history">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Your Score</th>
                    <th>Dealer Score</th>
                    <th>Result</th>
                    <th>Bet</th>
                    <th>Winnings</th>
                  </tr>
                </thead>
                <tbody>
                  {gameHistory.map((game) => (
                    <tr key={game.id}>
                      <td>{formatDate(game.created_at)}</td>
                      <td>{game.player_score}</td>
                      <td>{game.dealer_score}</td>
                      <td className={getGameResultClass(game.game_status)}>
                        {getGameResultText(game.game_status)}
                      </td>
                      <td>${game.bet_amount}</td>
                      <td className={game.game_status === 'player_win' ? 'positive' : game.game_status === 'dealer_win' ? 'negative' : ''}>
                        {game.game_status === 'player_win' ? `+$${game.bet_amount}` :
                         game.game_status === 'dealer_win' ? `-$${game.bet_amount}` : '$0'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;