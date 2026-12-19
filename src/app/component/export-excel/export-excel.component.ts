import { Component, OnInit, ViewChild } from '@angular/core';
import { ExcelService } from 'src/app/services/excel.service';
import { HelperService } from 'src/app/services/helper.service';
import { Table } from 'primeng/table';
import { SharedService } from 'src/app/services/shared.service';
import { HttpService } from 'src/app/services/http.service';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-export-excel',
  templateUrl: './export-excel.component.html',
  styleUrls: ['./export-excel.component.css'],
})
export class ExportExcelComponent implements OnInit {
  @ViewChild('table') tableComponent: Table;
  displayModal = false;
  modalDetails = {
    header: '',
    tableHeadings: [],
    tableValues: [],
  };
  kpiExcelData;
  sprintRatingObj = {
    1: '../assets/img/smiley-1.svg',

    2: '../assets/img/smiley-2.svg',

    3: '../assets/img/smiley-3.svg',

    4: '../assets/img/smiley-4.svg',

    5: '../assets/img/smiley-5.svg',
  };
  tableColumnData = {};
  tableColumnForm = {};
  filteredColumn;
  //excludeColumnFilter = [];
  //includeColumnFilter = [];
  selectedColumns = []; // store all columns which is default or shown in table
  tableColumns = []; // store all table coumns with configurations
  isDisableSaveCOnfigurationBtn = false;
  lastSavedColumns: string[] = [];
  markerInfo = [];
  forzenColumns = ['issue id'];
  exportExcelRawVariable;
  // Define blank values to handle
  blankValues = ['', null, undefined, '-', 'NA', 'N/A', 'Undefined'];
  iskanban = false; // to check if kpi is kanban or not
  xCaption = '';
  enableApplyBtn: boolean = false;

  constructor(
    private excelService: ExcelService,
    private helperService: HelperService,
    private sharedService: SharedService,
    private httpService: HttpService,
    private messageService: MessageService,
  ) {}

  ngOnInit(): void {
    this.sharedService.kpiExcelSubject.subscribe((x: any) => {
      this.exportExcelRawVariable = x;
      if (x?.markerInfo) {
        for (const key in x?.markerInfo) {
          this.markerInfo.push({ color: key, info: x?.markerInfo[key] });
        }
      }
    });
  }

  // download excel functionality commetting out condition for additionalFilterSupport & iSAdditionalFilterSelected can be revisit
  downloadExcel(
    kpiId,
    kpiName,
    isKanban,
    additionalFilterSupport,
    filterApplyData,
    filterData,
    iSAdditionalFilterSelected,
    chartType?,
    testKpi?,
  ) {
    this.iskanban = isKanban;
    this.xCaption = filterApplyData?.selectedMap?.date?.[0];

    const sprintIncluded =
      filterApplyData.sprintIncluded.length > 0
        ? filterApplyData.sprintIncluded
        : ['CLOSED'];
    this.modalDetails['kpiId'] = kpiId;
    //if (!(!additionalFilterSupport && iSAdditionalFilterSelected)) {
    this.helperService
      .downloadExcel(
        kpiId,
        kpiName,
        isKanban,
        filterApplyData,
        filterData,
        sprintIncluded,
      )
      .subscribe((getData) => {
        if (this.sharedService.selectedTab === 'iteration') {
          getData = { ...getData, ...this.exportExcelRawVariable };
          // For kpi202, use the transformed excelData from kpi-card-v2 component
          if (kpiId === 'kpi202' && this.exportExcelRawVariable?.excelData) {
            getData['excelData'] = this.exportExcelRawVariable.excelData;
          }
        }
        this.isDisableSaveCOnfigurationBtn = !getData['saveDisplay'];
        if (
          getData?.['kpiColumnList']?.length &&
          getData?.['excelData']?.length
        ) {
          this.sharedService.selectedTab === 'iteration'
            ? this.dataTransformForIterationTableWidget(
                this.markerInfo,
                [],
                getData['kpiColumnList'],
                getData['excelData'],
                kpiName,
                kpiId,
              )
            : this.dataTransformatin(
                getData['kpiColumnList'],
                getData['excelData'],
                chartType,
                kpiName,
              );
        } else {
          this.modalDetails['header'] = kpiName;
          this.displayModal = true;
        }
      });
    // } else {
    //   this.modalDetails['header'] = kpiName;
    //   this.displayModal = true;
    // }
  }

  dataTransformForIterationTableWidget(
    markerInfo,
    excludeColumns,
    rawColumConfig,
    rawExcelData,
    kpiName,
    kpiId,
  ) {
    this.iskanban = false;
    if (kpiId === 'kpi205') {
      this.forzenColumns = ['week'];
      rawColumConfig = this.makeWeekColumnOnFirstOrder(rawColumConfig);
    } else if (kpiId === 'kpi311') {
      this.forzenColumns = [];
    } else {
      this.forzenColumns = ['issue id'];
      rawColumConfig = this.makeIssueIDOnFirstOrder(rawColumConfig);
    }
    this.markerInfo = markerInfo;
    this.modalDetails['kpiId'] = kpiId;
    const tableData = [];
    rawExcelData.forEach((colData) => {
      const obj = {};
      for (const key in colData) {
        if (this.typeOf(colData[key])) {
          // Handle kpi202: if array contains objects with text and hyperlink properties,
          // format them as "text: hyperlink" instead of creating hyperlink objects
          if (
            kpiId === 'kpi202' &&
            Array.isArray(colData[key]) &&
            colData[key].length > 0 &&
            colData[key][0].hasOwnProperty('text') &&
            colData[key][0].hasOwnProperty('hyperlink') &&
            !this.checkIsItHyperlink(colData[key][0].hyperlink)
          ) {
            // Non-URL hyperlink values (e.g. "6.7 Days") — render as "text: value" plain text
            obj[key] = colData[key]
              .map((item) => `${item.text}: ${item.hyperlink}`)
              .join('\n');
          } else {
            obj[key] = [];
            for (const y in colData[key]) {
              //added check if valid url
              if (typeof colData[key] === 'object') {
                obj[key] = Object.values(colData[key]);
              } else {
                if (colData[key][y].includes('http')) {
                  obj[key].push({ text: y, hyperlink: colData[key][y] });
                } else {
                  obj[key].push(colData[key][y]);
                }
              }
            }
          }
        } else if (key == 'Issue Id') {
          obj['Issue Id'] = {
            text: colData[key],
            hyperlink: colData['Issue URL'],
          };
        } else {
          obj[key] = colData[key];
        }
      }
      tableData.push(obj);
    });

    this.dataTransformatin(rawColumConfig, tableData, '', kpiName);
  }

  dataTransformatin(rawColumConfig, rawExcelData, chartType, kpiName) {
    if (rawColumConfig && rawExcelData?.length) {
      rawExcelData.forEach((row) => {
        Object.keys(row).forEach((key) => {
          const matchingColumn = rawColumConfig.find(
            (col) =>
              col.columnName.replace(/\s+/g, '').toLowerCase() ===
              key.replace(/\s+/g, '').toLowerCase(),
          );
          if (matchingColumn && matchingColumn.columnName !== key) {
            row[matchingColumn.columnName] = row[key];
            delete row[key];
          }
        });
      });
    }

    if (this.sharedService.selectedTab === 'iteration') {
      if (this.modalDetails['kpiId'] === 'kpi205') {
        this.forzenColumns = ['week'];
        rawColumConfig = this.makeWeekColumnOnFirstOrder(rawColumConfig);
      } else {
        this.forzenColumns = ['issue id'];
        rawColumConfig = this.makeIssueIDOnFirstOrder(rawColumConfig);
      }
    } else if (this.modalDetails['kpiId'] !== 'kpi311') {
      rawColumConfig = this.reorderFirstColumn(rawColumConfig);
    }
    this.tableColumns = rawColumConfig;

    // the Flow Load / Distribution export keeps its counts in a Count map; rows without it (e.g. the
    // Workflow KPIs) are plain table rows
    const hasCountMap = rawExcelData?.some(
      (row) => row && typeof row['Count'] === 'object' && row['Count'] !== null,
    );
    if (chartType == 'stacked-area' && hasCountMap) {
      const re = {};

      re['excelData'] = rawExcelData;
      re['columns'] = rawColumConfig;
      const allColumns = this.dataTransformForStackedAreaChart(re);
      this.generateAddRemoveData(allColumns);
    } else {
      this.generateAddRemoveData(Object.keys(rawExcelData[0]));
      const re = {};

      re['excelData'] = rawExcelData;
      re['columns'] = rawColumConfig.map((con) => con.columnName);
      this.kpiExcelData = this.excelService.generateExcelModalData(
        re,
        this.modalDetails['kpiId'],
      );
    }
    this.formatDate();
    this.selectedColumns = rawColumConfig
      .filter((colDetails) => colDetails.isDefault || colDetails.isShown)
      .map((config) => config.columnName);
    this.lastSavedColumns = [...this.selectedColumns];
    this.generateColumnFilterData();
    this.modalDetails['header'] = kpiName;
    this.displayModal = true;
  }

  dataTransformForStackedAreaChart(getData) {
    const kpiObj = JSON.parse(JSON.stringify(getData));
    kpiObj['columns'] = kpiObj['columns'].map((col) => col.columnName);
    kpiObj['excelData'] = kpiObj['excelData'].map((item) => {
      for (const key in item['Count']) {
        if (!kpiObj['columns'].includes(key)) {
          kpiObj['columns'] = [...kpiObj['columns'], key];
        }
      }
      const obj = { ...item, ...item['Count'] };
      delete obj['Count'];
      return obj;
    });
    const allColumnList = [...kpiObj['columns']];
    this.kpiExcelData = this.excelService.generateExcelModalData(
      kpiObj,
      this.modalDetails['kpiId'],
    );
    return allColumnList;
  }

  generateAddRemoveData(tableValue) {
    const unSelectedColumn = [];
    const defaultAndSelectedColumns = this.tableColumns.map(
      (col) => col.columnName,
    );
    this.modalDetails['tableHeadings'] = [
      ...new Set([...tableValue, ...defaultAndSelectedColumns]),
    ];
    this.modalDetails['tableHeadings'].forEach((col) => {
      if (!defaultAndSelectedColumns.includes(col)) {
        unSelectedColumn.push({
          columnName: col,
          isDefault: false,
          isShown: false,
          order: 0,
        });
      }
    });

    this.tableColumns.push(...unSelectedColumn);
    this.modalDetails['tableHeadings'] = this.tableColumns
      .filter((config) => config.isShown === true || config.isDefault)
      .map((config) => config.columnName);
  }

  formatDate() {
    this.modalDetails['tableValues'] = this.kpiExcelData.excelData.map(
      (item) => {
        const formattedItem = { ...item };
        for (const key in formattedItem) {
          // if (key.toLowerCase().includes('date') && formattedItem[key]) {
          formattedItem[key] = this.utcToLocalUser(
            formattedItem[key],
            key?.toLowerCase() === 'day/week/month' ? this.xCaption : key,
          );
          // }
        }
        return formattedItem;
      },
    );
  }

  exportExcel(kpiName) {
    this.excelService.generateExcel(
      this.kpiExcelData,
      kpiName,
      this.xCaption,
      this.modalDetails['kpiId'],
    );
  }

  clearModalDataOnClose() {
    //this.excludeColumnFilter = [];
    //this.includeColumnFilter = [];
    this.tableColumnData = {};
    this.tableColumnForm = {};
    this.displayModal = false;
    this.modalDetails = {
      header: '',
      tableHeadings: [],
      tableValues: [],
    };
    this.selectedColumns = [];
    this.lastSavedColumns = [];
    this.tableColumns = [];
    this.isDisableSaveCOnfigurationBtn = false;
    this.markerInfo = [];
    this.forzenColumns = ['issue id']; // Reset to default
  }

  checkIfArray(arr) {
    return Array.isArray(arr);
  }

  onFilterClick(columnName) {
    this.filteredColumn = columnName;
  }

  onFilterBlur(columnName) {
    this.filteredColumn =
      this.filteredColumn === columnName ? '' : this.filteredColumn;
  }

  generateColumnFilterData() {
    // this.excludeColumnFilter = ['Linked Defect','Linked Stories'].map(item => item.toLowerCase());
    // this.includeColumnFilter = ['Issue Id','Story ID','Defect ID','Link Story ID','Build URL','Epic ID','Created Defect ID','Merge Request URL','Ticket issue ID'].map(item => item.toLowerCase());
    if (this.modalDetails['tableValues'].length > 0) {
      this.modalDetails['tableValues'] = this.modalDetails['tableValues'].map(
        (row) => {
          if (Array.isArray(row['Linked Defect'])) {
            row['Linked Defect'] = [...new Set(row['Linked Defect'])];
          }
          return row;
        },
      );
      this.modalDetails['tableValues'] = this.modalDetails['tableValues'].map(
        (row) => this.refinedGridData(row),
      );

      this.modalDetails['tableHeadings'].forEach((colName) => {
        this.tableColumnData[colName] = [
          ...new Set(
            this.modalDetails['tableValues'].map((item) => item[colName]),
          ),
        ].map((colData) => this.getGridHeaderFilters(colData));
        this.tableColumnData[colName] = this.tableColumnData[colName].filter(
          (x) => x !== undefined,
        );
        this.tableColumnForm[colName] = [];
      });
    }
  }

  generateExcel(exportMode) {
    const tableData = {};

    if (exportMode === 'all') {
      console.log('this.kpiExcelData ', this.kpiExcelData);
      this.excelService.generateExcel(
        this.kpiExcelData,
        this.modalDetails['header'],
        this.xCaption,
        this.modalDetails['kpiId'],
      );
    } else {
      const filteredData = this.tableComponent?.filteredValue
        ? this.tableComponent?.filteredValue
        : this.modalDetails['tableValues'];
      const filteredColumns = this.tableComponent.columns;

      const headerNames = [];
      for (const column of filteredColumns) {
        headerNames.push({ header: column, key: column, width: 25 });
      }

      tableData['headerNames'] = headerNames;
      tableData['excelData'] = filteredData;

      this.excelService.generateExcel(
        tableData,
        this.modalDetails['header'],
        this.xCaption,
        this.modalDetails['kpiId'],
      );
    }
  }

  typeOf(value) {
    return typeof value === 'object' && value !== null;
  }

  //custom sort for sorting Range.
  // customSort(event: any) {
  //   let result = null;
  //   event.data.sort((data1, data2) => {
  //       let value1 = data1[event.field];
  //     let value2 = data2[event.field];
  //     const utcDate1: any = !isNaN(new Date(data1[event.field]).getTime()) && new Date(data1[event.field]).toISOString().slice(0, 10);
  //     const utcDate2: any = !isNaN(new Date(data2[event.field]).getTime()) && new Date(data2[event.field]).toISOString().slice(0, 10);
  //     if (event.field.toLowerCase().includes('date')) {
  //       result = (utcDate1 < utcDate2) ? -1 : (utcDate1 > utcDate2) ? 1 : 0;
  //     } else if(event.field === 'Weeks'){
  //       const date1 = new Date(value1.split('to')[0]);
  //           const date2 = new Date(value2.split('to')[0]);
  //            result = date1.getTime() - date2.getTime();
  //     } else {
  //       result = data1[event.field].localeCompare(data2[event.field])
  //     }
  //     return event.order * result;
  //   });
  // }

  applyColumnFilter() {
    this.saveKpiColumnsConfig(this.selectedColumns, 'APPLY');
  }

  saveTableColumnOrder() {
    if (this.tableComponent.columns.length > 0) {
      if (!this.hasColumnConfigChanged(this.tableComponent?.columns)) {
        this.messageService.add({
          severity: 'error',
          summary: 'Kpi Column Configurations already exists.',
        });
        return;
      }
      this.saveKpiColumnsConfig(this.tableComponent.columns, 'SAVE');
    }
  }

  hasColumnConfigChanged(currentColumns: any[]): boolean {
    if (this.lastSavedColumns.length !== currentColumns.length) {
      return true;
    }
    return currentColumns.some(
      (col, index) => (col?.field || col) !== this.lastSavedColumns[index],
    );
  }

  saveKpiColumnsConfig(selectedColumns: any[], action: string) {
    const postData = {
      kpiId: '',
      basicProjectConfigId: '',
      kpiColumnDetails: [],
    };
    postData.kpiId = this.modalDetails['kpiId'];
    postData['basicProjectConfigId'] =
      this.sharedService.selectedTrends[0].basicProjectConfigId;
    postData['kpiColumnDetails'] = this.tableColumns.filter((col) => {
      const selectedColIndex = selectedColumns.findIndex(
        (colName) => colName === col.columnName,
      );
      if (selectedColIndex !== -1) {
        col.isShown = true;
        col.order = selectedColIndex;
        return true;
      } else {
        col.isShown = false;
        return false;
      }
    });
    postData['kpiColumnDetails'].sort((a, b) => a.order - b.order);
    this.modalDetails['tableHeadings'] = postData['kpiColumnDetails'].map(
      (col) => col.columnName,
    );
    if (action === 'SAVE') {
      this.httpService.postkpiColumnsConfig(postData).subscribe((response) => {
        if (response && response['success'] && response['data']) {
          this.lastSavedColumns = [
            ...postData['kpiColumnDetails'].map((c) => c.columnName),
          ];
          this.messageService.add({
            severity: 'success',
            summary: 'Kpi Column Configurations saved successfully!',
          });
        } else {
          this.messageService.add({
            severity: 'error',
            summary:
              'Error in Kpi Column Configurations. Please try after sometime!',
          });
        }
      });
    } else {
      this.generateColumnFilterData();
      this.messageService.add({
        severity: 'success',
        summary: 'Kpi Column Configurations applied successfully!',
      });
      this.enableApplyBtn = false;
    }
  }

  reorderFirstColumn(columns) {
    const hasCol = (name: string) =>
      columns.some((col) => col.columnName.toLowerCase() === name);

    if (hasCol('week')) {
      this.forzenColumns = ['week'];
      return this.makeWeekColumnOnFirstOrder(columns);
    } else if (hasCol('days/weeks')) {
      this.forzenColumns = ['days/weeks'];
      return this.makeDaysWeeksColumnOnFirstOrder(columns);
    } else if (hasCol('aging bucket')) {
      this.forzenColumns = ['aging bucket'];
      return this.makeAgingBucketColumnOnFirstOrder(columns);
    } else {
      this.forzenColumns = ['issue id'];
      return this.makeIssueIDOnFirstOrder(columns);
    }
  }

  makeIssueIDOnFirstOrder(columns) {
    // Identify the "issue id" column (case-insensitive)
    const issueIdColumn = columns.find(
      (col) => col.columnName.toLowerCase() === 'issue id',
    );

    if (!issueIdColumn) {
      return columns; // Return original if "issue id" is not found
    }

    // Set "issue id" to the first position and adjust its order
    issueIdColumn.order = 0;

    // Filter out the "issue id" column and reassign orders for the rest
    const remainingColumns = columns
      .filter((col) => col !== issueIdColumn)
      .sort((a, b) => a.order - b.order)
      .map((col, index) => ({ ...col, order: index + 1 }));

    // Return the updated array with "issue id" at the top
    return [issueIdColumn, ...remainingColumns];
  }

  makeWeekColumnOnFirstOrder(columns) {
    // Identify the "week" column (case-insensitive)
    const weekColumn = columns.find(
      (col) => col.columnName.toLowerCase() === 'week',
    );

    if (!weekColumn) {
      return columns; // Return original if "week" is not found
    }

    // Set "week" to the first position and adjust its order
    weekColumn.order = 0;

    // Filter out the "week" column and reassign orders for the rest
    const remainingColumns = columns
      .filter((col) => col !== weekColumn)
      .sort((a, b) => a.order - b.order)
      .map((col, index) => ({ ...col, order: index + 1 }));

    // Return the updated array with "week" at the top
    return [weekColumn, ...remainingColumns];
  }

  makeDaysWeeksColumnOnFirstOrder(columns) {
    const daysWeeksColumn = columns.find(
      (col) => col.columnName.toLowerCase() === 'days/weeks',
    );

    if (!daysWeeksColumn) {
      return columns;
    }

    daysWeeksColumn.order = 0;

    const remainingColumns = columns
      .filter((col) => col !== daysWeeksColumn)
      .sort((a, b) => a.order - b.order)
      .map((col, index) => ({ ...col, order: index + 1 }));

    return [daysWeeksColumn, ...remainingColumns];
  }

  makeAgingBucketColumnOnFirstOrder(columns) {
    const agingBucketColumn = columns.find(
      (col) => col.columnName.toLowerCase() === 'aging bucket',
    );

    if (!agingBucketColumn) {
      return columns;
    }

    agingBucketColumn.order = 0;

    const remainingColumns = columns
      .filter((col) => col !== agingBucketColumn)
      .sort((a, b) => a.order - b.order)
      .map((col, index) => ({ ...col, order: index + 1 }));

    return [agingBucketColumn, ...remainingColumns];
  }

  sortableColumn(columnName, tableDataSet) {
    if (
      tableDataSet['tableValues'][0][columnName]?.hasOwnProperty('hyperlink')
    ) {
      return 'text';
    } else {
      return columnName;
    }
  }

  getGridHeaderFilters(colData) {
    if (colData === undefined) {
      return;
    }
    if (Array.isArray(colData)) {
      const tempText = [];
      colData.map((item) => {
        if (this.typeOf(item) && item?.hasOwnProperty('hyperlink')) {
          tempText.push(item.text);
        } else {
          tempText.push(item);
        }
      });
      return {
        name: this.blankValues.includes(tempText.join(','))
          ? '(Blanks)'
          : tempText.join(','),
        value: colData,
      };
    } else if (this.typeOf(colData) && colData?.hasOwnProperty('hyperlink')) {
      return {
        name: this.blankValues.includes(colData.text)
          ? '(Blanks)'
          : colData.text,
        value: colData,
      };
    } else {
      return {
        name: this.blankValues.includes(colData) ? '(Blanks)' : colData,
        value: colData,
      };
    }
  }

  refinedGridData(row) {
    // replace blank values with '(Blanks)'
    let updatedRow = { ...row };
    Object.keys(updatedRow).forEach((colName) => {
      if (updatedRow[colName]?.hasOwnProperty('hyperlink')) {
        updatedRow = { ...updatedRow, text: updatedRow[colName]?.text || '' };
      }
      if (typeof updatedRow[colName] === 'string') {
        updatedRow[colName] = updatedRow[colName].trim();
      }
      if (Array.isArray(updatedRow[colName])) {
        updatedRow[colName] =
          typeof updatedRow[colName] !== 'object'
            ? (updatedRow[colName] as any[]).join(',')
            : updatedRow[colName];
      }
      if (this.blankValues.includes(updatedRow[colName])) {
        updatedRow[colName] = '';
      }
    });
    return updatedRow;
  }

  handleMultiSelectEnter(event: KeyboardEvent): void {
    event.stopPropagation();
  }

  openOnEnter(event): void {
    const target = event.target as HTMLElement;
    const link = target.querySelector('a');
    if (link) {
      link.click();
    }
  }

  utcToLocalUser(data, xAxis) {
    return this.helperService.getFormatedDateBasedOnType(data, xAxis);
  }
  checkIsItHyperlink(att) {
    if (!att) {
      return;
    }

    if (typeof att === 'number') {
      return false;
    }

    return att.startsWith('http://') || att.startsWith('https://');
  }

  getHyperlinkDefectId(att) {
    if (!att) {
      return;
    }
    let matchDefectId = att.split('/');
    let matchLength = matchDefectId.length;

    if (matchDefectId) {
      return matchDefectId[matchLength - 1];
    }
  }

  /**
   * Custom sort function to handle numerical sorting for values with units (e.g., "33 Days", "2.5 Hours")
   * and other special cases like dates, weeks, and regular strings.
   *
   * @param event - PrimeNG sort event containing field, order, and data
   */
  customSort(event: any): void {
    const field = event.field;
    const order = event.order; // 1 for ascending, -1 for descending
    const data = event.data;

    data.sort((row1: any, row2: any) => {
      let value1 = row1[field];
      let value2 = row2[field];

      // Handle hyperlink objects - extract text for comparison
      if (this.typeOf(value1) && value1?.hasOwnProperty('text')) {
        value1 = value1.text;
      }
      if (this.typeOf(value2) && value2?.hasOwnProperty('text')) {
        value2 = value2.text;
      }

      // Handle arrays - join for comparison
      if (Array.isArray(value1)) {
        value1 = value1
          .map((v) =>
            this.typeOf(v) && v?.hasOwnProperty('text') ? v.text : v,
          )
          .join(', ');
      }
      if (Array.isArray(value2)) {
        value2 = value2
          .map((v) =>
            this.typeOf(v) && v?.hasOwnProperty('text') ? v.text : v,
          )
          .join(', ');
      }

      // Handle null/undefined/blank values - push to end
      const isBlank1 = this.blankValues.includes(value1) || value1 === '';
      const isBlank2 = this.blankValues.includes(value2) || value2 === '';

      if (isBlank1 && isBlank2) return 0;
      if (isBlank1) return 1; // blanks go to end
      if (isBlank2) return -1; // blanks go to end

      // Convert to string for pattern matching
      const str1 = String(value1).trim();
      const str2 = String(value2).trim();

      // Pattern 1: Check for numeric values with units (e.g., "33 Days", "2.5 Hours", "100 %")
      // Matches: "123", "12.5", "1,234", "1,234.56" followed by optional unit text
      const numericWithUnitRegex = /^([0-9,]+\.?[0-9]*)\s*(.*)$/;
      const match1 = str1.match(numericWithUnitRegex);
      const match2 = str2.match(numericWithUnitRegex);

      if (match1 && match2) {
        // Extract numeric values, removing commas for parsing
        const num1 = parseFloat(match1[1].replace(/,/g, ''));
        const num2 = parseFloat(match2[1].replace(/,/g, ''));
        const unit1 = match1[2].trim().toLowerCase();
        const unit2 = match2[2].trim().toLowerCase();

        // If both are valid numbers with the same unit (or both have no unit), sort numerically
        if (!isNaN(num1) && !isNaN(num2) && unit1 === unit2) {
          return (num1 - num2) * order;
        }

        // If units differ, sort by unit name first, then by number
        if (!isNaN(num1) && !isNaN(num2) && unit1 !== unit2) {
          const unitCompare = unit1.localeCompare(unit2);
          if (unitCompare !== 0) return unitCompare * order;
          return (num1 - num2) * order;
        }
      }

      // Pattern 2: Check for date formats (ISO, slash-separated, hyphen-separated)
      const date1 = new Date(value1);
      const date2 = new Date(value2);
      const isValidDate1 =
        !isNaN(date1.getTime()) &&
        str1.match(/\d{4}[-/]\d{2}[-/]\d{2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/);
      const isValidDate2 =
        !isNaN(date2.getTime()) &&
        str2.match(/\d{4}[-/]\d{2}[-/]\d{2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/);

      if (isValidDate1 && isValidDate2) {
        return (date1.getTime() - date2.getTime()) * order;
      }

      // Pattern 3: Check for week/range formats (e.g., "01 Jan to 07 Jan", "Week 1", "2024-W01")
      const weekRangeRegex = /^(.+?)\s+to\s+(.+)$/i;
      const weekMatch1 = str1.match(weekRangeRegex);
      const weekMatch2 = str2.match(weekRangeRegex);

      if (weekMatch1 && weekMatch2) {
        // Parse the start dates of the ranges
        const startDate1 = new Date(weekMatch1[1]);
        const startDate2 = new Date(weekMatch2[1]);
        if (!isNaN(startDate1.getTime()) && !isNaN(startDate2.getTime())) {
          return (startDate1.getTime() - startDate2.getTime()) * order;
        }
      }

      // Pattern 4: Pure numeric comparison (integers or decimals without units)
      const pureNum1 = parseFloat(str1.replace(/,/g, ''));
      const pureNum2 = parseFloat(str2.replace(/,/g, ''));

      if (
        !isNaN(pureNum1) &&
        !isNaN(pureNum2) &&
        str1 === String(pureNum1) &&
        str2 === String(pureNum2)
      ) {
        return (pureNum1 - pureNum2) * order;
      }

      // Default: String comparison (case-insensitive)
      return (
        str1.localeCompare(str2, undefined, {
          numeric: true,
          sensitivity: 'base',
        }) * order
      );
    });
  }
}
