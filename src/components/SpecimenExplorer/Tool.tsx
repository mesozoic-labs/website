import type {Direction} from './viewport';

type IconName = 'model' | 'person' | 'close' | Direction | 'minus' | 'plus' | 'reset';
const iconPaths: Record<IconName, string> = {
  model: 'M12 2.5 21 7.4v9.2l-9 4.9-9-4.9V7.4L12 2.5Zm0 9.6 9-4.7M3 7.4l9 4.7v9.4',
  person: 'M14.5 4.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM5 9l7 1 7-1m-7 1v5m0 0-3.5 7m3.5-7 3.5 7',
  close: 'm6 6 12 12M18 6 6 18',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  up: 'm6 15 6-6 6 6',
  down: 'm6 9 6 6 6-6',
  minus: 'M5 12h14',
  plus: 'M5 12h14m-7-7v14',
  reset: 'M4 10a8 8 0 1 1 1 7M4 5v5h5',
};

export function Icon({name}: {name: IconName}) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[name]} />
    </svg>
  );
}

/** A button of a 3D view. */
export function Tool({icon, label, action}: {icon: IconName; label: string; action: () => void}) {
  return <button type="button" onClick={action} aria-label={label} title={label}><Icon name={icon} /></button>;
}
