export function mountPlatform(
  root: ShadowRoot,
  page: string,
  onNavigate: (page: string) => void,
  api: (route: string, data?: unknown) => Promise<any>,
  initialClientId?: string,
): { setPage(page: string, clientId?: string): void; destroy(): void };
