import type { ClientSession, Document } from "mongodb";

import type { Pagination } from "./schemas.js";
import type { ApplicationEventRecord, OwnedEntity } from "./types.js";

export interface ListResult<T> {
  items: T[];
  total: number;
}

// ownerId is a required argument on every method. Implementations must include
// it in every database filter; there is no unscoped read or write path.
export interface OwnerScopedRepository<
  T extends OwnedEntity,
  C extends Document,
  U extends Document,
> {
  findById(ownerId: string, id: string, session?: ClientSession): Promise<T | null>;
  findOne(ownerId: string, filter: Document, session?: ClientSession): Promise<T | null>;
  list(
    ownerId: string,
    pagination: Pagination,
    sort?: Document,
    session?: ClientSession
  ): Promise<ListResult<T>>;
  listWhere(
    ownerId: string,
    filter: Document,
    pagination: Pagination,
    sort?: Document,
    session?: ClientSession
  ): Promise<ListResult<T>>;
  create(ownerId: string, input: C, session?: ClientSession): Promise<T>;
  updateById(
    ownerId: string,
    id: string,
    input: U,
    session?: ClientSession
  ): Promise<T | null>;
  softDeleteById(
    ownerId: string,
    id: string,
    session?: ClientSession
  ): Promise<boolean>;
}

export interface ApplicationEventRepository {
  append(
    input: Omit<ApplicationEventRecord, "id" | "createdAt"> & {
      createdAt?: Date;
    },
    session?: ClientSession
  ): Promise<ApplicationEventRecord>;
  listByApplication(
    ownerId: string,
    applicationId: string,
    pagination: Pagination,
    session?: ClientSession
  ): Promise<ListResult<ApplicationEventRecord>>;
}
