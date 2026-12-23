import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CAMPUS_LOCATIONS } from '../data/campusData';
import { SchoolMapEngine, type ProjectedLabel } from '../scene/SchoolMapEngine';

export interface SchoolMapCanvasHandle {
  flyToLocation: (id: string | null) => void;
  resetView: () => void;
}

interface SchoolMapCanvasProps {
  timeHour: number;
  selectedId: string | null;
  showLabels: boolean;
  isNight: boolean;
  onSelectLocation: (id: string | null) => void;
}

export const SchoolMapCanvas = forwardRef<SchoolMapCanvasHandle, SchoolMapCanvasProps>(
  function SchoolMapCanvas(
    { timeHour, selectedId, showLabels, isNight, onSelectLocation },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<SchoolMapEngine | null>(null);
    const labelRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
    const onSelectRef = useRef(onSelectLocation);
    const [contextLost, setContextLost] = useState(false);

    onSelectRef.current = onSelectLocation;

    useImperativeHandle(ref, () => ({
      flyToLocation: (id: string | null) => {
        engineRef.current?.flyToLocation(id);
      },
      resetView: () => {
        engineRef.current?.resetView();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const engine = new SchoolMapEngine(
        container,
        {
          onSelectLocation: (id) => {
            onSelectRef.current(id);
          },
          onUpdateLabels: (labels: ProjectedLabel[]) => {
            for (let i = 0; i < labels.length; i++) {
              const info = labels[i];
              const el = labelRefs.current.get(info.id);
              if (!el) continue;
              if (!info.visible) {
                el.style.opacity = '0';
                el.style.pointerEvents = 'none';
                continue;
              }
              const scale = Math.max(0.84, Math.min(1.04, 1.06 - info.distance * 0.0022));
              el.style.transform = `translate3d(${info.x.toFixed(1)}px, ${info.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${scale.toFixed(3)})`;
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
              el.style.zIndex = String(Math.max(1, Math.round(300 - info.distance)));
            }
          },
          onContextLost: () => setContextLost(true),
          onContextRestored: () => setContextLost(false),
        },
        timeHour
      );

      engineRef.current = engine;

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      engineRef.current?.setTimeOfDay(timeHour);
    }, [timeHour]);

    const handleLabelClick = (id: string) => {
      onSelectLocation(id);
      engineRef.current?.flyToLocation(id);
    };

    return (
      <div className="relative w-full h-full overflow-hidden">
        {/* Isolated WebGL mount container */}
        <div
          ref={mountRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="แผนที่โรงเรียนสามพรานวิทยา 3 มิติ"
        />

        {/* Floating Thai Building Labels projected from 3D anchors */}
        <div
          className={`pointer-events-none absolute inset-0 overflow-hidden z-10 transition-opacity duration-200 ${
            showLabels ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden={!showLabels}
        >
          {CAMPUS_LOCATIONS.map((loc) => {
            if (!loc.showLabelByDefault && selectedId !== loc.id) {
              return null;
            }
            const isSelected = selectedId === loc.id;
            return (
              <button
                key={loc.id}
                type="button"
                ref={(node) => {
                  if (node) labelRefs.current.set(loc.id, node);
                  else labelRefs.current.delete(loc.id);
                }}
                onClick={() => handleLabelClick(loc.id)}
                style={{
                  transform: 'translate3d(-9999px, -9999px, 0)',
                  opacity: 0,
                  borderColor: isSelected
                    ? loc.accentHex
                    : isNight
                      ? 'rgba(148, 163, 184, 0.35)'
                      : 'rgba(15, 23, 42, 0.14)',
                }}
                className={`absolute top-0 left-0 will-change-transform flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shadow-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-blue-900/25'
                    : isNight
                      ? 'bg-slate-900/92 text-slate-50 hover:bg-slate-800'
                      : 'bg-white/95 text-slate-800 hover:bg-blue-50'
                }`}
                title={`คลิกเพื่อดู ${loc.name}`}
              >
                <span
                  className="inline-block w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? '#ffffff' : loc.accentHex }}
                />
                <span>{loc.shortName}</span>
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rotate-45 absolute left-1/2 -bottom-1 -translate-x-1/2 border-r border-b"
                  style={{
                    backgroundColor: isSelected
                      ? '#2563eb'
                      : isNight
                        ? 'rgba(15, 23, 42, 0.92)'
                        : 'rgba(255, 255, 255, 0.95)',
                    borderColor: isSelected
                      ? loc.accentHex
                      : isNight
                        ? 'rgba(148, 163, 184, 0.35)'
                        : 'rgba(15, 23, 42, 0.14)',
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* WebGL context-loss fallback */}
        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/90 text-white p-6">
            <div className="max-w-sm text-center space-y-2">
              <p className="font-display text-lg font-semibold">กำลังกู้คืนมุมมอง 3 มิติ</p>
              <p className="text-sm text-slate-300">
                กราฟิก 3 มิติหยุดชั่วคราว กรุณารอสักครู่หรือรีเฟรชหน้าเว็บ
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
