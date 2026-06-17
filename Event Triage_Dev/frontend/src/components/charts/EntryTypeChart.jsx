import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend
);

export default function EntryTypeChart({ data }) {
  const chartData = {
    labels: ['Questionnaire Entries', 'Booth walk-up entries'],
    datasets: [
      {
        data: [data.questionnaire, data.direct],
        backgroundColor: [
          '#0D3443',
          '#65A4B8',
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
        text: 'Entry Type Distribution'
      }
    }
  };

  return (
    <div className="h-full relative">
      <Pie data={chartData} options={options} />
    </div>
  );
}