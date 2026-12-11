'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Pet3DStage, type Pet3DStageHandle } from '@/components/Pet3DStage';
import { CopyCommand } from '@/components/CopyCommand';
import { PetSfx } from '@/lib/sfx';
import {
  trackDmgDownload,
  trackNavigationClick,
  trackScrollDepth,
  trackSectionView,
  trackSoundToggle,
  trackStageMode,
  trackToyAction,
  type ScrollMilestone,
  type SectionId,
  type StageMode,
} from '@/lib/analytics';

const MODE_LABELS: Record<StageMode, string> = {
  normal: 'IDLE · 44°C · 320 LUX',
  hot: 'THERMAL · 78°C · PANTING',
  dark: 'NIGHT · 1.2 LUX · FLASHLIGHT',
  slam: 'IMU · 1.85G SLAM · DIZZY',
};

const DMG_SHA256 = '8bb86db28247951cce8744d0cc467d8d1a09ec4888d196ca15846768a3fbcffe';

export function MacPetLanding() {
  const stageRef = useRef<Pet3DStageHandle | null>(null);
  const sfx = useMemo(() => new PetSfx(), []);

  const [mode, setMode] = useState<StageMode>('normal');
  const [speech, setSpeech] = useState('Trotting across your Mac desktop!');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    return () => {
      sfx.dispose();
    };
  }, [sfx]);

  const selectMode = (nextMode: StageMode) => {
    setMode(nextMode);
    stageRef.current?.setMode(nextMode);
    trackStageMode(nextMode);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    sfx.muted = nextMuted;
    setMuted(nextMuted);
    trackSoundToggle(nextMuted);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const key = e.key.toLowerCase();
      if (key === 'b') {
        trackToyAction('bark');
        stageRef.current?.bark();
      } else if (key === 'g') {
        trackToyAction('drop_bone');
        stageRef.current?.dropBone();
      } else if (key === 'h') {
        selectMode(mode === 'hot' ? 'normal' : 'hot');
      } else if (key === 'd' || key === 'n') {
        selectMode(mode === 'dark' ? 'normal' : 'dark');
      } else if (key === 's') {
        selectMode('slam');
      } else if (key === 't' || key === 'p') {
        trackToyAction('pet');
        stageRef.current?.pet();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    const seenSections = new Set<SectionId>();
    const seenMilestones = new Set<ScrollMilestone>();
    const milestones: ScrollMilestone[] = [25, 50, 75, 100];

    const sectionEls = Array.from(document.querySelectorAll<HTMLElement>('[data-track-section]'));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const section = entry.target.getAttribute('data-track-section') as SectionId | null;
          if (section && !seenSections.has(section)) {
            seenSections.add(section);
            trackSectionView(section);
          }
        }
      },
      { threshold: 0.35 }
    );

    for (const el of sectionEls) observer.observe(el);

    const checkScrollDepth = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight;
      if (total <= 0) return;
      const reached = ((window.scrollY + window.innerHeight) / total) * 100;
      for (const milestone of milestones) {
        if (reached >= milestone && !seenMilestones.has(milestone)) {
          seenMilestones.add(milestone);
          trackScrollDepth(milestone);
        }
      }
    };

    checkScrollDepth();
    window.addEventListener('scroll', checkScrollDepth, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', checkScrollDepth);
    };
  }, []);

  return (
    <>
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          <span>ZERO STATS CLUTTER</span>
          <span>APPLE SILICON THERMAL + AMBIENT LIGHT</span>
          <span>CORNER DOGHOUSE + FLASHLIGHT MODE</span>
          <span>TOUCH ID PETS + SYNTHESIZED WAV BARKS</span>
          <span>MACOS 13+ DMG INSTALLER</span>
          <span> ZERO STATS CLUTTER</span>
          <span>APPLE SILICON THERMAL + AMBIENT LIGHT</span>
          <span>CORNER DOGHOUSE + FLASHLIGHT MODE</span>
          <span>TOUCH ID PETS + SYNTHESIZED WAV BARKS</span>
          <span>MACOS 13+ DMG INSTALLER</span>
        </div>
      </div>

      <header className="site-header">
        <div className="container nav-inner">
          <a
            href="#top"
            className="brand"
            onClick={() => trackNavigationClick('brand_logo', '#top')}
          >
            <img
              src="/assets/macpet-icon.png"
              alt="MacPet app icon"
              className="brand-icon"
              width={40}
              height={40}
            />
            <span className="brand-wordmark">MACPET</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            <a href="#features" onClick={() => trackNavigationClick('nav_features', '#features')}>
              Features
            </a>
            <a href="#sensors" onClick={() => trackNavigationClick('nav_sensors', '#sensors')}>
              Hardware Sensors
            </a>
            <a href="#controls" onClick={() => trackNavigationClick('nav_controls', '#controls')}>
              Controls
            </a>
            <a href="#download" onClick={() => trackNavigationClick('nav_download', '#download')}>
              Download
            </a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              className="btn btn-sm btn-cherub"
              aria-pressed={muted}
              onClick={toggleMute}
            >
              {muted ? 'Sound: OFF' : 'Sound: ON'}
            </button>
            <a
              href="/api/download?source=header"
              download="MacPet-0.1.0.dmg"
              className="btn btn-sm btn-primary"
              onClick={() => trackDmgDownload('header')}
            >
              Download .DMG
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero" data-track-section="hero">
          <div className="container hero-grid">
            <div>
              <div className="eyebrow-row">
                <span className="pill">v0.1.0 · macOS 13+</span>
                <span className="pill pill-sail">Built in Pure Rust</span>
                <span className="pill pill-orange">613 KB Binary</span>
              </div>

              <h1 className="hero-title">
                Don&apos;t leave your Mac <span className="accent">alone.</span>
              </h1>

              <p className="hero-copy">
                Meet <strong>MacPet</strong> — a living flat-vector dog that trots right across your macOS desktop, sleeps in its corner doghouse when the lights go out, sweats when your chip heats up, and chases bones while you work.
              </p>

              <div className="hero-cta">
                <a
                  href="/api/download?source=hero"
                  download="MacPet-0.1.0.dmg"
                  className="btn btn-primary"
                  onClick={() => trackDmgDownload('hero')}
                >
                  Download MacPet-0.1.0.dmg (1.4 MB)
                </a>
                <a
                  href="#features"
                  className="btn"
                  onClick={() => trackNavigationClick('hero_explore_features', '#features')}
                >
                  Explore Features
                </a>
              </div>

              <p className="hero-meta">
                Happy Mac, happy dog · Menu-bar companion (<code>LSUIElement</code>) · Zero Dock clutter · Zero background mic
              </p>
            </div>

            <div className="stage-card" aria-label="Interactive 3D MacPet Playground">
              <div className="stage-topbar">
                <div className="stage-dots" aria-hidden="true">
                  <span className="stage-dot red" />
                  <span className="stage-dot orange" />
                  <span className="stage-dot green" />
                </div>
                <span className="stage-status">{MODE_LABELS[mode]}</span>
              </div>

              <div style={{ position: 'relative' }}>
                <Pet3DStage
                  ref={stageRef}
                  mode={mode}
                  sfx={sfx}
                  onSay={setSpeech}
                  onModeChange={setMode}
                />
                <div className="speech-bubble" role="status" aria-live="polite">
                  {speech}
                </div>
                <div className="stage-hint">Drag to orbit · Tap dog to pet</div>
              </div>

              <div className="toy-dock">
                <div className="mode-pills" role="group" aria-label="Simulate macOS hardware sensors">
                  <button
                    type="button"
                    className="mode-btn"
                    aria-pressed={mode === 'normal'}
                    onClick={() => selectMode('normal')}
                  >
                    Normal Trot
                  </button>
                  <button
                    type="button"
                    className="mode-btn"
                    aria-pressed={mode === 'hot'}
                    onClick={() => selectMode('hot')}
                  >
                    Heat 78°C
                  </button>
                  <button
                    type="button"
                    className="mode-btn"
                    aria-pressed={mode === 'dark'}
                    onClick={() => selectMode('dark')}
                  >
                    Dark &lt;4 lux
                  </button>
                  <button
                    type="button"
                    className="mode-btn"
                    aria-pressed={mode === 'slam'}
                    onClick={() => selectMode('slam')}
                  >
                    Desk Slam
                  </button>
                </div>

                <div className="mode-pills">
                  <button
                    type="button"
                    className="btn btn-sm btn-sail"
                    onClick={() => {
                      trackToyAction('toss_ball');
                      stageRef.current?.tossBall();
                    }}
                  >
                    Toss Ball
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-orange"
                    onClick={() => {
                      trackToyAction('drop_bone');
                      stageRef.current?.dropBone();
                    }}
                  >
                    Bone (G)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      trackToyAction('bark');
                      stageRef.current?.bark();
                    }}
                  >
                    Bark (B)
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-cherub"
                    onClick={() => {
                      trackToyAction('pet');
                      stageRef.current?.pet();
                    }}
                  >
                    Pet (T)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="section section-alt" data-track-section="features">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 className="section-title">What MacPet Does</h2>
              </div>
              <p className="section-subtitle">
                Zero bloated dashboards. MacPet lives directly on your desktop and menu bar, reacting to how you actually use your Mac.
              </p>
            </div>

            <div className="bento-grid">
              <article className="card span-4 card-spring">
                <div>
                  <span className="card-tag">Desktop Physics</span>
                  <h3>Flat-Vector Trot &amp; Toss Physics</h3>
                  <p>
                    Struts across your wallpaper on a 0.6s diagonal trot cycle with curled paws, bouncing collar tag, tail swing, and dynamic ground shadow. Grab and toss him mid-air for gravity, landing bounce, and squash-and-stretch.
                  </p>
                </div>
                <div className="card-stat">
                  <span>Menu bar accessory (LSUIElement)</span>
                  <span>0.6s trot loop</span>
                </div>
              </article>

              <article className="card span-2 card-cherub">
                <div>
                  <span className="card-tag">Interactive Care</span>
                  <h3>Bones &amp; Fetch</h3>
                  <p>
                    Press <strong>G</strong> to drop a vector bone treat on the floor, toggle <strong>F</strong> to chase your cursor, or press <strong>Space</strong> to sit politely.
                  </p>
                </div>
                <div className="card-stat">
                  <span>G / F / Space</span>
                  <span>+Health +Joy</span>
                </div>
              </article>

              <article className="card span-3 card-sail">
                <div>
                  <span className="card-tag">Nighttime Doghouse</span>
                  <h3>Flashlight &amp; Sleep</h3>
                  <p>
                    A red-roofed doghouse sits in your bottom-left corner. When darkness falls (under 4 lux or <strong>N</strong>/<strong>D</strong>), MacPet flips on a tiny flashlight, trots home, and sleeps inside. Tap the house 3× to wake him!
                  </p>
                </div>
                <div className="card-stat">
                  <span>Ambient Light Sensor</span>
                  <span>&lt; 4 lux trigger</span>
                </div>
              </article>

              <article className="card span-3 card-orange">
                <div>
                  <span className="card-tag">Pure Rust Audio</span>
                  <h3>In-Memory WAV Synth</h3>
                  <p>
                    Synthesizes playful barks, angry double-barks, happy chirps, bone-chomp crunches, dizzy boings, and sleepy yawns in pure Rust via <code>NSSound</code> — no audio asset files required.
                  </p>
                </div>
                <div className="card-stat">
                  <span>6 procedural voices</span>
                  <span>Press M to mute</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="sensors" className="section" data-track-section="sensors">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 className="section-title">Apple Silicon Sensors</h2>
              </div>
              <p className="section-subtitle">
                Built against native macOS Cocoa, CoreGraphics, IOKit, and LocalAuthentication frameworks — no Electron, no heavy runtime.
              </p>
            </div>

            <div className="bento-grid">
              <article className="card span-2">
                <div>
                  <span className="card-tag">Thermals &amp; Power</span>
                  <h3>Sweats at 72°C+</h3>
                  <p>
                    Watches SoC temperature, thermal pressure, and CPU load. Plugging in MagSafe or USB-C triggers instant happy zoomies.
                  </p>
                </div>
                <div className="card-stat">
                  <span>IOKit HID + Power</span>
                  <span>H to simulate</span>
                </div>
              </article>

              <article className="card span-2">
                <div>
                  <span className="card-tag">Biometrics</span>
                  <h3>Touch ID Headpats</h3>
                  <p>
                    Probes capacitive presence and triggers LocalAuthentication petting with <strong>T</strong>, or rub your cursor across the dog for purrs.
                  </p>
                </div>
                <div className="card-stat">
                  <span>LocalAuthentication</span>
                  <span>T / P / Hover</span>
                </div>
              </article>

              <article className="card span-2">
                <div>
                  <span className="card-tag">Optional IMU</span>
                  <h3>Tilt &amp; Desk Slam</h3>
                  <p>
                    Run with <code>sudo</code> from Terminal for live gyroscope/accelerometer tilting and slam reactions, or simulate any time with <strong>S</strong>.
                  </p>
                </div>
                <div className="card-stat">
                  <span>--tui &amp; --probe modes</span>
                  <span>S to simulate</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section id="controls" className="section section-alt" data-track-section="controls">
          <div className="container">
            <div className="section-header">
              <div>
                <h2 className="section-title">Keyboard &amp; Mouse Controls</h2>
              </div>
              <p className="section-subtitle">
                Try <kbd>B</kbd>, <kbd>G</kbd>, <kbd>H</kbd>, <kbd>D</kbd>, <kbd>S</kbd>, or <kbd>T</kbd> right now on the 3D stage above.
              </p>
            </div>

            <div className="controls-grid">
              <div className="key-item">
                <span>Walk left / right</span>
                <span className="kbd-group">
                  <kbd>←</kbd>
                  <kbd>→</kbd> or <kbd>A</kbd>
                  <kbd>L</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Bark</span>
                <span className="kbd-group">
                  <kbd>B</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Drop bone treat</span>
                <span className="kbd-group">
                  <kbd>G</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Sit / Roam</span>
                <span className="kbd-group">
                  <kbd>Space</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Follow cursor (Fetch)</span>
                <span className="kbd-group">
                  <kbd>F</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Nighttime / Doghouse</span>
                <span className="kbd-group">
                  <kbd>N</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Touch ID pet / Quick pet</span>
                <span className="kbd-group">
                  <kbd>T</kbd> / <kbd>P</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Mute / Unmute audio</span>
                <span className="kbd-group">
                  <kbd>M</kbd>
                </span>
              </div>
              <div className="key-item">
                <span>Simulate Heat / Dark / Slam</span>
                <span className="kbd-group">
                  <kbd>H</kbd> <kbd>D</kbd> <kbd>S</kbd>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section id="download" className="section" data-track-section="download">
           <div className="container">
            <div className="download-box">
              <div>
                <span className="pill">Ready for Apple Silicon · macOS 13+</span>
                <h2 className="section-title" style={{ marginTop: '0.75rem' }}>
                  Adopt MacPet on your Mac
                </h2>
                <p style={{ margin: '0.75rem 0 1.5rem', maxWidth: '46ch' }}>
                  Download the <strong>MacPet-0.1.0.dmg</strong> disk image, drag <strong>MacPet.app</strong> into Applications, and your new desktop companion starts trotting immediately.
                </p>

                <div className="hero-cta" style={{ marginBottom: 0 }}>
                  <a
                    href="/api/download?source=download_card"
                    download="MacPet-0.1.0.dmg"
                    className="btn btn-primary"
                    onClick={() => trackDmgDownload('download_card')}
                  >
                    Download MacPet-0.1.0.dmg (1.4 MB)
                  </a>
                  <a
                    href="https://github.com/rajjamdar005/choco"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                    onClick={() =>
                      trackNavigationClick('download_github_repo', 'https://github.com/rajjamdar005/choco')
                    }
                  >
                    Open Source Code
                  </a>
                </div>

                <div className="checksum-box">
                  <strong>SHA-256:</strong>
                </div>
              </div>

              <div className="install-steps">
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', margin: 0 }}>
                  Quick Install &amp; CLI Modes
                </h3>
                <ol>
                  <li>
                    Open <strong>MacPet-0.1.0.dmg</strong> and drag <strong>MacPet.app</strong> into <strong>Applications</strong>.
                  </li>
                  <li>
                    On first launch, <strong>Control-click → Open</strong> (ad-hoc signed indie build).
                  </li>
                  <li>
                    Look for MacPet in your macOS menu bar, or run from Terminal for live IMU tilt or TUI mode:
                  </li>
                </ol>

                <CopyCommand command="sudo /Applications/MacPet.app/Contents/MacOS/macpet" />
                <CopyCommand command="/Applications/MacPet.app/Contents/MacOS/macpet --probe" />
                <CopyCommand command="shasum -a 256 ~/Downloads/MacPet-0.1.0.dmg" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>
            <strong>MacPet v0.1.0</strong>
          </span>
          <div className="footer-links">
            <a
              href="mailto:siddhirajjamdar@gmail.com?subject=MacPet%20Feedback"
              onClick={() =>
                trackNavigationClick('footer_feedback_email', 'mailto:siddhirajjamdar@gmail.com')
              }
            >
              Feedback: siddhirajjamdar@gmail.com
            </a>
            <a
              href="https://github.com/rajjamdar005/choco"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackNavigationClick('footer_github_repo', 'https://github.com/rajjamdar005/choco')
              }
            >
              Open Source: GitHub
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
