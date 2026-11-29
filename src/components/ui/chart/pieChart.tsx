"use client";

import * as React from "react";
import { Label, Pie, PieChart } from "recharts";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { formatNumber } from "../../../lib/utils/number";
import { Skeleton } from "@/components/ui/skeleton";

interface ChartItem {
  label: string;
  value: number;
  fill?: string;
}

export interface CallCardAccent {
  background: string;
  border: string;
  accent: string;
  ink: string;
}

interface CustomPieChartProps {
  title: string;
  shortTitle?: string;
  subtitle?: string;
  items: ChartItem[];
  totalItemsTitle: string;
  loading?: boolean;
  accent?: CallCardAccent;
}

export default function CustomPieChart({
  title,
  shortTitle,
  items,
  totalItemsTitle,
  loading = false,
  accent,
}: CustomPieChartProps) {
  const totalCount = React.useMemo(() => {
    return items.reduce((acc, curr) => acc + curr.value, 0);
  }, [items]);

  const chartData = React.useMemo(() => {
    if (totalCount === 0) {
      return [
        {
          label: `אין ${title}`,
          value: 1,
          fill: items?.[0]?.fill || accent?.accent || "hsl(var(--chart-1))",
        },
      ];
    }
    return items;
  }, [items, totalCount, title, accent]);

  const chartConfig: ChartConfig = React.useMemo(() => {
    const config: ChartConfig = {};
    chartData.forEach((item, index) => {
      config[item.label.toLowerCase()] = {
        label: item.label,
        color: item.fill || `var(--chart-${index})`,
      };
    });
    return config;
  }, [chartData]);

  const compactLabel = shortTitle || title;

  return (
    <Card
      className="flex min-w-0 flex-col overflow-hidden rounded-xl shadow-none"
      style={
        accent
          ? {
              background: accent.background,
              borderColor: accent.border,
            }
          : undefined
      }
    >
      <div
        className="h-1 w-full shrink-0 md:h-1.5"
        style={{ background: accent?.accent || "hsl(var(--primary))" }}
        aria-hidden
      />
      <CardHeader className="items-center space-y-0 p-1.5 pb-0 text-center md:p-3 md:pb-0">
        <CardTitle
          className="w-full text-center text-[10px] font-semibold leading-tight md:text-sm 4k:text-5xl"
          style={{ color: accent?.ink }}
        >
          <span className="md:hidden">{compactLabel}</span>
          <span className="hidden md:inline">{title}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col items-center justify-center p-1.5 pt-1 md:p-3 md:pt-2">
        {loading ? (
          <>
            <Skeleton className="mx-auto h-7 w-10 md:hidden" />
            <Skeleton className="mx-auto hidden aspect-square w-28 h-28 md:block 4k:h-96 4k:w-96" />
          </>
        ) : (
          <>
            <div
              className="text-xl font-bold tabular-nums leading-none md:hidden"
              style={{ color: accent?.accent }}
            >
              {formatNumber(totalCount)}
            </div>
            <ChartContainer
              config={chartConfig}
              className="mx-auto hidden aspect-square w-28 h-28 md:block lg:h-36 lg:w-36 4k:h-96 4k:w-96"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel />}
                />
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="68%"
                  outerRadius="88%" 
                  strokeWidth={2}
                >
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="text-2xl font-bold 4k:text-6xl"
                              fill={accent?.accent || "currentColor"}
                            >
                              {formatNumber(totalCount)}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy || 0) + 18}
                              className="text-[10px] 4k:text-2xl"
                              fill={accent?.ink || "currentColor"}
                            >
                              {totalItemsTitle}
                            </tspan>
                          </text>
                        );
                      }
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
          </>
        )}
      </CardContent>
    </Card>
  );
}
