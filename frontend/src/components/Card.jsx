import React from 'react';

const Card = ({ card }) => {
  const getSuitSymbol = (suit) => {
    switch (suit) {
      case 'hearts':
        return '♥';
      case 'diamonds':
        return '♦';
      case 'clubs':
        return '♣';
      case 'spades':
        return '♠';
      default:
        return '';
    }
  };

  const getSuitColor = (suit) => {
    return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black';
  };

  const getDisplayValue = (value) => {
    switch (value) {
      case 'A':
        return 'A';
      case 'J':
        return 'J';
      case 'Q':
        return 'Q';
      case 'K':
        return 'K';
      default:
        return value;
    }
  };

  if (!card) {
    return <div className="card card-back">?</div>;
  }

  return (
    <div className={`card card-${getSuitColor(card.suit)}`}>
      <div className="card-content">
        <div className="card-value">{getDisplayValue(card.value)}</div>
        <div className="card-suit">{getSuitSymbol(card.suit)}</div>
      </div>
    </div>
  );
};

export default Card;