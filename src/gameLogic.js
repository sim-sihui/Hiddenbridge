// ============================================================
// Hidden Bridge — Game Logic Utilities
// ============================================================

const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'];
const SUIT_SYMBOLS = { clubs: '♣', diamonds: '♦', hearts: '♥', spades: '♠' };
const SUIT_ORDER = { clubs: 0, diamonds: 1, hearts: 2, spades: 3, notrump: 4 };
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_VALUES = {};
RANKS.forEach((r, i) => RANK_VALUES[r] = i);

// ---- Deck ----

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck(deck) {
  const d = [...deck];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

export function dealCards(deck) {
  // Returns an object: { 0: [...13], 1: [...13], 2: [...13], 3: [...13] }
  const hands = { 0: [], 1: [], 2: [], 3: [] };
  deck.forEach((card, i) => {
    hands[i % 4].push(card);
  });
  // Sort each hand by suit then rank
  for (const key of Object.keys(hands)) {
    hands[key] = sortHand(hands[key]);
  }
  return hands;
}

export function sortHand(cards) {
  return [...cards].sort((a, b) => {
    const suitDiff = SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    if (suitDiff !== 0) return suitDiff;
    return RANK_VALUES[a.rank] - RANK_VALUES[b.rank];
  });
}

// ---- Card helpers ----

export function cardId(card) {
  return `${card.rank}_${card.suit}`;
}

export function cardDisplay(card) {
  return `${card.rank}${SUIT_SYMBOLS[card.suit]}`;
}

export function cardsEqual(a, b) {
  return a.suit === b.suit && a.rank === b.rank;
}

export function suitColor(suit) {
  return (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
}

// ---- Bidding ----

export function bidValue(bid) {
  // Returns a numeric value for comparison. Higher = better bid.
  if (!bid || bid.action === 'pass') return -1;
  return bid.level * 10 + SUIT_ORDER[bid.suit];
}

export function isValidBid(newBid, currentHighestBid) {
  if (newBid.action === 'pass') return true;
  if (!currentHighestBid || currentHighestBid.action === 'pass') return newBid.level >= 1;
  return bidValue(newBid) > bidValue(currentHighestBid);
}

export function getBiddingWinner(bids) {
  // Returns the bid with the highest value (ignoring passes)
  let best = null;
  for (const bid of bids) {
    if (bid.action === 'pass') continue;
    if (!best || bidValue(bid) > bidValue(best)) {
      best = bid;
    }
  }
  return best;
}

export function isBiddingComplete(bids) {
  // Bidding ends when there are 3 consecutive passes after at least one real bid
  const realBids = bids.filter(b => b.action !== 'pass');
  if (realBids.length === 0) {
    // All 4 passed without any bid = redeal
    return bids.length >= 4;
  }
  // Check last 3 bids are passes
  if (bids.length < 4) return false;
  const lastThree = bids.slice(-3);
  return lastThree.every(b => b.action === 'pass');
}

// ---- Trick Evaluation ----

export function getTrickWinner(trickCards, trumpSuit) {
  // trickCards: [{ playerId, card }] — first entry is the leader
  if (trickCards.length === 0) return null;

  const ledSuit = trickCards[0].card.suit;
  let winner = trickCards[0];

  for (let i = 1; i < trickCards.length; i++) {
    const entry = trickCards[i];
    const card = entry.card;
    const winCard = winner.card;

    if (trumpSuit && trumpSuit !== 'notrump') {
      // Trump beats non-trump
      if (card.suit === trumpSuit && winCard.suit !== trumpSuit) {
        winner = entry;
        continue;
      }
      if (card.suit !== trumpSuit && winCard.suit === trumpSuit) {
        continue;
      }
      // Both trump or both non-trump
      if (card.suit === winCard.suit) {
        if (RANK_VALUES[card.rank] > RANK_VALUES[winCard.rank]) {
          winner = entry;
        }
        continue;
      }
      // Different non-trump suits — leader's suit wins
      if (card.suit !== ledSuit) continue;
      if (winCard.suit !== ledSuit) {
        winner = entry;
        continue;
      }
    } else {
      // No trump — only led suit counts
      if (card.suit !== ledSuit) continue;
      if (winCard.suit !== ledSuit) {
        winner = entry;
        continue;
      }
      if (RANK_VALUES[card.rank] > RANK_VALUES[winCard.rank]) {
        winner = entry;
      }
    }
  }
  return winner;
}

export function canPlayCard(card, hand, ledSuit) {
  // If you're leading, you can play anything
  if (!ledSuit) return true;
  // Must follow suit if able
  const hasSuit = hand.some(c => c.suit === ledSuit);
  if (!hasSuit) return true;
  return card.suit === ledSuit;
}

// ---- Room code ----

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// ---- Exports for constants ----

export { SUITS, SUIT_SYMBOLS, SUIT_ORDER, RANKS, RANK_VALUES };
