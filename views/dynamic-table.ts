import { Component, computed, inject, input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTableModule } from '@angular/material/table';
import { Column, Row } from '../types';
import { CellDialog } from './cell-dialog';

@Component({
  selector: 'app-dynamic-table',
  imports: [MatTableModule],
  template: `
    <h3>{{ caption() }}</h3>
    <div class="scroll">
      <table mat-table [dataSource]="tableRows()" [attr.aria-label]="caption()">
        @for (column of columns(); track column.key) {
          <ng-container [matColumnDef]="column.key">
            <th mat-header-cell *matHeaderCellDef>{{ column.label ?? column.key }}</th>
            <td mat-cell *matCellDef="let row">
              @let text = format(row[column.key], column);
              @if (isLong(text, column)) {
                {{ text.substring(0, 10) }}
                <button type="button" class="more" (click)="open(text, column)"
                        [attr.aria-label]="'Show full ' + (column.label ?? column.key)">...</button>
              } @else {
                {{ text }}
              }
            </td>
          </ng-container>
        }
        <tr mat-header-row *matHeaderRowDef="keys()"></tr>
        <tr mat-row *matRowDef="let row; columns: keys()"></tr>
      </table>
    </div>
  `,
  styles: `
    .scroll { overflow-x: auto; }
    table { width: 100%; }
    .more { border: 0; background: none; padding: 0 4px; cursor: pointer;
            color: var(--mat-sys-primary); text-decoration: underline; }
  `,
})
export class DynamicTable {
  private readonly dialog = inject(MatDialog);

  readonly caption = input.required<string>();
  readonly columns = input.required<Column[]>();
  readonly rows = input.required<Row[] | Row>();

  protected readonly tableRows = computed(() => {
    const rows = this.rows();
    return Array.isArray(rows) ? rows : [rows];
  });
  protected readonly keys = computed(() => this.columns().map((column) => column.key));

  protected format(value: unknown, column: Column): string {
    if (value == null) return '';

    switch (column.type) {
      case 'date':
        return new Date(value as string | number).toLocaleDateString();
      case 'boolean':
        return value ? 'Yes' : 'No';
      case 'number':
        return value.toLocaleString();
      default:
        return String(value);
    }
  }

  // Dates, booleans and numbers are never truncated.
  protected isLong(text: string, column: Column): boolean {
    return !['date', 'boolean', 'number'].includes(column.type ?? '') && text.length > 25;
  }

  protected open(value: string, column: Column): void {
    this.dialog.open(CellDialog, {
      data: { title: column.label ?? column.key, value },
      width: '720px',
    });
  }
}
