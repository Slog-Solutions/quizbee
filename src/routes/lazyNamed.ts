import React, { ComponentType } from 'react';

export function lazyNamed<T extends Record<string, ComponentType<any>>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K
) {
  return React.lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}
