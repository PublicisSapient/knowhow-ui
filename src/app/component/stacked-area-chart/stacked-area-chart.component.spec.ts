import {
  ComponentFixture,
  TestBed,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import { StackedAreaChartComponent } from './stacked-area-chart.component';
import { SimpleChange, ElementRef } from '@angular/core';
import * as d3 from 'd3';

describe('StackedAreaChartComponent', () => {
  let component: StackedAreaChartComponent;
  let fixture: ComponentFixture<StackedAreaChartComponent>;

  const mockData = [
    {
      date: '2024-01-01',
      value: {
        Issues: 10,
        Bugs: 5,
      },
    },
    {
      date: '2024-01-02',
      value: {
        Issues: 15,
        Bugs: 8,
      },
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [StackedAreaChartComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StackedAreaChartComponent);
    component = fixture.componentInstance;
    component.data = mockData;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should keep Time and Count as the default axis captions', () => {
    expect(component.xCaption).toBe('Time');
    expect(component.yCaption).toBe('Count');
  });

  it('should draw the axis captions passed in by the KPI', fakeAsync(() => {
    component.ngAfterViewInit();
    tick();
    component.xCaption = 'Weeks';
    component.yCaption = 'Cost';

    component.draw();

    const labels = d3
      .select(component.elem)
      .selectAll('svg text')
      .nodes()
      .map((node: any) => node.textContent);
    expect(labels).toContain('Weeks');
    expect(labels).toContain('Cost');
  }));

  it('should draw one column per period and series, numbered 1..N on the x axis, in columns mode', fakeAsync(() => {
    component.ngAfterViewInit();
    tick();
    component.columns = true;
    component.indexAxis = true;
    component.xCaption = 'Weeks';
    component.thresholdValue = 12;
    component.data = [
      {
        date: '2026-12-07T00:00:00Z',
        sSprintName: 'w1',
        value: { A: 2, B: 0 },
      },
      {
        date: '2026-12-14T00:00:00Z',
        sSprintName: 'w2',
        value: { A: 3, B: 4 },
      },
    ];

    component.draw();

    const svg = d3.select(component.elem).select('svg');
    // 2 periods x 2 series, no areas
    expect(svg.selectAll('g.col-layer rect').size()).toBe(4);
    expect(svg.selectAll('path[class*="myArea"]').size()).toBe(0);
    const ticks = svg
      .selectAll('.tick text')
      .nodes()
      .map((n: any) => n.textContent);
    expect(ticks).toContain('1');
    expect(ticks).toContain('2');
    // the target line sits inside the plot
    expect(svg.selectAll('line.thresholdline').size()).toBe(1);
    // and the X-Axis legend lists the period names
    expect(
      d3.select(component.elem).select('.period-legend-container').size(),
    ).toBe(1);
  }));

  it('should keep drawing areas, with no columns, when columns mode is off', fakeAsync(() => {
    component.ngAfterViewInit();
    tick();
    component.draw();

    const svg = d3.select(component.elem).select('svg');
    expect(svg.selectAll('g.col-layer rect').size()).toBe(0);
    expect(svg.selectAll('path').size()).toBeGreaterThan(0);
  }));
  it('should show value and percentage share in the tooltip, with the name escaped', () => {
    const row = { date: '2026-12-14', 'gpt-5.4-mini': 30, 'gpt-5': 10 };

    const html = component.getTooltipHtml(row, 'gpt-5.4-mini', [
      'gpt-5.4-mini',
      'gpt-5',
    ]);

    expect(html).toContain('gpt-5.4-mini');
    expect(html).toContain('30 (75.00%)');
    expect(component.getTooltipHtml(row, '<b>x</b>', [])).not.toContain('<b>');
  });

  it('should show the period name in the tooltip when the data carries one, else the date', () => {
    const base = { date: '2026-11-23T00:00:00Z', A: 1 };

    expect(
      component.getTooltipHtml(
        { ...base, sSprintName: 'Nov 23 - Dec 20' },
        'A',
        ['A'],
      ),
    ).toContain('Nov 23 - Dec 20');
    expect(component.getTooltipHtml(base, 'A', ['A'])).toContain(
      '2026-11-23T00:00:00Z',
    );
  });

  it('should highlight a series whose name has spaces and dots without error', fakeAsync(() => {
    component.ngAfterViewInit();
    tick();
    component.data = [
      {
        date: '2026-12-14',
        value: { 'KnowHOW Demo - Notes': 5, 'gpt-5.4': 3 },
      },
      {
        date: '2026-12-21',
        value: { 'KnowHOW Demo - Notes': 7, 'gpt-5.4': 2 },
      },
    ];

    component.draw();

    const areas = d3.select(component.elem).selectAll('path[class*="series-"]');
    expect(areas.size()).toBe(2);
    expect(() =>
      d3
        .select(component.elem)
        .selectAll('#legend-container .legend_item')
        .dispatch('mouseover'),
    ).not.toThrow();
  }));

  it('should initialize instanceId uniquely', () => {
    const anotherFixture = TestBed.createComponent(StackedAreaChartComponent);
    const anotherComponent = anotherFixture.componentInstance;
    expect(component['instanceId']).not.toEqual(anotherComponent['instanceId']);
  });

  describe('ngAfterViewInit', () => {
    it('should initialize elem and call draw after timeout', fakeAsync(() => {
      spyOn(component, 'draw');
      component.ngAfterViewInit();
      expect(component.elem).toBe(component.chartContainer.nativeElement);
      tick();
      expect(component.draw).toHaveBeenCalled();
    }));
  });

  describe('ngOnChanges', () => {
    it('should call draw after timeout on data change', fakeAsync(() => {
      spyOn(component, 'draw');
      const changes = {
        data: new SimpleChange(null, mockData, false),
      };
      // Mock chartContainer existence
      component.elem = component.chartContainer.nativeElement;

      component.ngOnChanges(changes);
      tick();
      expect(component.draw).toHaveBeenCalled();
    }));

    it('should call draw after timeout on activeTab change', fakeAsync(() => {
      spyOn(component, 'draw');
      const changes = {
        activeTab: new SimpleChange(0, 1, false),
      };

      component.ngOnChanges(changes);
      tick();
      expect(component.draw).toHaveBeenCalled();
    }));
  });

  describe('draw', () => {
    beforeEach(() => {
      // Mock offsetWidth to ensure width > 0
      Object.defineProperty(
        component.chartContainer.nativeElement,
        'offsetWidth',
        {
          value: 500,
          configurable: true,
        },
      );
      component.elem = component.chartContainer.nativeElement;
    });

    it('should render SVG and paths', () => {
      component.draw();
      const svg = d3.select(component.elem).select('svg');
      expect(svg.empty()).toBeFalse();
      expect(svg.attr('width')).toBe('500'); // (500-70) + 70 = 500

      const paths = svg.selectAll('path');
      expect(paths.size()).toBeGreaterThan(0);
    });

    it('should calculate yMax dynamically based on data values and round up to next suitable interval', () => {
      component.data = [
        {
          date: '2024-01-01',
          value: {
            Issues: 70,
            Bugs: 50,
          },
        },
        {
          date: '2024-01-02',
          value: {
            Issues: 70,
            Bugs: 50,
          },
        },
      ];
      component.draw();
      const paths = d3.select(component.elem).selectAll('path');
      let foundExpectedCoordinate = false;
      paths.each(function (this: any) {
        const dAttr = d3.select(this).attr('d');
        if (dAttr && dAttr.includes('45.6')) {
          foundExpectedCoordinate = true;
        }
      });
      expect(foundExpectedCoordinate).toBeTrue();
    });

    it('should use unique clipPath ID', () => {
      component.draw();
      const clipPath = d3.select(component.elem).select('clipPath');
      const expectedId = `clip-${component['instanceId']}`;
      expect(clipPath.attr('id')).toBe(expectedId);

      const areaChartGroup = d3.select(component.elem).select('g[clip-path]');
      expect(areaChartGroup.attr('clip-path')).toBe(`url(#${expectedId})`);
    });

    it('should render legend items', () => {
      component.draw();
      const legendItems = d3.select(component.elem).selectAll('.legend_item');
      expect(legendItems.size()).toBe(2); // Issues and Bugs
    });

    it('should handle empty data gracefully', () => {
      component.data = [];
      component.draw();
      const svg = d3.select(component.elem).select('svg');
      expect(svg.empty()).toBeTrue();
    });
  });

  describe('ngOnDestroy', () => {
    it('should cleanup SVG and unobserve', () => {
      // Create a fresh mock for the ResizeObserver
      const mockResizeObserver = jasmine.createSpyObj('ResizeObserver', [
        'observe',
        'unobserve',
        'disconnect',
      ]);
      component['elemObserver'] = mockResizeObserver;
      component.elem = component.chartContainer.nativeElement;

      // Add a dummy SVG
      d3.select(component.elem).append('svg');

      component.ngOnDestroy();

      expect(d3.select(component.elem).select('svg').empty()).toBeTrue();
      expect(mockResizeObserver.unobserve).toHaveBeenCalledWith(component.elem);
      expect(component.data).toEqual([]);
    });
  });
});
