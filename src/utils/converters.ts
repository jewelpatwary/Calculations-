export type UnitCategory = 'length' | 'weight' | 'temperature' | 'area' | 'volume' | 'data';

export interface UnitDefinition {
  id: string;
  label: string;
  symbol: string;
  toBase: (val: number) => number;
  fromBase: (base: number) => number;
}

export interface CategoryDefinition {
  id: UnitCategory;
  label: string;
  units: UnitDefinition[];
}

const linear = (id: string, label: string, symbol: string, factorToBase: number): UnitDefinition => ({
  id,
  label,
  symbol,
  toBase: (v) => v * factorToBase,
  fromBase: (b) => b / factorToBase,
});

export const UNIT_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      linear('m', 'Meters', 'm', 1),
      linear('km', 'Kilometers', 'km', 1000),
      linear('cm', 'Centimeters', 'cm', 0.01),
      linear('mm', 'Millimeters', 'mm', 0.001),
      linear('mi', 'Miles', 'mi', 1609.344),
      linear('yd', 'Yards', 'yd', 0.9144),
      linear('ft', 'Feet', 'ft', 0.3048),
      linear('in', 'Inches', 'in', 0.0254),
    ],
  },
  {
    id: 'weight',
    label: 'Mass',
    units: [
      linear('kg', 'Kilograms', 'kg', 1),
      linear('g', 'Grams', 'g', 0.001),
      linear('mg', 'Milligrams', 'mg', 0.000001),
      linear('lb', 'Pounds', 'lb', 0.45359237),
      linear('oz', 'Ounces', 'oz', 0.028349523125),
      linear('t', 'Metric Tons', 't', 1000),
    ],
  },
  {
    id: 'temperature',
    label: 'Temp',
    units: [
      {
        id: 'c',
        label: 'Celsius',
        symbol: '°C',
        toBase: (v) => v,
        fromBase: (b) => b,
      },
      {
        id: 'f',
        label: 'Fahrenheit',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (b) => (b * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      linear('sqm', 'Square Meters', 'm²', 1),
      linear('sqkm', 'Square Kilometers', 'km²', 1_000_000),
      linear('sqft', 'Square Feet', 'ft²', 0.09290304),
      linear('acre', 'Acres', 'ac', 4046.8564224),
      linear('ha', 'Hectares', 'ha', 10_000),
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      linear('l', 'Liters', 'L', 1),
      linear('ml', 'Milliliters', 'mL', 0.001),
      linear('gal', 'US Gallons', 'gal', 3.785411784),
      linear('cup', 'US Cups', 'cup', 0.2365882365),
      linear('floz', 'Fluid Ounces', 'fl oz', 0.02957352956),
    ],
  },
  {
    id: 'data',
    label: 'Data',
    units: [
      linear('mb', 'Megabytes', 'MB', 1),
      linear('kb', 'Kilobytes', 'KB', 1 / 1024),
      linear('gb', 'Gigabytes', 'GB', 1024),
      linear('tb', 'Terabytes', 'TB', 1024 * 1024),
      linear('b', 'Bytes', 'B', 1 / (1024 * 1024)),
    ],
  },
];

export function convertUnitValue(
  value: number,
  from: UnitDefinition,
  to: UnitDefinition
): number {
  if (!Number.isFinite(value)) return 0;
  const base = from.toBase(value);
  return to.fromBase(base);
}
