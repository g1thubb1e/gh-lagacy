import { useControls as useLevaControls } from 'leva';

const LEVA_ENABLED = import.meta.env.VITE_USE_LEVA === 'true';

export function useDevControls<T extends Record<string, any>>(
  name: string,
  schema: T,
): { [K in keyof T]: T[K] extends { value: infer V } ? V : T[K] } {
  if (LEVA_ENABLED) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useLevaControls(name, schema) as any;
  }

  const defaults: any = {};
  for (const key in schema) {
    const config = schema[key];
    defaults[key] = config?.value !== undefined ? config.value : config;
  }
  return defaults;
}
