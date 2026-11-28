import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TempChart from '../TempChart';
import CompareChart from '../CompareChart';

vi.mock('recharts', () => {
  const Passthrough = ({ children }) => <svg>{children}</svg>;
  const Empty = () => null;
  return {
    ResponsiveContainer: ({ children, initialDimension }) => (
      <div data-testid="responsive-container" data-initial-width={initialDimension?.width}
        data-initial-height={initialDimension?.height}>{children}</div>
    ),
    ComposedChart: Passthrough,
    XAxis: ({ ticks, tickFormatter }) => (
      <>
        <text data-testid="x-axis-ticks">{JSON.stringify(ticks)}</text>
        <text data-testid="x-axis-labels">{JSON.stringify((ticks ?? []).map(t => (tickFormatter ? tickFormatter(t) : t)))}</text>
      </>
    ),
    YAxis: Empty,
    CartesianGrid: Empty,
    Tooltip: Empty,
    Line: Empty,
    Area: Empty,
    ReferenceLine: Empty,
    ReferenceArea: Empty,
  };
});

const readings = [
  { time: 0, temp: 70 },
  { time: 60, temp: 110 },
  { time: 120, temp: 150 },
];
const cook = {
  id: 'sample-1', name: 'Sample Brisket', cut: 'Brisket', status: 'complete',
  startTime: 1_700_000_000_000, endTime: 1_700_007_200_000,
  probes: [{ name: 'Point', target: 203, readings }], smokerReadings: [],
};

describe('chart rendering', () => {
  it('gives the cook chart a positive initial size before its observer measures the layout', () => {
    render(<TempChart cook={cook} height={280} />);
    const container = screen.getByTestId('responsive-container');
    expect(Number(container.dataset.initialWidth)).toBeGreaterThan(0);
    expect(Number(container.dataset.initialHeight)).toBe(280);
  });

  it('labels comparison time at hourly intervals, not every 15-minute sample', () => {
    const second = { ...cook, id: 'sample-2', startTime: cook.startTime + 1000 };
    render(<CompareChart cooks={[cook, second]} cut="Brisket" />);
    expect(JSON.parse(screen.getByTestId('x-axis-ticks').textContent)).toEqual([0, 60, 120]);
  });

  // Real cooks never have a reading at exactly minute 0: manual logs and CSV imports
  // measure from startTime, so the first reading lands at e.g. 0.18 min.
  const withReadings = (id, times) => ({
    ...cook, id,
    probes: [{ name: 'Point', target: 203, readings: times.map((time, i) => ({ time, temp: 70 + i * 20 })) }],
  });

  it('keeps hourly labels from 0h when the first reading is after minute 0', () => {
    render(<CompareChart cooks={[withReadings('a', [0.18, 95, 181.5]), withReadings('b', [0.4, 90, 182])]} cut="Brisket" />);
    expect(JSON.parse(screen.getByTestId('x-axis-ticks').textContent)).toEqual([0, 60, 120, 180]);
  });

  it('still labels the time axis for cooks shorter than an hour', () => {
    render(<CompareChart cooks={[withReadings('a', [2, 20, 50]), withReadings('b', [3, 25, 48])]} cut="Brisket" />);
    expect(JSON.parse(screen.getByTestId('x-axis-ticks').textContent)).toEqual([0, 15, 30, 45]);
    expect(JSON.parse(screen.getByTestId('x-axis-labels').textContent)).toEqual(['0h', '0h 15m', '0h 30m', '0h 45m']);
  });
});
