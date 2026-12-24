import type { House, PatchError, Result } from "@/core/contracts";

export type OpResult = Result<House, PatchError>;

export const fail = (code: PatchError["code"], message: string): OpResult => ({ ok: false, error: { code, message } });
export const done = (value: House): OpResult => ({ ok: true, value });
