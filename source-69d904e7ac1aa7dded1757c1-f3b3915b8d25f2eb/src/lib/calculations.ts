import { ProjectItem, CalculatedRow } from '../types';

function roundRodLength(raw: number): number {
  if (raw <= 0) return 0;
  const floor = Math.floor(raw);
  const decimal = raw - floor;
  if (decimal < 0.5) {
    return floor + 0.5;
  }
  return Math.ceil(raw);
}

function roundToHalf(value: number): number {
  return Math.round(value * 2) / 2;
}

export function calculateRow(item: ProjectItem): CalculatedRow {
  const curtain_quantity = Math.ceil(item.width / 20);
  const striking_cost = curtain_quantity * 230;
  const raw_rod_length = item.width / 12;
  const rounded_rod_length = roundRodLength(raw_rod_length);
  const track_cost = rounded_rod_length * 230;
  const height_in_meters = (item.height + 12) / 39.37;
  const total_area = curtain_quantity * height_in_meters;
  const rounded_area = roundToHalf(total_area);
  const cloth_rate = rounded_area * item.price_per_m2;
  const row_total = striking_cost + track_cost + cloth_rate;

  return {
    ...item,
    curtain_quantity,
    striking_cost,
    raw_rod_length,
    rounded_rod_length,
    track_cost,
    height_in_meters,
    total_area,
    rounded_area,
    cloth_rate,
    row_total,
  };
}

export function calculateGrandTotal(rows: CalculatedRow[]): number {
  return rows.reduce((sum, row) => sum + row.row_total, 0);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}
