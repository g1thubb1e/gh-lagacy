import { useControls as useLevaControls } from 'leva';

const LEVA_ENABLED = import.meta.env.VITE_USE_LEVA === 'true';

// folder() 객체를 재귀적으로 펼쳐 기본값 추출 (Leva 비활성화 시)
function extractDefaults(schema: Record<string, any>): any {
  const defaults: any = {};
  for (const key in schema) {
    const config = schema[key];
    if (config && typeof config === 'object' && 'schema' in config) {
      // folder() — 내부 schema를 재귀적으로 평탄화
      Object.assign(defaults, extractDefaults(config.schema));
    } else {
      defaults[key] = config?.value !== undefined ? config.value : config;
    }
  }
  return defaults;
}

export function useDevControls<T extends Record<string, any>>(
  name: string,
  schema: T,
): { [K in keyof T]: T[K] extends { value: infer V } ? V : T[K] } {
  if (LEVA_ENABLED) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useLevaControls(name, schema) as any;
  }

  return extractDefaults(schema) as any;
}
