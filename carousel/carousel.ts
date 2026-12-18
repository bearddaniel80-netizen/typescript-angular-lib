import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subscription } from 'rxjs';
import { ApiService } from '../core/api.service';
import { MenuMode, MenuModelItem, ResultView, SubmenuItem, TestResults } from '../types';
import { HtmlFragment } from '../views/html-fragment';
import { TestResultsView } from '../views/test-results';
import { CarouselSubmenu } from './carousel-submenu';
import { TEST_MENU } from './menu-models';
import { buildSubmenuEndpoint } from './submenu-endpoint';

@Component({
  selector: 'app-carousel',
  imports: [MatButtonModule, MatProgressBarModule, CarouselSubmenu, HtmlFragment, TestResultsView],
  template: `
    <div class="menu">
      @for (item of menuItems(); track item.id) {
        <button type="button" [matButton]="activeMenu() === item.id ? 'filled' : 'outlined'"
                [attr.aria-pressed]="activeMenu() === item.id" (click)="toggle(item)">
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

    @if (html() !== null) {
      <app-html-fragment [data]="html()!" />
    }
    @if (results(); as data) {
      <app-test-results [data]="data" />
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 16px; }
    .menu { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
  `,
})
export class Carousel {
  private readonly api = inject(ApiService);
  private readonly destroyRef = inject(DestroyRef);
  private menuRequest?: Subscription;
  private resultRequest?: Subscription;

  readonly menuItems = input<MenuModelItem[]>(TEST_MENU);
  readonly mode = input<MenuMode>('default');
  readonly view = input<ResultView>('table');

  protected readonly activeMenu = signal<string | null>(null);
  protected readonly items = signal<SubmenuItem[]>([]);
  protected readonly menuLoading = signal(false);
  protected readonly menuError = signal<string | null>(null);
  protected readonly resultLoading = signal(false);
  protected readonly resultError = signal<string | null>(null);
  protected readonly html = signal<string | null>(null);
  protected readonly results = signal<TestResults | null>(null);

  protected toggle(menu: MenuModelItem): void {
    this.menuRequest?.unsubscribe();

    if (this.activeMenu() === menu.id) {
      this.activeMenu.set(null);
      return;
    }

    this.activeMenu.set(menu.id);
    this.items.set([]);
    this.menuError.set(null);
    this.menuLoading.set(true);

    this.menuRequest = this.api
      .get<{ result: SubmenuItem[] }>(menu.endpoint)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.items.set(data.result);
          this.menuLoading.set(false);
        },
        error: (err: Error) => {
          this.menuError.set(err.message);
          this.menuLoading.set(false);
        },
      });
  }

  protected select(item: SubmenuItem): void {
    const activeMenu = this.activeMenu();
    if (!activeMenu) return;

    // Cancel the previous request so a slow response cannot overwrite a newer one.
    this.resultRequest?.unsubscribe();
    this.resultError.set(null);
    this.resultLoading.set(true);

    const endpoint = buildSubmenuEndpoint({ activeMenu, item, mode: this.mode() });

    this.resultRequest = this.api
      .get<unknown>(endpoint)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (this.view() === 'html') this.html.set(data as string);
          else this.results.set(data as TestResults);
          this.resultLoading.set(false);
        },
        error: (err: Error) => {
          this.resultError.set(err.message);
          this.resultLoading.set(false);
        },
      });
  }
}
