import {useId} from 'react';
import styles from './styles.module.css';

/** A slider that shows and says its value. */
export default function Slider({label, unit, value, onChange, note, ...range}: {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  onChange: (value: number) => void; note?: (value: number) => string;
}) {
  const id = useId(), text = Math.round(value) + unit + (note ? `, ${note(value)}` : '');
  return (
    <div className={styles.slider}>
      <label htmlFor={id}>{label}</label> <output htmlFor={id}>{text}</output>
      <input id={id} type="range" {...range} value={Math.round(value)} aria-valuetext={text} onChange={event => onChange(Number(event.target.value))} />
    </div>
  );
}
