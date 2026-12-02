import { benefits, included } from '../../config/content';
import { site } from '../../config/site';
import { CssKeychain } from '../fallback/CssKeychain';

/** Products & Services: what we sell, what it costs, and why it's worth it. */
export function Products() {
  return (
    <section id="products" className="products" aria-labelledby="products-title">
      <div className="wrap">
        <div className="products__head" data-reveal>
          <p className="eyebrow">Products & Services</p>
          <h2 id="products-title" className="display">
            One keepsake. <em>One clear price.</em>
          </h2>
        </div>

        <div className="products__grid">
          <article className="product" data-reveal>
            <div className="product__visual" aria-hidden="true">
              <CssKeychain size="lg" />
            </div>
            <div className="product__body">
              <p className="product__kicker">Product</p>
              <h3>The Personalized Photo Keychain</h3>
              <p className="product__price">
                <strong>{site.priceLabel}</strong> each
              </p>
              <p>
                Your favorite photo, printed instantly and sealed inside a clear acrylic keychain — finished with a metal ring and a decorative charm you
                choose. Made on the spot, so you walk away carrying it.
              </p>
              <ul className="product__list">
                {included.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <a className="btn btn--primary" href="#customize">
                Design yours
              </a>
            </div>
          </article>

          <article className="service" data-reveal>
            <p className="product__kicker">Service</p>
            <h3>The Memory Booth Experience</h3>
            <p>
              A pop-up photo booth for school events — backdrop, props, instant printing and keychain assembly, all in one stop. Squeeze in with your
              friends, pick your favorite shot, and we turn it into your keychain while you wait.
            </p>
            <p className="service__where">Where: Northview school events and our planned 3DE Market Day launch.</p>
            <a className="link" href="#how">
              See how it works
            </a>
          </article>
        </div>

        <div className="benefits" data-reveal>
          <h3>Why students love it</h3>
          <ul>
            {benefits.map((b) => (
              <li key={b.title}>
                <strong>{b.title}</strong>
                <span>{b.body}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
