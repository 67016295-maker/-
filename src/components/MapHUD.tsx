import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import {
  CAMPUS_LOCATIONS,
  CAMPUS_ZONES,
  formatThaiTime,
  type CampusLocation,
} from '../data/campusData';

interface MapHUDProps {
  timeHour: number;
  onChangeTime: (hour: number) => void;
  selectedLocation: CampusLocation | null;
  onSelectLocation: (id: string | null) => void;
  onResetOverview: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  leftMenuOpen: boolean;
  onToggleLeftMenu: () => void;
}

const TIME_PRESETS = [
  { label: 'เช้า', hour: 7.5, icon: Sunrise },
  { label: 'กลางวัน', hour: 11.5, icon: Sun },
  { label: 'เย็น', hour: 17.75, icon: Sunset },
  { label: 'กลางคืน', hour: 20.5, icon: Moon },
] as const;

export function MapHUD({
  timeHour,
  onChangeTime,
  selectedLocation,
  onSelectLocation,
  onResetOverview,
  showLabels,
  onToggleLabels,
  leftMenuOpen,
  onToggleLeftMenu,
}: MapHUDProps) {
  const { clockText, phaseLabel, isNight } = formatThaiTime(timeHour);

  const surfaceCls = isNight
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl shadow-black/35'
    : 'bg-white/94 text-slate-800 border-slate-200/90 shadow-lg shadow-slate-900/10';

  const subtleTextCls = isNight ? 'text-slate-400' : 'text-slate-500';
  const dividerCls = isNight ? 'border-slate-700/80' : 'border-slate-200/80';

  const sliderGradient =
    'linear-gradient(90deg, #0f172a 0%, #1e3a8a 18%, #f59e0b 27%, #60a5fa 42%, #38bdf8 55%, #f97316 74%, #312e81 84%, #0f172a 100%)';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Building Menu & Right Day/Night Time Control */}
      <div className="flex items-start justify-between gap-3">
        {/* LEFT: Title + Collapsible Building Navigation Menu */}
        <div className="pointer-events-auto flex items-start gap-2 max-w-[270px] sm:max-w-[285px]">
          {leftMenuOpen ? (
            <aside
              aria-label="เมนูเลือกอาคารในโรงเรียนสามพรานวิทยา"
              className={`w-[258px] sm:w-[272px] rounded-2xl border overflow-hidden flex flex-col max-h-[calc(100vh-32px)] transition-colors duration-200 ${surfaceCls}`}
            >
              {/* Brand Header */}
              <div className={`px-4 pt-3.5 pb-3 border-b flex items-start justify-between gap-2 ${dividerCls}`}>
                <div className="min-w-0">
                  <h1 className="font-display text-base font-bold leading-snug truncate">
                    โรงเรียนสามพรานวิทยา
                  </h1>
                  <p className={`text-xs mt-0.5 ${subtleTextCls}`}>
                    แผนที่ 3 มิติ · สไตล์ Low-Poly
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleLeftMenu}
                  className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                    isNight
                      ? 'hover:bg-slate-800 text-slate-300'
                      : 'hover:bg-slate-100 text-slate-600'
                  }`}
                  title="ย่อเมนูอาคาร"
                  aria-label="ย่อเมนูอาคาร"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Overview Reset Action */}
              <div className={`px-3 py-2 border-b flex items-center gap-2 ${dividerCls}`}>
                <button
                  type="button"
                  onClick={onResetOverview}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedLocation === null
                      ? 'bg-blue-600 text-white'
                      : isNight
                        ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>ภาพรวมทั้งโรงเรียน</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleLabels}
                  className={`p-2 rounded-xl border transition-colors shrink-0 ${
                    isNight
                      ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                  title={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
                  aria-label={showLabels ? 'ซ่อนป้ายชื่ออาคาร' : 'แสดงป้ายชื่ออาคาร'}
                >
                  {showLabels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>

              {/* Scrollable Buildings List by Zone */}
              <nav className="campus-scroll overflow-y-auto px-2.5 py-2 space-y-3">
                {CAMPUS_ZONES.map((zone) => {
                  const items = CAMPUS_LOCATIONS.filter((l) => l.zone === zone.id);
                  return (
                    <div key={zone.id}>
                      <div className={`px-2 pb-1 text-[11px] font-semibold ${subtleTextCls}`}>
                        {zone.label}
                      </div>
                      <ul className="space-y-0.5">
                        {items.map((loc) => {
                          const active = selectedLocation?.id === loc.id;
                          return (
                            <li key={loc.id}>
                              <button
                                type="button"
                                onClick={() => onSelectLocation(loc.id)}
                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs font-medium transition-colors ${
                                  active
                                    ? 'bg-blue-600 text-white'
                                    : isNight
                                      ? 'text-slate-200 hover:bg-slate-800'
                                      : 'text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                                  style={{
                                    backgroundColor: active ? '#ffffff' : loc.accentHex,
                                  }}
                                />
                                <span className="truncate">{loc.name}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </nav>

              {/* Subtle gesture tip */}
              <div className={`px-3.5 py-2 border-t text-[11px] leading-snug ${dividerCls} ${subtleTextCls}`}>
                ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนแผนที่
              </div>
            </aside>
          ) : (
            <button
              type="button"
              onClick={onToggleLeftMenu}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border text-sm font-semibold transition-colors whitespace-nowrap ${surfaceCls}`}
            >
              <MapPin className="w-4 h-4 text-pink-500" />
              <span>เมนูอาคาร</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* RIGHT: Day / Night Time Slider Panel */}
        <section
          aria-label="แถบปรับเวลากลางวันและกลางคืน"
          className={`pointer-events-auto w-[224px] sm:w-[248px] rounded-2xl border p-3.5 space-y-3 transition-colors duration-200 ${surfaceCls}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className={`text-[11px] font-medium ${subtleTextCls}`}>บรรยากาศเวลา</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-display text-lg font-bold tabular-nums leading-none">
                  {clockText}
                </span>
                <span className={`text-xs font-medium ${isNight ? 'text-amber-300' : 'text-sky-600'}`}>
                  {phaseLabel}
                </span>
              </div>
            </div>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                isNight ? 'bg-indigo-500/20 text-amber-300' : 'bg-amber-100 text-amber-600'
              }`}
            >
              {isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </div>
          </div>

          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={24}
              step={0.05}
              value={timeHour}
              onChange={(e) => onChangeTime(parseFloat(e.target.value))}
              aria-label="ปรับเวลากลางวันถึงกลางคืน"
              className="time-slider w-full"
              style={{ background: sliderGradient }}
            />
            <div className={`flex justify-between text-[10px] font-medium tabular-nums ${subtleTextCls}`}>
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {TIME_PRESETS.map((preset) => {
              const Icon = preset.icon;
              const isActive = Math.abs(timeHour - preset.hour) < 0.75;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeTime(preset.hour)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg text-[10px] font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isNight
                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Center: Selected Building Info Card */}
      {selectedLocation && (
        <div className="flex justify-center pointer-events-none">
          <div
            className={`pointer-events-auto max-w-md w-full rounded-2xl border px-4 py-3.5 transition-colors duration-200 ${surfaceCls}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-medium mb-0.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: selectedLocation.accentHex }}
                  />
                  <span className={subtleTextCls}>{selectedLocation.zoneLabel}</span>
                </div>
                <h2 className="font-display text-base font-bold leading-snug">
                  {selectedLocation.name}
                </h2>
                <p className={`text-xs leading-relaxed mt-1 ${subtleTextCls}`}>
                  {selectedLocation.description}
                </p>
              </div>
              <button
                type="button"
                onClick={onResetOverview}
                className={`p-1.5 rounded-lg transition-colors shrink-0 ${
                  isNight
                    ? 'hover:bg-slate-800 text-slate-400'
                    : 'hover:bg-slate-100 text-slate-500'
                }`}
                aria-label="ปิดรายละเอียด"
                title="ปิดรายละเอียด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className={`mt-2.5 pt-2.5 border-t flex justify-end ${dividerCls}`}>
              <button
                type="button"
                onClick={onResetOverview}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  isNight
                    ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>กลับมุมมองภาพรวม</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
