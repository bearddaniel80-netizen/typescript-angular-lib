import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  visible?: boolean;
  disabled?: boolean;
  children?: NavItem[];
}

export interface NavModel {
  label?: string;
  items: NavItem[];
}

const visible = (items: NavItem[] = []) => items.filter((item) => item.visible !== false);

/** Flattens a branch into indented menu entries. */
function flatten(items: NavItem[] = [], depth = 0): { item: NavItem; depth: number }[] {
  return visible(items).flatMap((item) => [
    { item, depth },
    ...flatten(item.children, depth + 1),
  ]);
}

/**
 * Shared top navigation. The app owns its menu model and passes it in:
 *
 *   <app-navigation [model]="navigation" />
 */
@Component({
  selector: 'app-navigation',
  imports: [MatButtonModule, MatMenuModule, MatToolbarModule, RouterLink, RouterLinkActive],
  template: `
    <mat-toolbar>
      <nav [attr.aria-label]="label()">
        @for (entry of entries(); track entry.item.id) {
          @if (entry.item.href) {
            <a matButton [routerLink]="entry.item.href" routerLinkActive="active"
               [routerLinkActiveOptions]="{ exact: entry.item.href === '/' }"
               ariaCurrentWhenActive="page"
               [disabled]="entry.item.disabled ?? false">{{ entry.item.label }}</a>
          } @else if (!entry.children.length) {
            <span class="label">{{ entry.item.label }}</span>
          }
          @if (entry.children.length) {
            <button matButton type="button" [matMenuTriggerFor]="menu"
                    [class.active]="isActive(entry.children)"
                    [attr.aria-label]="entry.item.href ? 'Open ' + entry.item.label : null">
              {{ entry.item.href ? '' : entry.item.label }} ▾
            </button>
            <mat-menu #menu="matMenu">
              @for (child of entry.children; track child.item.id) {
                <a mat-menu-item [routerLink]="child.item.href" routerLinkActive="active"
                   [disabled]="child.item.disabled || !child.item.href"
                   [style.padding-left.px]="16 + child.depth * 16">{{ child.item.label }}</a>
              }
            </mat-menu>
          }
        }
      </nav>
    </mat-toolbar>
  `,
  styleUrl: './navigation.scss',
})
export class Navigation {
  private readonly router = inject(Router);

  readonly model = input.required<NavModel>();

  protected readonly label = computed(() => this.model().label ?? 'Main navigation');
  protected readonly entries = computed(() =>
    visible(this.model().items).map((item) => ({ item, children: flatten(item.children) })),
  );

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  protected isActive(children: { item: NavItem }[]): boolean {
    const url = this.url();
    return children.some(({ item }) => item.href === url);
  }
}
