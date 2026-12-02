import {
  Component,
  OnInit,
  ChangeDetectorRef,
  OnDestroy,
  ViewChild,
  Output,
  EventEmitter,
  HostListener,
  QueryList,
  ViewChildren,
} from '@angular/core';
import { MessageService } from 'primeng/api';
import { Dropdown, DropdownModule } from 'primeng/dropdown';
import { HttpService } from 'src/app/services/http.service';
import { SharedService } from 'src/app/services/shared.service';
import { HelperService } from 'src/app/services/helper.service';
import { catchError, switchMap, takeUntil, tap } from 'rxjs/operators';
import { Subject, interval, of } from 'rxjs';
import { AnalyticsService } from 'src/app/services/analytics.service';
import { MultiSelect, MultiSelectModule } from 'primeng/multiselect';
import { FeatureFlagsService } from 'src/app/services/feature-toggle.service';
import { AutoComplete, AutoCompleteModule } from 'primeng/autocomplete';
import { FormsModule } from '@angular/forms';
import { Button, ButtonDirective } from 'primeng/button';
import {
  JsonPipe,
  NgClass,
  NgForOf,
  NgIf,
  NgStyle,
  UpperCasePipe,
} from '@angular/common';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { BlockUIModule } from 'primeng/blockui';
import { CdkPortalOutlet, Portal, PortalModule } from '@angular/cdk/portal';
import { ParentFilterComponent } from './parent-filter/parent-filter.component';
import { PrimaryFilterComponent } from './primary-filter/primary-filter.component';
import { AdditionalFilterComponent } from './additional-filter/additional-filter.component';
import { ChatbotComponent } from 'src/app/dashboard/chatbot/chatbot.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-filter-new',
  templateUrl: './filter-new.component.html',
  styleUrls: ['./filter-new.component.css'],
  standalone: true,
  imports: [
    MultiSelectModule,
    FormsModule,
    Button,
    DropdownModule,
    NgClass,
    AutoCompleteModule,
    UpperCasePipe,
    NgStyle,
    NgIf,
    TooltipModule,
    CheckboxModule,
    DialogModule,
    BlockUIModule,
    ParentFilterComponent,
    PrimaryFilterComponent,
    AdditionalFilterComponent,
    JsonPipe,
    ButtonDirective,
    NgForOf,
    ChatbotComponent,
    PortalModule,
  ],
})
export class FilterNewComponent implements OnInit, OnDestroy {
  filterDataArr = {};
  masterData = {};
  // used for show/Hide only
  masterDataCopy = {};
  filterApplyData = {};
  selectedTab = '';
  previousSelectedTab = '';
  selectedType = '';
  previousSelectedType = '';
  subscriptions: any[] = [];
  selectedFilterData: {};
  previousSelectedFilterData: {};
  selectedLevel: any = 'Project';
  kanban = false;
  boardData: object = {};
  kanbanRequired: any = {};
  parentFilterConfig: any = {};
  primaryFilterConfig: any = {};
  additionalFilterConfig: any = {};
  selectedNodeIdArr: any = {
    basicProjectConfigIds: [],
  };
  colorObj: any = {};
  previousFilterEvent: any = [];
  selectedDateFilter = '';
  selectedDayType;
  dateRangeFilter: any;
  selectedDateValue: string;
  toggleDateDropdown = false;
  additionalFiltersArr = [];
  additionalFilterLevelArr = [];
  filterType = '';
  selectedSprint: any;
  lastSyncData: any = {};
  additionalData = false;
  daysRemaining: any;
  combinedDate: string;
  displayModal = false;
  selectedProjectLastSyncDate: any;
  selectedProjectLastSyncDetails: any;
  selectedProjectLastSyncStatus: any;
  subject = new Subject();
  dashConfigData: any;
  filterApiData: any = [];
  @ViewChild('showHideDdn') showHideDdn: MultiSelect;
  disableShowHideApply = true;
  showHideSelectAll = false;
  showChart = 'chart';
  iterationConfigData: any = {};
  isRecommendationsEnabled = false;
  selectedBoard: any;
  hierarchies: any;
  noSprint = false;
  projectList = null;
  blockUI = false;
  isAzureProect = false;

  kanbanProjectsAvailable = true;
  scrumProjectsAvailable = true;
  squadLevel: any;
  noFilterApplyData = false;
  dummyData = require('../../../test/resource/board-config-PSKnowHOW.json');
  buttonStyleClass = 'default';
  isSuccess = false;
  dashConfigDataDeepCopyBackup: any;
  refreshCounter: number = 0;
  showSprintGoalsPanel: boolean = false;
  selectedKPI: string = '';
  groupedKpiOptions: any[] = [];
  filteredKpis: any[];

  @Output() onKPISearch = new EventEmitter<string>();
  @ViewChild('autoComplete') autoComplete: AutoComplete;
  @ViewChildren(Dropdown) dropdowns: QueryList<Dropdown>;
  isSearchingKPI: boolean = false;
  private kpiSearchCache: { [query: string]: any[] } = {}; // Cache for AI search results

  recommendationsPortal: Portal<any>;

  // Add this property to your component class

  constructor(
    private readonly httpService: HttpService,
    public service: SharedService,
    private readonly helperService: HelperService,
    public cdr: ChangeDetectorRef,
    private readonly messageService: MessageService,
    private readonly analytics: AnalyticsService,
    private readonly featureFlagsService: FeatureFlagsService,
    private readonly router: Router,
  ) {}

  async ngOnInit() {
    const shared_link =
      localStorage.getItem('shared_link') ?? localStorage.getItem('last_link');
    const queryParams = new URLSearchParams(shared_link?.split('?')[1]);
    const selectedType = queryParams.get('selectedType');
    // this.selectedTab = this.service.getSelectedTab() || 'iteration';
    this.selectedType = selectedType ? selectedType : 'scrum';
    this.kanban = this.selectedType.toLowerCase() === 'kanban' ? true : false;

    this.dateRangeFilter = {
      // types: ['Days', 'Weeks'],
      types: ['Weeks'],
      counts: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
    };
    this.selectedDateValue = this.dateRangeFilter?.counts?.[0];
    this.selectedDateFilter = `${this.selectedDateValue} ${this.selectedDayType}`;

    this.isRecommendationsEnabled =
      await this.featureFlagsService.isFeatureEnabled('RECOMMENDATIONS');
    this.service.setRecommendationsFlag(this.isRecommendationsEnabled);

    this.subscriptions.push(
      this.service.onScrumKanbanSwitch.subscribe((data) => {
        this.showSprintGoalsPanel = false;
        setTimeout(() => {
          this.selectedType = JSON.parse(JSON.stringify(data.selectedType));
          this.setDateFilter();
          if (this.previousSelectedType !== this.selectedType) {
            this.filterDataArr = {};
            this.previousSelectedType = this.selectedType;
          }
          this.setHierarchyLevels();
        }, 0);
      }),
    );

    this.subscriptions.push(
      this.service.onTabSwitch.subscribe((data) => {
        this.showSprintGoalsPanel = false;
        // setTimeout(() => {
        this.selectedTab = JSON.parse(JSON.stringify(data.selectedBoard));
        if (
          [
            'iteration',
            'backlog',
            'release',
            'dora',
            'developer',
            'kpi-maturity',
          ].includes(this.selectedTab.toLowerCase())
        ) {
          this.showChart = 'chart';
          this.service.setShowTableView(this.showChart);
        }
        this.service.setSelectedDateFilter(this.selectedDayType);

        this.boardData = this.service.getDashConfigData();
        if (this.boardData && Object.keys(this.boardData)?.length) {
          this.processBoardData(this.boardData);
        }
        this.setHierarchyLevels();
        // }, 0);
      }),

      this.service.iterationConfigData.subscribe((iterationDetails) => {
        this.iterationConfigData = iterationDetails;
      }),
    );

    this.subscriptions.push(
      this.service.dateFilterSelectedDateType.subscribe((date) => {
        this.selectedDayType = date;
      }),
    );

    this.subscriptions.push(
      this.service.switchBoard.subscribe((data) => {
        if (data) {
          this.selectedType = this.service.getSelectedType();
          this.service.setScrumKanban(this.service.getSelectedType());
        }
      }),
    );

    this.firstLoadFilterCheck(true);
    this.firstLoadFilterCheck(false);

    this.service.setScrumKanban(this.selectedType);
    // this.service.setSelectedBoard(this.selectedTab);

    this.subscriptions.push(
      this.service.noSprintsObs.subscribe((res) => {
        this.noFilterApplyData = res;
      }),
    );

    if (!this.refreshCounter) {
      this.selectedTab = this.service.getSelectedTab();
      if (
        [
          'iteration',
          'backlog',
          'release',
          'dora',
          'developer',
          'kpi-maturity',
        ].includes(this.selectedTab?.toLowerCase())
      ) {
        this.showChart = 'chart';
        this.service.setShowTableView(this.showChart);
      }
      this.service.setSelectedDateFilter(this.selectedDayType);

      // To DO
      if (Object.keys(this.boardData)?.length) {
        this.processBoardData(this.boardData);
      } else {
        this.setHierarchyLevels();
      }
      this.refreshCounter++;
    }

    this.service.recommendationsPortal$.subscribe((portal) => {
      this.recommendationsPortal = portal;
    });
  }

  setDateFilter() {
    if (this.selectedType.toLowerCase() === 'kanban') {
      this.kanban = true;
      if (!this.dateRangeFilter.types.includes('Months')) {
        this.dateRangeFilter.types.push('Months');
      }
      if (this.selectedTab === 'developer') {
        this.dateRangeFilter.types = this.dateRangeFilter.types.filter(
          (type) => type !== 'Months',
        );
      }
    } else {
      this.kanban = false;
      this.dateRangeFilter.types = this.dateRangeFilter.types.filter(
        (type) => type !== 'Months',
      );
    }
  }

  /**create dynamic hierarchy levels for filter dropdown */
  setHierarchyLevels() {
    if (!this.hierarchies) {
      this.httpService.getAllHierarchyLevels().subscribe((res) => {
        if (res.data) {
          this.hierarchies = res.data;
          localStorage.setItem(
            'completeHierarchyData',
            JSON.stringify(this.hierarchies),
          );
          this.setAdditionalHierarchyLevels();
          this.getFiltersData();
        }
      });
    } else {
      this.setAdditionalHierarchyLevels();
      this.getFiltersData();
    }
  }

  setAdditionalHierarchyLevels() {
    this.additionalFilterLevelArr = [];
    const projectLevel = this.hierarchies[this.selectedType]?.filter(
      (x) => x.hierarchyLevelId == 'project',
    )[0]?.level;
    for (let i = 0; i < this.hierarchies[this.selectedType]?.length; i++) {
      if (this.hierarchies[this.selectedType][i].level > projectLevel) {
        this.additionalFilterLevelArr.push(
          this.hierarchies[this.selectedType][i],
        );
      }
    }
    this.squadLevel = this.additionalFilterLevelArr.filter(
      (x) =>
        x.hierarchyLevelId !== 'sprint' && x.hierarchyLevelId !== 'release',
    );
  }

  setSelectedMapLevels() {
    const selectedType = this.kanban ? 'kanban' : 'scrum';
    const levelDetails = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[selectedType];
    const dataCopy = {};
    levelDetails.forEach((level) => {
      dataCopy[level.hierarchyLevelId] =
        this.filterApplyData['selectedMap'][level.hierarchyLevelName];
    });
    this.filterApplyData['selectedMap'] = dataCopy;
  }

  // unsubscribing all Kpi Request
  ngOnDestroy() {
    this.subscriptions?.forEach((subscription) => subscription?.unsubscribe());
    this.parentFilterConfig = {};
    this.primaryFilterConfig = {};
    this.additionalFilterConfig = {};
    this.boardData = {};
    this.projectList = null;
    this.previousFilterEvent = null;
  }

  @HostListener('window:scroll', ['$event'])
  @HostListener('scroll', ['$event'])
  onScroll(event: any) {
    if (this.showHideDdn) {
      this.showHideDdn.hide();
    }
    if (this.autoComplete) {
      this.autoComplete.hide();
    }
    this.toggleDateDropdown = false;
    if (this.dropdowns) {
      this.dropdowns.forEach((dd) => dd.hide());
    }
  }

  setSelectedDateType(label: string) {
    this.service.dateFilterSelectedDateType.next(label);
  }

  setSelectedType(type) {
    // console.log('type change');
    this.selectedType = type?.toLowerCase();
    if (type.toLowerCase() === 'kanban') {
      this.kanban = true;
    } else {
      this.kanban = false;
    }
    this.filterApplyData = {};
    this.service.setSelectedType(this.selectedType);
    this.service.setBackupOfFilterSelectionState({
      selected_type: this.selectedType,
    });
    this.service.setScrumKanban(this.selectedType);
  }

  processBoardData(boardData) {
    this.boardData = boardData;
    const currentType = this.selectedType ? this.selectedType : 'scrum';
    if (boardData && boardData[currentType]) {
      this.selectedBoard = boardData[currentType].filter(
        (board) =>
          board.boardSlug.toLowerCase() === this.selectedTab?.toLowerCase(),
      )[0];
    }

    if (!this.selectedBoard && boardData && boardData['others']) {
      this.selectedBoard = boardData['others']?.filter(
        (board) =>
          board.boardSlug.toLowerCase() === this.selectedTab?.toLowerCase(),
      )[0];
    }

    if (this.selectedBoard) {
      this.kanbanRequired = this.selectedBoard.filters?.projectTypeSwitch ?? {
        enabled: true,
      };
      const kanbanDisabledForBoard =
        this.kanbanRequired?.enabled === false &&
        this.selectedTab?.toLowerCase() !== 'developer';

      if (kanbanDisabledForBoard && this.selectedType === 'kanban') {
        this.kanban = false;
        this.selectedType = 'scrum';
        this.setSelectedType(this.selectedType);
        this.colorObj = {};
        return;
      }

      this.masterData['kpiList'] = this.selectedBoard.kpis;
      const newMasterData = {
        kpiList: [],
      };
      this.masterData['kpiList']?.forEach((element) => {
        element = { ...element, ...element.kpiDetail };
        newMasterData['kpiList'].push(element);
      });
      this.masterData['kpiList'] = newMasterData.kpiList.filter(
        (kpi) => kpi.shown,
      );

      this.masterDataCopy['kpiList'] = JSON.parse(
        JSON.stringify(
          this.masterData['kpiList'].filter((x) => x.kpiId != 'kpi189'),
        ),
      );

      this.setSelectAll();

      this.cdr.detectChanges();
      const newParentFilterConfig = {
        ...this.selectedBoard.filters.parentFilter,
      };
      const parentFilterConfigChanged = !this.helperService.deepEqual(
        newParentFilterConfig,
        this.parentFilterConfig,
      );
      this.parentFilterConfig = newParentFilterConfig;
      if (
        !this.parentFilterConfig ||
        !Object.keys(this.parentFilterConfig).length
      ) {
        this.selectedLevel = null;
        this.primaryFilterConfig = {
          ...this.selectedBoard.filters.primaryFilter,
        };
      } else {
        // A tab switch runs this method several times. The parent filter only
        // emits its selected level when its config changes, so once it has
        // emitted a level (an object) keep it; resetting it to the plain
        // 'Project' string here leaves the board with no selected project
        // (shown as "no iterations") until the page is refreshed.
        if (
          parentFilterConfigChanged ||
          typeof this.selectedLevel !== 'object' ||
          this.selectedLevel === null
        ) {
          this.selectedLevel = 'Project';
        }
        this.primaryFilterConfig = {
          ...this.selectedBoard.filters.primaryFilter,
        };
      }

      if (this.selectedBoard.filters.additionalFilters) {
        this.additionalFilterConfig = [
          ...this.selectedBoard.filters.additionalFilters,
        ];
      } else {
        this.additionalFilterConfig = null;
        const backupOfUrlFilters = this.service.getBackupOfUrlFilters();
        const hasAdditionalLevelInUrl =
          backupOfUrlFilters &&
          JSON.parse(backupOfUrlFilters)?.additional_level;
        const isDeveloperObj =
          this.selectedTab?.toLowerCase() === 'developer' ||
          this.router.url.toLowerCase().includes('developer');
        if (!isDeveloperObj) {
          this.service.setBackupOfFilterSelectionState({
            additional_level: null,
          });
        }
      }
      this.cdr.detectChanges();
    }
  }

  getFiltersData() {
    this.selectedFilterData = {};
    this.selectedFilterData['kanban'] = this.kanban;
    this.selectedFilterData['sprintIncluded'] = !this.kanban
      ? ['CLOSED', 'ACTIVE']
      : ['CLOSED'];
    this.cdr.detectChanges();
    if (
      !this.helperService.deepEqual(
        this.selectedFilterData,
        this.previousSelectedFilterData,
      )
    ) {
      this.previousSelectedFilterData = { ...this.selectedFilterData };
      this.subscriptions.push(
        this.httpService
          .getFilterData(this.selectedFilterData)
          .subscribe((filterApiData) => {
            if (filterApiData['success']) {
              this.service.setFilterData(filterApiData['data']);
              this.filterApiData = filterApiData['data'];
              this.processFilterData(filterApiData['data']);
            } else {
              // error
            }
          }),
      );
    }
  }

  firstLoadFilterCheck(isKanban) {
    const selectedFilterData = {};
    selectedFilterData['kanban'] = isKanban;
    selectedFilterData['sprintIncluded'] = isKanban
      ? ['CLOSED']
      : ['CLOSED', 'ACTIVE'];
    this.httpService
      .getFilterData(selectedFilterData)
      .subscribe((filterApiData) => {
        if (filterApiData['success']) {
          this.service.setFilterData(filterApiData['data']);
          if (filterApiData['data'].length >= 0) {
            const projects = filterApiData['data'].filter(
              (x) => x.labelName === 'project',
            );
            if (isKanban) {
              this.kanbanProjectsAvailable = projects?.length > 0;
            } else {
              this.scrumProjectsAvailable = projects?.length > 0;
            }

            this.service.setNoProjectsForNewUI({
              kanban: !this.kanbanProjectsAvailable,
              scrum: !this.scrumProjectsAvailable,
            });

            // specifically for Iteration board, to be removed when Iteration comes on ExecutiveV2
            if (!this.scrumProjectsAvailable) {
              this.service.setNoProjects(true);
            }
          }
        }
      });
  }

  processFilterData(data) {
    if (Array.isArray(data)) {
      data.sort((a, b) => a.level - b.level);
      this.filterDataArr[this.selectedType] = data.reduce(
        (result, currentItem) => {
          const category = currentItem.labelName;
          if (!result[category]) {
            result[category] = [];
          }

          result[category].push(currentItem);
          return result;
        },
        {},
      );
      this.setCategories();
    }
    this.service.setDataForSprintGoal({
      filterDataArr: this.filterDataArr[this.selectedType],
    });
  }

  setCategories() {
    const selectedType = this.kanban ? 'kanban' : 'scrum';
    const levelDetails = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[selectedType];
    let dataCopy = {};
    levelDetails.forEach((level) => {
      dataCopy[level.hierarchyLevelName] =
        this.filterDataArr[this.selectedType][level.hierarchyLevelId];
    });
    dataCopy = this.removeUndefinedProperties(dataCopy);
    if (dataCopy['Project']) {
      dataCopy['Project'] = dataCopy['Project']?.map((proj) => ({
        ...proj,
        typeName: this.service.getSelectedType(),
      }));
    }
    this.filterDataArr[this.selectedType] = dataCopy;
    if (this.filterDataArr[this.selectedType][this.selectedLevel]?.length) {
      if (
        !this.service.getSelectedTrends()?.length ||
        this.service.getSelectedTrends()[0]?.labelName?.toLowerCase() ===
          'project'
      ) {
        this.callBoardConfigAsPerStateFilters();
      } else {
        this.getBoardConfig([]);
      }
    } else {
      this.getBoardConfig([]);
    }
  }

  callBoardConfigAsPerStateFilters() {
    const stateFilters = this.service.getBackupOfFilterSelectionState();
    if (stateFilters && stateFilters['primary_level']) {
      let selectedProject;
      if (stateFilters['primary_level'][0].labelName === 'project') {
        selectedProject = stateFilters['primary_level'][0];
      } else if (
        stateFilters['primary_level'][0].labelName.toLowerCase() === 'sprint' ||
        stateFilters['primary_level'][0].labelName.toLowerCase() === 'release'
      ) {
        selectedProject = this.filterDataArr[this.selectedType][
          'Project'
        ].filter(
          (proj) => proj.nodeId === stateFilters['primary_level'][0].parentId,
        )[0];
      }
      if (selectedProject) {
        this.getBoardConfig([selectedProject['basicProjectConfigId']]);
      } else {
        this.getBoardConfig([]);
      }
    } else if (this.selectedLevel && typeof this.selectedLevel === 'string') {
      const selectedProject = this.helperService.sortAlphabetically(
        this.filterDataArr[this.selectedType][this.selectedLevel],
      )[0];
      if (selectedProject) {
        this.getBoardConfig([selectedProject['basicProjectConfigId']]);
      }
    } else {
      const selectedProject = this.helperService.sortAlphabetically(
        this.filterDataArr[this.selectedType]['Project'],
      )[0];
      if (selectedProject) {
        this.getBoardConfig([selectedProject['basicProjectConfigId']]);
      }
    }
  }

  compareStringArrays(array1, array2) {
    if (!array1 || !array2) {
      return false;
    }
    // Check if both arrays have the same length
    if (array1.length !== array2.length) {
      return false;
    }

    // Check if each corresponding element is the same
    for (let i = 0; i < array1.length; i++) {
      if (array1[i] !== array2[i]) {
        return false;
      }
    }

    return true;
  }

  getBoardConfig(projectList, event = null) {
    if (!this.compareStringArrays(projectList, this.projectList)) {
      this.blockUI = true;
      this.projectList = [...projectList];
      this.httpService
        .getShowHideOnDashboardNewUI({
          basicProjectConfigIds:
            projectList?.length && projectList[0] ? projectList : [],
        })
        .pipe(
          tap((response) => {
            if (response.success === true) {
              let data = response.data.userBoardConfigDTO;
              this.extractUserConfig(data);
              // let data = this.dummyData.data.userBoardConfigDTO;
              data = this.setLevelNames(data);
              data['configDetails'] = response.data.configDetails;
              this.dashConfigData = data;
              this.dashConfigDataDeepCopyBackup = JSON.parse(
                JSON.stringify(data),
              );
              this.service.setDashConfigData(data, false);
              this.masterData['kpiList'] = [];
              this.masterDataCopy['kpiList'] = [];
              this.parentFilterConfig = {};
              this.primaryFilterConfig = {};
              // processBoardData resets the selected level to a placeholder
              // string; the parent filter only sends the real level again
              // after this block has run. The KPI calls are prepared below, so
              // keep the level the user selected, otherwise they are built for
              // the wrong level (no sprint) and the board shows no data.
              const selectedLevelBeforeReload = this.selectedLevel;
              this.processBoardData(data);
              if (
                typeof selectedLevelBeforeReload === 'object' &&
                selectedLevelBeforeReload !== null &&
                typeof this.selectedLevel === 'string'
              ) {
                this.selectedLevel = selectedLevelBeforeReload;
              }
              this.blockUI = false;
              try {
                if (event) {
                  this.prepareKPICalls(event);
                }
              } finally {
                // The selected project is only updated above, after this
                // request returns. Announce the change again now so the nav
                // reloads its tabs (e.g. Slingshot) for the new project and
                // does not act on the previously selected one.
                this.service.primaryFilterChangeSubject.next(true);
              }
            }
          }),
          catchError((error) => {
            this.blockUI = false;
            // Forget the failed project list so selecting the same projects
            // again retries the request instead of being skipped as "loaded".
            this.projectList = [];
            this.messageService.add({
              severity: 'error',
              summary: error.message,
            });
            return of();
          }),
        )
        .subscribe();
    } else {
      if (event) {
        this.prepareKPICalls(event);
      }
    }
  }

  /**
   * Updates the level names in the provided data based on the hierarchy details stored in localStorage.
   * It modifies the label names of primary and parent filters for each board in the data structure.
   *
   * @param data - The data object containing boards with filters to be updated.
   * @returns - The updated data object with modified level names.
   * @throws {Error} - Throws an error if localStorage data is not in the expected format.
   */
  setLevelNames(data) {
    if (JSON.parse(localStorage.getItem('completeHierarchyData'))) {
      const levelDetails = JSON.parse(
        localStorage.getItem('completeHierarchyData'),
      )[this.selectedType];
      data[this.selectedType].forEach((board) => {
        if (board?.filters) {
          if (
            levelDetails.filter(
              (level) =>
                level.hierarchyLevelId.toLowerCase() ===
                board.filters.primaryFilter.defaultLevel.labelName.toLowerCase(),
            )[0]
          ) {
            board.filters.primaryFilter.defaultLevel.labelName =
              levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId.toLowerCase() ===
                  board.filters.primaryFilter.defaultLevel.labelName.toLowerCase(),
              )[0].hierarchyLevelName;
          }
          if (
            board.filters.parentFilter &&
            board.filters.parentFilter.labelName !== 'Organization Level'
          ) {
            board.filters.parentFilter.labelName =
              levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId ===
                  board.filters.parentFilter.labelName.toLowerCase(),
              )[0]?.hierarchyLevelName ?? board.filters.parentFilter.labelName;
          }
          if (board.filters.parentFilter?.emittedLevel) {
            if (
              levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId ===
                  board.filters.parentFilter.emittedLevel,
              )[0]
            ) {
              board.filters.parentFilter.emittedLevel = levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId ===
                  board.filters.parentFilter.emittedLevel,
              )[0].hierarchyLevelName;
            }
          }

          if (board.boardSlug !== 'developer' && board.boardSlug !== 'dora') {
            board.filters.additionalFilters?.forEach((element) => {
              if (
                levelDetails.filter(
                  (level) =>
                    level.hierarchyLevelId === element.defaultLevel.labelName,
                )[0]
              ) {
                element.defaultLevel.labelName = levelDetails.filter(
                  (level) =>
                    level.hierarchyLevelId === element.defaultLevel.labelName,
                )[0].hierarchyLevelName;
              }
            });
          }
        }
      });

      data['others'].forEach((board) => {
        if (board?.filters) {
          board.filters.primaryFilter.defaultLevel.labelName =
            levelDetails.filter(
              (level) =>
                level.hierarchyLevelId.toLowerCase() ===
                board.filters.primaryFilter.defaultLevel.labelName.toLowerCase(),
            )[0]?.hierarchyLevelName ??
            board.filters.primaryFilter.defaultLevel.labelName;
          if (
            board.filters.parentFilter &&
            board.filters.parentFilter.labelName !== 'Organization Level'
          ) {
            board.filters.parentFilter.labelName =
              levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId.toLowerCase() ===
                  board.filters.parentFilter.labelName.toLowerCase(),
              )[0]?.hierarchyLevelName ?? board.filters.parentFilter.labelName;
          }
          if (board.filters.parentFilter?.emittedLevel) {
            board.filters.parentFilter.emittedLevel =
              levelDetails.filter(
                (level) =>
                  level.hierarchyLevelId.toLowerCase() ===
                  board.filters.parentFilter.emittedLevel.toLowerCase(),
              )[0]?.hierarchyLevelName ??
              board.filters.parentFilter.emittedLevel;
          }
        }
      });
    }

    return data;
  }

  /**
   * Handles changes to the parent filter by updating the primary filter configuration
   * and setting the selected level based on the event provided.
   *
   * @param event - The new value for the selected level.
   * @returns void
   * @throws None
   */
  handleParentFilterChange(event) {
    this.primaryFilterConfig = { ...this.selectedBoard.filters.primaryFilter };
    this.selectedLevel = event;
  }

  /**
   * Sets the color object based on the provided data array, mapping node IDs to their respective colors and names.
   * @param data - An array of objects containing node information.
   * @returns - This function does not return a value.
   */
  setColors(data) {
    const colorsArr = [
      '#6079C5',
      '#FFB587',
      '#D48DEF',
      '#A4F6A5',
      '#FBCF5F',
      '#9FECFF',
    ];
    this.colorObj = {};
    for (let i = 0; i < data?.length; i++) {
      const projectHirearchy =
        this.selectedLevel === 'Project'
          ? this.getHirearchy(data[i]?.nodeId)
          : this.getElementsAboveLevel(
              this.getHirearchy(data[i]?.nodeId),
              this.selectedLevel,
            );
      if (data[i]?.nodeId) {
        this.colorObj[data[i].nodeId] = {
          nodeName: data[i].nodeName,
          color: colorsArr[i],
          nodeId: data[i].nodeId,
          labelName: data[i].labelName,
          nodeDisplayName: data[i].nodeDisplayName,
          immediateParentDisplayName: this.getImmediateParentDisplayName(
            data[i],
          ),
          tooltip: projectHirearchy?.length
            ? this.service.extractHierarchyData(projectHirearchy)
            : {},
        };
      }
    }
    if (Object.keys(this.colorObj).length) {
      setTimeout(() => {
        this.service.setColorObj(this.colorObj);
      });
    }
  }

  getElementsAboveLevel(hierarchyData: any[], targetLevelName: string) {
    const targetIndex = hierarchyData.findIndex(
      (item) => item.hierarchyLevel.hierarchyLevelName === targetLevelName,
    );
    return targetIndex !== -1 ? hierarchyData.slice(0, targetIndex + 1) : [];
  }

  getHirearchy(id) {
    let selectedHierarchy = [];
    const projects = this.service.getProjectWithHierarchy();
    if (this.selectedLevel === 'Project') {
      return projects.filter((x) => x.projectNodeId === id)[0]?.hierarchy;
    } else {
      const foundProject = projects.find((proj) =>
        proj.hierarchy.some((hier) => {
          if (
            hier?.hierarchyLevel?.hierarchyLevelName === this.selectedLevel &&
            hier.orgHierarchyNodeId === id
          ) {
            selectedHierarchy = proj.hierarchy;
            return true;
          }
          return false;
        }),
      );
      return selectedHierarchy;
    }
  }

  getTooltipText(tooltipData): string {
    return this.service.getTooltipTextFromObject(tooltipData);
  }

  objectKeys(obj): any[] {
    // return this.helperService.getObjectKeys(obj)
    const result = [];
    if (obj && Object.keys(obj)?.length) {
      Object.keys(obj).forEach((x) => {
        result.push(obj[x]);
      });
    }
    return result;
  }

  /**
   * Removes a filter identified by the given ID from the color object and updates the filter selection state.
   * Called only on click of the "X" button in selected filters
   *
   * @param id - The ID of the filter to be removed.
   * @returns
   */
  removeFilter(id) {
    const stateFilters = this.service.getBackupOfFilterSelectionState();
    if (Object.keys(this.colorObj).length > 1) {
      delete this.colorObj[id];
      if (!stateFilters['additional_level']) {
        const selectedFilters = this.filterDataArr[this.selectedType][
          this.selectedLevel
        ].filter((f) =>
          Object.values(this.colorObj)
            .map((m) => m['nodeId'])
            .includes(f.nodeId),
        );
        this.handlePrimaryFilterChange(selectedFilters);
        this.service.setSelectedTrends(selectedFilters);
        this.service.setBackupOfFilterSelectionState({
          primary_level: selectedFilters,
        });
      } else {
        if (typeof this.selectedLevel === 'string') {
          stateFilters['primary_level'] = this.filterDataArr[this.selectedType][
            this.selectedLevel
          ].filter((f) =>
            Object.values(this.colorObj)
              .map((m) => m['nodeId'])
              .includes(f.nodeId),
          );
        } else {
          stateFilters['primary_level'] = this.filterDataArr[this.selectedType][
            this.selectedLevel.emittedLevel
          ].filter((f) =>
            Object.values(this.colorObj)
              .map((m) => m['nodeId'])
              .includes(f.nodeId),
          );
        }

        const isDeveloperTab =
          this.selectedTab?.toLowerCase() === 'developer' ||
          this.router.url.toLowerCase().includes('developer');
        if (!isDeveloperTab) {
          delete stateFilters['additional_level'];
        }
        if (this.filterApplyData['selectedMap']) {
          this.filterApplyData['selectedMap']['Project'] = stateFilters[
            'primary_level'
          ].map((proj) => proj.nodeId);
        }
        this.service.setSelectedTrends(stateFilters['primary_level']);

        this.handlePrimaryFilterChange(stateFilters['primary_level']);
        this.service.setBackupOfFilterSelectionState(stateFilters);
      }
    }
  }

  getImmediateParentDisplayName(child) {
    const completeHiearchyData = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[this.selectedType.toLowerCase()];
    const selectedLevel =
      typeof this.selectedLevel === 'string'
        ? this.selectedLevel
        : this.selectedLevel?.nodeType;
    const selectedLevelNode = completeHiearchyData?.filter(
      (x) => x.hierarchyLevelName === selectedLevel,
    );
    const level = selectedLevelNode[0]?.level;
    if (level > 1) {
      const parentLevel = level - 1;
      const parentLevelNode = completeHiearchyData?.filter(
        (x) => x.level === parentLevel,
      );
      const parentLevelName = parentLevelNode[0].hierarchyLevelName;
      if (
        this.filterDataArr &&
        Object.keys(this.filterDataArr[this.selectedType])?.length
      ) {
        const childNode = this.filterDataArr[this.selectedType][
          selectedLevelNode[0].hierarchyLevelName
        ].find((x) => x.nodeId === child.nodeId);
        if (childNode) {
          const immediateParent = this.filterDataArr[this.selectedType][
            parentLevelName
          ]?.find((x) => x.nodeId === childNode.parentId);
          return immediateParent?.nodeDisplayName + '-' + child?.nodeId;
        } else {
          return '';
        }
      } else {
        return '';
      }
    }
    return undefined;
  }

  /**
   * Handles changes to the primary filter, updating the event data and managing additional filters.
   * It processes the event based on its structure, updates the state, and triggers necessary service calls.
   *
   * @param event - The event object or array containing filter data.
   * @returns
   */
  handlePrimaryFilterChange(event) {
    if (event['additional_level']) {
      Object.keys(event['additional_level']).forEach((key) => {
        if (!event['additional_level'][key]?.length) {
          delete event['additional_level'][key];
        }
      });

      if (!Object.keys(event['additional_level'])?.length) {
        delete event['additional_level'];
        event = event['primary_level'];
      }
    } else if (Array.isArray(event)) {
      // sort the event array based on nodeId
      event.sort((a, b) =>
        a.nodeId > b.nodeId ? 1 : b.nodeId > a.nodeId ? -1 : 0,
      );
    }
    this.noSprint = false;

    // CAUTION
    if (
      event &&
      !event['additional_level'] &&
      event?.length &&
      Object.keys(event[0])?.length &&
      (!this.arrayDeepCompare(event, this.previousFilterEvent) ||
        !this.helperService.deepEqual(event, this.previousFilterEvent) ||
        this.previousSelectedTab !== this.selectedTab ||
        this.previousSelectedType !== this.selectedType)
    ) {
      // Switching tab delivers the same selection to this method several times
      // before the first KPI request is sent. The tab/type were only remembered
      // when the request was sent, so every repeat passed the check above and
      // reloaded all widgets again (the page redrew several times). Remember
      // them now so the repeats are ignored.
      this.previousSelectedTab = this.selectedTab;
      this.previousSelectedType = this.selectedType;
      const previousEventParentNode = ['sprint', 'release'].includes(
        this.previousFilterEvent[0]?.labelName?.toLowerCase(),
      )
        ? this.filterDataArr[this.selectedType]?.['Project']?.filter(
            (proj) => proj.nodeId === this.previousFilterEvent[0].parentId,
          ) || []
        : [];
      const currentEventParentNode = ['sprint', 'release'].includes(
        event[0]?.labelName?.toLowerCase(),
      )
        ? this.filterDataArr[this.selectedType]?.['Project']?.filter(
            (proj) => proj.nodeId === event[0].parentId,
          ) || []
        : [];
      if (!this.arrayDeepCompare(previousEventParentNode, event)) {
        //event different than before
        this.previousFilterEvent = event;

        if (event[0].labelName.toLowerCase() === 'project') {
          // new project selected => make boardConfig call
          this.getBoardConfig(
            event.map((x) => x.basicProjectConfigId),
            event,
          );
        } else if (
          !this.arrayDeepCompare(
            currentEventParentNode,
            previousEventParentNode,
          ) &&
          currentEventParentNode?.length
        ) {
          this.getBoardConfig(
            currentEventParentNode.map((x) => x.basicProjectConfigId),
            event,
          );
        } else {
          this.prepareKPICalls(event);
        }
      } else {
        this.prepareKPICalls(event);
      }

      // CAUTION
    } else if (event && event['additional_level']) {
      if (this.selectedTab.toLowerCase() !== 'developer') {
        setTimeout(() => {
          this.additionalFiltersArr = [];
          this.populateAdditionalFilters(event['primary_level']);
        }, 0);
      }
      this.previousFilterEvent['additional_level'] = event['additional_level'];
      this.previousFilterEvent['primary_level'] = event['primary_level'];
      this.service.setBackupOfFilterSelectionState({
        additional_level: event['additional_level'],
      });
      Object.keys(event['additional_level']).forEach((key) => {
        this.setColors(event['primary_level']);
        this.handleAdditionalChange({ [key]: event['additional_level'][key] });
      });
    } else if (
      !event.length ||
      event[0].labelName.toLowerCase() !==
        this.primaryFilterConfig['defaultLevel'].labelName.toLowerCase()
    ) {
      this.noSprint = true;
      this.service.setAdditionalFilters([]);
      this.previousSelectedTab = this.selectedTab;
      this.previousSelectedType = this.selectedType;
      this.colorObj = {};
      this.additionalData = false;
      this.previousFilterEvent = [];

      // A project without sprints/releases emits an empty event, so nothing
      // below would load its board config. The nav then keeps showing the tabs
      // of the previously selected project (e.g. the Slingshot tab never comes
      // back). Load the config for the project that is now selected.
      const selectedProjects =
        typeof this.selectedLevel === 'object' && this.selectedLevel !== null
          ? this.selectedLevel['fullNodeDetails']
          : null;
      if (
        !event?.length &&
        selectedProjects?.length &&
        selectedProjects[0]?.basicProjectConfigId
      ) {
        this.service.setSelectedTrends(selectedProjects);
        this.getBoardConfig(
          selectedProjects.map((project) => project.basicProjectConfigId),
        );
      }
    }

    if (
      this.filterDataArr &&
      this.filterDataArr?.[this.selectedType] &&
      this.filterDataArr[this.selectedType]?.['Sprint'] &&
      event &&
      event[0]?.labelName === 'project'
    ) {
      const allSprints = this.filterDataArr[this.selectedType]['Sprint'];
      const currentProjectSprints = allSprints.filter(
        (x) =>
          x['parentId']?.includes(event[0].nodeId) &&
          x['sprintState']?.toLowerCase() == 'closed',
      );
      this.service.setCurrentProjectSprints(currentProjectSprints);
      if (currentProjectSprints?.length) {
        currentProjectSprints.sort(
          (a, b) =>
            new Date(a.sprintEndDate).getTime() -
            new Date(b.sprintEndDate).getTime(),
        );
        this.service.setSprintForRnR(
          currentProjectSprints[currentProjectSprints?.length - 1],
        );
        this.noSprint = false;
      } else {
        if (this.selectedTab !== 'developer') {
          this.noSprint = true;
          this.service.setAdditionalFilters([]);
        }
        this.service.setSprintForRnR(null);
      }
    } else {
      this.noSprint = false;
    }
    this.compileGAData(event);
    this.service.primaryFilterChangeSubject.next(true);
  }

  /**
   * Prepares and applies KPI call data based on the selected project trends and filters.
   * It updates various filter states and invokes service methods to set selected trends and data.
   *
   * @param event - The event data containing project information and filters.
   * @returns
   */
  prepareKPICalls(event) {
    // set selected projects(trends)
    if (typeof this.selectedLevel === 'string' || this.selectedLevel === null) {
      this.service.setSelectedTrends(event);
    } else {
      this.service.setSelectedTrends(this.selectedLevel['fullNodeDetails']);
    }
    // Populate additional filters on MyKnowHOW, Speed and Quality
    if (this.selectedTab.toLowerCase() !== 'developer') {
      this.additionalFiltersArr = [];
      if (
        event &&
        event[0] &&
        event[0]?.labelName?.toLowerCase() === 'project'
      ) {
        this.populateAdditionalFilters(event);
      } else if (event && event[0] && event.map((e) => e.parentId)[0]) {
        this.populateAdditionalFilters(event.map((e) => e.parentId));
      }
      // else {
      //   this.additionalFiltersArr = [];
      //   this.service.setAdditionalFilters(this.additionalFiltersArr);
      // }
    } else {
      this.additionalFiltersArr = [];
    }
    if (
      event.length === 1 &&
      this.service.getSelectedTrends()[0]?.labelName?.toLowerCase() ===
        'project'
    ) {
      this.buttonStyleClass = 'default';
      this.getProcessorsTraceLogsForProject()
        .then((result) => {
          this.sendDataToDashboard(event);
        })
        .catch((error) => {
          console.error('Error:', error);
          this.sendDataToDashboard(event);
        });
    } else {
      this.sendDataToDashboard(event);
      if (
        this.service.getSelectedTrends()[0]?.labelName?.toLowerCase() ===
        'project'
      ) {
        this.buttonStyleClass = 'default';
      } else {
        this.buttonStyleClass = 'disabled';
      }
    }
  }

  /**
   * Sends the filter data to the dashboard based on the provided event.
   * Updates various filter states and applies the necessary data transformations.
   *
   * @param event - An array of event objects containing filter criteria.
   * @returns
   */
  sendDataToDashboard(event) {
    this.previousFilterEvent = event;
    this.previousSelectedTab = this.selectedTab;
    this.previousSelectedType = this.selectedType;
    this.setColors(event);
    this.filterApplyData['level'] = event[0].level;
    this.filterApplyData['label'] = event[0].labelName;
    this.filterApplyData['selectedMap'] = {};

    if (typeof this.selectedLevel === 'object' && this.selectedLevel !== null) {
      this.filterType = `${this.selectedLevel.emittedLevel}:`;
    } else if (typeof this.selectedLevel === 'string') {
      this.filterType = `${this.selectedLevel}:`;
    } else {
      this.filterType = '';
    }
    if (
      this.filterDataArr[this.selectedType] &&
      Object.keys(this.filterDataArr[this.selectedType]).length
    ) {
      if (typeof this.selectedLevel === 'string') {
        Object.keys(this.filterDataArr[this.selectedType]).forEach(
          (filterLevel) => {
            if (filterLevel !== this.selectedLevel) {
              this.filterApplyData['selectedMap'][filterLevel] = [];
            } else {
              this.filterApplyData['selectedMap'][filterLevel] = [
                ...new Set(event.map((item) => item.nodeId)),
              ];
            }
          },
        );
      } else if (this.selectedLevel) {
        Object.keys(this.filterDataArr[this.selectedType]).forEach(
          (filterLevel) => {
            if (filterLevel !== this.selectedLevel.emittedLevel) {
              this.filterApplyData['selectedMap'][filterLevel] = [];
            } else {
              this.filterApplyData['selectedMap'][filterLevel] = [
                ...new Set(event.map((item) => item.nodeId)),
              ];
            }
          },
        );
      } else {
        Object.keys(this.filterDataArr[this.selectedType]).forEach(
          (filterLevel) => {
            if (filterLevel !== 'Project') {
              this.filterApplyData['selectedMap'][filterLevel] = [];
            } else {
              this.filterApplyData['selectedMap'][filterLevel] = [
                ...new Set(event.map((item) => item.nodeId)),
              ];
            }
          },
        );
      }
    }
    this.setSelectedMapLevels();
    if (this.filterType === 'Sprint:' || this.filterType === 'Release:') {
      let filterType = '';
      if (
        typeof this.selectedLevel === 'object' &&
        this.selectedLevel !== null
      ) {
        filterType = `${this.selectedLevel.emittedLevel}`;
      } else if (typeof this.selectedLevel === 'string') {
        filterType = `${this.selectedLevel}`;
      } else {
        filterType = '';
      }
      // Work on a copy of the node: the event holds the shared filter node
      // objects, and rewriting the label of a project node to 'Sprint' made the
      // project look like a sprint in the saved selection, so selecting that
      // project again found no sprint ("no iterations") until a refresh.
      const eventCopy = [...event];
      eventCopy[0] = { ...eventCopy[0], labelName: filterType };
      this.filterApplyData['hieararchy'] = this.findParentLevels(
        eventCopy[0],
        this.filterDataArr[this.selectedType],
      );
    }
    // else if (this.selectedTab === 'backlog' || this.selectedTab === 'developer') {
    //   let eventCopy = [...event];
    //   let filterType = '';
    //   if (typeof this.selectedLevel === 'object' && this.selectedLevel !== null) {
    //     filterType = `${this.selectedLevel.emittedLevel}`;
    //   } else if (typeof this.selectedLevel === 'string') {
    //     filterType = `${this.selectedLevel}`;
    //   } else {
    //     filterType = '';
    //   }
    //   eventCopy[0].labelName = filterType;
    //   this.filterApplyData['hieararchy'] = this.findParentLevels(eventCopy[0], this.filterDataArr[this.selectedType]);
    // }

    if (!this.kanban) {
      if (this.selectedTab.toLocaleLowerCase() !== 'developer') {
        this.filterApplyData['ids'] = [
          ...new Set(event.map((proj) => proj.nodeId)),
        ];
      } else {
        this.filterApplyData['ids'] = [5];
        this.filterApplyData['selectedMap']['date'] = this.selectedDayType
          ? [this.selectedDayType]
          : ['Weeks'];
        this.selectedDateFilter = `${this.selectedDateValue} ${this.selectedDayType}`;
        this.service.setSelectedDateFilter(this.selectedDayType);
      }
    } else {
      this.filterApplyData['ids'] = [this.selectedDateValue];
      this.filterApplyData['startDate'] = '';
      this.filterApplyData['endDate'] = '';
      this.filterApplyData['selectedMap']['date'] = this.selectedDayType
        ? [this.selectedDayType]
        : ['Weeks'];
      this.filterApplyData['selectedMap']['release'] = [];
      if (this.squadLevel && this.squadLevel[0]) {
        this.filterApplyData['selectedMap'][
          this.squadLevel[0].hierarchyLevelId
        ] = [];
      }
    }

    if (this.selectedTab?.toLowerCase() === 'backlog') {
      this.filterApplyData['selectedMap']['sprint'] = [];
      if (this.filterDataArr[this.selectedType]['Sprint']) {
        this.filterApplyData['selectedMap']['sprint'].push(
          ...this.filterDataArr[this.selectedType]['Sprint']
            ?.filter(
              (x) =>
                x['parentId']?.includes(event[0].nodeId) &&
                x['sprintState']?.toLowerCase() == 'closed',
            )
            .map((de) => de.nodeId),
        );
      }
    }

    if (
      this.selectedTab?.toLowerCase() === 'iteration' ||
      this.selectedTab?.toLowerCase() === 'release'
    ) {
      this.additionalData = true;
      this.setSprintDetails(event);
    } else {
      this.additionalData = false;
    }

    this.filterApplyData['sprintIncluded'] =
      this.selectedTab?.toLowerCase() == 'iteration'
        ? ['CLOSED', 'ACTIVE']
        : ['CLOSED'];
    this.service.setSelectedMap(this.filterApplyData['selectedMap']);
    if (this.filterDataArr[this.selectedType]) {
      if (this.selectedTab.toLowerCase() !== 'developer') {
        this.checkForFilterApplyDataSelectedMap();
        if (this.selectedLevel) {
          if (typeof this.selectedLevel === 'string') {
            this.service.select(
              this.masterData,
              this.filterDataArr[this.selectedType][this.selectedLevel],
              this.filterApplyData,
              this.selectedTab,
              false,
              true,
              this.boardData['configDetails'],
              true,
              this.dashConfigData,
              this.selectedType,
              this.filterDataArr[this.selectedType],
            );
          } else {
            this.service.select(
              this.masterData,
              this.filterDataArr[this.selectedType][
                this.selectedLevel.emittedLevel
              ],
              this.filterApplyData,
              this.selectedTab,
              false,
              true,
              this.boardData['configDetails'],
              true,
              this.dashConfigData,
              this.selectedType,
              this.filterDataArr[this.selectedType],
            );
          }
        } else {
          this.service.select(
            this.masterData,
            this.filterDataArr[this.selectedType]['Project'],
            this.filterApplyData,
            this.selectedTab,
            false,
            true,
            this.boardData['configDetails'],
            true,
            this.dashConfigData,
            this.selectedType,
            this.filterDataArr[this.selectedType],
          );
        }
      } else {
        this.applyDateFilter();
      }
    }
  }

  findParentLevels(targetNode, hierarchy) {
    const parentMap = {};

    function findParent(nodeId, level) {
      for (const category in hierarchy) {
        for (const node of hierarchy[category]) {
          if (node.nodeId === nodeId) {
            parentMap[level] = node;
            if (node.parentId) {
              findParent(node.parentId, node.level - 1);
            }
            return;
          }
        }
      }
    }

    if (targetNode.parentId) {
      findParent(targetNode.parentId, targetNode.level - 1);
    }

    const levelDetails = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[this.selectedType];
    const result = {};
    Object.keys(parentMap).forEach((key) => {
      if (
        parentMap[key].labelName?.toLowerCase() === 'project' ||
        parentMap[key].labelName === ''
      ) {
        delete parentMap[key];
      }
    });
    Object.keys(parentMap).forEach((key) => {
      if (
        levelDetails.filter(
          (level) =>
            level.hierarchyLevelId.toLowerCase() ===
            parentMap[key].labelName.toLowerCase(),
        )[0]
      ) {
        result[
          levelDetails.filter(
            (level) =>
              level.hierarchyLevelId.toLowerCase() ===
              parentMap[key].labelName.toLowerCase(),
          )[0].hierarchyLevelName
        ] = parentMap[key];
      } else {
        alert();
      }
    });

    const sortedData = Object.entries(result)
      .sort(([, a], [, b]) => a['level'] - b['level']) // Sort by level
      .reduce((acc, [key, value]) => {
        acc[key] = value;
        return acc;
      }, {} as Record<string, any>);
    return sortedData;
  }

  arrayDeepCompare(a1, a2) {
    return (
      a1.length === a2.length &&
      a1.every((o, idx) =>
        typeof o !== 'string'
          ? this.helperService.deepEqual(o, a2[idx])
          : o === a2[idx],
      )
    );
  }

  /**
   * Sets the sprint details based on the provided event data, formatting start and end dates,
   * and updating the selected sprint and additional data flags.
   *
   * @param event - The event data containing sprint or release information.
   * @returns - This function does not return a value.
   */
  setSprintDetails(event) {
    const startDatePropName =
      this.selectedTab?.toLowerCase() === 'iteration'
        ? 'sprintStartDate'
        : 'releaseStartDate';
    const endDatePropName =
      this.selectedTab?.toLowerCase() === 'iteration'
        ? 'sprintEndDate'
        : 'releaseEndDate';
    const startDateFormatted = this.formatDate(event[0][startDatePropName]);
    const endDateFormatted = this.formatDate(event[0][endDatePropName]);
    this.combinedDate = `${startDateFormatted} - ${endDateFormatted}`;
    if (JSON.stringify(event[0]) !== '{}') {
      this.additionalData = true;
    } else {
      this.additionalData = false;
    }
    this.filterApplyData['ids'] = [
      ...new Set(event.map((item) => item.nodeId)),
    ];
    this.selectedSprint = event[0];
    this.service.setCurrentSelectedSprint(this.selectedSprint);
  }

  /**
   * Formats a given date string into a specific format: "DD MMM'YY".
   * If the input string is empty, returns 'N/A'.
   *
   * @param dateString - The date string to be formatted.
   * @returns A formatted date string or 'N/A' if the input is empty.
   */
  formatDate(dateString) {
    if (dateString !== '') {
      const date = new Date(dateString);
      const day = String(date.getUTCDate()).padStart(2, '0');
      const month = date.toLocaleString('en-US', {
        month: 'short',
        timeZone: 'UTC',
      });
      const year = String(date.getUTCFullYear()).slice(-2);
      return `${day} ${month}'${year}`;
    } else {
      return 'N/A';
    }
  }

  /**
   * Handles changes to additional filters based on the provided event.
   * Updates the filter application data and manages the state of selected filters.
   *
   * @param event - The event object containing filter changes.
   * @returns
   */
  handleAdditionalChange(event) {
    const level = Object.keys(event)[0];
    event = event[level];
    if (event && event?.length) {
      if (!this.previousFilterEvent['additional_level']) {
        this.previousFilterEvent['additional_level'] = {};
      }
      this.previousFilterEvent['additional_level'][event[0].labelName] = event;
    }
    if (!event?.length) {
      this.filterApplyData['selectedMap'][level] = [];
      delete this.previousFilterEvent['additional_level'][level];
      if (!Object.keys(this.previousFilterEvent['additional_level']).length) {
        this.handlePrimaryFilterChange(
          this.previousFilterEvent['primary_level']
            ? this.previousFilterEvent['primary_level']
            : [this.previousFilterEvent[0]],
        );
        return;
      }
    }
    this.compileGAData(event);
    this.filterApplyData['level'] = event[0].level;
    this.filterApplyData['label'] = event[0].labelName;
    this.filterApplyData['selectedMap'] = this.service.getSelectedMap();
    // if Additional Filters are selected
    if (this.filterApplyData['level'] <= 4) {
      return;
    }

    if (this.selectedTab?.toLowerCase() === 'backlog') {
      this.filterApplyData['selectedMap']['sprint'] = [];
      this.filterApplyData['selectedMap']['sprint']?.push(
        ...this.filterDataArr[this.selectedType]['sprint']
          ?.filter(
            (x) =>
              x['parentId']?.includes(event[0].nodeId) &&
              x['sprintState']?.toLowerCase() == 'closed',
          )
          .map((de) => de.nodeId),
      );
    } else {
      if (this.selectedTab?.toLowerCase() === 'iteration') {
        this.filterApplyData['selectedMap']['sprint'] = [];
        let sprints = this.filterDataArr[this.selectedType]['Sprint']?.filter(
          (x) => x['nodeId'] === event[0].parentId,
        );
        sprints = this.helperService.sortByField(sprints, [
          'sprintState',
          'sprintStartDate',
        ]);

        if (sprints.length) {
          this.filterApplyData['selectedMap']['sprint'].push(
            ...sprints.map((de) => de.nodeId),
          );
        }
      }
    }

    this.filterApplyData['ids'] = [
      ...new Set(event.map((item) => item.nodeId)),
    ];
    this.filterApplyData['selectedMap'][this.filterApplyData['label']] = [
      ...new Set(event.map((item) => item.nodeId)),
    ];
    let additionalFilterSelected;
    if (this.squadLevel && this.squadLevel?.length) {
      additionalFilterSelected =
        this.filterApplyData['label'] ===
          this.squadLevel[0]?.hierarchyLevelId ||
        this.filterApplyData['label'] === this.squadLevel[0]?.hierarchyLevelName
          ? true
          : false;
    }

    this.filterApplyData['sprintIncluded'] =
      this.selectedTab?.toLowerCase() == 'iteration'
        ? ['CLOSED', 'ACTIVE']
        : ['CLOSED'];
    // Promise.resolve(() => {
    if (this.filterApplyData['selectedMap']) {
      this.checkForFilterApplyDataSelectedMap();
      if (!this.selectedLevel) {
        this.service.select(
          this.masterData,
          this.filterDataArr[this.selectedType]['Project'],
          this.filterApplyData,
          this.selectedTab,
          additionalFilterSelected,
          true,
          this.boardData['configDetails'],
          true,
          this.dashConfigData,
          this.selectedType,
          this.filterDataArr[this.selectedType],
        );
        return;
      }
      if (typeof this.selectedLevel === 'string') {
        this.service.select(
          this.masterData,
          this.filterDataArr[this.selectedType][this.selectedLevel],
          this.filterApplyData,
          this.selectedTab,
          additionalFilterSelected,
          true,
          this.boardData['configDetails'],
          true,
          this.dashConfigData,
          this.selectedType,
          this.filterDataArr[this.selectedType],
        );
        return;
      }
      this.service.select(
        this.masterData,
        this.filterDataArr[this.selectedType][this.selectedLevel.emittedLevel],
        this.filterApplyData,
        this.selectedTab,
        additionalFilterSelected,
        true,
        this.boardData['configDetails'],
        true,
        this.dashConfigData,
        this.selectedType,
        this.filterDataArr[this.selectedType],
      );
      // });
    }
  }

  /**
   * Applies the selected date filter to the service and updates the filterApplyData object.
   * It handles the selection of date types and updates the relevant configurations based on the selected level.
   *
   * @param - This function does not take any parameters.
   * @returns - This function does not return a value.
   */
  applyDateFilter() {
    this.selectedDateFilter = `${this.selectedDateValue} ${this.selectedDayType}`;
    this.service.setSelectedDateRange(this.selectedDateFilter);
    this.service.setSelectedDateFilter(this.selectedDayType);
    this.toggleDateDropdown = false;
    if (this.filterApplyData && this.filterApplyData['selectedMap']) {
      this.filterApplyData['selectedMap']['date'] = [this.selectedDayType];
    } else {
      this.filterApplyData['selectedMap'] = {};
      this.filterApplyData['selectedMap']['date'] = [this.selectedDayType];
    }
    this.filterApplyData['ids'] = [this.selectedDateValue];
    if (this.filterDataArr[this.selectedType]) {
      if (this.selectedLevel) {
        if (typeof this.selectedLevel === 'string') {
          this.service.select(
            this.masterData,
            this.filterDataArr[this.selectedType][this.selectedLevel],
            this.filterApplyData,
            this.selectedTab,
            false,
            true,
            this.boardData['configDetails'],
            true,
            this.dashConfigData,
            this.selectedType,
            this.filterDataArr[this.selectedType],
          );
        } else {
          this.service.select(
            this.masterData,
            this.filterDataArr[this.selectedType][
              this.selectedLevel.emittedLevel.toLowerCase()
            ],
            this.filterApplyData,
            this.selectedTab,
            false,
            true,
            this.boardData['configDetails'],
            true,
            this.dashConfigData,
            this.selectedType,
            this.filterDataArr[this.selectedType],
          );
        }
      } else if (
        !this.parentFilterConfig ||
        !Object.keys(this.parentFilterConfig).length
      ) {
        this.service.select(
          this.masterData,
          this.filterDataArr[this.selectedType]['Project'],
          this.filterApplyData,
          this.selectedTab,
          false,
          true,
          this.boardData['configDetails'],
          true,
          this.dashConfigData,
          this.selectedType,
          this.filterDataArr[this.selectedType],
        );
      }
    }
  }

  closeDateFilterModel() {
    this.toggleDateDropdown = false;
  }

  /**
   * Populates additional filters based on the provided event data.
   * It processes the event to extract project IDs and updates the additionalFiltersArr accordingly.
   *
   * @param event - The event data, which can be a single object or an array of objects.
   * @returns - This function does not return a value.
   */
  populateAdditionalFilters(event) {
    this.additionalFiltersArr = [];
    if (!Array.isArray(event)) {
      event = [event];
    }
    if (event?.length && event[0]) {
      let selectedProjectIds;
      if (event[0].labelName?.toLowerCase() === 'project') {
        selectedProjectIds = [...new Set(event.map((item) => item.nodeId))];
      } else if (event[0] && typeof event[0] !== 'string') {
        selectedProjectIds = [...new Set(event.map((item) => item.parentId))];
      } else if (typeof event[0] === 'string') {
        selectedProjectIds = [...new Set(event)];
      }

      this.additionalFilterConfig?.forEach((addtnlFilter, index) => {
        this.additionalFiltersArr['filter' + (index + 1)] = [];

        const allFilters =
          this.filterDataArr[this.selectedType] &&
          this.filterDataArr[this.selectedType][
            this.getCorrectLevelMapping(addtnlFilter.defaultLevel.labelName)
          ]
            ? this.filterDataArr[this.selectedType][
                this.getCorrectLevelMapping(addtnlFilter.defaultLevel.labelName)
              ]
            : [];
        selectedProjectIds.forEach((nodeId) => {
          if (allFilters?.length) {
            this.additionalFiltersArr['filter' + (index + 1)].push(
              ...allFilters?.filter((filterItem) => {
                let parentId = '';
                const squadLevel =
                  this.additionalFilterLevelArr
                    .filter(
                      (x) =>
                        x.hierarchyLevelId !== 'sprint' &&
                        x.hierarchyLevelId !== 'release',
                    )
                    .map((x) => x.hierarchyLevelId)
                    .includes(addtnlFilter.defaultLevel.labelName) ||
                  this.additionalFilterLevelArr
                    .filter(
                      (x) =>
                        x.hierarchyLevelId !== 'sprint' &&
                        x.hierarchyLevelId !== 'release',
                    )
                    .map((x) => x.hierarchyLevelName)
                    .includes(addtnlFilter.defaultLevel.labelName);
                if (squadLevel && !this.kanban) {
                  this.squadLevel = this.additionalFilterLevelArr.filter(
                    (x) =>
                      x.hierarchyLevelId !== 'sprint' &&
                      x.hierarchyLevelId !== 'release',
                  );
                  if (
                    !this.squadLevel
                      .map((x) => x.hierarchyLevelId)
                      .includes(addtnlFilter.defaultLevel.labelName)
                  ) {
                    this.squadLevel = this.additionalFilterLevelArr.filter(
                      (x) =>
                        x.hierarchyLevelId !== 'sprint' &&
                        x.hierarchyLevelId !== 'release',
                    );
                  }
                  parentId = filterItem.parentId.substring(
                    filterItem.parentId.indexOf('_') + 1,
                    filterItem.parentId.length,
                  );
                } else {
                  parentId = filterItem.parentId;
                }
                return parentId === nodeId;
              }),
            );
          } else {
            this.additionalFiltersArr['filter' + (index + 1)] = [];
          }
        });

        // make arrays unique
        const uniqueIds = new Set();
        this.additionalFiltersArr['filter' + (index + 1)].forEach((element) => {
          uniqueIds.add(element.nodeId);
        });
        const uniqueIdsArr = Array.from(uniqueIds);
        const uniqueObjArr = [];
        for (const uniqueId of uniqueIdsArr) {
          const uniqueObj = this.sortRecordDesc(
            this.additionalFiltersArr['filter' + (index + 1)].filter(
              (f) => f.nodeId === uniqueId,
            ),
          )[0];
          uniqueObjArr.push({
            ...uniqueObj,
          });
          // continue;
        }
        this.additionalFiltersArr['filter' + (index + 1)] = uniqueObjArr;
      });
      if (this.selectedTab !== 'iteration') {
        this.additionalFiltersArr['filter1'] = this.additionalFiltersArr[
          'filter1'
        ]?.filter((f) => f.sprintState?.toUpperCase() === 'CLOSED');
      }
      this.service.setAdditionalFilters(this.additionalFiltersArr);
    }
  }

  /**
   * Retrieves the correct hierarchy level name based on the provided level.
   * It checks against predefined squad level IDs and names, returning the appropriate mapping.
   *
   * @param level - The level identifier or name to be mapped.
   * @returns string - The corresponding hierarchy level name or an empty string if not found.
   */
  getCorrectLevelMapping(level) {
    let correctLevel = '';
    const squadLevelIds = this.additionalFilterLevelArr
      .filter(
        (x) =>
          x.hierarchyLevelId !== 'sprint' && x.hierarchyLevelId !== 'release',
      )
      .map((x) => x.hierarchyLevelId);

    const squadLevelNames = this.additionalFilterLevelArr
      .filter(
        (x) =>
          x.hierarchyLevelId !== 'sprint' && x.hierarchyLevelId !== 'release',
      )
      .map((x) => x.hierarchyLevelName);

    if (!squadLevelIds.includes(level) && !squadLevelNames.includes(level)) {
      correctLevel = this.additionalFilterLevelArr.filter(
        (l) => l.hierarchyLevelId.toLowerCase() === level.toLowerCase(),
      )[0]?.hierarchyLevelName;
    } else {
      correctLevel = this.additionalFilterLevelArr.filter(
        (l) =>
          l.hierarchyLevelId.toLowerCase() === squadLevelIds[0].toLowerCase(),
      )[0]?.hierarchyLevelName;
      if (!correctLevel?.length) {
        correctLevel = this.additionalFilterLevelArr.filter(
          (l) =>
            l.hierarchyLevelId.toLowerCase() ===
            squadLevelNames[0].toLowerCase(),
        )[0]?.hierarchyLevelName;
      }
    }
    return correctLevel;
  }

  /**
   * Fetches processor trace logs for the currently selected project and updates the service with the log details.
   *
   * @returns - This function does not return a value.
   * @throws {Error} - Logs error to the console if the HTTP request fails.
   */
  getProcessorsTraceLogsForProject() {
    return new Promise((resolve, reject) => {
      this.httpService
        .getProcessorsTraceLogsForProject(
          this.service.getSelectedTrends()[0]?.basicProjectConfigId,
        )
        .subscribe(
          (response) => {
            if (response.success) {
              this.isAzureProect = response.data.find(
                (de) => de.processorName.toLowerCase() === 'azure',
              )
                ? true
                : false;
              this.service.setProcessorLogDetails(response.data);
              resolve(true);
            } else {
              this.messageService.add({
                severity: 'error',
                summary:
                  "Error in fetching processor's execution date. Please try after some time.",
              });
              reject('Operation failed.');
            }
          },
          (error) => {
            console.log(error);
            reject('Operation failed.');
          },
        );
    });
  }

  /**
   * Fetches the active iteration status for the selected sprint and updates the sync status.
   * It handles UI blocking, error messages, and data refresh based on the fetch results.
   *
   * @param - No parameters are accepted.
   * @returns - This function does not return a value.
   */
  fetchData() {
    this.blockUI = true;
    const sprintId = this.selectedSprint['nodeId'];
    const sprintState =
      this.selectedSprint['nodeId'] == sprintId
        ? this.selectedSprint['sprintState']
        : '';
    if (sprintState?.toLowerCase() === 'active') {
      this.lastSyncData = {
        fetchSuccessful: false,
        errorInFetch: false,
      };
      this.selectedProjectLastSyncStatus = '';
      this.httpService
        .getActiveIterationStatus({ sprintId })
        .subscribe((activeSprintStatus) => {
          this.displayModal = false;

          if (!activeSprintStatus['success']) {
            this.lastSyncData = {};
            return;
          }

          interval(3000)
            .pipe(
              switchMap(() =>
                this.httpService.getactiveIterationfetchStatus(sprintId),
              ),
              takeUntil(this.subject),
            )
            .pipe(
              tap((response) => {
                if (!response?.['success']) {
                  this.subject.next(true);
                  this.lastSyncData = {};
                  return;
                }

                this.selectedProjectLastSyncStatus = '';
                this.lastSyncData = response['data'];

                if (response['data']?.fetchSuccessful === true) {
                  this.blockUI = false;
                  this.selectedProjectLastSyncDate =
                    response['data'].lastSyncDateTime;
                  this.selectedProjectLastSyncStatus = 'SUCCESS';
                  this.handlePrimaryFilterChange(this.previousFilterEvent);
                  this.lastSyncData = {};
                  this.messageService.add({
                    severity: 'success',
                    summary: 'Refreshing data',
                  });
                  this.subject.next(true);
                } else if (response['data']?.errorInFetch) {
                  this.blockUI = false;
                  this.selectedProjectLastSyncDate =
                    response['data'].lastSyncDateTime;
                  this.selectedProjectLastSyncStatus = 'FAILURE';
                  this.messageService.add({
                    severity: 'error',
                    summary: 'Error in syncing data.',
                  });
                  this.subject.next(false);
                  this.lastSyncData = {};
                  return;
                }
              }),
              catchError((error) => {
                this.blockUI = false;
                this.messageService.add({
                  severity: 'error',
                  summary: 'Error in syncing data. Please try after some time.',
                });
                this.subject.next(false);
                this.lastSyncData = {};
                return of();
              }),
            )
            .subscribe();
        });
    }
  }

  /**
   * Compiles Google Analytics data from the provided filter array, transforming it into a structured format.
   *
   * @param selectedFilterArray - An object containing filter data, which may include 'additional_level' or 'primary_level'.
   * @returns void - This function does not return a value.
   * @throws None - This function does not throw exceptions.
   */
  compileGAData(selectedFilterArray) {
    if (selectedFilterArray && selectedFilterArray['additional_level']) {
      selectedFilterArray =
        selectedFilterArray['additional_level'][
          Object.keys(selectedFilterArray['additional_level'])[0]
        ];
    } else if (selectedFilterArray['primary_level']) {
      selectedFilterArray = selectedFilterArray['primary_level'];
    } else if (!selectedFilterArray || !Array.isArray(selectedFilterArray)) {
      return;
    }
    const gaArray = selectedFilterArray.map((item) => {
      const catArr = [
        'category1',
        'category2',
        'category3',
        'category4',
        'category5',
        'category6',
      ];

      let obj = {};
      const isPathAnArray = Array.isArray(item?.path);
      let pathArr = [];
      if (isPathAnArray) {
        pathArr = item?.path[0]?.split('###');
      } else {
        pathArr = item?.path?.split('###');
      }
      const pathData = {};
      pathArr = pathArr?.reverse();
      pathArr?.forEach((y, i) => {
        const selected = this.filterApiData?.filter((x) => x.nodeId == y)[0];
        pathData[catArr[i]] = selected?.nodeName;
      });
      obj = {
        id: item.nodeId,
        name: item.nodeName,
        level: item.labelName,
        ...pathData,
      };
      return obj;
    });
    this.analytics.setProjectData(gaArray);
  }

  /**
   * Toggles the visibility of the dropdown menu.
   * If the overlay is visible, it closes the menu.
   *
   * @param event - The event that triggered the toggle action.
   * @returns void
   * @throws None
   */
  toggleShowHideMenu(event) {
    if (this.showHideDdn?.overlayVisible) {
      this.showHideDdn.close(event);
    } else {
      this.showHideDdn.show();
    }
  }

  /**
   * Toggles the visibility of KPIs based on the selected tab and type,
   * updates the dashboard configuration, and submits the changes to the server.
   *
   * @param - No parameters are accepted.
   * @returns - The function does not return a value.
   * @throws {Error} - Throws an error if the HTTP request fails or if saving the configuration is unsuccessful.
   */
  showHideKPIs() {
    const kpiArray = this.dashConfigData[this.selectedType].concat(
      this.dashConfigData['others'],
    );
    let enabledKPIs = [];
    this.assignUserNameForKpiData();
    for (let i = 0; i < kpiArray.length; i++) {
      if (
        kpiArray[i].boardSlug.toLowerCase() == this.selectedTab.toLowerCase()
      ) {
        if (this.dashConfigData[this.selectedType][i]) {
          enabledKPIs = this.findEnabledKPIs(
            this.dashConfigData[this.selectedType][i]['kpis'],
            this.masterDataCopy['kpiList'],
          );
          this.dashConfigData[this.selectedType][i]['kpis'] = JSON.parse(
            JSON.stringify(this.masterDataCopy['kpiList']),
          );
        } else {
          enabledKPIs = this.findEnabledKPIs(
            this.dashConfigData['others'].filter(
              (board) => board.boardSlug === this.selectedTab,
            )[0]['kpis'],
            this.masterDataCopy['kpiList'],
          );
          this.dashConfigData['others'].filter(
            (board) => board.boardSlug === this.selectedTab,
          )[0]['kpis'] = JSON.parse(
            JSON.stringify(this.masterDataCopy['kpiList']),
          );
          break;
        }
      }
    }

    const obj = Object.assign({}, this.dashConfigData);
    delete obj['configDetails'];
    delete obj['enabledKPIs'];

    let copyObj = JSON.parse(JSON.stringify(obj));
    copyObj = this.showHideDataManipulationFORBEOnly(copyObj);
    this.httpService
      .submitShowHideOnDashboard(copyObj)
      .pipe(
        tap((response) => {
          if (response.success === true) {
            this.messageService.add({
              severity: 'success',
              summary: 'Successfully Saved',
              detail: '',
            });
            if (enabledKPIs?.length) {
              this.service.setDashConfigData(
                this.dashConfigData,
                true,
                enabledKPIs,
              );
            } else {
              this.service.setDashConfigData(this.dashConfigData);
            }
          } else {
            this.messageService.add({
              severity: 'error',
              summary: 'Error in Saving Configuraion',
            });
          }
        }),
        catchError((error) => {
          this.messageService.add({
            severity: 'error',
            summary: 'Error in saving kpis. Please try after some time.',
          });
          return of();
        }),
      )
      .subscribe();
  }

  findEnabledKPIs(previousDashConfig, newMasterData) {
    const result = [];
    previousDashConfig.forEach((element, index) => {
      if (!element.isEnabled && newMasterData[index]?.isEnabled) {
        result.push(newMasterData[index]);
      }
    });
    return result;
  }

  assignUserNameForKpiData() {
    delete this.masterDataCopy['kpiList'].id;
    this.masterDataCopy['kpiList'] = this.masterDataCopy['kpiList'].map(
      (element) => {
        delete element?.kpiDetail?.id;
        return {
          kpiId: element.kpiId,
          kpiName: element.kpiName,
          isEnabled: element.isEnabled,
          shown: element.shown,
          order: element.order,
          kpiDetail: element.kpiDetail,
        };
      },
    );
    this.dashConfigData['username'] =
      this.service.getCurrentUserDetails('user_name');
  }

  setSelectAll(bool?, option?) {
    if (option) {
      const optionIndex = this.masterDataCopy['kpiList'].findIndex(
        (kpi) => kpi.kpiId === option.kpiId,
      );
      this.masterDataCopy['kpiList'][optionIndex].isEnabled = bool;
    }
    const visibleKPIs = this.masterDataCopy['kpiList'].filter(
      (kpi) => kpi.isEnabled,
    );
    if (visibleKPIs.length < this.masterDataCopy['kpiList'].length) {
      this.showHideSelectAll = false;
    } else if (visibleKPIs.length === this.masterDataCopy['kpiList'].length) {
      this.showHideSelectAll = true;
    }
  }

  /**
   * Toggles the 'isEnabled' property of each element in the 'kpiList' based on the 'showHideSelectAll' flag.
   * @param No parameters are accepted.
   * @returns This function does not return a value.
   * @throws {none} This function does not throw any exceptions.
   */
  showHideSelectAllApply() {
    this.masterDataCopy['kpiList'].forEach((element) => {
      element.isEnabled = this.showHideSelectAll;
    });

    this.masterDataCopy['kpiList'] = [...this.masterDataCopy['kpiList']];
  }

  onSelectAllToggle(event: any): void {
    event.originalEvent.stopPropagation();
    this.showHideSelectAllApply();
    this.disableShowHideApply = false;
  }

  /**
   * Toggles the visibility of the chart based on the provided value.
   * Updates the service to reflect the current view state.
   *
   * @param val - A boolean indicating whether to show the chart (true) or not (false).
   * @returns void
   * @throws None
   */
  showChartToggle(val) {
    this.showChart = val;
    this.service.setShowTableView(this.showChart);
  }

  removeUndefinedProperties(obj) {
    for (const key in obj) {
      if (obj[key] === undefined) {
        delete obj[key];
      }
    }
    return obj;
  }

  copyUrlToClipboard(event: Event) {
    event.stopPropagation();
    const url = window.location.href; // Get the current URL
    const queryParams = new URLSearchParams(url.split('?')[1]);
    const stateFilters = queryParams.get('stateFilters');
    const kpiFilters = queryParams.get('kpiFilters');
    const selectedTypeParam = queryParams.get('selectedType');
    const payload = {
      longStateFiltersString: stateFilters || '',
      longKPIFiltersString: kpiFilters || '',
    };
    this.httpService.handleUrlShortener(payload).subscribe((response: any) => {
      const shortStateFilterString = response.data.shortStateFiltersString;
      const shortKPIFilterString = response.data.shortKPIFilterString;
      const shortUrl = `${
        url.split('?')[0]
      }?stateFilters=${shortStateFilterString}&kpiFilters=${shortKPIFilterString}&selectedTab=${
        this.selectedTab
      }&selectedType=${selectedTypeParam}`;
      navigator.clipboard
        .writeText(shortUrl)
        .then(() => {
          this.showSuccess();
        })
        .catch((err) => {
          console.error('Failed to copy URL: ', err);
        });
    });
  }

  showSuccess() {
    this.buttonStyleClass = 'success';
    this.isSuccess = true;
    this.messageService.add({
      severity: 'success',
      summary: 'URL copied!',
    });

    setTimeout(() => {
      this.resetButton();
    }, 1500);
  }

  resetButton() {
    this.buttonStyleClass = 'default';
    this.isSuccess = false;
  }

  checkForFilterApplyDataSelectedMap() {
    const levelDetails = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[this.selectedType];
    const hasProject = this.filterApplyData['selectedMap'].project?.length;

    Object.keys(this.filterApplyData['selectedMap']).forEach((key) => {
      if (
        this.filterApplyData['selectedMap'][key]?.length > 0 &&
        key === 'sprint' &&
        !hasProject
      ) {
        const sprints =
          this.filterDataArr[this.selectedType][
            levelDetails.filter((x) => x.hierarchyLevelId === 'sprint')[0]
              .hierarchyLevelName
          ];
        const selectedSprints = sprints.filter((sprint) =>
          this.filterApplyData['selectedMap'][key].some(
            (selectedId) => sprint.nodeId === selectedId,
          ),
        );

        const projects =
          this.filterDataArr[this.selectedType][
            levelDetails.filter((x) => x.hierarchyLevelId === 'project')[0]
              .hierarchyLevelName
          ];
        const selectedProjects = projects.filter((project) =>
          selectedSprints.some((sprint) => project.nodeId === sprint.parentId),
        );

        this.filterApplyData['selectedMap']['project'] = selectedProjects.map(
          (project) => project.nodeId,
        );
        this.filterApplyData['selectedMap']['sprint'] = selectedSprints.map(
          (sprint) => sprint.nodeId,
        );
      } else if (
        this.filterApplyData['selectedMap'][key]?.length > 0 &&
        this.squadLevel &&
        key === this.squadLevel[0].hierarchyLevelId &&
        !hasProject
      ) {
        const squads =
          this.filterDataArr[this.selectedType][
            levelDetails.filter((x) => x.hierarchyLevelId === 'sqd')[0]
              .hierarchyLevelName
          ];
        const selectedSquad = squads.filter(
          (x) => x.nodeId === this.filterApplyData['selectedMap'][key][0],
        );

        const sprints =
          this.filterDataArr[this.selectedType][
            levelDetails.filter((x) => x.hierarchyLevelId === 'sprint')[0]
              .hierarchyLevelName
          ];
        const selectedSprints = sprints.filter(
          (x) => x.nodeId === selectedSquad[0].parentId,
        );

        const projects =
          this.filterDataArr[this.selectedType][
            levelDetails.filter((x) => x.hierarchyLevelId === 'project')[0]
              .hierarchyLevelName
          ];
        const selectedProject = projects.filter(
          (x) => x.nodeId === selectedSprints[0].parentId,
        );

        this.filterApplyData['selectedMap']['project'] = [
          selectedProject[0].nodeId,
        ];
        // this.filterApplyData['selectedMap']['sprint'] = [selectedSprints[0].nodeId];
      }
    });
  }

  sortRecordDesc(data) {
    return data.sort((a, b) => {
      const numA = parseInt(a.parentId.split('_')[0], 10);
      const numB = parseInt(b.parentId.split('_')[0], 10);
      return numB - numA;
    });
  }

  showHideDataManipulationFORBEOnly(obj) {
    const currentTabAllKPis = JSON.parse(
      JSON.stringify(
        this.dashConfigDataDeepCopyBackup[this.selectedType].filter(
          (board) => board.boardSlug === this.selectedTab,
        )[0]['kpis'],
      ),
    );
    for (const key in obj) {
      const current = obj[key];
      if (Array.isArray(current)) {
        current.forEach((board) => {
          if (board.boardSlug === this.selectedTab) {
            const enabledKPIID = [];
            this.masterDataCopy['kpiList'].forEach((kpiD) =>
              enabledKPIID.push(kpiD.kpiId),
            );
            currentTabAllKPis.forEach((element) => {
              if (!enabledKPIID.includes(element.kpiId)) {
                board['kpis'].push(element);
              }
            });
          }
          board['kpis'].forEach((kpiDetails) => {
            kpiDetails.shown = true;
          });
        });
      }
    }
    return obj;
  }

  toggleSprintGoals() {
    this.showSprintGoalsPanel = !this.showSprintGoalsPanel;
    this.service.updateSprintGoalFlag(this.showSprintGoalsPanel);
  }

  getBgClass() {
    return this.showSprintGoalsPanel ? 'icon-apply' : 'icon-not-active';
  }

  onRefreshDialogShow() {
    // Ensure first button (Cancel) gets focus when dialog opens
    setTimeout(() => {
      const dialogButtons = document.querySelectorAll(
        '.ui-dialog-buttonpane button',
      );
      if (dialogButtons.length > 0) {
        (dialogButtons[0] as HTMLButtonElement).focus();
      }
    });
  }

  isSprintGoalsHidden(): boolean {
    if (
      !this.kanban &&
      ['my-knowhow', 'speed', 'quality'].includes(
        this.selectedTab?.toLocaleLowerCase(),
      )
    ) {
      return true;
    } else {
      return false;
    }
  }

  extractUserConfig(data: any) {
    const allGroupKpiOptions = this.helperService.getGroupedKpiOptions(data);
    this.groupedKpiOptions = allGroupKpiOptions.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) => item.value.boardSlug !== 'my-knowhow',
      ),
    }));
  }

  debouncedFilterKpis = this.helperService.debounce(async (event: any) => {
    event.query = event.query.replace(/[^a-zA-Z0-9\s]/g, '');
    // (event.target as HTMLInputElement).value = event.query;

    const query = event.query.toLowerCase();

    this.filteredKpis = this.groupedKpiOptions
      .map((group) => ({
        ...group,
        items: group.items.filter((item) =>
          item.label.toLowerCase().includes(query),
        ),
      }))
      .filter((group) => group.items.length > 0);

    if (this.filteredKpis.length === 0) {
      if (this.kpiSearchCache[query]) {
        // Use cached results if available
        this.filteredKpis = this.kpiSearchCache[query];
        this.cdr.detectChanges();
        this.showAutoCompleteDropdown();
      } else {
        this.isSearchingKPI = true;
        try {
          const res = await this.httpService.aiKpiSearch(query).toPromise();
          if (res['kpis'].length !== 0) {
            this.filteredKpis = this.groupedKpiOptions
              .map((group) => ({
                ...group,
                items: group.items.filter((item) =>
                  res['kpis'].includes(item.value.kpiId),
                ),
              }))
              .filter((group) => group.items.length > 0);

            // Cache the results
            this.kpiSearchCache[query] = this.filteredKpis;

            // Force change detection and show dropdown
            this.cdr.detectChanges();
            this.showAutoCompleteDropdown();
          } else {
            this.isSearchingKPI = false;
            this.messageService.add({
              severity: 'error',
              summary: res.message,
            });
          }
        } catch (error) {
          console.error('AI search failed:', error);
          this.messageService.add({
            severity: 'error',
            summary: error.message,
          });
          this.isSearchingKPI = false;
        }
      }
    }
  }, 2000);

  onKpiSearch(event) {
    const selectedSource = event.value.value.source;
    this.onKPISearch.emit(event);
    if (this.selectedType !== selectedSource) {
      setTimeout(() => {
        this.setSelectedType(selectedSource);
      }, 1000);
    }
  }

  showAutoCompleteDropdown() {
    setTimeout(() => {
      if (this.autoComplete && this.filteredKpis.length > 0) {
        // --- Remove focus after HTTP response
        const inputEl =
          this.autoComplete.el.nativeElement.querySelector('input');
        if (inputEl) {
          inputEl.blur();
        }

        this.autoComplete.show();
        // --- Fallback if autoComplete.show() do not work
        if (!this.autoComplete.overlayVisible) {
          this.autoComplete.overlayVisible = true;
          this.autoComplete.onShow.emit();
        }
        this.isSearchingKPI = false;
      }
    }, 10);
  }

  handleInputChange(event) {
    const input = (event.target as HTMLInputElement).value;
    this.selectedKPI = input;
    this.debouncedFilterKpis(event);
  }

  removeSearchQuery() {
    this.selectedKPI = '';
    this.service.updateValue('');
  }
}
