import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  Colors
} from 'chart.js';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  Colors
);

export default function BoothVisitsChart({ data }) {
  const chartData = {
    labels: Object.keys(data).map(boothId => data[boothId].name),
    datasets: [
      {
        data: Object.values(data).map(booth => booth.visits),
        backgroundColor: [
          '#0D3443',
          '#2A5A6A',
          '#477F91',
          '#65A4B8',
          '#82C9DF',
        ],
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: 'right',
      },
      title: {
        display: true,
        text: 'Booth Visits Distribution'
      }
    }
  };

  return (
    <div className="h-full relative">
      <Pie data={chartData} options={options} />
    </div>
  );
}