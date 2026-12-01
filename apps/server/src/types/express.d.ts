import type { Account } from "../auth/account.js";

declare global {
  namespace Express {
    interface Request {
      // Set only by requireAuth after a valid session and account record.
      account?: Account;
    }
  }
}

export {};
