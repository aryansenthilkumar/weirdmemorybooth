import { useScrollProgress } from '../../lib/useScrollProgress';

export function Story() {
  const { ref, p } = useScrollProgress<HTMLElement>(3);
  return (
    <section id="story" className="story" ref={ref} aria-labelledby="story-title">
      <div className="sticky">
        <div className="wrap story__wrap">
          <div className="story__copy">
            <p className="eyebrow">Why the booth exists</p>
            <h2 id="story-title" className="display">
              Some moments deserve more than a <em>camera roll.</em>
            </h2>
            <p className={`story__line ${p > 0.18 ? 'is-on' : ''}`}>
              We take hundreds of photos at every game, dance and hangout. Most of them end up buried a thousand swipes deep.
            </p>
            <p className={`story__line ${p > 0.5 ? 'is-on' : ''}`}>
              So we built a booth that turns your favorite one into something you can actually hold — and take everywhere.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
