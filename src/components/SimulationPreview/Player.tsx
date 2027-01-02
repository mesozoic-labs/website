import {useEffect, useId, useRef, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {resultsPath} from '@site/src/data/animals';
import page from '../AnimalPage/styles.module.css';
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
  profile?: {model: ReactNode; summary: string; resultsTo: string};
};

type ProfileProps = Omit<Props, 'descriptionId' | 'profile'> & {
  slug: string;
  query?: string;
  summary: string;
  description: string;
  children: ReactNode;
};

export function ProfileTrial({slug, query, summary, description, children, ...clip}: ProfileProps) {
  const descriptionId = useId();
  useBrokenLinks().collectAnchor('simulation');
  return (
    <div id="simulation" className={styles.profileWalk} data-simulation={slug}>
      <Player
        {...clip}
        descriptionId={descriptionId}
        profile={{model: children, summary, resultsTo: resultsPath(slug, query)}}
      />
      <span className="sr-only" id={descriptionId}>
        {description}
      </span>
    </div>
  );
}

// Keep native playback for visitors without JS. Once hydrated the entire
// still starts playback in the initiating gesture, including on mobile Safari.
export function Player({clip, src, poster, label, duration, descriptionId, profile}: Props) {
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

  const results = profile && <Link to={profile.resultsTo}>Explore results →</Link>;
  function renderModel(play: ReactNode) {
    return (
      profile && (
        <>
          <div className={page.clipActions}>
            {play}
            <span>{profile.summary}</span>
            {results}
          </div>
          {profile.model}
        </>
      )
    );
  }

  if (!hydrated) {
    const fallback = (
      <noscript>
        <video {...videoProps} controls src={src} />
      </noscript>
    );
    if (profile)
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

  const playLabel = clip === 'balance' ? 'Play balance trial' : clip === 'glide' ? 'Play glide' : 'Play walk';
  const playButton = (
    <button
      ref={trigger}
      className={profile ? styles.playWalk : styles.cover}
      type="button"
      onClick={play}
      aria-label={(profile ? playLabel + ' · ' : 'Play ') + label}
      aria-describedby={descriptionId + ' ' + timeId}
    >
      <span className={styles.start}>
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M6 3L21 12 6 21Z" fill="currentColor" />
        </svg>
        {profile ? playLabel : 'Play'}
      </span>
    </button>
  );

  return (
    <>
      {covered && renderModel(playButton)}
      <div
        className={styles.player}
        hidden={!!profile && covered}
        onKeyDown={event => {
          if (profile && event.key === 'Escape') close();
        }}
      >
        <video
          ref={ref}
          data-clip={clip}
          {...videoProps}
          poster={profile && covered ? undefined : poster}
          controls={!covered}
          tabIndex={covered ? undefined : 0}
          aria-hidden={covered || undefined}
          onPlay={event => {
            setStarted(true);
            pauseOtherRecordings(event.currentTarget);
          }}
          onError={() => setFailed(true)}
        />
        {covered && !profile && playButton}
        {profile && !covered && (
          <div className={styles.returnBar}>
            {results}
            <button type="button" onClick={close}>
              Back to model
            </button>
          </div>
        )}
        {covered && (
          <span className={profile ? 'sr-only' : styles.time} id={timeId}>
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
