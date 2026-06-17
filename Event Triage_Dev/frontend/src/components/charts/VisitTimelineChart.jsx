import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function VisitTimelineChart({ data }) {
  const sortedDates = Object.entries(data)
    .sort((a, b) => new Date(a[0]) - new Date(b[0]));

  const chartData = {
    labels: sortedDates.map(([date]) => new Date(date).toLocaleDateString()),
    datasets: [
      {
        label: 'Visits',
        data: sortedDates.map(([, count]) => count),
        backgroundColor: '#0D3443',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Daily Visit Distribution'
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1
        }
      }
    }
  };

  return (
    <div className="h-full relative">
      <Bar data={chartData} options={options} />
    </div>
  );
}