/**
 * Parses raw AI explanation summaries into clean individual paragraphs.
 * Handles split newlines, markdown bullet points (- or *), and numbered lists (1. or 1)).
 */
export function parseLogbookSummary(explanation?: string): string[] {
  if (!explanation) return [];
  
  // 1. Split by newlines first
  const lines = explanation.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  
  let items: string[] = [];
  if (lines.length <= 1) {
    // Fallback: split by numbers like "1) ", "2) " or "1. ", "2. "
    items = explanation
      .split(/(?:\d+[).]\s+)/)
      .map(s => s.trim())
      .filter(Boolean);
  } else {
    items = lines;
  }
  
  // 2. Clean up leading bullets, dashes, asterisks, or numbers
  return items.map(item => {
    return item
      .replace(/^(?:-\s+|\*\s+|\d+[).]\s+)/, '')
      .trim();
  }).filter(Boolean);
}

export interface LanguageItem {
  name: string;
  bytes: number;
}

/**
 * Formats raw repository languages data into a structured array of top 5 languages.
 */
export function parseRepoLanguages(languagesData?: Record<string, number>, fallbackLanguage?: string): LanguageItem[] {
  const langData = languagesData || {};
  const langTotal = Object.values(langData).reduce((a, b) => a + b, 0);
  
  if (langTotal === 0) {
    return [{ name: fallbackLanguage || 'Unknown', bytes: 0 }];
  }
  
  return Object.entries(langData)
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 5);
}

/**
 * Extracts a repository relative file path from a clicked Mermaid diagram SVG node.
 */
export function extractFilePathFromMermaidNode(node: Element): string {
  // 1. Check anchor tag URL for repository relative path (e.g. src/App.tsx)
  const anchorEl = node.closest('a') || node.querySelector('a');
  const href = anchorEl?.getAttribute('href') || anchorEl?.getAttribute('xlink:href');
  
  if (href) {
    const blobMatch = href.match(/\/blob\/[^/]+\/(.+)$/);
    if (blobMatch) {
      return decodeURIComponent(blobMatch[1]);
    }
  }

  // 2. Fallback: Parse text inside node labels
  const labelEl = node.querySelector('.nodeLabel, foreignObject span, foreignObject div, foreignObject p, .label, text');
  let text = labelEl?.textContent?.replace(/\s+/g, ' ').trim() || node.textContent?.trim() || "";
  text = text.replace(/^["'](.*)["']$/, '$1');

  // Try extracting filename inside square brackets (e.g. AppOrchestrator [App.tsx] -> App.tsx)
  const bracketMatch = text.match(/\[([^\]]+)\]/);
  if (bracketMatch) {
    return bracketMatch[1].trim();
  }
  
  return text;
}

/**
 * Determines whether a Mermaid diagram SVG node matches a given file path.
 */
export function isMermaidNodeMatchingPath(node: Element, targetPath: string): boolean {
  // 1. Check anchor tag URL
  const anchorEl = node.closest('a') || node.querySelector('a');
  const href = anchorEl?.getAttribute('href') || anchorEl?.getAttribute('xlink:href');
  if (href) {
    const blobMatch = href.match(/\/blob\/[^/]+\/(.+)$/);
    if (blobMatch && decodeURIComponent(blobMatch[1]) === targetPath) {
      return true;
    }
  }

  // 2. Fallback text matching
  const labelEl = node.querySelector(".nodeLabel, foreignObject span, foreignObject div, foreignObject p, .label, text");
  const text = labelEl?.textContent?.replace(/\s+/g, ' ').trim() || node.textContent?.trim() || "";
  return text === targetPath || targetPath.endsWith(text) || text.endsWith(targetPath);
}
