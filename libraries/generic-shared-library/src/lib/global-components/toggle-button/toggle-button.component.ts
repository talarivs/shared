import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

/**
 * Generic Toggle Button Component
 *
 * Renders a set of toggle buttons from JSON config.
 * Clicking a button navigates to the configured route.
 *
 * Usage in dashboard JSON:
 * {
 *   "widgetId": "view-toggle",
 *   "type": "toggle-button",
 *   "title": "",
 *   "class": "col-12",
 *   "options": [
 *     { "label": "Unit View",    "route": "/detailed_view" },
 *     { "label": "Dollar View",  "route": "/yearly-detailed-dollar-view" }
 *   ]
 * }
 */
@Component({
  selector: 'app-toggle-button',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './toggle-button.component.html',
  styleUrl: './toggle-button.component.scss',
})
export class ToggleButtonComponent implements OnInit {
  @Input() data!: any;

  options: { label: string; route: string }[] = [];
  activeRoute = '';

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.options = this.data?.options || [];
    this.activeRoute = this.router.url.split('?')[0];
  }

  isActive(option: { label: string; route: string }): boolean {
    return this.activeRoute === option.route;
  }

  onToggle(option: { label: string; route: string }): void {
    if (this.isActive(option)) return; // already on this view
    this.router.navigateByUrl(option.route);
  }
}
