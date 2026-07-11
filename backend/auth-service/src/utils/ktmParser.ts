export interface KTMData {
  nim: string | null;
  name: string | null;
  ttl: string | null;
  birthPlace: string | null;
  birthDate: string | null;
  studyProgram: string | null;
  faculty: string | null;
  university: string | null;
}

export function normalizeText(text: string): string {
  if (!text) return '';
  return text.replace(/\s+/g, ' ').trim();
}

export function isUmukaStudent(text: string): boolean {
  const normalized = text.toLowerCase().replace(/\s+/g, '');
  return normalized.includes('muhammadiyahkaranganyar') || normalized.includes('umuka');
}

export function extractNim(cleanText: string): string | null {
  const nimMatch = cleanText.match(/nim\s*:\s*([0-9a-zA-Z]+)/i);
  return nimMatch ? nimMatch[1].trim() : null;
}

export function extractName(cleanText: string): string | null {
  const nameMatch = cleanText.match(/nama\s*:\s*([a-zA-Z\s]+?)(?=\.\s*|nim|prodi|fakultas|ttl|tempat|$)/i);
  return nameMatch ? nameMatch[1].trim() : null;
}

export function extractTtl(cleanText: string): string | null {
  const ttlRegex = /(?:ttl|tempat\/tanggal lahir|tempat tanggal lahir|tempat,\s*tanggal lahir|lahir|birth place\/date|date of birth)\s*:\s*([^.\n]+)/i;
  const ttlMatch = cleanText.match(ttlRegex);
  if (!ttlMatch) return null;
  let ttl = ttlMatch[1].trim();
  const cleanTtlMatch = ttl.match(/^([^.]+?)(?=\s*(?:prodi|program studi|fakultas|universitas|$))/i);
  if (cleanTtlMatch) {
    ttl = cleanTtlMatch[1].trim();
  }
  return ttl;
}

export function extractStudyProgram(cleanText: string): string | null {
  const prodiMatch = cleanText.match(/(?:prodi|program studi)\s*:\s*([a-zA-Z\s]+?)(?=\.\s*|nim|nama|fakultas|ttl|tempat|$)/i);
  return prodiMatch ? prodiMatch[1].trim() : null;
}

export function extractFaculty(cleanText: string): string | null {
  const fakMatch = cleanText.match(/fakultas\s*:\s*([a-zA-Z\s]+?)(?=\.\s*|nim|nama|prodi|ttl|tempat|$)/i);
  return fakMatch ? fakMatch[1].trim() : null;
}

export function extractUniversity(cleanText: string): string | null {
  if (/universitas\s+muhammadiyah\s+karanganyar/i.test(cleanText) || /umuka/i.test(cleanText)) {
    return "Universitas Muhammadiyah Karanganyar";
  }
  const uniMatch = cleanText.match(/(universitas\s+[a-zA-Z\s]+?)(?=\.\s*|nim|nama|prodi|ttl|tempat|$)/i);
  return uniMatch ? uniMatch[1].trim() : null;
}

export function parseKTM(rawText: string): KTMData {
  const cleanText = normalizeText(rawText);

  const nim = extractNim(cleanText);
  const name = extractName(cleanText);
  const ttl = extractTtl(cleanText);
  
  let birthPlace: string | null = null;
  let birthDate: string | null = null;
  if (ttl) {
    const commaIndex = ttl.indexOf(',');
    if (commaIndex !== -1) {
      birthPlace = ttl.substring(0, commaIndex).trim();
      birthDate = ttl.substring(commaIndex + 1).trim();
    } else {
      const parts = ttl.split(/\s+/);
      if (parts.length >= 2) {
        birthPlace = parts[0].trim();
        birthDate = parts.slice(1).join(' ').trim();
      }
    }
  }

  const studyProgram = extractStudyProgram(cleanText);
  const faculty = extractFaculty(cleanText);
  const university = extractUniversity(cleanText);

  return {
    nim,
    name,
    ttl,
    birthPlace,
    birthDate,
    studyProgram,
    faculty,
    university
  };
}
