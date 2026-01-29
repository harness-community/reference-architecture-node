import { Item, CreateItemDto, UpdateItemDto } from '../types';
import { AppError } from '../middleware/errorHandler';

class DataService {
  private items: Map<string, Item> = new Map();
  private idCounter = 1;

  constructor() {
    this.seedData();
  }

  private seedData() {
    const sampleItems: CreateItemDto[] = [
      {
        name: 'Sample Item 1',
        description: 'This is a sample item for demonstration',
      },
      {
        name: 'Sample Item 2',
        description: 'Another sample item with different data',
      },
      {
        name: 'Sample Item 3',
        description: 'Third sample item for testing purposes',
      },
    ];

    sampleItems.forEach((item) => this.createItem(item));
  }

  getAllItems(): Item[] {
    return Array.from(this.items.values());
  }

  getItemById(id: string): Item {
    const item = this.items.get(id);
    if (!item) {
      throw new AppError(404, `Item with id ${id} not found`, 'ITEM_NOT_FOUND');
    }
    return item;
  }

  createItem(dto: CreateItemDto): Item {
    const id = String(this.idCounter++);
    const now = new Date();

    const item: Item = {
      id,
      name: dto.name,
      description: dto.description,
      createdAt: now,
      updatedAt: now,
    };

    this.items.set(id, item);
    return item;
  }

  updateItem(id: string, dto: UpdateItemDto): Item {
    const item = this.getItemById(id);

    const updatedItem: Item = {
      ...item,
      name: dto.name ?? item.name,
      description: dto.description ?? item.description,
      updatedAt: new Date(),
    };

    this.items.set(id, updatedItem);
    return updatedItem;
  }

  deleteItem(id: string): void {
    const item = this.getItemById(id);
    this.items.delete(item.id);
  }

  count(): number {
    return this.items.size;
  }
}

export const dataService = new DataService();
