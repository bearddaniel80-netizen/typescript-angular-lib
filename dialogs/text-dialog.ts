import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-text-dialog',
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content><pre style="white-space: pre-wrap; overflow-wrap: anywhere; margin: 0">{{ data.text }}</pre></mat-dialog-content>
    <mat-dialog-actions><button mat-button mat-dialog-close>Close</button></mat-dialog-actions>`,
})
export class TextDialog {
  protected readonly data = inject<{ title: string; text: string }>(MAT_DIALOG_DATA);
}
