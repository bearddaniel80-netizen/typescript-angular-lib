import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/**
 * Renders server-generated HTML without sanitizing, so inline styles survive.
 * Only use with trusted content.
 */
@Component({
  selector: 'app-html-fragment',
  template: `<div class="html-fragment" [innerHTML]="safeHtml()"></div>`,
})
export class HtmlFragment {
  private readonly sanitizer = inject(DomSanitizer);

  readonly data = input.required<string>();
  protected readonly safeHtml = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.data()));
}
