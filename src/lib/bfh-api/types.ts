export type BfhStatus = "OK" | "NG" | string;

export type BfhOwnedUnitsResponse = {
  status: BfhStatus;
  wallet_address?: string;
  units: string[];
  count: number;
  message?: string;
};

export type BfhOwnedSpheresResponse = {
  status: BfhStatus;
  wallet_address?: string;
  spheres: string[];
  count: number;
  message?: string;
};

export type BfhApiErrorPayload = {
  status?: string;
  message?: string;
  error?: string;
};
