import {
  Activity,
  Check,
  Dumbbell,
  Footprints,
  Leaf,
  Smile,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  getFitnessActivityById,
  type FitnessActivityId,
} from '../../utils/fitnessNutritionEngine';
import {
  computeHolisticWellnessProgress,
  HOLISTIC_HABIT_ITEMS,
  type HolisticHabitId,
} from '../../utils/holisticSyncEngine';

interface HomeHolisticCheckInCardProps {
  activeActivityId: FitnessActivityId;
  completedHabits: HolisticHabitId[];
  onToggleHabit: (habitId: HolisticHabitId) => void;
  onChangeActivityMode: () => void;
}

function HabitIcon({ id, checked }: { id: HolisticHabitId; checked: boolean }) {
  const color = checked ? 'text-[#059669]' : 'text-[#6B7280]';
  switch (id) {
    case 'vegetables_eaten':
      return <Leaf className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
    case 'meditation_10m':
      return <Sparkles className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
    case 'nature_sunlight':
      return <Sun className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
    case 'stress_free_smile':
      return <Smile className={`w-3.5 h-3.5 shrink-0 ${color}`} />;
  }
}

function ActiveModeIcon({ activityId }: { activityId: FitnessActivityId }) {
  if (activityId === 'gym' || activityId === 'strength_training') {
    return <Dumbbell className="w-4 h-4 text-[#10B981]" />;
  }
  if (activityId === 'walking' || activityId === 'running') {
    return <Footprints className="w-4 h-4 text-[#10B981]" />;
  }
  if (activityId === 'yoga') {
    return <Sparkles className="w-4 h-4 text-[#10B981]" />;
  }
  return <Activity className="w-4 h-4 text-[#10B981]" />;
}

export function HomeHolisticCheckInCard({
  activeActivityId,
  completedHabits,
  onToggleHabit,
  onChangeActivityMode,
}: HomeHolisticCheckInCardProps) {
  const activity = getFitnessActivityById(activeActivityId);
  const progress = computeHolisticWellnessProgress(completedHabits);

  // Calm SVG ring geometry (48x48 viewBox)
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress.percent / 100);

  return (
    <section
      aria-label="Active fitness mode and daily holistic wellness check-in"
      data-testid="home-holistic-checkin-card"
      className="rounded-[22px] bg-white shadow-[0_6px_22px_rgba(17,17,17,0.045)] border border-[#E5E7EB] p-4 space-y-3"
    >
      {/* Top Row: Active Mode + Change link + Calm Daily Wellness Progress Ring */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] flex items-center justify-center shrink-0">
            <ActiveModeIcon activityId={activeActivityId} />
          </span>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                data-testid="home-active-mode-label"
                className="font-display font-bold text-[14.5px] text-[#111827] leading-tight truncate"
              >
                Active Mode: {activity.name}
              </h2>
              <button
                type="button"
                data-testid="home-active-mode-change-btn"
                onClick={onChangeActivityMode}
                className="text-[12px] font-semibold text-[#059669] hover:text-[#047857] underline underline-offset-2 shrink-0"
              >
                Change
              </button>
            </div>
            <p className="text-[11.5px] text-[#6B7280] mt-0.5 truncate">
              {progress.statusLabel} · Daily holistic check-in
            </p>
          </div>
        </div>

        {/* Calm Daily Wellness Progress Ring */}
        <div
          className="relative w-12 h-12 shrink-0 flex items-center justify-center"
          role="img"
          aria-label={`Daily holistic check-in progress: ${progress.completedCount} of ${progress.totalCount} completed`}
          data-testid="home-holistic-progress-ring"
        >
          <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="4"
            />
            <circle
              cx="24"
              cy="24"
              r={radius}
              fill="none"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300 ease-out"
            />
          </svg>
          <span
            data-testid="home-holistic-ring-count"
            className="absolute inset-0 flex items-center justify-center font-display font-bold text-[12px] text-[#111827] tabular-nums"
          >
            {progress.completedCount}/{progress.totalCount}
          </span>
        </div>
      </div>

      {/* 4 Simple 1-Tap Daily Wellness Check-In Pills */}
      <div className="grid grid-cols-2 gap-2">
        {HOLISTIC_HABIT_ITEMS.map((habit) => {
          const checked = completedHabits.includes(habit.id);
          return (
            <button
              key={habit.id}
              type="button"
              aria-pressed={checked}
              data-testid={`holistic-habit-${habit.id}`}
              onClick={() => onToggleHabit(habit.id)}
              className={`min-h-[38px] px-3 py-2 rounded-full border text-[12px] font-semibold flex items-center justify-between gap-1.5 transition-all active:scale-[0.98] ${
                checked
                  ? 'bg-[#ECFDF5] border-[#10B981] text-[#065F46]'
                  : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#374151] hover:border-[#9CA3AF]'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <HabitIcon id={habit.id} checked={checked} />
                <span className="truncate">{habit.label}</span>
              </span>
              {checked && (
                <span className="w-4 h-4 rounded-full bg-[#10B981] text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
