export type AngleUnit = 'DEG' | 'RAD';
export type DecimalSetting = 'auto' | 2 | 4 | 6 | 8 | 10;
export type SortOrder = 'newest' | 'oldest';
export type FontChoice =
  | 'italic-sans'
  | 'regular-sans'
  | 'dm-sans'
  | 'outfit'
  | 'poppins'
  | 'montserrat'
  | 'urbanist'
  | 'manrope'
  | 'sora'
  | 'syne'
  | 'bricolage'
  | 'oswald'
  | 'bebas-neue'
  | 'anton'
  | 'playfair'
  | 'lora'
  | 'fraunces'
  | 'cinzel'
  | 'comfortaa'
  | 'fredoka'
  | 'pacifico'
  | 'caveat'
  | 'orbitron'
  | 'silkscreen'
  | 'jetbrains-mono'
  | 'space-mono'
  | 'fira-code'
  | 'serif'
  | 'mono';
export type NumberSizeChoice = 'small' | 'normal' | 'large' | 'xlarge';
export type NumeralScript = 'western' | 'arabic' | 'bengali' | 'devanagari';
export type NumberFormatStyle = 'us' | 'eu' | 'space' | 'indian' | 'none';
export type OperationsPriority = 'pemdas' | 'sequential';
export type CommaPosition = 'dot' | 'comma';
export type HistoryLimit = 'unlimited' | 50 | 100 | 250 | 500;
export type HistoryDateFormat =
  | 'long'
  | 'short'
  | 'dmy'
  | 'mdy'
  | 'iso';
export type HistoryTimeFormat = '12h' | '24h' | '12h-sec' | '24h-sec';

export type ToolbarButtonKey =
  | 'history'
  | 'converter'
  | 'scientific'
  | 'theme'
  | 'settings';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  rawResult: number;
  createdAt: number;
  protected?: boolean;
}

export interface CalculatorSettings {
  accentColor: string;
  roundedButtons: boolean;
  fontChoice: FontChoice;
  appName: string;
  showMemoryButtons: boolean;
  enableDoubleZero: boolean;
  enableTripleZero: boolean;
  visibleToolbarButtons: ToolbarButtonKey[];
  commaPosition: CommaPosition;
  autoNightMode: boolean;
  autoNightStart: string;
  autoNightEnd: string;
  enableFullScreen: boolean;
  keepScreenOn: boolean;
  embedScientificButtons: boolean;
  soundOnKeyPress: boolean;
  vibrateOnKeyPress: boolean;
  numbersSize: NumberSizeChoice;
  numeralScript: NumeralScript;
  numberFormat: NumberFormatStyle;
  decimalPlaces: DecimalSetting;
  operationsPriority: OperationsPriority;
  currencySymbol: string;
  useScientificNotation: boolean;
  repeatCalculation: boolean;
  rememberLastCalculation: boolean;
  historyLimit: HistoryLimit;
  historyFontSize: number;
  showHistoryTimestamp: boolean;
  historyDateFormat: HistoryDateFormat;
  historyTimeFormat: HistoryTimeFormat;
  angleUnit: AngleUnit;
}
