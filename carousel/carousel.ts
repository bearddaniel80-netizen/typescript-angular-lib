import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  TemplateRef,
  contentChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { CarouselSubmenu } from './carousel-submenu';
import { DEFAULT_MENU } from './menu-models';
import type { MenuMode, MenuModelItem, SubmenuItem } from './menu-models';
import { buildSubmenuEndpoint } from './submenu-endpoint';

/**
 * Shared carousel. Each app supplies `./menu-models` and `./submenu-endpoint`
 * next to this file; results are rendered by the projected `<ng-template>`,
 * which receives the loaded data as its implicit context:
 *
 *   <app-carousel [mode]="mode()">
 *     <ng-template let-data><my-view [data]="data" /></ng-template>
 *   </app-carousel>
 */
@Component({
  selector: 'app-carousel',
  imports: [NgTemplateOutlet, MatButtonModule, MatProgressBarModule, CarouselSubmenu],
  template: `
    <div class="menu">
      @for (item of menuItems(); track item.id) {
        <button
          type="button"
          [matButton]="activeMenu() === item.id ? 'filled' : 'outlined'"
          [attr.aria-pressed]="activeMenu() === item.id"
          (click)="toggle(item)"
        >
          {{ item.label }}
        </button>
      }
    </div>

    @if (activeMenu()) {
      @if (menuLoading()) {
        <mat-progress-bar mode="indeterminate" aria-label="Loading menu" />
      } @else if (menuError()) {
        <p class="error" role="alert">{{ menuError() }}</p>
      } @else {
        <app-carousel-submenu [items]="items()" (selected)="select($event)" />
      }
    }

    @if (resultLoading()) {
      <mat-progress-bar mode="indeterminate" aria-label="Loading results" />
    }
    @if (resultError()) {
      <p class="error" role="alert">{{ resultError() }}</p>
    }

    @if (result() !== null && template(); as tpl) {
      <ng-container [ngTemplateOutlet]="tpl" [ngTemplateOutletContext]="{ $implicit: result() }" />
    }
  `,
  styleUrl: './carousel.scss',
})
export class Carousel {
  readonly menuItems = input<MenuModelItem[]>(DEFAULT_MENU);
  readonly mode = input<MenuMode>('default');

  /** Template that renders the selected submenu item's data. */
  protected readonly template = contentChild(TemplateRef);

  protected readonly activeMenu = signal<string | null>(null);
  protected readonly items = signal<SubmenuItem[]>([]);
  protected readonly menuLoading = signal(false);
  protected readonly menuError = signal<string | null>(null);
  protected readonly resultLoading = signal(false);
  protected readonly resultError = signal<string | null>(null);
  protected readonly result = signal<unknown>(null);

  private menuRequest?: AbortController;
  private resultRequest?: AbortController;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.menuRequest?.abort();
      this.resultRequest?.abort();
    });
  }

  protected async toggle(menu: MenuModelItem): Promise<void> {
    this.menuRequest?.abort();

    if (this.activeMenu() === menu.id) {
      this.activeMenu.set(null);
      return;
    }

    this.activeMenu.set(menu.id);
    this.items.set([]);
    this.menuError.set(null);
    this.menuLoading.set(true);

    const request = (this.menuRequest = new AbortController());
    try {
      const data = await this.get<{ result: SubmenuItem[] }>(menu.endpoint, request.signal);
      this.items.set(data.result);
    } catch (err) {
      if (!request.signal.aborted) this.menuError.set(message(err));
    } finally {
      if (!request.signal.aborted) this.menuLoading.set(false);
    }
  }

  protected async select(item: SubmenuItem): Promise<void> {
    const activeMenu = this.activeMenu();
    if (!activeMenu) return;

    // Cancel the previous request so a slow response cannot overwrite a newer one.
    this.resultRequest?.abort();
    this.resultError.set(null);
    this.resultLoading.set(true);

    const endpoint = buildSubmenuEndpoint({ activeMenu, item, mode: this.mode() });
    const request = (this.resultRequest = new AbortController());
    try {
      this.result.set(await this.get<unknown>(endpoint, request.signal));
    } catch (err) {
      if (!request.signal.aborted) this.resultError.set(message(err));
    } finally {
      if (!request.signal.aborted) this.resultLoading.set(false);
    }
  }

  /** Parsed JSON or plain text, based on the response content type. */
  private async get<T>(endpoint: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(endpoint, { signal });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);

    const isJson = response.headers.get('content-type')?.includes('application/json');
    return (isJson ? await response.json() : await response.text()) as T;
  }
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
