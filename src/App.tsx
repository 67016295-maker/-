import { useCallback, useMemo, useRef, useState } from 'react';
import { CAMPUS_LOCATIONS } from './data/campusData';
import { SchoolMapCanvas, type SchoolMapCanvasHandle } from './components/SchoolMapCanvas';
import { MapHUD } from './components/MapHUD';

export default function App() {
  const mapRef = useRef<SchoolMapCanvasHandle | null>(null);
  const [timeHour, setTimeHour] = useState(10.5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [leftMenuOpen, setLeftMenuOpen] = useState(true);

  const selectedLocation = useMemo(
    () => CAMPUS_LOCATIONS.find((l) => l.id === selectedId) ?? null,
    [selectedId]
  );

  const isNight = timeHour < 6.1 || timeHour >= 18.4;

  const handleSelectLocation = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id) {
      mapRef.current?.flyToLocation(id);
    } else {
      mapRef.current?.resetView();
    }
  }, []);

  const handleResetOverview = useCallback(() => {
    setSelectedId(null);
    mapRef.current?.resetView();
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-sky-200">
      <SchoolMapCanvas
        ref={mapRef}
        timeHour={timeHour}
        selectedId={selectedId}
        showLabels={showLabels}
        isNight={isNight}
        onSelectLocation={setSelectedId}
      />

      <MapHUD
        timeHour={timeHour}
        onChangeTime={setTimeHour}
        selectedLocation={selectedLocation}
        onSelectLocation={handleSelectLocation}
        onResetOverview={handleResetOverview}
        showLabels={showLabels}
        onToggleLabels={() => setShowLabels((prev) => !prev)}
        leftMenuOpen={leftMenuOpen}
        onToggleLeftMenu={() => setLeftMenuOpen((prev) => !prev)}
      />
    </main>
  );
}
