import {useId, useRef} from 'react';
import styles from './styles.module.css';

/** A slider that shows and says its value. */
export default function Slider({label, unit, value, onChange, note, ...range}: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (value: number) => void; note?: (value: number) => string;
}) {
  const id = useId(), before = useRef(value), text = Math.round(value) + unit + (note ? `, ${note(value)}` : '');
  return (
    <div className={styles.slider}>
      <label htmlFor={id}>{label}</label> <output htmlFor={id} aria-live="off">{text}</output>
      {/* A finger that only scrolls the page can touch the slider on its way. Then its old value comes back. */}
      <input id={id} type="range" {...range} value={Math.round(value)} aria-valuetext={text} onChange={event => onChange(Number(event.target.value))}
        onPointerDown={() => { before.current = value; }} onPointerCancel={() => onChange(before.current)} />
    </div>
  );
}
