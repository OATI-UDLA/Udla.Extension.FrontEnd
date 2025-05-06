import { Injectable } from '@angular/core';
import { ItemParametrizado } from '../model/ItemParametrizado.model';

@Injectable({
  providedIn: 'root'
})
export class ItemStorageService {
  private items: ItemParametrizado[] = [];

  setItems(items: ItemParametrizado[]): void {
    this.items = items;
  }

  getItems(): ItemParametrizado[] {
    return this.items;
  }

  clearItems(): void {
    this.items = [];
  }

}
