import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiService } from '../core/api.service';
import { HtmlFragment } from '../views/html-fragment';

@Component({
  selector: 'app-home-page',
  imports: [MatProgressSpinnerModule, HtmlFragment],
  template: `
    @if (error()) {
      <p class="error" role="alert">{{ error() }}</p>
    } @else if (data() === null) {
      <mat-spinner aria-label="Loading" />
    } @else {
      <app-html-fragment [data]="data()!" />
    }
  `,
})
export class HomePage {
  protected readonly data = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    inject(ApiService)
      .get<string>('/api/index')
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (data) => this.data.set(data),
        error: (err: Error) => this.error.set(err.message),
      });
  }
}
