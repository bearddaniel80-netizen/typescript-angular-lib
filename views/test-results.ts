import { Component, input } from '@angular/core';
import { TestResults } from '../types';
import { DynamicTable } from './dynamic-table';

@Component({
  selector: 'app-test-results',
  imports: [DynamicTable],
  template: `
    @let d = data();
    <app-dynamic-table caption="Summary" [columns]="d.summary_columns" [rows]="d.summary" />
    @if (d.query_performance_columns) {
      <app-dynamic-table caption="Slowest Query" [columns]="d.query_performance_columns"
                         [rows]="d.query_performance ?? []" />
    }
    @if (d.failures_columns) {
      <app-dynamic-table caption="Failures" [columns]="d.failures_columns" [rows]="d.failures ?? []" />
    }
    <app-dynamic-table caption="Test Results" [columns]="d.results_columns" [rows]="d.results" />
  `,
})
export class TestResultsView {
  readonly data = input.required<TestResults>();
}
