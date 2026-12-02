/**
 * Sections whose content the team will supply later. Each renders nothing
 * (and adds no nav link) until real content is added in config/content.ts.
 */
import { blog, team, video } from '../../config/content';

export function Team() {
  if (!team.length) return null;
  return (
    <section id="team" className="team" aria-labelledby="team-title">
      <div className="wrap">
        <p className="eyebrow">Meet the Team</p>
        <h2 id="team-title" className="display">
          The people behind <em>the booth.</em>
        </h2>
        <ul className="team__grid">
          {team.map((m) => (
            <li key={m.name} className="team__card">
              {m.photo && <img src={m.photo} alt={m.name} loading="lazy" />}
              <h3>{m.name}</h3>
              <p className="team__role">{m.role}</p>
              <p>{m.bio}</p>
              <p className="team__fun">
                <strong>Fun fact:</strong> {m.funFact}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Blog() {
  if (!blog.length) return null;
  return (
    <section id="blog" className="blog" aria-labelledby="blog-title">
      <div className="wrap">
        <p className="eyebrow">Team Blog</p>
        <h2 id="blog-title" className="display">
          Notes from <em>the booth.</em>
        </h2>
        {blog.map((p) => (
          <article key={p.title} className="blog__post">
            {p.image && <img src={p.image} alt={p.imageAlt ?? ''} loading="lazy" />}
            <h3>{p.title}</h3>
            <p className="blog__meta">
              <time dateTime={p.date}>{new Date(`${p.date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</time>
              {p.author && <> · {p.author}</>}
            </p>
            {p.body.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}

export function VideoFeature() {
  if (!video.src) return null;
  return (
    <section id="video" className="videof" aria-labelledby="video-title">
      <div className="wrap">
        <h2 id="video-title" className="display">
          {video.title}
        </h2>
        <video src={video.src} poster={video.poster ?? undefined} controls playsInline preload="metadata" />
      </div>
    </section>
  );
}

export const deferredLinks = [
  ...(team.length ? [{ href: '#team', label: 'Meet the Team' }] : []),
  ...(blog.length ? [{ href: '#blog', label: 'Blog' }] : []),
  ...(video.src ? [{ href: '#video', label: 'Video' }] : []),
];
