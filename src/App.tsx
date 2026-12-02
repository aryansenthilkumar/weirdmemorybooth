import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { IntroController } from './components/intro/IntroController';
import { BoothOverlay } from './components/intro/BoothOverlay';
import { Nav } from './components/Nav';
import { Hero } from './components/sections/Hero';
import { Story } from './components/sections/Story';
import { HowItWorks } from './components/sections/HowItWorks';
import { Customize } from './components/sections/Customize';
import { Everywhere } from './components/sections/Everywhere';
import { MemoriesWall } from './components/sections/MemoriesWall';
import { About } from './components/sections/About';
import { Visit } from './components/sections/Visit';
import { Journey } from './components/sections/Journey';
import { Products } from './components/sections/Products';
import { Faq } from './components/sections/Faq';
import { Newsletter } from './components/sections/Newsletter';
import { Contact } from './components/sections/Contact';
import { Blog, Team, VideoFeature } from './components/sections/Deferred';
import { MemoryMate } from './components/MemoryMate';
import { StoryMaker } from './components/StoryMaker';
import { Footer } from './components/Footer';
import { MemoryPill } from './components/MemoryPill';
import { CssStage } from './components/fallback/CssStage';
import { detectWebGL } from './lib/env';
import { measureLayout } from './state/layout';
import { useScene } from './state/sceneStore';
import { useIntro } from './state/introStore';

const Stage = lazy(() => import('./three/Stage'));

class GLBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useLayoutMeasure() {
  useEffect(() => {
    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measureLayout);
    };
    run();
    window.addEventListener('resize', run);
    window.addEventListener('orientationchange', run);
    document.fonts?.ready.then(run);
    const ro = new ResizeObserver(run);
    ro.observe(document.body);
    return () => {
      window.removeEventListener('resize', run);
      window.removeEventListener('orientationchange', run);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);
}

export default function App() {
  const [gl, setGl] = useState(() => detectWebGL());
  const setWebgl = useScene((s) => s.setWebgl);
  useEffect(() => {
    setWebgl(gl);
    if (!gl) useIntro.setState({ stageReady: true });
  }, [gl, setWebgl]);
  useLayoutMeasure();
  const fail = () => setGl(false);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <IntroController />
      {gl ? (
        <GLBoundary onError={fail}>
          <Suspense fallback={null}>
            <Stage onFail={fail} />
          </Suspense>
        </GLBoundary>
      ) : (
        <CssStage />
      )}
      <Nav />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Story />
        <HowItWorks />
        <Products />
        <Customize />
        <Everywhere />
        <Journey />
        <MemoriesWall />
        <About />
        <Team />
        <Blog />
        <VideoFeature />
        <Faq />
        <Newsletter />
        <Contact />
        <Visit />
      </main>
      <Footer />
      <MemoryPill />
      <MemoryMate />
      <StoryMaker />
      <BoothOverlay />
      <div className="grain" aria-hidden="true" />
    </>
  );
}
