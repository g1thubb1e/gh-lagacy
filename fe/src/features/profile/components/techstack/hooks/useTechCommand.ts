import { useCallback } from 'react';
import { useAllTechStacks, useMyTechStacks, useUpdateMyTechStacks } from './useTechStackQueries';
import { parseCommand } from '../utils/parseCommand';

type CommandResult =
  | { kind: 'success'; text: string }
  | { kind: 'error'; text: string }
  | { kind: 'help'; lines: string[] }
  | { kind: 'exit' };

export function useTechCommand() {
  const { data: allStacks = [] } = useAllTechStacks();
  const { data: myStacks = [] } = useMyTechStacks();
  const mutation = useUpdateMyTechStacks();

  return useCallback(
    async (raw: string): Promise<CommandResult> => {
      const cmd = parseCommand(raw);

      if (cmd.type === 'exit') {
        return { kind: 'exit' };
      }

      if (cmd.type === 'help') {
        return {
          kind: 'help',
          lines: [
            'available commands:',
            '  tech add <name>     — add a tech stack',
            '  tech remove <name>  — remove a tech stack',
            '  tech help           — show this help',
            '  exit / quit         — exit input mode',
          ],
        };
      }

      if (cmd.type === 'invalid') {
        return { kind: 'error', text: cmd.reason };
      }

      // 대소문자 무시 매칭
      const found = allStacks.find((s) => s.name.toLowerCase() === cmd.target.toLowerCase());
      if (!found) {
        return { kind: 'error', text: `error: "${cmd.target}" not found` };
      }

      const currentUuids = myStacks.map((s) => s.techStackUuid);

      if (cmd.type === 'add') {
        if (currentUuids.includes(found.techStackUuid)) {
          return { kind: 'error', text: `error: ${found.name} is already in your stacks` };
        }
        try {
          await mutation.mutateAsync([...currentUuids, found.techStackUuid]);
          return { kind: 'success', text: `added: ${found.name}` };
        } catch {
          return { kind: 'error', text: 'error: server unreachable. try again.' };
        }
      }

      // remove
      if (!currentUuids.includes(found.techStackUuid)) {
        return { kind: 'error', text: `error: ${found.name} is not in your stacks` };
      }
      try {
        await mutation.mutateAsync(currentUuids.filter((u) => u !== found.techStackUuid));
        return { kind: 'success', text: `removed: ${found.name}` };
      } catch {
        return { kind: 'error', text: 'error: server unreachable. try again.' };
      }
    },
    [allStacks, myStacks, mutation],
  );
}
