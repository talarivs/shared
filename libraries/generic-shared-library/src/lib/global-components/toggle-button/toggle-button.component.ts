// import { Component, Input, OnInit } from '@angular/core';
// import { CommonModule } from '@angular/common';
// import { Router } from '@angular/router';

// /**
//  * Generic Toggle Button Component
//  *
//  * Renders a set of toggle buttons from JSON config.
//  * Clicking a button navigates to the configured route.
//  *
//  * Usage in dashboard JSON:
//  * {
//  *   "widgetId": "view-toggle",
//  *   "type": "toggle-button",
//  *   "title": "",
//  *   "class": "col-12",
//  *   "options": [
//  *     { "label": "Unit View",    "route": "/detailed_view" },
//  *     { "label": "Dollar View",  "route": "/yearly-detailed-dollar-view" }
//  *   ]
//  * }
//  */
// @Component({
//   selector: 'app-toggle-button',
//   standalone: true,
//   imports: [CommonModule],
//   templateUrl: './toggle-button.component.html',
//   styleUrl: './toggle-button.component.scss',
// })
// export class ToggleButtonComponent implements OnInit {
//   @Input() data!: any;

//   options: { label: string; route: string; Default: boolean }[] = [];
//   activeRoute = '';

//   constructor(private router: Router) { }

//   ngOnInit(): void {
//     this.options = this.data?.options || [];
//     this.activeRoute = this.router.url.split('?')[0];

//     console.log(" ghjk this.options", this.options);
//     console.log(" ghjk this.activeRoute", this.activeRoute);
//     const defaultOption = this.options.find(opt => opt.Default);
//     if (defaultOption && !this.activeRoute) {
//       console.log("defaultOption", defaultOption)
//       this.router.navigateByUrl(defaultOption.route);
//     }

//   }

//   isActive(option: { label: string; route: string }): boolean {
//     return this.activeRoute === option.route;
//   }

//   onToggle(option: { label: string; route: string }): void {
//     const defaultOption = this.options.find(opt => opt.Default);
//     if (defaultOption && !this.activeRoute) {
//       console.log("defaultOption", defaultOption)
//       this.router.navigateByUrl(defaultOption.route);
//     }
//     if (this.isActive(option)) return; // already on this view
//     this.router.navigateByUrl(option.route);
//   }
// }



import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter, Subscription } from 'rxjs';

type ToggleOption = { label: string; route: string; default?: boolean };

@Component({
  selector: 'app-toggle-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toggle-button.component.html',
  styleUrl: './toggle-button.component.scss',
})
export class ToggleButtonComponent implements OnInit, OnDestroy {
  @Input() data!: any;

  options: ToggleOption[] = [];
  displayOptions: ToggleOption[] = [];
  activeRoute = '';
  private sub = new Subscription();

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.options = this.data?.options || [];
    this.displayOptions = this.getDisplayOptions(this.options);
    this.activeRoute = this.router.url.split('?')[0];

    // keep activeRoute updated on navigation
    this.sub.add(
      this.router.events
        .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
        .subscribe(() => (this.activeRoute = this.router.url.split('?')[0]))
    );

    // if current route is NOT one of the toggle routes, go to default
    const isOnAnyToggleRoute = this.options.some(o => o.route === this.activeRoute);
    const defaultOption = this.options.find(o => o.default);

    if (!isOnAnyToggleRoute && defaultOption) {
      this.router.navigateByUrl(defaultOption.route);
    }
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  isActive(option: ToggleOption): boolean {
    return this.activeRoute === option.route;
  }

  onToggle(option: ToggleOption): void {
    if (this.isActive(option)) return;
    this.router.navigateByUrl(option.route);
  }

  private getDisplayOptions(options: ToggleOption[]): ToggleOption[] {
    if (options.length !== 4) {
      return options;
    }

    // For 4-option layouts, keep "$" style toggles together in row 1
    // (e.g. "$" + "$+%", or "$" + "$+&"), and the remaining 2 in row 2.
    const moneyOptions = options.filter(option => option.label?.includes('$'));
    if (moneyOptions.length !== 2) {
      return options;
    }

    const remainingOptions = options.filter(option => !moneyOptions.includes(option));

    return [...moneyOptions, ...remainingOptions];
  }
}

