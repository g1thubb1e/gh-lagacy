export type ParsedCommand =
  | { type: 'add'; target: string }
  | { type: 'remove'; target: string }
  | { type: 'help' }
  | { type: 'exit' }
  | { type: 'invalid'; reason: string };

export function parseCommand(raw: string): ParsedCommand {
  const trimmed = raw.trim();
  if (!trimmed) return { type: 'invalid', reason: 'empty input' };

  const lower = trimmed.toLowerCase();
  if (lower === 'exit' || lower === 'quit') return { type: 'exit' };

  if (!lower.startsWith('tech')) {
    return { type: 'invalid', reason: 'error: commands must start with "tech"' };
  }

  const parts = trimmed.split(/\s+/);
  const [, action, ...rest] = parts;
  const target = rest.join(' ');

  if (action === 'help') return { type: 'help' };

  if (action === 'add') {
    if (!target) return { type: 'invalid', reason: 'usage: tech add <name>' };
    return { type: 'add', target };
  }
  if (action === 'remove') {
    if (!target) return { type: 'invalid', reason: 'usage: tech remove <name>' };
    return { type: 'remove', target };
  }

  return {
    type: 'invalid',
    reason: action
      ? `error: unknown command "${action}"`
      : 'usage: tech <add|remove|help>',
  };
}
