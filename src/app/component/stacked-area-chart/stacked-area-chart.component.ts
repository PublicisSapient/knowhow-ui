import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import * as d3 from 'd3';

let instanceCounter = 0;

@Component({
  selector: 'app-stacked-area-chart',
  templateUrl: './stacked-area-chart.component.html',
})
export class StackedAreaChartComponent
  implements OnInit, OnChanges, AfterViewInit, OnDestroy
{
  @ViewChild('chartContainer', { static: false }) chartContainer!: ElementRef;
  @Input() data: any; // json data
  elem;
  @Input() kpiId = '';
  @Input() activeTab?: number = 0;
  @Input() xCaption = 'Time';
  @Input() yCaption = 'Count';
  @Input() indexAxis = false;
  /** draw the periods as stacked columns instead of a stacked area */
  @Input() columns = false;
  @Input() thresholdValue: any;
  periodLegendOpen = false;
  private instanceId = `stacked-area-${instanceCounter++}`;

  elemObserver = new ResizeObserver(() => {
    this.draw();
  });
  constructor() {}

  ngOnInit(): void {}
  ngAfterViewInit(): void {
    this.elem = this.chartContainer.nativeElement;
    this.elemObserver.observe(this.elem);
    setTimeout(() => {
      this.draw();
    }, 0);
  }
  ngOnChanges(changes: SimpleChanges) {
    // only run when property "data" changed
    if (Object.keys(changes)?.length > 0) {
      if (
        (changes['data'] || changes['thresholdValue']) &&
        this.chartContainer
      ) {
        this.elem = this.chartContainer.nativeElement;
        setTimeout(() => {
          this.draw();
        }, 0);
      }
    }
    if (changes['activeTab']) {
      setTimeout(() => {
        this.draw();
      }, 0);
    }
  }

  draw() {
    if (!this.elem || !this.data || this.data.length === 0) {
      return;
    }
    /** Preventing Drop event for Bubbling */
    d3.select(this.elem).on('mousedown', (event) => {
      event.stopPropagation();
    });
    d3.select(this.elem).select('svg').remove();
    d3.select(this.elem).select('.period-legend-container').remove();
    d3.select(this.elem).select('.series-legend-container').remove();
    const kpiId = this.kpiId;
    let keys = [];
    if (this.data[0]) {
      keys = Object.keys(this.data[0]?.value);
    }
    let maxVal = 0;
    /** calculating maxVal (the maximum stacked value) and extracting keys */
    this.data.forEach((x) => {
      for (const item in x.value) {
        if (keys.indexOf(item) == -1) {
          keys.push(item);
        }
      }
      let sum = 0;
      if (x.value) {
        for (const item in x.value) {
          sum += x.value[item] || 0;
        }
      }
      if (sum > maxVal) {
        maxVal = sum;
      }
    });

    let yMax = 0;
    if (maxVal === 0) {
      yMax = 10;
    } else {
      const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
      const normalized = maxVal / magnitude;
      let niceNormalized = 10;
      if (normalized <= 1.2) {
        niceNormalized = 1.5;
      } else if (normalized <= 1.5) {
        niceNormalized = 2.0;
      } else if (normalized <= 2.0) {
        niceNormalized = 2.5;
      } else if (normalized <= 2.5) {
        niceNormalized = 3.0;
      } else if (normalized <= 3.0) {
        niceNormalized = 4.0;
      } else if (normalized <= 4.0) {
        niceNormalized = 5.0;
      } else if (normalized <= 5.0) {
        niceNormalized = 6.0;
      } else if (normalized <= 6.0) {
        niceNormalized = 8.0;
      } else if (normalized <= 8.0) {
        niceNormalized = 10.0;
      }
      yMax = niceNormalized * magnitude;
    }
    // keep the target line inside the plot
    const threshold = Number(this.thresholdValue);
    if (threshold > yMax) {
      yMax = threshold * 1.1;
    }

    /**adding missing issues with value of 0 */
    const data = this.data.map((item) => {
      const dataItems = item?.value ? Object.keys(item?.value) : []; //['story', 'issues', 'change requests']
      const obj = { ...item, ...item.value };
      if (keys?.length > dataItems?.length) {
        let missingItems: any = [];
        missingItems = keys.filter((x) => !dataItems.includes(x));
        missingItems.forEach((k) => {
          obj[k] = 0;
        });
      }
      delete obj['value'];
      return obj;
    });

    // set the dimensions and margins of the graph
    const margin = this.indexAxis
      ? { top: 10, right: 20, bottom: 55, left: 62 }
      : { top: 20, right: 20, bottom: 150, left: 50 };
    const width = this.elem?.offsetWidth ? this.elem.offsetWidth - 70 : 0;
    const height = 228;

    // append the svg object to the body of the page
    const svg = d3
      .select(this.elem)
      .append('svg')
      .attr('width', width + margin.left + margin.right)
      .attr('height', height + margin.top + margin.bottom)
      .append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    //////////
    // GENERAL //
    //////////

    // color palette
    const color = d3
      .scaleOrdinal()
      .domain(keys)
      .range([
        '#FFA193',
        '#00B1B0',
        '#FEC84D',
        '#E42256',
        '#7FBD7F',
        '#B79CED',
        '#5CA7CF',
        '#994636',
        '#E3D985',
        '#0072bb',
        '#DC0073',
        '#944075',
        '#80A9A2',
        '#E07373',
        '#6C4F84',
        '#BC2C1A',
        '#50723C',
        '#F17552',
        '#445E93',
        '#885053',
      ]);

    //stack the data?
    const stackedData = d3.stack().keys(keys)(data);

    //////////
    // AXIS //
    //////////
    // Add X axis
    const x = d3
      .scaleTime()
      .domain(
        d3.extent(data, function (d) {
          return new Date(d.date);
        }),
      )
      .range([0, width]);
    // indexAxis: label the periods 1..N like the line charts (full names are in the X-Axis Legend);
    // otherwise keep the original time ticks used by the other stacked-area KPIs.
    const periodDates = data.map((d) => new Date(d.date));
    // columns: one band per period, numbered 1..N like the line cards
    const xBand = d3
      .scaleBand<string>()
      .domain(data.map((d) => d.date))
      .range([0, width])
      .paddingInner(0.25)
      .paddingOuter(0.15);
    const buildAxis = () => {
      if (this.columns) {
        const step = Math.max(1, Math.ceil((data.length * 28) / (width || 1)));
        return d3
          .axisBottom(xBand)
          .tickValues(xBand.domain().filter((_, i) => i % step === 0))
          .tickFormat((d: string) => String(xBand.domain().indexOf(d) + 1))
          .tickSizeOuter(0);
      }
      if (!this.indexAxis) {
        return d3.axisBottom(x).ticks(5);
      }
      const [from, to] = x.domain();
      const inView = periodDates.filter((d) => d >= from && d <= to);
      const step = Math.max(1, Math.ceil((inView.length * 28) / (width || 1)));
      return d3
        .axisBottom(x)
        .tickValues(inView.filter((_, i) => i % step === 0))
        .tickFormat((d: Date) =>
          String(periodDates.findIndex((p) => +p === +d) + 1),
        );
    };
    const xAxis = svg
      .append('g')
      .attr('transform', `translate(0, ${height})`)
      .call(buildAxis());

    // Add X axis label:
    svg
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('x', width / 2)
      .attr('y', height + 40)
      .text(this.xCaption || 'Time');

    // Add Y axis label:
    svg
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('transform', `rotate(-90)`)
      .attr('x', -height / 2)
      .attr('y', this.indexAxis ? -48 : -30) // Adjust this value to move label further left/right
      .text(this.yCaption || 'Count');

    // Add Y axis
    const y = d3.scaleLinear().domain([0, yMax]).range([height, 0]);
    svg.append('g').call(d3.axisLeft(y).ticks(5));

    //////////
    // BRUSHING AND CHART //
    //////////

    // Add a clipPath: everything out of this area won't be drawn.
    const clipId = `clip-${this.instanceId}`;
    const clip = svg
      .append('defs')
      .append('svg:clipPath')
      .attr('id', clipId)
      .append('svg:rect')
      .attr('width', width)
      .attr('height', height)
      .attr('x', 0)
      .attr('y', 0);

    // Add brushing
    const brush = d3
      .brushX() // Add the brush feature using the d3.brush function
      .extent([
        [0, 0],
        [width, height],
      ]) // initialise the brush area: start at 0,0 and finishes at width,height: it means I select the whole graph area
      .on('end', updateChart); // Each time the brush selection changes, trigger the 'updateChart' function

    // Create the scatter variable: where both the circles and the brush take place
    const areaChart = svg.append('g').attr('clip-path', `url(#${clipId})`);

    // Area generator
    const area = d3
      .area()
      .x(function (d) {
        return x(new Date(d.data.date));
      })
      .y0(function (d) {
        return y(d[0]);
      })
      .y1(function (d) {
        return y(d[1]);
      });

    // Show the areas, or the stacked columns
    let hitArea;
    if (this.columns) {
      areaChart
        .selectAll('g.col-layer')
        .data(stackedData)
        .join('g')
        .attr('class', function (d) {
          return `col-layer myArea-${kpiId} series-${keys.indexOf(d.key)}`;
        })
        .style('fill', function (d) {
          return color(d.key);
        })
        .selectAll('rect')
        .data((d) => d)
        .join('rect')
        .attr('x', (d) => xBand(d.data.date))
        .attr('y', (d) => y(d[1]))
        .attr('height', (d) => Math.max(0, y(d[0]) - y(d[1])))
        .attr('width', xBand.bandwidth());
      // columns have no zoom: an invisible layer catches the mouse for the tooltip
      hitArea = areaChart
        .append('rect')
        .attr('class', 'brush')
        .attr('width', width)
        .attr('height', height)
        .style('fill', 'none')
        .style('pointer-events', 'all');
    } else {
      areaChart
        .selectAll('mylayers')
        .data(stackedData)
        .join('path')
        .attr('class', function (d) {
          return `${'myArea-' + kpiId}` + ' series-' + keys.indexOf(d.key);
        })
        .style('fill', function (d) {
          return color(d.key);
        })
        .attr('d', area);

      // Add the brushing
      hitArea = areaChart.append('g').attr('class', 'brush').call(brush);
    }

    // Hover tooltip: series, value and its share of the stack at that date
    d3.selectAll(`.${this.instanceId}-tooltip`).remove();
    const tooltip = d3
      .select('body')
      .append('div')
      .attr('class', `chart-tooltip ${this.instanceId}-tooltip`)
      .style('position', 'absolute')
      .style('pointer-events', 'none')
      .style('opacity', 0)
      .style('background', '#000')
      .style('color', '#fff')
      .style('padding', '8px 12px')
      .style('border-radius', '4px')
      .style('font-size', '13px')
      .style('z-index', '1000');
    hitArea
      .on('mousemove.tip', (event) => {
        const [mx, my] = d3.pointer(event);
        const i = this.columns
          ? Math.min(
              data.length - 1,
              Math.max(0, Math.floor(mx / (xBand.step() || 1))),
            )
          : d3
              .bisector((r: any) => new Date(r.date))
              .center(data, x.invert(mx));
        const yValue = y.invert(my);
        const layer = stackedData.find(
          (s) => s[i] && yValue >= s[i][0] && yValue <= s[i][1],
        );
        if (!layer) {
          tooltip.style('opacity', 0);
          return;
        }
        tooltip
          .html(this.getTooltipHtml(data[i], layer.key, keys))
          .style('left', event.pageX + 12 + 'px')
          .style('top', event.pageY - 12 + 'px')
          .style('opacity', 1);
      })
      .on('mouseleave.tip', () => tooltip.style('opacity', 0));

    // target line, drawn like the line cards' threshold (dashed, value at the right end)
    if (threshold > 0) {
      svg
        .append('line')
        .attr('x1', 0)
        .attr('x2', width)
        .attr('y1', y(threshold))
        .attr('y2', y(threshold))
        .style('stroke', '#333333')
        .style('stroke-dasharray', '4,4')
        .style('pointer-events', 'none')
        .attr('class', 'thresholdline');
      svg
        .append('text')
        .attr('x', width - 4)
        .attr('y', y(threshold) - 4)
        .attr('text-anchor', 'end')
        .style('font-size', '12px')
        .style('font-weight', '600')
        .style('pointer-events', 'none')
        .text(threshold)
        .attr('class', 'thresholdlinetext');
    }

    let idleTimeout;
    function idled() {
      idleTimeout = null;
    }

    // A function that update the chart for given boundaries
    function updateChart(event, d) {
      const extent = event.selection;

      // If no selection, back to initial coordinate. Otherwise, update X axis domain
      if (!extent) {
        if (!idleTimeout) {
          return (idleTimeout = setTimeout(idled, 350));
        } // This allows to wait a little bit
        x.domain(
          d3.extent(data, function (d) {
            return new Date(d.date);
          }),
        );
      } else {
        x.domain([x.invert(extent[0]), x.invert(extent[1])]);
        areaChart.select('.brush').call(brush.move, null); // This remove the grey brush area as soon as the selection has been done
      }

      // Update axis and area position
      xAxis.transition().duration(1000).call(buildAxis());
      areaChart.selectAll('path').transition().duration(1000).attr('d', area);
    }

    //////////
    // HIGHLIGHT GROUP //
    //////////

    // What to do when one group is hovered
    const highlight = function (event, d) {
      // reduce opacity of all groups
      d3.selectAll('.myArea-' + kpiId).style('opacity', 0.1);
      // expect the one that is hovered
      d3.select('.myArea-' + kpiId + '.series-' + keys.indexOf(d)).style(
        'opacity',
        1,
      );
    };

    // And when it is not hovered anymore
    const noHighlight = function (event, d) {
      d3.selectAll('.myArea-' + kpiId).style('opacity', 1);
    };

    //////////
    // LEGEND //
    //////////

    // Add one dot in the legend for each name.
    // indexAxis mode: plain HTML below the chart so it takes only the height it needs
    const foreignObject = this.indexAxis
      ? d3
          .select(this.elem)
          .append('div')
          .attr('class', 'series-legend-container p-d-flex p-flex-wrap')
          .style('margin', '0 0 14px 0')
          .style('justify-content', 'flex-start')
      : svg
          .append('foreignObject')
          .attr('width', width)
          .attr('height', 90)
          .style('overflow-y', 'auto')
          .attr('transform', `translate(0,${height + 60})`)
          .append('xhtml:div')
          .attr('id', 'legend-container')
          .attr('class', 'p-d-flex p-flex-wrap h-100');

    keys.forEach((x) => {
      foreignObject
        .append('div')
        .attr('class', 'p-d-flex p-align-center legend_item')
        .html(
          `<span class='rect' style='display:inline-block;width:10px; height:10px; margin: 0 5px 0 0; vertical-align: middle; background:${color(
            x,
          )}'></span>
          <span style="text-transform: capitalize;">${x}</span>`,
        )
        .on('mouseover', (event) => {
          highlight(event, x);
        })
        .on('mouseleave', (event) => {
          noHighlight(event, x);
        });
    });

    if (this.indexAxis) {
      this.renderPeriodLegend(data);
    }

    // const size = 20
    // svg.selectAll("myrect")
    //   .data(keys)
    //   .join("rect")
    //   .attr("x", function (d, i) { return 10 + i * (size + 5) })
    //   .attr("y", 300) // 100 is where the first dot appears. 25 is the distance between dots
    //   .attr("width", size)
    //   .attr("height", size)
    //   .style("fill", function (d) { return color(d) })
    //   .on("mouseover", highlight)
    //   .on("mouseleave", noHighlight)

    // // Add one dot in the legend for each name.
    // svg.selectAll("mylabels")
    //   .data(keys)
    //   .join("text")
    //   .attr("x", size * 1.2)
    //   .attr("y", function (d, i) { return 10 + i * (size + 5) + (size / 2) }) // 100 is where the first dot appears. 25 is the distance between dots
    //   .style("fill", function (d) { return color(d) })
    //   .text(function (d) { return d })
    //   .attr("text-anchor", "left")
    //   .style("alignment-baseline", "middle")
    //   .on("mouseover", highlight)
    //   .on("mouseleave", noHighlight)
  }

  /** "Show X-Axis Legend" toggle listing what each numbered period on the x-axis is */
  renderPeriodLegend(data: any[]) {
    const container = d3
      .select(this.elem)
      .append('div')
      .attr('class', 'period-legend-container')
      .style('margin', '0 0 10px 0')
      .style('text-align', 'left')
      .style('font-size', '14px');
    // same look as the legend of the line cards: bordered box, grey header, zebra rows
    const box = container
      .append('div')
      .attr('class', 'period-legend-box')
      .style('display', this.periodLegendOpen ? 'block' : 'none')
      .style('border', '1px solid #ddd')
      .style('border-radius', '6px')
      .style('margin-top', '10px')
      .style('overflow-x', 'auto');
    const table = box
      .append('table')
      .style('width', '100%')
      .style('border-collapse', 'collapse');
    const button = container
      .insert('button', '.period-legend-box')
      .text(this.periodLegendOpen ? 'Hide X-Axis Legend' : 'Show X-Axis Legend')
      .style('cursor', 'pointer')
      .style('padding', '0')
      .style('display', 'block')
      .style('margin', '0 0 6px 0')
      .style('background', 'none')
      .style('border', 'none')
      .style('color', '#0b4bc8')
      .style('text-decoration', 'underline')
      .style('text-underline-offset', '5px')
      .on('click', () => {
        // remembered because the chart redraws when its container resizes (legend opening)
        this.periodLegendOpen = !this.periodLegendOpen;
        box.style('display', this.periodLegendOpen ? 'block' : 'none');
        button.text(
          this.periodLegendOpen ? 'Hide X-Axis Legend' : 'Show X-Axis Legend',
        );
      });
    const head = table.append('thead').append('tr');
    ['X-Axis', 'Legend'].forEach((h, i) =>
      head
        .append('th')
        .text(h)
        .style('text-align', 'left')
        .style('padding', '12px 10px')
        .style('border-bottom', '2px solid #ccc')
        .style('background-color', '#f0f0f0')
        .style('color', '#222')
        .style('font-weight', '600')
        .style('width', i === 0 ? '10%' : null),
    );
    const body = table.append('tbody');
    data.forEach((d, i) => {
      const row = body
        .append('tr')
        .style('background', i % 2 === 0 ? '#fff' : '#fafafa');
      row
        .append('td')
        .text(`${this.xCaption} ${i + 1}:`)
        .style('padding', '10px 10px')
        .style('border-bottom', '1px solid #eee')
        .style('width', '10%')
        .style('white-space', 'nowrap')
        .style('color', '#333');
      row
        .append('td')
        .text(d.sSprintName || d.date)
        .style('padding', '10px 10px')
        .style('border-bottom', '1px solid #eee')
        .style('word-break', 'break-word')
        .style('color', '#666');
    });
  }

  /** Tooltip text: series name, date, its value and its percentage of the stack */
  getTooltipHtml(row: any, key: string, keys: string[]): string {
    const value = Number(row?.[key]) || 0;
    const total = keys.reduce((sum, k) => sum + (Number(row?.[k]) || 0), 0);
    const share = total ? ` (${((value / total) * 100).toFixed(2)}%)` : '';
    const esc = (text) =>
      String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
    // period KPIs carry the period's own name (same text as the X-Axis Legend)
    return `<div><strong>${esc(key)}</strong></div><div>${esc(
      row?.sSprintName || row?.date,
    )}</div><div>${value}${share}</div>`;
  }

  ngOnDestroy() {
    d3.selectAll(`.${this.instanceId}-tooltip`).remove();
    if (this.elem) {
      d3.select(this.elem).select('svg').remove();
      this.elemObserver.unobserve(this.elem);
    }
    this.data = [];
  }
}
