/**
 * GetBankingRecords Use Case
 * Retrieves all banking records for a ship
 */

import { BankEntry } from '../../domain/BankEntry';

export interface GetBankingRecordsInput {
  shipId: string;
  year?: number;
  includeUsed?: boolean;
}

export interface IBankingRepository {
  findByShip(shipId: string): Promise<BankEntry[]>;
  findByShipAndYear(shipId: string, year: number): Promise<BankEntry[]>;
  findAvailableByShip(shipId: string): Promise<BankEntry[]>;
}

export class GetBankingRecordsUseCase {
  constructor(private readonly bankingRepository: IBankingRepository) {}

  async execute(input: GetBankingRecordsInput): Promise<BankEntry[]> {
    const { shipId, year, includeUsed = true } = input;

    let records: BankEntry[];

    if (year) {
      // Get records for specific year
      records = await this.bankingRepository.findByShipAndYear(shipId, year);
    } else if (includeUsed) {
      // Get all records
      records = await this.bankingRepository.findByShip(shipId);
    } else {
      // Get only available records
      records = await this.bankingRepository.findAvailableByShip(shipId);
    }

    return records;
  }
}
