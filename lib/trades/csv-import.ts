export type CsvImportSource = 'mt4' | 'mt5' | 'unknown';

type HeaderMap = Map<string, number[]>;

type CsvMatrix = string[][];

export interface ParsedCsvTrade {
  rowNumber: number;
  source: CsvImportSource;
  ticket?: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  quantity: string;
  entryPrice: string;
  openTime: Date;
  closeTime?: Date;
  exitPrice?: string;
  profit?: number;
  commission?: number;
  taxes?: number;
  swap?: number;
  comment?: string;
}

export interface CsvParseWarning {
  rowNumber: number;
  reason: string;
}

export interface CsvParseResult {
  trades: ParsedCsvTrade[];
  warnings: CsvParseWarning[];
  source: CsvImportSource;
  delimiter: string;
}

function detectDelimiter(sample: string): string {
  const commaCount = (sample.match(/,/g) ?? []).length;
  const semicolonCount = (sample.match(/;/g) ?? []).length;
  const tabCount = (sample.match(/\t/g) ?? []).length;

  if (tabCount > commaCount && tabCount > semicolonCount) {
    return '\t';
  }

  if (semicolonCount > commaCount) {
    return ';';
  }

  return ',';
}

function parseCsv(text: string, delimiter: string): CsvMatrix {
  const rows: CsvMatrix = [];
  let row: string[] = [];
  let current = '';
  let inQuotes = false;

  const pushCell = () => {
    row.push(current);
    current = '';
  };

  const pushRow = () => {
    if (row.length > 0) {
      rows.push(row.map((cell) => cell.trim()));
    }
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (char === '"') {
      const nextChar = text[i + 1];
      if (inQuotes && nextChar === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && (char === '\n' || char === '\r')) {
      if (char === '\r' && text[i + 1] === '\n') {
        i += 1;
      }
      pushCell();
      pushRow();
      continue;
    }

    if (!inQuotes && char === delimiter) {
      pushCell();
      continue;
    }

    current += char;
  }

  // Push final cell/row
  if (current.length > 0 || row.length > 0) {
    pushCell();
    pushRow();
  }

  // Remove empty rows
  return rows.filter((cells) => cells.some((cell) => cell.length > 0));
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase();
}

function buildHeaderMap(headers: string[]): HeaderMap {
  const map: HeaderMap = new Map();

  headers.forEach((header, index) => {
    const key = normalizeHeader(header);
    const existing = map.get(key) ?? [];
    existing.push(index);
    map.set(key, existing);
  });

  return map;
}

function getFirstNonEmpty(values?: number[]): number | undefined {
  if (!values) return undefined;
  return values.find((index) => index !== undefined);
}

function parseNumber(value?: string | null): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const sanitized = trimmed
    .replace(/[^0-9.,+-]/g, '')
    .replace(/,/g, '')
    .replace(/\s+/g, '');
  if (!sanitized) return null;
  const parsed = Number.parseFloat(sanitized);
  if (!Number.isFinite(parsed)) {
    return null;
  }
  return parsed;
}

function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed === '0000.00.00 00:00' || trimmed === '0000-00-00 00:00') {
    return null;
  }

  const normalized = trimmed
    .replace(/\./g, '-')
    .replace(/\//g, '-')
    .replace('  ', ' ')
    .trim();

  const hasTime = /\d{1,2}:\d{2}(:\d{2})?$/.test(normalized);
  let isoCandidate = normalized;

  if (hasTime) {
    const [datePart, timePart] = normalized.split(' ');
    const timeWithSeconds = timePart.includes(':') && timePart.split(':').length === 2
      ? `${timePart}:00`
      : timePart;
    isoCandidate = `${datePart}T${timeWithSeconds}`;
  }

  if (!/[zZ]$/.test(isoCandidate) && !/[+-]\d{2}:?\d{2}$/.test(isoCandidate)) {
    isoCandidate = `${isoCandidate}Z`;
  }

  let parsed = new Date(isoCandidate);
  if (Number.isNaN(parsed.getTime())) {
    parsed = new Date(trimmed);
  }

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

const headerAliases: Record<string, string[]> = {
  ticket: ['ticket', 'order', 'deal'],
  symbol: ['symbol', 'item', 'pair', 'product'],
  type: ['type'],
  volume: ['volume', 'size', 'lot', 'lots', 'qty', 'quantity'],
  openTime: ['open time', 'entry time', 'open date', 'time'],
  closeTime: ['close time', 'exit time', 'close date'],
  openPrice: ['open price', 'price open', 'entry price', 'price'],
  closePrice: ['close price', 'price close', 'exit price', 'price'],
  profit: ['profit', 'p/l', 'net profit'],
  commission: ['commission'],
  taxes: ['taxes', 'tax'],
  swap: ['swap', 'storage'],
  comment: ['comment', 'note', 'remarks'],
};

function findHeaderIndex(
  map: HeaderMap,
  names: string[],
  occurrence: number = 0,
): number | undefined {
  for (const name of names) {
    const key = normalizeHeader(name);
    const indices = map.get(key);
    if (indices && indices.length > occurrence) {
      return indices[occurrence];
    }
  }
  return undefined;
}

function getCell(row: string[], index?: number): string | undefined {
  if (index === undefined) return undefined;
  return row[index];
}

export function parseTradeCsv(rawText: string): CsvParseResult {
  const text = rawText.replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0) ?? '';
  const delimiter = detectDelimiter(firstLine);
  const matrix = parseCsv(text, delimiter);

  if (matrix.length === 0) {
    return {
      trades: [],
      warnings: [],
      source: 'unknown',
      delimiter,
    };
  }

  const headers = matrix[0];
  const headerMap = buildHeaderMap(headers);

  const lowerHeaders = headers.map((header) => normalizeHeader(header));
  let detectedSource: CsvImportSource = 'unknown';
  if (lowerHeaders.some((value) => value.includes('item'))) {
    detectedSource = 'mt4';
  } else if (lowerHeaders.some((value) => value.includes('position') || value.includes('magic'))) {
    detectedSource = 'mt5';
  }

  const warnings: CsvParseWarning[] = [];
  const trades: ParsedCsvTrade[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    const rowNumber = i + 1;

    const typeCell = getCell(row, findHeaderIndex(headerMap, headerAliases.type));
    const typeValueRaw = typeCell?.trim().toUpperCase();
    if (!typeValueRaw || (typeValueRaw !== 'BUY' && typeValueRaw !== 'SELL')) {
      warnings.push({ rowNumber, reason: 'Row skipped: unsupported type' });
      continue;
    }

    const symbolCell = getCell(row, findHeaderIndex(headerMap, headerAliases.symbol));
    if (!symbolCell || !symbolCell.trim()) {
      warnings.push({ rowNumber, reason: 'Row skipped: missing symbol' });
      continue;
    }

    const volumeCell = getCell(row, findHeaderIndex(headerMap, headerAliases.volume));
    const quantityNumber = parseNumber(volumeCell);
    if (!quantityNumber || quantityNumber <= 0) {
      warnings.push({ rowNumber, reason: 'Row skipped: invalid quantity' });
      continue;
    }

    const openTimeCell = getCell(row, findHeaderIndex(headerMap, headerAliases.openTime));
    const openTime = parseDate(openTimeCell);
    if (!openTime) {
      warnings.push({ rowNumber, reason: 'Row skipped: invalid open time' });
      continue;
    }

    const openPriceCell = getCell(
      row,
      findHeaderIndex(headerMap, headerAliases.openPrice, 0) ?? getFirstNonEmpty(headerMap.get('price')),
    );
    const entryPriceNumber = parseNumber(openPriceCell);
    if (!entryPriceNumber || entryPriceNumber <= 0) {
      warnings.push({ rowNumber, reason: 'Row skipped: invalid entry price' });
      continue;
    }

    const closeTimeCell = getCell(row, findHeaderIndex(headerMap, headerAliases.closeTime));
    const closeTime = parseDate(closeTimeCell ?? undefined) ?? undefined;

    const closePriceCell = getCell(
      row,
      findHeaderIndex(headerMap, headerAliases.closePrice, 0) ?? headerMap.get('price')?.[1],
    );
    const exitPriceNumber = parseNumber(closePriceCell ?? undefined) ?? undefined;

    if (closeTime && (!exitPriceNumber || exitPriceNumber <= 0)) {
      warnings.push({ rowNumber, reason: 'Row skipped: invalid close price for closed trade' });
      continue;
    }

    const profitCell = getCell(row, findHeaderIndex(headerMap, headerAliases.profit));
    const profit = parseNumber(profitCell ?? undefined) ?? undefined;

    const commissionCell = getCell(row, findHeaderIndex(headerMap, headerAliases.commission));
    const taxesCell = getCell(row, findHeaderIndex(headerMap, headerAliases.taxes));
    const swapCell = getCell(row, findHeaderIndex(headerMap, headerAliases.swap));

    const commission = parseNumber(commissionCell ?? undefined) ?? undefined;
    const taxes = parseNumber(taxesCell ?? undefined) ?? undefined;
    const swap = parseNumber(swapCell ?? undefined) ?? undefined;

    const commentCell = getCell(row, findHeaderIndex(headerMap, headerAliases.comment));
    const ticketCell = getCell(row, findHeaderIndex(headerMap, headerAliases.ticket));

    trades.push({
      rowNumber,
      source: detectedSource,
      ticket: ticketCell?.trim() || undefined,
      symbol: symbolCell.trim().toUpperCase(),
      type: typeValueRaw as 'BUY' | 'SELL',
      quantity: quantityNumber.toString(),
      entryPrice: entryPriceNumber.toString(),
      openTime,
      closeTime,
      exitPrice: exitPriceNumber ? exitPriceNumber.toString() : undefined,
      profit,
      commission,
      taxes,
      swap,
      comment: commentCell?.trim() || undefined,
    });
  }

  return {
    trades,
    warnings,
    source: detectedSource,
    delimiter,
  };
}
