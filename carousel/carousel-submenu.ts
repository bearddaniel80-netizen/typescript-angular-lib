import { Component, ElementRef, input, output, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import type { SubmenuItem } from './menu-models';

/** Horizontally scrollable submenu with arrow buttons. */
@Component({
  selector: 'app-carousel-submenu',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <button matIconButton type="button" aria-label="Scroll left" (click)="scroll(-250)">
      <mat-icon>chevron_left</mat-icon>
    </button>
    <div class="items" #container>
      @for (item of items(); track $index) {
        <button matButton="outlined" type="button" (click)="selected.emit(item)">{{ label(item) }}</button>
      }
    </div>
    <button matIconButton type="button" aria-label="Scroll right" (click)="scroll(250)">
      <mat-icon>chevron_right</mat-icon>
    </button>
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 8px; }
    .items { display: flex; flex: 1; min-width: 0; gap: 8px; overflow-x: auto; padding: 8px 0; }
    .items button { flex-shrink: 0; }
  `,
})
export class CarouselSubmenu {
  readonly items = input.required<SubmenuItem[]>();
  readonly selected = output<SubmenuItem>();

  private readonly container = viewChild.required<ElementRef<HTMLDivElement>>('container');

  protected label(item: SubmenuItem): string {
    return typeof item === 'string' ? item : item.name;
  }

  protected scroll(left: number): void {
    this.container().nativeElement.scrollBy({ left, behavior: 'smooth' });
  }
}
