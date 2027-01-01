import {useEffect, useRef, useState, type ReactNode, type SyntheticEvent} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useIsomorphicLayoutEffect from '@docusaurus/useIsomorphicLayoutEffect';
import clsx from 'clsx';
import styles from './styles.module.css';

/* The front page: every section is one picture that fills the window, with few words beside it. The pictures and the film
   lie in static/img/front under fixed names. README.md says how to replace one. */

/** Where the living half ends in the two pictures of the first screen, as a part of their width. */
const CUT = {wide: 0.598, tall: 0.508};

/** A picture that didn't load leaves its place empty, instead of its description across the headline. */
const lost = (event: SyntheticEvent<HTMLImageElement>) => event.currentTarget.classList.add(styles.lost);

const useFile = (name: string) => useBaseUrl('/img/front/') + name;

/** A picture 1920 pixels wide, and the same one with 2880 for screens with fine pixels. */
function useWide(name: string) {
  const file = useFile(name);
  return {src: `${file}.webp`, srcSet: `${file}.webp 1920w, ${file}-large.webp 2880w`, onError: lost};
}

function Scene({name, alt, className}: {name: string; alt: string; className?: string}) {
  const wide = useWide(`${name}-wide`),
    tall = useFile(`${name}-tall.webp`);
  // React 18 forwards this image hint using its lowercase HTML spelling.
  const first = {fetchpriority: 'high'};
  return (
    <picture className={className}>
      <source media="(max-aspect-ratio: 5/4), (max-width: 38em)" srcSet={tall} />
      <img {...wide} sizes="max(100vw, 178vh)" {...first} alt={alt} />
    </picture>
  );
}

/** The first screen. The living animal stands there, and once visitors see it, its rear half turns into the robot. */
export function Hero({alt, caption, children}: {alt: string; caption: string; children: ReactNode}) {
  const hero = useRef<HTMLElement>(null);
  const [state, setState] = useState<'alive' | 'changing' | 'changed'>('alive');

  // The menu lies on this picture (see the styles). Docusaurus marks the page a moment too late for links from other pages to a section.
  useIsomorphicLayoutEffect(() => {
    const {classList} = document.documentElement;
    classList.add('front');
    return () => classList.remove('front');
  }, []);

  useEffect(() => {
    const [alive, half] = Array.from(hero.current!.querySelectorAll('img'));
    // A picture can fail before React listens.
    for (const picture of [alive, half])
      if (picture.complete && !picture.naturalWidth) picture.classList.add(styles.lost);
    // With reduced motion, or if this script came late, the styles already show the finished picture.
    if (getComputedStyle(half).maskImage === 'none') return setState('changed');
    let timer = 0,
      left = false;
    const change = () => {
      sight.disconnect();
      // The change ends exactly at the cut, wherever this window shows it.
      const {naturalWidth: w, naturalHeight: h} = half,
        {width, height} = half.getBoundingClientRect();
      const shown = w * Math.max(width / w, height / h),
        place = parseFloat(getComputedStyle(half).objectPosition) / 100;
      const cut = (width - shown) * place + shown * (w > h ? CUT.wide : CUT.tall);
      half.style.setProperty('--x', `${((cut / width) * 100 - 1).toFixed(1)}%`);
      setState('changing');
      timer = window.setTimeout(() => setState('changed'), 3200);
    };
    // It waits until the animal is in sight. On phones, the question about cookies pushes it down.
    const sight = new IntersectionObserver(
      entries => {
        const {intersectionRatio, intersectionRect} = entries[entries.length - 1];
        clearTimeout(timer);
        if (intersectionRatio >= 0.8 || intersectionRect.height >= innerHeight * 0.8)
          timer = window.setTimeout(change, 900);
      },
      {threshold: Array.from({length: 21}, (_, step) => step / 20)},
    );
    const [animal, robot] = [alive, half].map(picture => picture.decode().catch(() => undefined));
    // If the animal's picture hangs, the robot shows without it.
    Promise.all([robot, Promise.race([animal, new Promise(done => setTimeout(done, 8000))])]).then(() => {
      if (!left && half.naturalWidth) sight.observe(hero.current!);
    });
    return () => {
      left = true;
      sight.disconnect();
      clearTimeout(timer);
    };
  }, []);

  return (
    <section ref={hero} className={clsx(styles.hero, styles[state])}>
      <div className={styles.say}>{children}</div>
      <p className={styles.caption}>{caption}</p>
      <Scene name="alive" alt="" />
      <Scene name="half" alt={alt} className={styles.half} />
    </section>
  );
}

/** A short silent film that ends in the picture below it. It plays once, when most of it is in sight. */
function useFilm(name?: string) {
  const place = useRef<HTMLDivElement>(null),
    file = useFile(name ?? '');
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saving = (navigator as {connection?: {saveData?: boolean}}).connection?.saveData;
    if (!name || calm || saving) return;
    const film = document.createElement('video');
    Object.assign(film, {muted: true, playsInline: true, preload: 'auto'});
    film.setAttribute('aria-hidden', 'true');
    let ready = false,
      seen = 0,
      enough = false,
      watch = 0,
      end = 0;
    const gone = () => {
      sight.disconnect();
      clearInterval(watch);
      clearTimeout(end);
      film.remove();
    };
    const play = () => {
      film.oncanplaythrough = null; // It can come twice.
      sight.disconnect();
      film.play().catch(gone);
      let at = -1; // A film that gets stuck gives way to the picture.
      watch = window.setInterval(() => {
        if (film.currentTime === at) gone();
        at = film.currentTime;
      }, 2000);
    };
    const next = () => {
      if (!ready) return;
      if (film.isConnected) {
        if (enough) play();
      } else if (!seen) place.current?.append(film); // It takes its place while nobody looks.
    };
    const sight = new IntersectionObserver(
      entries => {
        const {intersectionRatio, intersectionRect} = entries[entries.length - 1];
        seen = intersectionRatio;
        enough = seen >= 0.45 || intersectionRect.height > innerHeight / 2;
        next();
      },
      {threshold: [0, 0.1, 0.2, 0.3, 0.45]},
    );
    film.oncanplaythrough = () => {
      ready = true;
      next();
    };
    film.onended = () => {
      clearInterval(watch);
      film.className = styles.over;
      end = window.setTimeout(gone, 700);
    };
    film.onerror = gone;
    // The pictures of the first screen come first. The film loads as soon as it knows its files.
    const start = () => {
      film.innerHTML = `<source src="${file}.mp4" type="video/mp4"><source src="${file}.webm" type="video/webm">`;
      (film.lastElementChild as HTMLSourceElement).onerror = gone;
      sight.observe(place.current!);
      film.play().then(() => film.pause(), gone); // iPhones load a film only once it is to play.
    };
    if (document.readyState === 'complete') start();
    else addEventListener('load', start);
    return () => {
      removeEventListener('load', start);
      gone();
    };
  }, [name, file]);
  return place;
}

/** One section. `picture` and `film` are the names of its files. `night`: white words on black. */
export function Shot({
  id,
  title,
  picture,
  alt,
  film,
  night,
  children,
}: {
  id: string;
  title: string;
  picture: string;
  alt: string;
  film?: string;
  night?: boolean;
  children: ReactNode;
}) {
  useBrokenLinks().collectAnchor(id);
  const place = useFilm(film);
  return (
    <section
      id={id}
      className={clsx(styles.shot, styles[picture], night && styles.night)}
      aria-labelledby={`${id}-title`}
    >
      <div className={styles.say}>
        <h2 id={`${id}-title`}>{title}</h2>
        {children}
      </div>
      <div ref={place} className={styles.picture}>
        <img {...useWide(picture)} sizes="100vw" alt={alt} loading="lazy" />
      </div>
    </section>
  );
}

/** What is true about the picture: a design, a simulation, nothing built yet. */
export const Caption = ({children}: {children: ReactNode}) => <p className={styles.caption}>{children}</p>;

/** The one or two ways on. */
export const Ways = ({children}: {children: ReactNode}) => <div className={styles.ways}>{children}</div>;

/** Large numbers, each with its meaning below. */
export const Numbers = ({list}: {list: [number: string, meaning: string][]}) => (
  <dl>
    {list.map(([number, meaning]) => (
      <div key={meaning}>
        <dt>{meaning}</dt>
        <dd>{number}</dd>
      </div>
    ))}
  </dl>
);

export const {button, link, page} = styles;
