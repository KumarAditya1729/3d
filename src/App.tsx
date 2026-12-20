import { lazy, Suspense, useEffect, useState } from 'react';
import { BlogArticle, STUDIO_SERVICES, StudioProject } from './data/incredoo';
import { initClock, scrollToTarget } from './motion/clock';
import { Cursor } from './motion/CardsAndCursor';
import { useGroundTracker } from './motion/ScrollAndAtmosphere';
import { Global3DProvider } from './components/Global3DWorld';
import { ExperiencePreloader } from './components/ExperiencePreloader';
import { useWorldController } from './components/three/worldContext';
import { Header } from './components/Header';
import { ExperienceRail } from './components/ExperienceRail';
import { ExperienceGallery } from './components/ExperienceGallery';

// Code-split below-the-fold sections & modals so initial paint loads fast on slow internet
const SpatialExplorer = lazy(() =>
  import('./components/SpatialExplorer').then((m) => ({ default: m.SpatialExplorer }))
);
const VideoReelsSection = lazy(() =>
  import('./components/VideoReelsSection').then((m) => ({ default: m.VideoReelsSection }))
);
const ProjectsSection = lazy(() =>
  import('./components/ProjectsSection').then((m) => ({ default: m.ProjectsSection }))
);
const FootprintMapSection = lazy(() =>
  import('./components/FootprintMapSection').then((m) => ({ default: m.FootprintMapSection }))
);
const ContactFooterSection = lazy(() =>
  import('./components/ContactFooterSection').then((m) => ({ default: m.ContactFooterSection }))
);
const ProjectModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.ProjectModal }))
);
const BlogModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.BlogModal }))
);
const BookingModal = lazy(() =>
  import('./components/Modals').then((m) => ({ default: m.BookingModal }))
);

function AppShell() {
  const { activeChapter, activeSectionId } = useGroundTracker();

  const [explorerMode, setExplorerMode] = useState<'photoreal' | '3d'>('3d');
  const [requestedFloor, setRequestedFloor] = useState<number>(4);
  const [requestedFloorToken, setRequestedFloorToken] = useState<number>(0);

  const [selectedProject, setSelectedProject] = useState<StudioProject | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<BlogArticle | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingService, setBookingService] = useState<string>(STUDIO_SERVICES[0].title);

  useEffect(() => {
    const cleanup = initClock();
    return cleanup;
  }, []);

  const openBooking = (serviceTitle?: string) => {
    setBookingService(serviceTitle || STUDIO_SERVICES[0].title);
    setBookingOpen(true);
  };

  const jumpToExplorer = (floorLevel = 4, mode: 'photoreal' | '3d' = '3d') => {
    setExplorerMode(mode);
    setRequestedFloor(floorLevel);
    setRequestedFloorToken((t) => t + 1);
    scrollToTarget('#building-3d');
  };

  return (
    <Global3DProvider
      activeSectionId={activeSectionId}
      explorerInteractive={explorerMode === '3d'}
    >
      <ExperiencePreloaderWrapper />
      <div className="relative min-h-screen w-full text-white selection:bg-[var(--cyan)] selection:text-[#020305]">
        <Cursor />

        <Header
          activeChapter={activeChapter}
          activeSectionId={activeSectionId}
          onBookClick={() => openBooking()}
        />
        <ExperienceRail activeSectionId={activeSectionId} />

        {/* Streamlined Visual-First Architecture Experience */}
        <main className="relative z-10">
          <ExperienceGallery
            onOpenTower3D={() => jumpToExplorer(4, '3d')}
            onBookClick={() => openBooking()}
          />

          <Suspense fallback={null}>
            <SpatialExplorer
              mode={explorerMode}
              onModeChange={setExplorerMode}
              requestedFloor={requestedFloor}
              requestedFloorToken={requestedFloorToken}
              onSelectFloorFor3D={(lvl) => {
                setRequestedFloor(lvl);
                setRequestedFloorToken((t) => t + 1);
              }}
              onBookTour={(srv) => openBooking(srv)}
            />

            <div className="relative bg-[#060607]">
              <VideoReelsSection />

              <ProjectsSection onSelectProject={(proj) => setSelectedProject(proj)} />

              <FootprintMapSection onSelectProject={(proj) => setSelectedProject(proj)} />

              <ContactFooterSection
                onBookService={(srv) => openBooking(srv)}
                onSelectArticle={(art) => setSelectedArticle(art)}
              />
            </div>
          </Suspense>
        </main>

        {/* Modals */}
        <Suspense fallback={null}>
          {selectedProject ? (
            <ProjectModal
              project={selectedProject}
              onClose={() => setSelectedProject(null)}
              onBookSimilar={(title) => openBooking(title)}
            />
          ) : null}

          {selectedArticle ? (
            <BlogModal
              article={selectedArticle}
              onClose={() => setSelectedArticle(null)}
              onBookClick={() => openBooking(STUDIO_SERVICES[4].title)}
            />
          ) : null}

          {bookingOpen ? (
            <BookingModal
              open={bookingOpen}
              initialService={bookingService}
              onClose={() => setBookingOpen(false)}
            />
          ) : null}
        </Suspense>
      </div>
    </Global3DProvider>
  );
}

const ExperiencePreloaderWrapper = () => {
  const world = useWorldController();
  return <ExperiencePreloader assetsReady={world.assetsReady} />;
};

export function App() {
  return <AppShell />;
}

export default App;
