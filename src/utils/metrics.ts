import { IMetricData, IDisplayMetricsOptions } from "@/types/metrics.types";

/**
 * Common metric calculator for views or likes
 * @param metric - Any { real, initial } object (e.g. media.views or media.likes)
 * @param options - { showInitialMetrics: boolean } (Default: true)
 * @returns Total calculated number (Number)
 */
export function calculateMetric(
  metric?: IMetricData | null,
  options: IDisplayMetricsOptions = {}
): number {
  const { showInitialMetrics = true } = options;

  const realVal = metric?.real || 0;
  if (!showInitialMetrics) {
    return realVal;
  }

  const initialVal = metric?.initial || 0;
  return realVal + initialVal;
}