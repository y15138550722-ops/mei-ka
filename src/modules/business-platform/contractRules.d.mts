export const MAX_CONTRACT_SIZE: number;
export interface Contract { id: string; name: string; size: number; type?: string; uploadedAt?: string }
export function contractUploadDate(uploadedAt?: string): string;
export function clientContracts(client?: {contracts?: Contract[]; contract?: Contract}): Contract[];
export function contractsError(files?: Array<{name: string; size: number; type?: string}>): string;
export function contractError(file?: {name: string; size: number; type?: string} | null): string;
