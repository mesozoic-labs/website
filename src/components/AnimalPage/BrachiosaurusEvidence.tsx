import styles from './brachiosaurusEvidence.module.css';

export default function BrachiosaurusEvidence({image}: {image: string}) {
  return (
    <div className={styles.plate}>
      <img
        src={image}
        width={1600}
        height={800}
        alt="Side view of the model. Label 1 marks the upper arm and thigh, 2 the lower forelimb, and 3 the head."
      />
      <svg className={styles.lines} viewBox="0 0 800 400" aria-hidden="true" focusable="false">
        <path d="M309 270 L337 291 H404 L432 270 M431 341 H511 M655 32 L695 66 H724" />
      </svg>
      <span className={styles.upperLimbs} aria-hidden="true">
        1
      </span>
      <span className={styles.forelimb} aria-hidden="true">
        2
      </span>
      <span className={styles.head} aria-hidden="true">
        3
      </span>
    </div>
  );
}
