import {ReplayChoice} from './ReplayChoice';
import styles from './scriptedReplay.module.css';

interface ScriptedReplayProps {
  src: string;
  title: string;
  subtitle: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export function ScriptedReplay({src, title, subtitle, alt, caption, width, height}: ScriptedReplayProps) {
  return (
    <ReplayChoice title={title} subtitle={subtitle}>
      <figure className={styles.replay}>
        <img src={src} alt={alt} width={width} height={height} loading="lazy" />
        <figcaption>
          {caption} <a href={src}>Open full-size replay</a>
        </figcaption>
      </figure>
    </ReplayChoice>
  );
}
