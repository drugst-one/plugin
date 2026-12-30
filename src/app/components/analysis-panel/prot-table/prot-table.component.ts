import {Component, Input, OnInit, ChangeDetectionStrategy} from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-prot-table',
  templateUrl: './prot-table.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./prot-table.component.scss'],
})
export class ProtTableComponent implements OnInit {

  @Input() public tableHasScores = true;
  @Input() public partition = true;
  @Input() public tableProteinScoreTooltip = '';
  @Input() public tableProteins = [];
  @Input() public tableSelectedProteins;
  @Input() public identifier = 'symbol';
  @Input() public tableProteinSelection: (args: any) => void;

  constructor() {
  }

  ngOnInit(): void {
  }

  formatNumber(input): string {
    if (input === 0) {
      return '0';
    }
    if (!input) {
      return 'NA';
    }
    const n = Number(input);
    if (n > 0.01) {
      return n.toPrecision(3);
    }
    return n.toExponential(3).toString();
  }

  hasPathwayEnrichmentScore(): boolean {
    return this.tableProteins.some(row => row.properties && row.properties.score !== undefined);
  }

  hasPathwayEnrichmentRank(): boolean {
    return this.tableProteins.some(row => row.properties && row.properties.rank !== undefined);
  }

  getDiamondRank(row: any): number | undefined {
    if (!row?.properties) {
      return undefined;
    }
    return row.properties.diamondRank !== undefined ? row.properties.diamondRank : row.properties.diamond_rank;
  }

  getDiamondPValue(row: any): number | undefined {
    if (!row?.properties) {
      return undefined;
    }
    return row.properties.pHyper !== undefined ? row.properties.pHyper : row.properties.p_hyper;
  }

  hasDiamondRank(): boolean {
    return this.tableProteins.some(row => this.getDiamondRank(row) !== undefined);
  }

  hasDiamondPValue(): boolean {
    return this.tableProteins.some(row => this.getDiamondPValue(row) !== undefined);
  }

}
