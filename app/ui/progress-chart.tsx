"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type Measurement = {
  measurement_date: string | Date;
  weight: number | string | null;
  height: number | string | null;
};

type ProgressChartProps = {
  measurements: Measurement[];
};

export default function ProgressChart({
  measurements,
}: ProgressChartProps) {
  /*
   * Prepare chart data.
   *
   * Measurements are expected to come from the database
   * with the latest measurement first.
   *
   * Reverse them so the chart moves from oldest → newest.
   */
  const chartData = [...measurements]
    .reverse()
    .map((measurement) => ({
      date: formatMeasurementDate(
        measurement.measurement_date
      ),

      weight:
        measurement.weight !== null
          ? Number(measurement.weight)
          : null,

      height:
        measurement.height !== null
          ? Number(measurement.height)
          : null,
    }));

  /*
   * Empty state
   */
  if (chartData.length === 0) {
    return (
      <div className="rounded-xl bg-gray-50 p-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl">
          📈
        </div>

        <h3 className="mt-4 font-semibold text-gray-900">
          No measurement data yet
        </h3>

        <p className="mt-2 text-sm text-gray-500">
          Add measurements to start tracking progress.
        </p>
      </div>
    );
  }

  /*
   * Latest measurement
   */
  const latest = measurements[0];

  /* =====================================================
     WEIGHT STATISTICS
  ====================================================== */

  /*
   * Find the earliest measurement that contains
   * a recorded weight.
   */
  const firstWithWeight = [...measurements]
    .reverse()
    .find(
      (measurement) =>
        measurement.weight !== null &&
        measurement.weight !== undefined
    );

  /*
   * Current weight
   */
  const currentWeight =
    latest?.weight !== null &&
    latest?.weight !== undefined
      ? Number(latest.weight)
      : null;

  /*
   * Starting weight
   */
  const startingWeight =
    firstWithWeight?.weight !== null &&
    firstWithWeight?.weight !== undefined
      ? Number(firstWithWeight.weight)
      : null;

  /*
   * Weight change
   */
  const weightChange =
    currentWeight !== null &&
    startingWeight !== null
      ? currentWeight - startingWeight
      : null;

  /* =====================================================
     BMI CALCULATION

     Weight = kilograms
     Height = centimetres

     BMI = weight / height²
  ====================================================== */

  const latestWeight =
    latest?.weight !== null &&
    latest?.weight !== undefined
      ? Number(latest.weight)
      : null;

  const latestHeight =
    latest?.height !== null &&
    latest?.height !== undefined
      ? Number(latest.height)
      : null;

  const bmi =
    latestWeight !== null &&
    latestHeight !== null &&
    latestHeight > 0
      ? latestWeight /
        Math.pow(latestHeight / 100, 2)
      : null;

  /* =====================================================
     BMI STATUS
  ====================================================== */

  let bmiStatus = "Not available";

  if (bmi !== null) {
    if (bmi < 18.5) {
      bmiStatus = "Underweight";
    } else if (bmi < 25) {
      bmiStatus = "Normal range";
    } else if (bmi < 30) {
      bmiStatus = "Overweight";
    } else {
      bmiStatus = "Obesity range";
    }
  }

  return (
    <div className="w-full">
      {/* =================================================
          HEADER
      ================================================== */}

      <div className="mb-6">
        <h2 className="text-xl font-bold text-gray-900">
          Measurement Progress
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Track changes in weight and height over time.
        </p>
      </div>

      {/* =================================================
          STATISTICS
      ================================================== */}

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Starting Weight */}

        <div className="rounded-xl bg-blue-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
            Starting Weight
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {startingWeight !== null
              ? `${startingWeight.toFixed(1)} kg`
              : "-"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            First recorded weight
          </p>
        </div>

        {/* Current Weight */}

        <div className="rounded-xl bg-emerald-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">
            Current Weight
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {currentWeight !== null
              ? `${currentWeight.toFixed(1)} kg`
              : "-"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Latest recorded weight
          </p>
        </div>

        {/* BMI */}

        <div className="rounded-xl bg-teal-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-600">
            BMI
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {bmi !== null ? bmi.toFixed(1) : "-"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            {bmiStatus}
          </p>
        </div>

        {/* Weight Change */}

        <div className="rounded-xl bg-purple-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-purple-600">
            Weight Change
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {weightChange !== null
              ? `${weightChange > 0 ? "+" : ""}${weightChange.toFixed(
                  1
                )} kg`
              : "-"}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Since first measurement
          </p>
        </div>

        {/* Measurements */}

        <div className="rounded-xl bg-orange-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">
            Measurements
          </p>

          <p className="mt-2 text-2xl font-bold text-gray-900">
            {measurements.length}
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Total records
          </p>
        </div>
      </div>

      {/* =================================================
          WEIGHT PROGRESS CHART
      ================================================== */}

      <div className="mb-10">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">
            Weight Progress
          </h3>

          <p className="text-sm text-gray-500">
            Weight recorded during each measurement.
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={chartData}
              margin={{
                top: 10,
                right: 20,
                left: 0,
                bottom: 10,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
              />

              <YAxis
                tick={{ fontSize: 12 }}
                domain={["auto", "auto"]}
                tickFormatter={(value) =>
                  `${value} kg`
                }
              />

              <Tooltip
                formatter={(value) => [
                  `${Number(value).toFixed(2)} kg`,
                  "Weight",
                ]}
              />

              <Line
                type="monotone"
                dataKey="weight"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* =================================================
          HEIGHT PROGRESS
      ================================================== */}

      <div className="mb-10">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">
            Height
          </h3>

          <p className="text-sm text-gray-500">
            Height recorded during each measurement.
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={chartData}
              margin={{
                top: 10,
                right: 20,
                left: 0,
                bottom: 10,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" />

              <XAxis
                dataKey="date"
                tick={{ fontSize: 12 }}
              />

              <YAxis
                tick={{ fontSize: 12 }}
                domain={["auto", "auto"]}
                tickFormatter={(value) =>
                  `${value} cm`
                }
              />

              <Tooltip
                formatter={(value) => [
                  `${Number(value).toFixed(2)} cm`,
                  "Height",
                ]}
              />

              <Line
                type="monotone"
                dataKey="height"
                name="Height"
                strokeWidth={3}
                dot={{ r: 4 }}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* =================================================
          BMI INFORMATION
      ================================================== */}

      <div className="mt-10 rounded-xl bg-gray-50 p-6">
        <h3 className="text-lg font-bold text-gray-900">
          BMI Information
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {/* Height */}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Height
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {latestHeight !== null
                ? `${latestHeight.toFixed(1)} cm`
                : "-"}
            </p>
          </div>

          {/* Weight */}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Weight
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {latestWeight !== null
                ? `${latestWeight.toFixed(1)} kg`
                : "-"}
            </p>
          </div>

          {/* BMI Status */}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              BMI Status
            </p>

            <p className="mt-2 font-semibold text-gray-900">
              {bmi !== null
                ? `${bmi.toFixed(1)} — ${bmiStatus}`
                : "-"}
            </p>
          </div>
        </div>

        <p className="mt-5 text-xs leading-5 text-gray-500">
          BMI is a general screening measure calculated from
          height and weight. It does not directly measure body
          fat or account for factors such as muscle mass and
          body composition.
        </p>
      </div>
    </div>
  );
}

/*
 * Format PostgreSQL DATE consistently.
 *
 * Using the raw YYYY-MM-DD portion prevents
 * browser timezone conversion from changing
 * the displayed date.
 */
function formatMeasurementDate(
  date: string | Date
) {
  const value =
    typeof date === "string"
      ? date.slice(0, 10)
      : date.toISOString().slice(0, 10);

  const [year, month, day] = value.split("-");

  return `${day}/${month}/${year}`;
}