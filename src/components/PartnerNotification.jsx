import { useEffect, useState } from 'react';
import { SUIT_SYMBOLS } from '../gameLogic';
import Card from './Card';

export default function PartnerNotification({ isSecretPartner, calledCard, onContinue }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Animate in
    setTimeout(() => setShow(true), 100);
    // Auto-advance
    const timer = setTimeout(onContinue, 4000);
    return () => clearTimeout(timer);
  }, [onContinue]);

  return (
    <div className={`partner-notify ${show ? 'partner-notify--visible' : ''}`}>
      <div className="partner-notify__card-display">
        <p className="partner-notify__label">Partner card called:</p>
        <Card card={calledCard} />
        <p className="partner-notify__card-name">
          {calledCard.rank} of {SUIT_SYMBOLS[calledCard.suit]} {calledCard.suit}
        </p>
      </div>

      {isSecretPartner ? (
        <div className="partner-notify__message partner-notify__message--secret">
          <span className="partner-notify__emoji">🤫</span>
          <h2>You're the Secret Partner!</h2>
          <p>Keep it hidden. Play it cool.</p>
        </div>
      ) : (
        <div className="partner-notify__message partner-notify__message--normal">
          <span className="partner-notify__emoji">🃏</span>
          <h2>Partner Has Been Called</h2>
          <p>Can you figure out who it is?</p>
        </div>
      )}

      <button className="btn btn--secondary" onClick={onContinue}>
        Continue →
      </button>
    </div>
  );
}
