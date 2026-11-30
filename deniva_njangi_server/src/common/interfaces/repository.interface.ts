export interface IBaseRepository<T> {
  findAll(): Promise<T[]>;
  findOne(id: string | number): Promise<T | null>;
  create(item: T): Promise<T>;
  update(id: string | number, item: Partial<T>): Promise<T | null>;
  remove(id: string | number): Promise<void>;
}
