import { site } from '../../config/site';
import { compare, mission, values, vision } from '../../config/content';

export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="wrap">
        <div className="about__wrap">
          <div className="about__lead" data-reveal>
            <p className="eyebrow">About Us · Mission & Vision</p>
            <h2 id="about-title" className="display">
              By students, <em>for students.</em>
            </h2>
            <p className="about__big">
              We’re a team of {site.community} students who wanted the good moments to be easier to hold on to.
            </p>
            <p>
              Instead of letting your favorite photos disappear into a camera roll, we turn them into affordable, personal keepsakes you can carry every day.
              We combine the fun of a photo booth with the personalization of a custom keepsake — without the wait.
            </p>
          </div>
          <div className="about__notes" data-reveal>
            <figure className="note note--mission">
              <figcaption>Our mission</figcaption>
              <blockquote>{mission}</blockquote>
            </figure>
            <figure className="note note--vision">
              <figcaption>Our vision</figcaption>
              <blockquote>{vision}</blockquote>
            </figure>
          </div>
        </div>
        <div className="about__unique" data-reveal>
          <h3>What makes us unique</h3>
          <div className="compare">
            <div>
              <p className="compare__h">A traditional photo booth</p>
              <ul>
                {compare.them.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div className="compare__us">
              <p className="compare__h">The Memory Booth</p>
              <ul>
                {compare.us.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="about__values" data-reveal>
          <h3>What we stand for</h3>
          <ul aria-label="Our values">
            {values.map((v) => (
              <li key={v.title}>
                <strong>{v.title}</strong>
                <span>{v.body}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
