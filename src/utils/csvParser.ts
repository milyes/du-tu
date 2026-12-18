import { Contact } from '../types';

export function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current);
  return result;
}

export function parseGoogleContactsCsv(csvContent: string): Omit<Contact, 'id'>[] {
  const lines = csvContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const contacts: Omit<Contact, 'id'>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const tokens = parseCsvLine(lines[i]);
    if (tokens.every((t) => !t.trim())) continue;

    const map: Record<string, string> = {};
    headers.forEach((header, idx) => {
      map[header] = (tokens[idx] ?? '').trim();
    });

    const firstName = map['First Name'] || '';
    const middleName = map['Middle Name'] || '';
    const lastName = map['Last Name'] || '';
    const org = map['Organization Name'] || '';
    const notes = map['Notes'] || '';
    const labels = map['Labels'] || '';
    const phoneLabel = map['Phone 1 - Label'] || 'Mobile';
    const phoneValue = map['Phone 1 - Value'] || '';
    const addressFormatted = map['Address 1 - Formatted'] || '';
    const street = map['Address 1 - Street'] || '';
    const city = map['Address 1 - City'] || '';
    const region = map['Address 1 - Region'] || '';
    const postalCode = map['Address 1 - Postal Code'] || '';
    const country = map['Address 1 - Country'] || '';
    const extendedAddress = map['Address 1 - Extended Address'] || '';
    const email = map['E-mail 1 - Value'] || map['Email 1 - Value'] || '';

    const urlMatch = notes.match(/https?:\/\/[\w./\-?=&%#]+/);
    const profileUrl = urlMatch ? urlMatch[0] : '';
    const isStarred = labels.toLowerCase().includes('starred');

    if (!firstName && !lastName && !org && !phoneValue) {
      continue;
    }

    contacts.push({
      firstName,
      middleName,
      lastName,
      organization: org,
      phoneNumber: phoneValue,
      phoneLabel: phoneLabel || 'Mobile',
      email,
      addressFormatted,
      street,
      city,
      region,
      postalCode,
      country,
      extendedAddress,
      notes,
      profileUrl,
      labels,
      isStarred,
    });
  }

  return contacts;
}
