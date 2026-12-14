import { SpatialCanvas } from './components/SpatialCanvas';

/** The whole site is one infinite, pannable, zoomable board. */
export function App() {
  return (
    <main className="relative h-full w-full overflow-hidden bg-[#0B090A] text-[#F5F2EF]">
      <SpatialCanvas />
    </main>
  );
}

export default App;
