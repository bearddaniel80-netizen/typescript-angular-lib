import { Component, input } from '@angular/core';
import { Carousel } from '../carousel/carousel';
import { MenuMode, ResultView } from '../types';

@Component({
  selector: 'app-dashboard-page',
  imports: [Carousel],
  template: `
    @if (heading()) {
      <h2>{{ heading() }}</h2>
    }
    <app-carousel [mode]="mode()" [view]="view()" />
  `,
})
export class DashboardPage {
  // Bound from the route data.
  readonly mode = input.required<MenuMode>();
  readonly view = input.required<ResultView>();
  readonly heading = input('');
}
