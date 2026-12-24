"use client";

import { useEffect, useRef } from "react";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { init, use as registerModules } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";

registerModules([BarChart, LineChart, GridComponent, LegendComponent, TooltipComponent, CanvasRenderer]);

export interface TrendSeries {
  name: string;
  color: string;
  data: number[];
  type?: "line" | "bar";
  /** 同名的柱子叠在一起 */
  stack?: string;
  /** 参考线，画成虚线 */
  dashed?: boolean;
}

/** 趋势图。颜色传具体色值，图表画布读不到 CSS 变量。 */
export function TrendChart({
  labels,
  series,
  formatValue = (value) => value.toLocaleString("zh-CN"),
  ariaLabel,
  height = 240,
  fitRange = false,
}: {
  labels: string[];
  series: TrendSeries[];
  formatValue?: (value: number) => string;
  ariaLabel: string;
  height?: number;
  /** 纵轴贴合数据范围，不从 0 开始。只用于折线 */
  fitRange?: boolean;
}) {
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const chart = init(element);
    chart.setOption({
      animationDuration: 300,
      tooltip: {
        trigger: "axis",
        borderWidth: 0,
        valueFormatter: (value: unknown) => formatValue(Number(value)),
      },
      legend: {
        top: 0,
        right: 0,
        itemGap: 20,
        itemWidth: 10,
        itemHeight: 10,
        icon: "roundRect",
        textStyle: { color: "#4a5169", fontSize: 12 },
      },
      grid: { left: 0, right: 8, top: 36, bottom: 0, containLabel: true },
      xAxis: {
        type: "category",
        data: labels,
        boundaryGap: series.some((item) => item.type === "bar"),
        axisTick: { show: false },
        axisLine: { lineStyle: { color: "#dfe2eb" } },
        axisLabel: { color: "#646c85", fontSize: 12, hideOverlap: true },
      },
      yAxis: {
        type: "value",
        splitNumber: 4,
        scale: fitRange,
        axisLabel: { color: "#646c85", fontSize: 12, formatter: (value: number) => formatValue(value) },
        splitLine: { lineStyle: { color: "#ebeef5" } },
      },
      series: series.map((item) =>
        item.type === "bar"
          ? { name: item.name, type: "bar", stack: item.stack, barMaxWidth: 20, data: item.data, itemStyle: { color: item.color } }
          : { name: item.name, type: "line", data: item.data, symbol: "none", lineStyle: { width: 2, color: item.color, type: item.dashed ? "dashed" : "solid" }, itemStyle: { color: item.color } }
      ),
    });
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element);
    return () => {
      observer.disconnect();
      chart.dispose();
    };
  }, [labels, series, formatValue, fitRange]);

  return <div ref={elementRef} role="img" aria-label={ariaLabel} className="w-full" style={{ height }} />;
}
