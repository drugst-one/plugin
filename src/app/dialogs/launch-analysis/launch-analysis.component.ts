import {Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges, ChangeDetectionStrategy} from '@angular/core';
import {
  AnalysisService, BETWEENNESS_CENTRALITY, CLOSENESS_CENTRALITY, HARMONIC_CENTRALITY,
  DEGREE_CENTRALITY,
  FIRSTNEIGHBOR,
  KEYPATHWAYMINER, LEIDENCLUSTERING, LOUVAINCLUSTERING, MAX_TASKS,
  MULTISTEINER, NETWORK_PROXIMITY, ROBUST_BIAS_AWARE, ROBUST, DIAMOND,
  PATHWAYENRICHMENT,
  TRUSTRANK, algorithmNames
} from '../../services/analysis/analysis.service';
import {Algorithm, AlgorithmType, QuickAlgorithmType, Wrapper} from 'src/app/interfaces';
import {DrugstoneConfigService} from 'src/app/services/drugstone-config/drugstone-config.service';
import {NetworkHandlerService} from '../../services/network-handler/network-handler.service';
import { LoggerService } from 'src/app/services/logger/logger.service';
import { HttpClient } from '@angular/common/http';
import { NetexControllerService } from 'src/app/services/netex-controller/netex-controller.service';
import { buildLoggableParameters } from 'src/app/services/analysis/analysis-metadata';

@Component({
  standalone: false,
  selector: 'app-launch-analysis',
  templateUrl: './launch-analysis.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./launch-analysis.component.scss']
})
export class LaunchAnalysisComponent implements OnInit, OnChanges {

  constructor(public analysis: AnalysisService, public drugstoneConfig: DrugstoneConfigService, public networkHandler: NetworkHandlerService, public logger: LoggerService, private netex: NetexControllerService) {
  }

  @Input()
  public show = false;
  @Input()
  public target: 'drug' | 'drug-target' | 'gene' | 'clustering';
  @Output()
  public showChange = new EventEmitter<boolean>();
  @Output()
  public taskEvent = new EventEmitter<object>();

  public algorithm: AlgorithmType | QuickAlgorithmType;

  public algorithms: Array<Algorithm> = [];

  // Pathway enrichment parameters
  public alpha = 0.05;
  pathways: any;

  // First Neighbor Parameters
  public firstNeighborOnlyUpstreamRegulators = false;

  // Louvain/Leiden Clustering parameters
  public ignore_isolated: boolean = true;
  public seed: number | null = null;
  public max_nodes: number | null = null;
  public resolution_louvain: number = 1.0;


  // Trustrank Parameters
  public trustrankIncludeIndirectDrugs = false;
  public trustrankIncludeNonApprovedDrugs = false;
  public trustrankDampingFactor = 0.85;
  public trustrankMaxDeg = 0;
  public trustrankHubPenalty = 0.0;
  public trustrankResultSize = 20;
  public trustrankCustomEdges: boolean;

  // Closeness Parameters
  public closenessIncludeIndirectDrugs = false;
  public closenessIncludeNonApprovedDrugs = false;
  public closenessMaxDeg = 0;
  public closenessHubPenalty = 0.0;
  public closenessResultSize = 20;
  public closenessCustomEdges: boolean;

  // Harmonic Parameters
  public harmonicIncludeIndirectDrugs = false;
  public harmonicIncludeNonApprovedDrugs = false;
  public harmonicMaxDeg = 0;
  public harmonicHubPenalty = 0.0;
  public harmonicResultSize = 20;
  public harmonicCustomEdges: boolean;

  // Degree Parameters
  public degreeIncludeNonApprovedDrugs = false;
  public degreeMaxDeg = 0;
  public degreeResultSize = 20;
  public degreeCustomEdges: boolean;

  // Network proximity
  public proximityIncludeNonApprovedDrugs = false;
  public proximityMaxDeg = 0;
  public proximityHubPenalty = 0.0;
  public proximityResultSize = 20;
  public proximityNumRandomSeedSets = 32;
  public proximityNumDrugTargetSets = 32;
  public proximityCustomEdges: boolean;

  // Betweenness Parameters
  public betweennessMaxDeg = 0;
  public betweennessHubPenalty = 0.0;
  public betweennessResultSize = 20;
  public betweennessCustomEdges: boolean;

  // Keypathwayminer Parameters
  public keypathwayminerK = 5;

  // Multisteiner Parameters
  public multisteinerNumTrees = 5;
  public multisteinerTolerance = 10;
  public multisteinerMaxDeg = 0;
  public multisteinerHubPenalty = 0.0;
  public multisteinerCustomEdges: boolean;

  // ROBUST-bias-aware parameters
  public robustBiasAwareAlpha = 0.25;
  public robustBiasAwareBeta = 0.90;
  public robustBiasAwareNumTrees = 30;
  public robustBiasAwareTau = 0.1;
  public robustBiasAwareStudyBiasScores: 'None' | 'BAIT_USAGE' | 'STUDY_ATTENTION' = 'BAIT_USAGE';
  public robustBiasAwareGamma = 1.0;
  public robustBiasAwareCustomEdges: boolean;

  // ROBUST parameters
  public robustAlpha = 0.25;
  public robustBeta = 0.90;
  public robustNumTrees = 30;
  public robustTau = 0.1;
  public robustCustomEdges: boolean;

  // DIAMOnD parameters
  public diamondN = 200;
  public diamondAlpha = 1;
  public diamondCustomEdges: boolean;

  public maxTasks = MAX_TASKS;

  ngOnInit(): void {
    this.trustrankCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.closenessCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.harmonicCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.degreeCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.proximityCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.betweennessCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.multisteinerCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.robustBiasAwareCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.robustCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.diamondCustomEdges = this.drugstoneConfig.config.customEdges.default;
    this.loadPathways();
  }

  ngOnChanges(changes: SimpleChanges<LaunchAnalysisComponent>): void {
    if (this.target === 'drug-target') {
      this.algorithms = [MULTISTEINER, ROBUST_BIAS_AWARE, ROBUST, DIAMOND, KEYPATHWAYMINER, TRUSTRANK, CLOSENESS_CENTRALITY, HARMONIC_CENTRALITY, DEGREE_CENTRALITY, BETWEENNESS_CENTRALITY, FIRSTNEIGHBOR];
    } else if (this.target === 'drug') {
      this.algorithms = [TRUSTRANK, CLOSENESS_CENTRALITY, HARMONIC_CENTRALITY, DEGREE_CENTRALITY, NETWORK_PROXIMITY];
    } else if (this.target === 'gene') {
      this.algorithms = [PATHWAYENRICHMENT];
    }  else if (this.target === 'clustering') {
      this.algorithms = [LOUVAINCLUSTERING, LEIDENCLUSTERING];
    }
    else {
      // return because this.target === undefined
      return;
    }
    this.algorithms = this.algorithms.filter(algorithm => this.drugstoneConfig.config.algorithms[this.target].includes(algorithm.slug));
    // sanity check to fallback algorithm, trustrank works on all targets
    if (!this.algorithms.length) {
      this.algorithms = [TRUSTRANK];
    } else {
      this.algorithm = this.algorithms[0].slug;
    }
  }

  public close() {
    this.show = false;
    this.showChange.emit(this.show);
  }

  public isAnySelected(): boolean {
    if (!this.pathways) return false
    return this.pathways.some(option => option.selected);
  }

  public moreThanOneSelected(): boolean {
    if (!this.pathways) return false;
    return this.pathways.filter(o => o.selected).length > 1;
  }

  public areRobustBiasAwareParametersValid(): boolean {
    const isUnitInterval = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;
    const isSeedValid = this.seed === null || (Number.isInteger(this.seed) && this.seed >= 0 && this.seed <= 4294967295);
    return isSeedValid
      && isUnitInterval(this.robustBiasAwareAlpha)
      && isUnitInterval(this.robustBiasAwareBeta)
      && Number.isInteger(this.robustBiasAwareNumTrees) && this.robustBiasAwareNumTrees > 0 && this.robustBiasAwareNumTrees <= 500
      && Number.isFinite(this.robustBiasAwareTau) && this.robustBiasAwareTau > 0 && this.robustBiasAwareTau <= 1
      && isUnitInterval(this.robustBiasAwareGamma);
  }

  public areRobustParametersValid(): boolean {
    const isUnitInterval = (value: number) => Number.isFinite(value) && value >= 0 && value <= 1;
    const isSeedValid = this.seed === null || (Number.isInteger(this.seed) && this.seed >= 0 && this.seed <= 4294967295);
    return isSeedValid
      && isUnitInterval(this.robustAlpha)
      && isUnitInterval(this.robustBeta)
      && Number.isInteger(this.robustNumTrees) && this.robustNumTrees > 0 && this.robustNumTrees <= 500
      && Number.isFinite(this.robustTau) && this.robustTau > 0 && this.robustTau <= 1;
  }

  public areDiamondParametersValid(): boolean {
    return Number.isInteger(this.diamondN) && this.diamondN >= 1 && this.diamondN <= 1000
      && Number.isInteger(this.diamondAlpha) && this.diamondAlpha >= 1 && this.diamondAlpha <= 100;
  }

  public areSelectedAlgorithmParametersValid(): boolean {
    if (this.algorithm === 'robust-bias-aware') {
      return this.areRobustBiasAwareParametersValid();
    }
    if (this.algorithm === 'robust') {
      return this.areRobustParametersValid();
    }
    if (this.algorithm === 'diamond') {
      return this.areDiamondParametersValid();
    }
    return true;
  }


  public async startTask() {
    const selection = this.analysis.getSelection();
    const groupCounts = selection.reduce((acc: Record<string, number>, node: Wrapper) => {
      const group = node.data._group;
      acc[group] = (acc[group] || 0) + 1;
      return acc;
    }, {});
    const groupLog = Object.entries(groupCounts)
      .map(([group, count]) => `${count} in ${this.drugstoneConfig.currentConfig().nodeGroups[group].groupName}`)
      .join(', ');
    // all nodes in selection have drugstoneId, hence exist in the backend
    const seeds = selection.map((item) => item.id);
    const seedsFiltered = seeds.filter(el => el != null);
        this.analysis.resetSelection();
    const parameters: any = {
      seeds: seedsFiltered,
      config: this.drugstoneConfig.currentConfig(),
      input_network: this.networkHandler.activeNetwork.getResetInputNetwork()
    };
    parameters.input_network.nodes.forEach(node => {
      if (node._group) {
        // @ts-ignore
        node.group = node._group;
      }
    });
    parameters.ppi_dataset = this.drugstoneConfig.config.interactionProteinProtein;
    parameters.pdi_dataset = this.drugstoneConfig.config.interactionDrugProtein;
    parameters.licenced = this.drugstoneConfig.config.licensedDatasets;
    switch (this.target) {
      case 'drug':
        parameters.target = 'drug';
        break;
      case 'gene':
        parameters.target = 'gene';
        break;
      case 'clustering':
        parameters.target = 'clustering';
        break;
      case 'drug-target':
        parameters.target = 'drug-target';
        break;
      default:
        parameters.target = 'drug-target';
        break;
    }
    // pass network data to reconstruct network in analysis result to connect non-proteins to results
    // drop interactions in nodes beforehand to no cause cyclic error, information is contained in edges
    // @ts-ignore
    this.networkHandler.activeNetwork.inputNetwork.nodes.forEach(node => {
      delete node.interactions;
    });

    if (this.algorithm === 'trustrank') {
      parameters.damping_factor = this.trustrankDampingFactor;
      parameters.include_indirect_drugs = this.trustrankIncludeIndirectDrugs;
      parameters.include_non_approved_drugs = this.trustrankIncludeNonApprovedDrugs;
      if (this.trustrankMaxDeg && this.trustrankMaxDeg > 0) {
        parameters.max_deg = this.trustrankMaxDeg;
      }
      parameters.hub_penalty = this.trustrankHubPenalty;
      parameters.result_size = this.trustrankResultSize;
      parameters.custom_edges = this.trustrankCustomEdges;
    } else if (this.algorithm === 'closeness') {
      parameters.include_indirect_drugs = this.closenessIncludeIndirectDrugs;
      parameters.include_non_approved_drugs = this.closenessIncludeNonApprovedDrugs;
      if (this.closenessMaxDeg && this.closenessMaxDeg > 0) {
        parameters.max_deg = this.closenessMaxDeg;
      }
      parameters.hub_penalty = this.closenessHubPenalty;
      parameters.result_size = this.closenessResultSize;
      parameters.custom_edges = this.closenessCustomEdges;
    } else if (this.algorithm === 'harmonic') {
      parameters.include_indirect_drugs = this.harmonicIncludeIndirectDrugs;
      parameters.include_non_approved_drugs = this.harmonicIncludeNonApprovedDrugs;
      if (this.harmonicMaxDeg && this.harmonicMaxDeg > 0) {
        parameters.max_deg = this.harmonicMaxDeg;
      }
      parameters.hub_penalty = this.harmonicHubPenalty;
      parameters.result_size = this.harmonicResultSize;
      parameters.custom_edges = this.harmonicCustomEdges;
    } else if (this.algorithm === 'degree') {
      parameters.include_non_approved_drugs = this.degreeIncludeNonApprovedDrugs;
      if (this.degreeMaxDeg && this.degreeMaxDeg > 0) {
        parameters.max_deg = this.degreeMaxDeg;
      }
      parameters.result_size = this.degreeResultSize;
      parameters.custom_edges = this.degreeCustomEdges;
    } else if (this.algorithm === 'proximity') {
      parameters.include_non_approved_drugs = this.proximityIncludeNonApprovedDrugs;
      if (this.proximityMaxDeg && this.proximityMaxDeg > 0) {
        parameters.max_deg = this.proximityMaxDeg;
      }
      parameters.hub_penalty = this.proximityHubPenalty;
      parameters.result_size = this.proximityResultSize;
      parameters.custom_edges = this.proximityCustomEdges;
      parameters.num_random_seed_sets = this.proximityNumRandomSeedSets;
      parameters.num_random_drug_target_sets = this.proximityNumDrugTargetSets;
    } else if (this.algorithm === 'betweenness') {
      if (this.betweennessMaxDeg && this.betweennessMaxDeg > 0) {
        parameters.max_deg = this.betweennessMaxDeg;
      }
      parameters.hub_penalty = this.betweennessHubPenalty;
      parameters.result_size = this.betweennessResultSize;
      parameters.custom_edges = this.betweennessCustomEdges;
    } else if (this.algorithm === 'keypathwayminer') {
      parameters.k = this.keypathwayminerK;
    } else if (this.algorithm === 'multisteiner') {
      parameters.num_trees = this.multisteinerNumTrees;
      parameters.tolerance = this.multisteinerTolerance;
      if (this.multisteinerMaxDeg && this.multisteinerMaxDeg > 0) {
        parameters.max_deg = this.multisteinerMaxDeg;
      }
      parameters.hub_penalty = this.multisteinerHubPenalty;
      parameters.custom_edges = this.multisteinerCustomEdges;
    } else if (this.algorithm === 'robust-bias-aware') {
      if (this.seed !== null) {
        parameters.seed = this.seed;
      }
      parameters.alpha = this.robustBiasAwareAlpha;
      parameters.beta = this.robustBiasAwareBeta;
      parameters.num_trees = this.robustBiasAwareNumTrees;
      parameters.tau = this.robustBiasAwareTau;
      parameters.study_bias_scores = this.robustBiasAwareStudyBiasScores;
      parameters.gamma = this.robustBiasAwareGamma;
      parameters.custom_edges = this.robustBiasAwareCustomEdges;
    } else if (this.algorithm === 'robust') {
      if (this.seed !== null) {
        parameters.seed = this.seed;
      }
      parameters.alpha = this.robustAlpha;
      parameters.beta = this.robustBeta;
      parameters.num_trees = this.robustNumTrees;
      parameters.tau = this.robustTau;
      parameters.custom_edges = this.robustCustomEdges;
    } else if (this.algorithm === 'diamond') {
      parameters.n = this.diamondN;
      parameters.alpha = this.diamondAlpha;
      parameters.custom_edges = this.diamondCustomEdges;
    } else if (this.algorithm === 'pathway-enrichment') {
      parameters.alpha = this.alpha;
      parameters.kegg = this.pathways.find(pathway => pathway.label === 'KEGG').selected;
      parameters.reactome = this.pathways.find(pathway => pathway.label === 'Reactome').selected;
      parameters.wiki = this.pathways.find(pathway => pathway.label === 'Wiki Pathways').selected;

      // Log which sources are being used from loadPathways
      const sourcesUsed = this.pathways
        .filter(pathway => pathway.selected)
        .map(pathway => `${pathway.label}${pathway.url ? ` (${pathway.url})` : ''}`);
      this.logger.logMessage(`Pathway enrichment sources: ${sourcesUsed.join(', ') || 'none'}`);
    } else if (this.algorithm === 'louvain-clustering'){
      parameters.ignore_isolated = this.ignore_isolated
      if (this.seed !== null) {
        parameters.seed = this.seed
      }
      parameters.resolution = this.resolution_louvain
    } else if (this.algorithm === 'leiden-clustering') {
      parameters.ignore_isolated = this.ignore_isolated
      if (this.seed !== null) {
        parameters.seed = this.seed
      }
      parameters.max_nodes = this.max_nodes !== null ? this.max_nodes : 0
    } else if (this.algorithm === 'first-neighbor'){
      parameters.only_upstream_regulators = this.firstNeighborOnlyUpstreamRegulators;
    }
    this.logger.logMessage(
      `Starting analysis with ${selection.length} seeds and algorithm ${algorithmNames[this.algorithm]} (${this.target}). Groups of Selection: ${groupLog}.`,
      {
        algorithm: this.algorithm,
        algorithmName: algorithmNames[this.algorithm],
        target: this.target,
        selectionGroups: groupCounts,
        parameters: buildLoggableParameters(parameters),
      }
    );
    const token = await this.analysis.startAnalysis(this.algorithm, this.target, parameters);
    const object = {taskId: token, algorithm: this.algorithm, target: this.target, params: parameters};
    this.taskEvent.emit(object);
  }

  onSeedChange(value: string | number | null): void {
    if (value === '' || value === null || value === undefined) {
      this.seed = null;
      return;
    }
    const parsed = Number(value);
    this.seed = Number.isNaN(parsed) ? null : parsed;
  }

  onMaxNodesChange(value: number): void {
    this.max_nodes = Number.isNaN(value) ? null : value;
  }

  private async loadPathways() {
    const sources: any = await this.netex.getPathwaySources()

    this.pathways = sources.map(src => {
      let name = src.label;

      const match = src.url?.match(/libraryName=([^&]+)/);
      if (match) {
        name = decodeURIComponent(match[1]);
      }

      return {
        label: src.label,
        url: src.url,
        name: name,
        selected: src.label === 'KEGG'
      };
    });
  }


}
