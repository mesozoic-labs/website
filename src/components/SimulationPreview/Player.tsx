import {useEffect, useId, useRef, useState, type ReactNode} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {pauseOtherRecordings} from '../AnimalPage/MovementStudy';
import styles from './styles.module.css';

type Props = {
  clip: 'walk' | 'balance' | 'dashboard' | 'glide';
  src: string;
  poster: string;
  label: string;
  duration: string;
  descriptionId: string;
  renderModel?: (play: ReactNode) => ReactNode;
};

// Keep native playback for visitors without JS. Once hydrated the entire
// still starts playback in the initiating gesture, including on mobile Safari.
export function Player({clip, src, poster, label, duration, descriptionId, renderModel}: Props) {
  const timeId = useId();
  const hydrated = useIsBrowser();
  const ref = useRef<HTMLVideoElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const covered = !started && !failed;
  const videoProps = {
    playsInline: true,
    preload: 'none',
    poster,
    'aria-label': label + ' (silent video)',
    'aria-describedby': descriptionId,
  } as const;

  useEffect(() => {
    if (started) ref.current?.focus({preventScroll: true});
    else if (restoreFocus.current) {
      trigger.current?.focus({preventScroll: true});
      restoreFocus.current = false;
    }
  }, [started]);

  function close() {
    const player = ref.current;
    if (player) {
      player.pause();
      player.removeAttribute('src');
      player.load();
    }
    restoreFocus.current = true;
    setFailed(false);
    setStarted(false);
  }

  function play() {
    const player = ref.current;
    if (!player) return;
    // WebKit can fetch an MP4 even with preload="none". Assign the URL
    // and start playback in the same trusted gesture.
    player.src = src;
    setStarted(true);
    player.play().catch(error => {
      // A second play or navigation may have deliberately interrupted playback.
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setFailed(true);
    });
  }

  if (!hydrated) {
    const fallback = (
      <noscript>
        <video {...videoProps} controls src={src} />
      </noscript>
    );
    if (renderModel)
      return (
        <>
          {renderModel(null)}
          <div className={styles.fallback}>{fallback}</div>
        </>
      );
    return (
      <div className={styles.player} style={{aspectRatio: '8 / 5', backgroundImage: 'url(' + poster + ')'}}>
        {fallback}
      </div>
    );
  }

  const playLabel = clip === 'balance' ? 'Play balance trial' : 'Play walk';
  const playButton = (
    <button
      ref={trigger}
      className={renderModel ? styles.playWalk : styles.cover}
      type="button"
      onClick={play}
      aria-label={(renderModel ? playLabel + ' · ' : 'Play ') + label}
      aria-describedby={descriptionId + ' ' + timeId}
    >
      <span className={styles.start}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6 3L21 12 6 21Z" fill="currentColor" />
        </svg>
        {renderModel ? playLabel : 'Play'}
      </span>
    </button>
  );

  return (
    <>
      {covered && renderModel?.(playButton)}
      <div
        className={styles.player}
        hidden={!!renderModel && covered}
        onKeyDown={event => {
          if (renderModel && event.key === 'Escape') close();
        }}
      >
        <video
          ref={ref}
          data-clip={clip}
          {...videoProps}
          poster={renderModel && covered ? undefined : poster}
          controls={!covered}
          tabIndex={covered ? undefined : 0}
          aria-hidden={covered || undefined}
          onPlay={event => {
            setStarted(true);
            pauseOtherRecordings(event.currentTarget);
          }}
          onError={() => setFailed(true)}
        />
        {covered && !renderModel && playButton}
        {renderModel && !covered && (
          <div className={styles.returnBar}>
            <span>{clip === 'balance' ? 'Trained balance preview' : 'Scripted walk · MuJoCo'}</span>
            <button type="button" onClick={close}>
              Back to model
            </button>
          </div>
        )}
        {covered && (
          <span className={renderModel ? 'sr-only' : styles.time} id={timeId}>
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
    </>
  );
}
