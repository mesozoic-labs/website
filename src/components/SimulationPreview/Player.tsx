import {useEffect, useId, useRef, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {pauseOtherRecordings} from '../AnimalPage/MovementStudy';
import styles from './styles.module.css';

type Props = {
  src: string;
  poster: string;
  label: string;
  duration: string;
  descriptionId: string;
};

// Keep native playback for visitors without JS. Once hydrated the entire
// still starts playback in the initiating gesture, including on mobile Safari.
export function Player({src, poster, label, duration, descriptionId}: Props) {
  const timeId = useId();
  const hydrated = useIsBrowser();
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const covered = hydrated && !started && !failed;

  useEffect(() => {
    if (started) ref.current?.focus({preventScroll: true});
  }, [started]);

  function play() {
    const player = ref.current;
    if (!player) return;
    setStarted(true);
    player.play().catch(error => {
      // A second play or navigation may have deliberately interrupted playback.
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setFailed(true);
    });
  }

  return (
    <div className={styles.player}>
      <video
        ref={ref}
        controls={!covered}
        playsInline
        preload="none"
        src={src}
        poster={poster}
        aria-label={label + ' (silent video)'}
        aria-describedby={descriptionId}
        aria-hidden={covered || undefined}
        onPlay={event => {
          setStarted(true);
          pauseOtherRecordings(event.currentTarget);
        }}
        onError={() => setFailed(true)}
      />
      {covered && (
        <button
          className={styles.cover}
          type="button"
          onClick={play}
          aria-label={'Play ' + label}
          aria-describedby={descriptionId + ' ' + timeId}
        >
          <span className={styles.start}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 3L21 12 6 21Z" fill="currentColor" />
            </svg>
            Play
          </span>
        </button>
      )}
      {covered && (
        <span className={styles.time} id={timeId}>
          <span className="sr-only">Duration </span>
          {duration}
        </span>
      )}
      {failed && (
        <p className={styles.error} role="status">
          Playback failed. <a href={src}>Open the video directly</a>
        </p>
      )}
    </div>
  );
}
