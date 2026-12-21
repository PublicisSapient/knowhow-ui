/*******************************************************************************
 * Copyright 2014 CapitalOne, LLC.
 * Further development Copyright 2022 Sapient Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *    http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 ******************************************************************************/

import { Component, OnInit, QueryList, ViewChildren } from '@angular/core';
import {
  UntypedFormBuilder,
  UntypedFormGroup,
  UntypedFormControl,
  Validators,
} from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { MessageService, ConfirmationService } from 'primeng/api';
import { HttpService } from '../../../services/http.service';
import { SharedService } from '../../../services/shared.service';
import { GetAuthorizationService } from '../../../services/get-authorization.service';
import { KeyValue } from '@angular/common';
import { catchError, tap } from 'rxjs/operators';
import { of } from 'rxjs';
declare const require: any;

@Component({
  selector: 'app-jira-config',
  templateUrl: './jira-config.component.html',
  styleUrls: [
    '../field-mapping/field-mapping.component.css',
    './jira-config.component.css',
  ],
})
export class JiraConfigComponent implements OnInit {
  toolForm: UntypedFormGroup;
  toolFormObj: any;
  formTitle = '';
  connections: any;
  connectionTableCols: any[];
  configuredToolTableCols: any[];
  selectedConnection: any;
  queryEnabled = false;
  boardsData: any[];
  teamData: any[];
  filteredTeam: any[];
  filteredBoards: any[];
  submitted = false;
  selectedProject: any;
  selectedToolConfig: any;
  formTemplate: any;
  urlParam = '';
  configuredTools: any[];
  isEdit = false;
  loading = false;
  disableSave = false;
  versionList: any[] = [];
  sonarVersionFinalList: any[] = [];
  sonarVersionList: any[] = [];
  sonarCloudVersionList: any[] = [];
  connectionType: any[] = ['Sonar Server', 'Sonar Cloud'];
  selectedConnectionType = '';
  branchList: any[] = [];
  projectKeyList: any[] = [];
  disableBranchDropDown = false;
  bambooProjectDataFromAPI: any[] = [];
  bambooBranchDataFromAPI: any[] = [];
  bambooBranchList: any[] = [];
  bambooPlanList: any[] = [];
  bambooPlanKeyForSelectedPlan = '';
  selectedBambooBranchKey: string;
  disableOrganizationKey = false;
  singleToolAllowed: any[] = ['Jira', 'Zephyr', 'Azure', 'JiraTest'];
  jenkinsJobNameList: any[] = [];
  azurePipelineList: any[] = [];
  azurePipelineResponseList: any[] = [];
  jobType: any[] = [
    {
      name: 'Build',
      code: 'Build',
    },
    {
      name: 'Deploy',
      code: 'Deploy',
    },
  ];
  showControls = true;
  deploymentProjectList: any[] = [];
  selectedDeploymentProject: any;
  azurePipelineApiVersion = '6.0';
  isLoading = false;
  testCaseIdentification: any = [
    {
      name: 'Select',
      code: '',
    },
    {
      name: 'CustomField',
      code: 'CustomField',
    },
    {
      name: 'Labels',
      code: 'Labels',
    },
  ];

  jiraTemplate: any[];
  gitActionWorkflowNameList: any[];
  cloudEnv: any;
  isGitlabToolFieldEnabled: boolean;
  isConfigureTool = false;
  showAddNewBtn = true;
  jiraConfigurationTypeOptions;
  jiraQueryEnabled = true;
  activeIndex: number = 0;
  repositryValuesArray: any = [];
  currentFormElement: any;
  branchAndRepoDropdown: any = [];
  branchListItems: any = [];
  slingshotProject: { id: string; name: string; giturl: string }[] = [];
  private slingshotOptionsCache: {
    projects: any[];
    tools: any[];
    result: any[];
  };
  filterText: any;
  selected = [1];
  originalConfigTools = [];
  scmTools = [
    'Bitbucket',
    'GitLab',
    'GitHub',
    'AzureRepository',
    'Jenkins',
    'Sonar',
    'AzurePipeline',
    'GitHubAction',
    'ArgoCD',
  ];
  constructor(
    private readonly formBuilder: UntypedFormBuilder,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
    public http: HttpService,
    private readonly sharedService: SharedService,
    private readonly messenger: MessageService,
    private readonly getAuthorizationService: GetAuthorizationService,
    private readonly confirmationService: ConfirmationService,
  ) {}

  ngOnInit(): void {
    this.selectedProject = this.sharedService.getSelectedProject();

    const selectedType =
      this.selectedProject?.type !== 'Scrum' ? 'kanban' : 'scrum';
    const levelDetails = JSON.parse(
      localStorage.getItem('completeHierarchyData'),
    )[selectedType]?.map((x) => ({
      id: x['hierarchyLevelId'],
      name: x['hierarchyLevelName'],
    }));

    Object.keys(this.selectedProject)?.forEach((key) => {
      if (levelDetails.map((x) => x.id).includes(key)) {
        const propertyName = levelDetails.filter((x) => x.id === key)[0].name;
        this.selectedProject[propertyName] = this.selectedProject[key];
        delete this.selectedProject[key];
      }
    });

    this.isGitlabToolFieldEnabled =
      this.sharedService.getGlobalConfigData()?.gitlabToolFieldFlag;
    if (!this.selectedProject) {
      this.router.navigate(['./dashboard/Config/ProjectList']);
    }

    this.route.queryParams.subscribe((params) => {
      if (params['toolName']) {
        this.urlParam = params['toolName'];
        // get pre-configured tool data
        if (
          this.sharedService.getSelectedToolConfig() &&
          this.sharedService.getSelectedToolConfig().length
        ) {
          this.selectedToolConfig = this.sharedService
            .getSelectedToolConfig()
            .filter((toolConfig) => toolConfig.toolName === this.urlParam);
        }
        this.getConnectionList(this.urlParam);
        this.initializeFields(this.urlParam);

        if (this.isGitlabToolFieldEnabled) {
          this.showFormElements(['gitLabID']);
        } else {
          this.hideFormElements(['gitLabID']);
        }
        this.getJiraConfigurationType();
        this.getJiraTemplate();
      } else {
        this.router.navigate(['./dashboard/Config/ProjectList']);
      }
    });

    this.disableSave = this.getAuthorizationService.checkIfViewer(
      this.selectedProject,
    );

    this.http
      .getSonarVersionList()
      .pipe(
        tap((data) => {
          if (this.urlParam !== 'Sonar') {
            return;
          }

          try {
            if (data.success) {
              this.versionList = [...data.data];

              data.data.forEach((el) => {
                if (el.type === 'Sonar Server') {
                  el.versions.forEach((version) =>
                    this.sonarVersionList.push(version),
                  );
                } else if (el.type === 'Sonar Cloud') {
                  el.versions.forEach((version) =>
                    this.sonarCloudVersionList.push(version),
                  );
                }
              });

              if (this.selectedToolConfig?.length > 0) {
                this.updateSonarConnectionTypeAndVersionList(
                  this.selectedToolConfig[0].cloudEnv,
                );
              }
            } else {
              this.messenger.add({
                severity: 'error',
                summary: 'Some error occurred. Please try again later.',
              });
            }
          } catch (error: any) {
            this.messenger.add({
              severity: 'error',
              summary: error.message,
            });
          }
        }),
        catchError((err) => {
          console.log(err);
          this.messenger.add({
            severity: 'error',
            summary: err.error?.message || 'Unknown error occurred',
          });
          return of();
        }),
      )
      .subscribe();
    const branchControl = this.toolForm.get('branch');

    if (!this.toolForm.get('Repository')?.value) {
      branchControl?.disable();
    }

    this.toolForm.get('Repository')?.valueChanges.subscribe((repos) => {
      if (repos && Object.keys(repos).length > 0) {
        branchControl?.enable();
      } else {
        branchControl?.disable();
        branchControl?.reset();
      }
    });

    this.toolForm?.get('branch')?.valueChanges.subscribe((branchValue) => {
      if (!branchValue) {
        if (this.currentFormElement) {
          this.currentFormElement.branchList = [];
        }
      }
    });
  }

  @ViewChildren('repoMultiSelect') repoMultiSelectList!: QueryList<any>;
  ngAfterViewChecked() {
    this.repoMultiSelectList.forEach((ms) => {
      const input: HTMLInputElement = ms?.filterInputChild?.nativeElement;
      if (input && !input.dataset.listenerAdded) {
        input.dataset.listenerAdded = 'true';
        input.addEventListener('keydown', (e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            const value = input.value.trim();
            this.addRepositoryIfNotExists(value);
            input.value = '';
          }
        });
      }
    });
  }

  get showConfiguredToolFilters(): boolean {
    return this.scmTools.includes(this.urlParam);
  }

  addRepositoryIfNotExists(value: string) {
    if (!value) {
      return;
    }
    const exists = this.branchListItems.some(
      (item) => item.branchName.toLowerCase() === value.toLowerCase(),
    );

    if (!exists) {
      const newItem = {
        branchName: value,
        lastUpdatedTimestamp: Date.now(),
      };

      this.branchListItems = [...this.branchListItems, newItem];

      const currentSelected = this.toolForm.get('branch')?.value || [];
      this.toolForm
        .get('branch')
        ?.setValue([...currentSelected, newItem.branchName]);

      this.currentFormElement.branchList.push(newItem);

      this.repoMultiSelectList?.forEach((ms) => {
        ms.filterValue = '';
      });
    }
  }

  onFilter(event: any) {}

  get isBranchDisabled(): boolean {
    const repo = this.toolForm?.get('Repository')?.value;
    if (!repo) {
      return true;
    }
    return !(repo && repo.length > 0);
  }

  canAddRepository(): boolean {
    const repo = this.toolForm?.get('Repository')?.value?.toString().trim();
    const branches = this.toolForm?.get('branch')?.value;

    if (!repo) {
      return false;
    }

    return (
      Array.isArray(branches) && branches.some((b) => b?.toString().trim())
    );
  }

  getPlansForBamboo(connectionId) {
    if (connectionId) {
      this.bambooPlanList = [];
      this.showLoadingOnFormElement('planName');
      this.http.getPlansForBamboo(connectionId).subscribe((data) => {
        if (data.success && data?.data?.length > 0) {
          this.bambooProjectDataFromAPI = [...data.data];
          this.bambooPlanList = [...this.bambooProjectDataFromAPI].map(
            (item) => ({ planName: item.projectAndPlanName }),
          );
          this.bambooPlanList = this.bambooPlanList.map((element) => ({
            name: element.planName,
            code: element.planName,
          }));
          this.hideLoadingOnFormElement('planName');
        } else {
          this.bambooPlanList = [];
          this.toolForm?.controls['planKey'].setValue('');
          this.toolForm?.controls['branchKey'].setValue('');
          this.bambooBranchList = [];
          this.hideLoadingOnFormElement('planName');
          if (this.toolForm?.controls['jobType'].value === 'Build') {
            this.messenger.add({
              severity: 'error',
              summary: data.message,
            });
          }
        }
      });
    }
  }

  getDeploymentProjects(connectionId) {
    if (!connectionId) {
      return;
    }

    const self = this;
    this.showLoadingOnFormElement('deploymentProject');

    this.http
      .getDeploymentProjectsForBamboo(connectionId)
      .subscribe((response) => {
        try {
          if (response.success) {
            self.deploymentProjectList = response.data.map((element) => ({
              name: element.deploymentProjectName,
              code: element.deploymentProjectId,
            }));
          } else {
            self.deploymentProjectList = [];
            if (
              this.toolForm.controls['jobType'].value &&
              this.toolForm.controls['jobType'].value.name === 'Deploy'
            ) {
              self.messenger.add({
                severity: 'error',
                summary: response.message,
              });
            }
          }
          this.hideLoadingOnFormElement('deploymentProject');
        } catch (error) {
          self.deploymentProjectList = [];
          if (
            this.toolForm?.controls['jobType'].value &&
            this.toolForm?.controls['jobType'].value.name === 'Deploy'
          ) {
            self.messenger.add({
              severity: 'error',
              summary: error.message,
            });
          }
          this.hideLoadingOnFormElement('deploymentProject');
        }
      });
  }

  getJenkinsJobNames(connectionId) {
    this.showLoadingOnFormElement('jobName');
    this.http
      .getJenkinsJobNameList(connectionId)
      .pipe(
        tap((data) => {
          try {
            if (data.success) {
              this.jenkinsJobNameList = [];
              data.data.forEach((element) => {
                this.jenkinsJobNameList.push({
                  name: element,
                  code: element,
                });
              });
            } else {
              this.jenkinsJobNameList = [];
              this.messenger.add({
                severity: 'error',
                summary: data.message,
              });
            }
            this.hideLoadingOnFormElement('jobName');
          } catch (error: any) {
            console.log('getJenkinsJobNames in catch block ', error);
            this.jenkinsJobNameList = [];
            this.hideLoadingOnFormElement('jobName');
            this.messenger.add({
              severity: 'error',
              summary: error.message,
            });
          }
        }),
        catchError((err) => {
          this.jenkinsJobNameList = [];
          this.hideLoadingOnFormElement('jobName');
          this.messenger.add({
            severity: 'error',
            summary: err?.error?.message ? err.error.message : err?.statusText,
          });
          return of();
        }),
      )
      .subscribe();
  }

  onConnectionSelect(connection: any) {
    const connectionId = connection.id;
    if (this.urlParam === 'Bamboo') {
      this.getPlansForBamboo(connectionId);
      this.getDeploymentProjects(connectionId);
    }

    if (this.urlParam === 'Jenkins') {
      this.getJenkinsJobNames(connectionId);
    }

    if (this.urlParam === 'Sonar') {
      this.cloudEnv = connection.cloudEnv;
      this.tool['gitLabSdmID'].setValue('');
      this.tool['apiVersion'].enable();
      this.tool['projectKey'].enable();
      this.clearSonarForm();
      this.updateSonarConnectionTypeAndVersionList(connection.cloudEnv);
      this.enableDisableOrganizationKey(connection.cloudEnv);
    }

    if (this.urlParam === 'AzurePipeline') {
      if (this.tool['jobType'].value.name === 'Build') {
        this.getAzureBuildPipelines(this.selectedConnection);
      } else if (this.tool['jobType'].value.name === 'Deploy') {
        this.getAzureReleasePipelines(this.selectedConnection);
      }
    }

    if (this.urlParam === 'Jira') {
      this.isLoading = false;
    }
    if (
      this.urlParam === 'Bitbucket' ||
      this.urlParam === 'AzureRepository' ||
      this.urlParam === 'GitLab' ||
      this.urlParam === 'GitHub'
    ) {
      this.loadScmRepos(connectionId);
    }

    if (this.urlParam === 'GitHubAction') {
      this.gitActionWorkflowNameList = [];
      this.toolForm.get('repositoryName').reset();
      this.toolForm.get('workflowID').reset();
    }

    if (this.urlParam === 'Azure') {
      this.toolForm.get('team').reset();
      this.fetchTeams(this);
      this.isLoading = false;
    }

    if (this.urlParam === 'Slingshot') {
      this.fetchProjects(connectionId);
    }
  }

  enableDisableOrganizationKey(cloudEnv) {
    if (cloudEnv) {
      this.tool['organizationKey'].enable();
    } else {
      this.tool['organizationKey'].disable();
    }
  }

  clearSonarForm() {
    this.tool['organizationKey'].setValue('');
    this.tool['apiVersion'].setValue('');
    this.tool['projectKey'].setValue('');
    this.tool['branch'].setValue('');
  }

  updateSonarConnectionTypeAndVersionList(cloudEnv) {
    if (cloudEnv) {
      this.selectedConnectionType = 'Sonar Cloud';
      this.sonarVersionFinalList = [];
      this.sonarCloudVersionList.forEach((element) => {
        this.sonarVersionFinalList.push({
          name: element,
          code: element,
        });
      });
    } else {
      this.selectedConnectionType = 'Sonar Server';
      this.sonarVersionFinalList = [];
      this.sonarVersionList.forEach((element) => {
        this.sonarVersionFinalList.push({
          name: element,
          code: element,
        });
      });
    }
  }

  getOptionList(id: any) {
    // TODO: refactor needed here
    if (id === 'env') {
      return this.connectionType;
    } else if (id === 'apiVersion') {
      return this.sonarVersionFinalList;
    } else if (id === 'projectKey') {
      return this.projectKeyList;
    } else if (id === 'branch') {
      return this.branchList;
    } else if (id === 'planName') {
      return this.bambooPlanList;
    } else if (id === 'branchName') {
      return this.bambooBranchList;
    } else if (id === 'jobName') {
      return this.jenkinsJobNameList;
    } else if (id === 'azurePipelineName') {
      return this.azurePipelineList;
    } else if (id === 'jobType') {
      return this.jobType;
    } else if (id === 'deploymentProject') {
      return this.deploymentProjectList;
    } else if (
      id === 'testAutomatedIdentification' ||
      id === 'testAutomationCompletedIdentification' ||
      id === 'testRegressionIdentification'
    ) {
      return this.testCaseIdentification;
    } else if (id === 'workflowID') {
      return this.gitActionWorkflowNameList;
    }
  }
  getConnectionList(toolName) {
    this.loading = true;
    let finalToolName = '';
    if (toolName === 'JiraTest') {
      finalToolName = 'Jira';
    } else if (toolName === 'GitHubAction') {
      finalToolName = 'GitHub';
    } else {
      finalToolName = toolName;
    }

    this.http.getAllConnectionTypeBased(finalToolName).subscribe((response) => {
      this.loading = false;
      if (response && response['success']) {
        this.connections = response['data'];
        if (this.selectedToolConfig && this.selectedToolConfig.length) {
          if (this.isSingleToolAllowed(finalToolName)) {
            this.selectedConnection = this.connections.filter(
              (connection) =>
                connection.id === this.selectedToolConfig[0].connectionId,
            )[0];
            this.promote(this.selectedConnection?.id, this.connections);
          }

          this.configuredTools = this.sharedService
            .getSelectedToolConfig()
            .filter((toolConfig) => toolConfig.toolName === this.urlParam);
          this.configuredTools = this.configuredTools.slice().reverse();
          if (this.configuredTools.length) {
            this.configuredTools.forEach((tool) => {
              this.connections.forEach((connection) => {
                if (tool.connectionId === connection.id) {
                  tool['connectionName'] = connection.connectionName;
                }
              });
              this.normalizeJiraQueryEnabled(tool);
            });

            if (
              this.urlParam?.toLowerCase() == 'jira' ||
              this.urlParam?.toLowerCase() == 'jiratest' ||
              this.urlParam?.toLowerCase() == 'zephyr' ||
              this.urlParam?.toLowerCase() == 'azure'
            ) {
              this.showAddNewBtn = false;
            }
          }

          this.originalConfigTools = JSON.parse(
            JSON.stringify(this.configuredTools),
          );

          // prefetch boards if projectKey is present
          if (this.urlParam === 'Jira') {
            if (this.toolForm.controls['projectKey'].value) {
              this.fetchBoards(this);
            }
          }

          if (this.urlParam === 'Azure') {
            this.fetchTeams(this);
          }
        }
      } else {
        this.connections = [];
        this.messenger.add({
          severity: 'error',
          summary:
            'No connections available. Please go to "Connections" tab and create a connection.',
        });
      }
    });
  }

  checkProjectKey = () => {
    if (
      this.toolForm.controls['projectKey'] &&
      this.toolForm.controls['projectKey'].value
    ) {
      return false;
    }
    return true;
  };

  checkBoards = () => {
    if (this.queryEnabled || !this.toolForm.controls['projectKey'].value) {
      return true;
    }
    return false;
  };

  checkTeams = () => false;

  fetchBoards(self) {
    if (
      !self.selectedConnection?.id ||
      !self.toolForm.controls['projectKey'].dirty ||
      !self.toolForm.controls['projectKey'].value?.length
    ) {
      self.toolForm.controls['projectKey'].setValue('');
      self.messenger.add({
        severity: 'error',
        summary: 'Select Connection first.',
      });
      return;
    }

    const postData = {
      connectionId: self.selectedConnection.id,
      projectKey: self.toolForm.controls['projectKey'].value,
      boardType: self.selectedProject['type'] || self.selectedProject['Type'],
    };

    self.isLoading = true;
    self.http.getAllBoards(postData).subscribe((response) => {
      if (!(response && response['data'])) {
        self.messenger.add({
          severity: 'error',
          summary: 'No boards found for the selected Project Key.',
        });
        self.boardsData = [];
        self.toolForm.controls['boards'].setValue([]);
        self.isLoading = false;
        return;
      }

      self.boardsData = response['data'];
      self.boardsData.forEach((board) => {
        board['projectKey'] = self.toolForm.controls['projectKey'].value;
      });
      self.toolForm.controls['boards'].setValue([]);

      // If boards already has value
      if (self.toolForm.controls['boards']?.value?.length) {
        self.toolForm.controls['boards'].value.forEach((val) => {
          self.boardsData = self.boardsData.filter(
            (data) => data.boardId + '' !== val.boardId + '',
          );
        });
      }

      self.isLoading = false;
    });
  }

  fetchTeams(self) {
    if (self.selectedConnection && self.selectedConnection.id) {
      self.isLoading = true;
      const connectionId = self.selectedConnection.id;
      self.http.getAzureTeams(connectionId).subscribe((response) => {
        if (response && response['success']) {
          self.teamData = response['data'];
          self.filteredTeam = response['data'];
          self.toolForm.controls['team'].enable();
        } else {
          self.messenger.add({
            severity: 'error',
            summary: 'No teams found for the selected Connection.',
          });
          self.teamData = [];
          self.filteredTeam = [];
          self.toolForm.controls['team'].setValue('');
          self.toolForm.controls['team'].disable();
        }
        self.isLoading = false;
      });
    } else {
      self.toolForm.controls['team'].setValue('');
      self.messenger.add({
        severity: 'error',
        summary: 'Select Connection first.',
      });
    }
  }

  selectJIRAType = (event) => {};

  onBoardUnselect = (value) => {
    this.boardsData.push(value);
  };

  onTeamUnselect = (value) => {
    this.teamData.push(value);
  };

  onBoardSelect = (value) => {
    this.boardsData = this.boardsData.filter(
      (data) => data.boardId + '' !== value.boardId + '',
    );
  };

  onTeamSelect = (value) => {
    this.teamData = this.teamData.filter(
      (data) => data.id + '' !== value.name + '',
    );
  };

  filterBoards = (event) => {
    const filtered: any[] = [];
    const query = event?.query || '';
    if (this.boardsData?.length) {
      for (const board of this.boardsData) {
        if (
          board?.boardName &&
          board.boardName.toLowerCase().indexOf(query.toLowerCase()) === 0
        ) {
          filtered.push(board);
        }
      }
    }
    this.filteredBoards = filtered;
  };

  filterTeams = (event) => {
    const filtered: any[] = [];
    const query = event?.query || '';
    if (this.teamData?.length) {
      for (const team of this.teamData) {
        if (
          team?.name &&
          team.name.toLowerCase().indexOf(query.toLowerCase()) !== -1
        ) {
          filtered.push(team);
        }
      }
    }
    this.filteredTeam = filtered;
  };

  getAzureBuildPipelines = (connection: any) => {
    if (this.selectedConnection) {
      this.showLoadingOnFormElement('azurePipelineName');
      this.http
        .getAzurePipelineList(connection.id, this.azurePipelineApiVersion)
        .subscribe((data) => {
          try {
            if (data.success) {
              this.azurePipelineResponseList = data.data.map((element) => ({
                name: element.pipelineName,
                code: element.definitions,
              }));
              this.azurePipelineList = [...this.azurePipelineResponseList];
            } else {
              this.azurePipelineList = [];
              this.messenger.add({
                severity: 'error',
                summary: data.message,
              });
            }
            this.hideLoadingOnFormElement('azurePipelineName');
          } catch (error) {
            this.hideLoadingOnFormElement('azurePipelineName');
            this.azurePipelineList = [];
            this.messenger.add({
              severity: 'error',
              summary: 'Something went wrong, Please try again.',
            });
          }
        });
    }
  };

  getAzureReleasePipelines = (connnection: any) => {
    if (this.selectedConnection) {
      this.showLoadingOnFormElement('azurePipelineName');
      this.http
        .getAzureReleasePipelines(connnection.id, this.azurePipelineApiVersion)
        .subscribe((data) => {
          try {
            if (data.success) {
              this.azurePipelineResponseList = data.data.map((element) => ({
                name: element.pipelineName,
                code: element.definitions,
              }));
              this.azurePipelineList = [...this.azurePipelineResponseList];
              // .map(el => el.name);
            } else {
              this.azurePipelineList = [];
              this.messenger.add({
                severity: 'error',
                summary: data.message,
              });
            }
            this.hideLoadingOnFormElement('azurePipelineName');
          } catch (error) {
            this.hideLoadingOnFormElement('azurePipelineName');
            this.azurePipelineList = [];
            this.messenger.add({
              severity: 'error',
              summary: 'Something went wrong, Please try again.',
            });
          }
        });
    }
  };

  pipeLineDropdownHandler = (value: any, elementId?) => {
    //TODO: Refactor needed.
    if (value) {
      const selectedJobNameDefinition = this.azurePipelineResponseList.filter(
        (data) => data.code === value,
      )[0]?.code;
      this.toolForm.controls['jobName'].setValue(selectedJobNameDefinition);
    }
  };

  jobTypeChangeHandler = (value: string, elementId?) => {
    value = value['name'] || value;
    const formElements = this.formTemplate?.elements;
    const lowerValue = value.toLowerCase();
    const planField = formElements?.find(
      (element) => element.id === 'planName',
    );

    if (this.urlParam === 'Bamboo') {
      this.hideFormElements(
        lowerValue === 'build'
          ? ['deploymentProject']
          : ['planName', 'planKey', 'branchName', 'branchKey'],
      );
      this.showFormElements(
        lowerValue === 'build'
          ? ['planName', 'planKey', 'branchName', 'branchKey']
          : ['deploymentProject'],
      );
    }

    if (this.urlParam === 'AzurePipeline') {
      const pipelineMethod =
        lowerValue === 'build'
          ? this.getAzureBuildPipelines
          : this.getAzureReleasePipelines;
      pipelineMethod.call(this, this.selectedConnection);
    }

    if (this.urlParam === 'Jenkins') {
      this.hideFormElements(
        lowerValue === 'build' ? ['parameterNameForEnvironment'] : [],
      );
      this.showFormElements(
        lowerValue === 'deploy' ? ['parameterNameForEnvironment'] : [],
      );
    }

    if (this.urlParam === 'GitHubAction') {
      this.showFormElements(lowerValue === 'build' ? ['workflowID'] : []);
      this.hideFormElements(lowerValue === 'deploy' ? ['workflowID'] : []);
    }

    if (
      this.urlParam === 'Bamboo' &&
      lowerValue === 'build' &&
      planField?.isLoading &&
      !this.bambooPlanList?.length
    ) {
      this.messenger.add({
        severity: 'error',
        summary: 'No plan details found',
      });
    }
  };

  showFormElements = (elementIds: string[]) => {
    this.formTemplate.elements.forEach((element) => {
      if (elementIds.includes(element.id)) {
        element.show = true;
        if (!element.disabled) {
          this.tool[element.id].enable();
        }
      }
    });
  };
  hideFormElements = (elementIds: string[]) => {
    this.formTemplate.elements.forEach((element) => {
      if (elementIds.includes(element.id)) {
        element.show = false;
        this.tool[element.id].setValue('');
        this.tool[element.id].disable();
      }
    });
  };

  showLoadingOnFormElement = (elementId: string) => {
    this.formTemplate.elements.forEach((element) => {
      if (element.id === elementId) {
        element.isLoading = true;
      }
    });
  };

  hideLoadingOnFormElement = (elementId: string) => {
    this.formTemplate.elements.forEach((element) => {
      if (element.id === elementId) {
        element.isLoading = false;
      }
    });
  };

  promote(selectedId, arr) {
    for (let i = 0; i < arr.length; i++) {
      if (arr[i].id === selectedId) {
        const a = arr.splice(i, 1);
        arr.unshift(a[0]);
        break;
      }
    }
  }

  isSingleToolAllowed(toolName) {
    return this.singleToolAllowed.includes(toolName);
  }

  isVersionSupported = (version: string) => {
    const that = this;
    const supportedVersionList = this.versionList.filter(
      (version_) =>
        version_.branchSupport && version_.type === that.selectedConnectionType,
    );
    if (supportedVersionList[0].versions.includes(version)) {
      return true;
    } else {
      return false;
    }
  };

  apiVersionHandler = (version: any, elementId?) => {
    try {
      const selectedConnectionId = this.selectedConnection?.id;
      const organizationKey = this.tool['organizationKey'].value
        ? this.tool['organizationKey'].value
        : null;
      this.showLoadingOnFormElement('projectKey');
      if (version && selectedConnectionId) {
        this.http
          .getProjectKeyList(selectedConnectionId, organizationKey)
          .pipe(
            tap((data) => {
              if (data.success) {
                this.projectKeyList = [];
                data.data.forEach((element) => {
                  this.projectKeyList.push({
                    name: element,
                    code: element,
                  });
                });
                this.tool['branch'].enable();
                this.hideLoadingOnFormElement('projectKey');
                this.disableBranchDropDown = this.isVersionSupported(version);
              } else {
                this.projectKeyList = [];
                this.branchList = [];
                this.messenger.add({
                  severity: 'error',
                  summary: data.message,
                });
                this.hideLoadingOnFormElement('projectKey');
              }
            }),
            catchError((err) => {
              console.log(err);
              this.messenger.add({
                severity: 'error',
                summary: err.error?.message || 'Unknown error',
              });
              return of();
            }),
          )
          .subscribe();
      }
    } catch (error) {
      this.projectKeyList = [];
      this.branchList = [];
      this.messenger.add({
        severity: 'error',
        summary: 'Something went wrong, Please try again',
      });
    }
  };

  projectKeyClickHandler = (value: any, elementId?) => {
    try {
      this.showLoadingOnFormElement('branch');
      if (value && this.disableBranchDropDown) {
        this.http
          .getBranchListForProject(
            this.selectedConnection.id,
            this.toolForm.get('apiVersion').value,
            value,
          )
          .subscribe((data) => {
            if (data.success) {
              this.branchList = [];
              data.data.forEach((element) => {
                this.branchList.push({
                  name: element,
                  code: element,
                });
              });
              this.hideLoadingOnFormElement('branch');
            } else {
              this.branchList = [];
              this.messenger.add({
                severity: 'error',
                summary: data.message,
              });
              this.hideLoadingOnFormElement('branch');
            }
          });
      } else {
        this.hideLoadingOnFormElement('branch');
      }
    } catch (error) {
      this.branchList = [];
      this.messenger.add({
        severity: 'error',
        summary: 'Something went wrong, Please try again',
      });
      this.hideLoadingOnFormElement('branch');
    }
  };

  branchSelectHandler = (value: any, elementId?) => {
    console.log(value);
  };

  bambooDeploymentPjojectSelectionHandler = (value: any, elementId?) => {
    this.selectedDeploymentProject = this.deploymentProjectList?.filter(
      (x) => x.code == value,
    )[0];
  };

  bambooPlanSelectHandler = (value: any, elementId?) => {
    this.showLoadingOnFormElement('branchName');
    this.bambooPlanKeyForSelectedPlan = [
      ...this.bambooProjectDataFromAPI,
    ].filter((item) => item.projectAndPlanName === value)[0]?.jobNameKey;
    this.toolForm.controls['planKey'].setValue(
      this.bambooPlanKeyForSelectedPlan,
    );
    if (this.bambooPlanKeyForSelectedPlan) {
      try {
        this.http
          .getBranchesForProject(
            this.selectedConnection.id,
            this.bambooPlanKeyForSelectedPlan,
          )
          .subscribe((data) => {
            if (data.success) {
              this.bambooBranchDataFromAPI = [...data.data];
              this.bambooBranchList = [...this.bambooBranchDataFromAPI]
                .map((item) => item.branchName)
                .map((element) => ({
                  name: element,
                  code: element,
                }));
              this.hideLoadingOnFormElement('branchName');
            } else {
              this.bambooBranchList = [];
              this.messenger.add({
                severity: 'error',
                summary: data.message,
              });
              this.hideLoadingOnFormElement('branchName');
            }
          });
      } catch (error) {
        this.bambooBranchList = [];
        this.messenger.add({
          severity: 'error',
          summary: error.message,
        });
        this.hideLoadingOnFormElement('branchName');
      }
    }
  };

  bambooBranchSelectHandler = (value: any, elementId?) => {
    this.selectedBambooBranchKey = [...this.bambooBranchDataFromAPI].filter(
      (item) => item.branchName === value,
    )[0]?.jobBranchKey;
    this.toolForm.controls['branchKey'].setValue(this.selectedBambooBranchKey);
  };

  initializeFields(toolName) {
    const self = this;
    switch (toolName) {
      case 'Jira':
        {
          this.formTitle = 'Jira';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'long-text' },
            { field: 'offline', header: 'Is Offline?', class: 'small-text' },
            {
              field: 'apiEndPoint',
              header: 'API Endpoint',
              class: 'long-text',
            },
            { field: 'apiKey', header: 'API Key', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'cloudEnv', header: 'Cloud Env.?', class: 'small-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'projectKey', header: 'Project Key', class: 'long-text' },
            {
              field: 'queryEnabled',
              header: 'Query Enabled',
              class: 'small-text',
            },
          ];
          this.formTemplate = {
            group: 'Jira',
            elements: [
              {
                type: 'text',
                label: 'JIRA Project Key*',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-8',
                show: true,
                placeholder:
                  'E.g. “DTS” in publicissapient.atlassian.net/jira/software/c/projects/DTS/boards/22',
                tooltip: `User can get this value from JIRA/AZURE.<br />
               Generally all issues name are started with Project key<br /> <i>
                Impacted : Jira/Azure Collector and all Kpi</i>`,
                onFocusOut: this.projectKeyChanged,
              },
              {
                type: 'basicDropdown',
                label: 'Configuration Type*',
                label2: '',
                id: 'jiraConfigurationType',
                onChangeEventHandler: (event) =>
                  this.jiraMethodChange(this, event),
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: ``,
                disabled: 'false',
                options: 'jiraConfigurationTypeOptions',
                show: true,
              },
              {
                type: 'autoComplete',
                label: 'JIRA Boards*',
                id: 'boards',
                suggestions: 'filteredBoards',
                validators: ['required'],
                containerClass: 'p-sm-12',
                tooltip: `Shows all the boards that are setup in JIRA in a project associated with the selected project key`,
                filterEventHandler: this.filterBoards,
                selectEventHandler: this.onBoardSelect,
                unselectEventHandler: this.onBoardUnselect,
                show: true,
                isLoading: this.isLoading,
                disabled: this.checkBoards,
                field: 'boardName',
                multiple: true,
              },
              {
                type: 'textarea',
                label: 'JQL Query*',
                id: 'boardQuery',
                validators: [],
                containerClass: 'p-sm-12',
                disabled: 'jiraQueryEnabled',
                show: false,
              },
              {
                type: 'basicDropdown',
                label: 'JIRA Configuration Template',
                label2: '',
                id: 'originalTemplateCode',
                onChangeEventHandler: (event) =>
                  this.jiraMethodChange(this, event),
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: ``,
                disabled: 'false',
                options: 'jiraTemplate',
                show: true,
              },
            ],
          };
        }
        break;
      case 'Azure':
        {
          this.formTitle = 'Azure Boards';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'apiKey', header: 'API Key', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'projectKey', header: 'Project Key', class: 'long-text' },
            { field: 'apiVersion', header: 'API Version', class: 'small-text' },
            {
              field: 'queryEnabled',
              header: 'WIQL Query',
              class: 'small-text',
            },
            { field: 'boardQuery', header: 'Board Query', class: 'small-text' },
          ];
          this.formTemplate = {
            group: 'Azure',
            elements: [
              {
                type: 'text',
                label: 'Azure Project Key',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-4',
                show: true,
                tooltip: `User can get this value from AZURE Boards.<br />
            Generally all issues name are started with Project key<br /> <i>
            Impacted : Azure Boards Collector and all Kpi</i>`,
              },
              {
                type: 'autoComplete',
                label: 'Team(Optional)',
                id: 'team',
                suggestions: 'filteredTeam',
                validators: [],
                containerClass: 'p-sm-4',
                tooltip: `Select team associated with the dashboard. Selected team will be used to get iterations.`,
                filterEventHandler: this.filterTeams,
                selectEventHandler: this.onTeamSelect,
                unselectEventHandler: this.onTeamUnselect,
                show: true,
                isLoading: this.isLoading,
                disabled: this.checkTeams,
                field: 'name',
                multiple: false,
              },
              {
                type: 'text',
                label: 'API Version',
                id: 'apiVersion',
                validators: ['required'],
                containerClass: 'p-sm-4',
                show: true,
                tooltip: `API version to be used for Azure pipeline API's.<br />
              <i>
                Example: 5.1 <br />
                Impacted : All AzurePipeline based KPIs</i>`,
              },
              {
                type: 'boolean',
                label: 'Use WIQL Query',
                label2: '',
                id: 'queryEnabled',
                model: 'queryEnabled',
                validators: [],
                containerClass: 'p-sm-12',
                tooltip: ``,
                disabled: 'false',
                show: true,
              },
              {
                type: 'textarea',
                label: 'Board Query',
                id: 'boardQuery',
                validators: [],
                containerClass: 'p-sm-12',
                disabled: 'queryEnabled',
                show: true,
              },
            ],
          };
        }
        break;
      case 'Zephyr':
        {
          this.formTitle = 'Zephyr';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'baseUrl',
              header: 'Base URL',
              class: 'long-text',
            },
            {
              field: 'cloudEnv',
              header: 'Cloud Env.?',
              class: 'small-text',
            },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'projectKey', header: 'Project Key', class: 'long-text' },
            {
              field: 'projectComponent',
              header: 'Component',
              class: 'small-text',
            },
          ];
          this.formTemplate = {
            group: 'Zephyr',
            elements: [
              {
                type: 'text',
                label: 'Project Key*',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-6 p-mr-6',
                show: true,
                tooltip: `User can get this value from JIRA/AZURE.<br />
              Generally all issues name are started with Project key<br /> <i>
              Impacted : Jira/Azure Collector and all Kpi</i>`,
              },
              {
                type: 'text',
                label: 'Component',
                id: 'projectComponent',
                validators: [],
                containerClass: 'p-sm-6 p-mr-6',
                show: true,
                tooltip: `Component field in Zephyr Server is a categorization tool used to classify specific features or modules within a project.<br />
                identify the component value to fetch particular project data .<br />
                <i> impacted: Regression Automation Coverage, In-Sprint Automation Coverage KPI, Sprint Automation</i>`,
              },
              {
                type: 'array',
                label:
                  'Label Values to identify Automated Regression Test Cases',
                id: 'regressionAutomationLabels',
                validators: [],
                containerClass: 'p-sm-6 p-mr-6',
                show: true,
                tooltip: `Specify the list Label Values to identify Automated Regression Test Cases.
                   Example: "Regression Automation" <br />
                  <i>Impacted : Regression Automation Coverage KPI</i>`,
              },
              {
                type: 'array',
                label: 'Folder Path (In-Sprint Automation Coverage)',
                id: 'inSprintAutomationFolderPath',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Specify the list of folders to locate test cases
                  from.Multiple values can be provided in this fields.<br />
                  Folder path should be of the child folder where the actual test cases reside.
                  It can be copied from any of the test itself.
                  <b>Example: FolderOne/FolderTwo/FolderThree</b>
                  <br />
                  <i>Impacted :Zephyr Processor, In-Sprint Automation Coverage KPI</i>`,
              },
              {
                type: 'array',
                label: 'Folder Path (Regression Automation Coverage)',
                id: 'regressionAutomationFolderPath',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Specify the list of folders to locate test cases
                  from.Multiple values can be provided in this fields.<br />
                  Folder path should be of the child folder where the actual test cases reside.
                  It can be copied from any of the test itself.
                  <b>Example: FolderOne/FolderTwo/FolderThree</b>
                  <br />
                  <i>Impacted :Zephyr Processor, Regression Automation Coverage</i>`,
              },
              {
                type: 'text',
                label: 'Test Case Automation Field',
                id: 'testAutomated',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `JIRA/Azure applications let you add custom fields in addition to the built-in
                  fields.
                  This is a custom field in JIRA/Azure which is used to identify if a test is
                  automated,manual, can be automated etc. So User need to provide that custom field
                  which is associated with testAutomated in Users JIRA/Azure Installation.
                  <br /><i>
                    Example: "customfield_12203"<br />
                    Impacted : Sprint Automation and Regression Automation</i>`,
              },
              {
                type: 'array',
                label: 'Values for Automation Exclusion',
                id: 'canNotAutomatedTestValue',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Value to identify if test cases can be automated' }}
                  <br /><i>
                    Example: 'Can not Automate'<br />
                    Impacted : Sprint Automation and Regression Automation</i>`,
              },
              {
                type: 'text',
                label: 'Test Case Automation Done Field',
                id: 'testAutomationStatusLabel',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `JIRA/Azure applications let you add custom fields in addition to the built-in
                  fields.
                  So User need to provide that custom field is used to identify if the test case
                  automation is done in Users JIRA/Azure Installation.
                  <br /><i>
                    Example: "customfield_12203"<br />
                    Impacted : Sprint Automation and Regression Automation</i>`,
              },
              {
                type: 'array',
                label: 'Values for Automation Completed',
                id: 'automatedTestValue',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Values to identify automated test cases. Multiple values can be provided in this
                  fields.
                  <br /><i>
                    Example: "Automated", "Yes"<br />
                    Impacted : Sprint Automation and Regression Automation </i>`,
              },
              {
                type: 'text',
                label: 'Test Case Regression Field (For Automated Test Cases)',
                id: 'testRegressionLabel',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `JIRA/Azure applications let you add custom fields in addition to the built-in
                  fields.
                  Provide the custom field which is associated with Test Case Regression (For
                  Automated Test Cases) in Users JIRA/Azure Installation.
                  <br /><i>
                    Example: "customfield_12203"<br />
                    Impacted : Sprint Automation and Regression Automation</i>`,
              },
              {
                type: 'array',
                label: 'Test Case Regression Field Value',
                id: 'testRegressionValue',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Values to identify Test Case Regression (For Automated Test Cases). Multiple values can be provided in this fields.
        <br /><i>
          Example: "Automated", "Yes"<br />
          Impacted : Sprint Automation and Regression Automation </i>`,
              },
            ],
          };
        }
        break;
      case 'Sonar':
        {
          this.formTitle = 'Sonar';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
            {
              field: 'cloudEnv',
              header: 'Cloud Env.?',
              class: 'small-text',
            },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'organizationKey',
              header: 'Organization Key',
              class: 'long-text',
            },
            { field: 'apiVersion', header: 'API Version', class: 'normal' },
            { field: 'projectKey', header: 'Project Key', class: 'long-text' },
            { field: 'branch', header: 'Branch', class: 'long-text' },
            { field: 'gitLabSdmID', header: 'SDM ID', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'Sonar',
            elements: [
              {
                type: 'text',
                label: 'SDM ID',
                id: 'gitLabSdmID',
                validators: [
                  {
                    type: 'pattern',
                    value: '^[a-zA-Z0-9,: ]+$',
                  },
                ],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `This key would not use for Sonar.<br />
              <i>
                Impacted : GitLab processor</i>`,
                onFocusOut: this.onSdmIdChange,
                errorMsg: 'Only Alphanumeric,Comma and Colon allowed.',
                placeholder: 'This key would not use for Sonar.',
              },
              {
                type: 'text',
                label: 'Organization Key',
                id: 'organizationKey',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Organization key is required in case of cloud setup.<br />
              <i>
                Impacted : Sonar processor</i>`,
              },
              {
                type: 'dropdown',
                label: 'API Version',
                id: 'apiVersion',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.sonarVersionFinalList,
                changeHandler: this.apiVersionHandler,
                show: true,
                tooltip: `This property is used in Sonar processor.
              <br /><i>
                Example: 6.1<br />
                Impacted : All Sonar based KPIs</i>`,
              },
              {
                type: 'dropdown',
                label: 'Project Key',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.projectKeyList,
                filterValue: 'true',
                filterByName: 'name',
                changeHandler: this.projectKeyClickHandler,
                show: true,
                tooltip: `This property is used in Sonar processor.
              <br /><i>
                Impacted : All Sonar based KPIs</i>`,
                disabled: 'queryEnabled',
                isLoading: false,
              },
              {
                type: 'dropdown',
                label: 'Branch',
                id: 'branch',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                filterValue: 'true',
                filterByName: 'name',
                optionsList: this.branchList,
                changeHandler: this.branchSelectHandler,
                isLoading: false,
              },
            ],
          };
        }
        break;
      case 'Jenkins':
        {
          this.formTitle = 'Jenkins';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'jobType', header: 'JobType', class: 'small-text' },
            { field: 'jobName', header: 'Job Name', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'Jenkins',
            elements: [
              {
                type: 'dropdown',
                label: 'Job Type',
                id: 'jobType',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.jobType,
                changeHandler: this.jobTypeChangeHandler,
                show: true,
              },
              {
                type: 'dropdown',
                label: 'Job Name',
                id: 'jobName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                filterValue: 'true',
                filterByName: 'name',
                optionsList: this.jenkinsJobNameList,
                changeHandler: () => true,
                show: true,
                isLoading: false,
              },
              {
                type: 'text',
                label: 'Parameter Name for Environment',
                id: 'parameterNameForEnvironment',
                validators: ['required'],
                containerClass: 'p-sm-6',
                disabled: false,
                show: false,
                tooltip: `The name of the parameter variable in which environment info/IP is passed.<br />
              <i>
                For Example : SERVER_IP</i>`,
              },
            ],
          };
        }
        break;
      case 'Teamcity':
        {
          this.formTitle = 'TeamCity';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'jobName', header: 'Job Name', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'TeamCity',
            elements: [
              {
                type: 'text',
                label: 'Job Name',
                id: 'jobName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Job name to access teamcity data.<br />
              <i>
                Impacted : All temacity based KPIs</i>`,
              },
            ],
          };
        }
        break;
      case 'Bamboo':
        {
          this.formTitle = 'Bamboo';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'jobType', header: 'Job Type', class: 'small-text' },
            { field: 'jobName', header: 'Plan Key', class: 'long-text' },
            { field: 'branch', header: 'Branch Key', class: 'long-text' },
            {
              field: 'deploymentProjectName',
              header: 'Deployment Project',
              class: 'long-text',
            },
          ];

          this.formTemplate = {
            group: 'Bamboo',
            elements: [
              {
                type: 'dropdown',
                label: 'Job Type',
                id: 'jobType',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.jobType,
                changeHandler: this.jobTypeChangeHandler,
                show: true,
                isLoading: false,
              },
              {
                type: 'dropdown',
                label: 'Deployment Project',
                id: 'deploymentProject',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.deploymentProjectList,
                changeHandler: this.bambooDeploymentPjojectSelectionHandler,
                filterValue: 'true',
                filterByName: 'name',
                optionLabel: 'name',
                show: false,
                isLoading: false,
              },
              {
                type: 'dropdown',
                label: 'Plan Name',
                id: 'planName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.bambooPlanList,
                changeHandler: this.bambooPlanSelectHandler,
                filterValue: 'true',
                filterByName: 'name',
                optionLabel: 'name',
                show: false,
                isLoading: false,
              },
              {
                type: 'text',
                label: 'Plan Key',
                id: 'planKey',
                validators: [],
                containerClass: 'p-sm-6',
                disabled: true,
                show: false,
              },
              {
                type: 'dropdown',
                label: 'Branches',
                id: 'branchName',
                validators: [],
                containerClass: 'p-sm-6',
                optionsList: this.bambooBranchList,
                filterValue: 'true',
                filterByName: 'name',
                changeHandler: this.bambooBranchSelectHandler,
                show: false,
                isLoading: false,
              },
              {
                type: 'text',
                label: 'Branch Key',
                id: 'branchKey',
                validators: [],
                containerClass: 'p-sm-6',
                disabled: true,
                show: false,
              },
            ],
          };
        }
        break;
      case 'Bitbucket':
        {
          this.formTitle = 'BitBucket';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'apiKey', header: 'API Key', class: 'normal' },
            { field: 'cloudEnv', header: 'Cloud Env.?', class: 'small-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },

            { field: 'branch', header: 'Branch', class: 'long-text' },
          ];

          //new Changes
          this.formTemplate = {
            group: 'BitBucket',
            elements: [
              {
                type: 'inputDropdown',
                label: 'Repository',
                id: 'Repository',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Repository to access BitBucket data.<br />
               Eg:protocol//domain/<br/>bitbucket/scm/<br/>projectkey/reposlug
               <i>
                 Impacted : All BitBucket based KPIs</i>`,
                options: 'branchAndRepoDropdown',
                repositryChange: (event) => this.repositryChange(event),
                triggerScmScan: () => this.triggerScmScan(),
                getTimeAgo: (event) => this.getTimeAgo(event),
              },
              {
                type: 'inputMultiselect',
                label: 'Branches',
                id: 'branch',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Branches name to access BitBucket data.<br />
              <i>
                Impacted : All BitBucket based KPIs</i>`,
                onFilter: (event) => this.onFilter(event),
                branchSelectionChange: (event) =>
                  this.onBranchSelectionChange(event),
                triggerScmScan: () => this.triggerScmScan(),
              },
            ],
          };
        }
        break;
      case 'GitLab':
        {
          this.formTitle = 'GitLab';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },

            { field: 'branch', header: 'Branch', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'GitLab',
            elements: [
              {
                type: 'inputDropdown',
                label: 'Repository',
                id: 'Repository',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Repository to access GitLab data.<br />
               Eg:protocol//domain/<br/>GitLab/scm/<br/>projectkey/reposlug
               <i>
                 Impacted : All GitLab based KPIs</i>`,
                options: 'branchAndRepoDropdown',
                repositryChange: (event) => this.repositryChange(event),
                triggerScmScan: () => this.triggerScmScan(),
                getTimeAgo: (event) => this.getTimeAgo(event),
              },
              {
                type: 'inputMultiselect',
                label: 'Branches',
                id: 'branch',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Branches name to access GitLab data.<br />
              <i>
                Impacted : All GitLab based KPIs</i>`,
                onFilter: (event) => this.onFilter(event),
                branchSelectionChange: (event) =>
                  this.onBranchSelectionChange(event),
                triggerScmScan: () => this.triggerScmScan(),
              },
            ],
          };
        }
        break;
      case 'AzurePipeline':
        {
          this.formTitle = 'Azure Pipeline';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'jobType', header: 'Job Type', class: 'normal' },
            { field: 'jobName', header: 'Definitions', class: 'normal' },
            {
              field: 'azurePipelineName',
              header: 'Pipeline Name',
              class: 'normal',
            },
          ];

          this.formTemplate = {
            group: 'AzurePipeline',
            elements: [
              {
                type: 'dropdown',
                label: 'Job Type',
                id: 'jobType',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.jobType,
                changeHandler: this.jobTypeChangeHandler,
                show: true,
              },
              {
                type: 'text',
                label: 'API Version',
                id: 'apiVersion',
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: `API version to be used for Azure pipeline API's.<br />
              <i>
                Example: 5.1 <br />
                Impacted : All AzurePipeline based KPIs</i>`,
                show: false,
                disabled: true,
              },
              {
                type: 'dropdown',
                label: 'Pipeline Name',
                id: 'azurePipelineName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                optionsList: this.azurePipelineList,
                changeHandler: this.pipeLineDropdownHandler,
                show: true,
              },
              {
                type: 'text',
                label: 'Definitions',
                id: 'jobName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                tooltip: `Please enter Pipeline Id as fetched from Azure Devops Pipeline section<br />
              <i>
                Impacted : All AzurePipeline based KPIs</i>`,
                disabled: 'true',
                show: true,
              },
            ],
          };
        }
        break;
      case 'AzureRepository':
        {
          this.formTitle = 'Azure Repository';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },

            { field: 'branch', header: 'Branch', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'AzureRepository',
            elements: [
              {
                type: 'inputDropdown',
                label: 'Repository',
                id: 'Repository',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Repository to access AzureRepositry data.<br />
               Eg:protocol//domain/<br/>AzureRepositry/scm/<br/>projectkey/reposlug
               <i>
                 Impacted : All AzureRepositry based KPIs</i>`,
                options: 'branchAndRepoDropdown',
                repositryChange: (event) => this.repositryChange(event),
                triggerScmScan: () => this.triggerScmScan(),
                getTimeAgo: (event) => this.getTimeAgo(event),
              },
              {
                type: 'inputMultiselect',
                label: 'Branch',
                id: 'branch',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Branch name to access AzureRepositry data.<br />
              <i>
                Impacted : All AzureRepositry based KPIs</i>`,
                onFilter: (event) => this.onFilter(event),
                branchSelectionChange: (event) =>
                  this.onBranchSelectionChange(event),
                triggerScmScan: () => this.triggerScmScan(),
              },
            ],
          };
        }
        break;
      case 'GitHub':
        {
          this.formTitle = 'GitHub';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },

            { field: 'branch', header: 'Branch', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'GitHub',
            elements: [
              {
                type: 'inputDropdown',
                label: 'Repository',
                id: 'Repository',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Repository to access GitHub data.<br />
               Eg:protocol//domain/<br/>GitHub/scm/<br/>projectkey/reposlug
               <i>
                 Impacted : All GitHub based KPIs</i>`,
                options: 'branchAndRepoDropdown',
                repositryChange: (event) => this.repositryChange(event),
                triggerScmScan: () => this.triggerScmScan(),
                getTimeAgo: (event) => this.getTimeAgo(event),
              },
              {
                type: 'inputMultiselect',
                label: 'Branches',
                id: 'branch',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Branches name to access GitHub data.<br />
              <i>
                Impacted : All GitHub based KPIs</i>`,
                onFilter: (event) => this.onFilter(event),
                branchSelectionChange: (event) =>
                  this.onBranchSelectionChange(event),
                triggerScmScan: () => this.triggerScmScan(),
              },
            ],
          };
        }
        break;
      case 'GitHubAction':
        {
          this.formTitle = 'GitHub Action';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },
            { field: 'jobType', header: 'Job Type', class: 'long-text' },
            { field: 'jobName', header: 'Workflow Name', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'GitHub Action',
            elements: [
              {
                type: 'dropdown',
                label: 'Job Type',
                id: 'jobType',
                containerClass: 'p-sm-6',
                optionsList: this.jobType,
                changeHandler: this.jobTypeChangeHandler,
                validators: ['required'],
                show: true,
                isLoading: false,
              },
              {
                type: 'text',
                label: 'Repository Name',
                id: 'repositoryName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `GitHub Repository Name.<br / <i>Impacted : All GitHub Repository based KPIs</i>`,
                onFocusOut: this.getGitActionWorkflowName,
              },
              {
                type: 'dropdown',
                label: 'WorkFlow Name',
                id: 'workflowID',
                containerClass: 'p-sm-6',
                optionsList: this.gitActionWorkflowNameList,
                changeHandler: () => true,
                filterValue: 'true',
                filterByName: 'name',
                optionLabel: 'name',
                show: false,
                isLoading: false,
              },
            ],
          };
        }
        break;
      case 'JiraTest':
        {
          this.formTitle = 'JiraTest';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'long-text' },
            { field: 'offline', header: 'Is Offline?', class: 'small-text' },
            {
              field: 'apiEndPoint',
              header: 'API Endpoint',
              class: 'long-text',
            },
            { field: 'apiKey', header: 'API Key', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'cloudEnv', header: 'Cloud Env.?', class: 'small-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'projectKey',
              header: 'JIRATEST Project Key',
              class: 'long-text',
            },
          ];
          this.formTemplate = {
            group: 'JiraTest',
            elements: [
              {
                type: 'text',
                label: 'JIRATEST Project Key',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `User can get this value from JIRA/AZURE.<br />
                Generally all issues name are started with Project key<br /> <i>
                Impacted : Jira/Azure Collector and all Kpi</i>`,
              },
              {
                type: 'array',
                label: 'Test Case Issue Type',
                id: 'jiraTestCaseType',
                validators: ['required'],
                containerClass: 'p-sm-6',
                tooltip: `Issue type of Test Case. Example: "Test", Impacted : Sprint Automation and Regression Automation`,
                show: true,
              },
              {
                type: 'dropdown',
                label: 'Test Case Automation Field',
                id: 'testAutomatedIdentification',
                validators: [],
                containerClass: 'p-sm-6',
                filterValue: 'true',
                filterByName: 'name',
                optionsList: this.testCaseIdentification,
                changeHandler: this.changeHandler,
                show: true,
              },
              {
                type: 'text',
                label: 'Test Case Automation Custom Field Id',
                id: 'testAutomated',
                validators: [],
                containerClass: 'p-sm-6',
                show: false,
                disabled: false,
                tooltip: `Provide customfield name to identify test case is automatable or not.<br />
                Example: customfield_13907`,
              },
              {
                type: 'array',
                label: 'Values for Automation',
                id: 'jiraCanBeAutomatedTestValue',
                suggestions: 'filteredBoards',
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: `Enter the field labels used in Jira/Azure to identify if a test case can be automated`,
                show: false,
                isLoading: false,
              },
              {
                type: 'dropdown',
                label: 'Automation completed field',
                id: 'testAutomationCompletedIdentification',
                validators: [],
                containerClass: 'p-sm-6',
                optionsList: this.testCaseIdentification,
                changeHandler: this.changeHandler,
                show: true,
              },
              {
                type: 'text',
                label: 'Automation Completed Custom Field Id',
                id: 'testAutomationCompletedByCustomField',
                validators: [],
                containerClass: 'p-sm-6',
                show: false,
                disabled: false,
                tooltip: `Provide customfield name to identify  if a test case is already automated`,
              },
              {
                type: 'array',
                label: 'Values for Automation completed',
                id: 'jiraAutomatedTestValue',
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: `Enter the field labels used in Jira/Azure to identify if a test case is already automated`,
                show: false,
                isLoading: false,
              },
              {
                type: 'dropdown',
                label: 'Regression test case identifier',
                id: 'testRegressionIdentification',
                validators: [],
                containerClass: 'p-sm-6',
                optionsList: this.testCaseIdentification,
                changeHandler: this.changeHandler,
                tooltip: `Jira/Azure allow addition of filtering data through custom field or labels. It can be used to identify regression test cases`,
                show: true,
              },
              {
                type: 'text',
                label: 'Regression Test Case Custom Field Id',
                id: 'testRegressionByCustomField',
                validators: [],
                containerClass: 'p-sm-6',
                show: false,
                disabled: false,
                tooltip: `Provide customfield name to identify the test cases part of regression suite`,
              },
              {
                type: 'array',
                label: 'Values for regression test cases',
                id: 'jiraRegressionTestValue',
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: `Enter the field labels used in Jira/Azure to identify the test cases part of regression suite`,
                show: false,
                isLoading: false,
              },
              {
                type: 'array',
                label: 'Status to identify abandoned Test cases',
                id: 'testCaseStatus',
                suggestions: 'filteredBoards',
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: `Select status like "Abandoned", "Deprecated" etc so that these can be excluded from Regression automation coverage, In Sprint automation coverage and Test case without story link KPI`,
                show: true,
                isLoading: false,
              },
            ],
          };
        }
        break;
      case 'RepoTool':
        {
          this.formTitle = 'RepoTool';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'normal' },
            {
              field: 'repoToolProvider',
              header: 'RepoTool Provider',
              class: 'normal',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            {
              field: 'repositoryName',
              header: 'Repository Name',
              class: 'long-text',
            },
            {
              field: 'defaultBranch',
              header: 'Default Branch',
              class: 'long-text',
            },
            { field: 'branch', header: 'Scanning Branch', class: 'long-text' },
          ];
          this.formTemplate = {
            group: 'RepoTool',
            elements: [
              {
                type: 'text',
                label: 'Full Git URL',
                id: 'gitFullUrl',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Provide the complete HTTPS URL required for cloning the repository.`,
              },
              {
                type: 'text',
                label:
                  'Default Branch (to check how ahead/behind is scanning branch)',
                id: 'defaultBranch',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Default Branch name to access Repository data. It is used to check how far ahead/behind it is from Scanning Branch<br />
                <i>
                  Example: master<br />
                  Impacted : All Repository based KPIs</i>`,
              },
              {
                type: 'text',
                label: 'Branch to Scan for KPIs',
                id: 'branch',
                validators: [],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Scanning Branch name to access Repository data for Developer KPIs. If kept empty Default branch will be considered for scanning<br />
                <i>
                  Example: develop<br />
                  Impacted : All Repository based KPIs</i>`,
              },
            ],
          };
        }
        break;
      case 'ArgoCD':
        {
          this.formTitle = 'ArgoCD';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'username', header: 'User Name', class: 'long-text' },
          ];

          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'jobName', header: 'Job Name', class: 'long-text' },
          ];

          this.formTemplate = {
            group: 'ArgoCD',
            elements: [
              {
                type: 'text',
                label: 'Job Name',
                id: 'jobName',
                validators: ['required'],
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Job name to access ArgoCD data.<br />
              <i>
                Impacted : All ArgoCD based KPIs</i>`,
              },
            ],
          };
        }
        break;
      case 'Rally':
        {
          this.formTitle = 'Rally';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'username', header: 'User Name', class: 'long-text' },
            { field: 'offline', header: 'Is Offline?', class: 'small-text' },
            {
              field: 'apiEndPoint',
              header: 'API Endpoint',
              class: 'long-text',
            },
            { field: 'apiKey', header: 'API Key', class: 'normal' },
            { field: 'baseUrl', header: 'Base URL', class: 'long-text' },
            { field: 'cloudEnv', header: 'Cloud Env.?', class: 'small-text' },
            { field: 'isOAuth', header: 'OAuth', class: 'small-text' },
          ];
          this.configuredToolTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
            { field: 'projectKey', header: 'Project Key', class: 'long-text' },
            {
              field: 'queryEnabled',
              header: 'Query Enabled',
              class: 'small-text',
            },
          ];
          this.formTemplate = {
            group: 'Rally',
            elements: [
              {
                type: 'text',
                label: 'Rally Project Key',
                id: 'projectKey',
                validators: ['required'],
                containerClass: 'p-sm-8',
                show: true,
                placeholder:
                  'E.g. “DTS” in publicissapient.atlassian.net/jira/software/c/projects/DTS/boards/22',
                tooltip: `User can get this value from JIRA/AZURE/Rally.<br />
               Generally all issues name are started with Project key<br /> <i>
                Impacted : Jira/Azure/Rally Collector and all Kpi</i>`,
                onFocusOut: this.projectKeyChanged,
              },
              {
                type: 'boolean',
                label: 'Use Boards',
                label2: 'Use RQL Query',
                id: 'queryEnabled',
                model: 'queryEnabled',
                onChangeEventHandler: (event) =>
                  this.jiraMethodChange(this, event),
                validators: [],
                containerClass: 'p-sm-12',
                tooltip: ``,
                disabled: 'false',
                show: true,
              },
              {
                type: 'textarea',
                label: 'RQL Query',
                id: 'boardQuery',
                validators: [],
                containerClass: 'p-sm-12',
                disabled: 'queryEnabled',
                show: true,
              },
              {
                type: 'basicDropdown',
                label: 'Rally Configuration Template',
                label2: '',
                options: 'jiraTemplate',
                id: 'originalTemplateCode',
                onChangeEventHandler: (event) =>
                  this.jiraMethodChange(this, event),
                validators: [],
                containerClass: 'p-sm-6',
                tooltip: ``,
                disabled: 'false',
                show: true,
              },
            ],
          };
        }
        break;
      case 'Slingshot':
        {
          this.formTitle = 'Slingshot';
          this.connectionTableCols = [
            {
              field: 'connectionName',
              header: 'Connection Name',
              class: 'long-text',
            },
          ];

          this.configuredToolTableCols = [
            {
              field: 'projectKey',
              header: 'Workspace',
              class: 'long-text',
            },
          ];

          this.formTemplate = {
            group: 'Slingshot',
            elements: [
              {
                type: 'dropdown',
                label: 'Workspace',
                id: 'connectionName',
                validators: ['required'],
                options: 'slingshotProjectDropdown',
                containerClass: 'p-sm-6',
                show: true,
                tooltip: `Slingshot workspace to collect data from.`,
                changeHandler: () => true,
              },
            ],
          };
        }
        break;
    }

    const group = {};
    this.formTemplate.elements.forEach((inputTemplate) => {
      if (inputTemplate.validators) {
        const validatorArr = [];
        inputTemplate.validators.forEach((element) => {
          if (element === 'required') {
            validatorArr.push(Validators[element]);
          } else {
            validatorArr.push(Validators.pattern(element.value));
          }
        });

        group[inputTemplate.id] = new UntypedFormControl('', validatorArr);
      } else {
        group[inputTemplate.id] = new UntypedFormControl('');
      }
    });
    this.toolForm = new UntypedFormGroup(group);
    if (
      this.urlParam === 'Jira' ||
      this.urlParam === 'Azure' ||
      this.urlParam === 'Zephyr' ||
      this.urlParam === 'JiraTest' ||
      this.urlParam === 'Rally'
    ) {
      if (this.selectedToolConfig && this.selectedToolConfig.length) {
        for (const obj in this.selectedToolConfig[0]) {
          if (obj !== 'queryEnabled' && obj !== 'team') {
            if (this.toolForm && this.toolForm.controls[obj]) {
              this.toolForm.controls[obj].setValue(
                this.selectedToolConfig[0][obj],
              );

              this.toolForm.controls[obj].markAsDirty();
            }
          } else if (obj === 'queryEnabled') {
            if (this.urlParam === 'Jira' || this.urlParam === 'Azure') {
              this.queryEnabled = this.selectedToolConfig[0]['queryEnabled'];
              const fakeEvent = {
                value: this.selectedToolConfig[0]['jiraConfigurationType'],
              };
              this.jiraMethodChange(self, fakeEvent);
            }
          } else if (obj === 'team') {
            if (this.toolForm && this.toolForm.controls[obj]) {
              this.toolForm.controls[obj].setValue({
                name: this.selectedToolConfig[0][obj],
                id: 'dummy',
              });
              this.toolForm.controls[obj].markAsDirty();
            }
          }
        }
        if (this.urlParam === 'JiraTest') {
          if (this.toolForm.controls['testAutomatedIdentification']?.value) {
            this.changeHandler(
              this.toolForm.controls['testAutomatedIdentification']?.value,
              'testAutomatedIdentification',
            );
          }
          if (
            this.toolForm.controls['testAutomationCompletedIdentification']
              ?.value
          ) {
            this.changeHandler(
              this.toolForm.controls['testAutomationCompletedIdentification']
                ?.value,
              'testAutomationCompletedIdentification',
            );
          }
          if (this.toolForm.controls['testRegressionIdentification']?.value) {
            this.changeHandler(
              this.toolForm.controls['testRegressionIdentification']?.value,
              'testRegressionIdentification',
            );
          }
        }
        this.isEdit = true;
      }

      if (self.urlParam === 'Jira') {
        if (this.isEdit) {
          this.toolForm.controls['jiraConfigurationType']?.disable();
        }
      }
    }
  }

  projectKeyChanged(event, self) {
    self.fetchBoards(self);
  }

  jiraMethodChange(self, event = null) {
    this.submitted = false;
    if (self.urlParam === 'Jira') {
      self.toolForm.controls['jiraConfigurationType'].setValue(event.value);
      switch (event.value) {
        case '2':
          self.showFormElements(['boardQuery']);
          self.hideFormElements(['boards']);
          self.toolForm.controls['boardQuery'].enable();
          self.toolForm.controls['boardQuery'].setValidators([
            Validators.required,
          ]);
          self.toolForm.controls['boardQuery'].updateValueAndValidity();
          self.toolForm.controls['boards'].clearValidators();
          self.toolForm.controls['boards'].updateValueAndValidity();
          self.toolForm.controls['boards'].setValue([]);
          break;
        case '1':
          self.hideFormElements(['boardQuery']);
          self.showFormElements(['boards']);
          self.toolForm.controls['boards'].setValidators([Validators.required]);
          self.toolForm.controls['boards'].updateValueAndValidity();
          self.toolForm.controls['boardQuery'].clearValidators();
          self.toolForm.controls['boardQuery'].updateValueAndValidity();
          if (self.checkBoards()) {
            self.toolForm.controls['boards'].disable();
          } else {
            self.toolForm.controls['boards'].enable();
          }
          break;
        case '3':
          self.hideFormElements(['boardQuery']);
          self.hideFormElements(['boards']);
          self.toolForm.controls['boardQuery'].clearValidators();
          self.toolForm.controls['boardQuery'].updateValueAndValidity();
          self.toolForm.controls['boards'].clearValidators();
          self.toolForm.controls['boards'].updateValueAndValidity();
          self.toolForm.controls['boards'].setValue([]);
          break;
        default:
          self.hideFormElements(['boardQuery']);
          self.showFormElements(['boards']);
          self.toolForm.controls['boards'].setValidators([Validators.required]);
          self.toolForm.controls['boards'].updateValueAndValidity();
          self.toolForm.controls['boardQuery'].clearValidators();
          self.toolForm.controls['boardQuery'].updateValueAndValidity();
          break;
      }
    }

    const formData = {};
    for (const obj in self.tool) {
      formData[obj] = self.tool[obj].value;
    }

    for (const obj in formData) {
      if (self.toolForm && self.toolForm.controls[obj]) {
        self.toolForm.controls[obj].setValue(formData[obj]);
      }
    }

    this.fillToolForm(self);
  }

  fillToolForm(self) {
    if (self.selectedToolConfig && self.selectedToolConfig.length) {
      for (const obj in self.selectedToolConfig[0]) {
        if (obj !== 'queryEnabled') {
          if (self.toolForm && self.toolForm.controls[obj]) {
            self.toolForm.controls[obj].setValue(
              self.selectedToolConfig[0][obj],
            );
          }
        }
      }
    }
  }

  // convenience getter for easy access to form fields
  get tool() {
    return this.toolForm.controls;
  }

  checkUrlparams() {
    return (
      this.urlParam !== 'Bitbucket' &&
      this.urlParam !== 'GitLab' &&
      this.urlParam !== 'GitHub' &&
      this.urlParam !== 'AzureRepository'
    );
  }

  save() {
    this.submitted = true;
    // return if form is invalid
    if (
      (this.toolForm.invalid && this.checkUrlparams()) ||
      !this.selectedConnection
    ) {
      this.messenger.add({
        severity: 'error',
        summary: 'Please fill all fields and select a connection.',
      });
      return;
    }
    const submitData = {} as any;

    // TODO: Need to refactor
    if (this.selectedConnection.type === 'Bamboo') {
      submitData.jobType = this.tool['jobType'].value;

      if (this.tool['jobType'].value === 'Build') {
        submitData.jobName = this.tool['planKey'].value;

        if (this.tool['branchKey'].value) {
          submitData.branch = this.tool['branchKey'].value;
        }
      } else if (this.tool['jobType'].value === 'Deploy') {
        submitData.deploymentProjectName = this.selectedDeploymentProject.name;
        submitData.deploymentProjectId = this.selectedDeploymentProject.code;
      }
    } else {
      for (const obj in this.tool) {
        if (this.isInputFieldTypeArray(obj) && this.tool[obj].value === '') {
          submitData[obj] = [];
        } else {
          submitData[obj] = this.tool[obj].value;
        }

        if (obj === 'branch' && this.tool[obj].value === '') {
          delete submitData[obj];
        }
      }
    }

    if (this.urlParam !== 'Jira' && this.urlParam !== 'Rally') {
      delete submitData['originalTemplateCode'];
    } else {
      if (this.selectedToolConfig && this.selectedToolConfig.length) {
        submitData['metadataTemplateCode'] =
          this.selectedToolConfig[0].metadataTemplateCode;
      } else {
        submitData['metadataTemplateCode'] = 0;
      }
    }
    if (this.urlParam === 'GitHubAction') {
      submitData['jobName'] =
        this.gitActionWorkflowNameList.filter(
          (obj) => obj.code === submitData['workflowID'],
        )[0]?.name || '';
    }

    if (this.urlParam === 'AzurePipeline') {
      submitData['apiVersion'] = this.azurePipelineApiVersion;
      submitData['deploymentProjectName'] =
        this.tool['azurePipelineName'].value;
      submitData['azurePipelineName'] = this.azurePipelineList.find(
        (de) => de.code === this.tool['azurePipelineName'].value,
      )?.name;
    }

    if (!this.checkUrlparams()) {
      submitData['repositoryName'] = null;
      submitData['branch'] = null;
      submitData['scmToolConfigList'] = this.repositryValuesArray;
      submitData['scmToolConfigList'].forEach((x) => {
        x.branches = JSON.parse(JSON.stringify(x.branchList));
        x.branches = x.branches.map((branch) => branch.branchName);
        delete x.branchList;
        delete x.order;
        delete x.lastUpdatedTimestamp;
      });
      delete submitData['Repository'];
    }

    submitData['toolName'] = this.urlParam;
    submitData['basicProjectConfigId'] = this.selectedProject.id;
    submitData['connectionId'] = this.selectedConnection.id;

    // delete buttons
    delete submitData['fetchBoardsBtn'];
    // format boards
    if (!Array.isArray(submitData['boards'])) {
      submitData['boards'] = [submitData['boards']];
    }
    let successAlert = '';
    if (this.urlParam === 'Jira') {
      successAlert =
        'If Jira processor is run after adding or removing board/s, then all data prior to this change will be deleted and fresh data will be fetched based on the updated list of boards';
    }
    if (!this.isEdit) {
      if (submitData['jiraConfigurationType'] === '3') {
        submitData['boardQuery'] = `project = "${submitData['projectKey']}"`;
      }

      for (const obj in submitData) {
        if (
          submitData[obj]?.hasOwnProperty('name') &&
          submitData[obj]?.hasOwnProperty('code')
        ) {
          submitData[obj] = submitData[obj].name;
        }
      }

      if (this.urlParam === 'Azure') {
        if (submitData['team']) {
          submitData['team'] = submitData['team'].name;
        }
        delete submitData['boards'];
      }

      if (this.urlParam === 'Slingshot') {
        this.applySlingshotWorkspace(submitData);
      }
      this.http
        .addTool(this.selectedProject.id, submitData)
        .subscribe((response) => {
          if (response && response['success']) {
            this.selectedToolConfig = [response['data']];
            this.messenger.add({
              severity: 'success',
              summary: `${this.urlParam} Config submitted! Fresh data will be fetched as per the updated configuration.`,
            });
            // update the table
            if (!this.configuredTools || !this.configuredTools.length) {
              this.configuredTools = [];
            }

            // empty the form
            if (this.urlParam === 'Sonar') {
              this.tool['apiVersion'].enable();
              this.tool['projectKey'].enable();
            }

            if (!this.checkUrlparams()) {
              this.repositryValuesArray = [];
              this.currentFormElement = {};
            }

            // Ensure response data is treated as an array before using spread
            const newItems = Array.isArray(response?.['data'])
              ? response['data']
              : response?.['data']
              ? [response['data']]
              : [];
            this.originalConfigTools.unshift(...newItems);
            this.originalConfigTools.forEach((tool) => {
              this.connections?.forEach((connection) => {
                if (tool.connectionId === connection.id) {
                  tool['connectionName'] = connection.connectionName;
                }
              });
              this.normalizeJiraQueryEnabled(tool);
            });
            this.configuredTools = [...this.originalConfigTools];

            if (
              this.urlParam == 'Jira' ||
              this.urlParam === 'Azure' ||
              this.urlParam === 'Zephyr' ||
              this.urlParam === 'JiraTest'
            ) {
              this.isConfigureTool = false;
              this.showAddNewBtn = false;
            } else {
              this.toolForm.reset();
            }

            /** This will be called for JIRA tool */
            this.fetchJiraMappingOptioninBE(
              this.urlParam,
              submitData['basicProjectConfigId'],
            );
          } else {
            this.messenger.add({
              severity: 'error',
              summary: `${this.urlParam} Config could not be saved. Please try again after sometime.`,
            });
          }
        });
    } else {
      for (const obj in submitData) {
        if (
          submitData[obj]?.hasOwnProperty('name') &&
          submitData[obj]?.hasOwnProperty('code')
        ) {
          submitData[obj] = submitData[obj].name;
        }
      }

      if (this.urlParam === 'Azure') {
        if (submitData['team']) {
          submitData['team'] = submitData['team'].name;
        }
        delete submitData['boards'];
      }

      this.http
        .editTool(
          this.selectedProject.id,
          this.selectedToolConfig[0].id,
          submitData,
        )
        .subscribe((response) => {
          if (response && response['success']) {
            this.selectedToolConfig = [response['data']];
            this.messenger.add({
              severity: 'success',
              summary: `${this.urlParam} config updated! Fresh data will be fetched as per the updated configuration`,
            });

            // update the table
            if (this.configuredTools && this.configuredTools.length) {
              this.configuredTools = this.configuredTools.map((tool) => {
                let newObj = Object.assign({}, tool);
                if (tool.id === response['data'].id) {
                  newObj = response['data'];
                }
                return newObj;
              });

              this.configuredTools.forEach((tool) => {
                this.connections.forEach((connection) => {
                  if (tool.connectionId === connection.id) {
                    tool['connectionName'] = connection.connectionName;
                  }
                });
                this.normalizeJiraQueryEnabled(tool);
              });
            }
            // empty the form
            if (
              this.urlParam !== 'Jira' &&
              this.urlParam !== 'Azure' &&
              this.urlParam !== 'Zephyr' &&
              this.urlParam !== 'JiraTest'
            ) {
              this.toolForm.reset();
            } else {
              this.isConfigureTool = false;
            }

            /** This will be called for JIRA tool */
            this.fetchJiraMappingOptioninBE(
              this.urlParam,
              submitData['basicProjectConfigId'],
            );
          } else {
            this.messenger.add({
              severity: 'error',
              summary: `${this.urlParam} Config could not be saved. Please try again after sometime.`,
            });
          }
        });
    }
  }

  isInputFieldTypeArray(inputFieldName) {
    const formElements = this.formTemplate['elements'];
    const theFormElement = formElements.find(
      (formElement) => formElement.id === inputFieldName,
    );

    return theFormElement.type === 'array';
  }

  normalizeJiraQueryEnabled(tool) {
    if (this.urlParam?.toLowerCase() !== 'jira') {
      return;
    }
    const configType = tool?.jiraConfigurationType;
    if (configType !== undefined && configType !== null) {
      tool.queryEnabled = String(configType) === '2';
    }
  }

  editTool(tool) {
    this.handleToolConfiguration();
    this.isEdit = true;
    this.selectedToolConfig = [tool];
    for (const obj in tool) {
      if (this.toolForm && this.toolForm.controls[obj]) {
        this.toolForm.controls[obj].setValue(tool[obj]);
      }
    }

    this.connections.forEach((connection) => {
      if (connection.id === tool.connectionId) {
        this.selectedConnection = connection;
      }
    });
  }

  addNewTool() {
    this.isEdit = false;
    for (const obj in this.toolForm.controls) {
      if (this.toolForm.controls[obj]) {
        this.toolForm.controls[obj].setValue('');
      }
    }
  }

  confirmDeteleTool(tool) {
    const context = this;
    this.confirmationService.confirm({
      message: 'Are you sure that you want to delete this tool?',
      header: 'Delete Confirmation',
      icon: 'pi pi-info-circle',

      accept: () => {
        context.deleteTool(tool);
      },
    });
  }

  deleteTool(tool) {
    this.http
      .deleteProjectToolConfig(tool.basicProjectConfigId, tool.id)
      .pipe(
        tap((response) => {
          if (response['success']) {
            this.configuredTools = this.configuredTools.filter(
              (configuredTool) => configuredTool.id !== tool.id,
            );
            // keep the backup list in step, or the next add brings the deleted tool back
            this.originalConfigTools = this.originalConfigTools.filter(
              (configuredTool) => configuredTool.id !== tool.id,
            );
            this.messenger.add({
              severity: 'success',
              summary: response['message'] || 'Tool deleted successfully',
            });
            this.showAddNewBtn = true;
            this.isConfigureTool = false;
            this.toolForm.reset();
            this.selectedConnection = {};
            // the connection is cleared, so the next add starts from Step 1 again
            this.activeIndex = 0;
          } else {
            this.messenger.add({
              severity: 'error',
              summary: 'Some error occurred. Please try again later.',
            });
          }
        }),
        catchError((errorResponse) => {
          const error = errorResponse?.error;
          const msg =
            error?.message || 'Some error occurred. Please try again later.';
          this.messenger.add({
            severity: 'error',
            summary: msg,
          });
          return of();
        }),
      )
      .subscribe();
  }

  // Preserve original property order
  originalOrder = (
    a: KeyValue<number, string>,
    b: KeyValue<number, string>,
  ): number => 0;

  changeHandler = (value: string, elementId) => {
    value = value['name'] || value;
    if (
      value.toLowerCase() === 'customfield' &&
      elementId === 'testAutomatedIdentification'
    ) {
      this.showFormElements(['testAutomated', 'jiraCanBeAutomatedTestValue']);
    } else if (
      value.toLowerCase() === 'labels' &&
      elementId === 'testAutomatedIdentification'
    ) {
      this.hideFormElements(['testAutomated']);
      this.showFormElements(['jiraCanBeAutomatedTestValue']);
    } else if (
      value.toLowerCase() === 'customfield' &&
      elementId === 'testAutomationCompletedIdentification'
    ) {
      this.showFormElements([
        'testAutomationCompletedByCustomField',
        'jiraAutomatedTestValue',
      ]);
    } else if (
      value.toLowerCase() === 'labels' &&
      elementId === 'testAutomationCompletedIdentification'
    ) {
      this.hideFormElements(['testAutomationCompletedByCustomField']);
      this.showFormElements(['jiraAutomatedTestValue']);
    } else if (
      value.toLowerCase() === 'customfield' &&
      elementId === 'testRegressionIdentification'
    ) {
      this.showFormElements([
        'testRegressionByCustomField',
        'jiraRegressionTestValue',
      ]);
    } else if (
      value.toLowerCase() === 'labels' &&
      elementId === 'testRegressionIdentification'
    ) {
      this.hideFormElements(['testRegressionByCustomField']);
      this.showFormElements(['jiraRegressionTestValue']);
    }
  };

  getJiraTemplate() {
    let isKanban;
    if (this.selectedProject?.type) {
      isKanban =
        this.selectedProject?.type?.toLowerCase() === 'kanban' ? true : false;
    } else if (this.selectedProject?.Type) {
      isKanban =
        this.selectedProject?.Type?.toLowerCase() === 'kanban' ? true : false;
    }
    this.http.getJiraTemplate(this.selectedProject?.id).subscribe((resp) => {
      this.jiraTemplate = resp.filter(
        (temp) =>
          temp.tool?.toLowerCase() === this.urlParam?.toLowerCase() &&
          temp.kanban === isKanban,
      );
      if (
        this.selectedToolConfig &&
        this.selectedToolConfig.length &&
        this.jiraTemplate &&
        this.jiraTemplate.length
      ) {
        const selectedTemplate = this.jiraTemplate.find(
          (tem) =>
            tem.templateCode ===
            this.selectedToolConfig[0]['originalTemplateCode'],
        );
        this.toolForm
          .get('originalTemplateCode')
          ?.setValue(selectedTemplate?.templateCode);
        if (!this.selectedToolConfig.originalTemplateCode) {
          this.toolForm
            .get('originalTemplateCode')
            ?.setValue(this.jiraTemplate[0]?.templateCode);
        } else {
          this.toolForm
            .get('originalTemplateCode')
            ?.setValue(selectedTemplate.templateCode);
        }
        this.toolForm.get('originalTemplateCode').disable();
      } else {
        this.toolForm
          .get('originalTemplateCode')
          ?.setValue(this.jiraTemplate[0]?.templateCode);
      }
    });
  }

  getJiraConfigurationType() {
    this.http.getJiraConfigurationTypeOptions().subscribe((resp) => {
      this.jiraConfigurationTypeOptions = resp.data.filter(
        (temp) => temp.tool?.toLowerCase() === 'jira',
      );

      if (this.jiraConfigurationTypeOptions.length) {
        if (this.toolForm) {
          this.toolForm
            .get('jiraConfigurationType')
            ?.setValue(this.jiraConfigurationTypeOptions[0].templateCode);
        }
      }
    });
  }

  getGitActionWorkflowName(event, self) {
    self.showLoadingOnFormElement('workflowID');
    self.toolForm.get('workflowID').reset();
    self.gitActionWorkflowNameList = [];
    if (self.toolForm.get('jobType').value === 'Deploy') {
      self.hideLoadingOnFormElement('workflowID');
      return;
    }
    if (!self.selectedConnection?.id || event.target.value === '') {
      self.hideLoadingOnFormElement('workflowID');
      self.showPrompt(
        'error',
        'Please fill all fields and select a connection.',
      );
      return;
    }
    const postJson = {
      connectionID: self.selectedConnection?.id,
      repositoryName: event.target.value,
    };
    self.http.getGitActionWorkFlowName(postJson).subscribe((resp) => {
      if (resp && resp['success']) {
        self.gitActionWorkflowNameList = resp['data'].map((option) => ({
          name: option['workflowName'],
          code: option['workflowID'],
        }));
        self.hideLoadingOnFormElement('workflowID');
      } else {
        self.hideLoadingOnFormElement('workflowID');
        self.showPrompt('error', 'No Workflow list found.');
      }
    });
  }

  /** Generic method for showing notification prompt */
  showPrompt(type, msg) {
    this.messenger.add({
      severity: type,
      summary: msg,
    });
  }

  onSdmIdChange(event, self) {
    const sdmID = self.toolForm.get('gitLabSdmID').value.trim();
    if (sdmID) {
      self.clearSonarForm();
      self.tool['organizationKey'].disable();
      self.tool['apiVersion'].disable();
      self.tool['projectKey'].disable();
      self.tool['branch'].disable();
    } else {
      self.toolForm
        .get('gitLabSdmID')
        .setValidators([Validators.pattern('^[a-zA-Z0-9,: ]+$')]);
      self.enableDisableOrganizationKey(self.cloudEnv);
      self.tool['apiVersion'].enable();
      self.tool['projectKey'].enable();
    }
  }

  redirectToConnections() {
    const currProjId = this.sharedService.getSelectedProject();
    this.router.navigate(
      [`./dashboard/Config/ConfigSettings/${currProjId.id}`],
      { queryParams: { tab: 1, toolName: this.formTitle } },
    );
  }

  handleToolConfiguration(type?) {
    this.isConfigureTool = true;
    if (type == 'new') {
      this.isEdit = false;
    }
    setTimeout(() => {
      const element = document.getElementById('tool-configuration');
      element.scrollIntoView({ behavior: 'smooth', inline: 'nearest' });
    }, 100);
  }

  fetchJiraMappingOptioninBE(urlParam, basicConfigID) {
    if (urlParam === 'Jira') {
      this.http.fetchJiramappingBE(basicConfigID).subscribe((res) => {
        if (res && res?.['success']) {
          this.messenger.add({
            severity: 'success',
            summary: `Jira fields have been fetched as per the chosen Jira Configuration.`,
          });
        } else {
          this.messenger.add({
            severity: 'error',
            summary: `Something went wrong! Jira fields could not be fetched. Please run the Jira processor after sometime.`,
          });
        }
      });
    }
  }

  isPanelOpen(index: number): boolean {
    return this.activeIndex === index;
  }

  //New changes for BitBucket,Gitlab,GitHub

  repositryChange(event) {
    if (typeof event.value === 'string') {
      const obj = {
        repositoryName: event.value,
        repositoryUrl: this.selectedConnection?.baseUrl,
        connectionId: this.selectedConnection?.id,
        lastUpdatedTimestamp: 1761565697000,
        order: 1,
        branchList: [],
      };
      this.currentFormElement = obj;
    } else {
      this.currentFormElement = JSON.parse(JSON.stringify(event.value));
    }
    const branches = Array.isArray(this.currentFormElement?.branchList)
      ? this.currentFormElement.branchList
      : [];
    this.branchListItems = branches;
    const values = branches
      .filter(
        (branch) =>
          branch.branchName === 'master' || branch.branchName === 'develop',
      )
      .map((x) => x.branchName);
    this.currentFormElement.branchList = branches.filter(
      (branch) =>
        branch.branchName === 'master' || branch.branchName === 'develop',
    );
    this.toolForm.get('branch')?.setValue(values);
  }

  addRepositry() {
    if (!this.currentFormElement?.repositoryName) {
      return;
    }
    const selectedRepoName = this.currentFormElement.repositoryName
      ?.trim()
      .toLowerCase();

    const selectedBranches = (this.currentFormElement.branchList || [])
      .map((b) => b?.branchName?.trim().toLowerCase())
      .filter(Boolean);

    const exists = this.repositryValuesArray.some((repo) => {
      if (
        repo.repositoryName.toLowerCase() !==
        this.currentFormElement.repositoryName.toLowerCase()
      ) {
        return false;
      }

      if (
        repo?.connectionId &&
        this.selectedConnection?.id &&
        repo.connectionId !== this.selectedConnection.id
      ) {
        return false;
      }

      const existingBranches =
        repo.branchList?.map((b) => b.branchName.toLowerCase()) || [];

      return selectedBranches.some((branch) =>
        existingBranches.includes(branch),
      );
    });

    const getConfiguredBranches = (repo: any): string[] => {
      const list = Array.isArray(repo?._branches)
        ? repo._branches
        : typeof repo?.branches === 'string'
        ? repo.branches.split(',')
        : typeof repo?.branch === 'string'
        ? repo.branch.split(',')
        : [];

      return list
        .map((b) =>
          typeof b === 'string'
            ? b.trim().toLowerCase()
            : b?.branchName?.trim().toLowerCase(),
        )
        .filter(Boolean);
    };

    const alreadyConfigured = (this.configuredTools || []).some((repo) => {
      if (repo?.repositoryName?.toLowerCase() !== selectedRepoName) {
        return false;
      }

      if (
        repo?.connectionId &&
        this.selectedConnection?.id &&
        repo.connectionId !== this.selectedConnection.id
      ) {
        return false;
      }

      const configuredBranches = getConfiguredBranches(repo);

      return selectedBranches.some((branch) =>
        configuredBranches.includes(branch),
      );
    });

    if (exists || alreadyConfigured) {
      this.messenger.add({
        severity: 'error',
        summary: 'Repository and branch are already configured',
      });
      return;
    }

    const elementValues = JSON.parse(JSON.stringify(this.currentFormElement));
    this.repositryValuesArray.push(elementValues);

    this.toolForm.get('Repository')?.reset();
    this.toolForm.get('branch')?.reset();

    this.branchListItems = [];

    this.repoMultiSelectList?.forEach((ms) => {
      ms.filterValue = '';
    });

    this.currentFormElement.branchList = [];
  }

  getTimeAgo(timestamp: number): string {
    if (!timestamp) {
      return '';
    }
    const now = Date.now();
    const diffMs = now - timestamp;

    const seconds = Math.floor(diffMs / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return days === 1 ? '1 day ago' : `${days} days ago`;
    } else if (hours > 0) {
      return hours === 1 ? '1 hr ago' : `${hours} hrs ago`;
    } else if (minutes > 0) {
      return minutes === 1 ? '1 min ago' : `${minutes} mins ago`;
    } else {
      return 'Just now';
    }
  }

  onBranchSelectionChange(event: any) {
    console.log(event, 'event');
    if (!this.currentFormElement.branchList) {
      this.currentFormElement.branchList = [];
    }

    if (event.originalEvent && event.itemValue) {
      const exists = this.currentFormElement.branchList.some(
        (b: any) => b.branchName === event.itemValue.branchName,
      );
      if (!exists) {
        this.currentFormElement.branchList.push(event.itemValue);
      }
    }

    this.currentFormElement.branchList =
      this.currentFormElement.branchList.filter((b: any) =>
        event.value.some((v: any) => v === b.branchName),
      );
  }

  clearRepositories(index?: number) {
    if (index !== undefined && index !== null) {
      this.repositryValuesArray.splice(index, 1);
    } else {
      this.repositryValuesArray = [];
    }
  }

  clearSubRepositories(index, branch) {
    branch.branchList.splice(index, 1);
  }

  // Fetch SCM repositories and branches for selected connection
  private loadScmRepos(connectionId: string) {
    if (!connectionId) {
      return;
    }
    this.branchAndRepoDropdown = [];
    this.repositryValuesArray = [];
    this.toolForm?.get('Repository')?.reset();
    this.toolForm?.get('branch')?.reset();
    this.showLoadingOnFormElement('Repository');
    this.http.getDiscoveredReposAndBranches(connectionId).subscribe(
      (resp: any) => {
        try {
          let items: any[] = [];
          if (Array.isArray(resp)) {
            items = resp;
          } else if (Array.isArray(resp?.data)) {
            items = resp.data;
          } else if (Array.isArray(resp?.repos)) {
            items = resp.repos;
          } else if (resp?.success === false) {
            this.branchAndRepoDropdown = [];
            this.messenger.add({
              severity: 'error',
              summary:
                resp?.message ||
                'No repositories available for this connection',
            });
            return;
          } else {
            this.branchAndRepoDropdown = resp?.data?.repositories ?? [];
            return;
          }

          // Normalize minimal fields used by the UI
          this.branchAndRepoDropdown = (items || []).map((repo) => ({
            url: repo.url || repo.repoUrl || '',
            repositoryName:
              repo.repositoryName || repo.name || repo.repoName || '',
            lastUpdated: repo.lastUpdated,
            branchList: (repo.branchList || repo.branches || []).map((b) => ({
              name: (b && b.name) || (b && b.branch) || b,
              latestCommitTimestamp: (b && b.latestCommitTimestamp) || null,
            })),
          }));
        } catch (e) {
          this.branchAndRepoDropdown = [];
          this.messenger.add({
            severity: 'error',
            summary: 'Unable to parse repositories response',
          });
        } finally {
          this.hideLoadingOnFormElement('Repository');
        }
      },
      (err) => {
        this.hideLoadingOnFormElement('Repository');
        this.messenger.add({
          severity: 'error',
          summary: err?.error?.message || 'Failed to load repositories',
        });
      },
    );
  }

  // Triggers server-side repository discovery for the selected connection
  triggerScmScan() {
    const connectionId = this.selectedConnection?.id;
    if (!connectionId) {
      this.messenger.add({
        severity: 'error',
        summary: 'Please select a connection first.',
      });
      return;
    }
    this.showLoadingOnFormElement('Repository');
    this.http.triggerScmDiscovery(connectionId).subscribe(
      () => {
        // After triggering discovery, refresh the repo list
        this.loadScmRepos(connectionId);
        this.messenger.add({
          severity: 'success',
          summary: 'Scan triggered. Repositories will refresh shortly.',
        });
      },
      (err) => {
        this.hideLoadingOnFormElement('Repository');
        this.messenger.add({
          severity: 'error',
          summary: err?.error?.message || 'Failed to trigger scan',
        });
      },
    );
  }

  // Workspaces not yet configured for this project, so a saved one is not offered again.
  // Cached on the two source arrays, which are replaced on every add / delete.
  get availableSlingshotProjects() {
    const cache = this.slingshotOptionsCache;
    if (
      cache?.projects === this.slingshotProject &&
      cache?.tools === this.configuredTools
    ) {
      return cache.result;
    }
    const used = new Set((this.configuredTools || []).map((t) => t.projectId));
    const result = this.slingshotProject.filter((p) => !used.has(p.id));
    this.slingshotOptionsCache = {
      projects: this.slingshotProject,
      tools: this.configuredTools,
      result,
    };
    return result;
  }

  // The workspace chosen in the dropdown is saved as the tool's projectId (what the
  // processor reads); its name is kept in projectKey for display.
  private applySlingshotWorkspace(submitData: any) {
    const workspace = submitData['connectionName'];
    submitData['projectId'] = workspace?.id;
    submitData['projectKey'] = workspace?.name;
    delete submitData['connectionName'];
    delete submitData['boards'];
  }

  // Fetch the Slingshot workspaces of the selected connection
  private fetchProjects(connectionId: string) {
    if (!connectionId) {
      return;
    }
    this.http.getSlingshotProjectsUrl(connectionId).subscribe(
      (resp: any) => {
        if (!Array.isArray(resp?.data)) {
          // no workspaces, or the token of the connection cannot be read: show what the server says
          this.slingshotProject = [];
          this.messenger.add({
            severity: 'error',
            summary: resp?.message || 'No Slingshot workspaces found',
          });
          return;
        }
        try {
          this.slingshotProject = resp.data.map(
            (project: { id: string; name: string; giturl: string }) => ({
              id: project.id,
              name: project.name || '',
              giturl: project.giturl || '',
            }),
          );
        } catch (e) {
          // this.projectList = [];
          this.messenger.add({
            severity: 'error',
            summary: 'Unable to parse projects response',
          });
        }
      },
      (err) => {
        // this.projectList = [];
        this.messenger.add({
          severity: 'error',
          summary: err?.error?.message || 'Failed to load projects',
        });
      },
    );
  }
}
