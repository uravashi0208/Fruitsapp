/**
 * Daily sales: revenue (area) + order count (columns) per day, last 7 / 30 / 90 days.
 * Data: GET /api/admin/orders/sales/daily  (zero-filled, cancelled/refunded excluded).
 */
import React, { useEffect, useState } from "react";
import Chart from "react-apexcharts";
import { ApexOptions } from "apexcharts";
import { adminOrdersApi, DailySales } from "../../../api/admin";
import { DashCard, CardPadding, CardHeaderRow, CardTitle } from "./dashboardStyles";
import { adminTheme as t } from "../../styles/adminTheme";

const RANGES = [7, 30, 90] as const;
const money = (n: number) => `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const DailySalesChart: React.FC = () => {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [data, setData] = useState<DailySales | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    setError("");
    adminOrdersApi.dailySales(days)
      .then((r) => live && setData(r.data))
      .catch((e) => live && setError(e?.message || "Could not load daily sales"));
    return () => { live = false; };
  }, [days]);

  const series = data?.series ?? [];
  const options: ApexOptions = {
    colors: ["#399573", "#9db7ab"],
    chart: { fontFamily: t.fonts.body, type: "line", height: 280, toolbar: { show: false }, zoom: { enabled: false } },
    stroke: { width: [3, 0], curve: "smooth" },
    plotOptions: { bar: { columnWidth: "45%", borderRadius: 3 } },
    dataLabels: { enabled: false },
    xaxis: {
      categories: series.map((d) => d.date),
      type: "category",
      tickAmount: Math.min(series.length, 8),
      labels: { rotate: 0, formatter: (v: string) => (v ? v.slice(5) : v) },
      axisBorder: { show: false }, axisTicks: { show: false },
    },
    yaxis: [
      { title: { text: "Revenue ($)" }, labels: { formatter: (v: number) => `${Math.round(v)}` } },
      { opposite: true, title: { text: "Orders" }, labels: { formatter: (v: number) => `${Math.round(v)}` }, min: 0, forceNiceScale: true },
    ],
    legend: { position: "top", horizontalAlign: "left" },
    grid: { yaxis: { lines: { show: true } } },
    tooltip: { shared: true, y: [{ formatter: (v: number) => money(v) }, { formatter: (v: number) => `${v} orders` }] },
  };

  return (
    <DashCard>
      <CardPadding>
        <CardHeaderRow>
          <div>
            <CardTitle>Sales per day</CardTitle>
            {data && <p style={{ margin: "4px 0 0", fontSize: 13, color: t.colors.textMuted ?? "#667" }}>
              {money(data.totals.revenue)} · {data.totals.orders} orders in the last {data.days} days
            </p>}
          </div>
          <div role="group" aria-label="Date range" style={{ display: "flex", gap: 6 }}>
            {RANGES.map((r) => (
              <button key={r} type="button" onClick={() => setDays(r)} aria-pressed={days === r}
                style={{ border: "1px solid #c0dad0", borderRadius: 8, padding: "4px 10px", fontSize: 13, cursor: "pointer",
                  background: days === r ? "#399573" : "#fff", color: days === r ? "#fff" : "#2a4a3d" }}>
                {r}d
              </button>
            ))}
          </div>
        </CardHeaderRow>
        {error ? (
          <p role="alert" style={{ color: t.colors.danger }}>{error}</p>
        ) : (
          <Chart options={options} height={280} type="line" series={[
            { name: "Revenue", type: "area", data: series.map((d) => d.revenue) },
            { name: "Orders", type: "column", data: series.map((d) => d.orders) },
          ]} />
        )}
      </CardPadding>
    </DashCard>
  );
};

export default DailySalesChart;
