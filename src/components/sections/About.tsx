import { site } from '../../config/site';

export function About() {
  return (
    <section id="about" className="about" aria-labelledby="about-title">
      <div className="wrap about__wrap">
        <div className="about__lead" data-reveal>
          <p className="eyebrow">About The Memory Booth</p>
          <h2 id="about-title" className="display">
            By students, <em>for students.</em>
          </h2>
        </div>
        <div className="about__body" data-reveal>
          <p className="about__big">
            We’re a team of {site.community} students who wanted the good moments to be easier to hold on to.
          </p>
          <p>
            Instead of letting your favorite photos disappear into a camera roll, we turn them into affordable, personal keepsakes you can carry every day.
          </p>
          <ul className="about__vibes" aria-label="What we’re about">
            <li>
              <strong>Fun first.</strong> Props, friends, a little chaos.
            </li>
            <li>
              <strong>Actually affordable.</strong> {site.priceLabel}, made right in front of you.
            </li>
            <li>
              <strong>Totally yours.</strong> Your photo, your charm, your moment.
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
