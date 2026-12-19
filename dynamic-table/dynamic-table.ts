import { Component, computed, inject, input, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { TextDialog } from '../dialogs/text-dialog';
import type { Column, Row } from '../models';

const PAGE = 15;

@Component({
  selector: 'app-dynamic-table',
  imports: [MatTableModule, MatPaginatorModule],
  styles: `.caption { font-weight: 500; padding: 12px 16px; } .wrap { overflow-x: auto; }`,
  template: `
    <div class="caption">{{ caption() }}</div>
    <div class="wrap">
      <table mat-table [dataSource]="pageRows()">
        @for (c of columns(); track c.key) {
          <ng-container [matColumnDef]="c.key">
            <th mat-header-cell *matHeaderCellDef>{{ c.label ?? c.key }}</th>
            <td mat-cell *matCellDef="let row">
              @let text = format(row[c.key], c.type);
              @if ((!c.type || c.type === 'string') && text.length > 25) {
                {{ text.slice(0, 10) }} <a href="#" (click)="more($event, c, text)">...</a>
              } @else { {{ text }} }
            </td>
          </ng-container>
        }
        <tr mat-header-row *matHeaderRowDef="keys()"></tr>
        <tr mat-row *matRowDef="let row; columns: keys()"></tr>
      </table>
    </div>
    <mat-paginator [length]="allRows().length" [pageSize]="15" [pageSizeOptions]="[15]" [pageIndex]="page()" (page)="page.set($event.pageIndex)" />`,
})
export class DynamicTable {
  readonly caption = input('');
  readonly columns = input.required<Column[]>();
  readonly rows = input.required<Row[] | Row>();
  private readonly dialog = inject(MatDialog);

  protected readonly page = signal(0);
  protected readonly keys = computed(() => this.columns().map((c) => c.key));
  protected readonly allRows = computed(() => (Array.isArray(this.rows()) ? (this.rows() as Row[]) : [this.rows() as Row]));
  protected readonly pageRows = computed(() => {
    const last = Math.max(Math.ceil(this.allRows().length / PAGE) - 1, 0);
    const p = Math.min(this.page(), last);
    return this.allRows().slice(p * PAGE, (p + 1) * PAGE);
  });

  protected format(value: unknown, type: Column['type']): string {
    if (value == null) return '';
    if (type === 'date') return new Date(value as string).toLocaleDateString();
    if (type === 'boolean') return value ? 'Yes' : 'No';
    if (type === 'number') return Number(value).toLocaleString();
    return String(value);
  }

  protected more(event: Event, column: Column, text: string) {
    event.preventDefault();
    this.dialog.open(TextDialog, { width: '720px', data: { title: column.label ?? column.key, text } });
  }
}
