// Card suits and values
const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
const VALUES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

// Create a standard deck of cards
const createDeck = () => {
  const deck = [];
  for (const suit of SUITS) {
    for (const value of VALUES) {
      deck.push({ suit, value });
    }
  }
  return shuffleDeck(deck);
};

// Shuffle deck using Fisher-Yates algorithm
const shuffleDeck = (deck) => {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Calculate hand value
const calculateHandValue = (hand) => {
  let value = 0;
  let aces = 0;

  for (const card of hand) {
    if (card.value === 'A') {
      aces++;
      value += 11;
    } else if (['J', 'Q', 'K'].includes(card.value)) {
      value += 10;
    } else {
      value += parseInt(card.value);
    }
  }

  // Adjust for aces
  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }

  return value;
};

// Check if hand is blackjack (21 with 2 cards)
const isBlackjack = (hand) => {
  return hand.length === 2 && calculateHandValue(hand) === 21;
};

// Check if hand is bust
const isBust = (hand) => {
  return calculateHandValue(hand) > 21;
};

// Determine if dealer should hit (dealer hits on soft 17)
const shouldDealerHit = (hand) => {
  const value = calculateHandValue(hand);
  if (value < 17) return true;
  if (value > 17) return false;
  
  // Check for soft 17 (Ace counted as 11)
  let hasAce = false;
  let aceAs11Count = 0;
  let tempValue = 0;
  
  for (const card of hand) {
    if (card.value === 'A') {
      hasAce = true;
      tempValue += 11;
      aceAs11Count++;
    } else if (['J', 'Q', 'K'].includes(card.value)) {
      tempValue += 10;
    } else {
      tempValue += parseInt(card.value);
    }
  }
  
  // Adjust aces
  while (tempValue > 21 && aceAs11Count > 0) {
    tempValue -= 10;
    aceAs11Count--;
  }
  
  // If we have an ace counted as 11 and total is 17, it's soft 17
  return aceAs11Count > 0 && tempValue === 17;
};

// Determine game outcome
const determineWinner = (playerHand, dealerHand) => {
  const playerValue = calculateHandValue(playerHand);
  const dealerValue = calculateHandValue(dealerHand);
  const playerBlackjack = isBlackjack(playerHand);
  const dealerBlackjack = isBlackjack(dealerHand);

  // Check for busts
  if (isBust(playerHand)) return 'dealer_win';
  if (isBust(dealerHand)) return 'player_win';

  // Check for blackjacks
  if (playerBlackjack && dealerBlackjack) return 'push';
  if (playerBlackjack) return 'player_win';
  if (dealerBlackjack) return 'dealer_win';

  // Compare values
  if (playerValue > dealerValue) return 'player_win';
  if (dealerValue > playerValue) return 'dealer_win';
  return 'push';
};

// Create a new game
const createNewGame = () => {
  const deck = createDeck();
  const playerHand = [deck.pop(), deck.pop()];
  const dealerHand = [deck.pop(), deck.pop()];
  
  return {
    deck,
    playerHand,
    dealerHand,
    gameStatus: 'playing'
  };
};

// Hit - add a card to hand
const hit = (hand, deck) => {
  if (deck.length === 0) {
    throw new Error('Deck is empty');
  }
  hand.push(deck.pop());
  return hand;
};

module.exports = {
  createDeck,
  shuffleDeck,
  calculateHandValue,
  isBlackjack,
  isBust,
  shouldDealerHit,
  determineWinner,
  createNewGame,
  hit
};