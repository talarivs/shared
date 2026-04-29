import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ThemeService } from './theme.service';
import { Theme } from './theme.types';

// ============ Test Fixture ============

function makeTheme(overrides: Partial<Theme> = {}): Theme {
  return {
    name: 'test',
    layout: {
      sidebar: {
        bg: '#111', text: '#fff', hoverBg: 'rgba(0,0,0,0.1)',
        activeBg: 'rgba(0,0,0,0.2)', borderColor: 'transparent',
      },
      toolbar: { bg: '#222', text: '#fff', shadow: 'none' },
      content: { bg: '#f5f5f5', text: '#222', headingText: '#000' },
    },
    card: {
      bg: '#fff', headerBg: 'transparent', headerText: '#222',
      bodyBg: '#fff', borderColor: 'transparent', shadow: 'none', hoverShadow: 'none',
    },
    chart: {
      palette: ['#5470C6', '#91CC75', '#FAC858'],
      bg: 'transparent', textColor: '#333', axisLineColor: '#ccc',
      axisLabelColor: '#666', splitLineColor: '#eee', legendTextColor: '#333',
      emphasisShadowColor: 'rgba(0,0,0,0.5)', dataLabelInside: '#fff', dataLabelOutside: '#333',
    },
    tooltip: { bg: '#fff', borderColor: '#ccc', textColor: '#333', fontSize: 13 },
    table: {
      headerBg: '#000', headerText: '#fff', rowBg: '#fff', altRowBg: '#f5f5f5',
      hoverBg: '#f0f0f0', borderColor: '#e0e0e0', commonBg: '#DCEAF7',
      nonCommonBg: '#f2f2f2', frozenBg: '#fff', frozenBorderColor: '#d0d0d0',
    },
    filter: { bg: '#fff', borderColor: '#ccc', text: '#333', iconColor: '#888' },
    statCard: {
      bg: '#fdfdfb', titleColor: '#333', valueColor: '#000',
      borderColor: '#626060', shadow: 'none',
    },
    legend: {
      textColor: '#333', borderColor: '#ccc', hoverBg: '#e0e0e0',
      activeBg: 'rgba(0,0,0,0.1)', arrowColor: '#333',
    },
    dialog: {
      bg: '#fff', headerBg: '#f5f7fa', headerText: '#222', bodyText: '#444',
      borderColor: '#e0e0e0', confirmBtnBg: '#060606', confirmBtnText: '#fff',
      cancelBtnBg: 'transparent', cancelBtnText: '#080808',
    },
    form: {
      bg: '#fff', labelColor: '#1f2937', inputBg: '#fff', inputBorder: '#d1d5db',
      inputText: '#333', focusBorder: '#3a7ced', errorColor: '#dc2626', placeholderColor: '#9ca3af',
    },
    button: {
      primaryBg: '#b4061b', primaryText: '#fff', primaryHoverBg: '#9a0517',
      secondaryBg: 'transparent', secondaryText: '#333', disabledBg: '#e0e0e0',
    },
    scrollbar: { trackBg: '#f5f5f5', thumbBg: '#d0d0d0', borderColor: '#e0e0e0' },
    ...overrides,
  };
}

// ============ Tests ============

describe('ThemeService', () => {
  let service: ThemeService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ThemeService],
    });
    service = TestBed.inject(ThemeService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    // Clean CSS variables from document
    const root = document.documentElement;
    root.removeAttribute('style');
  });

  // ── initFromLoaded ──────────────────────────────────────────────

  describe('initFromLoaded()', () => {
    it('should set central theme and apply CSS variables', () => {
      const theme = makeTheme();
      service.initFromLoaded('test', theme);

      expect(service.currentThemeName).toBe('test');
      expect(document.documentElement.style.getPropertyValue('--dvm-card-bg')).toBe('#fff');
      expect(document.documentElement.style.getPropertyValue('--dvm-table-header-bg')).toBe('#000');
    });

    it('should emit on theme$ subject', (done) => {
      const theme = makeTheme();
      service.theme$.subscribe((t) => {
        if (t) {
          expect(t.name).toBe('test');
          done();
        }
      });
      service.initFromLoaded('test', theme);
    });
  });

  // ── resolve() — Override Chain ──────────────────────────────────

  describe('resolve()', () => {
    beforeEach(() => {
      service.initFromLoaded('test', makeTheme());
    });

    it('should return central theme when no overrides', () => {
      const resolved = service.resolve();
      expect(resolved.card.bg).toBe('#fff');
      expect(resolved.chart.palette).toEqual(['#5470C6', '#91CC75', '#FAC858']);
    });

    it('should apply dashboard-level overrides', () => {
      service.setDashboardOverrides({
        card: { headerBg: '#1e3a5f', headerText: '#fff' },
      });
      const resolved = service.resolve();
      expect(resolved.card.headerBg).toBe('#1e3a5f');
      expect(resolved.card.headerText).toBe('#fff');
      // Unchanged keys inherit from central
      expect(resolved.card.bg).toBe('#fff');
      expect(resolved.card.borderColor).toBe('transparent');
    });

    it('should apply widget-level overrides on top of dashboard', () => {
      service.setDashboardOverrides({
        card: { headerBg: '#1e3a5f' },
      });
      const resolved = service.resolve({
        card: { headerBg: '#ff0000' }, // widget overrides dashboard
      });
      expect(resolved.card.headerBg).toBe('#ff0000'); // widget wins
    });

    it('should enforce priority: widget > dashboard > central', () => {
      service.setDashboardOverrides({
        card: { bg: '#111111' }, // dashboard changes bg
      });
      const resolved = service.resolve({
        card: { headerBg: '#222222' }, // widget changes headerBg
      });
      expect(resolved.card.bg).toBe('#111111');       // from dashboard
      expect(resolved.card.headerBg).toBe('#222222'); // from widget
      expect(resolved.card.headerText).toBe('#222');  // from central
    });

    it('should replace arrays entirely (palette is not merged)', () => {
      const resolved = service.resolve({
        chart: { palette: ['#ff0000', '#00ff00'] },
      });
      expect(resolved.chart.palette).toEqual(['#ff0000', '#00ff00']);
      expect(resolved.chart.palette.length).toBe(2);
    });

    it('should not mutate the central theme', () => {
      const central = (service as any).centralTheme;
      service.resolve({ card: { headerBg: '#ff0000' } });
      expect(central.card.headerBg).toBe('transparent');
    });

    it('should return empty theme if not initialized', () => {
      const freshService = new ThemeService(null as any);
      const result = freshService.resolve();
      expect(result).toEqual({} as Theme);
    });
  });

  // ── Dashboard Overrides Lifecycle ───────────────────────────────

  describe('setDashboardOverrides() / clearDashboardOverrides()', () => {
    beforeEach(() => {
      service.initFromLoaded('test', makeTheme());
    });

    it('should apply dashboard overrides to CSS vars immediately', () => {
      service.setDashboardOverrides({
        card: { bg: '#000000' },
      });
      expect(document.documentElement.style.getPropertyValue('--dvm-card-bg')).toBe('#000000');
    });

    it('should reset CSS vars when overrides are cleared', () => {
      service.setDashboardOverrides({ card: { bg: '#000000' } });
      expect(document.documentElement.style.getPropertyValue('--dvm-card-bg')).toBe('#000000');

      service.clearDashboardOverrides();
      expect(document.documentElement.style.getPropertyValue('--dvm-card-bg')).toBe('#fff');
    });
  });

  // ── loadTheme() ─────────────────────────────────────────────────

  describe('loadTheme()', () => {
    it('should fetch theme JSON from assets', () => {
      const theme = makeTheme({ name: 'dark' });
      let loadedTheme: Theme | null = null;

      service.loadTheme('dark').subscribe((t) => (loadedTheme = t));
      const req = httpMock.expectOne('assets/theme-config/dark-theme.json');
      expect(req.request.method).toBe('GET');
      req.flush(theme);

      expect(loadedTheme).toEqual(theme);
    });

    it('should cache loaded themes (no second HTTP call)', () => {
      const theme = makeTheme({ name: 'cached' });

      service.loadTheme('cached').subscribe();
      httpMock.expectOne('assets/theme-config/cached-theme.json').flush(theme);

      // Second call — should NOT issue another HTTP request
      let secondResult: Theme | null = null;
      service.loadTheme('cached').subscribe((t) => (secondResult = t));
      httpMock.expectNone('assets/theme-config/cached-theme.json');
      expect(secondResult).toEqual(theme);
    });

    it('should fall back to default on HTTP error for non-default theme', () => {
      const defaultTheme = makeTheme({ name: 'default' });

      // Pre-cache the default theme so fallback doesn't issue a second HTTP call
      service.initFromLoaded('default', defaultTheme);

      let result: Theme | null = null;
      service.loadTheme('nonexistent').subscribe((t) => (result = t));
      httpMock.expectOne('assets/theme-config/nonexistent-theme.json')
        .flush('Not Found', { status: 404, statusText: 'Not Found' });

      expect(result).toEqual(defaultTheme);
    });
  });

  // ── Convenience Resolvers ───────────────────────────────────────

  describe('Convenience resolvers', () => {
    beforeEach(() => {
      service.initFromLoaded('test', makeTheme());
    });

    it('resolveChartTheme() should return only chart tokens', () => {
      const chart = service.resolveChartTheme();
      expect(chart.palette).toEqual(['#5470C6', '#91CC75', '#FAC858']);
      expect(chart.textColor).toBe('#333');
    });

    it('resolveTooltipTheme() should return only tooltip tokens', () => {
      const tooltip = service.resolveTooltipTheme();
      expect(tooltip.bg).toBe('#fff');
      expect(tooltip.fontSize).toBe(13);
    });

    it('resolveTableTheme() should return only table tokens', () => {
      const table = service.resolveTableTheme();
      expect(table.headerBg).toBe('#000');
      expect(table.commonBg).toBe('#DCEAF7');
    });
  });
});
