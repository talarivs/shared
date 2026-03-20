import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, ViewChild, ViewChildren, QueryList, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenav, MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { KeycloakService } from 'keycloak-angular';
import { environment } from '../../../../../../../../projects/my-app/src/environments/environment';
import { filter } from 'rxjs';
import { ResponsiveLayoutService } from '../../shared-services/responsive-layout.service';

@Component({
  selector: 'app-side-navbar',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatTooltipModule,
    MatMenuModule,
    MatButtonModule,
    RouterModule,
  ],
  templateUrl: './side-navbar.component.html',
  styleUrl: './side-navbar.component.scss',
})
export class SideNavbarComponent implements OnInit {
  @ViewChildren(MatMenuTrigger) menuTriggers!: QueryList<MatMenuTrigger>;

  isExpanded = true;
  showSubmenu: boolean = false;
  isShowing = false;
  showSubSubMenu: boolean = false;
  isCollapsed = true;
  username!: string;
  logo!: string;
  companyText = environment.COMPANY_LOGO_TEXT;
  secondaryColor!: string;
  secondaryColor2!: string;
  secondaryLogo!: string;
  toolbarBackgroundImage!: string;
  sidenavBackgroundImage!: string;
  useAltSidenav: boolean = false;

  ngOnInit_initLogosAndColors(): void {
    // If USE_ALT_SIDENAV is true, use alt logos and red color; else use default logos and default color
    const env = environment as any;
    const useAlt = env.USE_ALT_SIDENAV === true || env.USE_ALT_SIDENAV === 'true';
    this.useAltSidenav = useAlt;

    console.log('USE_ALT_SIDENAV:', env.USE_ALT_SIDENAV, 'useAlt:', useAlt);

    if (useAlt) {
      this.logo = env.ALT_COMPANY_LOGO_SRC;
      this.secondaryLogo = env.ALT_SECONDARY_LOGO_SRC;
      // use requested red gradient
      this.toolbarBackgroundImage = 'linear-gradient(to right, rgb(216, 45, 45), #8b0000)';
      this.sidenavBackgroundImage = this.toolbarBackgroundImage;
      this.secondaryColor = '#ff0000'; // keep a color fallback
      this.secondaryColor2 = '#ff0000';
    } else {
      this.logo = environment.COMPANY_LOGO_SRC;
      this.secondaryLogo = environment.SECONDARY_LOGO_SRC;
      this.secondaryColor = environment.SECONDARY_COLOR ;
      this.secondaryColor2 = env.SECONDARY_COLOR_2 || this.secondaryColor;
      this.toolbarBackgroundImage = 'linear-gradient(to right, ' + this.secondaryColor + ', ' + this.secondaryColor + ')';
      this.sidenavBackgroundImage = 'linear-gradient(to right, ' + this.secondaryColor2 + ', ' + this.secondaryColor2 + ')';
    }
  }

  menuItems: any[] = [];
  topMenuItems: any[] = [
    {
      name: 'Insights',
      children: [
        { name: 'Market Insights', path: '/market-insights', icon: 'insights' },
        { name: 'Salesforce Insights', path: '/salesforce-insights', icon: 'insights' },
        { name: 'Data Analytics', path: '/omni', icon: 'analytics' }
      ]
    },
    {
      name: 'Planning',
      children: [
        { name: 'Product Configurator', path: '/detailed_view', icon: 'settings' },
        { name: 'Scenario Simulation', path: '/detailed_view', icon: 'model_training' }
      ]
    },
    {
      name: 'Execution',
      children: [
        { name: 'Raise SSA', path: '/pat', icon: 'add_task' },
        { name: 'Raise Quote', path: '/pat', icon: 'request_quote' }
      ]
    }
  ];
  expandedMenus: Set<string> = new Set();
  isChatRoute: boolean = false;
  isLandingPageRoute: boolean = false;
  private closeTimer: any;

  constructor(
    private http: HttpClient,
    private keycloakService: KeycloakService,
    private router: Router,
    private responsiveLayoutService: ResponsiveLayoutService
  ) {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.isChatRoute = event.urlAfterRedirects.includes('/chat');
        this.isLandingPageRoute = event.urlAfterRedirects === '/landing' ||
          event.urlAfterRedirects === '/landing-page-three' ||
          event.urlAfterRedirects === '/';
      });
  }


  async ngOnInit(): Promise<void> {
    this.ngOnInit_initLogosAndColors();
    const isLoggedIn = await this.keycloakService.isLoggedIn();
    if (isLoggedIn) {
      const userDetails = await this.keycloakService.loadUserProfile();
      this.username =
        `${userDetails?.firstName} ${userDetails?.lastName}`.trim() || 'user';
    }
    this.loadSidenavConfig();
  }

  openMenu(index: number) {
    if (this.closeTimer) clearTimeout(this.closeTimer);
    this.menuTriggers.toArray().forEach((trigger, i) => {
      if (i !== index) trigger.closeMenu();
    });
    this.menuTriggers.toArray()[index].openMenu();
  }

  closeMenu(index: number) {
    this.closeTimer = setTimeout(() => {
      this.menuTriggers.toArray()[index].closeMenu();
    }, 200);
  }
  async logout(): Promise<void> {
    await this.keycloakService.logout(window.location.origin);
    localStorage.clear();
  }

  loadSidenavConfig() {
    this.http
      .get<any[]>('assets/side-navbar-config/sidenav.config.json')
      .subscribe((data) => {
        this.menuItems = data;
      });
  }

  toggleSidebar() {
    this.isCollapsed = !this.isCollapsed;
    // Trigger reflow after sidebar CSS transition completes (300ms)
    setTimeout(() => this.responsiveLayoutService.triggerReflow(), 350);
  }

  mouseenter() {
    if (!this.isExpanded) {
      this.isShowing = true;
    }
  }
  mouseleave() {
    if (!this.isExpanded) {
      this.isShowing = false;
    }
  }
  goToHelp() {
    const helpUrl = environment.HELP_URL || 'https://default.help.com';
    window.open(helpUrl, '_blank');
  }

  goToFeedback() {
    const feedbackUrl = environment.FEEDBACK_URL;
    if (feedbackUrl) window.open(feedbackUrl, '_blank');
  }

  showNotifications() {
    alert('Notifications clicked!');
  }

  toggleSubmenu(menuName: string, event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    if (this.expandedMenus.has(menuName)) {
      this.expandedMenus.delete(menuName);
    } else {
      this.expandedMenus.add(menuName);
    }
  }

  isMenuExpanded(menuName: string): boolean {
    return this.expandedMenus.has(menuName);
  }

  isActive(item: any): boolean {
    try {
      if (!item || !item.path) return false;
      return this.router.url.includes(item.path);
    } catch (e) {
      return false;
    }
  }

  canShowMacroShortcut(): boolean {
    return true;
  }

  toggleMacroPanel(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isMacroPanelOpen = !this.isMacroPanelOpen;
  }

  selectMacro(macro: string): void {
    // Minimal selection handler — close panel and store selection
    this.isMacroPanelOpen = false;
    try {
      localStorage.setItem('selectedMacro', macro);
    } catch (e) {
      // ignore
    }
    console.log('Macro selected:', macro);
  }

  hasChildren(item: any): boolean {
    return item.children && item.children.length > 0;
  }
}