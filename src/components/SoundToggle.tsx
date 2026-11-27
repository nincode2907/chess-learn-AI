import { useState } from 'react';
import { isSoundEnabled, playSound, setSoundEnabled } from '../sound.ts';

export function SoundToggle() {
  const [on, setOn] = useState(isSoundEnabled);
  return (
    <button
      type="button"
      className={`sound-toggle ${on ? 'on' : 'off'}`}
      aria-pressed={on}
      title={on ? 'Tắt âm thanh' : 'Bật âm thanh'}
      onClick={() => {
        const next = !on;
        setSoundEnabled(next);
        setOn(next);
        if (next) playSound('move');
      }}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" stroke="none" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a8 8 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l5 5m0-5l-5 5" />
        )}
      </svg>
      <span>{on ? 'Âm thanh' : 'Tắt tiếng'}</span>
    </button>
  );
}
