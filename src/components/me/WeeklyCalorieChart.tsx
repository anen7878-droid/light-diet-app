import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Chart } from 'react-chartjs-2';
import { computeDayTotalsFromLog, getCurrentWeekDays, useAppStore } from '../../store/useAppStore';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  Legend,
  Tooltip
);

export function WeeklyCalorieChart() {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const dailyKcalGoal = useAppStore((s) => s.profile.dailyKcalGoal);

  const weekDays = getCurrentWeekDays(selectedDate);
  const labels = weekDays.map((d) => `${d.dayNum}日`);
  const intakes = weekDays.map((d) => computeDayTotalsFromLog(dailyLogs[d.date]).kcal);
  const burns = weekDays.map((d) => computeDayTotalsFromLog(dailyLogs[d.date]).burnKcal);
  const targets = weekDays.map(
    (d) => dailyKcalGoal + computeDayTotalsFromLog(dailyLogs[d.date]).burnKcal
  );

  return (
    <div className="relative h-56">
      <Chart
        type="bar"
        data={{
          labels,
          datasets: [
            {
              type: 'bar' as const,
              label: '飲食攝入',
              data: intakes,
              backgroundColor: '#fdba74',
              borderRadius: 6,
              barPercentage: 0.65,
            },
            {
              type: 'bar' as const,
              label: '運動消耗',
              data: burns,
              backgroundColor: '#6ee7b7',
              borderRadius: 6,
              barPercentage: 0.65,
            },
            {
              type: 'line' as const,
              label: '當日推薦攝入',
              data: targets,
              borderColor: '#24c5dc',
              borderDash: [4, 4],
              borderWidth: 2,
              pointRadius: 2.5,
              tension: 0.2,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
          },
          scales: {
            y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { font: { size: 10 } } },
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          },
        }}
      />
    </div>
  );
}
