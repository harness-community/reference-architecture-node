import { dataService } from '../../src/services/dataService';
import { AppError } from '../../src/middleware/errorHandler';

describe('DataService', () => {
  beforeEach(() => {
    while (dataService.count() > 0) {
      const items = dataService.getAllItems();
      if (items.length > 0) {
        dataService.deleteItem(items[0].id);
      }
    }
  });

  describe('createItem', () => {
    it('should create a new item', () => {
      const dto = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const item = dataService.createItem(dto);

      expect(item).toMatchObject({
        name: dto.name,
        description: dto.description,
      });
      expect(item.id).toBeDefined();
      expect(item.createdAt).toBeInstanceOf(Date);
      expect(item.updatedAt).toBeInstanceOf(Date);
    });

    it('should increment item IDs', () => {
      const dto = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const item1 = dataService.createItem(dto);
      const item2 = dataService.createItem(dto);

      expect(parseInt(item2.id)).toBeGreaterThan(parseInt(item1.id));
    });
  });

  describe('getAllItems', () => {
    it('should return empty array when no items exist', () => {
      const items = dataService.getAllItems();
      expect(items).toEqual([]);
    });

    it('should return all items', () => {
      const dto1 = { name: 'Item 1', description: 'Desc 1' };
      const dto2 = { name: 'Item 2', description: 'Desc 2' };

      dataService.createItem(dto1);
      dataService.createItem(dto2);

      const items = dataService.getAllItems();
      expect(items).toHaveLength(2);
    });
  });

  describe('getItemById', () => {
    it('should return item when it exists', () => {
      const dto = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const created = dataService.createItem(dto);
      const retrieved = dataService.getItemById(created.id);

      expect(retrieved).toEqual(created);
    });

    it('should throw AppError when item does not exist', () => {
      expect(() => {
        dataService.getItemById('nonexistent');
      }).toThrow(AppError);
    });

    it('should throw error with correct status code', () => {
      try {
        dataService.getItemById('nonexistent');
      } catch (error) {
        expect(error).toBeInstanceOf(AppError);
        expect((error as AppError).statusCode).toBe(404);
      }
    });
  });

  describe('updateItem', () => {
    it('should update item name', () => {
      const dto = {
        name: 'Original Name',
        description: 'Original Description',
      };

      const created = dataService.createItem(dto);
      const updated = dataService.updateItem(created.id, {
        name: 'Updated Name',
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.description).toBe('Original Description');
    });

    it('should update item description', () => {
      const dto = {
        name: 'Original Name',
        description: 'Original Description',
      };

      const created = dataService.createItem(dto);
      const updated = dataService.updateItem(created.id, {
        description: 'Updated Description',
      });

      expect(updated.name).toBe('Original Name');
      expect(updated.description).toBe('Updated Description');
    });

    it('should update updatedAt timestamp', (done) => {
      const dto = {
        name: 'Test',
        description: 'Test',
      };

      const created = dataService.createItem(dto);
      const originalUpdatedAt = created.updatedAt;

      setTimeout(() => {
        const updated = dataService.updateItem(created.id, { name: 'New Name' });
        expect(updated.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
        done();
      }, 10);
    });

    it('should throw AppError when item does not exist', () => {
      expect(() => {
        dataService.updateItem('nonexistent', { name: 'New Name' });
      }).toThrow(AppError);
    });
  });

  describe('deleteItem', () => {
    it('should delete existing item', () => {
      const dto = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const created = dataService.createItem(dto);
      dataService.deleteItem(created.id);

      expect(() => {
        dataService.getItemById(created.id);
      }).toThrow(AppError);
    });

    it('should throw AppError when item does not exist', () => {
      expect(() => {
        dataService.deleteItem('nonexistent');
      }).toThrow(AppError);
    });

    it('should reduce item count after deletion', () => {
      const dto = {
        name: 'Test Item',
        description: 'Test Description',
      };

      const created = dataService.createItem(dto);
      const countBefore = dataService.count();
      dataService.deleteItem(created.id);
      const countAfter = dataService.count();

      expect(countAfter).toBe(countBefore - 1);
    });
  });

  describe('count', () => {
    it('should return correct count', () => {
      expect(dataService.count()).toBe(0);

      dataService.createItem({ name: 'Item 1', description: 'Desc 1' });
      expect(dataService.count()).toBe(1);

      dataService.createItem({ name: 'Item 2', description: 'Desc 2' });
      expect(dataService.count()).toBe(2);
    });
  });
});
