import { Component, Input, SimpleChanges } from '@angular/core';
import { KpiHelperService } from 'src/app/services/kpi-helper.service';

@Component({
  selector: 'app-report-kpi-card',
  templateUrl: './report-kpi-card.component.html',
  styleUrls: ['./report-kpi-card.component.css'],
})
export class ReportKpiCardComponent {
  @Input() kpiData: any;
  @Input() currentChartData: any;
  @Input() copyCardData: any;
  @Input() chartType: string;
  @Input() kpiDataStatusCode: string;
  @Input() kpiTrendsObj: any;
  @Input() trendColors: any;
  colors: any;
  defectsBreachedSLAs: any;
  defectsBreachedSLAsAllValues: any;
  fromReport = 'fromReport';

  @Input() kpiFilters: any;
  @Input() selectedButtonValue: any;
  @Input() cardData: any;
  @Input() kpiFilterData: any;
  @Input() selectedTab: string;
  @Input() iterationKPIFilterValues: any[] = [];
  @Input() filterApplyData: any;
  @Input() kpiSelectedFilterObj: any;
  @Input() chartColorList: any;
  @Input() yAxis = '';
  @Input() capturedAt = '';
  @Input() kpiHeight: number;
  @Input() releaseEndDate: string;
  @Input() hieararchy: any = null;
  @Input() additional_filters: any = {};
  @Input() xAxisLabel: string;
  @Input() yAxisLabel: string;
  @Input() kpiRecommData: any = null;
  @Input() selectedRecommendation: any = null;
  @Input() targetValue: any = null;

  constructor(private kpiHelperService: KpiHelperService) {}

  /**
   * Checks if an object is an array.
   */
  isArray(obj: any): boolean {
    return Array.isArray(obj);
  }

  /**
   * Checks if the array is a multi-tab array (elements have tabName and chartData).
   */
  isMultiTabArray(arr: any): boolean {
    return (
      Array.isArray(arr) &&
      arr.length > 0 &&
      arr[0] &&
      typeof arr[0].tabName === 'string' &&
      arr[0].chartData !== undefined
    );
  }

  /**
   * Responds to changes in input properties.
   * Sorts colors, sets KPI filters, and updates chart type based on changes.
   *
   * @param changes - An object containing the changed input properties.
   * @returns void
   * @throws None
   */
  ngOnChanges(changes: SimpleChanges) {
    this.xAxisLabel = this.xAxisLabel || this.kpiData?.xAxis;
    this.yAxisLabel = this.yAxisLabel || this.kpiData?.yAxis;
    this.generateTableKPIColumnHeader();
    this.sortColors();
    this.setKpiFilters();
    this.calculateDefectsBreachedSLAs();
    if (changes['chartType']) {
      if (!changes['chartType'].currentValue) {
        this.chartType = 'old-table';
      }
    }
  }

  /**
   * A stacked KPI with one group per period (stacked chart type plus a dropdown filter in
   * kpi_master). The dashboard draws these with numbered periods, so the report does too.
   */
  isPeriodStacked(): boolean {
    return (
      ['stacked-area', 'stacked-column'].includes(this.kpiData?.chartType) &&
      this.kpiData?.kpiFilter?.toLowerCase() === 'dropdown'
    );
  }

  /**
   * X-axis caption of a stacked chart: the Weekly / Bi-Weekly / Monthly choice made on the card
   * (Weeks, Bi-Weeks, Months), otherwise the KPI's own label, otherwise 'Time'.
   */
  stackedXCaption(): string {
    const period = this.kpiSelectedFilterObj?.filter1?.[0];
    const caption = {
      Weekly: 'Weeks',
      'Bi-Weekly': 'Bi-Weeks',
      Monthly: 'Months',
    }[period];
    return caption || this.kpiData?.xAxis || 'Time';
  }

  /**
   * Sorts the trend colors based on the hierarchy IDs from the kpiTrendsObj.
   * Updates the trendColors and colors properties of the class instance.
   *
   * @throws {TypeError} If kpiTrendsObj is not an array or contains invalid entries.
   */
  sortColors() {
    const result = {};

    for (let i = 0; i < this.kpiTrendsObj?.length; i++) {
      result[
        this.kpiTrendsObj[i].hierarchyId || this.kpiTrendsObj[i].hiearchyId
      ] =
        this.trendColors[
          this.kpiTrendsObj[i].hierarchyId || this.kpiTrendsObj[i].hiearchyId
        ];
    }

    this.trendColors = result;
    this.colors = Object.keys(this.trendColors).map(
      (key) => this.trendColors[key]?.color,
    );
    if (this.kpiData?.kpiId === 'kpi17') {
      this.colors = this.chartColorList;
    }
  }

  setKpiFilters() {
    if (this.kpiFilters) {
      if (typeof this.kpiFilters === 'string') {
        this.kpiFilters = [this.kpiFilters];
      } else {
        const result = [];
        Object.keys(this.kpiFilters).forEach((key) => {
          result.push(this.kpiFilters[key]);
        });
        this.kpiFilters = result;
      }
    }
  }

  objectKeys(obj) {
    return obj && Object.keys(obj)?.length ? Object.keys(obj) : [];
  }

  /**
   * Calculates the total sum of numeric values associated with a specified key in an array of issue data.
   * @param issueData - An array of objects representing issues, each containing various key-value pairs.
   * @param key - The key whose numeric values will be summed.
   * @returns The total sum as a string.
   * @throws No exceptions are explicitly thrown, but non-numeric values are ignored in the sum.
   */
  calculateValue(issueData, key: string): string {
    const total = issueData.reduce((sum, issue) => {
      const value = issue[key];
      return sum + (typeof value === 'number' ? value : 0); // Only add numeric values
    }, 0);

    return total.toString(); // Convert to string for display
  }

  /**
   * Converts a given value to hours if the specified unit represents time.
   * @param val - The value to be converted.
   * @param unit - The unit of the value, which determines if conversion is necessary.
   * @returns The converted value in days/hours (unit).
   */
  convertToHoursIfTime(val, unit) {
    return this.kpiHelperService.convertToHoursIfTime(val, unit);
  }

  /**
   * Checks for the presence of a filter group in the provided filter data.
   * @param filterData - An object containing filter information, which may include a filterGroup property.
   * @returns The filterGroup property if it exists; otherwise, undefined.
   * @throws No exceptions are thrown.
   */
  checkFilterPresence(filterData) {
    return filterData?.filterGroup;
  }

  checkSprint(value, unit, kpiId) {
    if (
      (this.kpiSelectedFilterObj?.hasOwnProperty('filter1') &&
        this.kpiSelectedFilterObj['filter1']?.length > 0 &&
        this.kpiSelectedFilterObj['filter1'][0]?.toLowerCase() !== 'overall') ||
      (this.kpiSelectedFilterObj?.hasOwnProperty('filter2') &&
        this.kpiSelectedFilterObj['filter2']?.length > 0 &&
        this.kpiSelectedFilterObj['filter2'][0]?.toLowerCase() !== 'overall')
    ) {
      return '-';
    } else {
      return Math.floor(value) < value
        ? `${Math.round(value)} ${unit}`
        : `${value} ${unit}`;
    }
  }

  generateTableKPIColumnHeader() {
    // For kpi3 and kpi53 generating table column headers and table data
    if (this.kpiData?.kpiId === 'kpi3' || this.kpiData?.kpiId === 'kpi53') {
      //generating column headers
      // Mapping for readable label names (you can expand this list as needed)
      const labelNameMap: Record<string, string> = {
        project: 'Project Name',
        account: 'Account Name',
        bu: 'Business Unit',
        ver: 'Vertical',
        port: 'Portfolio',
        release: 'Release',
        sqd: 'Squad',
      };

      // Extract label name (e.g., 'project') from trendColors object
      const firstTrendColorKey = Object.keys(this.kpiData.trendColors)[0];
      const labelName = this.kpiData.trendColors[firstTrendColorKey].labelName;

      // Convert to human-readable header using the mapping
      const projectHeader = labelNameMap[labelName] || labelName;

      // Extract KPI name from `radioOption`
      const leadTimeHeader = this.kpiData.radioOption || 'Value';

      // Construct the columnHeaders array
      const columnHeaders = [
        { field: 'hierarchyName', header: projectHeader },
        { field: 'value', header: leadTimeHeader },
        { field: 'maturity', header: 'Maturity' },
      ];

      this.currentChartData.columnHeaders = columnHeaders;
    }
  }

  /**
   * Calculates defectsBreachedSLAs and defectsBreachedSLAsAllValues for KPI 195.
   * This logic mirrors the implementation in executive-v2.component.ts.
   * defectsBreachedSLAsAllValues contains all trend data for the KPI.
   * defectsBreachedSLAs contains the processed/filtered chart data.
   */
  calculateDefectsBreachedSLAs() {
    if (this.kpiData?.kpiId === 'kpi195') {
      // Get all trend values - this should come from the raw KPI data
      this.defectsBreachedSLAsAllValues = this.kpiTrendsObj
        ? JSON.parse(JSON.stringify(this.kpiTrendsObj))
        : {};

      // Get the processed chart data
      this.defectsBreachedSLAs = this.currentChartData;
    }
  }

  /**
   * Checks whether the given recommendation object is absent or empty.
   * Mirrors the same helper in KpiCardV2Component.
   */
  checkIfEmpty(obj: any): boolean {
    if (obj && Object.keys(obj).length > 0) {
      return false;
    }
    return true;
  }
}
