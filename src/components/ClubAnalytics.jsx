
import { useEffect, useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import {
  BarChart3,
  Users,
  CalendarDays,
  Megaphone,
  FolderKanban,
  ClipboardList,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../services/supabase";
import "./ClubAnalytics.css";

const sources = [
  {
    table: "profiles",
    column: "created_at",
    label: "New Members",
    icon: Users,
    color: "#c084fc",
  },
  {
    table: "events",
    column: "created_at",
    label: "New Events",
    icon: CalendarDays,
    color: "#60a5fa",
  },
  {
    table: "projects",
    column: "created_at",
    label: "New Projects",
    icon: FolderKanban,
    color: "#f472b6",
  },
  {
    table: "announcements",
    column: "created_at",
    label: "Announcements",
    icon: Megaphone,
    color: "#fbbf24",
  },
  {
    table: "event_registrations",
    column: "registered_at",
    label: "Registrations",
    icon: ClipboardList,
    color: "#22d3ee",
  },
];

export default function ClubAnalytics() {
  const [period, setPeriod] = useState("this-month");
  const [records, setRecords] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAnalytics() {
    setLoading(true);
    setError("");

    try {
      const { data: isAdmin, error: accessError } =
        await supabase.rpc("is_admin");

      if (accessError) throw accessError;

      if (!isAdmin) {
        throw new Error("Administrator access required.");
      }

      const results = await Promise.all(
        sources.map(async (source) => {
          let rows = [];
          let offset = 0;
          const pageSize = 500;

          while (true) {
            const { data, error } = await supabase
              .from(source.table)
              .select(`id, ${source.column}`)
              .not(source.column, "is", null)
              .order("id", { ascending: true })
              .range(offset, offset + pageSize - 1);

            if (error) {
              throw new Error(
                `${source.label}: ${error.message}`
              );
            }

            rows = rows.concat(data || []);

            if (!data || data.length < pageSize) break;

            offset += pageSize;
          }

          return [
            source.table,
            rows
              .map((row) => new Date(row[source.column]))
              .filter((date) => !Number.isNaN(date.getTime())),
          ];
        })
      );

      setRecords(Object.fromEntries(results));
    } catch (err) {
      setError(err.message || "Unable to load analytics.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAnalytics();
  }, []);

  const analytics = useMemo(() => {
    const now = new Date();
    let start;
    let end = now;

    if (period === "this-month") {
      start = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );
    } else if (period === "last-month") {
      start = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1
      );

      end = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
      );
    } else {
      const dates = Object.values(records).flat();

      const earliest = dates.reduce(
        (min, date) => (date < min ? date : min),
        now
      );

      start = new Date(
        earliest.getFullYear(),
        earliest.getMonth(),
        1
      );
    }

    const totals = {};
    const filtered = {};

    sources.forEach((source) => {
      filtered[source.table] = (
        records[source.table] || []
      ).filter((date) => date >= start && date < end);

      totals[source.table] =
        filtered[source.table].length;
    });

    const chartData = [];

    let cursor = new Date(start);

    while (cursor < end) {
      let next;

      if (period === "all-time") {
        next = new Date(
          cursor.getFullYear(),
          cursor.getMonth() + 1,
          1
        );
      } else {
        next = new Date(cursor);
        next.setDate(next.getDate() + 1);
      }

      const bucketEnd = next < end ? next : end;

      const label =
        period === "all-time"
          ? cursor.toLocaleDateString("en-IN", {
              month: "short",
              year: "2-digit",
            })
          : cursor.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            });

      const point = { label, activity: 0 };

      sources.forEach((source) => {
        const count = filtered[source.table].filter(
          (date) => date >= cursor && date < bucketEnd
        ).length;

        point.activity += count;
      });

      chartData.push(point);
      cursor = next;
    }

    return { totals, chartData };
  }, [records, period]);

  return (
    <section className="club-analytics">
      <div className="ca-header">
        <div className="ca-heading">
          <BarChart3 size={25} />
          <h2>Club Analytics</h2>
        </div>

        <div className="ca-controls">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Analytics period"
          >
            <option value="this-month">
              This Month
            </option>

            <option value="last-month">
              Last Month
            </option>

            <option value="all-time">
              All Time
            </option>
          </select>

          <button
            onClick={loadAnalytics}
            disabled={loading}
            title="Refresh analytics"
            aria-label="Refresh analytics"
          >
            <RefreshCw
              size={17}
              className={loading ? "ca-spinning" : ""}
            />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="ca-message">
          Loading club analytics...
        </div>
      ) : error ? (
        <div className="ca-error">{error}</div>
      ) : (
        <>
          <div className="ca-content">
            <div className="ca-chart">
              <p className="ca-chart-label">
                Club Activity
              </p>

              <ResponsiveContainer
                width="100%"
                height={220}
              >
                <AreaChart
                  data={analytics.chartData}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -20,
                    bottom: 5,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="clubActivityGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#a855f7"
                        stopOpacity={0.65}
                      />

                      <stop
                        offset="100%"
                        stopColor="#a855f7"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#ffffff0d"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="label"
                    stroke="#77748d"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={25}
                  />

                  <YAxis
                    stroke="#77748d"
                    fontSize={10}
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#171326",
                      border: "1px solid #713f9e",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                    labelStyle={{
                      color: "#d8b4fe",
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="activity"
                    name="Records created"
                    stroke="#c084fc"
                    strokeWidth={3}
                    fill="url(#clubActivityGradient)"
                    activeDot={{
                      r: 6,
                      fill: "#e9d5ff",
                      stroke: "#9333ea",
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="ca-statistics">
              {sources.map((source) => {
                const Icon = source.icon;

                return (
                  <div
                    className="ca-stat-row"
                    key={source.table}
                  >
                    <div
                      className="ca-stat-icon"
                      style={{
                        color: source.color,
                        background: `${source.color}15`,
                      }}
                    >
                      <Icon size={19} />
                    </div>

                    <span>{source.label}</span>

                    <strong
                      style={{ color: source.color }}
                    >
                      +{analytics.totals[source.table] || 0}
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="ca-footer">
            <span className="ca-live-dot" />
            Supabase data · Refresh for latest activity
          </div>
        </>
      )}
    </section>
  );
}