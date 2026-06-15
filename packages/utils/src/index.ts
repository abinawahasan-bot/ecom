import type { Money as MoneyDTO } from '@ecom/types';

export class Money {
  public readonly major: string;
  public readonly minor: string;
  public readonly currencyCode: string;

  private constructor(major: string, minor: string, currencyCode: string) {
    this.major = major;
    this.minor = minor;
    this.currencyCode = currencyCode;
  }

  public static fromDTO(dto: MoneyDTO): Money {
    const amount = BigInt(dto.amount);
    const major = (amount / 100n).toString();
    const minor = (amount % 100n).toString().padStart(2, '0');
    return new Money(major, minor, dto.currencyCode);
  }

  public static fromMajor(major: string, currencyCode: string): Money {
    return new Money(major, '00', currencyCode);
  }

  public compare(other: Money): number {
    if (this.currencyCode !== other.currencyCode) {
      throw new Error(`Currency mismatch: ${this.currencyCode} vs ${other.currencyCode}`);
    }
    const a = BigInt(this.major) * 100n + BigInt(this.minor);
    const b = BigInt(other.major) * 100n + BigInt(other.minor);
    if (a > b) return 1;
    if (a < b) return -1;
    return 0;
  }

  public toDTO(): MoneyDTO {
    const amount = (BigInt(this.major) * 100n + BigInt(this.minor)).toString();
    return { amount, currencyCode: this.currencyCode };
  }

  public toString(): string {
    return `${this.currencyCode} ${this.major}.${this.minor}`;
  }
}
