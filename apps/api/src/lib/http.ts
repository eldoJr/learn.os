import type { Request } from "express";

/** Route params are typed string | string[] when handlers are composed; ours are always single strings. */
export const param = (req: Request, name: string) => String(req.params[name]);
