"use client";

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

type VisitData = {
  date: string;
  visits: number;
};

type PaymentData = {
  date: string;
  amount: number;
};

type MemberStatusData = {
  name: string;
  value: number;
};

type ReportsChartsProps = {
  visitData: VisitData[];
  paymentData: PaymentData[];
  memberStatusData: MemberStatusData[];
};

export default function ReportsCharts({
  visitData,
  paymentData,
  memberStatusData,
}: ReportsChartsProps) {
  return (
    <div className="mt-10 space-y-8">
      {/* =====================================================
          VISIT ACTIVITY
      ====================================================== */}

      <div className="wellness-glass-strong rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Visit Activity
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Daily member visits over the last 7 days.
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <LineChart
              data={visitData}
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
                allowDecimals={false}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Line
                type="monotone"
                dataKey="visits"
                name="Visits"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* =====================================================
          PAYMENT ACTIVITY
      ====================================================== */}

      <div className="wellness-glass-strong rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Payment Activity
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Daily payments recorded over the last 7 days.
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={paymentData}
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
              />

              <Tooltip
                formatter={(value) => [
                  `₹${Number(value).toFixed(2)}`,
                  "Payments",
                ]}
              />

              <Bar
                dataKey="amount"
                name="Payments"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* =====================================================
          MEMBER STATUS
      ====================================================== */}

      <div className="wellness-glass-strong rounded-2xl p-6 md:p-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">
            Member Status
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Current active and inactive member distribution.
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <PieChart>
              <Pie
                data={memberStatusData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={110}
                label
              >
                {memberStatusData.map(
                  (entry, index) => (
                    <Cell
                      key={`cell-${entry.name}-${index}`}
                    />
                  )
                )}
              </Pie>

              <Tooltip />

              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}