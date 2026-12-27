import {useEffect, useRef, useState, type ComponentProps, type MouseEvent, type ReactElement} from 'react';
import {createPortal} from 'react-dom';
import styles from './styles.module.css';

type Image = ComponentProps<'img'>;

function useLarge(picture: Image) {
  const [open, setOpen] = useState(false);
  // Not here but at the end of the page: a dialog inside a paragraph would end the paragraph.
  return {show: () => setOpen(true), large: open && createPortal(<Large {...picture} onClose={() => setOpen(false)} />, document.body)};
}

/** A picture of a guide opens large. */
export function Picture(props: Image) {
  const {show, large} = useLarge(props);
  return (
    <>
      <button type="button" className={styles.picture} aria-label={`Open the picture large: ${props.alt}`} onClick={show}>
        <img {...props} loading="lazy" decoding="async" />
      </button>
      {large}
    </>
  );
}

/** A link to a picture opens it in the same way. Without JavaScript it leads to the file. */
export function PictureLink({children}: {children: ReactElement<Image>}) {
  const {src, alt} = children.props, {show, large} = useLarge(children.props);
  const open = (event: MouseEvent) => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey) { event.preventDefault(); show(); } };
  return <><a href={src} onClick={open}>{alt}</a>{large}</>;
}

function Large({src, alt, width, height, onClose}: Image & {onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null), hasLeft = useRef(false);
  // "Back" on a phone closes what fills the screen. So the picture is a step of its own in the browser's history, and
  // every way to close it leaves that step. The website's router must not hear of it: the page stays where it is.
  useEffect(() => {
    const leave = (event: PopStateEvent) => { event.stopImmediatePropagation(); hasLeft.current = true; dialog.current?.close(); onClose(); };
    dialog.current?.showModal();
    history.pushState(history.state, '');
    addEventListener('popstate', leave, {capture: true, once: true});
    return () => removeEventListener('popstate', leave, true);
  }, []);
  return (
    <dialog ref={dialog} className={styles.large} aria-label={alt} onClose={() => { if (!hasLeft.current) history.back(); }}>
      <button type="button" onClick={() => dialog.current?.close()}>Close</button>
      <div className={styles.scroll} tabIndex={0}><img src={src} alt={alt} width={width} height={height} /></div>
    </dialog>
  );
}
