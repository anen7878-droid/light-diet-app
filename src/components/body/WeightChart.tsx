import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { WeightEntry } from '../../types/diet';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

interface WeightChartProps {
  history: WeightEntry[];
}

export function WeightChart({ history }: WeightChartProps) {
  const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
  const labels = sorted.map((x) => x.date.slice(5));
  const values = sorted.map((x) => x.kg);

  return (
    <div className="relative h-48">
      <Line
        data={{
          labels,
          datasets: [
            {
              label: '體重 (kg)',
              data: values,
              borderColor: '#24c5dc',
              backgroundColor: 'rgba(36, 197, 220, 0.14)',
              borderWidth: 2.5,
              fill: true,
              tension: 0.35,
              pointRadius: 4,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#24c5dc',
              pointBorderWidth: 2,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 11 } } },
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          },
        }}
      />
    </div>
  );
}
