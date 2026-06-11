const fs = require('fs');

function createCourseImportCsvFromSample(samplePath, outputPath, courses) {
  const sampleContent = fs.readFileSync(samplePath, 'utf8');
  const headerLine = sampleContent
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);

  if (!headerLine) {
    throw new Error('Sample CSV did not contain a header row.');
  }

  const headers = parseCsvLine(headerLine);
  const rows = courses.map((courseData, index) =>
    headers.map((header) => valueForHeader(header, courseData, index)),
  );
  const csvContent = [
    headers.map(csvEscape).join(','),
    ...rows.map((row) => row.map(csvEscape).join(',')),
  ].join('\n');

  fs.writeFileSync(outputPath, csvContent);
}

function valueForHeader(header, courseData, index) {
  const normalizedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, '');

  const values = {
    srno: `${index + 1}`,
    coursecode: courseData.code,
    coursename: courseData.name,
    coursetype: courseData.type,
    coursecredit: courseData.credits,
    coursecredits: courseData.credits,
    customcoursetype: courseData.customType,
    learningtype: courseData.learningType,
  };

  return values[normalizedHeader] ?? '';
}

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"' && nextChar === '"') {
      current += '"';
      index += 1;
      continue;
    }

    if (char === '"') {
      insideQuotes = !insideQuotes;
      continue;
    }

    if (char === ',' && !insideQuotes) {
      values.push(current.trim());
      current = '';
      continue;
    }

    current += char;
  }

  values.push(current.trim());

  return values;
}

function csvEscape(value) {
  const stringValue = String(value ?? '');

  if (!/[",\n\r]/.test(stringValue)) {
    return stringValue;
  }

  return `"${stringValue.replace(/"/g, '""')}"`;
}

module.exports = { createCourseImportCsvFromSample };
