// src/components/MLPForecasting.tsx
import { useState } from "react";
import { Line } from "react-chartjs-2";
import { AiOutlineLineChart } from "react-icons/ai";
import * as tf from "@tensorflow/tfjs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export function MLPForecasting() {
  const [data] = useState([10, 12, 15, 14, 18, 20, 22]); // Example historical data
  const [epochs, setEpochs] = useState(50);
  const [forecast, setForecast] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(false);

  const handleTrain = async () => {
    setLoading(true);

    // Prepare data for MLP (lag 1)
    const xs = data.slice(0, -1).map((v) => [v]);
    const ys = data.slice(1);

    const xsTensor = tf.tensor2d(xs);
    const ysTensor = tf.tensor2d(ys, [ys.length, 1]);

    // Define MLP model
    const model = tf.sequential();
    model.add(tf.layers.dense({ inputShape: [1], units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 16, activation: "relu" }));
    model.add(tf.layers.dense({ units: 1 }));

    model.compile({ optimizer: "adam", loss: "meanSquaredError" });

    // Train the model
    await model.fit(xsTensor, ysTensor, { epochs });

    // Predict next 5 steps
    let last = data[data.length - 1];
    const preds: number[] = [];
    for (let i = 0; i < 5; i++) {
      const pred = model.predict(tf.tensor2d([[last]])) as tf.Tensor;
      const val = (await pred.data())[0];
      preds.push(val);
      last = val;
    }

    setForecast(preds);
    setLoading(false);
  };

  // Prepare chart datasets safely for TS
  const datasets = [
    {
      label: "Historical Data",
      data: data,
      borderColor: "blue",
      fill: false,
    },
    forecast && {
      label: "Forecast",
      data: [...Array(data.length).fill(null), ...forecast],
      borderColor: "red",
      borderDash: [5, 5],
      fill: false,
    },
  ].filter(Boolean) as any[];

  const chartData = {
    labels: [...data.map((_, i) => `T${i + 1}`), ...(forecast ? forecast.map((_, i) => `T${data.length + i + 1}`) : [])],
    datasets,
  };

  return (
    <div className="p-6 bg-primary min-h-screen">
      <h2 className="text-3xl font-bold text-black mb-4 flex items-center gap-2">
        <AiOutlineLineChart /> MLP Time Series Forecasting
      </h2>

      <div className="mb-6">
        <label className="block mb-2 text-black font-medium">Epochs:</label>
        <input
          type="number"
          className="p-2 border rounded"
          value={epochs}
          onChange={(e) => setEpochs(Number(e.target.value))}
        />
      </div>

      <button
        onClick={handleTrain}
        className="px-4 py-2 bg-accent text-white rounded hover:bg-highlight-1 transition"
        disabled={loading}
      >
        {loading ? "Training..." : "Train MLP Model"}
      </button>

      <div className="mt-8">
        <Line data={chartData} />
      </div>
    </div>
  );
}
