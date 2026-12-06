const contactPatterns = [
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
  /(?:https?:\/\/|www\.)\S+/gi,
  /(?<!\d)(?:\+?\d[\s().-]*){7,}(?!\d)/g,
];

export interface ContactFilterResult {
  text: string;
  detected: boolean;
}

export function redactContactDetails(value: string): ContactFilterResult {
  let text = value;
  for (const pattern of contactPatterns) {
    text = text.replace(pattern, "[contact masqué]");
  }
  return { text, detected: text !== value };
}
