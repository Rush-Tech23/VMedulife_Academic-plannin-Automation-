const fs = require('fs');

function readExportRows(filePath) {
  return readExportTable(filePath).rows;
}

function readExportTable(filePath) {
  const content = fs.readFileSync(filePath);
  const text = content.toString('utf8').replace(/^\uFEFF/, '');

  if (/^\s*</.test(text)) {
    return parseHtmlTable(text);
  }

  if (looksLikeZip(content)) {
    throw new Error(
      'Exported file is XLSX format. Add an XLSX parser before validating row data.',
    );
  }

  return parseDelimited(text);
}

function parseDelimited(text) {
  const delimiter = text.includes('\t') ? '\t' : ',';
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => parseDelimitedLine(line, delimiter));

  return splitHeaderAndRows(rows);
}

function parseDelimitedLine(line, delimiter) {
  const values = [];
  let current = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      quoted = !quoted;
      continue;
    }

    if (char === delimiter && !quoted) {
      values.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  values.push(current.trim());
  return values;
}

function parseHtmlTable(text) {
  const headerMatch = text.match(/<thead[^>]*>([\s\S]*?)<\/thead>/i);
  const headerRows = headerMatch
    ? extractHtmlRows(headerMatch[1])
    : [];
  const header = findHeaderRow(headerRows);
  const bodyMatch = text.match(/<tbody[^>]*>([\s\S]*?)<\/tbody>/i);
  const tableText = bodyMatch ? bodyMatch[1] : text;
  const rows = extractHtmlRows(tableText);

  return {
    headers: header,
    rows: stripHeader(rows.filter((row) => row.length)),
  };
}

function extractHtmlRows(text) {
  return [...text.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((rowMatch) =>
    [...rowMatch[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) =>
      decodeHtml(cell[1].replace(/<[^>]+>/g, '').trim()),
    ),
  );
}

function splitHeaderAndRows(rows) {
  const headerIndex = rows.findIndex((row) => isHeaderRow(row));

  if (headerIndex === -1) {
    return {
      headers: [],
      rows,
    };
  }

  return {
    headers: rows[headerIndex],
    rows: rows.slice(headerIndex + 1),
  };
}

function findHeaderRow(rows) {
  return rows.find((row) => isHeaderRow(row)) ?? [];
}

function isHeaderRow(row) {
  return /course\s+code|course\s+name|sr\.?\s*no/i.test(row.join(' '));
}

function stripHeader(rows) {
  if (!rows.length) {
    return [];
  }

  if (isHeaderRow(rows[0])) {
    return rows.slice(1);
  }

  return rows;
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function looksLikeZip(content) {
  return content.length > 4 && content[0] === 0x50 && content[1] === 0x4b;
}

module.exports = { readExportRows, readExportTable };
