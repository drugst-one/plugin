import {DrugstoneConfigService} from './drugstone-config.service';
import {LaunchAnalysisComponent} from '../../dialogs/launch-analysis/launch-analysis.component';
import {NetworkMenuComponent} from '../../components/network/network-menu/network-menu.component';

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));

describe('Normal plugin tasks without URL parameters', () => {
  async function startTask(config: DrugstoneConfigService) {
    let saved: any;
    const node = {id: 'A1BG', _group: 'default', group: 'default'};
    const network = {nodes: [node], edges: []};
    const analysis = {
      getSelection: () => [{id: node.id, data: node}], resetSelection: () => {},
      startAnalysis: jasmine.createSpy('startAnalysis').and.callFake(async (algorithm, target, parameters) => {
        saved = copy({algorithm, target, parameters});
        return 'normal-task';
      })
    };
    const dialog = new LaunchAnalysisComponent(analysis as any, config,
      {activeNetwork: {inputNetwork: network, getResetInputNetwork: () => copy(network)}} as any,
      {logMessage: () => {}} as any, {} as any);
    dialog.algorithm = 'degree';
    dialog.target = 'drug';
    await dialog.startTask();
    return saved;
  }

  it('starts with the complete config and restores its explicit lists and values when opened later', async () => {
    const config = new DrugstoneConfigService();
    config.config.showAdvAnalysisContent = [];
    config.config.algorithms.drug = ['degree'];
    config.config.physicsOn = false;
    const saved = await startTask(config);
    expect(saved.parameters.seeds).toEqual(['A1BG']);
    expect(saved.parameters.config).toEqual(config.config);
    config.config.showAdvAnalysisContent = ['drug-search', 'drug-target-search'];
    config.config.algorithms.drug = ['degree', 'trustrank'];
    config.config.physicsOn = true;
    const global = copy(config.config);
    config.set_analysisConfig(saved.parameters.config, 'task');
    expect(config.currentConfig().showAdvAnalysisContent).toEqual([]);
    expect(config.currentConfig().algorithms.drug).toEqual(['degree']);
    expect(config.currentConfig().physicsOn).toBe(false);
    expect(config.config).toEqual(global);
    config.currentConfig().algorithms.drug.push('trustrank');
    expect(saved.parameters.config.algorithms.drug).toEqual(['degree']);
  });

  it('keeps tasks isolated when switching results and restores the global config on close', async () => {
    const config = new DrugstoneConfigService();
    config.config.legendUrl = 'first.svg';
    const first = await startTask(config);
    config.config.legendUrl = 'second.svg';
    const second = await startTask(config);
    const global = copy(config.config);
    config.set_analysisConfig(first.parameters.config, 'task');
    config.currentConfig().nodeGroups.seedNode.groupName = 'Changed in first result';
    config.set_analysisConfig(second.parameters.config, 'task');
    expect(config.currentConfig().legendUrl).toBe('second.svg');
    expect(config.currentConfig().nodeGroups.seedNode.groupName).toBe('Seed Nodes');
    config.set_analysisConfig(first.parameters.config, 'task');
    expect(config.currentConfig().legendUrl).toBe('first.svg');
    expect(first.parameters.config.nodeGroups.seedNode.groupName).toBe('Seed Nodes');
    config.remove_analysisConfig();
    expect(config.currentConfig()).toBe(config.config);
    expect(config.config).toEqual(global);
  });

  it('starts ROBUST-bias-aware with the selected seeds, current network, and all parameters', async () => {
    const config = new DrugstoneConfigService();
    const node = {id: 'A1BG', _group: 'default', group: 'default'};
    const network = {nodes: [node], edges: []};
    let saved: any;
    const analysis = {
      getSelection: () => [{id: node.id, data: node}], resetSelection: () => {},
      startAnalysis: jasmine.createSpy('startAnalysis').and.callFake(async (algorithm, target, parameters) => {
        saved = copy({algorithm, target, parameters});
        return 'robust-task';
      })
    };
    const dialog = new LaunchAnalysisComponent(analysis as any, config,
      {activeNetwork: {inputNetwork: network, getResetInputNetwork: () => copy(network)}} as any,
      {logMessage: () => {}} as any, {getPathwaySources: () => Promise.resolve([])} as any);
    dialog.ngOnInit();
    dialog.target = 'drug-target';
    dialog.algorithm = 'robust-bias-aware';
    expect(dialog.robustBiasAwareCustomEdges).toBe(config.config.customEdges.default);
    expect(dialog.areRobustBiasAwareParametersValid()).toBeTrue();
    dialog.onSeedChange('-1');
    expect(dialog.areRobustBiasAwareParametersValid()).toBeFalse();
    dialog.onSeedChange('1.5');
    expect(dialog.areRobustBiasAwareParametersValid()).toBeFalse();
    dialog.onSeedChange('4294967296');
    expect(dialog.areRobustBiasAwareParametersValid()).toBeFalse();
    dialog.onSeedChange(null);
    expect(dialog.seed).toBeNull();
    expect(dialog.areRobustBiasAwareParametersValid()).toBeTrue();
    dialog.robustBiasAwareAlpha = 0.5;
    dialog.robustBiasAwareBeta = 0.8;
    dialog.robustBiasAwareNumTrees = 10;
    dialog.robustBiasAwareTau = 0.2;
    dialog.robustBiasAwareStudyBiasScores = 'STUDY_ATTENTION';
    dialog.robustBiasAwareGamma = 0.7;
    dialog.robustBiasAwareCustomEdges = false;
    expect(dialog.areRobustBiasAwareParametersValid()).toBeTrue();
    dialog.robustBiasAwareNumTrees = 101;
    expect(dialog.areRobustBiasAwareParametersValid()).toBeFalse();
    dialog.robustBiasAwareNumTrees = 100;
    expect(dialog.areRobustBiasAwareParametersValid()).toBeTrue();
    dialog.robustBiasAwareNumTrees = 10;
    dialog.robustBiasAwareTau = 0;
    expect(dialog.areRobustBiasAwareParametersValid()).toBeFalse();
    dialog.robustBiasAwareTau = 0.2;

    await dialog.startTask();

    expect(config.config.algorithms['drug-target']).toContain('robust-bias-aware');
    expect(saved.parameters.seed).toBeUndefined();
    expect(saved).toEqual({
      algorithm: 'robust-bias-aware',
      target: 'drug-target',
      parameters: jasmine.objectContaining({
        seeds: ['A1BG'],
        input_network: {nodes: [node], edges: []},
        alpha: 0.5,
        beta: 0.8,
        num_trees: 10,
        tau: 0.2,
        study_bias_scores: 'STUDY_ATTENTION',
        gamma: 0.7,
        custom_edges: false,
      }),
    });

    dialog.onSeedChange('42');
    dialog.robustBiasAwareStudyBiasScores = 'None';
    await dialog.startTask();
    expect(saved.parameters.seed).toBe(42);
    expect(saved.parameters.study_bias_scores).toBe('None');
  });

  it('starts ROBUST with the selected seeds, current network, and all parameters', async () => {
    const config = new DrugstoneConfigService();
    const node = {id: 'A1BG', _group: 'default', group: 'default'};
    const network = {nodes: [node], edges: []};
    let saved: any;
    const analysis = {
      getSelection: () => [{id: node.id, data: node}], resetSelection: () => {},
      startAnalysis: jasmine.createSpy('startAnalysis').and.callFake(async (algorithm, target, parameters) => {
        saved = copy({algorithm, target, parameters});
        return 'robust-vanilla-task';
      })
    };
    const dialog = new LaunchAnalysisComponent(analysis as any, config,
      {activeNetwork: {inputNetwork: network, getResetInputNetwork: () => copy(network)}} as any,
      {logMessage: () => {}} as any, {getPathwaySources: () => Promise.resolve([])} as any);
    dialog.ngOnInit();
    dialog.target = 'drug-target';
    dialog.algorithm = 'robust';
    expect(dialog.robustCustomEdges).toBe(config.config.customEdges.default);
    expect(dialog.areRobustParametersValid()).toBeTrue();
    expect(dialog.areSelectedAlgorithmParametersValid()).toBeTrue();
    dialog.onSeedChange('-1');
    expect(dialog.areRobustParametersValid()).toBeFalse();
    dialog.onSeedChange(null);
    dialog.robustAlpha = 0.4;
    dialog.robustBeta = 0.85;
    dialog.robustNumTrees = 20;
    dialog.robustTau = 0.25;
    dialog.robustCustomEdges = false;
    expect(dialog.areRobustParametersValid()).toBeTrue();
    dialog.robustNumTrees = 101;
    expect(dialog.areRobustParametersValid()).toBeFalse();
    dialog.robustNumTrees = 100;
    expect(dialog.areRobustParametersValid()).toBeTrue();
    dialog.robustNumTrees = 20;
    dialog.robustTau = 0;
    expect(dialog.areRobustParametersValid()).toBeFalse();
    dialog.robustTau = 0.25;

    await dialog.startTask();

    expect(config.config.algorithms['drug-target']).toContain('robust');
    expect(saved.parameters.seed).toBeUndefined();
    expect(saved).toEqual({
      algorithm: 'robust',
      target: 'drug-target',
      parameters: jasmine.objectContaining({
        seeds: ['A1BG'],
        input_network: {nodes: [node], edges: []},
        alpha: 0.4,
        beta: 0.85,
        num_trees: 20,
        tau: 0.25,
        custom_edges: false,
      }),
    });

    dialog.onSeedChange('7');
    await dialog.startTask();
    expect(saved.parameters.seed).toBe(7);
  });

  it('starts DIAMOnD with the selected seeds, current network, and all parameters (without seed)', async () => {
    const config = new DrugstoneConfigService();
    const node = {id: 'A1BG', _group: 'default', group: 'default'};
    const network = {nodes: [node], edges: []};
    let saved: any;
    const analysis = {
      getSelection: () => [{id: node.id, data: node}], resetSelection: () => {},
      startAnalysis: jasmine.createSpy('startAnalysis').and.callFake(async (algorithm, target, parameters) => {
        saved = copy({algorithm, target, parameters});
        return 'diamond-task';
      })
    };
    const dialog = new LaunchAnalysisComponent(analysis as any, config,
      {activeNetwork: {inputNetwork: network, getResetInputNetwork: () => copy(network)}} as any,
      {logMessage: () => {}} as any, {getPathwaySources: () => Promise.resolve([])} as any);
    dialog.ngOnInit();
    dialog.target = 'drug-target';
    dialog.algorithm = 'diamond';
    expect(dialog.diamondN).toBe(50);
    expect(dialog.diamondCustomEdges).toBe(config.config.customEdges.default);
    expect(dialog.areDiamondParametersValid()).toBeTrue();
    expect(dialog.areSelectedAlgorithmParametersValid()).toBeTrue();
    dialog.diamondN = 251;
    expect(dialog.areDiamondParametersValid()).toBeFalse();
    dialog.diamondN = 250;
    expect(dialog.areDiamondParametersValid()).toBeTrue();
    dialog.diamondN = 0;
    expect(dialog.areDiamondParametersValid()).toBeFalse();
    dialog.diamondN = 150;
    dialog.diamondAlpha = 0;
    expect(dialog.areDiamondParametersValid()).toBeFalse();
    dialog.diamondAlpha = 101;
    expect(dialog.areDiamondParametersValid()).toBeFalse();
    dialog.diamondAlpha = 2;
    dialog.diamondCustomEdges = false;
    expect(dialog.areDiamondParametersValid()).toBeTrue();

    await dialog.startTask();

    expect(config.config.algorithms['drug-target']).toContain('diamond');
    expect(saved.parameters.seed).toBeUndefined();
    expect(saved).toEqual({
      algorithm: 'diamond',
      target: 'drug-target',
      parameters: jasmine.objectContaining({
        seeds: ['A1BG'],
        input_network: {nodes: [node], edges: []},
        n: 150,
        alpha: 2,
        custom_edges: false,
      }),
    });
  });

  it('retains task context and custom settings when changing the identifier in the result menu', async () => {
    const config = new DrugstoneConfigService();
    const saved = await startTask(config);
    config.set_analysisConfig(saved.parameters.config, 'task');
    config.currentConfig().nodeGroups.seedNode.groupName = 'My seeds';
    let source: string;
    config.configChanges.subscribe(change => source = change.source);
    const menu = new NetworkMenuComponent(config, {} as any, {} as any, {} as any, {} as any, {} as any);
    menu.changeIdspace('entrez');
    expect(config.currentConfig().identifier).toBe('entrez');
    expect(config.currentConfig().nodeGroups.seedNode.groupName).toBe('My seeds');
    expect(config.config.identifier).toBe('symbol');
    expect(source).toBe('task');
  });
});
