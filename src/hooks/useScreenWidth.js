import { useEffect, useState } from 'react';

/**
 * The current window width, as React state.
 *
 * The layout engine needs the screen width as an input, and an engine cannot
 * read the DOM - so this hook turns a browser event into state, React
 * re-renders, and the engine recomputes the layout. That is why WebMorph
 * reflows into one column when you drag the window narrow.
 *
 * Resize events fire very fast, so updates are throttled to one per animation
 * frame instead of one per event.
 */
export default function useScreenWidth() {
  const [width, setWidth] = useState(() =>
    typeof window === 'undefined' ? 1440 : window.innerWidth
  );

  useEffect(() => {
    let frame = 0;

    const handleResize = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setWidth(window.innerWidth));
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frame);
    };
  }, []);

  return width;
}
