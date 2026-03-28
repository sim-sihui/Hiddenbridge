import { useState, useEffect, useCallback, useRef } from 'react';
import { database, ref, set, get, onValue, update, remove } from './firebase';
import {
  createDeck, shuffleDeck, dealCards, generateRoomCode,
  isBiddingComplete, getBiddingWinner, getTrickWinner,
  cardsEqual, cardId, sortHand, SUIT_SYMBOLS
} from './gameLogic';
import Lobby from './components/Lobby';
import Bidding from './components/Bidding';
import CallPartner from './components/CallPartner';
import PartnerNotification from './components/PartnerNotification';
import GamePlay from './components/GamePlay';
import Results from './components/Results';
import './App.css';

function getPlayerId() {
  let id = localStorage.getItem('hiddenbridge_playerId');
  if (!id) {
    id = 'p_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    localStorage.setItem('hiddenbridge_playerId', id);
  }
  return id;
}

function App() {
  const [playerId] = useState(getPlayerId);
  const [roomCode, setRoomCode] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [myHand, setMyHand] = useState([]);
  const [partnerNotifySeen, setPartnerNotifySeen] = useState(false);
  const unsubRef = useRef([]);

  // Check URL for room code on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlRoom = params.get('room');
    if (urlRoom) {
      setRoomCode(urlRoom.toUpperCase());
    }
  }, []);

  // Subscribe to room changes
  useEffect(() => {
    if (!roomCode) return;

    const roomRef = ref(database, `rooms/${roomCode}`);
    const unsub = onValue(roomRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setGameState(data);
        // Update my hand from the room data
        if (data.hands && data.hands[playerId]) {
          setMyHand(data.hands[playerId]);
        }
      }
    });

    unsubRef.current.push(unsub);
    return () => {
      unsubRef.current.forEach(u => u());
      unsubRef.current = [];
    };
  }, [roomCode, playerId]);

  // Reset partner notification flag on new phase
  useEffect(() => {
    if (gameState?.phase !== 'partnerNotify') {
      setPartnerNotifySeen(false);
    }
  }, [gameState?.phase]);

  // ---- Room Operations ----

  const createRoom = useCallback(async (name) => {
    const code = generateRoomCode();
    const roomRef = ref(database, `rooms/${code}`);
    await set(roomRef, {
      host: playerId,
      phase: 'lobby',
      players: {
        [playerId]: { id: playerId, name, order: 0, connected: true }
      }
    });
    setRoomCode(code);
    // Update URL
    window.history.replaceState(null, '', `?room=${code}`);
  }, [playerId]);

  const joinRoom = useCallback(async (name, code) => {
    const roomRef = ref(database, `rooms/${code}`);
    const snapshot = await get(roomRef);
    const data = snapshot.val();
    if (!data) {
      alert('Room not found!');
      return;
    }
    const playerCount = data.players ? Object.keys(data.players).length : 0;
    if (playerCount >= 4) {
      // Check if reconnecting
      if (data.players[playerId]) {
        setRoomCode(code);
        window.history.replaceState(null, '', `?room=${code}`);
        return;
      }
      alert('Room is full!');
      return;
    }
    if (data.phase !== 'lobby') {
      alert('Game already in progress!');
      return;
    }
    await update(ref(database, `rooms/${code}/players/${playerId}`), {
      id: playerId, name, order: playerCount, connected: true
    });
    setRoomCode(code);
    window.history.replaceState(null, '', `?room=${code}`);
  }, [playerId]);

  const startGame = useCallback(async () => {
    if (!roomCode || !gameState) return;
    const players = gameState.players;
    const playerIds = Object.keys(players);
    if (playerIds.length < 4) return;

    // Shuffle and deal
    const deck = shuffleDeck(createDeck());
    const handsByOrder = dealCards(deck);

    // Map order-based hands to player IDs
    const hands = {};
    const playersByOrder = playerIds.sort((a, b) => players[a].order - players[b].order);
    playersByOrder.forEach((pid, i) => {
      hands[pid] = handsByOrder[i];
    });

    // Random first bidder
    const firstBidderIndex = Math.floor(Math.random() * 4);
    const firstBidderId = playersByOrder[firstBidderIndex];

    await update(ref(database, `rooms/${roomCode}`), {
      phase: 'bidding',
      hands,
      bidding: {
        currentBidder: firstBidderId,
        bids: [],
        firstBidderIndex
      },
      currentTrick: null,
      tricks: {},
      completedTricks: null,
      calledCard: null,
      results: null
    });
  }, [roomCode, gameState]);

  // ---- Bidding ----

  const makeBid = useCallback(async (level, suit) => {
    if (!roomCode || !gameState?.bidding) return;
    const bids = gameState.bidding.bids || [];
    const newBid = { playerId, level, suit, action: 'bid' };
    const newBids = [...bids, newBid];

    // Determine next bidder
    const playerOrder = Object.values(gameState.players).sort((a, b) => a.order - b.order);
    const currentIdx = playerOrder.findIndex(p => p.id === playerId);
    const nextBidderId = playerOrder[(currentIdx + 1) % 4].id;

    const updates = {
      'bidding/bids': newBids,
      'bidding/currentBidder': nextBidderId
    };

    // Check if bidding is complete
    if (isBiddingComplete(newBids)) {
      const winner = getBiddingWinner(newBids);
      updates['bidding/winner'] = winner.playerId;
      updates['bidding/contract'] = { level: winner.level, suit: winner.suit };
      updates['phase'] = 'callPartner';
    }

    await update(ref(database, `rooms/${roomCode}`), updates);
  }, [roomCode, gameState, playerId]);

  const passBid = useCallback(async () => {
    if (!roomCode || !gameState?.bidding) return;
    const bids = gameState.bidding.bids || [];
    const newBids = [...bids, { playerId, action: 'pass' }];

    const playerOrder = Object.values(gameState.players).sort((a, b) => a.order - b.order);
    const currentIdx = playerOrder.findIndex(p => p.id === playerId);
    const nextBidderId = playerOrder[(currentIdx + 1) % 4].id;

    const updates = {
      'bidding/bids': newBids,
      'bidding/currentBidder': nextBidderId
    };

    if (isBiddingComplete(newBids)) {
      const winner = getBiddingWinner(newBids);
      if (winner) {
        updates['bidding/winner'] = winner.playerId;
        updates['bidding/contract'] = { level: winner.level, suit: winner.suit };
        updates['phase'] = 'callPartner';
      } else {
        // All passed — redeal
        const deck = shuffleDeck(createDeck());
        const handsByOrder = dealCards(deck);
        const hands = {};
        const playersByOrder = playerOrder.map(p => p.id);
        playersByOrder.forEach((pid, i) => {
          hands[pid] = handsByOrder[i];
        });
        const firstBidderIndex = Math.floor(Math.random() * 4);
        updates['hands'] = hands;
        updates['bidding/bids'] = [];
        updates['bidding/currentBidder'] = playersByOrder[firstBidderIndex];
        updates['bidding/firstBidderIndex'] = firstBidderIndex;
      }
    }

    await update(ref(database, `rooms/${roomCode}`), updates);
  }, [roomCode, gameState, playerId]);

  // ---- Call Partner ----

  const callPartnerCard = useCallback(async (card) => {
    if (!roomCode) return;
    await update(ref(database, `rooms/${roomCode}`), {
      calledCard: card,
      phase: 'partnerNotify'
    });
  }, [roomCode]);

  // ---- Partner notification continue ----

  const partnerNotifyContinue = useCallback(async () => {
    setPartnerNotifySeen(true);
    // Declarer starts first trick
    if (gameState?.bidding?.winner === playerId) {
      const playerIds = Object.keys(gameState.players);
      const tricks = {};
      playerIds.forEach(pid => tricks[pid] = 0);

      await update(ref(database, `rooms/${roomCode}`), {
        phase: 'playing',
        currentTrick: [],
        currentTurn: playerId,
        currentLeader: playerId,
        tricks,
        trickNumber: 1,
        completedTricks: []
      });
    }
  }, [roomCode, gameState, playerId]);

  // ---- Play Card ----

  const playCard = useCallback(async (card) => {
    if (!roomCode || !gameState) return;

    const currentTrick = gameState.currentTrick || [];
    const newTrickEntry = { playerId, card };
    const newTrick = [...currentTrick, newTrickEntry];

    // Remove card from hand
    const newHand = myHand.filter(c => !cardsEqual(c, card));
    const updates = {};
    updates[`hands/${playerId}`] = newHand;
    updates['currentTrick'] = newTrick;

    if (newTrick.length === 4) {
      // Trick complete — evaluate winner
      const trumpSuit = gameState.bidding?.contract?.suit || null;
      const winner = getTrickWinner(newTrick, trumpSuit);
      const winnerId = winner.playerId;

      // Update trick counts
      const tricks = { ...gameState.tricks };
      tricks[winnerId] = (tricks[winnerId] || 0) + 1;

      const completedTricks = [...(gameState.completedTricks || []), newTrick];
      const trickNumber = (gameState.trickNumber || 1) + 1;

      updates['tricks'] = tricks;
      updates['completedTricks'] = completedTricks;
      updates['trickNumber'] = trickNumber;

      if (trickNumber > 13) {
        // Game over — determine results
        const calledCard = gameState.calledCard;
        const declarerId = gameState.bidding.winner;
        let partnerId = null;

        // Find who held the called card at start (check all completed tricks + remaining hands)
        const allPlayerIds = Object.keys(gameState.players);
        for (const pid of allPlayerIds) {
          if (pid === declarerId) continue;
          // Check if they played the called card
          for (const trick of completedTricks) {
            for (const entry of trick) {
              if (entry.playerId === pid && cardsEqual(entry.card, calledCard)) {
                partnerId = pid;
              }
            }
          }
          // Check remaining hands
          const hand = pid === playerId ? newHand : (gameState.hands?.[pid] || []);
          if (hand.some(c => cardsEqual(c, calledCard))) {
            partnerId = pid;
          }
        }
        // Edge case: declarer called their own card
        if (!partnerId) partnerId = declarerId;

        const declarerTeam = [declarerId, partnerId].filter((v, i, a) => a.indexOf(v) === i);
        const defenderTeam = allPlayerIds.filter(pid => !declarerTeam.includes(pid));

        const declarerTricks = declarerTeam.reduce((sum, pid) => sum + (tricks[pid] || 0), 0);
        const defenderTricks = defenderTeam.reduce((sum, pid) => sum + (tricks[pid] || 0), 0);
        const required = 6 + (gameState.bidding.contract.level || 0);
        const bidMet = declarerTricks >= required;

        updates['phase'] = 'results';
        updates['results'] = {
          declarerTeam, defenderTeam, declarerTricks, defenderTricks,
          bidMet, declarerId, partnerId
        };
        updates['currentTrick'] = [];
        updates['currentTurn'] = null;
      } else {
        // Next trick — winner leads
        updates['currentTrick'] = [];
        updates['currentTurn'] = winnerId;
        updates['currentLeader'] = winnerId;
      }
    } else {
      // Next player's turn
      const playerOrder = Object.values(gameState.players).sort((a, b) => a.order - b.order);
      const currentIdx = playerOrder.findIndex(p => p.id === playerId);
      const nextId = playerOrder[(currentIdx + 1) % 4].id;
      updates['currentTurn'] = nextId;
    }

    await update(ref(database, `rooms/${roomCode}`), updates);
  }, [roomCode, gameState, playerId, myHand]);

  // ---- New Game ----

  const newGame = useCallback(async () => {
    if (!roomCode) return;
    await update(ref(database, `rooms/${roomCode}`), {
      phase: 'lobby',
      hands: null,
      bidding: null,
      calledCard: null,
      currentTrick: null,
      currentTurn: null,
      currentLeader: null,
      tricks: null,
      trickNumber: null,
      completedTricks: null,
      results: null
    });
    setMyHand([]);
    setPartnerNotifySeen(false);
  }, [roomCode]);

  // ---- Derived State ----

  const phase = gameState?.phase || 'lobby';
  const players = gameState?.players || {};
  const isHost = gameState?.host === playerId;
  const isInRoom = roomCode && players[playerId];

  // For partner notification / gameplay
  const calledCard = gameState?.calledCard;
  const isSecretPartner = calledCard && myHand.some(c => cardsEqual(c, calledCard));
  const isDeclarerPhase = gameState?.bidding?.winner === playerId;

  // ---- Render ----

  // If we have a room code from URL but not in room yet, auto-join flow
  const effectivePhase = (!isInRoom && roomCode) ? 'lobby' : phase;
  // If partner notif has been seen or phase moved past it
  const showPartnerNotify = phase === 'partnerNotify' && !partnerNotifySeen;

  return (
    <div className="app">
      <div className="app__bg" />
      {effectivePhase === 'lobby' && (
        <Lobby
          room={isInRoom ? roomCode : null}
          playerId={playerId}
          players={players}
          isHost={isHost}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onStartGame={startGame}
        />
      )}

      {effectivePhase === 'bidding' && (
        <Bidding
          players={players}
          playerId={playerId}
          bids={gameState?.bidding?.bids || []}
          currentBidder={gameState?.bidding?.currentBidder}
          myHand={myHand}
          onBid={makeBid}
          onPass={passBid}
        />
      )}

      {effectivePhase === 'callPartner' && (
        <CallPartner
          isDeclarerView={isDeclarerPhase}
          declarerName={players[gameState?.bidding?.winner]?.name || 'Declarer'}
          onCallCard={callPartnerCard}
          myHand={myHand}
        />
      )}

      {showPartnerNotify && calledCard && (
        <PartnerNotification
          isSecretPartner={isSecretPartner}
          calledCard={calledCard}
          onContinue={partnerNotifyContinue}
        />
      )}

      {(effectivePhase === 'playing' || (effectivePhase === 'partnerNotify' && partnerNotifySeen)) && gameState?.currentTurn && (
        <GamePlay
          players={players}
          playerId={playerId}
          myHand={myHand}
          currentTrick={gameState.currentTrick || []}
          trickCounts={gameState.tricks}
          currentLeader={gameState.currentLeader}
          currentTurn={gameState.currentTurn}
          trumpSuit={gameState.bidding?.contract?.suit}
          calledCard={calledCard}
          isSecretPartner={isSecretPartner}
          trickNumber={gameState.trickNumber}
          onPlayCard={playCard}
        />
      )}

      {effectivePhase === 'results' && gameState?.results && (
        <Results
          players={players}
          declarerTeam={gameState.results.declarerTeam}
          defenderTeam={gameState.results.defenderTeam}
          declarerTricks={gameState.results.declarerTricks}
          defenderTricks={gameState.results.defenderTricks}
          contract={gameState.bidding?.contract}
          bidMet={gameState.results.bidMet}
          calledCard={calledCard}
          declarerId={gameState.results.declarerId}
          partnerId={gameState.results.partnerId}
          onNewGame={newGame}
        />
      )}
    </div>
  );
}

export default App;
