export function supplementDemoClients(state: {
  clients?: Array<{
    id: string;
    owner: string;
    contact: string;
    phone: string;
    remark: string;
    demo?: boolean;
  }>;
  demoClientVersion?: number;
}): boolean;
