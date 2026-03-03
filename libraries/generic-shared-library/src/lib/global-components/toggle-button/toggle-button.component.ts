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
  topOption: ToggleOption | null = null;
  bottomOptions: ToggleOption[] = [];
  isFourStackedLayout = false;
  activeRoute = '';
  private sub = new Subscription();

  constructor(private router: Router) { }

  ngOnInit(): void {
    this.options = this.data?.options || [];
    this.configureLayout(this.options);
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

  private configureLayout(options: ToggleOption[]): void {
    if (options.length === 4) {
      this.isFourStackedLayout = true;
      this.topOption = options[0] || null;
      this.bottomOptions = options.slice(1);
      this.displayOptions = [];
      return;
    }

    this.isFourStackedLayout = false;
    this.topOption = null;
    this.bottomOptions = [];
    this.displayOptions = this.getDisplayOptions(options);
  }

  private getDisplayOptions(options: ToggleOption[]): ToggleOption[] {
    return options;
  }
}
